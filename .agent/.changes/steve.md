# Catatan Perubahan — Steve (Karasu)

## 2026-12-24 — Tarik kode terbaru dari GitHub + auto-deploy Vercel

- **Peran/fokus:** Product Analyst & Design Reviewer — sinkronisasi rilis & deploy
- **Jenis:** deploy
- **Branch/PR:** `main`
- **File yang disentuh:** `.github/workflows/deploy.yml`, `README.md`, `.agent/.changes/steve.md`
- **Ringkasan:** Menarik pembaruan terbaru `origin/main` (commit `8486d8b`: PC builder 3D + Firebase, katalog 52 komponen, rute `/masuk`, `/rakit`, `/admin`) lalu men-deploy ulang produksi ke Vercel. Menambahkan workflow GitHub Actions yang otomatis men-deploy ke Vercel setiap push ke `main` memakai OIDC GitHub → Vercel (tanpa token rahasia); variabel repositori `VERCEL_ORG_ID` dan `VERCEL_PROJECT_ID` serta kebijakan OIDC `github-actions-deploy-main` sudah dikonfigurasi. Catatan: perubahan lokal lama (struk + bilah statistik keranjang) disimpan di `git stash` karena file yang disentuh sudah diganti total oleh pembaruan dari GitHub.
- **Cara verifikasi:** `npm ci` dan `npm run build` sukses; `https://rakit-core.vercel.app`, `/masuk`, `/rakit`, `/admin` mengembalikan 200; workflow **Deploy production to Vercel** berjalan sukses dari push ke `main` dan memperbarui deployment produksi.
- **Temuan / catatan lanjutan:** Proyek Vercel berjalan di Mode Demo karena variabel `VITE_FIREBASE_*` belum diisi di Environment Variables Vercel. Bila nanti diisi, workflow auto-deploy akan memakai variabel tersebut saat build.
