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
