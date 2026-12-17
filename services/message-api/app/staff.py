"""Back-office staff accounts: login, session, users, roles and the audit log.

POST  /admin/auth/login             username + password -> session token (12 h)
POST  /admin/auth/logout            end the session
GET   /admin/auth/me                who am I and what may I do
POST  /admin/auth/change-password   required once after a temporary password
GET   /admin/users                  list staff                         (users.manage)
POST  /admin/users                  create staff + temporary password  (users.manage)
PATCH /admin/users/{id}             change role / active / name        (users.manage)
POST  /admin/users/{id}/reset-password                                 (users.manage)
GET   /admin/roles                  roles and their permissions        (users.manage)
GET   /admin/audit                  who did what                       (audit.read)
"""
import asyncio
import hashlib
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from psycopg.errors import UniqueViolation
from pydantic import BaseModel, Field

from . import auth
from .auth import Principal, audit, perm, signed_in

router = APIRouter()
USERNAME_RE = re.compile(r"^[A-Za-z0-9._-]{3,40}$")
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


class LoginIn(BaseModel):
    username: str = Field(min_length=1, max_length=60)
    password: str = Field(min_length=1, max_length=200)


class PasswordIn(BaseModel):
    current_password: str = Field(min_length=1, max_length=200)
    new_password: str = Field(min_length=1, max_length=200)


class UserCreate(BaseModel):
    username: str
    display_name: str = Field(min_length=1, max_length=80)
    email: Optional[str] = Field(default=None, max_length=120)
    role: str = Field(min_length=2, max_length=31)
    password: Optional[str] = Field(default=None, max_length=200, description="Leave empty to generate a temporary password")


class UserPatch(BaseModel):
    display_name: Optional[str] = Field(default=None, min_length=1, max_length=80)
    email: Optional[str] = Field(default=None, max_length=120)
    role: Optional[str] = Field(default=None, min_length=2, max_length=31)
    is_active: Optional[bool] = None


def _user_json(r) -> dict:
    return {"id": r[0], "username": r[1], "display_name": r[2], "email": r[3], "role": r[4], "is_active": r[5],
            "must_change_password": r[6], "locked": bool(r[7]), "last_login_at": r[8].isoformat() if r[8] else None,
            "created_at": r[9].isoformat(), "created_by": r[10]}


USER_COLS = ("u.id, u.username, u.display_name, u.email, u.role_code, u.is_active, u.must_change_password, "
             "(u.locked_until IS NOT NULL AND u.locked_until > now()), u.last_login_at, u.created_at, u.created_by")


def _me(p: Principal) -> dict:
    return {"kind": p.kind, "username": p.username, "display_name": p.display_name, "role": p.role,
            "permissions": sorted(p.perms), "must_change_password": p.must_change_password}


# ---------------------------------------------------------------- auth
@router.post("/admin/auth/login")
async def login(body: LoginIn, request: Request):
    """Sign in with a staff username and password. Returns a bearer token for the other /admin routes."""
    wrong = HTTPException(401, "Wrong username or password")
    async with auth.pool.connection() as conn:
        row = await (await conn.execute(
            "SELECT id, username, display_name, role_code, password_hash, is_active, must_change_password, failed_attempts, "
            "(locked_until IS NOT NULL AND locked_until > now()) FROM hero.staff_users WHERE lower(username)=lower(%s)",
            (body.username.strip(),))).fetchone()
        if row and row[8]:
            await audit(None, "auth.locked", body.username[:60], request=request, actor=body.username[:60])
            raise HTTPException(429, f"Too many attempts. Try again in {auth.LOCK_MINUTES} minutes.")
        ok = await asyncio.to_thread(auth.verify_password, body.password, row[4] if row else auth._DUMMY_HASH)
        if not row or not ok or not row[5]:
            if row:
                lock = row[7] + 1 >= auth.MAX_FAILED
                await conn.execute(
                    "UPDATE hero.staff_users SET failed_attempts = CASE WHEN %s THEN 0 ELSE failed_attempts + 1 END, "
                    "locked_until = CASE WHEN %s THEN now() + make_interval(mins => %s) ELSE locked_until END WHERE id=%s",
                    (lock, lock, auth.LOCK_MINUTES, row[0]))
                await conn.commit()  # raising below would roll the counter back, so persist it first
            await audit(None, "auth.login_failed", body.username[:60], request=request, actor=body.username[:60])
            raise wrong
        token = auth.SESSION_PREFIX + secrets.token_urlsafe(32)
        expires = datetime.now(timezone.utc) + timedelta(hours=auth.SESSION_HOURS)
        await conn.execute("DELETE FROM hero.staff_sessions WHERE user_id=%s AND expires_at < now()", (row[0],))
        await conn.execute(
            "INSERT INTO hero.staff_sessions (token_hash, user_id, expires_at, ip_prefix, user_agent) VALUES (%s,%s,%s,%s,%s)",
            (hashlib.sha256(token.encode()).hexdigest(), row[0], expires, auth.client_ip_prefix(request) or None,
             (request.headers.get("user-agent") or "")[:300]))
        await conn.execute("UPDATE hero.staff_users SET failed_attempts=0, locked_until=NULL, last_login_at=now() WHERE id=%s", (row[0],))
    perms = await auth._role_perms(row[3])
    p = Principal("staff", row[1], row[3], perms, row[0], row[2], row[6])
    await audit(p, "auth.login", request=request)
    return {"token": token, "expires_at": expires.isoformat(), "user": _me(p)}


@router.post("/admin/auth/logout")
async def logout(request: Request, p: Principal = Depends(signed_in)):
    """End the current staff session (the GitHub owner token has no session to end)."""
    if p.token_hash:
        async with auth.pool.connection() as conn:
            await conn.execute("DELETE FROM hero.staff_sessions WHERE token_hash=%s", (p.token_hash,))
        await audit(p, "auth.logout", request=request)
    return {"ok": True}


@router.get("/admin/auth/me")
async def me(p: Principal = Depends(signed_in)):
    """Identity and permissions of the caller; the back office uses this to decide which tabs to show."""
    return _me(p)


@router.post("/admin/auth/change-password")
async def change_password(body: PasswordIn, request: Request, p: Principal = Depends(signed_in)):
    """Change your own password. Other sessions of the same user are signed out."""
    if p.kind != "staff":
        raise HTTPException(400, "The repository owner signs in with the GitHub token, there is no password to change")
    auth.check_new_password(body.new_password)
    if body.new_password == body.current_password:
        raise HTTPException(422, "The new password must be different")
    async with auth.pool.connection() as conn:
        stored = (await (await conn.execute("SELECT password_hash FROM hero.staff_users WHERE id=%s", (p.user_id,))).fetchone())[0]
        if not await asyncio.to_thread(auth.verify_password, body.current_password, stored):
            raise HTTPException(403, "Current password is wrong")
        new_hash = await asyncio.to_thread(auth.hash_password, body.new_password)
        await conn.execute("UPDATE hero.staff_users SET password_hash=%s, must_change_password=false WHERE id=%s", (new_hash, p.user_id))
        await conn.execute("DELETE FROM hero.staff_sessions WHERE user_id=%s AND token_hash<>%s", (p.user_id, p.token_hash))
    await audit(p, "auth.password_changed", request=request)
    return {"ok": True}


# ---------------------------------------------------------------- users
@router.get("/admin/users")
async def list_users(p: Principal = Depends(perm("users.manage"))):
    """All staff accounts (password hashes are never returned)."""
    async with auth.pool.connection() as conn:
        rows = await (await conn.execute(f"SELECT {USER_COLS} FROM hero.staff_users u ORDER BY u.created_at")).fetchall()
    return {"users": [_user_json(r) for r in rows]}


async def _check_role(conn, code: str) -> None:
    if not await (await conn.execute("SELECT 1 FROM hero.roles WHERE code=%s", (code,))).fetchone():
        raise HTTPException(422, f"Unknown role '{code}'")


@router.post("/admin/users", status_code=201)
async def create_user(body: UserCreate, request: Request, p: Principal = Depends(perm("users.manage"))):
    """Create a staff account. If no password is given, a temporary one is generated and returned once."""
    if not USERNAME_RE.match(body.username):
        raise HTTPException(422, "Username: 3-40 characters, letters, digits, dot, dash or underscore")
    if body.email and not EMAIL_RE.match(body.email):
        raise HTTPException(422, "Invalid e-mail address")
    temp = body.password or auth.new_temp_password()
    auth.check_new_password(temp)
    pw_hash = await asyncio.to_thread(auth.hash_password, temp)
    try:
        async with auth.pool.connection() as conn:
            await _check_role(conn, body.role)
            uid = (await (await conn.execute(
                "INSERT INTO hero.staff_users (username, display_name, email, role_code, password_hash, created_by) "
                "VALUES (%s,%s,%s,%s,%s,%s) RETURNING id",
                (body.username, body.display_name.strip(), body.email or None, body.role, pw_hash, p.username))).fetchone())[0]
            row = await (await conn.execute(f"SELECT {USER_COLS} FROM hero.staff_users u WHERE u.id=%s", (uid,))).fetchone()
    except UniqueViolation:
        raise HTTPException(409, "That username is already taken")
    await audit(p, "user.create", body.username, {"role": body.role}, request)
    return {"user": _user_json(row), "temporary_password": temp, "note": "Shown once. The user must change it at first login."}


@router.patch("/admin/users/{uid}")
async def update_user(uid: int, body: UserPatch, request: Request, p: Principal = Depends(perm("users.manage"))):
    """Change role, active flag, name or e-mail. You cannot change your own role or deactivate yourself."""
    if p.user_id == uid and (body.role is not None or body.is_active is False):
        raise HTTPException(400, "You cannot change your own role or deactivate yourself")
    if body.email and not EMAIL_RE.match(body.email):
        raise HTTPException(422, "Invalid e-mail address")
    sets, vals, changed = [], [], {}
    for col, val in (("display_name", body.display_name and body.display_name.strip()), ("email", body.email),
                     ("role_code", body.role), ("is_active", body.is_active)):
        if val is not None:
            sets.append(f"{col}=%s"); vals.append(val); changed[col] = val
    if not sets:
        raise HTTPException(422, "Nothing to change")
    async with auth.pool.connection() as conn:
        if body.role:
            await _check_role(conn, body.role)
        cur = await conn.execute(f"UPDATE hero.staff_users SET {', '.join(sets)} WHERE id=%s", (*vals, uid))
        if cur.rowcount == 0:
            raise HTTPException(404, "User not found")
        if body.is_active is False:
            await conn.execute("DELETE FROM hero.staff_sessions WHERE user_id=%s", (uid,))
        row = await (await conn.execute(f"SELECT {USER_COLS} FROM hero.staff_users u WHERE u.id=%s", (uid,))).fetchone()
    await audit(p, "user.update", row[1], changed, request)
    return {"user": _user_json(row)}


@router.post("/admin/users/{uid}/reset-password")
async def reset_password(uid: int, request: Request, p: Principal = Depends(perm("users.manage"))):
    """Issue a new temporary password, sign the user out everywhere and unlock the account."""
    temp = auth.new_temp_password()
    pw_hash = await asyncio.to_thread(auth.hash_password, temp)
    async with auth.pool.connection() as conn:
        row = await (await conn.execute(
            "UPDATE hero.staff_users SET password_hash=%s, must_change_password=true, failed_attempts=0, locked_until=NULL "
            "WHERE id=%s RETURNING username", (pw_hash, uid))).fetchone()
        if not row:
            raise HTTPException(404, "User not found")
        await conn.execute("DELETE FROM hero.staff_sessions WHERE user_id=%s", (uid,))
    await audit(p, "user.reset_password", row[0], request=request)
    return {"temporary_password": temp, "note": "Shown once. The user must change it at next login."}


# ---------------------------------------------------------------- roles + audit
@router.get("/admin/roles")
async def list_roles(p: Principal = Depends(perm("users.manage"))):
    """Roles with their permissions and member counts, plus the full permission catalogue."""
    async with auth.pool.connection() as conn:
        roles = await (await conn.execute(
            "SELECT r.code, r.name, r.description, "
            "coalesce(array_agg(rp.permission_code ORDER BY rp.permission_code) FILTER (WHERE rp.permission_code IS NOT NULL), '{}'), "
            "(SELECT count(*) FROM hero.staff_users u WHERE u.role_code = r.code) "
            "FROM hero.roles r LEFT JOIN hero.role_permissions rp ON rp.role_code = r.code "
            "GROUP BY r.code, r.name, r.description, r.sort_order ORDER BY r.sort_order")).fetchall()
        perms = await (await conn.execute("SELECT code, area, description FROM hero.permissions ORDER BY area, code")).fetchall()
    return {"roles": [{"code": r[0], "name": r[1], "description": r[2], "permissions": list(r[3]), "users": r[4]} for r in roles],
            "permissions": [{"code": x[0], "area": x[1], "description": x[2]} for x in perms]}


@router.get("/admin/audit")
async def audit_log(limit: int = 100, p: Principal = Depends(perm("audit.read"))):
    """Latest audit entries: logins, user changes, document uploads and deletions."""
    limit = max(1, min(limit, 500))
    async with auth.pool.connection() as conn:
        rows = await (await conn.execute(
            "SELECT id, at, actor, actor_role, action, target, detail, ip_prefix FROM hero.audit_log ORDER BY id DESC LIMIT %s",
            (limit,))).fetchall()
    return {"entries": [{"id": r[0], "at": r[1].isoformat(), "actor": r[2], "role": r[3], "action": r[4], "target": r[5],
                         "detail": r[6], "ip": r[7]} for r in rows]}
