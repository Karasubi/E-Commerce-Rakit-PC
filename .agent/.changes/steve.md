# Catatan Perubahan — Steve

**Peran:** Product Analyst & Design Reviewer
**Mulai:** 2026-12-24

---

## 2026-12-24 — Penyeragaman nama Steve di dokumen tim

- **Peran/fokus:** Product Analyst & Design Reviewer — dokumentasi tim
- **Jenis:** dokumentasi
- **Branch/PR:** `main`
- **File yang disentuh:** `PEMBAGIAN-TUGAS.md`, `README.md`, `task/README.md`, `task/tasksteve.md`, `docs/features/README.md`, `.agent/.changes/README.md`, `.agent/.changes/theo.md`, `.agent/.changes/steve.md`
- **Ringkasan:** Mengganti semua penyebutan "Steve (Karasu)" menjadi "Steve" di dokumen tim, lembar tugas, dan catatan perubahan agar konsisten; nama akun/repositori GitHub `Karasubi` tidak diubah.
- **Cara verifikasi:** `git grep "Karasu"` hanya menyisakan nama akun/repositori GitHub (`Karasubi/E-Commerce-Rakit-PC` dan `github.com/Karasubi`).

## 2026-12-24 — Sinkronisasi kode terbaru dari GitHub + auto-deploy Vercel

- **Peran/fokus:** Product Analyst & Design Reviewer — sinkronisasi rilis, deploy, dokumentasi
- **Jenis:** deploy, konfigurasi CI/CD, dokumentasi
- **Branch/PR:** `main` (commit `c3fc033`)
- **File yang disentuh:** `.github/workflows/deploy.yml`, `README.md`, `.agent/.changes/steve.md`, `.agent/.changes/README.md`
- **Ringkasan:** Menarik pembaruan terbaru dari `origin/main` (commit `8486d8b` dan seterusnya) yang merombak aplikasi menjadi PC builder 3D + Firebase dengan 52 komponen serta rute `/`, `/masuk`, `/rakit`, `/admin`, lalu men-deploy ulang produksi ke Vercel. Menambahkan workflow GitHub Actions yang otomatis men-deploy ke Vercel setiap push ke `main` memakai OIDC GitHub → Vercel tanpa token rahasia, lengkap dengan variabel repositori dan kebijakan OIDC-nya, agar situs selalu mengikuti commit terbaru di GitHub.

### Sinkronisasi dari GitHub
- `git pull --ff-only origin main` menarik 3 commit baru: `50fafaf`, `a77e05f`, dan `8486d8b` ("feat: rombak rakit.core menjadi PC builder 3D + Firebase, tambah pembagian tugas & task tim").
- Aplikasi baru: SPA 4 rute (`/` landing + katalog 52 komponen, `/masuk`, `/rakit` Builder 3D, `/admin`), Mode Demo via `localStorage` bila `VITE_FIREBASE_*` belum diisi, dan Firebase Auth + Firestore bila diisi.
- Perubahan lokal lama (struk simulasi + bilah statistik keranjang pada arsitektur storefront lama) disimpan aman di `git stash` (`stash@{0}`) karena file yang disentuh sudah diganti total oleh pembaruan dari GitHub.
- `npm install` dan `npm run build` sukses dengan dependensi baru (Firebase Web SDK, Three.js, Vite 8).

### Auto-deploy Vercel (GitHub Actions + OIDC)
- `.github/workflows/deploy.yml` — dipicu `push` ke `main` dan `workflow_dispatch`; izin `contents: read` + `id-token: write`; `concurrency: vercel-production` agar deploy berurutan.
- Autentikasi memakai `vercel/authenticate-cli-action` (v1.0.0, commit `1d60c0e`) yang menukar token OIDC GitHub menjadi token Vercel berumur pendek; tidak ada token Vercel jangka panjang yang disimpan di GitHub Secrets.
- Kebijakan OIDC Vercel `github-actions-deploy-main` (`pol_a809064d-ff3a-4054-bceb-1f72e86f1963`): issuer `https://token.actions.githubusercontent.com`, claim `aud=https://github.com/Karasubi`, `repository=Karasubi/E-Commerce-Rakit-PC`, `ref=refs/heads/main`, perintah `deploy`, khusus proyek `rakit-core`.
- Variabel repositori `VERCEL_ORG_ID` (`team_1AMEsZe0p3gLU5jMuofMsCzr`) dan `VERCEL_PROJECT_ID` (`prj_mj5stpJwW7dS2PHSRALBA4zzLpaC`) diisi lewat GitHub API.
- Deploy pertama lewat CLI (`npx vercel@latest deploy --prod --yes`), lalu push commit `c3fc033` memicu workflow deploy produksi pertama yang sukses.

### Dokumentasi
- `README.md` — bagian Vercel ditambah subbagian **Auto-deploy saat push ke `main`** (cara kerja OIDC, variabel repositori, kebijakan OIDC) dan baris `.github/workflows/deploy.yml` pada struktur proyek.
- `.agent/.changes/steve.md` — catatan ini, disusun mengikuti format `theo.md`.
- `.agent/.changes/README.md` — tautan `steve.md` diaktifkan dan ditambahkan sebagai contoh catatan terisi.

### Verifikasi
- `npm install` + `npm run build` sukses (Vite 8, 64 modul).
- `GET /`, `/masuk`, `/rakit`, `/admin` → **200 OK** dengan header CSP; `package.json`, `.env.local`, `README.md` → 404.
- GitHub Actions: **build #2** sukses dan **Deploy production to Vercel #1** sukses; deployment produksi `rakit-core-i1ib5izhp-stevevarianto123-3811.vercel.app` (commit `c3fc033`) terpasang di alias `https://rakit-core.vercel.app` (dicek dengan `vercel inspect`).
- Uji Playwright di produksi: 52 kartu katalog, kanvas hero tampil, login akun demo → Builder 3D (8 slot, grafik performa berubah setelah memilih komponen), halaman Admin menampilkan 52 baris, tampilan seluler 390 px tanpa overflow horizontal; **0 error konsol, 0 pelanggaran CSP**.
- Axe di halaman Admin bersih; temuan kecil dari kode upstream di halaman lain dicatat di bawah.

### Catatan lanjutan
- Situs Vercel berjalan di **Mode Demo** karena variabel `VITE_FIREBASE_*` belum diisi di Environment Variables Vercel; setelah diisi, workflow auto-deploy otomatis memakainya saat build.
- Integrasi Git bawaan Vercel belum aktif (perlu pemasangan GitHub App Vercel di akun GitHub); auto-deploy saat ini berjalan lewat GitHub Actions + OIDC.
- Perubahan lokal lama (struk simulasi + bilah statistik keranjang) masih tersimpan di `git stash` (`stash@{0}`) dan perlu ditinjau apakah akan diintegrasikan ke arsitektur baru.
- Dua temuan axe dari kode upstream (opsional, di luar pekerjaan ini): `#cart-fab` (`label-content-name-mismatch`) dan `#slot-tab-storage` (`aria-valid-attr-value`).
