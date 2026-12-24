## Apa yang berubah?
<!-- Ringkas: halaman/fitur yang disentuh dan alasannya. -->

## Jenis perubahan
- [ ] Desain / tampilan (UI)
- [ ] Fitur baru
- [ ] Perbaikan bug
- [ ] Backend / Firebase (rules, store, env)
- [ ] Dokumentasi / konfigurasi

## Cara uji
<!-- Langkah singkat agar reviewer bisa mengulang, mis. buka /rakit, pilih komponen X, cek grafik. -->

1.
2.

## Checklist sebelum minta review
- [ ] `npm run build` sukses, konsol browser bersih
- [ ] Diuji di Mode Demo (dan Firebase bila menyentuh backend)
- [ ] Lebar 390 px, 768 px, 1440 px tanpa overflow horizontal
- [ ] Bisa dioperasikan keyboard (Tab, Enter, Esc); focus trap modal/drawer aman
- [ ] Tidak ada `.env.local`, token, `node_modules/`, atau `dist/` yang ikut ter-commit
- [ ] Tidak menambah dependency/aset berat tanpa persetujuan Theo
- [ ] Screenshot terlampir untuk perubahan tampilan

## Screenshot / catatan tambahan
<!-- Lampirkan sebelum/sesudah, atau tautan Canva untuk perubahan desain. -->

## Reviewer
- [ ] Theo (wajib)
- [ ] Steve (bila menyentuh UI/UX)
- [ ] Syafa (bila menyentuh data/auth/Firebase)
