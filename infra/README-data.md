# Data stack — Postgres + Message API + Cloudflare Tunnel

```
visitor → GitHub Pages form → https://api.<domain>/api/messages
        → Cloudflare Tunnel (stack "tunnel") → platform_gateway (nginx)
        → data_message-api:8000 → data_postgres (schema hero)
                                 └→ SMTP (Gmail) → owner inbox
```

All services share the attachable overlay network `hero_backend`.
Passwords live only in Docker secrets plus a local copy at `%USERPROFILE%\.hero-secrets\hero-db.env`, which is outside Git.

## One-time setup (already done on docker-desktop, 15 Dec 2026)

```bash
docker network create --driver overlay --attachable hero_backend
# random values; keep a copy outside Git
printf %s "<random>" | docker secret create pg_password -          # owner (hero_owner)
printf %s "<random>" | docker secret create pg_app_password -      # message_app (API)
printf %s "<random>" | docker secret create pg_dbeaver_password -  # hendro (read-only)
printf %s "<random>" | docker secret create ip_salt -
printf unset        | docker secret create smtp_password -         # replace later
docker build -t hero/message-api:local services/message-api
OWNER_EMAIL=<owner email> docker stack deploy -c infra/stack-data.yml data
docker compose -f infra/compose.dbeaver.yml up -d                  # localhost:5433 for DBeaver
```

`01-init.sh` runs only on an **empty** volume. To change the schema later, add a migration; do not edit it in place.

## DBeaver

| Field | Value |
|---|---|
| Host / Port | `localhost` / `5433`. Port 5432 is already used by the local Windows PostgreSQL 18. |
| Database | `hero` |
| User | `hendro`: read-only (`SELECT` on schema `hero`) |
| Password | `pg_dbeaver_password` in `%USERPROFILE%\.hero-secrets\hero-db.env` |

Tables: `hero.messages` (Leave-a-message) and `hero.users` (user management, still empty).
For admin work use `hero_owner` (`pg_password`) only when needed.

## Turning on email (Gmail SMTP)

1. Google Account → Security → 2-Step Verification → **App passwords**, then create one for "HERO".
2. Replace the secret. Secrets are immutable, so rotate them like this:
   ```bash
   docker service update --secret-rm smtp_password data_message-api
   docker secret rm smtp_password
   printf %s "<app password>" | docker secret create smtp_password -
   SMTP_USER=<gmail address> OWNER_EMAIL=<owner email> docker stack deploy -c infra/stack-data.yml data
   ```
3. `GET /healthz` must report `"smtp": true`. Due messages (`deliver_at <= now`) are then sent every 30 s, with up to 5 attempts.

## Cloudflare Tunnel (needs a domain on Cloudflare)

1. Add the domain to Cloudflare (free plan) and change the nameservers at the registrar.
2. Zero Trust → Networks → Tunnels → **Create tunnel** (cloudflared) → copy the token.
3. Run `printf %s "<token>" | docker secret create cf_tunnel_token -`, then `docker stack deploy -c infra/stack-tunnel.yml tunnel`.
4. Tunnel → Public hostname: `api.<domain>` → service `http://platform_gateway:80`.
5. Back office → Modules → Leave a Message → Delivery **Own API**, endpoint `https://api.<domain>/api/messages`.

## Hero-AI conversation log (v2.4)

`/api/chat` no longer goes straight to n8n. The gateway sends it to the Message API (`POST /chat`), which forwards the question to the n8n webhook and **logs every turn** to `hero.chat_logs`:

```
browser (session id) → gateway /api/chat → data_message-api /chat → n8n /webhook/ask-resume → Ollama
                                                  └→ hero.chat_logs (question, answer, status, latency, country, truncated IP, user-agent)
```

- Migration: `infra/postgres/migrations/003_chat_logs.sql` (apply as `hero_owner`, see the header of the file). Adds table `hero.chat_logs` and view `hero.chat_sessions` (one row per conversation); `hendro` (DBeaver) has `SELECT`.
- DBeaver: `SELECT * FROM hero.chat_sessions ORDER BY last_at DESC;` and `SELECT * FROM hero.chat_logs WHERE session_id = '…' ORDER BY id;`
- IP is stored truncated (IPv4 `/24`, IPv6 `/48`); country comes from Cloudflare's `CF-IPCountry`. Never the full IP.
- Back office → **Conversations** tab reads `GET /api/admin/chats` and can erase a conversation (`DELETE /api/admin/chats/{session}`). Auth: the same GitHub token as the back office, accepted only if GitHub says it can push to `hendrosaragih/hero` (checked by the API, cached 10 min, token never stored).
- A background warm-up (every 10 min, `WARM_INTERVAL`) keeps the LLM prompt cache hot so the first visitor question is not ~100 s. Warm-up calls are not logged.
- Rebuild + roll the API after code changes (keeps env vars/secrets; do not re-run `stack deploy` without `OWNER_EMAIL`/`SMTP_USER`):
  ```bash
  docker build -t hero/message-api:local services/message-api
  docker service update --force --no-resolve-image --image hero/message-api:local data_message-api
  ```
## Staff accounts, roles and docs (migration 004)
- Migration: `infra/postgres/migrations/004_rbac.sql` (apply as `hero_owner`, idempotent). Tables: `hero.roles`, `permissions`, `role_permissions`, `staff_users`, `staff_sessions`, `audit_log`, `product_docs`. The old `hero.users` table is not used.
- Roles: `superadmin` (everything), `engineer` (Conversations + Knowledge/RAG only), `visitor` (read-only: conversations, RAG list, API docs, product docs; no form messages because they contain e-mail addresses). The GitHub-token owner is always superadmin. Change the matrix with SQL on `hero.role_permissions`, not in the UI.
- Back office sign-in: "Staff account" (username + password, session token `hs_…` valid 12 h, 5 wrong passwords lock the account 15 min) or "GitHub token (owner)". New and reset users get a temporary password shown once and must change it at first sign-in (min. 10 characters). Passwords are hashed with scrypt; nothing secret is stored in Git.
- Each admin route declares its permission with `Depends(perm("..."))` in `services/message-api/app/`; the admin "API docs" tab is generated from those declarations, so docs cannot drift from enforcement.
- DBeaver (`hendro`) can read all new tables except `staff_users.password_hash` and `staff_sessions`.
- Create the first staff user from Back office → Users & roles (as owner). No gateway/Jenkins/stack change is needed: `/api/admin/` already proxies every `/admin/*` route.
- Migration `infra/postgres/migrations/005_product_docs.sql` (apply as `hero_owner`, idempotent): writes the 7 descriptive Product docs pages (overview, modules, roadmap, n8n-ai-engine, backoffice, architecture, runbook) and removes the old `access` page. Re-running it overwrites those slugs; edits to other slugs in the admin are kept. Keep module dates and role permissions in these pages in step with `modules.json` and `004_rbac.sql`.
