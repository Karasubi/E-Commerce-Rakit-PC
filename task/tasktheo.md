# Task — Theo

**Peran:** Tech Lead, Integrator & QA (±20% porsi)
**Fokus:** merapikan pekerjaan Syafa, menjaga arsitektur & kualitas kode, review/merge PR, QA lintas fitur, rilis ke Firebase Hosting & Vercel, dokumentasi.
**File utama yang dimiliki:** `src/main.js`, `src/router.js`, `src/lib/analyze.js`, `src/lib/power.js`, `src/lib/build-viewer.js`, `src/lib/viewer.js`, `src/lib/models/*`, `src/data/products.js`, `vite.config.js`, `vercel.json`, `package.json`, `firebase.json` (review), `firestore.rules` (review), `.github/**`, `README.md`, `PEMBAGIAN-TUGAS.md`, `task/**`, `.agent/.changes/theo.md`.

## Baca dulu
1. [`PEMBAGIAN-TUGAS.md`](../PEMBAGIAN-TUGAS.md) — peran, sprint, requirement gratis, tutorial Git.
2. [`README.md`](../README.md) — cara jalan, setup Firebase, deploy.
3. [`docs/PRODUCT.md`](../docs/PRODUCT.md) & [`docs/DESIGN.md`](../docs/DESIGN.md).
4. [`task/README.md`](README.md) — daftar lembar tugas semua anggota.

## Tugas per sprint

### Sprint 1 — Fondasi visual & backend
- [ ] Review `firestore.rules`, `firestore.indexes.json`, `store-firebase.js`, `store-demo.js` hasil Syafa; cek kontrak data `products` / `users` / `builds` cocok dengan `builder.js`, `admin.js`, `auth.js`, `landing.js`.
- [ ] Verifikasi `.env.example` + build dengan env Firebase dummy (fallback katalog saat Firestore tak menjawab).
- [ ] Pastikan CI `.github/workflows/build.yml` & template PR berjalan di repo GitHub; aktifkan perlindungan `main` bila tersedia (wajib PR + CI hijau).
- [ ] Siapkan template branch & jelaskan alur PR ke tim.

### Sprint 2 — Builder 3D
- [ ] Integrasi akhir `BuildViewer` + dashboard analisis; cek ulang perilaku rakitan sebagian, kompatibilitas, kategori aktif, casing kosong (ghost).
- [ ] Uji E2E Builder: 8 slot, ganti komponen, grafik update, simpan/perbarui/muat/hapus rakitan, draf per pengguna, simulasi pesanan, handoff keranjang landing.
- [ ] Review PR Dirgie (Builder) bersama Steve; pecah/rapikan PR yang mencampur logika & tampilan.
- [ ] Cek guard `/rakit` → `/masuk?next=...` dan redirect setelah login.

### Sprint 3 — Admin, Auth & polish
- [ ] Uji CRUD admin lengkap: tambah/sunting/hapus, ID otomatis, spesifikasi otomatis, validasi field, stepper stok, pencarian/filter, seed katalog, mode katalog cadangan (edit dinonaktifkan).
- [ ] Uji peran: non-admin melihat "Akses terbatas", admin bisa masuk menu Admin; guard `/admin` → `/masuk?next=%2Fadmin`.
- [ ] Refactor & rapikan temuan QA; pastikan `main` selalu hijau; merge PR yang sudah disetujui.
- [ ] Cek ulang aksesibilitas dasar (keyboard, focus trap, Esc, reduced motion) dan lebar 390/768/1440 px.

### Sprint 4 — Performa & rilis
- [ ] `npm run build` final; cek ukuran bundle (JS awal gzip ≤ 300 KB, CSS ≤ 40 KB) dan screenshot akhir.
- [ ] Deploy Firebase: `firebase deploy --only hosting,firestore:rules,firestore:indexes` (pastikan `firebase.json` & rules terbaru).
- [ ] Deploy Vercel + isi Environment Variables `VITE_FIREBASE_*`.
- [ ] Smoke test produksi: buka `/`, `/masuk`, `/rakit`, `/admin`, refresh langsung di tiap rute; login demo & Firebase; simpan rakitan; edit produk admin.
- [ ] Perbarui `README.md`, `PEMBAGIAN-TUGAS.md`, `.agent/.changes/theo.md`; tulis catatan rilis.

## Rutinitas terus-menerus
- Review atau delegasikan review setiap PR ≤ 2 hari kerja; merge dengan Squash.
- Jaga `main` selalu bisa di-build; jangan izinkan dependency/aset berat tanpa keputusan bersama.
- Bantu Syafa merapikan backend (penamaan, pemisahan tanggung jawab, dokumentasi).
- Perbarui `.agent/.changes/theo.md` untuk setiap review/perbaikan/rilis yang dikerjakan.

## Wajib sebelum push
- [ ] `npm run build` sukses, konsol bersih, alur terkait diuji.
- [ ] `.agent/.changes/theo.md` diperbarui.
- [ ] Tidak ada `.env.local`, token, `node_modules/`, `dist/` yang ter-commit.

## Definisi selesai
`main` hijau; seluruh alur lulus QA; situs produksi terverifikasi di Firebase Hosting dan Vercel; dokumentasi & catatan perubahan akurat.
