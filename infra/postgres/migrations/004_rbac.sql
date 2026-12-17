-- 004: Back-office access control (RBAC), audit log and product docs. Apply as hero_owner:
--   docker exec -i $(docker ps -qf name=data_postgres) psql -U hero_owner -d hero < infra/postgres/migrations/004_rbac.sql
-- Idempotent: safe to run again. Existing tables (hero.users, messages, chat_logs ...) are NOT touched.
--
-- Model:  staff_users --(role_code)--> roles --< role_permissions >-- permissions
-- The repository owner (GitHub token) is always treated as `superadmin` by the API; staff_users are the
-- people who log in with username + password and only get the permissions of their role.
BEGIN;

CREATE TABLE IF NOT EXISTS hero.roles (
  code        TEXT PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]{1,30}$'),
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order  INT  NOT NULL DEFAULT 100
);

CREATE TABLE IF NOT EXISTS hero.permissions (
  code        TEXT PRIMARY KEY CHECK (code ~ '^[a-z]+\.[a-z]+$'),   -- <area>.<action>
  area        TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hero.role_permissions (
  role_code       TEXT NOT NULL REFERENCES hero.roles(code)       ON DELETE CASCADE ON UPDATE CASCADE,
  permission_code TEXT NOT NULL REFERENCES hero.permissions(code) ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY (role_code, permission_code)
);

CREATE TABLE IF NOT EXISTS hero.staff_users (
  id                   BIGSERIAL PRIMARY KEY,
  username             TEXT        NOT NULL CHECK (username ~ '^[A-Za-z0-9._-]{3,40}$'),
  display_name         TEXT        NOT NULL CHECK (length(display_name) BETWEEN 1 AND 80),
  email                TEXT,
  role_code            TEXT        NOT NULL REFERENCES hero.roles(code) ON UPDATE CASCADE,
  password_hash        TEXT        NOT NULL,                 -- scrypt$n$r$p$salt$hash, never plain text
  is_active            BOOLEAN     NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN     NOT NULL DEFAULT TRUE,    -- true for a temporary password
  failed_attempts      INT         NOT NULL DEFAULT 0,
  locked_until         TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by           TEXT,
  last_login_at        TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS staff_users_username_uq ON hero.staff_users (lower(username));

CREATE TABLE IF NOT EXISTS hero.staff_sessions (
  token_hash   TEXT PRIMARY KEY,                             -- sha256 of the bearer token; the token itself is never stored
  user_id      BIGINT      NOT NULL REFERENCES hero.staff_users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at   TIMESTAMPTZ NOT NULL,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_prefix    TEXT,
  user_agent   TEXT
);
CREATE INDEX IF NOT EXISTS staff_sessions_user_idx ON hero.staff_sessions (user_id);

CREATE TABLE IF NOT EXISTS hero.audit_log (
  id         BIGSERIAL PRIMARY KEY,
  at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor      TEXT        NOT NULL,                           -- username, or "github:owner"
  actor_role TEXT,
  action     TEXT        NOT NULL,                           -- e.g. user.create, rag.delete, auth.login_failed
  target     TEXT,
  detail     JSONB,
  ip_prefix  TEXT
);
CREATE INDEX IF NOT EXISTS audit_log_at_idx ON hero.audit_log (at DESC);

CREATE TABLE IF NOT EXISTS hero.product_docs (
  slug       TEXT PRIMARY KEY CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  title      TEXT        NOT NULL,
  body_md    TEXT        NOT NULL DEFAULT '',
  sort_order INT         NOT NULL DEFAULT 100,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT
);

-- ------------------------------------------------------------------ seed: permissions
INSERT INTO hero.permissions (code, area, description) VALUES
  ('overview.read',     'overview',  'See which database tables feed the back office'),
  ('chats.read',        'chats',     'Read Hero-AI conversations'),
  ('chats.delete',      'chats',     'Delete a Hero-AI conversation'),
  ('messages.read',     'messages',  'Read messages from the Leave a Message form (contains e-mail addresses)'),
  ('rag.read',          'rag',       'List knowledge-base documents and inspect chunks'),
  ('rag.write',         'rag',       'Upload and delete knowledge-base documents'),
  ('rag.ask',           'rag',       'Test questions against the knowledge base'),
  ('users.manage',      'users',     'Create, edit, deactivate users and reset passwords'),
  ('audit.read',        'users',     'Read the audit log'),
  ('docs.api',          'docs',      'Read the API documentation'),
  ('docs.product',      'docs',      'Read the product documentation'),
  ('docs.write',        'docs',      'Edit the product documentation')
ON CONFLICT (code) DO NOTHING;

-- ------------------------------------------------------------------ seed: roles
INSERT INTO hero.roles (code, name, description, sort_order) VALUES
  ('superadmin', 'Super admin', 'Full access, including user management.', 10),
  ('engineer',   'Engineer',    'Works on Hero-AI: conversations and the RAG knowledge base only.', 20),
  ('visitor',    'Visitor',     'Read-only: can look around the back office but cannot change anything.', 30)
ON CONFLICT (code) DO NOTHING;

-- superadmin: everything
INSERT INTO hero.role_permissions (role_code, permission_code)
SELECT 'superadmin', code FROM hero.permissions ON CONFLICT DO NOTHING;
-- engineer: RAG + conversations only
INSERT INTO hero.role_permissions (role_code, permission_code) VALUES
  ('engineer', 'overview.read'), ('engineer', 'chats.read'), ('engineer', 'chats.delete'),
  ('engineer', 'rag.read'), ('engineer', 'rag.write'), ('engineer', 'rag.ask')
ON CONFLICT DO NOTHING;
-- visitor: read-only (no e-mail addresses, no writes)
INSERT INTO hero.role_permissions (role_code, permission_code) VALUES
  ('visitor', 'overview.read'), ('visitor', 'chats.read'), ('visitor', 'rag.read'),
  ('visitor', 'docs.api'), ('visitor', 'docs.product')
ON CONFLICT DO NOTHING;

-- ------------------------------------------------------------------ seed: product docs (edit later in the back office)
INSERT INTO hero.product_docs (slug, title, body_md, sort_order, updated_by) VALUES
('overview', 'Product overview', E'# HERO platform\n\nOne personal domain with many independent modules behind a single gateway.\n\n## What is live\n- **Profile / Resume** and **Kaleidoscope** (photo gallery)\n- **Leave a Message** (stored in PostgreSQL, e-mailed to the owner)\n- **Hero-AI** chatbot (RAG over the resume, runs on a local LLM)\n- **AI Learning Path** (roadmap for AI and Data & Analytics)\n\n## What is next\n- AI Stock Advisor, AI Financial Planner, AI Travel Planner, AI Eval & Guardrails Lab, AI Daily Journal\n\nSee the Modules tab and the public site for status and release months.', 10, 'system'),
('architecture', 'Architecture', E'# Architecture\n\n```\nBrowser -> Cloudflare Tunnel -> nginx gateway -> Message API (FastAPI) -> PostgreSQL\n                                                      \\\\-> n8n (private webhooks) -> Ollama / pgvector / RustFS\n```\n\n- **Gateway**: nginx; the only entry point for the browser (`/api/messages`, `/api/chat`, `/api/admin/*`).\n- **Message API**: one FastAPI service for messages, chat logging, back-office auth (RBAC) and docs.\n- **n8n**: orchestrates the AI workflows; its webhooks are never exposed to the browser.\n- **Data**: PostgreSQL (schema `hero`), pgvector (`rag`), RustFS (S3 compatible object store).\n- **Public site**: static pages on GitHub Pages; CI/CD for the local stack runs on Jenkins.', 20, 'system'),
('access', 'Access and roles', E'# Access and roles\n\nThe back office has two ways to sign in:\n\n1. **GitHub token** (repository owner): full access, including editing site content.\n2. **Username and password** (staff): access depends on the role.\n\n| Role | What it can do |\n|---|---|\n| Super admin | Everything, including users and documentation |\n| Engineer | Conversations and the RAG knowledge base only |\n| Visitor | Read-only |\n\nEvery write action is recorded in the audit log.', 30, 'system'),
('runbook', 'Operations runbook', E'# Operations runbook\n\n- **Hero-AI is offline**: check that Docker Desktop, n8n, Ollama and the tunnel are running. A Cloudflare quick tunnel gets a new URL every time it restarts; update the chatbot endpoint in Modules and publish.\n- **First answer is slow**: the model is cold; the first question after a restart can take 1-3 minutes.\n- **Add a staff user**: Users tab -> New user -> share the temporary password; the person must change it at first login.\n- **Database changes**: numbered SQL files in `infra/postgres/migrations/`; never edit old ones.', 40, 'system')
ON CONFLICT (slug) DO NOTHING;

-- ------------------------------------------------------------------ grants
GRANT SELECT ON hero.roles, hero.permissions, hero.role_permissions TO message_app;
GRANT SELECT, INSERT, UPDATE ON hero.staff_users TO message_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON hero.staff_sessions TO message_app;
GRANT SELECT, INSERT ON hero.audit_log TO message_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON hero.product_docs TO message_app;
GRANT USAGE, SELECT ON SEQUENCE hero.staff_users_id_seq, hero.audit_log_id_seq TO message_app;

-- DBeaver read-only account: may read everything EXCEPT password hashes and session tokens
REVOKE ALL ON hero.staff_users, hero.staff_sessions FROM hendro;
GRANT SELECT (id, username, display_name, email, role_code, is_active, must_change_password, failed_attempts, locked_until, created_at, created_by, last_login_at)
  ON hero.staff_users TO hendro;
GRANT SELECT ON hero.roles, hero.permissions, hero.role_permissions, hero.audit_log, hero.product_docs TO hendro;

COMMIT;
