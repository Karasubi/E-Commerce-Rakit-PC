# Task — Friska

**Peran:** UI/UX Designer — Canva (±20% porsi)
**Fokus:** riset visual, palet warna + kontras, tipografi, mockup Canva desktop & mobile, catatan handoff untuk Dirgie.
**Folder kerja:** `docs/design/**` saja (mockup, PNG/WebP ringan, tautan Canva, `docs/design/README.md`). **Tidak mengubah kode aplikasi.**

## Baca dulu
1. [`PEMBAGIAN-TUGAS.md`](../PEMBAGIAN-TUGAS.md) — peran, sprint, batasan ringan & gratis.
2. [`docs/DESIGN.md`](../docs/DESIGN.md) — token warna & prinsip visual yang sudah dipakai.
3. [`docs/design/README.md`](../docs/design/README.md) — format handoff yang wajib diisi.
4. [`README.md`](../README.md) — fitur & alur nyata yang harus digambarkan desainnya.
5. [`task/README.md`](README.md).

## Kondisi saat ini
- Palet awal: obsidian `#0b0b0d`, champagne `#cdae86`, mocha, ivory; font Bricolage Grotesque (display), Figtree (UI), Geist Mono (teknis).
- Semua layar sudah berjalan (landing, auth, builder, admin) dengan desain gelap mewah; tugasmu menyegarkan & menyempurnakan visualnya lewat Canva.

## Tugas per sprint

### Sprint 1 — Fondasi visual
- [ ] Kumpulkan moodboard & referensi (3–5 situs hardware/premium dark UI) di Canva.
- [ ] Susun palet warna final di Canva: obsidian, champagne, mocha, ivory + warna status (aman/waspada/bahaya) beserta HEX dan cek kontras (teks normal ≥ 4.5:1).
- [ ] Tetapkan skala tipografi, radius, spacing, gaya bayangan, dan gaya ikon (SVG garis tipis).
- [ ] Buat mockup high-fidelity **Beranda** (hero 3D, koleksi, filter, kartu komponen, modal inspeksi, drawer keranjang) dan **Masuk/Daftar** — masing-masing desktop (1440) & mobile (390).
- [ ] Isi `docs/design/README.md`: tautan Canva view/comment, tabel HEX & kontras, skala tipografi, catatan.

### Sprint 2 — Builder 3D
- [ ] Mockup lengkap **Builder**: viewer 3D rakitan, strip slot kategori, pemilih komponen (kartu + status cocok/perhatian/tidak cocok/stok habis), dashboard grafik (skor, FPS, daya, termal, checklist, biaya), rakitan tersimpan, modal simpan & simulasi pesanan.
- [ ] Versi mobile 390 px: susunan panel, kanvas 3D, bilah bawah, modal.
- [ ] Kumpulkan ke `docs/design/` dan perbarui `docs/design/README.md`; koordinasikan dengan Steve untuk review sebelum diteruskan ke Dirgie.

### Sprint 3 — Admin, Auth & state
- [ ] Mockup **Admin**: statistik, toolbar pencarian/filter, tabel desktop, kartu mobile, modal tambah/sunting, konfirmasi hapus, notice katalog cadangan, kartu akses ditolak.
- [ ] Mockup komponen & state: tombol, input, select, badge stok, toast, empty state, loading/skeleton, pesan error.
- [ ] Audit kontras seluruh mockup final; perbaiki yang di bawah standar.
- [ ] Review hasil implementasi Dirgie (screenshot) untuk konsistensi dengan desain.

### Sprint 4 — Finalisasi & handoff
- [ ] Rapikan file Canva final (penamaan frame, versi), ekspor gambar utama ke `docs/design/` (PNG/WebP, sisi terpanjang ≤ 1600 px).
- [ ] Selesaikan `docs/design/README.md`: perubahan dari desain lama, catatan implementasi, hal yang tidak boleh berubah (fungsi teks wajib/alur).
- [ ] Serahkan komponen/screen backlog berikutnya; perbarui `.agent/.changes/friska.md`.

## Batasan desain (wajib)
- Desain harus bisa dibuat dengan **CSS + SVG inline** (gradient, border, shadow); hindari tekstur/foto berat, video, atau GIF.
- Tanpa library/font tambahan di luar yang sudah dibundel; aset gambar ≤ 300 KB.
- Animasi 150–300 ms, halus, hormati `prefers-reduced-motion`.
- Jangan mengubah alur/fitur yang sudah berfungsi tanpa persetujuan Steve & Theo.

## Wajib sebelum push
- [ ] File desain berada di `docs/design/` dan `docs/design/README.md` diperbarui.
- [ ] `.agent/.changes/friska.md` diperbarui (buat file bila belum ada).
- [ ] Tidak ada file mentah Canva berukuran besar; cukup tautan + ekspor ringan.

## Definisi selesai
Semua layar utama punya mockup desktop + mobile, palet & kontras terdokumentasi, dan Dirgie menyatakan handoff cukup untuk mulai implementasi.
