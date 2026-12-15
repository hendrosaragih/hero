# Platform AI Microservices

Konteks, roadmap, dan keputusan proyek:
@docs/PROJECT_CONTEXT.md

## Aturan kerja
- Jawab dalam bahasa Indonesia.
- Baca kode yang ada sebelum mengubah; jelaskan rencana dulu untuk perubahan di `infra/` atau `Jenkinsfile`.
- Jangan menulis token, password, atau nomor telepon ke file yang masuk Git.
- Jangan jalankan `docker stack deploy`, `docker stack rm`, atau `git push` tanpa persetujuan.
- Di akhir sesi, tambahkan ringkasan perubahan ke Changelog di `docs/PROJECT_CONTEXT.md`.

## Perintah berguna
- Cek web: `curl.exe http://localhost:8080/healthz`
- Status service: `docker service ls`
