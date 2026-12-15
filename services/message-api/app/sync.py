"""Content mirror: GitHub (source of truth) → Postgres.

Every SYNC_INTERVAL seconds, fetch profile.json, modules.json and gallery.json
(plus new gallery images) from the public repo and upsert them into schema hero.
Content is still edited in /admin (commit to GitHub); the DB keeps a queryable copy.
"""
import asyncio
import hashlib
import json
import logging
import os
import urllib.request
from datetime import date

log = logging.getLogger("content-sync")

BASE = os.getenv("CONTENT_BASE", "https://raw.githubusercontent.com/hendrosaragih/hero/main/apps/web/public/").rstrip("/") + "/"
INTERVAL = int(os.getenv("SYNC_INTERVAL", "120"))
FILES = ("profile.json", "modules.json", "gallery.json")
MAX_IMAGE = 15 * 1024 * 1024


def fetch(path: str) -> bytes:
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "hero-content-sync", "Cache-Control": "no-cache"})
    last = None
    for _ in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read(MAX_IMAGE + 1)
        except Exception as e:  # network to GitHub is sometimes flaky
            last = e
    raise last


def text(v):
    """Localized value {en: ...} or plain string → English/plain text."""
    if isinstance(v, dict):
        return v.get("en") or next(iter(v.values()), None)
    return v


def as_date(v):
    try:
        return date.fromisoformat(str(v)[:10]) if v else None
    except ValueError:
        return None


async def sync_once(pool) -> list:
    changed = []
    blobs = {}
    for name in FILES:
        try:
            blobs[name] = await asyncio.to_thread(fetch, name)
        except Exception as e:
            if name == "gallery.json":
                blobs[name] = b'{"items": []}'
            else:
                raise RuntimeError(f"{name}: {e}") from e

    async with pool.connection() as conn:
        for name, raw in blobs.items():
            data = json.loads(raw)
            digest = hashlib.sha256(raw).hexdigest()
            cur = await (await conn.execute("SELECT sha256 FROM hero.content_files WHERE name=%s", (name,))).fetchone()
            if cur and cur[0] == digest:
                continue
            changed.append(name)
            await conn.execute(
                "INSERT INTO hero.content_files (name, data, sha256, synced_at) VALUES (%s, %s, %s, now()) "
                "ON CONFLICT (name) DO UPDATE SET data=EXCLUDED.data, sha256=EXCLUDED.sha256, synced_at=now()",
                (name, json.dumps(data, ensure_ascii=False), digest))

            if name == "modules.json":
                mods = data.get("modules") or []
                for i, m in enumerate(mods):
                    await conn.execute(
                        "INSERT INTO hero.modules (id, name, status, release, sort_order, data, synced_at) VALUES (%s,%s,%s,%s,%s,%s,now()) "
                        "ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, status=EXCLUDED.status, release=EXCLUDED.release, "
                        "sort_order=EXCLUDED.sort_order, data=EXCLUDED.data, synced_at=now()",
                        (m.get("id"), text(m.get("name")) or m.get("id"), m.get("status"), m.get("release"), i, json.dumps(m, ensure_ascii=False)))
                await conn.execute("DELETE FROM hero.modules WHERE NOT (id = ANY(%s))", ([m.get("id") for m in mods],))

            if name == "gallery.json":
                items = [g for g in (data.get("items") or []) if g.get("src")]
                for i, g in enumerate(items):
                    have = await (await conn.execute("SELECT image IS NOT NULL FROM hero.gallery_items WHERE src=%s", (g["src"],))).fetchone()
                    img = thumb = None
                    if not (have and have[0]):
                        img = await asyncio.to_thread(fetch, g["src"])
                        if g.get("thumb"):
                            thumb = await asyncio.to_thread(fetch, g["thumb"])
                    ctype = "image/webp" if g["src"].endswith(".webp") else "image/jpeg"
                    await conn.execute(
                        "INSERT INTO hero.gallery_items (src, thumb, caption, taken_on, width, height, sort_order, content_type, image, thumb_image, synced_at) "
                        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,now()) "
                        "ON CONFLICT (src) DO UPDATE SET thumb=EXCLUDED.thumb, caption=EXCLUDED.caption, taken_on=EXCLUDED.taken_on, "
                        "width=EXCLUDED.width, height=EXCLUDED.height, sort_order=EXCLUDED.sort_order, content_type=EXCLUDED.content_type, "
                        "image=COALESCE(EXCLUDED.image, hero.gallery_items.image), thumb_image=COALESCE(EXCLUDED.thumb_image, hero.gallery_items.thumb_image), synced_at=now()",
                        (g["src"], g.get("thumb"), text(g.get("caption")), as_date(g.get("date")), g.get("w"), g.get("h"), i, ctype, img, thumb))
                await conn.execute("DELETE FROM hero.gallery_items WHERE NOT (src = ANY(%s))", ([g["src"] for g in items],))
    return changed


async def sync_loop(pool) -> None:
    await asyncio.sleep(5)
    while True:
        run_id = None
        try:
            async with pool.connection() as conn:
                run_id = (await (await conn.execute("INSERT INTO hero.sync_runs DEFAULT VALUES RETURNING id")).fetchone())[0]
            changed = await sync_once(pool)
            async with pool.connection() as conn:
                if changed:
                    await conn.execute("UPDATE hero.sync_runs SET finished_at=now(), changed=%s WHERE id=%s", (changed, run_id))
                    log.info("synced: %s", ", ".join(changed))
                else:  # keep the log small: drop no-op runs
                    await conn.execute("DELETE FROM hero.sync_runs WHERE id=%s", (run_id,))
        except Exception as e:
            log.warning("sync failed: %s", e)
            if run_id:
                try:
                    async with pool.connection() as conn:
                        await conn.execute("UPDATE hero.sync_runs SET finished_at=now(), error=%s WHERE id=%s", (str(e)[:500], run_id))
                except Exception:
                    pass
        await asyncio.sleep(INTERVAL)
