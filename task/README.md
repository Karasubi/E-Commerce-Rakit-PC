# Folder Task — Lembar Tugas Tiap Anggota

Folder ini berisi **lembar tugas pribadi** untuk setiap anggota tim. Bacalah file milikmu sendiri, lalu file terkait lain bila perlu. Panduan lengkap (visi, requirement gratis Firebase + Vercel, standar kualitas, tutorial Git push/pull) ada di [`PEMBAGIAN-TUGAS.md`](../PEMBAGIAN-TUGAS.md).

| Nama | Peran | File tugas | Catatan perubahan |
| --- | --- | --- | --- |
| **Theo** | Tech Lead, Integrator & QA | [`tasktheo.md`](tasktheo.md) | [`.agent/.changes/theo.md`](../.agent/.changes/theo.md) |
| **Steve (Karasu)** | Product Analyst & Design Reviewer | [`tasksteve.md`](tasksteve.md) | `.agent/.changes/steve.md` |
| **Syafa** | Backend Engineer (Firebase) | [`tasksyafa.md`](tasksyafa.md) | `.agent/.changes/syafa.md` |
| **Dirgie** | Frontend Engineer / UI Implementer | [`taskdirgie.md`](taskdirgie.md) | `.agent/.changes/dirgie.md` |
| **Friska** | UI/UX Designer (Canva) | [`taskfriska.md`](taskfriska.md) | `.agent/.changes/friska.md` |

## Aturan penting untuk semua orang

1. **Baca [`PEMBAGIAN-TUGAS.md`](../PEMBAGIAN-TUGAS.md) dulu**, lalu file tugas milikmu.
2. **Setiap orang yang mengerjakan apa pun wajib menulis catatan perubahannya** di `.agent/.changes/<nama>.md` (lihat panduan di [`.agent/.changes/README.md`](../.agent/.changes/README.md)). Bila file namamu belum ada, buat sendiri.
3. Kerja di branch sendiri (`nama/topik`), push ke GitHub, lalu buat Pull Request ke `main` dengan reviewer Theo (dan Steve untuk UI/UX). Jangan push langsung ke `main`.
4. Jangan commit `.env.local`, token, `node_modules/`, atau `dist/`.
5. Semua fitur/desain harus tetap **ringan** dan **gratis** di Firebase Spark + Vercel Hobby: tanpa Cloud Functions/server, tanpa layanan berbayar, tanpa aset berat.

## Alur sinkronisasi singkat

```bash
git checkout main
git pull origin main
git checkout -b <nama>/<topik>
# kerjakan tugas + perbarui .agent/.changes/<nama>.md
npm run build
git add .
git commit -m "feat(<area>): <ringkasan>"
git push -u origin <nama>/<topik>
# buka Pull Request di GitHub → minta review → merge
```

Panduan lengkap Git (clone, pull, push, konflik, stash) ada di `PEMBAGIAN-TUGAS.md` bagian 8.
