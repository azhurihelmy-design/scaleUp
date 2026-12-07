# ScaleUP — Versi Desktop Windows (.exe)

Aplikasi ScaleUP bisa dibungkus menjadi aplikasi desktop Windows asli (installer + portable) dengan Electron. Server Next.js + database SQLite berjalan **100% lokal di komputer** — tanpa internet.

> **Alternatif tanpa .exe**: buka https://scaleup-pqfq.zai-ai.site di Chrome/Edge lalu klik "Install" — ScaleUP terpasang seperti aplikasi desktop (muncul di Start Menu), data tersinkron otomatis. Cara ini paling mudah dan gratis.

## Yang ada di folder ini

| File | Fungsi |
|---|---|
| `main.cjs` | Proses utama Electron: menyalakan server lokal, membuka jendela aplikasi, mematikan server saat ditutup |
| `package.json` | Konfigurasi electron-builder (installer NSIS + portable) |
| `build/icon.png` | Ikon aplikasi |
| `db/app-template.db` | Database kosong + akun default (dipakai saat pertama kali dijalankan) |
| `server/` | **Diisi saat build** — hasil build Next.js standalone |

Akun default di dalam exe: `pemilik / pemilik123` dan `kasir / kasir123`.

## Cara 1 — Build di PC Windows sendiri

Butuh: Windows 10/11, Node.js 20+, Git Bash (untuk perintah `cp`), internet untuk download dependencies.

```bash
# 1. Dari folder root proyek
npm install
npx prisma generate
DATABASE_URL="file:./db/build-placeholder.db" npm run build   # jalankan di Git Bash

# 2. Salin hasil build ke dalam folder electron
mkdir -p electron-app/server
cp -r .next/standalone/. electron-app/server/

# 3. Buat exe
cd electron-app
npm install
npm run dist
```

Hasil di `electron-app/dist/`:
- `ScaleUP Setup 1.0.0.exe` — installer (dengan shortcut desktop)
- `ScaleUP-Portable-1.0.0.exe` — satu file, jalan tanpa install

## Cara 2 — Build otomatis via GitHub Actions (tanpa PC Windows)

1. Push seluruh proyek ke repository GitHub (workflow sudah tersedia di `.github/workflows/build-exe.yml`).
2. Buka tab **Actions** → pilih **"Build ScaleUP Windows EXE"** → **Run workflow** (atau push tag `v1.0.0`).
3. Tunggu ± 10-15 menit, lalu unduh artifact **ScaleUP-Windows-EXE**.

## Catatan penting

- **Anti-virus/SmartScreen**: exe tanpa sertifikat kode (code signing) akan muncul peringatan SmartScreen saat pertama dijalankan. Klik "More info" → "Run anyway". Ini normal untuk aplikasi tanpa sertifikat berbayar.
- **Data tersimpan di** `%APPDATA%/ScaleUP/scaleup.db` — aman saat aplikasi ditutup/di-update. Untuk backup, cukup salin file itu.
- **Jika skema database berubah**, regenerasi template:
  ```bash
  DATABASE_URL="file:$(pwd)/electron-app/db/app-template.db" npx prisma db push --accept-data-loss
  DATABASE_URL="file:$(pwd)/electron-app/db/app-template.db" node scripts/seed-template.mjs
  ```
- Versi desktop berjalan mandiri (data lokal), sedangkan versi web online di https://scaleup-pqfq.zai-ai.site punya data sendiri — keduanya tidak tersinkron.
