# Platform AI Microservices — Project Context & Roadmap 2026–2028
Pemilik: Hendro Pratama Saragih | Versi: v1.9 | Update: 15 Des 2026
> File ini = sumber konteks tunggal. Tempel/unggah ke LLM mana pun (Claude, Gemini, DeepSeek, dll). Setiap sesi brainstorming, tambahkan entri di **Changelog** di bawah.

## 1. Visi
Satu domain, banyak modul, dibangun bertahap dengan LLM coding tools (Claude Code, Antigravity, OpenCode). Tiap modul = microservice independen di belakang satu gateway.

## 2. Modul (rilis 1 modul / bulan — detail & nilai: `docs/ARCHITECTURE.md` §8)
| Rilis | Modul | Status |
|---|---|---|
| Des 2026 | Kaleidoscope (galeri) | Live — rilis pertama |
| Des 2026 | Profile / Resume | Live |
| Des 2026 | Leave a Message (Titip Pesan) | Live — email ke inbox owner via FormSubmit |
| Jan 2027 | Ask My Resume (AI Chatbot RAG) | Planned |
| Feb 2027 | IDX Stock Journal | Planned |
| Mar 2027 | AI Financial Planner | Planned |
| Apr 2027 | AI Travel Planner | Planned |
| Mei 2027 | AI Eval & Guardrails Lab | Idea |
Fondasi (Platform Core: SSO, gateway, observability, event bus) berjalan paralel per kuartal.

## 3. Arsitektur (target)
- Satu domain: `app.domain` (shell), `api.domain` (gateway), `profile.domain`, `chat.domain`, `pesan.domain`; atau path-based `/profile`, `/chat`.
- DNS + TLS + proteksi: Cloudflare (free). Akses publik tanpa buka port: Cloudflare Tunnel.
- Runtime: Docker Swarm + Traefik (lanjutan dari cluster yang sudah ada); opsi evaluasi Kubernetes di 2028.
- Data: PostgreSQL (satu DB per service), Redis, pgvector untuk RAG; event bus NATS/RabbitMQ.
- Backend: pilih satu bahasa dulu (usulan: Python FastAPI atau TypeScript NestJS); frontend Next.js.
- Monorepo: `/services/*`, `/apps/web`, `/infra`, `/docs`.

## 3b. Infra aktual (v0.2)
- Docker Swarm 2 node: `docker-desktop` (Windows, Leader, engine 29.6.1) + `worker-1` (engine 27.5.1).
- Tooling: GitHub (kode) → Jenkins (CI/CD) → registry (**ghcr.io**, privat, token GitHub; Harbor opsional nanti setelah domain siap) → `docker stack deploy`; Nginx sebagai gateway (:8080).
- Risiko: overlay Docker Desktop (WSL2) ↔ worker-1 perlu port 2377/7946/4789 terbuka; manager tunggal = tanpa HA; Harbor tanpa TLS butuh `insecure-registries` di semua node.
- Repo GitHub: `hendrosaragih/hero` (publik, branch `main`). Situs publik: GitHub Pages `https://hendrosaragih.github.io/hero/` (+ back office `/admin/`). Jenkins lokal: `http://localhost:8085`, job `platform-web`.
- Repo: `apps/web` (nginx + statis, baca `profile.json`), `infra/` (stack + gateway), `Jenkinsfile`, `docs/`. Lihat `README.md` di repo.

## 4. Roadmap
| Fase | Waktu | Fokus | Hasil |
|---|---|---|---|
| 0 | Des 2026 | Fondasi | Repo monorepo, `/docs`, `AGENTS.md`/`CLAUDE.md`, domain + Cloudflare, CI dasar |
| 1 | Jan–Mar 2027 | Modul Profil/Resume | MVP publik: CRUD, halaman profil, export PDF/JSON |
| 2 | Apr–Jun 2027 | Platform Core | SSO, gateway, event bus, monitoring, UI kit |
| 3 | Jul–Des 2027 | AI Chatbot n8n | Financial Planner, Travel Planner, Tanya-Resume (RAG) |
| 4 | Jan–Jun 2028 | Titip Pesan + Finance | Pesan terjadwal, notifikasi, integrasi jurnal saham |
| 5 | Jul–Des 2028 | Hardening & produk | AI Eval/Governance, multi-tenant, backup/DR, evaluasi K8s |

## 5. Server gratis (cek Des 2026)
- **Lokal/homelab (utama fase 0–2):** cluster Swarm yang sudah ada + Cloudflare Tunnel.
- **Oracle Cloud Always Free:** s.d. 4 OCPU Arm / 24 GB RAM; perlu kartu, kapasitas sering penuh, instance idle bisa di-reclaim (CPU <20% selama 7 hari). Jangan simpan satu-satunya salinan data di sini.
- **Cloudflare Pages/Workers:** frontend & edge function gratis.
- **Google Cloud:** 1 VM e2-micro, region AS tertentu (kecil). AWS Free plan: habis 6 bulan. Azure: layanan always-free terbatas.
- Backup: repo Git + dump DB terenkripsi ke storage terpisah.

## 6. Aturan kerja dengan LLM
1. Mulai chat baru dengan menempelkan file ini + `/docs/DECISIONS.md`.
2. Satu sesi = satu tujuan; akhiri dengan ringkasan perubahan → masuk Changelog.
3. Keputusan arsitektur dicatat sebagai ADR singkat (konteks, keputusan, alasan).
4. Kode & dokumen di Git = sumber kebenaran; LLM hanya membantu menulis.

## 7. Data Profil
- Sumber: CV (PDF) terkonfirmasi pemilik, disimpan di `apps/web/public/profile.json`. Telepon sengaja tidak dipublikasikan.
- Fase 1 mengganti `profile.json` dengan Profile API + DB.

## 8. Pertanyaan terbuka
- Nama domain? Bahasa backend utama? Arti pasti "titip pesan"? Jenkins sudah ada/di mana? Kapan (atau perlukah) pasang Harbor?

## 9. Runbook deploy pertama (Docker Desktop)
1. Pre-flight: `docker node ls`; buat token GitHub (classic, `write:packages`); `docker login ghcr.io -u <user>`.
2. Smoke test manual: build image -> push ke `ghcr.io/<user>/platform-web` -> `docker stack deploy -c stack-web.yml -c stack-pin-desktop.yml --with-registry-auth platform` -> `curl.exe http://localhost:8080/healthz`.
3. Jenkins: credential `ghcr-cred`, Pipeline from SCM, Build Now manual dulu, baru andalkan poll SCM.
4. Ubah `profile.json`, push ke GitHub, pastikan rolling update jalan otomatis.
5. Tes overlay (service di docker-desktop <-> worker-1). Lolos: kosongkan `EXTRA_COMPOSE` di Jenkinsfile. Gagal: tetap pin, atau pindahkan peran manager ke node Linux.
6. Urutan stack berikutnya: Postgres -> Profile API -> auth admin -> n8n/Chatbot.

## Changelog
- 2026-12-14 v0.1: Draf awal roadmap, arsitektur, opsi server gratis.
- 2026-12-14 v0.2: Infra aktual (Swarm 2 node, Jenkins, Harbor, GitHub, nginx); repo web Fase 0 dari CV; data Profil terkonfirmasi.
- 2026-12-14 v0.3: Runbook deploy pertama di Docker Desktop; override pin node; Jenkinsfile: EXTRA_COMPOSE & versi config gateway otomatis.
- 2026-12-14 v0.4: Harbor belum ada -> registry awal `registry:2` lokal; Jenkinsfile: `REGISTRY_AUTH` opsional; Harbor ditunda sampai domain siap.
- 2026-12-14 v0.5: Registry diputuskan ghcr.io (akun GitHub ada); image `ghcr.io/<user>/platform-web`; credential Jenkins `ghcr-cred`; Harbor ditunda.
- 2026-12-15 v0.6: Jenkins dipasang lokal di Docker Desktop (`infra/jenkins/`, compose terpisah dari stack Swarm, UI :8085, docker.sock + group 0, docker CLI 27 + buildx). Opsi GitHub Actions dipertimbangkan, dipilih Jenkins. Jenkinsfile diperbaiki: ghcr + `ghcr-cred`, nama image `platform-web` (sebelumnya tidak cocok dengan stack), `EXTRA_COMPOSE` pin desktop, `GATEWAY_CONF_VER` = hash `default.conf`. README & footer web: Harbor -> GHCR. Repo git diinisialisasi. Temuan: port Swarm (8080/8081) tidak bisa diakses dari Windows walau sehat di dalam VM -> restart Docker Desktop / `wsl --shutdown`. Rencana cloud: Oracle ARM perlu image multi-arch (buildx), Swarm lintas cloud via VPN, ingress via Cloudflare Tunnel, pin node pakai label bukan hostname.
- 2026-12-15 v0.7: Redesign total UI `apps/web/public/index.html` (gaya Linear/Vercel + Bento Grid): Tailwind Play CDN 3.4.17, Plus Jakarta Sans + JetBrains Mono, Lucide 0.469.0; dark mode default ikut sistem + toggle Light/Dark (localStorage); navbar glass dengan Export JSON & Print/PDF (CSS print selalu tema terang); hero + badge `v0.2 • Docker Swarm Cluster` + statistik dihitung dari data; bento timeline Pengalaman/Pendidikan + Sertifikasi/Bahasa/Publikasi/Penghargaan; Tech Stack per kategori berikon; Ekosistem Modul (Profil, Tanya-Resume, Titip Pesan, Jurnal Saham IDX) dengan modal mock UI. Data modul dipisah ke `apps/web/public/modules.json` (ADR: data platform bukan data CV). Semua data tetap dari JSON; skeleton loading + error state dengan "Coba lagi"; link dibatasi https/mailto. Dockerfile, nginx.conf, infra/ tidak diubah. Catatan: halaman kini bergantung pada CDN eksternal (tanpa CDN konten tetap tampil tanpa styling); Tailwind CDN bisa diganti CSS hasil build nanti.
- 2026-12-15 v0.8: Hosting publik dipindah ke **GitHub Pages** (`.github/workflows/pages.yml`, deploy `apps/web/public`; Swarm + Jenkins tetap untuk modul backend Fase 1+). **Back office** `/admin/` (ADR: GitHub Pages statis → tidak ada login password; autentikasi = GitHub fine-grained token Contents R/W, simpan = commit via GitHub API; usulan admin/admin ditolak karena terbaca publik & melanggar aturan "tanpa password di Git"). Tab Links (link-tree dinamis: ikon Simple Icons 13.21.0/Lucide/URL kustom, label, URL https/mailto, urutan, sembunyikan), Profile (headline/ringkasan per bahasa), Modules (status/fase/periode), Raw JSON. **i18n**: UI default English + id, zh, es, de, fr, ja (`assets/i18n.js`, pemilih bahasa di navbar, `?lang=xx`); konten `profile.json`/`modules.json` mendukung objek per bahasa; tanggal modul diformat `Intl`. Skema baru: `links` = `[{label,icon,url,hidden?}]` (format lama tetap dibaca), modul pakai `status`/`phase`/`start`/`end`. Akun sosial lain (SoundCloud, Spotify, X, Instagram, Medium) belum diisi: URL harus dari pemilik via back office.
- 2026-12-15 v0.9: **Bug admin "file changed on GitHub"** diperbaiki: simpan kini **satu commit atomik** via Git Data API (ref → tree → commit → update ref, fast-forward), cek konflik per file (sha/konten terbaru), konfirmasi sebelum menimpa, retry otomatis bila branch bergeser; sebelumnya 2 PUT Contents API dengan sha lama (lag replika GitHub). **Tema default light** (dark hanya jika dipilih). Layout: bento 3 kolom rata bawah (kartu terakhir tiap kolom flex), Tech Stack grid sejajar, paragraf justify. **Modul Kaleidoscope** (galeri, nama English): `gallery.json` + `gallery/` (WebP ≤1920px + thumbnail 640px, kompres di browser), kartu modul + lightbox; tab **Gallery** di admin (upload/drag-drop, caption, tanggal, urutan, hapus). **Titip Pesan**: form lengkap (validasi, jadwal kirim, consent, honeypot, i18n 7 bahasa); pengiriman dikonfigurasi di admin (`modules.json` → `form.provider`: kosong/`formsubmit`/`api`), default nonaktif. **Profil diperkaya** dari sumber publik terverifikasi (GitHub API, Medium RSS, repositori IPB, IJEECS, HKI Telkom University): detail IJEECS 43(1) DOI, tesis IPB, MoSV-1D = **hak cipta** (bukan paten), pengalaman Telkom Indonesia/Vallet/asisten Telkom University, 6 proyek GitHub, 10 artikel Medium, link X @SaragihHendro. LinkedIn tidak bisa dibaca (login wall). Avatar/favicon sementara `assets/avatar.svg` (inisial) menunggu foto pemilik untuk versi kartun. Workflow Pages: checkout@v5, upload-pages-artifact@v4, validasi gallery.json. Perlu konfirmasi pemilik: periode Astra Graphia (portofolio lama: Nov 2020–Feb 2021) dan jabatan di Shopee. Rencana berikutnya (menunggu persetujuan, menyentuh `infra/`): Postgres + Message API + SMTP + akses DBeaver.
- 2026-12-15 v1.0: **Titip Pesan aktif via FormSubmit.co** (`modules.json` form.provider=formsubmit; aktivasi lewat email pertama). **Stack `data`** di Swarm: Postgres 17 (schema `hero`: `messages`, `users`; role `hero_owner`, `message_app` = API, `hendro` = read-only untuk DBeaver) + **Message API** FastAPI (`services/message-api`: validasi, rate limit 5/jam per hash IP, pesan terjadwal, kirim email via SMTP Gmail jika secret diisi). Network overlay attachable `hero_backend`; gateway nginx join network itu dan route `/api/messages`. Semua password = Docker secrets (+ salinan lokal di luar Git `%USERPROFILE%\.hero-secrets\hero-db.env`). **DBeaver**: `localhost:5433` via `infra/compose.dbeaver.yml` (socat, bind 127.0.0.1) karena port Swarm tidak tembus ke Windows dan 5432 dipakai PostgreSQL 18 lokal. **Cloudflare Tunnel** disiapkan (`infra/stack-tunnel.yml`, secret `cf_tunnel_token`) — menunggu domain + token. Panduan: `infra/README-data.md`. Message API belum masuk Jenkinsfile (image lokal `hero/message-api:local`).
- 2026-12-15 v1.1: Repo diganti nama **HERO-Platform → HERO** (situs `https://hendrosaragih.github.io/hero/`; rename dilakukan owner di GitHub Settings; admin memigrasi sesi lama otomatis). **Dokumentasi lengkap** `docs/ARCHITECTURE.md`: diagram, inventaris stack/service/port, alur CI/CD & pesan, skema DB, tabel akses & kredensial (tanpa password; lokasi secret saja), roadmap modul + nilai + ukuran sukses, roadmap fondasi, risiko. **Rilis modul tiap bulan** (`modules.json` field `release`, menggantikan phase/start/end; admin: input "Release month"): Kaleidoscope & Profile Des 2026 (live), Leave a Message Jan 2027, Ask My Resume Feb, IDX Stock Journal Mar, + modul baru AI Financial Planner Apr, AI Travel Planner Mei, AI Eval & Guardrails Lab Jun 2027 (teks en/id; bahasa lain fallback en). **Profil:** Astra Graphia + Shopee + KoinWorks digabung jadi satu entri **Shopee International Indonesia** (Apr 2019–Sep 2022) dengan 3 sub-jabatan sesuai LinkedIn (permintaan owner); bullet gaya LinkedIn; GPU hanya disebut sekali (bullet Bank Mandiri), dihapus dari summary/kompetensi/skill.
- 2026-12-15 v1.2: Polish UI timeline: satu sistem dot (cyan terang + ring) untuk semua bullet, kartu, dan Writing on Medium; node perusahaan gradient + glow (ping untuk posisi saat ini); sub-timeline jabatan bergaya LinkedIn (garis putus indigo + node) untuk perusahaan multi-role (Bank Mandiri, Shopee); perusahaan 1 role ringkas tanpa kotak; deskripsi kerja padat (leading-6, space-y-1.5); justify hanya untuk teks lebar (kartu sempit rata kiri agar tanpa celah kata); ritme section seragam (pt-20/24, gap-5).
- 2026-12-15 v1.3: Foto profil dari `docs/profile.jpeg` (crop kepala-bahu, watermark terpotong) → `assets/avatar.webp`/`avatar.jpg` 512px, favicon bulat 32/192 px, apple-touch-icon; `avatar.svg` dihapus. Avatar hero beranimasi (cincin conic-gradient berputar, glow berdenyut, float, hover zoom, titik status hijau), navbar avatar bulat bercincin; animasi mati otomatis untuk prefers-reduced-motion. Repo resmi di-rename owner ke **HERO**: remote git & SCM job Jenkins `platform-web` diarahkan ke `github.com/hendrosaragih/hero.git`.
- 2026-12-15 v1.4: **Leave a Message live** (Des 2026; email ke inbox owner via FormSubmit — perlu klik aktivasi dari email pertama); rilis modul berikutnya maju 1 bulan (Ask My Resume Jan 2027 … AI Eval Lab Mei 2027). **Content sync Git → Postgres**: migrasi `002_content.sql` (tabel `content_files`, `modules`, `gallery_items` + BYTEA gambar, `sync_runs`), worker `services/message-api/app/sync.py` (tiap 120 dtk dari raw.githubusercontent, upsert + hapus yang dihilangkan). Diuji dengan galeri tiruan (gambar + thumbnail tersimpan). Upload foto tetap lewat admin → GitHub → otomatis ke DB.
- 2026-12-15 v1.5: **Sosial media di footer** (baris ikon dari `profile.json` links): Instagram, Threads, SoundCloud (diverifikasi atas nama Hendro Pratama Saragih) + X; Spotify placeholder tersembunyi (isi URL via admin). Field link baru `hero:false` = hanya footer; admin Links punya toggle `top+footer`/`footer`. Email FormSubmit dirapikan (field berlabel, waktu WIB, subjek ✉️, template box) dan endpoint memakai alias FormSubmit. Medium: judul "Upgrading FTO to SFTP MBOX" → "Provisioning MBOX Ecosystem for Reporting Evidence". Statistik hero: **Publications & Projects** (publikasi + proyek) dan **Awards & Certifications** (penghargaan + sertifikasi), label 7 bahasa. **Deck arsitektur** `docs/HERO-Architecture.pptx` (20 slide, English: arsitektur, CI/CD, inventaris, tech stack, fitur, admin, modul, alur data, model data, akses, roadmap + nilai modul, fondasi, risiko, backlog P0–P2, lokasi); generator `docs/deck/build-deck.js` (pptxgenjs).
- 2026-12-15 v1.6: Badge hero **"Hero Pages v0.<jumlah commit>"** — `version.json` dibuat workflow Pages dari `git rev-list --count` (checkout fetch-depth 0; file di-.gitignore). Ringkasan profil memakai placeholder `{years}` = tahun sekarang − tahun `career_start` (2019-05 → 7+), dihitung otomatis di web & CV. SoundCloud tampil di tombol atas. Telkom Indonesia → **Software Engineer (contract)**, deskripsi development. **CV / PDF**: halaman baru `cv.html` (A4) mengikuti struktur CV Word owner (header + foto, Summary, Core Competencies, Technical Skills, Work Experience dengan team & Tech Stack, Education, Certifications, Publications & Patents, Honors & Awards, Languages); tombol "CV / PDF" membuka `cv.html?print=1`. Nomor telepon sengaja tidak dicetak (aturan repo). Field baru experience: `location`, `roles[].team`, `roles[].stack` (diisi dari CV Word). **Admin tab Experience**: tambah/ubah/urutkan/hapus perusahaan & jabatan (title, periode, team, bullet per baris, tech stack) + `career_start`.
- 2026-12-15 v1.7: Badge ditulis "Hero" (bukan kapital semua). Pendidikan Telkom University: skripsi MoSV-1D (simulasi gelombang panjang 1D, Saint-Venant, volume hingga grid staggered, Python → aplikasi Windows; hak cipta Telkom University Nov 2020). **Kirim pesan cepat**: FormSubmit bisa 30–60 dtk merespons; form kini `fetch(..., keepalive)` + sukses tampil ≤3 dtk (kecuali server menolak lebih dulu), request tetap selesai di latar belakang, 1× retry otomatis bila gagal belakangan.
- 2026-12-15 v1.8: **AI engine n8n (fase desktop)** — `infra/compose.n8n.yml` (project `hero-ai`): n8n 3.6.4 (data di Postgres DB `n8n`, editor `localhost:5678`), **Ollama** `qwen2.5:1.5b` (LLM lokal gratis tanpa API key), Cloudflare quick tunnel (profile `tunnel`, URL `*.trycloudflare.com` tanpa domain). Workflow `infra/n8n/workflows/ask-my-resume.json` = chatbot sebagai API: Webhook → Postgres `hero.content_files` (role read-only `n8n_kb`) → prompt berpagar → Ollama → JSON. Gateway: `/api/chat` (CORS, rate limit 6/menit/IP). Secret di `%USERPROFILE%\.hero-secrets\n8n.env`. Situs: modal Ask My Resume jadi chat sungguhan bila `modules.json` chatbot `api.endpoint` diisi (admin → Modules), status chatbot "Coming soon". Opsi Google Cloud e2-micro ditunda (butuh kartu kredit). Panduan: `infra/README-n8n.md`.
- 2026-12-15 v1.9: UI: kicker `//` → `#`; tombol **Ask AI Hero** di samping Leave a message + tombol AI melayang kanan bawah; daftar kartu (sertifikasi, publikasi, penghargaan, bahasa, Medium) jadi **journey** (dot tersambung garis putus-putus); Medium ringkas (judul kecil + tahun). Modul baru **AI Daily Journal** (idea, Jun 2027).
- 2026-12-16 v2.0: **Hero-AI**: tombol/ikon/modul chatbot diganti nama dari 'Ask AI Hero'/'Ask My Resume' menjadi **Hero-AI** (semua bahasa), ikon baru = perisai + kilau (SVG inline, bukan lucide bot); tombol melayang kini pil ikon+teks. Panel chat diperbesar (max 48rem, tinggi min(72dvh,42rem)); di HP full-screen (100dvh, tanpa margin) dan teks overflow-wrap:anywhere, overflow-x:clip di html/body + dialog agar tidak ada scroll kiri-kanan. Belum diuji visual di HP nyata. **Cek n8n:** Docker Desktop mati saat sesi (npipe tidak ada) -> localhost:5678 & /api/chat tidak terjangkau; belum bisa diverifikasi. Perubahan belum di-commit/push (push = deploy Pages, tunggu persetujuan). Diff lokal infra/compose.n8n.yml (Ollama 0.40.22, cloudflared --protocol http2) belum di-commit.
- 2026-12-16 v2.1: **Hero-AI diuji end-to-end**: Docker Desktop dinyalakan, stack n8n/Ollama/tunnel naik sendiri. Temuan: prompt profil ~2100 token + CPU Docker (~29 tok/s prefill, ~4 tok/s generate) -> pertanyaan pertama setelah restart ~108 dtk (hampir kena timeout), berikutnya 7-12 dtk (prompt cache). Workflow dipangkas (bullet 1/role, publikasi 3, proyek 4, 
um_predict 140, maks 3 kalimat) dan timeout Ollama 110 dtk; import ulang via 
8n import:workflow lalu 
8n publish:workflow --id=hAskMyResume0001 + restart n8n (import menonaktifkan workflow). Lolos: webhook lokal localhost:5678/webhook/ask-resume dan lewat quick tunnel /api/chat (HTTP 200). modules.json chatbot pi.endpoint masih kosong -> situs publik masih menampilkan mock; quick tunnel URL berubah tiap restart.
