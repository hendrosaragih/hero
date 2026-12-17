"""Documentation served to the back office.

GET    /admin/docs/api                 API reference generated from the running app (docs.api)
GET    /admin/docs/product             list of product documentation pages   (docs.product)
GET    /admin/docs/product/{slug}      one page, Markdown                     (docs.product)
PUT    /admin/docs/product/{slug}      create or replace a page               (docs.write)
DELETE /admin/docs/product/{slug}      delete a page                          (docs.write)

The API reference is built from FastAPI's own OpenAPI schema plus the permission each route declares with
`Depends(perm(...))`, so it always matches what is deployed and what is enforced.
"""
import re
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.routing import APIRoute
from pydantic import BaseModel, Field

from . import auth
from .auth import Principal, audit, perm

router = APIRouter()
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,60}$")

# What the nginx gateway (infra/nginx-gateway/default.conf) exposes to browsers. Keep in sync when that file changes.
GATEWAY = [
    {"public": "POST /api/messages", "upstream": "message-api  POST /messages", "limit": "none (API: 5 per hour per IP hash)", "body": "16 KB",
     "about": "Leave a Message form"},
    {"public": "POST /api/chat", "upstream": "message-api  POST /chat -> n8n webhook ask-resume", "limit": "6 per minute per client IP, burst 3",
     "body": "4 KB", "about": "Hero-AI chatbot; CORS open (*)"},
    {"public": "ANY /api/admin/*", "upstream": "message-api  /admin/*", "limit": "60 per minute per client IP, burst 20",
     "body": "11 MB (RAG upload)", "about": "Back office. Auth: staff session token or GitHub owner token"},
    {"public": "GET /healthz", "upstream": "gateway itself", "limit": "none", "body": "-", "about": "Liveness probe"},
    {"public": "everything else", "upstream": "web (nginx static site)", "limit": "none", "body": "-", "about": "Static pages"},
]
NOT_PUBLIC = [
    "n8n webhooks (ask-resume, rag-upload, rag-admin, rag-ask) are only reachable from the Message API inside the Docker network.",
    "PostgreSQL, pgvector, RustFS and Ollama are not exposed to browsers.",
]


def _group(path: str) -> str:
    if path.startswith("/admin/auth"):
        return "Auth"
    if path.startswith(("/admin/users", "/admin/roles", "/admin/audit")):
        return "Users & roles"
    if path.startswith("/admin/rag"):
        return "RAG knowledge base"
    if path.startswith("/admin/docs"):
        return "Documentation"
    if path.startswith("/admin"):
        return "Conversations & overview"
    return "Public"


def _gateway_path(path: str) -> Optional[str]:
    if path == "/messages":
        return "/api/messages"
    if path == "/chat":
        return "/api/chat"
    return "/api" + path if path.startswith("/admin/") else None


def _fields(schema: dict, comps: dict) -> list:
    """Flatten a (possibly $ref) object schema into [{name, type, required, description}]."""
    if "$ref" in schema:
        schema = comps.get(schema["$ref"].split("/")[-1], {})
    req = set(schema.get("required", []))
    out = []
    for name, s in (schema.get("properties") or {}).items():
        t = s.get("type") or "/".join(x.get("type", "any") for x in s.get("anyOf", [])) or "any"
        out.append({"name": name, "type": t, "required": name in req, "description": s.get("description", "")})
    return out


@router.get("/admin/docs/api")
async def api_docs(request: Request, p: Principal = Depends(perm("docs.api"))):
    """API reference: every route with its permission, parameters and request body, plus the gateway table."""
    spec = request.app.openapi()
    comps = spec.get("components", {}).get("schemas", {})
    perm_of = {}
    for r in request.app.routes:
        if isinstance(r, APIRoute):
            code = None
            for d in r.dependant.dependencies:
                code = getattr(d.call, "perm", code)
            for m in r.methods:
                perm_of[(m.lower(), r.path)] = code
    endpoints = []
    for path, ops in spec.get("paths", {}).items():
        for method, op in ops.items():
            body = (op.get("requestBody") or {}).get("content", {})
            if "application/json" in body:
                fields, ctype = _fields(body["application/json"].get("schema", {}), comps), "application/json"
            elif body:
                fields, ctype = [], next(iter(body))
            else:
                fields, ctype = [], None
            code = perm_of.get((method, path))
            doc = (op.get("description") or op.get("summary") or "").strip()
            endpoints.append({
                "method": method.upper(), "path": path, "gateway": _gateway_path(path), "group": _group(path),
                "summary": doc.split("\n")[0] if doc else "", "description": doc,
                "permission": code, "auth": "none" if code is None else ("any signed-in user" if code == "(signed in)" else "permission"),
                "query": [{"name": x["name"], "type": (x.get("schema") or {}).get("type", "string"), "required": x.get("required", False)}
                          for x in op.get("parameters", []) if x.get("in") == "query"],
                "path_params": [x["name"] for x in op.get("parameters", []) if x.get("in") == "path"],
                "content_type": ctype, "body": fields,
                "responses": sorted(op.get("responses", {}).keys())})
    order = ["Public", "Auth", "Conversations & overview", "RAG knowledge base", "Users & roles", "Documentation"]
    endpoints.sort(key=lambda e: (order.index(e["group"]) if e["group"] in order else 99, e["path"], e["method"]))
    return {
        "title": spec.get("info", {}).get("title", "API"), "version": spec.get("info", {}).get("version", ""),
        "auth_help": ["Send `Authorization: Bearer <token>`.",
                      "Staff: POST /admin/auth/login returns a token that starts with `hs_` (valid 12 hours).",
                      "Repository owner: a GitHub token that can push to the repository; treated as superadmin.",
                      "A temporary password must be changed first (403 `password_change_required`)."],
        "gateway": GATEWAY, "not_public": NOT_PUBLIC, "endpoints": endpoints}


# ---------------------------------------------------------------- product docs
class DocIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    body_md: str = Field(default="", max_length=60000)
    sort_order: int = Field(default=100, ge=0, le=9999)


@router.get("/admin/docs/product")
async def product_docs(p: Principal = Depends(perm("docs.product"))):
    """Product documentation pages (titles only)."""
    async with auth.pool.connection() as conn:
        rows = await (await conn.execute(
            "SELECT slug, title, sort_order, updated_at, updated_by FROM hero.product_docs ORDER BY sort_order, title")).fetchall()
    return {"pages": [{"slug": r[0], "title": r[1], "sort_order": r[2], "updated_at": r[3].isoformat(), "updated_by": r[4]} for r in rows]}


@router.get("/admin/docs/product/{slug}")
async def product_doc(slug: str, p: Principal = Depends(perm("docs.product"))):
    """One product documentation page in Markdown."""
    async with auth.pool.connection() as conn:
        r = await (await conn.execute(
            "SELECT slug, title, body_md, sort_order, updated_at, updated_by FROM hero.product_docs WHERE slug=%s", (slug,))).fetchone()
    if not r:
        raise HTTPException(404, "Page not found")
    return {"slug": r[0], "title": r[1], "body_md": r[2], "sort_order": r[3], "updated_at": r[4].isoformat(), "updated_by": r[5]}


@router.put("/admin/docs/product/{slug}")
async def save_product_doc(slug: str, body: DocIn, request: Request, p: Principal = Depends(perm("docs.write"))):
    """Create or replace a documentation page."""
    if not SLUG_RE.match(slug):
        raise HTTPException(422, "Slug: lowercase letters, digits and dashes")
    async with auth.pool.connection() as conn:
        await conn.execute(
            "INSERT INTO hero.product_docs (slug, title, body_md, sort_order, updated_at, updated_by) VALUES (%s,%s,%s,%s,now(),%s) "
            "ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title, body_md=EXCLUDED.body_md, sort_order=EXCLUDED.sort_order, "
            "updated_at=now(), updated_by=EXCLUDED.updated_by",
            (slug, body.title.strip(), body.body_md, body.sort_order, p.username))
    await audit(p, "doc.save", slug, {"chars": len(body.body_md)}, request)
    return {"ok": True, "slug": slug}


@router.delete("/admin/docs/product/{slug}")
async def delete_product_doc(slug: str, request: Request, p: Principal = Depends(perm("docs.write"))):
    """Delete a documentation page."""
    async with auth.pool.connection() as conn:
        cur = await conn.execute("DELETE FROM hero.product_docs WHERE slug=%s", (slug,))
    if cur.rowcount == 0:
        raise HTTPException(404, "Page not found")
    await audit(p, "doc.delete", slug, request=request)
    return {"ok": True}
