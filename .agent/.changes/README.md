# `.agent/.changes` — Catatan Perubahan Tim

Setiap anggota tim yang **mengerjakan apa pun** (kode, desain, riset, review, uji, dokumentasi, deploy) wajib membuat/memperbarui file catatan perubahannya di folder ini.

## File per orang

| Nama | File | Peran |
| --- | --- | --- |
| Theo | [`theo.md`](theo.md) | Tech Lead, Integrator & QA |
| Steve (Karasu) | [`steve.md`](steve.md) | Product Analyst & Design Reviewer |
| Syafa | `syafa.md` | Backend Engineer (Firebase) |
| Dirgie | `dirgie.md` | Frontend Engineer / UI Implementer |
| Friska | `friska.md` | UI/UX Designer (Canva) |

> Belum ada file untukmu? **Buat sendiri** dengan nama di atas (huruf kecil semua), lalu isi pakai format di bawah. Contoh yang sudah terisi: [`theo.md`](theo.md) dan [`steve.md`](steve.md) (format lengkap dengan subbagian).

## Kapan harus mengisi?

- Setiap selesai satu tugas/PR, sekecil apa pun (mis. review desain, riset fitur, uji bug, update mockup Canva, perbaikan CSS, perubahan rules).
- Sebelum membuat Pull Request, pastikan file `.agent/.changes/<nama>.md` sudah ditambahkan ke PR yang sama.
- Bila hanya memberi review/komentar tanpa mengubah file kode, tetap catat: apa yang direview, temuan, dan tindak lanjutnya.

## Format penulisan

Urutan **terbaru di paling atas** (di bawah judul). Jangan menghapus entri lama. Gunakan format tanggal `YYYY-MM-DD`.

```md
## YYYY-MM-DD — <judul singkat perubahan>

- **Peran/fokus:** <mis. Backend — Firestore rules>
- **Jenis:** fitur | perbaikan | desain | review | riset | dokumentasi | deploy | lain-lain
- **Branch/PR:** <nama-branch atau link PR (boleh menyusul)>
- **File yang disentuh:** `path/a`, `path/b`
- **Ringkasan:** 2–4 kalimat: apa yang dikerjakan, kenapa, dampaknya bagi pengguna/tim.
- **Cara verifikasi:** perintah/langkah singkat + hasilnya (mis. `npm run build` sukses).
- **Temuan / catatan lanjutan:** (opsional) hal yang perlu ditindaklanjuti orang lain.
```

## Contoh entri

```md
## 2026-12-28 — Perbaikan pesan error login Firebase

- **Peran/fokus:** Backend — Auth
- **Jenis:** perbaikan
- **Branch/PR:** syafa/pesan-error-auth
- **File yang disentuh:** `src/lib/store-firebase.js`, `src/views/auth.js`
- **Ringkasan:** Memetakan kode error Firebase Auth (wrong-password, too-many-requests, user-not-found) ke pesan Bahasa Indonesia yang ramah agar pengguna tidak melihat pesan teknis mentah.
- **Cara verifikasi:** `npm run build` sukses; uji masuk dengan sandi salah di Firebase → muncul "Email atau kata sandi tidak sesuai."
- **Temuan / catatan lanjutan:** Belum diuji dengan akun yang dinonaktifkan.
```

## Aturan

1. Satu file per orang; jangan menulis perubahan orang lain di file sendiri.
2. Jangan pernah menaruh data rahasia (kata sandi, API key, token, isi `.env.local`) di sini.
3. Tetap ringkas dan faktual — tulis yang benar-benar selesai, bukan rencana.
4. Theo memeriksa kelengkapan catatan ini saat review PR sebelum merge.
