#!/bin/sh
# Runs once, on the first start of an empty data volume (docker-entrypoint-initdb.d).
# Passwords come from Docker secrets — never from this file.
set -eu

APP_PW="$(cat /run/secrets/pg_app_password)"
RO_PW="$(cat /run/secrets/pg_dbeaver_password)"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_pw="$APP_PW" -v ro_pw="$RO_PW" <<'SQL'
-- Roles ---------------------------------------------------------------
CREATE ROLE message_app LOGIN PASSWORD :'app_pw';   -- used by the Message API
CREATE ROLE hendro      LOGIN PASSWORD :'ro_pw';    -- DBeaver (read-only)

-- Schema --------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS hero AUTHORIZATION CURRENT_USER;

-- Users (user management; admin/back office accounts later)
CREATE TABLE hero.users (
  id            BIGSERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('owner', 'admin', 'viewer')),
  password_hash TEXT,                       -- argon2/bcrypt hash only, never plain text
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);

-- Messages left by visitors ("Titip Pesan")
CREATE TABLE hero.messages (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
  email       TEXT NOT NULL CHECK (length(email) <= 120),
  body        TEXT NOT NULL CHECK (length(body) BETWEEN 10 AND 2000),
  lang        TEXT,
  page        TEXT,
  deliver_at  TIMESTAMPTZ NOT NULL DEFAULT now(),   -- scheduled delivery
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'spam', 'archived')),
  attempts    INT  NOT NULL DEFAULT 0,
  last_error  TEXT,
  ip_hash     TEXT,                                 -- salted hash, not the raw IP
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at     TIMESTAMPTZ
);
CREATE INDEX messages_due_idx ON hero.messages (deliver_at) WHERE status = 'pending';
CREATE INDEX messages_ip_idx  ON hero.messages (ip_hash, created_at);

-- Grants --------------------------------------------------------------
GRANT CONNECT ON DATABASE hero TO message_app, hendro;
GRANT USAGE ON SCHEMA hero TO message_app, hendro;
GRANT SELECT, INSERT, UPDATE ON hero.messages TO message_app;
GRANT SELECT ON hero.users TO message_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA hero TO message_app;
GRANT SELECT ON ALL TABLES IN SCHEMA hero TO hendro;
ALTER DEFAULT PRIVILEGES IN SCHEMA hero GRANT SELECT ON TABLES TO hendro;
ALTER ROLE message_app SET search_path = hero;
ALTER ROLE hendro      SET search_path = hero;
SQL
