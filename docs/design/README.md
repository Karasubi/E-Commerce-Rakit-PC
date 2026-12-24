# Handoff Desain — Friska → Dirgie

Folder ini adalah tempat **Friska** menyimpan hasil desain dan catatan handoff untuk **Dirgie**. Dirgie membaca file ini sebelum mengubah `src/style.css`, `src/app.css`, dan markup `src/views/*`.

## File yang diletakkan di folder ini

| File | Keterangan |
| --- | --- |
| `README.md` | Catatan handoff (isi di bawah) |
| `beranda-desktop.png`, `beranda-mobile.png` | Mockup beranda |
| `masuk-desktop.png`, `masuk-mobile.png` | Mockup halaman masuk/daftar |
| `builder-desktop.png`, `builder-mobile.png` | Mockup Builder (viewer, picker, dashboard, modal) |
| `admin-desktop.png`, `admin-mobile.png` | Mockup Admin (tabel desktop, kartu mobile, modal) |
| `komponen.png` | Tombol, input, select, badge, toast, empty state, loading |

> Simpan gambar PNG/WebP **ringan** (sisi terpanjang ≤ 1600 px). Utamakan tautan Canva untuk detail; gambar hanya untuk arsip & perbandingan.

## Isi handoff (wajib diisi tiap sprint)

### 1. Tautan Canva
- Link view-only / comment (jangan link yang butuh login pemilik):
  `https://www.canva.com/design/...`
- Tanggal versi: `YYYY-MM-DD`

### 2. Palet warna & kontras
| Token | HEX | Pemakaian | Kontras terhadap latar |
| --- | --- | --- | --- |
| obsidian | `#0b0b0d` | latar utama | — |
| champagne | `#cdae86` | aksen utama, tombol primer | … |
| contoh lain… | | | |

### 3. Tipografi & skala
- Display: Bricolage Grotesque ExtraBold — dipakai untuk…
- UI: Figtree — dipakai untuk…
- Mono: Geist Mono — dipakai untuk label teknis/angka…
- Skala ukuran & ketebalan penting.

### 4. Perubahan dari desain sebelumnya
- Apa yang berubah, halaman mana, alasan singkat.

### 5. Catatan implementasi untuk Dirgie
- Komponen/state baru, aturan spacing/radius/bayangan, perilaku animasi (150–300 ms), aturan di layar 390 px.
- Hal yang **tidak boleh** berubah (fungsi, alur, teks wajib).
- Daftar hal yang sengaja di luar lingkup sprint ini.

### 6. Status review Steve
- [ ] Direview Steve — tanggal:
- Catatan revisi:
