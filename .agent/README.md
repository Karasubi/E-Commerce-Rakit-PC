# `.agent` — Catatan Kerja Tim

Folder ini **bukan bagian dari aplikasi** (tidak ikut di-bundle Vite). Isinya catatan kerja tim agar semua perubahan terlacak.

## Isi

| Path | Fungsi |
| --- | --- |
| `.agent/.changes/` | **Wajib.** Catatan perubahan (*changelog*) per anggota tim. Setiap orang punya satu file: `theo.md`, `steve.md`, `syafa.md`, `dirgie.md`, `friska.md`. |
| `.agent/.changes/README.md` | Aturan penulisan, format, dan contoh entri. Baca sebelum mengisi. |

## Aturan singkat

1. **Siapa pun yang mengerjakan apa pun** (kode, desain, riset, review, uji, dokumentasi, deploy) wajib menulis di `.agent/.changes/<nama>.md`.
2. File yang sudah ada **ditambah** di bagian atas (entri terbaru di paling atas), jangan dihapus riwayat lamanya.
3. Tulis perubahan yang nyata & spesifik: apa yang berubah, kenapa, file yang disentuh, cara verifikasi.
4. Jangan pernah menaruh data rahasia (kata sandi, API key, token, isi `.env.local`) di folder ini.
5. `.agent/.changes/<nama>.md` ikut di-commit di PR yang sama dengan perubahan kodenya.

Lihat [`PEMBAGIAN-TUGAS.md`](../PEMBAGIAN-TUGAS.md) untuk pembagian tugas lengkap.
