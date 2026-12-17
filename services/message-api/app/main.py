"""HERO Platform — Message API ("Titip Pesan").

POST /messages  -> validate, rate-limit, store in Postgres (hero.messages)
Background loop -> e-mail due messages (deliver_at <= now) to the owner via SMTP.
Secrets are read from files (/run/secrets/...), never from the image or Git.
"""
import asyncio
import hashlib
import logging
import os
import re
import smtplib
import ssl
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from email.message import EmailMessage
from typing import Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from psycopg_pool import AsyncConnectionPool
from pydantic import BaseModel, Field, field_validator

from . import auth as auth_module
from . import chat as chat_module
from . import docs as docs_module
from . import staff as staff_module
from .email_template import render
from .sync import sync_loop

log = logging.getLogger("message-api")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")


def secret(name: str, default: str = "") -> str:
    """Value from <NAME>_FILE (Docker secret) or <NAME> env var."""
    path = os.getenv(name + "_FILE")
    if path and os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            return f.read().strip()
    return os.getenv(name, default)


DB_DSN = "host={h} port={p} dbname={d} user={u} password={pw}".format(
    h=os.getenv("DB_HOST", "postgres"), p=os.getenv("DB_PORT", "5432"), d=os.getenv("DB_NAME", "hero"),
    u=os.getenv("DB_USER", "message_app"), pw=secret("DB_PASSWORD"))
OWNER_EMAIL = os.getenv("OWNER_EMAIL", "")
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = secret("SMTP_PASSWORD")
IP_SALT = secret("IP_SALT", "hero")
RATE_PER_HOUR = int(os.getenv("RATE_PER_HOUR", "5"))
ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")

pool = AsyncConnectionPool(DB_DSN, min_size=1, max_size=5, open=False)


class MessageIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(max_length=120)
    message: str = Field(min_length=10, max_length=2000)
    deliver_at: Optional[datetime] = None
    lang: Optional[str] = Field(default=None, max_length=8)
    page: Optional[str] = Field(default=None, max_length=300)
    website: Optional[str] = None  # honeypot
    via: Optional[str] = Field(default=None, max_length=20)  # "formsubmit": email already sent by the web form, only archive here

    @field_validator("email")
    @classmethod
    def valid_email(cls, v: str) -> str:
        v = v.strip()
        if not EMAIL_RE.match(v):
            raise ValueError("invalid email")
        return v


def smtp_ready() -> bool:
    return bool(SMTP_USER and SMTP_PASSWORD and OWNER_EMAIL)


def send_mail(row) -> None:
    mid, name, email, body, lang, created, deliver_at = row
    msg = EmailMessage()
    msg["Subject"] = f"✉️ {name} left you a message · HERO"
    msg["From"] = SMTP_USER
    msg["To"] = OWNER_EMAIL
    msg["Reply-To"] = email
    msg.set_content(
        f"{body}\n\n---\nFrom: {name} <{email}>\nLanguage: {lang or '-'}\n"
        f"Written: {created:%Y-%m-%d %H:%M %Z}\nScheduled for: {deliver_at:%Y-%m-%d %H:%M %Z}\nMessage #{mid}\n")
    msg.add_alternative(render(mid, name, email, body, lang, created, deliver_at), subtype="html")
    with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=ssl.create_default_context(), timeout=20) as s:
        s.login(SMTP_USER, SMTP_PASSWORD)
        s.send_message(msg)


async def delivery_loop() -> None:
    while True:
        try:
            if smtp_ready():
                async with pool.connection() as conn:
                    rows = await (await conn.execute(
                        "SELECT id, name, email, body, lang, created_at, deliver_at FROM hero.messages "
                        "WHERE status = 'pending' AND deliver_at <= now() AND attempts < 5 "
                        "ORDER BY deliver_at LIMIT 10 FOR UPDATE SKIP LOCKED")).fetchall()
                    for row in rows:
                        try:
                            await asyncio.to_thread(send_mail, row)
                            await conn.execute("UPDATE hero.messages SET status='sent', sent_at=now(), attempts=attempts+1, last_error=NULL WHERE id=%s", (row[0],))
                            log.info("message %s sent", row[0])
                        except Exception as e:  # keep pending, retry later
                            await conn.execute(
                                "UPDATE hero.messages SET attempts=attempts+1, last_error=%s, "
                                "status = CASE WHEN attempts+1 >= 5 THEN 'failed' ELSE status END WHERE id=%s",
                                (str(e)[:500], row[0]))
                            log.warning("message %s failed: %s", row[0], e)
        except Exception as e:
            log.warning("delivery loop: %s", e)
        await asyncio.sleep(30)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await pool.open()
    task = asyncio.create_task(delivery_loop())
    sync_task = asyncio.create_task(sync_loop(pool)) if os.getenv("SYNC_ENABLED", "1") == "1" else None
    warm_task = asyncio.create_task(chat_module.warm_loop()) if os.getenv("WARM_ENABLED", "1") == "1" else None
    log.info("ready; smtp=%s origins=%s", smtp_ready(), ORIGINS)
    yield
    task.cancel()
    if warm_task:
        warm_task.cancel()
    if sync_task:
        sync_task.cancel()
    await pool.close()


app = FastAPI(title="HERO Message API", version="1.1.0", lifespan=lifespan, docs_url=None, redoc_url=None)
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"], allow_headers=["Content-Type", "Authorization"])
chat_module.pool = pool
auth_module.pool = pool
app.include_router(chat_module.router)
app.include_router(staff_module.router)   # login, users, roles, audit
app.include_router(docs_module.router)    # API reference + product docs


@app.get("/healthz")
async def healthz():
    async with pool.connection() as conn:
        await conn.execute("SELECT 1")
    return {"ok": True, "smtp": smtp_ready()}


@app.post("/messages", status_code=201)
async def create_message(m: MessageIn, request: Request):
    if m.website:  # bot filled the honeypot: pretend success
        return {"success": True}
    ip = request.headers.get("cf-connecting-ip") or request.headers.get("x-real-ip") or (request.client.host if request.client else "")
    ip_hash = hashlib.sha256((IP_SALT + ip).encode()).hexdigest()[:32]
    now = datetime.now(timezone.utc)
    deliver_at = m.deliver_at or now
    if deliver_at.tzinfo is None:
        deliver_at = deliver_at.replace(tzinfo=timezone.utc)
    if deliver_at < now:
        deliver_at = now
    async with pool.connection() as conn:
        recent = (await (await conn.execute(
            "SELECT count(*) FROM hero.messages WHERE ip_hash=%s AND created_at > now() - interval '1 hour'", (ip_hash,))).fetchone())[0]
        if recent >= RATE_PER_HOUR:
            raise HTTPException(429, "Too many messages, try again later.")
        row = await (await conn.execute(
            "INSERT INTO hero.messages (name, email, body, lang, page, deliver_at, ip_hash, user_agent, status, sent_at) "
            "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id",
            (m.name.strip(), m.email, m.message.strip(), m.lang, m.page, deliver_at, ip_hash,
             (request.headers.get("user-agent") or "")[:300],
             "sent" if m.via == "formsubmit" else "pending", now if m.via == "formsubmit" else None))).fetchone()
    return {"success": True, "id": row[0], "deliver_at": deliver_at.isoformat()}
