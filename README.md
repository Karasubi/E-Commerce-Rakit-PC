# rakit.core

Prototype Storefront komponen PC bergaya obsidian dark-luxury dengan **bay inspeksi 3D** bergaya menu modifikasi mesin: setiap komponen dapat diputar, dibongkar menjadi lapisan berlabel, dan dilihat tembus pandang (X-Ray) langsung di peramban.

**Live demo:** https://rakit-core.vercel.app

Sembilan komponen, delapan kategori, pencarian, filter, urutan, keranjang rakitan, estimasi TDP, rekomendasi PSU, dan checkout simulasi — semuanya berjalan di sisi peramban tanpa CDN dan tanpa backend.

## Tampilan

![Hero rakit.core: Monolith R24 Studio di atas turntable bay 3D](docs/screenshots/hero-desktop.png)

| Mode Bongkar di inspeksi 3D | Hero di seluler |
| --- | --- |
| ![Modal inspeksi 3D dengan label bagian saat dibongkar](docs/screenshots/inspector-exploded.png) | ![Tampilan seluler hero rakit.core](docs/screenshots/hero-mobile.png) |

## Menjalankan proyek

Prasyarat: Node.js 20+ dan npm.

```bash
npm install        # pasang dependensi (sekali saja)
npm run dev        # server pengembangan di http://localhost:5173
npm run build      # build produksi ke folder dist/
npm run preview    # menyajikan hasil build di http://localhost:4173
```

Hasil `npm run build` bersifat mandiri: HTML, CSS Tailwind yang sudah dikompilasi, JavaScript (Three.js ikut dibundel), font WOFF2, dan favicon berada di `dist/`. Folder itu bisa dibuka lewat server statis apa pun tanpa koneksi internet.

## Deploy ke Vercel

Proyek sudah terpasang di Vercel (paket **Hobby / gratis**) dan dapat diakses di **https://rakit-core.vercel.app**.

Konfigurasi ada di `vercel.json`: Vercel mendeteksi preset **Vite**, menjalankan `npm run build`, menyajikan `dist/`, memberi cache `immutable` selama 1 tahun untuk berkas ber-hash di `/assets/`, serta header keamanan: **Content-Security-Policy** ketat (skrip, gaya, font, dan gambar hanya dari origin sendiri; `data:`/`blob:` diizinkan untuk thumbnail 3D), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, dan `Permissions-Policy` yang mematikan kamera, mikrofon, lokasi, pembayaran, serta USB. HSTS aktif otomatis dari Vercel. Tidak ada environment variable, database, atau fungsi server yang dibutuhkan, dan berkas di luar `dist/` (kode sumber, konfigurasi, `.env`) tidak pernah disajikan ke publik.

Cara men-deploy ulang atau membuat proyek sendiri:

1. **Lewat dasbor Vercel** — impor repositori `Karasubi/E-Commerce-Rakit-PC` di [vercel.com/new](https://vercel.com/new); pengaturan build terdeteksi otomatis dari `vercel.json`. Setiap push ke `main` akan otomatis ter-deploy setelah akun GitHub terhubung ke Vercel.
2. **Lewat Vercel CLI** — dari folder proyek:

   ```bash
   npx vercel@latest login
   npx vercel@latest link --yes --project rakit-core
   npx vercel@latest deploy --prod
   ```

   Folder `.vercel/` dan `.env.local` yang dibuat CLI sudah masuk `.gitignore`.

## Fitur

- **Hero 3D flagship** — Monolith R24 Studio berputar di atas turntable dengan mode **Rakit / Bongkar / X-Ray**, drag untuk memutar (roda halaman tetap bisa digulir di ponsel), dan tombol putar otomatis.
- **Koleksi** — 9 komponen asli dari draf pengguna, pencarian dua lokasi (header + toolbar, tersinkron), filter kategori, urutan kurasi/harga/TDP, dan keadaan kosong dengan tombol atur ulang.
- **Kartu produk bertumbnail 3D** — satu renderer WebGL offscreen merender sembilan still studio saat halaman senggang, lalu konteksnya dibuang. Bila WebGL tidak tersedia, kartu memakai ilustrasi SVG.
- **Inspeksi 3D** — modal berisi bay besar (drag, zoom, tombol panah, `+`/`-`, `R` untuk mengatur ulang), tombol Rakit/Bongkar/X-Ray, slider tingkat bongkar 0–100%, tombol putar otomatis, atur ulang tampilan, label bagian dengan garis penunjuk, keterangan bagian saat hover, daftar spesifikasi, stepper jumlah, dan tambah ke rakitan.
- **Keranjang rakitan** — drawer dengan stepper jumlah (1–9), hapus, subtotal IDR, **estimasi TDP**, **rekomendasi PSU minimum** (`ceil(TDP × 1,25 / 50) × 50` W), kapasitas PSU di rakitan, persentase ruang cadangan, meter daya, dan status Aman/Kurang. Keranjang disimpan di `localStorage` (`rakit.core.cart.v1`).
- **Checkout simulasi** — menampilkan ringkasan pesanan dan status daya; tidak ada pembayaran atau data yang dikirim ke mana pun.

## Kontrol 3D & aksesibilitas

| Aksi | Tetikus / sentuh | Papan ketik |
| --- | --- | --- |
| Putar model | Tarik di kanvas | Fokus kanvas lalu `←` `→` `↑` `↓` |
| Zoom (hanya di inspeksi) | Gulir / cubit | `+` / `-` |
| Atur ulang kamera | Tombol "Atur ulang tampilan" | `R` |
| Mode inspeksi | Tombol Rakit / Bongkar / X-Ray | `Tab` ke grup tombol lalu `Enter`/`Spasi` |
| Tutup dialog | Klik latar atau tombol tutup | `Esc` |

- Fokus terkurung di dalam modal inspeksi dan drawer rakitan; fokus dikembalikan ke pemicu saat ditutup.
- Kanvas 3D memiliki `role="img"` dan label teks yang menyebut mode aktif serta cara mengoperasikannya.
- Semua tombol ikon memiliki nama aksesibel; teks status penting diumumkan lewat `aria-live`.
- `prefers-reduced-motion` mematikan putaran otomatis, membuat transisi bongkar instan, dan menonaktifkan tombol putar otomatis.
- Di layar sempit (< 640 px) label kolom disembunyikan agar tidak menutupi model; keterangan bagian tetap muncul saat hover/sentuh.
- Dua konteks WebGL persisten paling banyak (hero + inspeksi); renderer thumbnail bersifat sementara, dibuat sekali saat halaman senggang lalu langsung dibuang. Hero dijeda saat di luar layar, saat modal/drawer terbuka, atau saat tab tidak terlihat.

## Aset offline & lisensi

- **Font** dibundel dari paket npm `@fontsource-variable/*` (latin + subset lain ikut terdaftar): Bricolage Grotesque Variable (200–800), Figtree Variable (300–900), Geist Mono Variable (100–900). Tidak ada permintaan ke Google Fonts.
- **Tailwind CSS v4** dikompilasi saat build lewat `@tailwindcss/vite` — tidak ada skrip CDN.
- **Three.js** 0.188 (MIT) dibundel oleh Vite.
- **`src/lib/explode.js`** diadaptasi dari skill open-source `exploded-view` ([Moh4696/open-3d-skills](https://github.com/Moh4696/open-3d-skills), MIT): kelas `Exploder`, `Labels`, `Xray`, dan `Picker`, dengan penyesuaian untuk mengganti model di bay yang sama dan membersihkan label.

## Model 3D ilustratif

Kesembilan model dibuat secara **prosedural** dengan geometri Three.js (balok membulat, sirip, pipa, kipas, decal kanvas) di `src/lib/models/`. Model ini **bukan CAD resmi pabrikan**; proporsi, tata letak internal, dan label sengaja disederhanakan untuk menjelaskan konstruksi tiap komponen. Keterangan ini juga tampil di bawah bay hero dan di dalam modal inspeksi.

## Struktur proyek

```
index.html                  kerangka halaman (header, hero, koleksi, modal, drawer, toast)
public/favicon.svg          ikon situs
src/main.js                 status aplikasi, render katalog, modal, keranjang, fokus, event
src/style.css               token desain + komponen (Tailwind v4 dikompilasi di sini)
src/data/products.js        sembilan produk asli, kategori, formatRupiah
src/lib/explode.js          Exploder, Labels, Xray, Picker (adaptasi skill exploded-view)
src/lib/models/helpers.js   material, geometri, kipas, decal, heatspreader
src/lib/models/<jenis>.js   cpu, gpu, mobo, ram, ssd, psu, aio, air, case
src/lib/models/index.js     buildModel(type) + disposeObject
src/lib/viewer.js           Viewer3D (bay interaktif) + renderThumbnails
src/lib/fallback-svg.js     ilustrasi vektor cadangan
src/lib/power.js            estimasi TDP + rekomendasi/keamanan PSU
```

## Catatan data

Nama produk, SKU, harga, TDP, deskripsi, dan spesifikasi dipertahankan dari draf HTML yang diberikan. Simulasi checkout tidak memproses pembayaran; jam konsultasi studio dan ketentuan garansi mengikuti teks draf.

Lihat [DESIGN.md](DESIGN.md) untuk sistem visual dan token yang dipakai, dan [PRODUCT.md](PRODUCT.md) untuk ringkasan produk, pengguna, serta prinsip desainnya.
