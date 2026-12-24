# Catatan Perubahan — Syafa

**Peran:** Backend Engineer (Firebase)
**Mulai:** 2026-12-24

---

## 2026-12-24 — Audit model data, hardening rules, kesetaraan store, uji emulator & dokumentasi backend

- **Peran/fokus:** Backend — Auth, Cloud Firestore, security rules, store Firebase/Demo, efisiensi kuota Spark
- **Jenis:** perbaikan, fitur, dokumentasi, lain-lain (uji)
- **Branch/PR:** `syafa/backend-hardening` (commit `18e137d`) → digabung ke `main` dan di-push pada 2026-12-24 atas permintaan pemilik repo
- **File yang disentuh:** `firestore.rules`, `firebase.json`, `.env.example`, `src/lib/firebase-config.js`, `src/lib/store-firebase.js`, `src/lib/store-demo.js`, `src/lib/store-validation.js` (baru), `src/views/auth.js` (koordinasi Dirgie), `src/views/admin.js` (koordinasi Theo), `tests/store-demo.test.mjs` (baru), `tests/rules-emulator.test.mjs` (baru), `tests/store-firebase.emulator.test.mjs` (baru), `README.md`, `.agent/.changes/syafa.md` (baru)
- **Ringkasan:** Model data `products`, `users`, `builds` diaudit dan diselaraskan antara rules, store, dan view. `specs` produk disimpan sebagai list of map `{ label, value }` karena Firestore menolak array bersarang; `store-firebase.js` mengonversinya bolak-balik ke tuple `[label, value]` sehingga view tidak berubah, sedangkan Mode Demo tetap memakai tuple. `firestore.rules` sekarang memvalidasi tipe/rentang/panjang teks per kategori produk (`keys().hasAll` + `keys().hasOnly`), mengunci `role`/`email`/`createdAt` pengguna, membatasi baca/tulis `builds` hanya untuk pemilik (query wajib memfilter `uid`), dan menolak semua path tak dikenal. Store Firebase diberi timeout per operasi, deteksi offline, pesan error Indonesia, validasi bersama `store-validation.js` (setara Mode Demo), perbaikan `saveBuild` (update memakai `updateDoc` + baca ulang agar `createdAt`/`orderedAt` lama konsisten), `importProducts` dibatch ≤ 450 operasi, cache/dedupe profil `users/{uid}` sekali per sesi, pemulihan profil hilang yang tahan race token Auth, serta alur opsional **Lupa kata sandi** (`requestPasswordReset`). `firebase.json` ditambah blok `emulators` (Auth 9099, Firestore 8080, UI nonaktif), `.env.example` & `firebase-config.js` mendukung `VITE_FIREBASE_USE_EMULATOR` (mode emulator cukup `projectId`). Panduan backend di `README.md` diperbarui (model data, bootstrap admin via Console, seed `/admin`, env Vercel, emulator, troubleshooting, checklist verifikasi rilis, struktur proyek).
- **Cara verifikasi:**
  - `node --test tests/store-demo.test.mjs` → 8/8 lulus.
  - `npx --yes firebase-tools@14.26.0 emulators:exec --only auth,firestore --project demo-rakit-core "node --test --test-force-exit --test-concurrency=1 tests/rules-emulator.test.mjs tests/store-firebase.emulator.test.mjs"` → 15/15 lulus (8 uji rules + 7 uji store Firebase), termasuk seluruh 52 produk seed, eskalasi role/produk/build, batch 451 produk, dan pemulihan profil.
  - `npm run build` sukses tanpa env Firebase (Mode Demo) dan dengan env `VITE_FIREBASE_*` dummy.
  - `firebase-tools` 16+ menuntut Java 25; dengan JDK 21 gunakan `firebase-tools@14.26.0` seperti perintah di README.
- **Temuan / catatan lanjutan:**
  - **Deploy & verifikasi produksi (Sprint 4) BELUM dilakukan**: tidak tersedia kredensial Firebase/`firebase login`, `.firebaserc`, maupun proyek Firebase di lingkungan kerja ini. Rules, indexes, dan hosting sudah diuji di Emulator Suite; langkah `firebase deploy --only hosting,firestore:rules,firestore:indexes` dan checklist verifikasi produksi di README perlu dijalankan oleh Theo/pemilik proyek yang punya akses.
  - **Koordinasi Dirgie:** perubahan `src/views/auth.js` menambah mode `?mode=lupa` (tombol "Lupa kata sandi?", status `#auth-status`, pemetaan error lebih lengkap). Mohon dicek tampilan/aksesibilitasnya di desktop & 390 px.
  - **Koordinasi Theo:** perubahan kecil `src/views/admin.js` — field pendingin bersyarat (`when`) tidak lagi dipaksa diisi saat tersembunyi, dan validasi harga dibatasi 0–1.000.000.000 agar selaras dengan rules. Mohon dicek saat integrasi/QA.
  - `firestore.indexes.json` tetap kosong (`indexes: []`) karena query `builds` hanya memakai filter kesetaraan `uid` (tidak butuh indeks komposit).
  - Catatan alur kerja tim: `PEMBAGIAN-TUGAS.md` menyarankan PR ke `main`; penggabungan langsung ke `main` dilakukan atas permintaan eksplisit pemilik repo pada sesi ini setelah branch di-rebase ke `origin/main` terbaru (`6cb95ae`).
