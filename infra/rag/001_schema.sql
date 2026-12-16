-- RAG store (database "rag" in the hero-rag pgvector container). nomic-embed-text = 768 dimensions.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
  id          BIGSERIAL PRIMARY KEY,
  filename    TEXT NOT NULL,
  bucket      TEXT NOT NULL DEFAULT 'documents',
  object_key  TEXT NOT NULL UNIQUE,        -- key inside the S3 bucket (RustFS)
  bytes       BIGINT,
  mime        TEXT,
  chunks      INT NOT NULL DEFAULT 0,
  status      TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','ready','failed')),
  error       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chunks (
  id          BIGSERIAL PRIMARY KEY,
  document_id BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  chunk_index INT NOT NULL,
  content     TEXT NOT NULL,
  embedding   vector(768) NOT NULL,
  UNIQUE (document_id, chunk_index)
);
CREATE INDEX IF NOT EXISTS chunks_embedding_hnsw ON chunks USING hnsw (embedding vector_cosine_ops);
