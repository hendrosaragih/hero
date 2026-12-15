# HERO Platform — Web (Fase 0)

Situs profil statis di `apps/web/public` (Tailwind CDN, 7 bahasa, link-tree dinamis) + back office di `/admin/`.
Dua target deploy dari repo yang sama:

| Target | Alur | URL |
|---|---|---|
| **GitHub Pages** (publik) | push `main` → GitHub Actions (`.github/workflows/pages.yml`) | `https://hendrosaragih.github.io/HERO-Platform/` |
| Docker Swarm (lokal/server) | push `main` → Jenkins (poll SCM) → ghcr.io → `docker stack deploy` | `http://<host>:8080` |

## GitHub Pages (sekali setup)
Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**. Setelah itu setiap perubahan di `apps/web/public/**` ter-deploy otomatis (~1 menit).

## Back office (`/admin/`)
- Login pakai **GitHub fine-grained token**: Only select repositories → repo ini; Permissions → **Contents: Read and write**. Token hanya disimpan di browser dan hanya dikirim ke `api.github.com`. Tidak ada password di repo.
- Tab **Links** (ikon, label, URL, urutan, tampil/sembunyi), **Profile** (headline & ringkasan per bahasa, kompetensi), **Modules** (status, fase, periode), **Raw JSON** (data lain).
- **Save & publish** = commit ke `apps/web/public/profile.json` / `modules.json` → Pages & Jenkins deploy ulang otomatis.
- Karena back office membuat commit di GitHub, jalankan `git pull` sebelum mengedit repo secara lokal.

## Data & bahasa
- `profile.json`: field teks boleh string biasa atau objek per bahasa `{ "en": "...", "id": "...", ... }` (fallback ke `en`). `links`: `[{ "label", "icon", "url", "hidden"? }]`; `icon` = kunci di `assets/social-icons.js` atau URL `https://` gambar.
- `modules.json`: `status` (`live|soon|planned|idea`), `phase`, `start`/`end` (`YYYY-MM`), teks per bahasa.
- Teks UI: `assets/i18n.js` (en, id, zh, es, de, fr, ja). Default English; `?lang=xx` di URL memilih bahasa.

## Swarm / Jenkins
1. Jenkins lokal: `docker compose -f infra/jenkins/compose.jenkins.yml up -d --build` → `http://localhost:8085`.
2. Credential `ghcr-cred` (Username with password: user GitHub + token classic `write:packages`).
3. Job Pipeline "from SCM" ke repo ini (`*/main`, `Jenkinsfile`).
Catatan: jika gateway tidak bisa menjangkau `web` lintas node, buka port 2377/tcp, 7946/tcp+udp, 4789/udp antar node, atau pin ke satu node (`infra/stack-pin-desktop.yml`, via `EXTRA_COMPOSE` di Jenkinsfile).
