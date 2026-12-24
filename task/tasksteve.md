# Task — Steve (Karasu)

**Peran:** Product Analyst & Design Reviewer (±20% porsi)
**Fokus:** riset fitur & pengguna, backlog berprioritas, acceptance criteria, review desain Friska, review implementasi Dirgie, uji eksploratif, UAT.
**File utama yang dimiliki:** `docs/features/**`, `docs/PRODUCT.md`, issue & komentar review PR. **Tidak mengubah kode aplikasi** — semua masukan lewat issue/PR review.

## Baca dulu
1. [`PEMBAGIAN-TUGAS.md`](../PEMBAGIAN-TUGAS.md) — peran, sprint, batasan gratis Firebase + Vercel, tutorial Git.
2. [`README.md`](../README.md) — fitur yang sudah ada & cara menjalankan.
3. [`docs/PRODUCT.md`](../docs/PRODUCT.md), [`docs/DESIGN.md`](../docs/DESIGN.md), [`docs/features/README.md`](../docs/features/README.md).
4. [`task/README.md`](README.md).

## Tugas per sprint

### Sprint 1 — Riset & fondasi
- [ ] Riset pembanding configurator PC (3–5 situs): apa yang wajib ada, pembeda rakit.core, hal yang membuat berat.
- [ ] Susun backlog berprioritas di `docs/features/` (pakai template di `docs/features/README.md`): minimal 5 fitur kandidat + alasan, estimasi ringan, dan **acceptance criteria** yang bisa diuji.
- [ ] Tulis brief desain untuk Friska: tujuan tiap layar, pengguna, nada copy Bahasa Indonesia, hal yang tidak boleh diubah.
- [ ] Tetapkan daftar periksa review desain (hierarki, kontras, konsistensi, edge cases: stok habis, error, kosong, loading).

### Sprint 2 — Builder 3D
- [ ] Review UX/visual Builder bersama Friska: evaluasi mockup sebelum Dirgie implementasi.
- [ ] Uji alur pengguna: daftar → login → pilih komponen → grafik berubah → simpan → muat → simulasi pesanan; catat friksi.
- [ ] Review PR Dirgie di browser (desktop & 390 px), bandingkan dengan mockup; tulis daftar revisi konkret di PR.
- [ ] Catat bug/temuan sebagai issue berlabel (`bug`, `ux`, `design-review`, `prioritas`) ke pemilik terkait.

### Sprint 3 — Admin, Auth & polish
- [ ] Uji eksploratif lintas perangkat/ukuran layar: 390, 768, 1024, 1440 px; keyboard-only; reduced motion.
- [ ] Review akhir implementasi Dirgie untuk Admin & Auth terhadap mockup Friska.
- [ ] Cek konsistensi copy Bahasa Indonesia di semua layar (pesan error, empty state, toast, tombol, label).
- [ ] Verifikasi fitur baru yang diusulkan memenuhi batasan gratis & ringan (tanpa server/berbayar).

### Sprint 4 — Rilis
- [ ] UAT akhir terhadap acceptance criteria tiap fitur; beri status lulus/tidak + catatan.
- [ ] Smoke test situs produksi (Firebase Hosting & Vercel) dari sisi pengguna.
- [ ] Susun backlog pasca-rilis (prioritas fitur berikutnya, porsi seimbang untuk 5 orang).

## Rutinitas terus-menerus
- Grooming backlog di awal setiap sprint; jaga prioritas tetap realistis.
- Review desain/UX setiap PR yang menyentuh UI; sla review ≤ 2 hari kerja.
- Perbarui `docs/features/**` dan `.agent/.changes/steve.md` untuk setiap riset/review/uji.

## Wajib sebelum push / memberi review
- [ ] Spesifikasi fitur punya acceptance criteria yang bisa diuji.
- [ ] Review ditulis spesifik per layar/bagian (bukan kesan umum) + langkah reproduksi bila bug.
- [ ] `.agent/.changes/steve.md` diperbarui (buat file bila belum ada) di PR yang sama bila kamu juga mengubah file repo.

## Definisi selesai
Setiap fitur besar punya spesifikasi & acceptance criteria sebelum dikerjakan; review desain terdokumentasi; UAT ditandatangani sebelum rilis.
