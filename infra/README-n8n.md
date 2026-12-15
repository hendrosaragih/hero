# AI engine — n8n + Ollama (desktop phase)

Chatbot **Ask My Resume** = an n8n workflow exposed as an HTTP API:

```
Site (GitHub Pages) ──POST {question, lang}──▶ https://<tunnel>/api/chat
  └▶ gateway nginx (rate limit 6/min/IP, CORS) ─▶ n8n webhook /webhook/ask-resume
       ├▶ Postgres hero.content_files (profile.json, synced from Git)   ← knowledge (read-only role n8n_kb)
       ├▶ Code: compact profile context + guarded system prompt
       ├▶ Ollama qwen2.5:1.5b (free, local, no API key)
       └▶ {"answer": "...", "model": "...", "source": "hero.content_files"}
```

| Item | Value |
|---|---|
| Compose file | `infra/compose.n8n.yml` (project `hero-ai`) |
| n8n editor | http://localhost:5678 (this PC only; owner account created on first visit) |
| n8n data | Postgres database `n8n` (role `n8n`) + volume `hero-ai_n8n_data` |
| Knowledge DB role | `n8n_kb` — read-only, `SELECT` on `hero.content_files`, `hero.modules` |
| LLM | Ollama, model `qwen2.5:1.5b` (volume `hero-ai_ollama_data`) |
| Workflow | `infra/n8n/workflows/ask-my-resume.json` (imported by CLI) |
| Public URL | Cloudflare quick tunnel (profile `tunnel`) → `https://*.trycloudflare.com/api/chat` |
| Secrets | `%USERPROFILE%\.hero-secrets\n8n.env` — `N8N_DB_PASSWORD`, `N8N_ENCRYPTION_KEY`, `N8N_KB_PASSWORD` (never in Git) |

## Commands (PowerShell, repo root)

```powershell
$envf = "$env:USERPROFILE\.hero-secrets\n8n.env"
docker compose --env-file $envf -f infra/compose.n8n.yml up -d                     # n8n + ollama
docker compose --env-file $envf -f infra/compose.n8n.yml --profile tunnel up -d    # + public quick tunnel
docker logs hero-ai-tunnel-1 2>&1 | Select-String trycloudflare                     # current public URL
docker exec hero-ai-ollama-1 ollama pull qwen2.5:1.5b                              # (re)download model
```

Test: `curl.exe -s -X POST http://localhost:8080/api/chat -H "Content-Type: application/json" -d "{\"question\":\"What does he do?\",\"lang\":\"en\"}"`

After the tunnel starts, paste `https://<random>.trycloudflare.com/api/chat` into **admin → Modules → Ask My Resume → Chatbot API**.
The quick-tunnel URL changes whenever the tunnel container restarts; a domain + named Cloudflare Tunnel (`infra/stack-tunnel.yml`) fixes that.

## Notes
- Laptop off → chatbot shows "offline" on the site; everything else stays up (GitHub Pages).
- Better answers later: swap the HTTP node to Gemini/Groq (free API key) or a bigger Ollama model (needs more RAM; Docker VM has ~3.9 GB).
- Moving to a server: copy this compose file, `n8n export:workflow --all` / `import:workflow`, point the tunnel at the new host.
