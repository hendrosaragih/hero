# HERO RAG (documents → vectors → answers)

```
admin "Knowledge (RAG)" ──HTTPS (owner GitHub token)──▶ gateway /api/admin/rag/* ──▶ Message API (checks owner, type, size)
                                                                                         │ private network hero_backend
                                                                                         ▼
 n8n  rag-upload : RustFS (S3)  ─▶ Extract text (PDF/TXT/MD) ─▶ chunk (~800 chars, 120 overlap) ─▶ Ollama nomic-embed-text (768-d) ─▶ pgvector
 n8n  rag-ask    : embed question ─▶ pgvector cosine top-4 ─▶ Ollama qwen2.5:1.5b (answers only from the chunks) ─▶ answer + sources
 n8n  rag-admin  : list / delete (file in RustFS + rows in pgvector)
```

| Part | Where | Access (this PC only) |
|---|---|---|
| Source files | RustFS (S3-compatible, replaces MinIO), bucket `documents` | S3 `localhost:9000`, console `http://localhost:9001` |
| Vectors | pgvector (Postgres 17), DB `rag`: `documents`, `chunks` (HNSW cosine) | DBeaver `localhost:5434`, db `rag`, user `rag` |
| Embedding / LLM | Ollama `nomic-embed-text`, `qwen2.5:1.5b` | n8n only |
| Orchestration | n8n workflows `infra/n8n/workflows/rag-*.json` | `http://localhost:5678` |
| Milvus (optional) | profile `milvus`: Milvus standalone (embedded etcd) + Attu | WebUI `http://localhost:9091/webui`, Attu `http://localhost:3000` |

MinIO note: the official MinIO community images were removed from Docker Hub/quay (late 2025), so RustFS is used. It speaks the same
S3 API, so n8n's S3 node, `curl --aws-sigv4`, boto3 and `mc` all work.

## Start
```powershell
docker compose --env-file "$env:USERPROFILE\.hero-secrets\rag.env" -f infra/compose.rag.yml up -d            # RustFS + pgvector
docker exec hero-ai-ollama-1 ollama pull nomic-embed-text
Get-Content infra/rag/001_schema.sql | docker exec -i hero-rag-pgvector-1 psql -U rag -d rag                    # once
# n8n credentials "HERO RAG (pgvector)" (id pgHeroRag000001) and "HERO RAG (S3 RustFS)" (id s3HeroRag000001) are created
# from rag.env with `n8n import:credentials` (never committed); create bucket `documents` once in the RustFS console.
# Import workflows, then publish + restart n8n (import deactivates them):
#   n8n import:workflow --input=...; n8n publish:workflow --id=hRagIngest00001 / hRagAsk000000001 / hRagAdmin0000001
```
Secrets live in `%USERPROFILE%\.hero-secrets\rag.env` (`S3_ACCESS_KEY`, `S3_SECRET_KEY`, `RAG_DB_PASSWORD`), never in Git.

## Milvus demo mode (heavy: ~2 GB RAM, this PC has 7.6 GB)
```powershell
docker compose --env-file "$env:USERPROFILE\.hero-secrets\rag.env" -f infra/compose.rag.yml --profile milvus up -d milvus attu
docker compose -f infra/compose.rag.yml --profile milvus stop milvus attu          # when done
```
Not wired into the n8n workflows yet (pgvector is the live store). To demo Milvus, add n8n's "Milvus Vector Store" node pointing to `milvus:19530`.

## Rules learned
- Keep `num_ctx` identical in every workflow that calls the chat model (4096): a different value reloads the model runner (minutes on CPU).
- Embedding requests set `keep_alive: 24h`; Ollama runs with `OLLAMA_MAX_LOADED_MODELS=2` so chat + embedding models stay loaded.
- Cloudflare cuts a request at ~100 s: uploads respond immediately (`processing`) and the admin polls; a cold first question can exceed that.
- Only text-based PDFs (scans need OCR). Max 10 MB, 120 chunks per document.

## DBeaver
```sql
SELECT id, filename, bytes, chunks, status, created_at FROM documents ORDER BY id DESC;
SELECT d.filename, c.chunk_index, left(c.content, 120) FROM chunks c JOIN documents d ON d.id = c.document_id ORDER BY d.id, c.chunk_index;
```
