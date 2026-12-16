-- 003: Hero-AI conversation log. Apply as hero_owner:
--   docker exec -i $(docker ps -qf name=data_postgres) psql -U hero_owner -d hero < infra/postgres/migrations/003_chat_logs.sql
-- One row per question/answer turn. IP is stored truncated (IPv4 /24, IPv6 /48), never in full.
BEGIN;

CREATE TABLE IF NOT EXISTS hero.chat_logs (
  id          BIGSERIAL PRIMARY KEY,
  session_id  TEXT        NOT NULL,                 -- browser tab session (random, client generated)
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  question    TEXT        NOT NULL,
  answer      TEXT,
  status      TEXT        NOT NULL DEFAULT 'ok',    -- ok | error | timeout
  latency_ms  INT,
  lang        TEXT,
  country     TEXT,                                 -- from Cloudflare CF-IPCountry
  ip_prefix   TEXT,
  user_agent  TEXT
);
CREATE INDEX IF NOT EXISTS chat_logs_session_idx ON hero.chat_logs (session_id, id);
CREATE INDEX IF NOT EXISTS chat_logs_created_idx ON hero.chat_logs (created_at DESC);

-- Handy for DBeaver: one row per conversation
CREATE OR REPLACE VIEW hero.chat_sessions AS
SELECT session_id,
       min(created_at)                                AS first_at,
       max(created_at)                                AS last_at,
       count(*)                                       AS turns,
       count(*) FILTER (WHERE status <> 'ok')         AS errors,
       max(country)                                   AS country,
       (array_agg(ip_prefix ORDER BY id))[1]          AS ip_prefix,
       (array_agg(user_agent ORDER BY id))[1]         AS user_agent,
       (array_agg(question ORDER BY id))[1]           AS first_question
FROM hero.chat_logs
GROUP BY session_id;

GRANT SELECT, INSERT, DELETE ON hero.chat_logs TO message_app;
GRANT USAGE, SELECT ON SEQUENCE hero.chat_logs_id_seq TO message_app;
GRANT SELECT ON hero.chat_logs, hero.chat_sessions TO hendro;

COMMIT;

-- v2.6: the API reads the view for the admin Conversations tab
GRANT SELECT ON hero.chat_sessions TO message_app;
