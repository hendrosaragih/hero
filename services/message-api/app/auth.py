"""Back-office authentication and authorization (RBAC).

Two kinds of callers reach the /admin routes, both through `Authorization: Bearer <token>`:
  * the repository owner  -> a GitHub token that can push to OWNER_REPO; always `superadmin`
  * staff users           -> a session token ("hs_...") issued by POST /admin/auth/login; get the permissions of their role

Every protected route declares the permission it needs with `Depends(perm("chats.read"))`. The same declaration is
read by the API docs page, so the documentation cannot drift from what is enforced.
Only hashes are stored: password (scrypt) and session token (sha256). Tokens are never logged.
"""
import asyncio
import base64
import hashlib
import hmac
import json
import logging
import os
import secrets
import time
import urllib.request
from dataclasses import dataclass, field
from typing import Optional

from fastapi import HTTPException, Request

log = logging.getLogger("hero-auth")
pool = None  # set by main.py

REPO = os.getenv("OWNER_REPO", "hendrosaragih/hero")
SESSION_HOURS = int(os.getenv("STAFF_SESSION_HOURS", "12"))
MAX_FAILED = int(os.getenv("STAFF_MAX_FAILED", "5"))
LOCK_MINUTES = int(os.getenv("STAFF_LOCK_MINUTES", "15"))
SESSION_PREFIX = "hs_"
MIN_PASSWORD = 10

# Used only if the roles tables cannot be read (e.g. migration 004 not applied yet): the owner keeps working.
_OWNER_FALLBACK = {"overview.read", "chats.read", "chats.delete", "messages.read", "rag.read", "rag.write", "rag.ask",
                   "users.manage", "audit.read", "docs.api", "docs.product", "docs.write"}

_gh_cache: dict[str, float] = {}


# ------------------------------------------------------------------ passwords (stdlib scrypt, no extra dependency)
def hash_password(password: str) -> str:
    n, r, p = 2 ** 14, 8, 1
    salt = secrets.token_bytes(16)
    dk = hashlib.scrypt(password.encode(), salt=salt, n=n, r=r, p=p, dklen=32)
    return "scrypt${}${}${}${}${}".format(n, r, p, base64.b64encode(salt).decode(), base64.b64encode(dk).decode())


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, n, r, p, salt, dk = stored.split("$")
        if scheme != "scrypt":
            return False
        calc = hashlib.scrypt(password.encode(), salt=base64.b64decode(salt), n=int(n), r=int(r), p=int(p), dklen=32)
        return hmac.compare_digest(calc, base64.b64decode(dk))
    except Exception:
        return False


_DUMMY_HASH = hash_password("not-a-real-password")  # burned on unknown usernames so timing does not reveal them


def new_temp_password() -> str:
    """Readable one-time password (no look-alike characters); the user must change it at first login."""
    alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"
    return "".join(secrets.choice(alphabet) for _ in range(14))


def check_new_password(pw: str) -> None:
    if len(pw) < MIN_PASSWORD:
        raise HTTPException(422, f"Password must be at least {MIN_PASSWORD} characters")
    if pw.lower() in {"password123", "1234567890", "qwertyuiop"} or len(set(pw)) < 4:
        raise HTTPException(422, "Password is too easy to guess")


# ------------------------------------------------------------------ principal
@dataclass
class Principal:
    kind: str                       # "github" | "staff"
    username: str
    role: str
    perms: set = field(default_factory=set)
    user_id: Optional[int] = None
    display_name: str = ""
    must_change_password: bool = False
    token_hash: str = ""

    def can(self, perm: str) -> bool:
        return perm in self.perms


def client_ip_prefix(request: Request) -> str:
    h = request.headers
    ip = h.get("cf-connecting-ip") or (h.get("x-forwarded-for") or "").split(",")[0].strip() or h.get("x-real-ip") or \
        (request.client.host if request.client else "")
    if ":" in ip:
        return ":".join(ip.split(":")[:3]) + "::/48"
    parts = ip.split(".")
    return ".".join(parts[:3]) + ".0/24" if len(parts) == 4 else ""


def _bearer(request: Request) -> str:
    auth = request.headers.get("authorization", "")
    return auth[7:].strip() if auth.lower().startswith("bearer ") else ""


def _gh_can_push(token: str) -> bool:
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}", headers={
        "Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json", "User-Agent": "hero-admin-auth"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return bool((json.loads(r.read()).get("permissions") or {}).get("push"))
    except Exception:
        return False


async def _role_perms(role: str) -> set:
    try:
        async with pool.connection() as conn:
            rows = await (await conn.execute(
                "SELECT permission_code FROM hero.role_permissions WHERE role_code=%s", (role,))).fetchall()
        got = {r[0] for r in rows}
        return got or (set(_OWNER_FALLBACK) if role == "superadmin" else set())
    except Exception as e:
        log.warning("cannot read role permissions: %s", e)
        return set(_OWNER_FALLBACK) if role == "superadmin" else set()


async def get_principal(request: Request) -> Principal:
    token = _bearer(request)
    if len(token) < 20:
        raise HTTPException(401, "Missing token")
    key = hashlib.sha256(token.encode()).hexdigest()

    if token.startswith(SESSION_PREFIX):  # staff session
        async with pool.connection() as conn:
            row = await (await conn.execute(
                "SELECT u.id, u.username, u.display_name, u.role_code, u.must_change_password, s.last_seen_at "
                "FROM hero.staff_sessions s JOIN hero.staff_users u ON u.id = s.user_id "
                "WHERE s.token_hash=%s AND s.expires_at > now() AND u.is_active", (key,))).fetchone()
            if not row:
                raise HTTPException(401, "Session expired, please sign in again")
            if (time.time() - row[5].timestamp()) > 60:
                await conn.execute("UPDATE hero.staff_sessions SET last_seen_at=now() WHERE token_hash=%s", (key,))
        perms = await _role_perms(row[3])
        return Principal("staff", row[1], row[3], perms, row[0], row[2], row[4], key)

    now = time.time()  # GitHub owner token
    if _gh_cache.get(key, 0) <= now:
        if not await asyncio.to_thread(_gh_can_push, token):
            raise HTTPException(403, "Not the repository owner")
        _gh_cache[key] = now + 600
        for k in [k for k, v in _gh_cache.items() if v < now]:
            _gh_cache.pop(k, None)
    return Principal("github", "github:owner", "superadmin", await _role_perms("superadmin"), None, "Repository owner")


def perm(code: str, allow_pending_password: bool = False):
    """FastAPI dependency factory: the caller must hold `code`. The attribute is read by the API docs page."""
    async def dep(request: Request) -> Principal:
        p = await get_principal(request)
        if p.must_change_password and not allow_pending_password:
            raise HTTPException(403, "password_change_required")
        if code and not p.can(code):
            raise HTTPException(403, f"Your role ({p.role}) is not allowed to do this ({code})")
        return p
    dep.perm = code or "(signed in)"  # type: ignore[attr-defined]
    return dep


signed_in = perm("", allow_pending_password=True)  # any valid session, even before the first password change


# ------------------------------------------------------------------ audit
async def audit(p: Optional[Principal], action: str, target: str = "", detail: Optional[dict] = None,
                request: Optional[Request] = None, actor: str = "") -> None:
    """Best effort: an audit failure must never break the action that was just done."""
    try:
        async with pool.connection() as conn:
            await conn.execute(
                "INSERT INTO hero.audit_log (actor, actor_role, action, target, detail, ip_prefix) VALUES (%s,%s,%s,%s,%s,%s)",
                (p.username if p else (actor or "anonymous"), p.role if p else None, action, (target or "")[:200] or None,
                 json.dumps(detail) if detail else None, (client_ip_prefix(request) if request else "") or None))
    except Exception as e:
        log.warning("audit write failed: %s", e)
