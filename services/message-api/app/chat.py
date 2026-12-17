"""Hero-AI chat proxy + conversation log + admin read API.

POST /chat                       browser → (gateway) → here → n8n webhook → Ollama; every turn is logged to hero.chat_logs
GET  /admin/chats                conversations grouped by session (owner only)
DELETE /admin/chats/{session}    erase one conversation (owner only)

Access control lives in auth.py: every admin route declares the permission it needs (Depends(perm(...))).
The repository owner (GitHub token) is superadmin; staff users get the permissions of their role.
"""
import asyncio
import json
import logging
import os
import re
import time
import urllib.error
import urllib.request

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from .auth import Principal, audit, perm

log = logging.getLogger("hero-chat")
router = APIRouter()
pool = None  # set by main.py

N8N_URL = os.getenv("N8N_URL", "http://n8n:5678/webhook/ask-resume")
N8N_TIMEOUT = int(os.getenv("N8N_TIMEOUT", "115"))
SESSION_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")


class ChatIn(BaseModel):
    question: str = Field(min_length=2, max_length=500)
    lang: str = Field(default="en", max_length=8)
    session: str = Field(default="anon", max_length=64)


def client_ip(request: Request) -> str:
    h = request.headers
    ip = h.get("cf-connecting-ip") or (h.get("x-forwarded-for") or "").split(",")[0].strip() or h.get("x-real-ip") or ""
    return ip or (request.client.host if request.client else "")


def ip_prefix(ip: str) -> str:
    if ":" in ip:  # IPv6 → /48
        return ":".join(ip.split(":")[:3]) + "::/48"
    parts = ip.split(".")
    return ".".join(parts[:3]) + ".0/24" if len(parts) == 4 else ""


def call_n8n(question: str, lang: str, timeout: int = N8N_TIMEOUT) -> dict:
    req = urllib.request.Request(
        N8N_URL, data=json.dumps({"question": question, "lang": lang}).encode(),
        headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


@router.post("/chat")
async def chat(body: ChatIn, request: Request):
    sid = body.session if SESSION_RE.match(body.session) else "anon"
    q = body.question.strip()
    started = time.monotonic()
    status, answer, out = "ok", None, None
    try:
        out = await asyncio.to_thread(call_n8n, q, body.lang)
        answer = str(out.get("answer") or "").strip()
        if not answer:
            status = "error"
    except (TimeoutError, urllib.error.URLError, OSError, ValueError) as e:
        status = "timeout" if "timed out" in str(e).lower() else "error"
        answer = f"[{status}] {str(e)[:200]}"
    latency = int((time.monotonic() - started) * 1000)
    try:
        ip = client_ip(request)
        async with pool.connection() as conn:
            await conn.execute(
                "INSERT INTO hero.chat_logs (session_id, question, answer, status, latency_ms, lang, country, ip_prefix, user_agent) "
                "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)",
                (sid, q, answer, status, latency, body.lang[:8], (request.headers.get("cf-ipcountry") or "")[:4] or None,
                 ip_prefix(ip) or None, (request.headers.get("user-agent") or "")[:300]))
    except Exception as e:  # logging must never break the chat
        log.warning("chat log failed: %s", e)
    if status != "ok":
        raise HTTPException(502, "AI engine unavailable")
    return out


# ---------------- owner-only reads ----------------
@router.get("/admin/chats")
async def admin_chats(request: Request, days: int = 30, limit: int = 100, p: Principal = Depends(perm("chats.read"))):
    """Hero-AI conversations grouped by visit, with every question and answer."""
    days, limit = max(1, min(days, 365)), max(1, min(limit, 300))
    async with pool.connection() as conn:
        sessions = await (await conn.execute(
            "SELECT s.session_id, s.first_at, s.last_at, s.turns, s.errors, s.country, s.ip_prefix, s.user_agent "
            "FROM hero.chat_sessions s WHERE s.last_at > now() - make_interval(days => %s) "
            "ORDER BY s.last_at DESC LIMIT %s", (days, limit))).fetchall()
        ids = [s[0] for s in sessions]
        turns = {}
        if ids:
            rows = await (await conn.execute(
                "SELECT session_id, id, created_at, question, answer, status, latency_ms, lang FROM hero.chat_logs "
                "WHERE session_id = ANY(%s) ORDER BY id", (ids,))).fetchall()
            for r in rows:
                turns.setdefault(r[0], []).append({
                    "id": r[1], "at": r[2].isoformat(), "question": r[3], "answer": r[4], "status": r[5], "ms": r[6], "lang": r[7]})
        total = (await (await conn.execute("SELECT count(*) FROM hero.chat_logs")).fetchone())[0]
    return {
        "total_turns": total,
        "sessions": [{
            "id": s[0], "first": s[1].isoformat(), "last": s[2].isoformat(), "turns": s[3], "errors": s[4],
            "country": s[5], "ip": s[6], "ua": s[7], "messages": turns.get(s[0], [])} for s in sessions]}


@router.delete("/admin/chats/{session_id}")
async def admin_delete_chat(session_id: str, request: Request, p: Principal = Depends(perm("chats.delete"))):
    """Erase one conversation."""
    if not SESSION_RE.match(session_id) and session_id != "anon":
        raise HTTPException(400, "bad session id")
    async with pool.connection() as conn:
        cur = await conn.execute("DELETE FROM hero.chat_logs WHERE session_id=%s", (session_id,))
    await audit(p, "chat.delete", session_id, {"turns": cur.rowcount}, request)
    return {"deleted": cur.rowcount}


async def warm_loop() -> None:
    """Keep the LLM and its prompt cache hot: the first question after a quiet period would otherwise take ~100 s
    on CPU. Sends a tiny real request through the same workflow (not logged) every WARM_INTERVAL seconds."""
    interval = int(os.getenv("WARM_INTERVAL", "600"))
    await asyncio.sleep(int(os.getenv("WARM_DELAY", "120")))
    while True:
        t0 = time.monotonic()
        try:
            await asyncio.to_thread(call_n8n, "ok", "en", 330)
            log.info("llm warm-up ok in %.0fs", time.monotonic() - t0)
        except Exception as e:
            log.warning("llm warm-up failed: %s (retry in 30 s)", e)
            await asyncio.sleep(30)
            continue
        await asyncio.sleep(interval)


@router.get("/admin/overview")
async def admin_overview(request: Request, p: Principal = Depends(perm("overview.read"))):
    """Which tables feed the admin Conversations page, with row counts and last write time."""
    q = {
        "hero.chat_logs": ("Hero-AI chat turns (question + answer)", "SELECT count(*), max(created_at) FROM hero.chat_logs"),
        "hero.chat_sessions": ("View: one row per visit, built from chat_logs", "SELECT count(*), max(last_at) FROM hero.chat_sessions"),
        "hero.messages": ("Leave a Message form submissions from the website", "SELECT count(*), max(created_at) FROM hero.messages"),
    }
    out = []
    async with pool.connection() as conn:
        for name, (desc, sql) in q.items():
            n, last = await (await conn.execute(sql)).fetchone()
            out.append({"table": name, "about": desc, "rows": n, "last": last.isoformat() if last else None})
    return {"tables": out}


@router.get("/admin/messages")
async def admin_messages(request: Request, days: int = 365, limit: int = 200, p: Principal = Depends(perm("messages.read"))):
    """Messages visitors left through the website form (hero.messages). IP hash is never returned."""
    days, limit = max(1, min(days, 365)), max(1, min(limit, 500))
    async with pool.connection() as conn:
        rows = await (await conn.execute(
            "SELECT id, created_at, name, email, body, lang, page, status, deliver_at, sent_at, last_error, user_agent "
            "FROM hero.messages WHERE created_at > now() - make_interval(days => %s) ORDER BY id DESC LIMIT %s",
            (days, limit))).fetchall()
    return {"messages": [{
        "id": r[0], "at": r[1].isoformat(), "name": r[2], "email": r[3], "body": r[4], "lang": r[5], "page": r[6],
        "status": r[7], "deliver_at": r[8].isoformat(), "sent_at": r[9].isoformat() if r[9] else None,
        "error": r[10], "ua": r[11]} for r in rows]}


# ---------------------------------------------------------------- RAG back office (owner only)
# The browser never talks to n8n/RustFS/pgvector directly: these routes check the GitHub owner token,
# validate the upload, then call the private n8n webhooks (rag-upload, rag-admin, rag-ask).
N8N_BASE = os.getenv("N8N_BASE", "http://n8n:5678/webhook")
RAG_MAX_BYTES = int(os.getenv("RAG_MAX_BYTES", str(10 * 1024 * 1024)))
RAG_EXT = ("pdf", "txt", "md")


def _n8n(path: str, data: bytes, headers: dict, timeout: int) -> dict:
    req = urllib.request.Request(f"{N8N_BASE}/{path}", data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raise HTTPException(502, f"n8n returned HTTP {e.code}")
    except Exception as e:
        raise HTTPException(502, f"n8n unreachable: {type(e).__name__}")


@router.post("/admin/rag/upload", status_code=202)
async def rag_upload(request: Request, filename: str, p: Principal = Depends(perm("rag.write"))):
    """Upload a PDF, TXT or Markdown file (raw body, max 10 MB). Ingestion continues in the background."""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in RAG_EXT:
        raise HTTPException(415, "Only .pdf, .txt and .md files are supported")
    if int(request.headers.get("content-length") or 0) > RAG_MAX_BYTES:
        raise HTTPException(413, "File too large (max 10 MB)")
    body = await request.body()
    if not body or len(body) > RAG_MAX_BYTES:
        raise HTTPException(413 if body else 400, "Empty or too large file")
    if ext == "pdf" and not body.startswith(b"%PDF"):
        raise HTTPException(415, "Not a valid PDF")
    from urllib.parse import quote
    out = await asyncio.to_thread(_n8n, "rag-upload", body, {
        "Content-Type": "application/octet-stream", "x-filename": quote(filename[:120])}, 60)
    await audit(p, "rag.upload", filename[:120], {"bytes": len(body)}, request)
    return out


@router.get("/admin/rag/docs")
async def rag_docs(request: Request, p: Principal = Depends(perm("rag.read"))):
    """Knowledge-base documents with their ingestion status."""
    return await asyncio.to_thread(_n8n, "rag-admin", b'{"action":"list"}', {"Content-Type": "application/json"}, 30)


@router.delete("/admin/rag/docs/{doc_id}")
async def rag_delete(doc_id: int, request: Request, p: Principal = Depends(perm("rag.write"))):
    """Delete a document, its file in object storage and all its vectors."""
    out = await asyncio.to_thread(_n8n, "rag-admin", json.dumps({"action": "delete", "id": doc_id}).encode(),
                                  {"Content-Type": "application/json"}, 30)
    await audit(p, "rag.delete", str(doc_id), request=request)
    return out


class RagAsk(BaseModel):
    question: str = Field(min_length=2, max_length=500)


@router.post("/admin/rag/ask")
async def rag_ask(body: RagAsk, request: Request, p: Principal = Depends(perm("rag.ask"))):
    """Ask the knowledge base a test question; returns the answer with retrieved sources."""
    return await asyncio.to_thread(_n8n, "rag-ask", json.dumps({"question": body.question}).encode(),
                                   {"Content-Type": "application/json"}, 280)


@router.get("/admin/rag/docs/{doc_id}/chunks")
async def rag_chunks(doc_id: int, request: Request, p: Principal = Depends(perm("rag.read"))):
    """Chunks of one document with a preview of the stored embedding (dims, L2 norm, first values)."""
    return await asyncio.to_thread(_n8n, "rag-admin", json.dumps({"action": "chunks", "id": doc_id}).encode(),
                                   {"Content-Type": "application/json"}, 30)
