# HERO — Arsitektur, Stack, Akses & Roadmap Modul

> **HERO** adalah platform personal milik Hendro Pratama Saragih. Isinya satu domain dengan banyak modul, dibangun bertahap, dan setiap modul berupa microservice di belakang satu gateway.
> Versi dokumen: v1.1 · 15 Des 2026 · Sumber kebenaran: repo `hendrosaragih/hero` (branch `main`).

---

## 1. Ringkasan

| Aspek | Saat ini |
|---|---|
| Situs publik | GitHub Pages — `https://hendrosaragih.github.io/hero/` (statis, 7 bahasa, tema terang) |
| Back office | `https://hendrosaragih.github.io/hero/admin/` (login pakai GitHub token, simpan = 1 commit) |
| Runtime backend | Docker Swarm (Docker Desktop, node `docker-desktop` + `worker-1`) |
| CI/CD | GitHub → Jenkins (pollSCM) → GHCR → `docker stack deploy`; GitHub Actions → Pages |
| Data | PostgreSQL 17 (schema `hero`) |
| Akses publik backend | Cloudflare Tunnel (disiapkan, menunggu domain) |
| Modul live | Profile / Resume, Kaleidoscope, Leave a Message (Des 2026) |

---

## 2. Diagram arsitektur

```mermaid
flowchart LR
  subgraph Internet
    V[Pengunjung] -->|HTTPS| GP[GitHub Pages<br/>/HERO/]
    O[Owner] -->|token| ADM[/admin back office/]
    ADM -->|Git Data API<br/>1 commit| GH[(GitHub repo<br/>hendrosaragih/hero)]
    GP -->|form Titip Pesan| FS[FormSubmit.co<br/>sementara]
    GP -.->|nanti: api.domain| CF[Cloudflare Edge]
  end
  GH -->|Actions| GP
  GH -->|pollSCM H/2| J[Jenkins :8085]
  J -->|build & push| R[(ghcr.io<br/>platform-web)]
  J -->|stack deploy| SW

  subgraph SW[Docker Swarm — docker-desktop]
    direction LR
    CFD[cloudflared<br/>stack tunnel] --> GW[gateway nginx :8080<br/>stack platform]
    GW --> WEB[web x2<br/>stack platform]
    GW -->|/api/messages| API[message-api<br/>FastAPI · stack data]
    API --> PG[(postgres 17<br/>stack data)]
    API -->|SMTP| MAIL[Gmail → inbox owner]
  end
  CF --> CFD
  PX[pg-proxy socat<br/>127.0.0.1:5433] --> PG
  DB[DBeaver] --> PX
```

Semua service backend tergabung di overlay network **`hero_backend`** (attachable). Stack `platform` juga punya network internal `platform`.

---

## 3. Inventaris stack & service

| Stack / file | Service | Image | Port | Catatan |
|---|---|---|---|---|
| `platform` · `infra/stack-web.yml` (+ `stack-pin-desktop.yml`) | `web` ×2 | `ghcr.io/hendrosaragih/platform-web:<build>-<sha>` | — | nginx statis berisi `apps/web/public` |
| | `gateway` | `nginx:1.27-alpine` | `8080` | Config `gateway_conf_<hash>`; route `/` → web, `/api/messages` → message-api, `/healthz` |
| `data` · `infra/stack-data.yml` | `postgres` | `postgres:17-alpine` | — (lewat proxy) | Volume `data_pgdata`, di-pin ke docker-desktop, init `infra/postgres/init/01-init.sh` |
| | `message-api` | `hero/message-api:local` | 8000 (internal) | FastAPI. Rate limit 5/jam per hash IP, pesan terjadwal, SMTP |
| `tunnel` · `infra/stack-tunnel.yml` | `cloudflared` | `cloudflare/cloudflared:2026.12.0` | — | Menunggu token dan domain |
| Compose `jenkins` · `infra/jenkins/compose.jenkins.yml` | `jenkins` | `platform-jenkins:local` (LTS JDK21 + docker CLI 27) | `8085` | Mount `docker.sock`; job `platform-web` |
| Compose `dbeaver-proxy` · `infra/compose.dbeaver.yml` | `pg-proxy` | `alpine/socat` | `127.0.0.1:5433` | Port Swarm tidak tembus ke Windows; 5432 dipakai PostgreSQL 18 lokal |
| Compose `platform-local` · `infra/compose.local.yml` | gateway/web/portal | — | `8090` | Lingkungan uji lokal path-based |
| GitHub Actions · `.github/workflows/pages.yml` | — | — | — | Validasi JSON lalu deploy `apps/web/public` ke Pages |

### Teknologi per lapisan

| Lapisan | Teknologi |
|---|---|
| Frontend | HTML + vanilla JS, Tailwind CDN 3.4, Lucide, Simple Icons, i18n 7 bahasa (en, id, zh, es, de, fr, ja) |
| Konten | `profile.json`, `modules.json`, `gallery.json` + `gallery/*.webp` |
| Back office | GitHub REST (Contents and Git Data API), fine-grained PAT, kompres foto ke WebP di browser |
| Backend | Python 3.12, FastAPI, psycopg 3 (pool), Uvicorn |
| Data | PostgreSQL 17 |
| Orkestrasi | Docker Swarm, overlay network, Docker secrets/configs |
| CI/CD | Jenkins pipeline (`Jenkinsfile`), GHCR, GitHub Actions |
| Edge | Cloudflare (DNS, TLS, Tunnel) — fase berikutnya |

---

## 4. Alur kerja

**Ubah konten (tanpa coding):** login ke admin, edit, lalu **Save & publish**.
Hasilnya 1 commit atomik ke `main`. GitHub Actions lalu deploy ke Pages (±1 menit), dan Jenkins membangun ulang image web untuk Swarm.

**Ubah kode:** commit lalu `git push`.
- Pages workflow (jika `apps/web/public/**` berubah).
- Jenkins: build `docker build --pull` → tag `<BUILD>-<sha7>` & `latest` → push GHCR → `docker stack deploy` dengan `GATEWAY_CONF_VER` = hash `default.conf`.

**Titip Pesan:**
- *Saat ini:* form di Pages mengirim POST ke FormSubmit.co, lalu email masuk ke inbox owner.
- *Target:* form → `https://api.<domain>/api/messages` → Cloudflare Tunnel → gateway → message-api.
  - Pesan disimpan di `hero.messages` dengan status `pending`.
  - Loop pengiriman (tiap 30 detik) mengirim email lewat SMTP saat `deliver_at <= now()`.
  - Status berubah jadi `sent` atau `failed`, maksimal 5 kali percobaan.
- Cara berpindah: admin → Modules → Leave a Message → Delivery = **Own API**.

---

## 5. Model data (schema `hero`)

| Tabel | Kolom penting | Fungsi |
|---|---|---|
| `messages` | `id`, `name`, `email`, `body`, `lang`, `page`, `deliver_at`, `status` (pending/sent/failed/spam/archived), `attempts`, `last_error`, `ip_hash`, `user_agent`, `created_at`, `sent_at` | Pesan pengunjung dan antrean kirim terjadwal |
| `users` | `id`, `email` (unik), `name`, `role` (owner/admin/viewer), `password_hash`, `is_active`, `created_at`, `last_login_at` | Manajemen user (dipakai di fase SSO) |
| `content_files` | `name` (profile/modules/gallery.json), `data` JSONB, `sha256`, `synced_at` | Salinan konten situs (mirror dari GitHub) |
| `modules` | `id`, `name`, `status`, `release`, `sort_order`, `data` JSONB | Kartu modul, satu baris per modul |
| `gallery_items` | `src`, `thumb`, `caption`, `taken_on`, `width`, `height`, `sort_order`, `image` BYTEA, `thumb_image` BYTEA, `image_bytes` | Foto Kaleidoscope **termasuk file gambarnya** |
| `sync_runs` | `started_at`, `finished_at`, `changed`, `error` | Log sinkronisasi (hanya yang ada perubahan/error) |

**Content sync:** worker di `message-api` (`app/sync.py`) menarik `profile.json`, `modules.json`, `gallery.json` + gambar baru dari `raw.githubusercontent.com/hendrosaragih/hero/main/apps/web/public/` setiap 120 detik, lalu meng-upsert ke tabel di atas (hapus baris yang sudah dihapus di admin). Alur upload: admin → commit GitHub → Pages live + DB tersinkron ±2–7 menit (cache raw GitHub). Migrasi: `infra/postgres/migrations/002_content.sql`.

Index: `messages_due_idx` (pesan pending per `deliver_at`), `messages_ip_idx` (rate limit).
Privasi: yang disimpan hanya **hash IP ber-salt**, bukan IP mentah.

---

## 6. Akses & kredensial

> **Aturan:** password dan token **tidak pernah** ditulis ke Git. Tabel di bawah hanya menyebut *username* dan *lokasi* penyimpanan rahasianya.

| Sistem | URL / host | User | Lokasi rahasia | Hak |
|---|---|---|---|---|
| Back office | `/HERO/admin/` | akun GitHub owner | Fine-grained PAT (repo `HERO`, Contents R/W), dibuat di GitHub; disimpan di browser jika "remember" dicentang | Commit konten |
| Jenkins | `http://localhost:8085` | `admin` | Diatur owner di Jenkins. **Ganti dari password default** | Admin Jenkins |
| Jenkins → GHCR | credential `ghcr-cred` | `hendrosaragih` | Jenkins Credentials (classic PAT `write:packages`) | Push image |
| Postgres — DBeaver | `localhost:5433` / db `hero` | `hendro` | `pg_dbeaver_password` | **Read-only** (SELECT schema `hero`) |
| Postgres — aplikasi | `data_postgres:5432` (internal) | `message_app` | `pg_app_password` | SELECT/INSERT/UPDATE `messages`, SELECT `users` |
| Postgres — owner | `data_postgres:5432` (internal / proxy) | `hero_owner` | `pg_password` | Superuser DB (hanya untuk maintenance) |
| SMTP | `smtp.gmail.com:465` | alamat Gmail (`SMTP_USER`) | secret `smtp_password` (Gmail App Password) — **belum diisi** | Kirim email |
| Cloudflare Tunnel | Zero Trust dashboard | akun Cloudflare owner | secret `cf_tunnel_token` — **belum dibuat** | Expose `api.<domain>` |

Semua secret Postgres ada di **Docker secrets** (`docker secret ls`). Salinan lokal ada di `%USERPROFILE%\.hero-secrets\hero-db.env` (di luar repo; jangan di-commit atau dibagikan).
Rotasi password mengikuti prosedur di `infra/README-data.md`.

### Peta port (host Windows)

| Port | Service |
|---|---|
| 5432 | PostgreSQL 18 lokal milik Windows (bukan HERO) |
| 5433 | HERO Postgres via `pg-proxy` (127.0.0.1 saja) |
| 8080 | Gateway Swarm (catatan: kadang tidak tembus ke Windows, lihat troubleshooting) |
| 8085 | Jenkins |
| 8090 | Lingkungan lokal compose |

---

## 7. Operasional cepat

```bash
docker service ls                                   # status semua service
docker service logs -f data_message-api             # log API pesan
curl.exe http://localhost:8080/healthz              # gateway (jika port Swarm tembus)
docker compose -f infra/compose.dbeaver.yml up -d   # nyalakan akses DBeaver
docker exec -it $(docker ps -qf name=data_postgres) psql -U hero_owner -d hero
```

Troubleshooting port Swarm dari Windows: restart Docker Desktop atau jalankan `wsl --shutdown`. Untuk akses lokal, gunakan compose (`:8090`, `:5433`).

---

## 8. Roadmap modul — rilis tiap bulan

Prinsip: **satu modul per bulan**. Setiap modul memakai fondasi yang sama: gateway, Postgres, n8n/LLM, dan observability. Jadi tiap rilis menambah nilai sekaligus memperkuat platform.

| Rilis | Modul | Status | Nilai inti |
|---|---|---|---|
| **Des 2026** | Kaleidoscope | Live (rilis pertama) | Cerita visual: momen, tempat, dan proyek dalam satu galeri yang bisa dikurasi tanpa coding |
| **Des 2026** | Profile / Resume | Live | CV hidup 7 bahasa, ekspor JSON/PDF, selalu sinkron lewat back office |
| **Des 2026** | Leave a Message (Titip Pesan) | Live | Saluran kontak pribadi: tiap pesan langsung ke inbox owner; berikutnya tersimpan & terjadwal di DB |
| **Jan 2027** | Ask My Resume (AI Chatbot) | Planned | Recruiter bisa "mewawancarai" CV 24/7 dengan jawaban bersumber (RAG) |
| **Feb 2027** | IDX Stock Journal | Planned | Jurnal trading IDX yang disiplin: P/L, sinyal, dan alert otomatis |
| **Mar 2027** | AI Financial Planner | Planned | Rencana keuangan bulanan yang konkret dan bisa dijelaskan oleh agen AI |
| **Apr 2027** | AI Travel Planner | Planned | Itinerary harian lengkap dengan anggaran dari satu prompt |
| **Mei 2027** | AI Eval & Guardrails Lab | Idea | Lapisan tata kelola: tiap modul AI terukur, aman, dan teraudit |

### Detail dan nilai tiap modul

#### Kaleidoscope — *rilis Des 2026, live*
- **Masalah:** foto dan cerita proyek tersebar di banyak tempat dan tidak menggambarkan sisi personal.
- **Nilai:** portofolio visual yang membuat profil terasa manusiawi. Owner mengunggah langsung dari admin; foto dikompres otomatis (WebP ≤1920 px + thumbnail) sehingga situs tetap cepat.
- **Fitur:** grid + lightbox, caption dan tanggal, urutan drag/naik-turun, commit atomik.
- **Berikutnya:** album/tag, EXIF lokasi opsional, versi "story" bulanan.
- **Ukuran sukses:** waktu muat < 2 detik di 4G; unggah sampai tayang < 2 menit.

#### Profile / Resume — *live*
- **Nilai:** satu sumber kebenaran untuk karier. Satu kali update tampil di web, PDF, dan JSON Resume, dalam 7 bahasa.
- **Berikutnya (Fase 1):** Profile API + Postgres, ekspor PDF ATS-friendly, JSON Resume standar, riwayat versi.
- **Ukuran sukses:** update konten < 1 menit tanpa menyentuh kode.

#### Leave a Message — *live Des 2026*
- **Masalah:** email publik rawan spam, dan pengunjung tidak punya cara sopan untuk "menitipkan" pesan.
- **Nilai:** pesan tersimpan permanen (Postgres), bisa **dijadwalkan** (misalnya ucapan ulang tahun), dan dilindungi rate limit, honeypot, serta hash IP.
- **Fitur:** form 7 bahasa, jadwal kirim, notifikasi email; berikutnya Telegram/WhatsApp, moderasi di admin, dan balas dari dashboard.
- **Ukuran sukses:** 0 spam tembus, waktu kirim < 1 menit dari jadwal.

#### Ask My Resume — *Jan 2027*
- **Masalah:** recruiter hanya membaca sekilas, sehingga konteks pengalaman hilang.
- **Nilai:** asisten AI yang menjawab "Apa pengalaman Hendro dengan Kafka?" lengkap dengan **sumber** dari CV, artikel Medium, dan repo GitHub. Ini sekaligus showcase keahlian RAG/agentic secara langsung.
- **Teknologi:** n8n workflow, embedding + pgvector, LLM via API, guardrail PII.
- **Ukuran sukses:** jawaban ber-sitasi ≥ 95%, latensi < 5 detik.

#### IDX Stock Journal — *Feb 2027*
- **Nilai:** jurnal trading yang mencatat entry/exit, P/L, dan alasan, lalu memberi alert harga/volume dan ringkasan mingguan berbasis AI. Membangun disiplin, bukan sekadar menebak.
- **Teknologi:** worker harga terjadwal, Postgres time-series, notifikasi Telegram.
- **Ukuran sukses:** 100% transaksi tercatat; alert < 1 menit.

#### AI Financial Planner — *Mar 2027*
- **Nilai:** mengubah angka pemasukan/pengeluaran menjadi rencana bulanan (anggaran, dana darurat, alokasi investasi) dengan simulasi *what-if* dan penjelasan langkah demi langkah dari agen AI.
- **Ukuran sukses:** rencana dihasilkan < 10 detik, asumsi selalu ditampilkan.

#### AI Travel Planner — *Apr 2027*
- **Nilai:** itinerary per hari dari satu prompt, lengkap dengan rute, cuaca, rincian anggaran, dan ekspor ke PDF/kalender. Use case agentic dengan tool-calling nyata.
- **Ukuran sukses:** itinerary siap pakai tanpa edit manual ≥ 80%.

#### AI Eval & Guardrails Lab — *Mei 2027*
- **Nilai:** setiap modul AI diukur, bukan diasumsikan. Isinya benchmark prompt/model berdampingan, uji PII/jailbreak/halusinasi, scorecard per rilis, dan audit log. Pengalaman tata kelola AI di perbankan diterapkan di proyek pribadi.
- **Ukuran sukses:** tiap rilis AI punya scorecard; regresi kualitas terdeteksi sebelum live.

### Roadmap platform (fondasi)

| Kuartal | Fokus | Hasil |
|---|---|---|
| Q1 2027 | Domain + Cloudflare Tunnel, Message API ke Jenkins, backup DB terenkripsi | API publik aman, deploy backend otomatis |
| Q2 2027 | Platform Core: SSO (tabel `users`), observability (Prometheus/Grafana/Loki), status page | Login admin tanpa GitHub token, monitoring |
| Q3 2027 | pgvector + n8n produksi, event bus (NATS) | Fondasi modul AI |
| Q4 2027 | Multi-node Swarm via VPN (Oracle ARM, image multi-arch), HA manager | Ketahanan & skala |
| 2028 | Evaluasi Kubernetes, multi-tenant, DR drill | Siap produk |

---

## 9. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Manager Swarm tunggal (tanpa HA) | Backup volume `data_pgdata` terjadwal; rencana 3 manager di Q4 2027 |
| Port Swarm tidak tembus ke Windows | Akses lokal via compose proxy; publik via Cloudflare Tunnel (outbound) |
| Token admin bocor | Fine-grained PAT 1 repo, masa berlaku pendek, bisa dicabut kapan saja |
| FormSubmit pihak ketiga | Sementara saja; pindah ke Message API setelah Tunnel aktif |
| Data hanya di laptop | Dump `pg_dump` terenkripsi ke storage terpisah (Q1 2027) |
