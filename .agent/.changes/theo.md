# Catatan Perubahan — Theo

**Peran:** Tech Lead, Integrator & QA
**Mulai:** 2026-12-24

---

## 2026-12-24 — Pembangunan ulang aplikasi menjadi web PC Builder 3D + backend Firebase

- **Peran/fokus:** Tech Lead — arsitektur, integrasi, QA, rilis, dokumentasi
- **Jenis:** fitur, perbaikan, konfigurasi deploy, dokumentasi, struktur repo
- **Branch/PR:** `main` (rilis awal)
- **File yang disentuh:** `index.html`, `src/main.js`, `src/router.js`, `src/app.css`, `src/style.css`, `src/data/products.js`, `src/views/*`, `src/ui/*`, `src/lib/*`, `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `vercel.json`, `.env.example`, `.gitignore`, `README.md`, `PEMBAGIAN-TUGAS.md`, `docs/**`, `task/**`, `.github/**`, `.agent/**`
- **Ringkasan:** Aplikasi diubah dari katalog statis menjadi SPA 4 rute (`/`, `/masuk`, `/rakit`, `/admin`) dengan autentikasi, Builder 3D rakitan PC utuh, grafik performa hidup, penyimpanan rakitan, admin katalog & stok, serta backend Firebase (Auth email/password + Firestore + Hosting) yang tetap bisa berjalan di Mode Demo tanpa kunci. Disusun juga pembagian tugas 5 orang, folder `task/`, catatan perubahan `.agent/.changes/`, CI build, dan konfigurasi deploy gratis.

### Aplikasi & fitur
- **Katalog:** 52 komponen dalam 8 kategori (CPU 7, Motherboard 8, RAM 7, GPU 7, Penyimpanan 6, PSU 6, Pendingin 6, Casing 5) dengan spesifikasi teknis terstruktur di `src/data/products.js`.
- **Routing & guard:** History API router (`src/router.js`) untuk `/`, `/masuk`, `/rakit`, `/admin`; pengunjung belum masuk dialihkan ke `/masuk?next=...`; pengguna yang sudah masuk dialihkan dari `/masuk`; `/admin` menampilkan kartu "Akses terbatas" untuk non-admin.
- **Landing:** hero 3D, koleksi dengan pencarian/filter/sort, modal inspeksi 3D per komponen (mode rakit/bongkar/X-Ray + slider exploder + label bagian), keranjang drawer dengan estimasi daya & rekomendasi PSU, simulasi pesanan, handoff keranjang ke Builder.
- **Builder (`/rakit`):** 8 slot kategori, pemilih komponen dengan pratinjau kompatibilitas, pratinjau 3D rakitan utuh di dalam casing (orbit, zoom, putar otomatis, reset, highlight kategori aktif, kontrol keyboard, casing transparan saat belum dipilih), dashboard grafik (skor Gaming/Produktivitas/Creator/Ray-AI, FPS 1080p/1440p/4K, daya vs PSU, suhu CPU/GPU, kebisingan, checklist 10 kompatibilitas, rincian biaya), rakitan tersimpan (simpan/perbarui/muat/hapus), draf otomatis per pengguna, simulasi pesanan.
- **Admin (`/admin`):** statistik katalog/stok, pencarian & filter kategori/stok, tabel responsif (kartu berlabel di layar sempit), stepper stok cepat, CRUD komponen dengan formulir teknis per kategori (ID & spesifikasi otomatis), konfirmasi hapus, tombol "Muat katalog bawaan" untuk seeding Firestore, penanganan katalog cadangan saat koleksi `products` kosong.
- **Backend:** abstraksi store (`src/lib/store.js`) memilih Firebase (`store-firebase.js`: Auth email/password + operasi Firestore) atau Demo (`store-demo.js`: localStorage, akun `admin@rakit.core` / `admin12345` dan `user@rakit.core` / `user12345`). Katalog Firestore dimuat dengan batas waktu 6 detik lalu jatuh ke katalog bawaan bila gagal.
- **Desain:** gaya obsidian dark-luxury (obsidian `#0b0b0d`, champagne `#cdae86`, mocha, ivory), font Bricolage Grotesque / Figtree / Geist Mono, komponen modal/drawer dengan focus trap, live region, `prefers-reduced-motion`, bilah navigasi seluler ≤ 860 px, dukungan hingga 390 px.

### Keamanan & konfigurasi deploy gratis
- `firebase.json`: Hosting `dist`, rewrite SPA semua rute ke `/index.html`, cache `immutable` untuk `/assets/**`, header keamanan + CSP domain Firebase, referensi `firestore.rules` & `firestore.indexes.json`.
- `firestore.rules`: `products` baca publik & tulis hanya admin (cek `users/{uid}.role == "admin"`, validasi field); `users` hanya pemilik/admin baca, pembuatan mandiri wajib `role == "user"`, `role`/`email` tidak bisa diubah klien; `builds` hanya pemilik dengan validasi `uid`/`name`/`items`/`totalPrice`; tolak sisanya.
- `vercel.json`: build Vite, rewrite SPA `/masuk`, `/rakit`, `/admin`, cache aset, header keamanan + CSP domain Firebase.
- `.env.example`: templat `VITE_FIREBASE_*` (4 variabel wajib: `API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `APP_ID`).
- `.gitignore`: `.env*` diabaikan kecuali `.env.example`; `node_modules/`, `dist/`, `.vercel/`, `.agent` tidak diabaikan.

### Perbaikan bug
- Kartu estimasi daya di drawer keranjang landing tidak memperbarui nilai karena mencari elemen di luar `#modal-root`; kini seluruh query dibatasi ke elemen drawer (`updatePowerCard`), sehingga daya, rekomendasi PSU, subtotal, dan tombol lanjut ke Builder berfungsi.
- Peringatan "Thumbnail katalog dilewati" setelah pindah halaman: proses thumbnail async kini berhenti dengan aman bila landing sudah dihancurkan.
- Boot tidak lagi menggantung bila Firestore tidak menjawab (timeout 6 detik + fallback katalog bawaan).
- Perbaikan gaya `<select>` di dalam modal admin (`.input-wrap > select`) dan kerapian header pemilih komponen.
- Navigasi aktif untuk rute `/masuk` dan normalisasi `?next=%2Frakit` → `/masuk`.

### Dokumentasi & struktur repo
- `README.md` diperbarui: alur, fitur, Mode Demo, setup Firebase, keamanan Firestore, deploy Hosting/Vercel, aksesibilitas, aset, struktur proyek, tautan ke pembagian tugas.
- `PEMBAGIAN-TUGAS.md`: peran 5 orang (Theo, Steve/Karasu, Syafa, Dirgie, Friska), jobdesk, rencana 4 sprint, requirement gratis Firebase Spark + Vercel Hobby, standar kualitas, tutorial Git push/pull.
- `DESIGN.md` & `PRODUCT.md` dipindah ke `docs/`; ditambah `docs/design/README.md` (template handoff desain Friska → Dirgie) dan `docs/features/README.md` (template spesifikasi fitur Steve).
- Folder `task/`: `tasktheo.md`, `tasksteve.md`, `tasksyafa.md`, `taskdirgie.md`, `taskfriska.md` — lembar tugas masing-masing anggota.
- `.agent/.changes/`: aturan + catatan perubahan tim (`theo.md` ini).
- `.github/workflows/build.yml` (CI `npm ci` + `npm run build`) dan `.github/pull_request_template.md`.
- Screenshot dokumentasi di `docs/screenshots/` diperbarui (hero desktop/mobile, builder 3D, dashboard, admin).

### Verifikasi
- `npm run build` sukses.
- Uji E2E headless Mode Demo: 68/68 skenario lulus (daftar, login demo, Builder penuh + grafik, simpan/muat/hapus rakitan, simulasi pesanan, logout, guard rute, admin CRUD + stok + seed, responsif 390 px, tanpa error konsol).
- Uji manual landing: modal inspeksi 3D, tambah ke keranjang, drawer + kartu daya, simulasi pesanan, CTA ke Builder.
- Jalur Firebase langsung belum diuji dengan kunci proyek asli (hanya build dengan env dummy + peninjauan rules terhadap bentuk data `store-firebase.js`).
- Jalur build dengan env Firebase dummy: boot selesai dalam ±6 detik dan jatuh ke katalog bawaan saat Firestore tidak menjawab.

### Catatan lanjutan
- Syafa: audit & uji `firestore.rules` dengan proyek Firebase/Emulator asli, lalu hardening + dokumentasi backend.
- Dirgie & Friska: lanjutkan redesign dari mockup Canva; pertahankan performa ringan.
- Steve: susun backlog fitur & acceptance criteria di `docs/features/`, review desain.
- Semua anggota: catat setiap pekerjaan di `.agent/.changes/<nama>.md` masing-masing.
