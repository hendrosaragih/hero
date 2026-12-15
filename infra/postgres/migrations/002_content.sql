-- 002: content mirror (Git → Postgres). Apply as hero_owner:
--   docker exec -i $(docker ps -qf name=data_postgres) psql -U hero_owner -d hero < infra/postgres/migrations/002_content.sql
BEGIN;

-- Raw JSON files from the repo (profile.json, modules.json, gallery.json)
CREATE TABLE IF NOT EXISTS hero.content_files (
  name       TEXT PRIMARY KEY,
  data       JSONB NOT NULL,
  sha256     TEXT NOT NULL,
  synced_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Module cards (one row per module in modules.json)
CREATE TABLE IF NOT EXISTS hero.modules (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  status      TEXT,
  release     TEXT,
  sort_order  INT NOT NULL,
  data        JSONB NOT NULL,
  synced_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Kaleidoscope photos, including a copy of the image bytes
CREATE TABLE IF NOT EXISTS hero.gallery_items (
  src          TEXT PRIMARY KEY,           -- e.g. gallery/abc-sunset.webp
  thumb        TEXT,
  caption      TEXT,
  taken_on     DATE,
  width        INT,
  height       INT,
  sort_order   INT NOT NULL,
  content_type TEXT,
  image        BYTEA,                      -- full image (WebP ≤1920px)
  thumb_image  BYTEA,
  image_bytes  INT GENERATED ALWAYS AS (octet_length(image)) STORED,
  first_seen   TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sync log
CREATE TABLE IF NOT EXISTS hero.sync_runs (
  id          BIGSERIAL PRIMARY KEY,
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  changed     TEXT[],
  error       TEXT
);

GRANT SELECT, INSERT, UPDATE, DELETE ON hero.content_files, hero.modules, hero.gallery_items, hero.sync_runs TO message_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA hero TO message_app;
GRANT SELECT ON ALL TABLES IN SCHEMA hero TO hendro;
COMMIT;
