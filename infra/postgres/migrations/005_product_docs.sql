-- 005_product_docs.sql  --  descriptive product documentation shown in Back office -> Product docs.
-- Idempotent: re-running overwrites these pages with the text below (edits made in the admin UI to the same slugs are replaced).
-- Apply as hero_owner:  docker exec -i $(docker ps -qf name=data_postgres) psql -U hero_owner -d hero < 005_product_docs.sql
-- No secrets, passwords, tokens or phone numbers belong in these pages.
BEGIN;

DELETE FROM hero.product_docs WHERE slug = 'access';   -- merged into "backoffice"

INSERT INTO hero.product_docs (slug, title, sort_order, updated_by, body_md) VALUES

('overview', '🏠 Welcome to HERO', 10, 'system', $md$
# HERO — one personal domain, many small products

> **In one sentence:** HERO is a personal platform where a résumé, a photo gallery, a message box, an AI assistant and a growing set of AI tools live side by side, each one a small independent service behind a single front door.

## What a visitor sees
A fast public website (hosted free on GitHub Pages) that opens with the owner's profile and then lets visitors:
- read the **career journey**, education, skills, publications and writing, in **7 languages**, and download the résumé as a **CV / PDF**;
- browse the **Kaleidoscope** photo gallery;
- **leave a message** for the owner (instantly or scheduled);
- chat with **Hero-AI**, an assistant that answers questions about the owner's experience;
- follow the **AI Learning Path**, a 12-stage roadmap from Python and SQL to agentic AI and MLOps;
- preview the **upcoming AI modules** (Stock Advisor, Financial Planner, Travel Planner and more).

## What the owner and team see
A **back office** at `/admin/` where content is edited without coding, conversations and messages are read, documents are loaded into the AI knowledge base, and staff accounts with limited roles are managed. See the **Back office & roles** page.

## How it is built, in plain words
| Layer | What it is | Why |
|---|---|---|
| Public site | Static HTML/JSON on GitHub Pages | Free, fast, nothing to patch |
| Gateway | One nginx door for every API call | One place for rate limits, CORS and size limits |
| Message API | One FastAPI service | Messages, chat logging, staff login, permissions, documentation |
| Database | PostgreSQL (schema `hero`) | One reliable store for messages, chats, content copies, users and audit |
| AI engine | n8n workflows + Ollama (local LLM) | Visual, replaceable, no API bills |
| Knowledge base | pgvector + RustFS (S3 storage) | Search by meaning over uploaded documents |
| Delivery | GitHub → Jenkins → Docker Swarm | Push code, the cluster updates itself |

## Design principles
1. **Free or nearly free to run.** Static hosting, a local LLM, a free Cloudflare tunnel.
2. **Content lives in Git.** The back office saves one atomic commit; Git stays the source of truth and the database is a synchronised copy.
3. **Privacy by design.** Chats store a session id, country and a *shortened* IP, never the full IP. Passwords are hashed; secrets live in Docker secrets, not in Git.
4. **Small independent modules.** A module can be added, replaced or switched off without touching the others.
5. **Honest status.** Every module is labelled *live*, *planned* or *idea*, with a release month.

## Where things stand (December 2026)
- **5 modules are live:** Profile / Résumé, Kaleidoscope, Leave a Message, Hero-AI, AI Learning Path.
- **3 modules are planned for January 2027** and **2 ideas for February 2027** (see **Modules** and **Roadmap**).
- The AI engine runs on the owner's PC, so Hero-AI is available when Docker, n8n and the tunnel are running, and shows a polite offline note otherwise.
$md$),

('modules', '🧩 Modules — what each one does', 20, 'system', $md$
# The modules

Every module has a **status** (live, planned, idea) and a **release month** shown on the public site.

| Module | Status | Release | One-line purpose |
|---|---|---|---|
| Profile / Résumé | 🟢 Live | Apr 2026 | The public résumé, in 7 languages, with CV / PDF |
| Kaleidoscope | 🟢 Live | Apr 2026 | A photo gallery curated from the back office |
| Leave a Message | 🟢 Live | Apr 2026 | A message box with moderation and scheduled delivery |
| Hero-AI | 🟢 Live | Apr 2026 | A chatbot that answers questions about the owner's career |
| AI Learning Path | 🟢 Live | Dec 2026 | A step-by-step roadmap into AI and data |
| AI Stock Advisor (IDX) | 🟡 Planned | Jan 2027 | AI advice for an Indonesian-stock portfolio |
| AI Financial Planner | 🟡 Planned | Jan 2027 | A concrete monthly plan from income, spending and goals |
| AI Travel Planner | 🟡 Planned | Jan 2027 | Day-by-day itineraries from one prompt |
| AI Eval & Guardrails Lab | 💡 Idea | Feb 2027 | Benchmark prompts and models, test guardrails |
| AI Daily Journal | 💡 Idea | Feb 2027 | A private journal with an AI companion |

---

## 🟢 Live modules

### Profile / Résumé
**What the visitor gets:** a hero section with photo, headline and summary; connect buttons (LinkedIn, GitHub, Tableau Public, HackerRank, SoundCloud, e-mail, Medium); live statistics; core competencies; a **career journey** with a one-line flow ribbon and detailed timeline; education; certifications; publications and patents; awards; languages; writing on Medium; and a tech-stack section.
**Extras:** language switcher (English, Indonesian, Chinese, Spanish, German, French, Japanese), light / dark theme, **Export JSON**, and a print-ready A4 **CV / PDF** page whose layout follows the owner's Word CV. Years of experience are computed automatically from the career start date.
**Behind the scenes:** one file, `profile.json`, edited in the back office. Saving makes a Git commit, GitHub Actions publishes the site, and a worker copies the data into PostgreSQL so the AI can read it.

### Kaleidoscope
**What the visitor gets:** a grid of photos with captions and dates and a full-screen lightbox.
**Behind the scenes:** the owner drops photos into the back office; the browser compresses each one to WebP (max 1920 px) plus a 640 px thumbnail, and one commit publishes them. A sync worker also stores the images in PostgreSQL.

### Leave a Message
**What the visitor gets:** a short form (name, e-mail, message, optional send date, consent checkbox). Sent instantly or at a scheduled time, with a hidden honeypot field against bots and a limit of 5 messages per hour per person.
**Behind the scenes:** the main delivery path is an e-mail to the owner's inbox. A copy is stored in `hero.messages` so the owner can read it in the back office (Conversations → Website messages). The Message API can also deliver by SMTP on a schedule when switched to "own API" mode.

### Hero-AI
**What the visitor gets:** a chat panel (also a floating button) with three starter questions. It answers only about the owner's experience, skills, projects and publications, in short and polite replies.
**Behind the scenes:** question → gateway → Message API (logs the turn) → n8n workflow → profile text from PostgreSQL → local LLM → answer. Details on the **n8n & AI engine** page. When the owner's PC or Docker is off, the site shows a small offline note instead of an error.

### AI Learning Path
**What the visitor gets:** 12 ordered stages and 82 topics from foundations, Python, SQL and Excel through data analysis, data engineering, machine learning, deep learning (RNN / LSTM), LLMs and generative AI, agentic AI, MLOps / LLMOps, to a capstone and career stage. Each topic expands to curated links (docs, courses, books, practice, videos), with a **Video hub** of 25 verified channels. Ticking topics stores progress in the visitor's own browser.
**Next:** an "AI mentor" that answers study questions, built on the same n8n + RAG engine.

---

## 🟡 Planned — January 2027

### AI Stock Advisor (IDX)
The visitor enters **stock codes, lots and buy prices**. The AI returns, per stock, an action, sentiment and conviction, plus a **market briefing** (IHSG, MSCI, macro and policy), **global markets** (top 5 each for indices, commodities, crypto and currencies versus IDR) and a **calendar of local and global economic events**. Signals considered: fundamentals, technicals, news sentiment, foreign and broker flows, liquidity and ARA / ARB limits, ownership changes, concentration and stress scenarios.
**Today:** a clickable preview with illustrative numbers. **To build:** an n8n workflow (RAG + web-search sentiment + LLM), price and news data sources, an automatic calendar and a clear *"not investment advice"* disclaimer.

### AI Financial Planner
Turns income, spending and goals into a concrete monthly plan: budgets, an emergency fund and investment allocation, with **what-if scenarios** (salary, inflation, returns). An agent on n8n explains every figure.

### AI Travel Planner
A day-by-day itinerary from one prompt, with budget breakdown, route, weather and places via tool calls (maps, weather), exportable to PDF or calendar.

## 💡 Ideas — February 2027

### AI Eval & Guardrails Lab
The governance layer behind every AI module: side-by-side model and prompt evaluation, guardrail tests (PII, jailbreak, hallucination), an audit log and a scorecard per release.

### AI Daily Journal
A private journal with a gentle AI companion: quick daily entries, mood and energy tracking, a weekly AI summary. Private by default; entries are encrypted and never used for public answers.
$md$),

('roadmap', '🗓️ Roadmap & release plan', 30, 'system', $md$
# Roadmap

> **How to read this page:** modules ship roughly one wave at a time; the platform foundations grow in parallel so each new module is cheaper than the last.

## From idea to live — the lifecycle of a module
1. **💡 Idea** — one paragraph on the value and a rough feature list, shown on the public site.
2. **🟡 Planned** — a clickable **preview** (mock interface with illustrative data) so people can see the intent, plus a release month.
3. **🟢 Live** — backend, n8n workflow, back-office controls, logging and this documentation are in place; the module switches to *live* in `modules.json`.

## Module timeline
| When | What | Status |
|---|---|---|
| Apr 2026 | Profile / Résumé, Kaleidoscope, Leave a Message, Hero-AI | 🟢 Live |
| Dec 2026 | AI Learning Path | 🟢 Live |
| Dec 2026 | Back office: staff roles, API docs and product docs | 🔧 Built, published with the next release |
| Jan 2027 | AI Stock Advisor (IDX), AI Financial Planner, AI Travel Planner | 🟡 Planned |
| Feb 2027 | AI Eval & Guardrails Lab, AI Daily Journal | 💡 Idea |

## Platform foundations (in parallel)
| Quarter | Focus | What it unlocks |
|---|---|---|
| Q1 2027 | Own domain + Cloudflare **named tunnel**, Message API in the Jenkins pipeline, encrypted database backups | A stable public API address (today's free tunnel URL changes when the PC changes network) and hands-off backend deploys |
| Q2 2027 | **Single sign-on**, observability (Prometheus / Grafana / Loki), status page | Back-office login without a GitHub token and real monitoring |
| Q3 2027 | n8n + pgvector in production, an event bus (NATS) | The base for every AI module |
| Q4 2027 | Multi-node Swarm over VPN (cloud ARM nodes, multi-arch images), highly available managers | Resilience and scale |
| 2028 | Kubernetes evaluation, multi-tenant, disaster-recovery drills | Ready to be a product |

## What each next module needs
| Module | Needs | Main risk |
|---|---|---|
| AI Stock Advisor | Market-data and news sources, calendar feed, workflow, disclaimer | Data licensing and answer quality |
| AI Financial Planner | Calculation tools for the agent, scenario engine | Explainability of the numbers |
| AI Travel Planner | Maps and weather tools, PDF / calendar export | Tool-calling reliability on a small local model |
| AI Eval & Guardrails Lab | Test sets, scoring, audit tables | Defining useful metrics |
| AI Daily Journal | Encryption design, private storage | Privacy |

## Known constraints
- The AI engine runs on one PC, so heavy use or a cold model can make the **first answer slow** (up to about 100 s); later answers take roughly 7–16 s.
- Until a domain exists, the public chatbot address is a temporary tunnel URL that must be updated after the PC changes network.
- One Swarm manager means no high availability yet.
$md$),

('n8n-ai-engine', '🤖 Behind the scenes — n8n & the AI engine', 40, 'system', $md$
# n8n and the AI engine

> **n8n is the "brain wiring".** It is a visual workflow tool: each box (node) does one small job, and the lines between boxes show the order. The platform uses it so AI behaviour can be changed by editing a diagram instead of rewriting code.

## The cast
| Piece | Role | Where it runs |
|---|---|---|
| **n8n** | Runs the workflows; its own data lives in PostgreSQL database `n8n` | Docker, editor on port 5678 (local only) |
| **Ollama** | Runs the language model `qwen2.5:1.5b` for answers and `nomic-embed-text` for embeddings (768 numbers per chunk) | Docker, CPU only |
| **PostgreSQL** | Holds the profile text (`hero.content_files`) and the chat log | Docker Swarm stack `data` |
| **pgvector** | A separate PostgreSQL with vector search for uploaded documents | Docker (`hero-rag`) |
| **RustFS** | S3-compatible storage for the original uploaded files | Docker (`hero-rag`) |
| **Message API** | The only door n8n is called through; adds logging and permissions | Docker Swarm |

n8n webhooks are **private**: only the Message API can call them. A browser can never reach n8n directly.

## Workflow 1 — Hero-AI chat (`ask-resume`)
1. **Webhook** receives the visitor's question from the Message API.
2. **Knowledge: profile from Postgres** reads the owner's profile through a read-only database role.
3. **Build prompt** squeezes the profile into a compact context and adds the rules: answer only from the context, be short (max 3 sentences), refuse unrelated questions.
4. **LLM: Ollama qwen2.5** writes the answer (capped at about 140 tokens).
5. **Respond JSON** returns `{answer, model, ...}`.

The Message API then **logs the turn** in `hero.chat_logs`: a session id, the question and answer, status, latency, country and a shortened IP.

## Workflow 2 — Knowledge ingest (`rag-ingest`)
Triggered when staff upload a PDF, TXT or Markdown file (max 10 MB) in **Knowledge (RAG)**.
1. **Webhook** accepts the file, **stores the original in RustFS**, inserts a document row and answers *202 accepted* at once.
2. In the background it **extracts text** (PDF or plain text), **chunks** it (about 800 characters with 120 overlap), **embeds** every chunk with `nomic-embed-text` and **saves the vectors** in pgvector.
3. Status moves *processing → ready* (or *failed*).

## Workflow 3 — Knowledge ask (`rag-ask`)
1. **Embed the question** with the same model.
2. **Vector search** finds the 4 most similar chunks (cosine similarity, HNSW index).
3. **Build prompt** places those chunks in the context.
4. **LLM** answers using only that context and cites the sources with a score.

## Workflow 4 — Knowledge admin (`rag-admin`)
Lists documents, shows a document's **chunks with a vector preview** (dimensions, norm, first values) and **deletes** a document: the file in RustFS and every vector row together.

## Keeping it fast on a CPU
- A **warm-up** call every 10 minutes keeps the model loaded, so the first visitor question is not a ~100 s cold start.
- Both workflows use the **same context size** (4096). Different sizes force the model to reload, which takes minutes on a CPU.
- Large uploads can occupy the model for minutes while embedding; chat may be slow until the document is *ready*.
- The gateway allows **6 chat requests per minute per visitor**.

## Why this design
- **No API bills and no data leaving the machine** for the demo.
- **Swappable:** changing the model, the prompt or the data source is an edit in n8n.
- **Safe:** the model only sees the context it is given, and every chat is logged so answers can be reviewed.

## What comes next
The same engine will power the AI Learning Path mentor and the planned AI modules; the AI Eval & Guardrails Lab will test these workflows before release.
$md$),

('backoffice', '🛠️ Back office & roles', 50, 'system', $md$
# The back office

Open `/admin/`. It is a single page that talks to the Message API; the server decides what each person may do, the screen only hides what they cannot use.

## Two ways to sign in
| Sign-in | Who | Power |
|---|---|---|
| **GitHub token (owner)** | The repository owner, with a fine-grained token that can write to the repository | Always **superadmin**, and the only one who can edit site content |
| **Staff account** | Team members created in *Users & roles* | Exactly the permissions of their role |

Staff sessions last **12 hours**, can be ended with *Sign out*, and are ended automatically when an account is deactivated or its password is reset.

## What is in the menu
### Content *(owner only)*
- **Links, Profile, Experience, Gallery, Modules, Raw JSON** edit the public site. In **Experience** every role has separate **Group**, **Department** and **Team** fields, and a description line that starts with `- ` becomes a sub-point of the line above it (use `Label: text` for a bold label). **Save & publish** makes **one atomic Git commit** (with conflict checks), then GitHub Actions publishes the site in about a minute.

### Hero-AI
- **Conversations** — every Hero-AI chat grouped by visit (device, country, shortened IP, latency, failures), with search, statistics and *Erase*. A switch shows **Website messages** left through the form. A strip shows which database tables feed the page and their row counts.
- **Knowledge (RAG)** — drag-and-drop upload, document list with status, an eye icon to **inspect chunks and vectors**, delete, and a test box to ask the knowledge base.

### Access & docs
- **Users & roles** — create, change role, deactivate, reset password; the permission matrix; the audit log.
- **API docs** — generated from the running API, with the permission each endpoint needs.
- **Product docs** — this documentation (editable by superadmin).

## Roles
| Role | Intended for | Can do |
|---|---|---|
| **superadmin** | The owner | Everything, including users, audit and editing docs |
| **engineer** | People who run the AI | Conversations (read, erase) and Knowledge / RAG (list, upload, delete, ask) only |
| **visitor** | Read-only guests, reviewers | Read conversations, the knowledge-base list, API docs and product docs; **cannot change anything** |

### Permission matrix
| Permission | What it allows | superadmin | engineer | visitor |
|---|---|---|---|---|
| `overview.read` | See the data-source strip | ✅ | ✅ | ✅ |
| `chats.read` | Read Hero-AI conversations | ✅ | ✅ | ✅ |
| `chats.delete` | Erase a conversation | ✅ | ✅ | — |
| `messages.read` | Read form messages (contain e-mail addresses) | ✅ | — | — |
| `rag.read` | List documents, inspect chunks | ✅ | ✅ | ✅ |
| `rag.write` | Upload and delete documents | ✅ | ✅ | — |
| `rag.ask` | Test questions against the knowledge base | ✅ | ✅ | — |
| `users.manage` | Create, edit, deactivate users, reset passwords | ✅ | — | — |
| `audit.read` | Read the audit log | ✅ | — | — |
| `docs.api` | Read API docs | ✅ | — | ✅ |
| `docs.product` | Read product docs | ✅ | — | ✅ |
| `docs.write` | Edit product docs | ✅ | — | — |

> The matrix lives in the database tables `roles`, `permissions` and `role_permissions`. Changing it is a deliberate SQL change, not a button, so access cannot be widened by accident.

## Account safety
- Passwords are stored as **scrypt hashes**; the original is never kept. Minimum length **10 characters**.
- A new or reset user gets a **temporary password shown once**, and must choose their own at first sign-in.
- **5 wrong passwords lock the account for 15 minutes.**
- Admins cannot change their own role or deactivate themselves, so the system is never left without a superadmin.
- Every sign-in, failed attempt, user change, document upload / delete, chat erase and doc edit is written to the **audit log** with who, what, target and shortened IP.

## How to add a person
1. Sign in as owner (GitHub token) or superadmin.
2. **Access & docs → Users & roles → Add user**; pick the role.
3. Copy the temporary password and hand it over privately.
4. They sign in with **Staff account**, set a new password, and see only the tabs their role allows.
$md$),

('architecture', '🏗️ Architecture & data flows', 60, 'system', $md$
# Architecture

## The big picture
```
Visitor browser
   |  static pages                          |  API calls
   v                                        v
GitHub Pages (public site)      Cloudflare tunnel (free URL, for now)
                                            |
                                            v
                                 nginx gateway  (rate limits, CORS, size limits)
                                            |
                                            v
                                 Message API (FastAPI)
                                  |        |           |
                                  v        v           v
                            PostgreSQL   n8n (private webhooks)  GitHub API (owner check)
                            schema hero     |
                                            +--> Ollama (LLM + embeddings)
                                            +--> pgvector  (document vectors)
                                            +--> RustFS    (original files)
```

## Public routes and their limits
| Path | Goes to | Limit |
|---|---|---|
| `POST /api/messages` | Message API | 5 messages per hour per person, small body |
| `POST /api/chat` | Message API, then n8n | 6 per minute per visitor |
| `/api/admin/*` | Message API (needs a token) | 60 per minute, body up to 11 MB for uploads |
| everything else | Static website | none |

## Five flows worth knowing
**1. Editing content.** Back office → *Save & publish* → one Git commit → GitHub Actions deploys Pages → within about 2 minutes a worker copies `profile.json`, `modules.json`, `gallery.json` (and gallery images) into PostgreSQL. Git is the source of truth; the database is a copy.

**2. Asking Hero-AI.** Browser → gateway → Message API → n8n `ask-resume` → profile from PostgreSQL → local LLM → answer back; the Message API logs the turn.

**3. Leaving a message.** Form → e-mail to the owner (main path) and a copy saved in PostgreSQL via the API, so it appears in the back office.

**4. Loading knowledge.** Admin upload → Message API checks the role, the file type and size → n8n stores the file in RustFS, chunks, embeds and saves vectors → status *ready*.

**5. Signing in to the back office.** Staff: username and password → session token (12 h) → each request is checked against the role. Owner: GitHub token → the API asks GitHub whether the token may push to the repository (cached for 10 minutes) → superadmin.

## Data (PostgreSQL, schema `hero`)
| Area | Tables | Notes |
|---|---|---|
| Messages | `messages` | Status pending / sent / failed, scheduled delivery |
| Hero-AI | `chat_logs`, view `chat_sessions` | Anonymous: session id, country, shortened IP |
| Content copy | `content_files`, `modules`, `gallery_items`, `sync_runs` | Copy of the Git content |
| Access | `roles`, `permissions`, `role_permissions`, `staff_users`, `staff_sessions` | Passwords hashed, session tokens stored only as hashes |
| Governance | `audit_log` | Append-only trail |
| Docs | `product_docs` | This documentation |

Separate databases: `n8n` (workflow data) and `rag` on a pgvector server (documents, chunks, 768-dimension vectors).

## Security in layers
- Browser-visible surface is only the gateway; databases, n8n, object storage and the model are internal.
- Every admin route declares the permission it needs; the API docs are generated from those declarations.
- Secrets are Docker secrets or files outside Git; the repository contains none.
- Database roles are separate for the API, the owner (migrations), read-only analysis (DBeaver, which cannot read password hashes) and the n8n knowledge reader.
$md$),

('runbook', '📋 Operations runbook', 70, 'system', $md$
# Operations runbook

## Daily health check
| Check | How | Healthy |
|---|---|---|
| Gateway | `curl.exe http://localhost:8080/healthz` | `ok` |
| Services | `docker service ls` | all replicas `1/1` (web `2/2`) |
| Hero-AI | Ask a question in the chat | An answer within about 10–20 s (first one after a long idle can take ~100 s) |
| Content sync | Back office → Conversations → source strip | Rows present, recent update |

## Hero-AI says it is offline
1. Is **Docker Desktop** running? Start it.
2. Are the n8n, Ollama and tunnel containers up? (`hero-ai` compose project.)
3. Did the PC change network? The **free tunnel URL changes**: restart the tunnel container, copy the new `https://….trycloudflare.com/api/chat` into **Back office → Modules → Hero-AI → endpoint**, save. A permanent fix is a domain with a named tunnel (see Roadmap).

## Switching the AI on and off
The AI engine is separate Docker Compose projects (`hero-ai`, `hero-rag`). Stop them to free the CPU and RAM when not demoing; the public site shows a polite offline note.

## Deploying
| What changed | How it goes live |
|---|---|
| Site content (links, profile, gallery, modules) | Back office **Save & publish**, about 1–2 minutes |
| Site code (`apps/web/public/**`) | `git push` → GitHub Pages workflow. After pushing, check the version badge or the Actions run before saying it is live |
| Gateway or stack files | `git push` → Jenkins builds and runs the stack deploy |
| Message API code | Build `hero/message-api:local`, then `docker service update --force --image hero/message-api:local data_message-api` |
| Database change | Apply the SQL migration in `infra/postgres/migrations/` as `hero_owner` |

## Applying a migration
Migrations are numbered and idempotent. Current set: `001` base, `002` content sync, `003` chat logs, `004` roles and users, `005` product docs. Run each as the owner role, in order, once.

## Common problems
| Symptom | Likely cause | Fix |
|---|---|---|
| Chat 502 or very slow | Model cold, or a large document is being embedded | Wait for the document to be *ready*; the warm-up recovers the model |
| Chat 429 | Rate limit (6 per minute) | Wait a minute |
| Back office says "Unavailable" | API, Docker or tunnel is down, or the tunnel URL changed | Follow *Hero-AI says it is offline* |
| Staff cannot sign in | Wrong password, account locked (15 min) or deactivated | Superadmin resets the password or reactivates |
| "password_change_required" | A temporary password is still active | The user sets a new password at sign-in |
| New photo not in the database | Sync runs every 2 minutes and needs Docker running | Wait, or check the Message API logs |
| Pages did not update after push | The Pages workflow only runs when something under `apps/web/public/**` changed (an empty commit does not trigger it), or the deploy failed on GitHub's side | Change a file under that folder or re-run the workflow |

## Backups and privacy
- Git holds the content and code. Database dumps should be encrypted and stored away from the PC.
- Never paste passwords, tokens or phone numbers into product docs, the repository or chat logs.
- Chat logs hold no full IP addresses; erase a conversation in the back office on request.
$md$)

ON CONFLICT (slug) DO UPDATE
  SET title = EXCLUDED.title, body_md = EXCLUDED.body_md, sort_order = EXCLUDED.sort_order,
      updated_at = now(), updated_by = EXCLUDED.updated_by;

COMMIT;
