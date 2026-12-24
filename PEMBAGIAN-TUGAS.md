# Pembagian Tugas Tim — rakit.core

Dokumen ini adalah panduan kerja bersama untuk tim **rakit.core** (5 orang). Isinya: tujuan akhir, pembagian peran yang rata, batasan agar aplikasi tetap **gratis di Firebase + Vercel**, standar kualitas, papan sprint, serta tutorial Git (pull, push, branch, Pull Request) untuk semua anggota.

> Baca juga: [`README.md`](README.md) (cara menjalankan & deploy aplikasi), [`task/README.md`](task/README.md) (lembar tugas pribadi tiap anggota), [`.agent/.changes/README.md`](.agent/.changes/README.md) (aturan catatan perubahan), [`docs/DESIGN.md`](docs/DESIGN.md) (token desain), [`docs/PRODUCT.md`](docs/PRODUCT.md) (ringkasan produk), [`docs/design/README.md`](docs/design/README.md) (format handoff desain dari Friska ke Dirgie).

## 1. Tujuan akhir

Membangun **web PC Builder yang sempurna**:

- **Memanjakan mata** — nuansa obsidian dark-luxury (obsidian `#0b0b0d`, champagne `#cdae86`, mocha, ivory), tipografi rapi, animasi halus, konsisten di semua halaman.
- **Tidak berat** — ringan dibuka di HP kelas menengah, cepat interaktif, aset kecil, tanpa library baru yang membebani.
- **Berbackend nyata** — login/daftar, katalog, stok, dan rakitan tersimpan di Firebase (Auth + Firestore) dengan aturan keamanan yang benar; tetap bisa dicoba tanpa kunci lewat Mode Demo.
- **Gratis selamanya** — cukup di-deploy ke **Firebase Hosting (paket Spark)** dan/atau **Vercel Hobby**, tanpa server sendiri dan tanpa Cloud Functions.
- **Lengkap alurnya** — `/` (beranda) → `/masuk` (auth + guard) → `/rakit` (Builder 3D + grafik + simpan + simulasi pesanan) → `/admin` (CRUD komponen + stok), responsif sampai lebar 390 px, bisa dioperasikan keyboard.

## 2. Susunan tim & peran

| Nama | Peran | Fokus utama | Output utama |
| --- | --- | --- | --- |
| **Friska** | UI/UX Designer (Canva) | Riset visual, palet warna, mockup Canva, handoff desain | Mockup desktop + mobile, token warna, catatan desain |
| **Dirgie** | Frontend Engineer / UI Implementer | Mengubah desain Friska menjadi CSS & markup yang ringan, responsif, aksesibel | Redesign halaman di `src/style.css`, `src/app.css`, markup di `src/views/*`, `src/ui/*` |
| **Syafa** | Backend Engineer (Firebase) | Auth, Firestore, security rules, indexes, store Firebase & Demo | `src/lib/store-*.js`, `firestore.rules`, `firestore.indexes.json`, panduan backend |
| **Theo** | Tech Lead, Integrator & QA | Merapikan pekerjaan Syafa, review & merge PR, integrasi, QA akhir, rilis | Kode bersih & konsisten, build rilis, deploy Hosting/Vercel, dokumentasi |
| **Steve (Karasu)** | Product Analyst & Design Reviewer | Riset fitur, prioritas backlog, acceptance criteria, review desain & UX | Daftar fitur tervalidasi, issue/review, laporan QA |

Setiap orang memegang **±20% porsi kerja**. Pembagian di atas saling melengkapi: **Friska + Dirgie** menggarap pengalaman visual, **Syafa + Theo** menggarap backend & integrasi, **Steve** menjaga arah produk dan kualitas desain.

**Lembar tugas pribadi (file bacaan tiap orang):** [`task/tasktheo.md`](task/tasktheo.md) · [`task/tasksteve.md`](task/tasksteve.md) · [`task/tasksyafa.md`](task/tasksyafa.md) · [`task/taskdirgie.md`](task/taskdirgie.md) · [`task/taskfriska.md`](task/taskfriska.md).

**Catatan perubahan wajib:** setiap orang yang mengerjakan apa pun (kode, desain, riset, review, uji, dokumentasi, deploy) menulis di `.agent/.changes/<nama>.md` — lihat bagian 7.1 dan [`.agent/.changes/README.md`](.agent/.changes/README.md).

## 3. Detail tugas per orang

### Friska — UI/UX Designer (Canva)

**Tugas inti**

1. Riset moodboard & referensi: situs hardware/premium dark UI, studio inspection bay, tipografi editorial.
2. Menyusun **palet warna** di Canva (obsidian, champagne, mocha, ivory, warna status aman/waspada/bahaya) lengkap dengan kode HEX dan rasio kontras (teks normal minimal 4.5:1).
3. Menentukan tipografi (display, UI, mono), skala ukuran, radius, bayangan, dan gaya ikon (SVG garis tipis).
4. Membuat **mockup high-fidelity di Canva** untuk semua layar, masing-masing versi desktop (1440 px) dan mobile (390 px):
   - Beranda: hero 3D, koleksi & filter, kartu komponen, modal inspeksi 3D, drawer keranjang.
   - Masuk/Daftar: panel form, tab, mode demo, state error/loading.
   - Builder: viewer 3D rakitan, strip slot kategori, pemilih komponen, dashboard grafik (skor, FPS, daya, termal, checklist, biaya), modal simpan & simulasi pesanan.
   - Admin: statistik, toolbar filter, tabel desktop, kartu mobile, modal tambah/sunting, konfirmasi hapus, state akses ditolak.
   - Komponen: tombol (normal/hover/focus/disabled), input, select, toast, badge stok, empty state, skeleton/loading.
5. Menuliskan **handoff** ke `docs/design/README.md`: tautan Canva (mode view/comment), daftar HEX, aturan spacing/radius, perilaku animasi (150–300 ms), dan catatan perubahan dari desain lama.
6. Mengekspor mockup utama ke `docs/design/` (PNG/WebP ringan, sisi terpanjang ≤ 1600 px).

**Batas kerja:** hanya menulis di `docs/design/**`. Tidak mengubah kode.

**Definisi selesai:** semua layar utama punya mockup desktop + mobile, palet & kontras terdokumentasi, Dirgie menyatakan handoff cukup untuk mulai implementasi.

### Dirgie — Frontend Engineer

**Tugas inti**

1. Menerjemahkan desain Friska ke kode: token CSS di `src/style.css` / `src/app.css`, markup di `src/views/*.js`, `src/ui/*.js`, `index.html`.
2. Menjaga tampilan tetap **ringan**: utamakan CSS (gradient, border, shadow) dan SVG inline; tanpa gambar latar besar, tanpa library UI/animasi baru tanpa persetujuan Theo.
3. Responsif menyeluruh 390–1440+ px: tabel admin berubah menjadi kartu berlabel di layar sempit, bilah navigasi bawah seluler, tidak ada overflow horizontal.
4. Aksesibilitas: fokus terlihat, `aria-*` tepat, focus trap modal/drawer, `prefers-reduced-motion`, kontras teks.
5. Menjaga semua state UI (hover, focus, disabled, error, empty, loading, toast) konsisten dengan desain.
6. Optimasi render: transisi hanya `transform`/`opacity`, hindari layout shift, pastikan inisialisasi 3D & Firebase tidak memblokir tampilan awal.
7. Revisi desain berdasarkan review Steve dan temuan QA Theo; ikut review PR desain sesama.

**Batas kerja:** presentasi & styling (`src/style.css`, `src/app.css`, markup di `src/views/*.js`, `src/ui/chrome.js`, `index.html`). Perubahan logika di file `views/*.js` dikoordinasikan dengan Syafa/Theo agar tidak bentrok.

**Definisi selesai:** tampilan sesuai mockup (selisih wajar), lulus build, tidak ada regresi fungsi, lolos checklist responsif & aksesibilitas, screenshot sebelum/sesudah dilampirkan di PR.

### Syafa — Backend Engineer (Firebase)

**Tugas inti**

1. Merancang & memelihara model data Firestore: `products`, `users`, `builds` (field, tipe, validasi).
2. Implementasi `src/lib/store-firebase.js` dan menjaga kesetaraan perilaku dengan `src/lib/store-demo.js` (Mode Demo tanpa kunci).
3. Auth email/password: daftar, masuk, keluar, pemulihan sesi, pesan error yang ramah dalam Bahasa Indonesia; opsi reset password bila tetap gratis & aman.
4. Menulis dan menguji `firestore.rules` + `firestore.indexes.json`:
   - `products`: baca publik, tulis hanya admin (cek `users/{uid}.role == "admin"`), validasi field.
   - `users`: hanya pemilik (dan admin untuk baca); pengguna tidak bisa menaikkan `role`/mengubah `email`.
   - `builds`: hanya pemilik; validasi `uid`, `name`, `items`, `totalPrice`.
5. Efisiensi kuota Spark: hindari tulis per ketikan, batasi jumlah query, gunakan data lokal/draft untuk hal yang tidak perlu ke server, tangani timeout/offline.
6. Menyiapkan `firebase.json`, `.env.example`, dan memastikan variabel `VITE_FIREBASE_*` cukup untuk build Vercel.
7. Menguji dengan Firebase Emulator Suite atau proyek uji, lalu menulis panduan singkat setup/seed/troubleshooting di `README.md` bagian backend (koordinasi dengan Theo).
8. Menyerahkan pekerjaan ke Theo untuk review & perapian; menjelaskan perubahan skema/rules di PR.

**Batas kerja:** `src/lib/store*.js`, `src/lib/firebase-config.js`, `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `.env.example`.

**Definisi selesai:** semua operasi frontend berjalan di Mode Demo dan Firebase, rules menolak akses tidak sah, tidak ada rahasia yang masuk repo, build sukses dengan/ tanpa env.

### Theo — Tech Lead, Integrator & QA

**Tugas inti**

1. **Merapikan pekerjaan Syafa**: review kode backend, konsistensi penamaan, pemisahan tanggung jawab, dokumentasi, serta kontrak data antara store ↔ view (`builder.js`, `admin.js`, `auth.js`, `landing.js`).
2. Menjaga arsitektur: routing & guard (`src/router.js`, `src/main.js`), `src/lib/analyze.js`, `power.js`, mesin 3D (`build-viewer.js`, `viewer.js`, `models/*`), data katalog (`src/data/products.js`).
3. Mengelola alur PR: menetapkan prioritas, me-review atau menunjuk reviewer, menyelesaikan konflik merge, menjaga `main` selalu bisa di-build.
4. QA lintas fitur di Mode Demo dan Firebase: registrasi, login, guard rute, Builder 3D, grafik, simpan/muat/hapus rakitan, simulasi pesanan, CRUD admin, stepper stok, seed katalog, responsif 390 px, keyboard, konsol bersih.
5. Menjaga performa: cek ukuran bundle dan lighthouse, tolak dependency baru yang tidak perlu.
6. Rilis: `npm run build`, deploy Firebase Hosting (`firebase deploy --only hosting,firestore:rules,firestore:indexes`) dan Vercel, smoke test produksi.
7. Dokumentasi: `README.md`, `PEMBAGIAN-TUGAS.md`, catatan rilis; menyiapkan CI build di `.github/workflows/build.yml`.
8. Menjembatani temuan Steve menjadi tugas yang jelas untuk Dirgie/Syafa dan memastikan semuanya selesai.

**Batas kerja:** file integrasi & rilis (`main.js`, `router.js`, `vite.config.js`, `package.json`, `vercel.json`, `.github/**`, `README.md`, `PEMBAGIAN-TUGAS.md`) serta review seluruh kode. Theo adalah pemilik akhir kualitas rilis.

**Definisi selesai:** `main` hijau, seluruh alur lulus QA, situs produksi terverifikasi di Firebase Hosting dan Vercel, dokumentasi akurat.

### Steve (Karasu) — Product Analyst & Design Reviewer

**Tugas inti**

1. Riset kebutuhan pengguna & pembanding (configurator PC lain): apa yang wajib ada, apa yang membedakan rakit.core, apa yang membuat berat.
2. Menyusun & memelihara backlog berprioritas di `docs/features/` (atau GitHub Issues): tulis **user story**, alur, dan **acceptance criteria** yang bisa diuji.
3. Meninjau desain Friska: apakah pesan produk jelas, hierarki visual benar, copy Bahasa Indonesia konsisten, edge case (stok habis, error, kosong) terpikirkan. Beri catatan per layar, bukan kesan umum.
4. Meninjau implementasi Dirgie di browser (desktop & mobile): bandingkan dengan mockup, cek konsistensi, keterbacaan, dan rasa "mewah tapi ringan". Beri review di PR dan daftar revisi konkret.
5. Uji eksploratif fitur, catat bug/UX friction sebagai issue berlabel (`bug`, `ux`, `design-review`, `prioritas`) untuk pemilik terkait.
6. Menjaga fitur baru tetap memenuhi batasan gratis & ringan (tidak meminta fitur yang butuh server/berbayar).
7. UAT akhir terhadap acceptance criteria sebelum rilis.

**Batas kerja:** `docs/features/**`, `docs/PRODUCT.md`, issue & review. Tidak mengubah kode; masukan lewat issue/PR comment.

**Definisi selesai:** setiap fitur besar punya spesifikasi & acceptance criteria sebelum dikerjakan, review desain terdokumentasi, UAT ditandatangani sebelum rilis.

## 4. Pembagian rata — rencana sprint

Ritme: **1 sprint = 2 minggu**, 5 sprints. Setiap orang memegang satu deliverable utama per sprint dengan beban seimbang (S = ±1–2 hari, M = ±3 hari, L = ±5 hari, dibagi rata antar minggu).

| Sprint | Friska (Design) | Dirgie (Frontend) | Syafa (Backend) | Theo (Lead/QA) | Steve (Product/Review) |
| --- | --- | --- | --- | --- | --- |
| **S1 — Fondasi visual & backend** | Moodboard, palet warna + kontras, tipografi, mockup Beranda & Auth (desktop + mobile) **(M)** | Tokenisasi CSS, rapikan stylesheet, state komponen dasar: tombol, input, modal, toast **(M)** | Audit model data + finalisasi `firestore.rules`, pesan error, timeout store **(M)** | Review backend Syafa, kontrak store ↔ view, pasang CI build **(M)** | Riset fitur & pengguna, backlog berprioritas + acceptance criteria **(M)** |
| **S2 — Builder 3D** | Mockup lengkap Builder: viewer, slot, picker, dashboard grafik, modal simpan/pesanan **(L)** | Implementasi redesign Builder + responsif 390 px + aksesibilitas **(L)** | Sinkronisasi store Demo/Firebase, mode offline/timeout, efisiensi baca-tulis **(L)** | Integrasi BuildViewer + dashboard, uji E2E builder/simpan/muat **(L)** | Review UX/visual Builder + uji alur pengguna, daftar revisi **(M)** |
| **S3 — Admin, Auth & polish** | Mockup Admin (tabel → kartu mobile), Auth, state kosong/error/loading; audit kontras akhir **(M)** | Implementasi redesign Admin + Auth + micro-interaction; audit Lighthouse **(M)** | Hardening rules, uji emulator, seed katalog, dokumentasi backend **(M)** | Uji CRUD admin, stepper stok, guard rute & peran; refactor + merge temuan **(M)** | Uji eksploratif lintas perangkat, review akhir desain Dirgie vs mockup **(M)** |
| **S4 — Performa & rilis** | Finalisasi file Canva, ekspor aset, catatan handoff & komponen baru **(S)** | Optimasi performa (bundle, lazy, gambar), audit aksesibilitas & responsif final **(M)** | Deploy rules/indexes/hosting Firebase, verifikasi data produksi + panduan seed **(M)** | Final build, deploy Vercel, smoke test produksi, dokumentasi rilis **(M)** | UAT akhir vs acceptance criteria, susun backlog pasca-rilis **(S)** |

**Ritual rutin (berjalan terus setelah rilis):**

| Orang | Rutinitas |
| --- | --- |
| Friska | Menambah komponen/screen desain untuk fitur backlog berikutnya; jaga konsistensi palet di Canva. |
| Dirgie | Review PR desain, jaga kelas CSS agar tidak duplikat, cek tampilan tiap perubahan di 390 px & 1440 px. |
| Syafa | Pantau aturan Firestore & efisiensi kuota, dokumentasikan perubahan skema. |
| Theo | Review & merge PR tiap ≤ 2 hari kerja, jaga `main` hijau, pimpin rilis. |
| Steve | Grooming backlog tiap awal sprint, review desain/UX tiap PR yang menyentuh UI. |

## 5. Requirement wajib: gratis di Firebase + Vercel

Aplikasi **harus tetap bisa di-deploy maksimal hanya di Firebase (paket Spark) dan Vercel (Hobby)** tanpa biaya. Karena itu:

**Arsitektur yang boleh**

- Aplikasi **SPA statis** hasil `npm run build` (folder `dist/`) — Vite + JavaScript + Three.js + Firebase Web SDK.
- Backend hanya layanan gratis Firebase: **Authentication (Email/Password)**, **Cloud Firestore**, **Firebase Hosting**.
- `vercel.json` melayani `dist` dengan rewrite SPA untuk `/masuk`, `/rakit`, `/admin`.
- Semua aset (font WOFF2, ikon SVG, model 3D prosedural) dibundel mandiri; tanpa CDN eksternal.
- Tanpa kunci Firebase, aplikasi otomatis berjalan dengan **Mode Demo** (localStorage).

**Dilarang**

- Cloud Functions, server Express/Node, SSR, API routes/Vercel Functions, cron server.
- Cloud Storage/Firebase Storage untuk unggahan pengguna (butuh paket berbayar/tidak perlu).
- Layanan berbayar atau butuh kartu kredit: Vertex AI, Maps, Analytics berbayar, layanan gambar berbayar, database eksternal.
- Library/aset berat baru tanpa persetujuan Theo: framework UI, video/GIF besar, gambar > 300 KB, model 3D > 500 KB, font tambahan.
- Menyimpan rahasia di repo: `.env.local`, kunci privat, token; gunakan `.env.example` sebagai templat dan Environment Variables di Vercel / build lokal untuk Firebase.

**File konfigurasi yang harus dijaga**

| File | Fungsi | Pemilik |
| --- | --- | --- |
| `vite.config.js` | `base: './'`, build statis | Theo |
| `firebase.json` | Hosting `dist`, rewrite SPA, cache aset, CSP domain Firebase, referensi rules/indexes | Syafa (review Theo) |
| `firestore.rules` | Aturan keamanan `products`, `users`, `builds`, tolak sisanya | Syafa (review Theo) |
| `firestore.indexes.json` | Indeks komposit (saat ini kosong) | Syafa |
| `vercel.json` | Build Vite, rewrite SPA, header cache/keamanan/CSP | Theo |
| `.env.example` | Daftar variabel `VITE_FIREBASE_*` | Syafa |
| `.github/workflows/build.yml` | CI: `npm ci` + `npm run build` di setiap push/PR | Theo |

**Batas hemat kuota Spark (perkiraan; cek dokumentasi Firebase terbaru)**

- Firestore Spark: ±1 GiB penyimpanan, ±50.000 baca/hari, ±20.000 tulis/hari, ±20.000 hapus/hari.
- Hosting Spark: penyimpanan & transfer harian gratis; Vercel Hobby: bandwidth bulanan gratis.
- Praktik wajib: jangan menulis draft per ketikan (draft cukup di localStorage), jangan memanggil `listProducts()` berulang tanpa perlu (`ctx.refreshProducts()` setelah mutasi), batasi ukuran katalog dalam 1 koleksi (52–200 dokumen aman), gunakan batch untuk seeding.
- Jika kuota harian habis, aplikasi tidak otomatis beralih ke Mode Demo — karena itu jaga pemakaian tetap wajar, hindari query berulang, dan tampilkan pesan error yang ramah.

## 6. Standar kualitas (Definition of Done umum)

Setiap PR/pekerjaan dianggap selesai bila:

- [ ] `npm run build` sukses tanpa error; tidak ada error di konsol browser.
- [ ] Alur terkait diuji di **Mode Demo** dan, bila menyentuh backend, di **Firebase** (atau dijelaskan bila belum diuji).
- [ ] Tidak ada overflow horizontal di lebar 390 px, 768 px, 1440 px.
- [ ] Bisa dioperasikan keyboard (Tab, Enter, Esc) dan modal/drawer mengembalikan fokus.
- [ ] `prefers-reduced-motion` dihormati; animasi memakai `transform`/`opacity`.
- [ ] Bahasa UI Indonesia, konsisten, sopan, tanpa teks placeholder/dummy.
- [ ] Tidak ada `.env.local`, token, `node_modules/`, `dist/` yang ikut ter-commit.
- [ ] Screenshot sebelum/sesudah dilampirkan untuk perubahan tampilan.
- [ ] `.agent/.changes/<nama>.md` sudah diperbarui (wajib untuk semua pekerjaan).
- [ ] Dokumentasi terkait diperbarui.

**Anggaran performa (target ringan)**

| Metrik | Target |
| --- | --- |
| JS awal (gzip) | ≤ 300 KB (Firebase SDK dimuat malas, hanya bila mode Firebase) |
| CSS awal (gzip) | ≤ 40 KB |
| Total transfer beranda setelah 3D & thumbnail | ≤ 1,5 MB |
| Satu file gambar/aset | ≤ 300 KB (utamakan SVG/WebP) |
| Lighthouse (desktop) | Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 90 |
| Lighthouse (mobile) | Performance ≥ 75–80, Accessibility ≥ 95, Best Practices ≥ 95 |
| Interaksi (klik pilih komponen, tab, modal) | Terasa instan; tidak ada long task > 200 ms selain inisialisasi WebGL |
| Layout shift (CLS) | ≤ 0,1 |

Cara cek cepat: `npm run build`, lihat ringkasan ukuran di terminal, lalu `npm run preview` dan buka DevTools → Lighthouse / Network (tab Mobile).

## 7. Alur kerja Git & kepemilikan file

### Struktur folder yang disepakati

```
E-Commerce-Rakit-PC/
├─ index.html                     shell SPA
├─ package.json / package-lock.json
├─ vite.config.js
├─ .env.example                   templat variabel Firebase
├─ .gitignore
├─ README.md                      panduan aplikasi
├─ PEMBAGIAN-TUGAS.md             dokumen ini
├─ firebase.json                  Hosting + referensi rules/indexes
├─ firestore.rules
├─ firestore.indexes.json
├─ vercel.json
├─ .github/
│  ├─ workflows/build.yml         CI build
│  └─ pull_request_template.md
├─ docs/
│  ├─ PRODUCT.md                  ringkasan produk
│  ├─ DESIGN.md                   token & prinsip desain
│  ├─ design/                     hasil desain Friska (mockup, catatan, README handoff)
│  ├─ features/                   spesifikasi fitur & backlog (Steve)
│  └─ screenshots/                screenshot untuk dokumentasi
├─ task/
│  ├─ README.md                   indeks & aturan lembar tugas
│  ├─ tasktheo.md                 lembar tugas Theo
│  ├─ tasksteve.md                lembar tugas Steve (Karasu)
│  ├─ tasksyafa.md                lembar tugas Syafa
│  ├─ taskdirgie.md               lembar tugas Dirgie
│  └─ taskfriska.md               lembar tugas Friska
├─ .agent/
│  ├─ README.md                   penjelasan folder catatan kerja
│  └─ .changes/                   catatan perubahan tim (wajib diisi siapa pun yang mengerjakan)
│     ├─ README.md                aturan, format & contoh entri
│     └─ theo.md                  contoh terisi (catatan perubahan Theo)
├─ public/
│  └─ favicon.svg
└─ src/
   ├─ main.js                     boot, router, guard, toast
   ├─ router.js                   History API router
   ├─ style.css / app.css         token + gaya landing / gaya shell aplikasi
   ├─ data/products.js            katalog 52 komponen
   ├─ lib/                        store (demo/firebase), analisis, 3D, utilitas, models/
   ├─ ui/                         chrome, modal, charts
   └─ views/                      landing, auth, builder, admin
```

### Kepemilikan file (usulan)

| Area | Pemilik utama | Boleh diubah oleh |
| --- | --- | --- |
| `docs/design/**` | Friska | — |
| `docs/features/**` | Steve | — |
| `src/style.css`, `src/app.css`, `index.html`, `src/ui/chrome.js` | Dirgie | konsultasi |
| Markup/kelas di `src/views/*.js` | Dirgie | logika oleh Syafa/Theo (PR terpisah) |
| `src/lib/store*.js`, `src/lib/firebase-config.js`, `firestore.*`, `firebase.json`, `.env.example` | Syafa | review Theo |
| `src/main.js`, `src/router.js`, `src/lib/analyze.js`, `power.js`, `build-viewer.js`, `viewer.js`, `models/*`, `src/data/products.js`, `vite.config.js`, `vercel.json`, `package.json`, `.github/**` | Theo | diskusi dulu |
| `README.md`, `PEMBAGIAN-TUGAS.md`, `docs/PRODUCT.md`, `docs/DESIGN.md` | Theo | masukan semua |
| `task/**`, `.agent/.changes/theo.md` | Theo | — |
| `.agent/.changes/<nama>.md` | Masing-masing anggota | — (wajib diisi setiap mengerjakan apa pun) |
| `.agent/.changes/README.md` | Theo | usulan lewat PR |

> File `src/views/*.js` memuat tampilan dan logika sekaligus. Agar aman: **Dirgie** fokus pada kelas/markup/CSS, **Syafa** pada pemanggilan store/validasi. Bila satu PR menyentuh keduanya, pecah menjadi dua PR kecil atau koordinasikan di grup sebelum mulai.

### 7.1 Catatan perubahan wajib — `.agent/.changes/<nama>.md`

Setiap orang yang **mengerjakan apa pun** — menulis kode, membuat mockup Canva, riset fitur, review desain, uji QA, memperbaiki dokumen, deploy — wajib membuat/memperbarui file catatannya sendiri:

| Nama | File |
| --- | --- |
| Theo | `.agent/.changes/theo.md` (sudah ada, jadi contoh format) |
| Steve (Karasu) | `.agent/.changes/steve.md` |
| Syafa | `.agent/.changes/syafa.md` |
| Dirgie | `.agent/.changes/dirgie.md` |
| Friska | `.agent/.changes/friska.md` |

- File baru dibuat sendiri bila belum ada (huruf kecil semua).
- **Entri terbaru ditaruh paling atas**; jangan hapus entri lama.
- Isi minimal: tanggal (`YYYY-MM-DD`), judul singkat, jenis (fitur/perbaikan/desain/review/riset/dokumentasi/deploy), file yang disentuh, ringkasan 2–4 kalimat, cara verifikasi, optional temuan lanjutan. Format & contoh lengkap: [`.agent/.changes/README.md`](.agent/.changes/README.md).
- Tulis file ini **sebelum membuat PR**; ikut di-commit dalam PR yang sama dengan pekerjaanmu.
- Jangan pernah menaruh kata sandi, API key, token, atau isi `.env.local` di catatan ini.
- Theo memeriksa kelengkapan catatan ini saat review sebelum merge.

### Branch & commit

- `main` = selalu stabil & bisa di-build. **Jangan push langsung ke `main`.**
- Buat branch dari `main` terbaru: `nama/topik-singkat`, contoh: `dirgie/redesign-builder`, `syafa/rules-hardening`, `friska/mockup-admin`, `steve/backlog-fiturdan-qa`, `theo/integrasi-sprint2`.
- Commit kecil dan jelas, format **Conventional Commits**:
  - `feat(builder): tambah tombol reset kamera`
  - `fix(landing): perbaiki kartu daya di drawer keranjang`
  - `style(admin): rapikan kartu tabel di layar sempit`
  - `docs(tim): perbarui pembagian tugas`
  - `refactor(store): sederhanakan operasi simpan rakitan`
  - `chore(ci): tambah workflow build`
- Satu PR = satu tujuan. Jelaskan **apa, kenapa, cara uji, screenshot** (bila UI).

## 8. Tutorial Git: clone, pull, push, dan Pull Request

Semua perintah dijalankan di terminal (Git Bash, PowerShell, atau Terminal VS Code). Wajib sudah memasang [Git](https://git-scm.com/downloads) dan punya akun GitHub.

### 8.1 Persiapan sekali saja

```bash
# 1) Isi identitas Git (dipakai di riwayat commit)
git config --global user.name "Nama Kamu"
git config --global user.email "email-github-kamu@example.com"

# 2) Clone repositori (minta Theo mengundangmu sebagai collaborator dulu)
git clone https://github.com/<akun-github>/E-Commerce-Rakit-PC.git
cd E-Commerce-Rakit-PC

# 3) Pasang dependensi
npm install

# 4) Siapkan env lokal (opsional; tanpa ini aplikasi jalan di Mode Demo)
#    PowerShell:
Copy-Item .env.example .env.local
#    Git Bash / macOS / Linux:
cp .env.example .env.local
```

Minta izin tulis (Write) ke Theo di **GitHub → repo → Settings → Collaborators** sebelum mencoba `git push`.

### 8.2 Rutinitas harian: ambil perubahan terbaru (pull)

Lakukan **setiap mau mulai kerja**:

```bash
git checkout main          # pindah ke branch utama
git pull origin main       # ambil perubahan terbaru dari GitHub
npm install                # hanya bila package.json/package-lock.json berubah
```

`git pull` = `git fetch` (ambil kabar terbaru) + `git merge` (gabungkan ke lokal). Simpan/kumpulkan pekerjaan setengah jadi dulu bila ada (lihat 8.6).

### 8.3 Mulai tugas baru di branch sendiri

```bash
git checkout main
git pull origin main
git checkout -b dirgie/redesign-beranda   # ganti sesuai nama & topik
```

### 8.4 Simpan & kirim pekerjaan (commit + push)

```bash
git status                       # lihat file apa saja yang berubah
git diff                         # lihat isi perubahannya (tekan q untuk keluar)
# perbarui .agent/.changes/<nama>.md (catatan perubahanmu) di sini
npm run build                    # pastikan tidak ada error
git add .                        # daftarkan perubahan (cek dulu tidak ada .env.local!)
git commit -m "style(beranda): terapkan palet champagne pada kartu komponen"
git push -u origin dirgie/redesign-beranda
```

- Pertama kali push branch: pakai `-u` agar tersambung ke GitHub. Push berikutnya cukup `git push`.
- Cek `git status` sebelum commit: pastikan hanya file yang relevan. Jangan pernah `git add -f .env.local`.
- Melihat riwayat commit: `git log --oneline -10`.

### 8.5 Membuat Pull Request (PR) & merge

1. Buka repo di GitHub → akan muncul tombol **"Compare & pull request"** untuk branch yang baru di-push (atau menu **Pull requests → New pull request**, pilih `main` ← `branch-mu`).
2. Isi judul dan deskripsi (template PR sudah tersedia di `.github/pull_request_template.md`): apa yang berubah, kenapa, cara uji, screenshot untuk perubahan tampilan.
3. Tambahkan reviewer: **Theo** (wajib) dan **Steve** untuk PR yang menyentuh UI/UX; **Syafa** untuk PR CRUD/auth jika perlu.
4. Tunggu CI **build** berjalan (centang hijau) dan review pertama (target ≤ 2 hari kerja).
5. Perbaiki bila diminta: lakukan commit & `git push` lagi di branch yang sama — PR otomatis terbarui.
6. Setelah disetujui & CI hijau, **Theo/penulis** menekan **Squash and merge** (kecuali disepakati lain).
7. Hapus branch di GitHub bila sudah di-merge.

### 8.6 Sinkronisasi setelah PR di-merge / bila `main` berubah

```bash
git checkout main
git pull origin main
git branch -d dirgie/redesign-beranda     # hapus branch lokal yang sudah di-merge
```

Bila `main` berubah saat branch-mu belum di-merge, gabungkan dulu sebelum minta review:

```bash
git checkout dirgie/redesign-beranda
git pull origin main          # atau: git fetch origin && git merge origin/main
# selesaikan konflik bila ada (lihat 8.7), lalu:
npm run build
git push
```

### 8.7 Bila terjadi konflik merge

Git akan menandai file bentrok dengan penanda `<<<<<<<`, `=======`, `>>>>>>>`.

1. Buka file tersebut di VS Code (tab **Merge Editor** / tampilan konflik).
2. Pilih **Accept Current / Incoming** atau gabungkan manual, lalu **hapus semua penanda** `<<<<<<<`, `=======` , `>>>>>>>`.
3. Uji: `npm run build` lalu buka aplikasi seperlunya.
4. Tandai selesai & kirim:

```bash
git add <file-yang-diperbaiki>
git commit                  # bila sedang merge manual
git push
```

Bila bingung saat konflik: jangan force push. Hubungi pemilik file (tabel kepemilikan di atas) atau Theo.

### 8.8 Menyimpan pekerjaan sementara (stash) & membatalkan perubahan

```bash
git stash                    # simpan perubahan belum di-commit, kembali ke kondisi bersih
git stash list               # lihat daftar stash
git stash pop                # ambil kembali perubahan tersimpan

git restore <file>           # batalkan perubahan file yang belum di-add
git restore --staged <file>  # keluarkan file dari staging (belum hilang perubahannya)
git reset --soft HEAD~1      # batal commit terakhir, perubahan tetap ada
```

### 8.9 Aturan main Git

- **Jangan** `git push --force` / `--force-with-lease` ke `main`. Force-push branch pribadi hanya jika belum ada yang menariknya.
- **Jangan** kirim `node_modules/`, `dist/`, `.env.local`, `.vercel/`, atau file rahasia — pastikan `.gitignore` bekerja (`git status` tidak menampilkannya).
- **Jangan** `git add -A` membabi buta; cek `git status`/`git diff` dulu.
- Pull dulu sebelum mulai; branch kecil; PR kecil; komunikasi di grup sebelum menyentuh file milik orang lain.
- Bila macet/ada error Git: jangan asal hapus folder `.git` atau clone ulang tanpa bertanya. Salin pesan error ke grup atau tanyakan ke Theo.

## 9. Backlog fitur kandidat (ringan, tetap gratis)

Diusulkan Steve, diprioritaskan bersama; semuanya harus lolos batasan bagian 5.

| Ide fitur | Manfaat | Catatan ringan |
| --- | --- | --- |
| Reset password via email Firebase | Pengguna tidak terkunci | Halaman `/masuk?mode=lupa`, tanpa server |
| Tautan berbagi rakitan (query/hash) | Bagikan konfigurasi ke teman | Encode pilihan di URL, dibaca Builder; tanpa data server |
| Ekspor daftar komponen (salin teks / CSV) | Belanja ke toko offline | Dibuat di klien dari state lokal |
| Filter & sort katalog lebih kaya | Cari komponen lebih cepat | Di klien; katalog ≤ 200 item aman |
| Dialog pintasan keyboard (`?`) | Edukasi aksesibilitas | Statis, kecil |
| Riwayat harga stok/notifikasi stok menipis | Admin lebih sigap | Turunan data stok yang ada |
| Perbandingan 2 komponen sekategori | Bantu keputusan | Modal ringan, tanpa query tambahan |
| Halaman 404 ramah + tombol kembali | Pengalaman lebih rapi | Murni frontend |
| Skeleton loading & transisi halus | Kesan cepat & mewah | CSS, hormati reduced-motion |
| Reset draft Builder | Kontrol pengguna | localStorage saja |

**Ditolak** (kecuali tujuan proyek berubah): unggah gambar/foto, chat real-time, pembayaran nyata, AI generatif berbayar, server API, akun marketplace.

## 10. Koordinasi & ritme kerja

- **Sprint 2 minggu**, mulai Senin; sprint planning singkat (tentukan 1 deliverable utama tiap orang + review acceptance criteria dari Steve).
- **Update async** di grup (2–3 baris): selesai apa, lanjut apa, hambatan apa.
- **Review SLA**: Theo/Steve menanggapi PR ≤ 2 hari kerja; bila tidak ada kabar, mention di grup.
- **Design freeze** per sprint: setelah Friska selesai mockup sprint, Dirgie mulai implementasi; perubahan di tengah jalan masuk backlog sprint berikutnya.
- **Definition of Done** di bagian 6 wajib dicek di setiap PR sebelum merge.
- **Rilis**: akhir S4 ke Firebase Hosting & Vercel, lalu masuk siklus backlog pasca-rilis dengan porsi seimbang.

## 11. Kontak peran

| Peran | Nama | Tugas yang bisa ditanyakan |
| --- | --- | --- |
| Tech Lead & rilis | **Theo** | Git/GitHub, merge, arsitektur, task Syafa, deploy, rilis |
| Backend | **Syafa** | Firebase, Firestore rules, Auth, env, data katalog |
| Frontend/UI | **Dirgie** | CSS, tampilan, responsif, aksesibilitas, implementasi mockup |
| Desain | **Friska** | Palet, tipografi, mockup Canva, handoff visual |
| Produk & QA | **Steve (Karasu)** | Backlog, acceptance criteria, review desain, uji fitur |
