# rakit.core

Aplikasi web **rakit PC 3D** bergaya obsidian dark-luxury: pengunjung melihat katalog komponen lengkap, mendaftar/masuk, lalu langsung diarahkan ke **Builder** untuk merakit PC dan melihat **pratinjau 3D rakitan utuh** — bukan sekadar komponen terpisah. Setiap pilihan langsung memperbarui grafik performa, daya, termal, kebisingan, kompatibilitas, dan anggaran. Halaman **Admin** dipakai untuk mengelola katalog komponen dan stok.

Seluruh backend memakai **Firebase saja** (Authentication, Cloud Firestore, Hosting) tanpa Cloud Functions sehingga tetap muat di paket **Spark (gratis)**. Tanpa kunci Firebase, aplikasi otomatis berjalan dalam **Mode Demo** (localStorage) sehingga semua alur bisa dicoba langsung.

## Tim pengembang

| Nama | Peran | Lembar tugas |
| --- | --- | --- |
| **Theo** | Tech Lead, Integrator & QA | [`task/tasktheo.md`](task/tasktheo.md) |
| **Steve** | Product Analyst & Design Reviewer | [`task/tasksteve.md`](task/tasksteve.md) |
| **Syafa** | Backend Engineer (Firebase) | [`task/tasksyafa.md`](task/tasksyafa.md) |
| **Dirgie** | Frontend Engineer / UI Implementer | [`task/taskdirgie.md`](task/taskdirgie.md) |
| **Friska** | UI/UX Designer (Canva) | [`task/taskfriska.md`](task/taskfriska.md) |

- Panduan lengkap pembagian tugas, rencana sprint, requirement gratis Firebase + Vercel, dan tutorial Git push/pull: [`PEMBAGIAN-TUGAS.md`](PEMBAGIAN-TUGAS.md).
- **Catatan perubahan wajib:** siapa pun yang mengerjakan apa pun menulis di [`.agent/.changes/<nama>.md`](.agent/.changes/README.md) — aturan & contoh: [`.agent/.changes/README.md`](.agent/.changes/README.md), contoh terisi: [`theo.md`](.agent/.changes/theo.md).

## Tampilan

| Pratinjau 3D + pemilih komponen | Dashboard performa |
| --- | --- |
| ![Builder dengan pratinjau 3D rakitan utuh dan pemilih komponen](docs/screenshots/builder-3d.png) | ![Dashboard skor performa, FPS, daya, termal, dan kompatibilitas](docs/screenshots/builder-dashboard.png) |

| Beranda | Admin katalog & stok |
| --- | --- |
| ![Beranda rakit.core](docs/screenshots/hero-desktop.png) | ![Halaman admin untuk mengelola komponen dan stok](docs/screenshots/admin.png) |

## Alur aplikasi

```
/ (Beranda) ──► /masuk (Masuk / Daftar) ──► /rakit (Builder 3D) ──► simpan rakitan / simulasi pesanan
                     │
                     └─ akun ber-role admin ──► /admin (katalog & stok)
```

| Rute | Isi |
| --- | --- |
| `/` | Landing: hero 3D, 52 komponen dalam 8 kategori, pencarian & filter, modal inspeksi 3D per komponen, keranjang rakitan, dan tombol "Lanjutkan ke Builder". |
| `/masuk` | Masuk, daftar (`?mode=daftar`), atau lupa kata sandi (`?mode=lupa`). Pengguna yang sudah masuk otomatis dialihkan ke `/rakit` (atau `?next=` yang aman). Di Mode Demo tersedia tombol isi-cepat akun demo. |
| `/rakit` | **Builder**: pratinjau 3D rakitan utuh, 8 slot kategori, pemilih komponen dengan pratinjau kompatibilitas, grafik performa/daya/termal, checklist kompatibilitas, rincian biaya, rakitan tersimpan, dan simulasi pesanan. Wajib masuk. |
| `/admin` | **Admin**: statistik katalog & stok, pencarian/filter, tabel komponen dengan stepper stok cepat, tambah/sunting/hapus komponen, dan muat ulang katalog bawaan. Hanya untuk akun `role: "admin"` (pengguna biasa melihat kartu "Akses terbatas"). |

## Fitur utama

- **Katalog lengkap 52 komponen** di 8 kategori: CPU (7), Motherboard (8), RAM (7), GPU (7), Penyimpanan (6), Catu Daya (6), Pendingin (6), dan Casing (5) — masing-masing dengan spesifikasi teknis terstruktur.
- **Builder 3D rakitan utuh** — komponen pilihan dipasang ke dalam casing di atas turntable: motherboard, CPU, RAM, GPU, SSD, PSU, pendingin (udara/AIO), dan casing. Kategori aktif disorot kotak emas; drag untuk memutar, gulir untuk zoom, tombol "Putar otomatis"/"Atur ulang", serta kontrol papan ketik (panah, `+`/`-`, `R`).
- **Grafik performa hidup** yang dihitung ulang setiap kali komponen diganti:
  - cincin skor **Gaming, Produktivitas, Creator, Ray Tracing & AI** (0–100);
  - grafik batang **estimasi FPS 1080p / 1440p / 4K** (dibatasi CPU dan/atau GPU, dengan penanda bila estimasi masih parsial);
  - meter **beban daya vs kapasitas PSU**, estimasi TDP total, rekomendasi PSU, dan ruang cadangan;
  - bar **suhu CPU, suhu GPU, kebisingan sistem**, dan skor termal;
  - checklist **10 pemeriksaan kompatibilitas**: socket CPU–motherboard, tipe & kecepatan memori, jumlah slot DIMM, ukuran motherboard vs casing, ruang GPU, dukungan socket pendingin, tinggi cooler/radiator, slot M.2, kapasitas PSU, dan ketersediaan stok;
  - rincian **estimasi biaya** per kategori.
- **Pratinjau kompatibilitas di pemilih** — setiap kartu kandidat menandai "Cocok", "Perhatian", "Tidak cocok", atau "Stok habis" sebelum dipilih.
- **Rakitan tersimpan** — simpan, perbarui, muat, dan hapus beberapa konfigurasi per akun; draf pilihan terakhir tersimpan otomatis di peramban per pengguna.
- **Simulasi pesanan** — ringkasan komponen, total, skor, daya, dan suhu; tidak ada pembayaran yang diproses.
- **Admin katalog & stok** — CRUD komponen dengan formulir teknis per kategori (spesifikasi `specs` dirakit otomatis dari isian), ID otomatis (`RC-CPU-17`, `RC-MB-09`, …), stepper stok `−/+` atau ketik langsung, statistik stok menipis/habis, serta seeding katalog bawaan ke Firestore dalam satu batch.
- **Mode Demo** — tanpa kunci Firebase, semua data (akun, katalog, rakitan) disimpan di `localStorage` dengan akun siap pakai:

  | Peran | Email | Kata sandi |
  | --- | --- | --- |
  | Admin | `admin@rakit.core` | `admin12345` |
  | Pengguna | `user@rakit.core` | `user12345` |

## Menjalankan lokal

Prasyarat: Node.js 20+ dan npm.

```bash
npm install
cp .env.example .env.local   # opsional — isi bila memakai Firebase
npm run dev                  # http://localhost:5173
npm run build                # build produksi ke dist/
npm run preview              # menyajikan dist/ di http://localhost:4173
```

- Tanpa isi `.env.local`, aplikasi berjalan di **Mode Demo**. Di PowerShell, salin templat dengan `Copy-Item .env.example .env.local`.
- Hasil build mandiri: font WOFF2, Tailwind yang sudah dikompilasi, Three.js, dan Firebase SDK dibundel di `dist/` (tanpa CDN). Chunk Firebase hanya dimuat saat kunci Firebase terdeteksi.

## Konfigurasi Firebase (gratis — paket Spark)

1. Buat proyek di [console.firebase.google.com](https://console.firebase.google.com) (paket **Spark/Spark gratis**, tanpa kartu kredit).
2. **Add project → Web app** (`</>`), lalu salin nilai konfigurasi ke `.env.local` (lihat `.env.example`):
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
   Empat nilai wajib: `API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `APP_ID`.
3. **Authentication → Sign-in method → Email/Password → Enable**. (Email link / popup tidak diperlukan.)
4. **Firestore Database → Create database** (mode produksi, region mis. `asia-southeast2` Jakarta). Lalu terbitkan aturan dari repo ini:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
   atau tempel isi `firestore.rules` di tab **Rules** lalu **Publish**.
5. **Jadikan akun admin (bootstrap)**: daftar akun lewat `/masuk?mode=daftar` terlebih dahulu, lalu di Firestore Console buka dokumen `users/{uid}` (uid sama dengan Authentication → Users) dan ubah field `role` bertipe string menjadi `admin`. Pengguna baru otomatis dibuatkan dokumen `users/{uid}` dengan `role: "user"` dan tidak bisa menaikkan perannya sendiri dari klien; penulisan rules juga tidak mengizinkan admin mengubah `role` lewat aplikasi, jadi penetapan admin memang hanya lewat Console. Muat ulang halaman — menu **Admin** muncul.
   - Bila dokumen `users/{uid}` belum ada (mis. pendaftaran lama), login berikutnya akan membuat ulang profil `role: "user"` secara otomatis; ubah lagi `role` menjadi `admin` di Console bila perlu.
6. **Isi katalog**: masuk sebagai admin → `/admin` → **Muat katalog bawaan**. Selama koleksi `products` masih kosong, aplikasi memakai katalog bawaan sebagai cadangan dan formulir edit dinonaktifkan; setelah seeding, seluruh CRUD dan stok tersimpan di Firestore. `importProducts` menulis per batch maksimal 450 operasi agar aman di bawah batas 500 operasi/batch Firestore, dan hanya menulis stempel `updatedAt` ISO-8601.
7. **Reset kata sandi**: halaman `/masuk` → tautan **Lupa kata sandi** (`?mode=lupa`) memanggil `sendPasswordResetEmail` Firebase Auth. Pesan selalu generik agar tidak membocorkan apakah sebuah email terdaftar. Di Mode Demo fitur ini hanya disimulasikan (tanpa email sungguhan). Email pengaturan ulang memakai template bawaan Firebase Authentication.
8. Kembali ke `.env.local` → jalankan ulang `npm run dev`. Untuk build/deploy, variabel yang sama harus tersedia saat `npm run build`.

> **Penting untuk Vercel:** variabel `VITE_*` disisipkan saat build. Tambahkan **semua** `VITE_FIREBASE_*` (serta `VITE_FIREBASE_USE_EMULATOR=false`) di **Project Settings → Environment Variables** untuk Production/Preview, lalu deploy ulang. Tanpa itu build Vercel akan berjalan di Mode Demo.

### Model data Firestore

| Koleksi | ID dokumen | Field |
| --- | --- | --- |
| `products/{productId}` | `productId` = `sku` (1–60 karakter `A-Z a-z 0-9 . _ -`) | Wajib: `sku`, `name`, `brand`, `category` (`cpu`, `motherboard`, `ram`, `gpu`, `storage`, `psu`, `cooling`, `case`), `model` (`cpu`, `mobo`, `ram`, `gpu`, `ssd`, `psu`, `aio`, `air`, `case`), `price` (integer 0–1.000.000.000), `stock` (integer 0–99.999), `tdp` (0–2000), `brief`, `desc`, `specs`, `updatedAt` (string ISO-8601 `YYYY-MM-DDTHH:mm:ss.sssZ`), ditambah field teknis spesifik kategori (mis. CPU: `socket`, `cores`, `threads`, `clock`, `igpu`, skor; cooling: `coolerType` + `radiatorMm`/`heightMm` bersyarat, `socketSupport`; case: `formFactors`). Tidak ada field `id` di dalam dokumen — ID dokumen dipakai sebagai `id`. |
| `users/{uid}` | UID Firebase Auth | `displayName` (1–80), `email` (valid), `role` (`"user"` saat dibuat klien; `"admin"` hanya diubah lewat Console), `createdAt`, `updatedAt` (ISO-8601). `role`, `email`, `createdAt` tidak dapat diubah dari klien. |
| `builds/{buildId}` | ID otomatis Firestore | `uid` (harus sama dengan pemilik & `request.auth.uid`), `name` (2–80), `items` (map 1–8 kategori berisi ID produk, mis. `{ "cpu": "AMD-R5-7600X" }`), `totalPrice` (integer 0–10.000.000.000), `createdAt`, `updatedAt`, opsional `orderedAt` (semua string ISO-8601). `createdAt` terkunci saat update; `orderedAt` lama dipertahankan bila update tidak mengirimnya. |

Catatan format: Firestore tidak mendukung array bersarang, sehingga `specs` (di view berupa tuple `[label, value]`) disimpan sebagai **list of map** `{ label, value }`; `store-firebase.js` mengonversi bolak-balik sehingga view tetap menerima format tuple. Validasi klien bersama untuk Mode Demo & Firebase ada di `src/lib/store-validation.js` (field wajib, rentang angka, panjang teks, key per kategori, ukuran dokumen).

### Keamanan Firestore (`firestore.rules`)

| Koleksi | Baca | Tulis |
| --- | --- | --- |
| `products/{id}` | Publik (tanpa login) | Hanya admin (`users/{uid}.role == "admin"`). Wajib semua field umum + field kategori tepat sesuai kategorinya (`keys().hasAll` + `keys().hasOnly` + `keys().size()`), tipe & rentang angka, panjang teks, format ISO-8601, `sku == productId`, `updatedAt` tidak boleh mundur, `specs` 1–30 baris map `{label,value}` (baris pertama divalidasi rules, seluruh baris divalidasi store). |
| `users/{uid}` | Pemilik (`get`) & admin; daftar (`list`) hanya admin | Pembuatan mandiri oleh pemilik dengan `role == "user"` dan field persis `displayName`, `email`, `role`, `createdAt`, `updatedAt`; update hanya `displayName` + `updatedAt` (tidak mundur); hapus hanya admin. Pengguna tidak bisa membuat dokumen untuk uid lain atau menaikkan role/email. |
| `builds/{id}` | Hanya pemilik (`uid == request.auth.uid`); query list wajib memfilter `uid` milik sendiri | Hanya pemilik; `uid` & `createdAt` terkunci, `name`/`items`/`totalPrice`/`orderedAt` tervalidasi, `updatedAt` tidak mundur, `createdAt == updatedAt` saat create. Admin pun tidak bisa membaca/menghapus build pengguna lain. |
| Lainnya | Ditolak | Ditolak (termasuk subkoleksi tak dikenal lewat wildcard `/{document=**}`). |

Tidak ada Cloud Functions, Storage, atau layanan berbayar lain yang dipakai. Efisiensi kuota Spark: draft Builder hanya di `localStorage` (tanpa tulis Firestore per ketikan), `listProducts` dipanggil sekali saat boot, profil `users/{uid}` dibaca sekali per sesi lalu di-cache/di-dedupe, `saveBuild` update memakai `updateDoc` (tanpa menimpa `createdAt`/`orderedAt`), dan `importProducts` dibatch.

### Uji backend dengan Firebase Emulator Suite

Prasyarat: Java 21+ (mis. Temurin 21) dan `firebase-tools`. Catatan: `firebase-tools` 16+ menuntut Java 25; bila JDK Anda 21, pakai `npx firebase-tools@14.26.0` seperti contoh di bawah. Emulator memakai proyek demo `demo-rakit-core` sehingga tidak menyentuh proyek asli dan tidak perlu login.

```powershell
# PowerShell (set JAVA_HOME bila Java belum di PATH)
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"

# Uji Mode Demo (unit test store, tanpa emulator)
node --test tests/store-demo.test.mjs

# Uji firestore.rules + store-firebase.js terhadap Auth & Firestore emulator
# (--test-concurrency=1: dua berkas berbagi emulator; --test-force-exit: SDK membuka koneksi gRPC)
npx --yes firebase-tools@14.26.0 emulators:exec --only auth,firestore --project demo-rakit-core "node --test --test-force-exit --test-concurrency=1 tests/rules-emulator.test.mjs tests/store-firebase.emulator.test.mjs"
```

- `tests/rules-emulator.test.mjs` — menguji aturan lewat REST emulator dengan ID token asli: 52 katalog bawaan diterima, validasi field/tipe/rentang/kategori, semua skenario eskalasi (non-admin tulis produk, naikkan role, buat profil uid lain, baca/hapus build orang lain, query tanpa filter), serta jalur tak dikenal ditolak.
- `tests/store-firebase.emulator.test.mjs` — menguji `signUp` + `updateProfile` + `ensureUserDoc` (role selalu `"user"`), pemulihan profil `users/{uid}` yang hilang, CRUD produk admin + `importProducts` batch >450, `saveBuild` (`createdAt`/`updatedAt`/`orderedAt` konsisten), isolasi build antar pengguna, reset password, dan penolakan offline.
- Untuk mencoba aplikasi (Vite) terhadap emulator: jalankan `npx --yes firebase-tools@14.26.0 emulators:start --only auth,firestore --project demo-rakit-core`, lalu di `.env.local` isi `VITE_FIREBASE_USE_EMULATOR=true` dan `VITE_FIREBASE_PROJECT_ID=demo-rakit-core` (nilai `VITE_FIREBASE_*` lain boleh dummy). Port mengikuti `firebase.json`: Auth `9099`, Firestore `8080`.
- Bila emulator mengunduh JAR pertama kali, butuh koneksi internet; cache ada di `~/.cache/firebase/emulators`.

### Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| Aplikasi jalan di Mode Demo padahal env sudah diisi | Empat variabel wajib (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`) belum lengkap, atau env ditambahkan setelah build di Vercel → **Redeploy**. Pastikan tidak ada spasi/kutip di nilai env. |
| `auth/unauthorized-domain` saat login di Vercel/Hosting | Tambahkan domain situs (`<project>.vercel.app` / domain kustom, dan `localhost`) di Firebase Console → **Authentication → Settings → Authorized domains**. |
| `permission-denied` saat menyimpan produk | Akun belum `role: "admin"` di `users/{uid}`, atau `firestore.rules` belum dideploy ulang. Cek di Firestore Console lalu `firebase deploy --only firestore:rules`. |
| Menu Admin tidak muncul / kembali jadi pengguna biasa | Dokumen `users/{uid}` belum ada atau `role` bukan `admin`; login ulang setelah mengubah role. Muat ulang halaman agar sesi dibaca ulang. |
| Login gagal `auth/operation-not-allowed` | Metode **Email/Password** belum diaktifkan di Firebase Console → Authentication → Sign-in method. |
| `auth/too-many-requests` | Firebase membatasi percobaan beruntun; tunggu beberapa menit. Pesan ini sudah dipetakan ramah di halaman masuk. |
| Katalog kosong / “gagal memuat” | Koleksi `products` kosong dan Firestore belum di-seed: login admin → `/admin` → **Muat katalog bawaan**. Atau koneksi/domain belum diizinkan CSP. |
| Reset password tidak mengirim email | Periksa template email di Firebase Console → Authentication → Templates, kuota email harian paket Spark, dan folder spam. Aplikasi sengaja menampilkan pesan generik demi keamanan. |
| Build dengan env Firebase sukses tapi Firebase tidak aktif di hasil build | Vite hanya membaca `VITE_*` saat `npm run build`; build ulang setelah mengisi env (lokal maupun Vercel). |
| Emulator gagal start (`Java version before 25`) | Pakai `firebase-tools` 14.x (`npx --yes firebase-tools@14.26.0 …`) atau pasang JDK 25. |

### Verifikasi produksi (checklist rilis)

Setelah `firebase deploy --only hosting,firestore:rules,firestore:indexes` (atau deploy Vercel dengan env lengkap), uji di proyek asli:

1. Buka `/masuk?mode=daftar`, daftar akun baru → cek Authentication → Users dan dokumen `users/{uid}` dengan `role: "user"` (cek juga field `createdAt`/`updatedAt` ISO-8601).
2. Login akun tersebut → `/rakit` → pilih komponen → **Simpan rakitan**, ubah, muat, lalu hapus → cek dokumen `builds/{id}` dan pastikan pengguna lain tidak bisa membaca/menghapusnya (rules menolak).
3. Ubah `users/{uid}.role = "admin"` lewat Console → muat ulang → menu Admin muncul → `/admin` → **Muat katalog bawaan** (52 produk) → tambah/sunting produk & stok → hapus produk uji.
4. Login akun non-admin → `/admin` harus menampilkan "Akses terbatas"; mencoba menulis `products`/mengubah `role` lewat klien harus ditolak (`permission-denied`).
5. Uji **Lupa kata sandi** dengan email terdaftar & tidak terdaftar → pesan tetap generik; email reset tiba untuk yang terdaftar.
6. Cek halaman `/masuk`, `/rakit`, `/admin` bisa di-refresh langsung (rewrite SPA Hosting/Vercel) dan tidak ada error CSP di konsol.

## Deploy

### Firebase Hosting (disarankan bila memakai Firebase)

`firebase.json` menyajikan folder `dist/`, menulis ulang semua rute SPA ke `/index.html` (sehingga `/rakit`, `/masuk`, `/admin` bisa dibuka/di-refresh langsung), memberi cache `immutable` pada `/assets/**`, serta header keamanan (CSP yang mengizinkan domain Firebase Auth/Firestore, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).

```bash
npm install -g firebase-tools     # sekali saja
firebase login
firebase use --add                # pilih proyek Firebase Anda
npm run build
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

Situs tersedia di `https://<project-id>.web.app` (gratis, termasuk SSL dan domain kustom opsional). Tidak ada langkah `predeploy`, jadi jalankan `npm run build` sebelum deploy.

### Vercel (Hobby / gratis)

`vercel.json` sudah memuat build Vite, rewrite SPA untuk `/masuk`, `/rakit`, dan `/admin`, cache aset, serta CSP yang sama-sama mengizinkan domain Firebase. Untuk memakai Firebase di Vercel, tambahkan variabel `VITE_FIREBASE_*` di **Project Settings → Environment Variables** lalu deploy ulang. Tanpa variabel tersebut, situs Vercel berjalan di Mode Demo.

```bash
npx vercel@latest login
npx vercel@latest link --yes --project rakit-core
npx vercel@latest deploy --prod
```

Folder `.vercel/` dan `.env*` (kecuali `.env.example`) sudah diabaikan oleh git.

#### Auto-deploy saat push ke `main`

Setiap push ke branch `main` otomatis men-deploy ulang produksi lewat GitHub Actions [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml); bisa juga dijalankan manual dari tab **Actions → Deploy production to Vercel → Run workflow**. Alur ini tidak menyimpan token Vercel sebagai rahasia: job menukar token OIDC GitHub menjadi token Vercel berumur pendek (`vercel/authenticate-cli-action`) berdasarkan kebijakan OIDC **`github-actions-deploy-main`** di tim Vercel (repo `Karasubi/E-Commerce-Rakit-PC`, branch `refs/heads/main`, perintah `deploy`, proyek `rakit-core`), lalu menjalankan `vercel deploy --prod`. Variabel repositori yang dipakai: `VERCEL_ORG_ID` dan `VERCEL_PROJECT_ID` (Settings → Secrets and variables → Actions → Variables). Bila kebijakan OIDC dihapus, buat ulang dengan `npx vercel@latest oidc-policies create` dan perbarui ID kebijakan di file workflow.

## Pintasan papan ketik & aksesibilitas

| Aksi | Tetikus / sentuh | Papan ketik |
| --- | --- | --- |
| Putar model 3D | Tarik di kanvas | Fokus kanvas lalu `←` `→` `↑` `↓` |
| Zoom (builder & inspeksi) | Gulir / cubit | `+` / `-` |
| Atur ulang kamera | Tombol "Atur ulang" | `R` |
| Pindah kategori Builder | Klik tab / komponen terpasang | `Tab` lalu `←` `→` `↑` `↓` |
| Tutup dialog | Klik latar atau tombol tutup | `Esc` |

- Modal dan drawer menjebak fokus, mengembalikan fokus ke pemicu, menonaktifkan `#app` dengan `inert`, dan mengunci gulir latar.
- Status penting diumumkan lewat `aria-live`; kanvas 3D memiliki `role="img"` dan label yang menyebut komponen terpasang serta cara mengoperasikannya.
- `prefers-reduced-motion` mematikan putaran otomatis, transisi, dan animasi.
- Navigasi bawah khusus layar ≤ 860 px; tabel admin berubah menjadi kartu berlabel pada layar sempit.

## Aset & lisensi

- **Font** dibundel dari `@fontsource-variable/*`: Bricolage Grotesque Variable (display), Figtree Variable (UI), Geist Mono Variable (teknis/angka).
- **Tailwind CSS v4** dikompilasi saat build lewat `@tailwindcss/vite`; desain memakai token di `src/style.css` dan `src/app.css`.
- **Three.js** 0.188 (MIT). **Firebase Web SDK** v13 (Apache-2.0).
- `src/lib/explode.js` diadaptasi dari skill open-source `exploded-view` (MIT) untuk mode bongkar/X-Ray pada inspeksi landing.
- Semua model 3D dibuat **prosedural secara ilustratif** di `src/lib/models/` — bukan CAD resmi pabrikan. Estimasi FPS, suhu, daya, skor, dan kompatibilitas bersifat ilustratif, bukan hasil benchmark resmi.

## Struktur proyek

```
index.html                    kerangka shell SPA (header, #view, bilah seluler, modal, toast)
package.json                  dependensi & skrip (dev, build, preview)
vite.config.js                build Vite statis (base './', target es2022)
firebase.json                 Firebase Hosting (rewrite SPA, header, Firestore rules/indexes)
firestore.rules               aturan keamanan Firestore (products, users, builds)
firestore.indexes.json        indeks Firestore (kosong — query tidak butuh indeks komposit)
vercel.json                   konfigurasi Vercel (rewrite SPA, CSP dengan domain Firebase)
.env.example                  templat variabel VITE_FIREBASE_* (+ VITE_FIREBASE_USE_EMULATOR)
tests/                        uji otomatis: Mode Demo, firestore.rules & store Firebase (emulator)
README.md                     panduan aplikasi (fitur, setup, deploy)
PEMBAGIAN-TUGAS.md            pembagian tugas tim, sprint, requirement gratis, tutorial Git push/pull
.github/workflows/build.yml   CI: npm ci + npm run build di setiap push/PR ke main
.github/workflows/deploy.yml  CD: auto-deploy produksi ke Vercel via GitHub OIDC di setiap push ke main
.github/pull_request_template.md  templat deskripsi & checklist Pull Request
docs/PRODUCT.md               ringkasan produk, pengguna, batasan
docs/DESIGN.md                token desain (warna, tipografi) & prinsip visual
docs/design/                  hasil desain Friska + template handoff ke Dirgie
docs/features/                spesifikasi fitur & backlog dari Steve
docs/screenshots/             screenshot dokumentasi
task/                         lembar tugas pribadi tiap anggota (tasktheo, tasksteve, tasksyafa, taskdirgie, taskfriska)
.agent/.changes/              catatan perubahan tim (wajib diisi siapa pun yang mengerjakan; contoh: theo.md)
src/main.js                   entry: pilih store, tunggu sesi, router 4 rute, guard, toast
src/router.js                 History API mini-router + safeNext + intersepsi tautan
src/data/products.js          katalog 52 komponen, kategori, konstanta kompatibilitas, format Rp
src/views/landing.js          beranda: hero 3D, koleksi, inspeksi 3D, keranjang, handoff ke Builder
src/views/auth.js             halaman masuk/daftar/lupa kata sandi + pesan error + panel akun demo
src/views/builder.js          Builder: viewer 3D rakitan, pemilih, dashboard, rakitan tersimpan
src/views/admin.js            Admin: statistik, filter, tabel, stepper stok, modal CRUD komponen
src/ui/chrome.js              header, bilah bawah seluler, ikon SVG
src/ui/modal.js               modal generik (fokus terkurung, Esc) + confirmDialog
src/ui/charts.js              cincin skor, meter, grafik FPS, bar suhu, bar kebisingan
src/lib/store.js              createStore(): memilih store Firebase atau Demo
src/lib/store-firebase.js     Auth email/password + operasi Firestore
src/lib/store-demo.js         store localStorage (akun demo, produk, rakitan)
src/lib/store-validation.js   validasi bersama Mode Demo & Firebase (produk, rakitan, auth)
src/lib/firebase-config.js    pembacaan import.meta.env VITE_FIREBASE_*
src/lib/analyze.js            mesin analisis: kompatibilitas, skor, FPS, daya, termal, biaya
src/lib/build-viewer.js       BuildViewer Three.js: menyusun komponen ke dalam casing + sorotan
src/lib/viewer.js             Viewer3D landing (rakit/bongkar/X-Ray) + thumbnail + platform
src/lib/models/               model prosedural: cpu, mobo, ram, gpu, ssd, psu, aio, air, case
src/lib/explode.js            Exploder, Labels, Xray, Picker untuk inspeksi landing
src/lib/fallback-svg.js       ilustrasi SVG cadangan bila WebGL tidak tersedia
src/lib/power.js              rumus TDP & rekomendasi PSU
src/lib/html.js               esc, clamp, formatDateTime, initials
src/style.css                 token desain + gaya dasar/landing
src/app.css                   gaya shell aplikasi (auth, builder, admin, modal, grafik, responsif)
```
