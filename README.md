# Platform Web (Fase 0)
GitHub push → Jenkins (poll SCM) → build image → ghcr.io → `docker stack deploy` → gateway nginx (:8080).

## Setup sekali jalan
1. Jenkins lokal: `docker compose -f infra/jenkins/compose.jenkins.yml up -d --build`, buka `http://localhost:8085`.
   Password awal: `docker exec jenkins-jenkins-1 cat /var/jenkins_home/secrets/initialAdminPassword`.
2. Jenkins credential `ghcr-cred` (Username with password): username GitHub + token classic (`write:packages`, `read:packages`; tambah `repo` bila repo privat).
3. Buat job Pipeline "from SCM" ke repo ini (branch `main`, script path `Jenkinsfile`), lalu Build Now.
4. Buka `http://localhost:8080` (Swarm) — atau `http://localhost:8090` untuk compose lokal (`infra/compose.local.yml`).

## Edit konten
Ubah `apps/web/public/profile.json` lalu push — web otomatis ter-deploy.
Catatan: jika gateway tidak bisa menjangkau `web` lintas node, buka port 2377/tcp, 7946/tcp+udp, 4789/udp antar node, atau pin ke satu node (`infra/stack-pin-desktop.yml`, dipakai lewat `EXTRA_COMPOSE` di Jenkinsfile).
