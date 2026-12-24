# Task — Dirgie

**Peran:** Frontend Engineer / UI Implementer (±20% porsi)
**Fokus:** menerjemahkan desain Friska ke CSS/markup yang ringan, responsif, aksesibel, dengan micro-interaction halus.
**File utama yang dimiliki:** `src/style.css`, `src/app.css`, `index.html`, `src/ui/chrome.js`, markup & kelas di `src/views/*.js`. Jangan mengubah logika store/validasi tanpa koordinasi Syafa/Theo.

## Baca dulu
1. [`PEMBAGIAN-TUGAS.md`](../PEMBAGIAN-TUGAS.md) — peran, sprint, batasan ringan & gratis, tutorial Git.
2. [`docs/DESIGN.md`](../docs/DESIGN.md) — token warna, tipografi, prinsip visual.
3. [`docs/design/README.md`](../docs/design/README.md) — handoff desain dari Friska (mockup & catatan).
4. [`README.md`](../README.md) — fitur, aksesibilitas, cara build/preview.
5. [`task/README.md`](README.md).

## Kondisi saat ini
- Gaya shell aplikasi seluruh halaman sudah ada di `src/app.css` (~2.470 baris) di atas fondasi `src/style.css`; desain obsidian/champagne, responsif ≤ 860 px, reduced-motion.
- Halaman: landing, auth, builder, admin; modal generik + drawer; grafik di `src/ui/charts.js`.
- Tugasmu: melakukan **redesign bertahap** sesuai mockup Canva Friska tanpa menurunkan performa/aksesibilitas dan tanpa merusak alur.

## Tugas per sprint

### Sprint 1 — Tokenisasi & komponen dasar
- [ ] Petakan token desain Friska ke CSS custom properties di `src/style.css` / `src/app.css` (warna, radius, bayangan, spacing, transisi).
- [ ] Rapikan stylesheet: hapus aturan duplikat/tak terpakai, pastikan penamaan konsisten dengan kelas yang dipakai view.
- [ ] Sempurnakan state komponen dasar: tombol (normal/hover/focus-visible/active/disabled/loading), input, select, textarea, badge, toast, modal, drawer, skeleton/loading, empty state, error.
- [ ] Cek fokus keyboard & kontras teks (≥ 4.5:1) semua state.

### Sprint 2 — Builder 3D
- [ ] Implementasi mockup Builder Friska: hero builder, strip slot kategori, grid komponen terpasang, pemilih komponen (kartu + badge kompatibilitas + pencarian), dashboard grafik (ring skor, bar FPS, meter daya, suhu/kebisingan, checklist, biaya), rakitan tersimpan, modal simpan & simulasi pesanan.
- [ ] Responsif 390–1440 px; pastikan kanvas 3D & panel kontrol nyaman di HP; bilah bawah seluler tidak menutupi CTA.
- [ ] Micro-interaction halus (transisi ring/chip/bar) memakai `transform`/`opacity`; hormati `prefers-reduced-motion`.
- [ ] Review bersama Steve; revisi.

### Sprint 3 — Admin, Auth & polish
- [ ] Implementasi redesign Admin: statistik, toolbar, tabel desktop → kartu berlabel di ≤ 860 px, stepper stok, modal tambah/sunting, konfirmasi hapus, notice katalog cadangan, kartu akses ditolak.
- [ ] Implementasi redesign Auth: tab masuk/daftar, panel demo, error/loading, tata letak mobile.
- [ ] Audit Lighthouse (desktop & mobile) dan perbaiki temuan aksesibilitas/performa.
- [ ] Pastikan modal/drawer: focus trap, Esc, pengembalian fokus, `inert` pada `#app`, kunci gulir.

### Sprint 4 — Performa & final polish
- [ ] Optimasi: cek ukuran bundle, lazy image/thumbnail, tidak ada aset gambar besar, CSS tidak membengkak.
- [ ] Audit aksesibilitas final (keyboard-only, label aria, urutan heading, kontras, reduced-motion).
- [ ] Uji responsif final 390 / 768 / 1024 / 1440 px; tidak ada overflow horizontal.
- [ ] Perbarui screenshot dokumentasi bila tampilan berubah (koordinasi Theo).

## Rutinitas terus-menerus
- Review PR desain/lainnya dari sisi konsistensi visual & kelas CSS.
- Jangan menambah library/framework UI/animasi baru, gambar latar besar, atau video tanpa persetujuan Theo.
- Utamakan CSS (gradient, border, shadow) dan SVG inline; tanpa CDN.
- Perbarui `.agent/.changes/dirgie.md` setiap selesai perubahan.

## Wajib sebelum push
- [ ] `npm run build` sukses; uji Manual/komponen terkait.
- [ ] `.agent/.changes/dirgie.md` diperbarui (buat file bila belum ada).
- [ ] Screenshot sebelum/sesudah dilampirkan di PR.
- [ ] Perubahan logika di `src/views/*.js` direview/dikoordinasikan dengan Syafa/Theo.

## Definisi selesai
Tampilan sesuai mockup Friska (selisih wajar), lulus build, tidak ada regresi fungsi, lolos checklist responsif & aksesibilitas, catatan perubahan terisi.
