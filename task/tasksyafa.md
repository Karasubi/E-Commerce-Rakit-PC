# Task — Syafa

**Peran:** Backend Engineer — Firebase (±20% porsi)
**Fokus:** Auth, Cloud Firestore, security rules, indexes, store Firebase & Demo, efisiensi kuota Spark, hardening, dokumentasi backend.
**File utama yang dimiliki:** `src/lib/store.js`, `src/lib/store-firebase.js`, `src/lib/store-demo.js`, `src/lib/firebase-config.js`, `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `.env.example`. (Perubahan logika di `src/views/*.js` dikoordinasikan dengan Theo/Dirgie.)

## Baca dulu
1. [`PEMBAGIAN-TUGAS.md`](../PEMBAGIAN-TUGAS.md) — peran, sprint, batasan gratis, tutorial Git.
2. [`README.md`](../README.md) — bagian "Konfigurasi Firebase", "Keamanan Firestore", "Deploy".
3. [`firestore.rules`](../firestore.rules), [`src/lib/store-firebase.js`](../src/lib/store-firebase.js), [`src/lib/store-demo.js`](../src/lib/store-demo.js).
4. [`task/README.md`](README.md).

## Kondisi saat ini (sudah dibuat Theo)
- `store-firebase.js` & `store-demo.js` dengan operasi: auth (signUp/signIn/signOut/onAuthChange), `listProducts`, `saveProduct`, `deleteProduct`, `importProducts`, `listBuilds`, `saveBuild` (buat/perbarui), `deleteBuild`.
- `firestore.rules` versi awal: `products` baca publik/tulis admin; `users` pemilik/admin; `builds` pemilik; tolak sisanya.
- `firebase.json` (hosting + referensi rules/indexes), `.env.example`, `vercel.json` (CSP domain Firebase).
- **Tugasmu:** uji dengan Firebase/Emulator asli, temukan celah, hardening, dokumentasikan.

## Tugas per sprint

### Sprint 1 — Audit & finalisasi backend
- [ ] Audit model data Firestore (`products`, `users`, `builds`): field, tipe, validasi, kecocokan dengan `store-firebase.js` dan view.
- [ ] Uji `firestore.rules` dengan Firebase Emulator Suite / proyek uji: pastikan admin bisa tulis `products`, non-admin ditolak, pengguna tidak bisa mengubah `role`/`email` atau membaca `builds` orang lain, input tidak valid ditolak.
- [ ] Finalisasi `firestore.rules` + `firestore.indexes.json` bila ada query baru butuh indeks.
- [ ] Sempurnakan pesan error auth (email sudah dipakai, sandi salah, terlalu banyak percobaan, jaringan) & tangani timeout/offline dengan ramah.
- [ ] Jaga kesetaraan perilaku Mode Demo ↔ Firebase (akun demo, draft, build).

### Sprint 2 — Builder & efisiensi kuota
- [ ] Pastikan sinkronisasi store stabil saat menyimpan/memperbarui/menghapus rakitan; cek `createdAt`/`updatedAt`/`orderedAt` konsisten.
- [ ] Efisiensi kuota Spark: tidak ada tulis Firestore per ketikan (draft cukup localStorage), `listProducts` tidak dipanggil berulang, `importProducts` pakai batch (≤ 500 operasi), hindari query tak perlu.
- [ ] Tinjau pemulihan sesi & profil pengguna (dokumen `users/{uid}`), fallback bila dokumen belum ada.
- [ ] Uji `signUp` + `updateProfile` + `ensureUserDoc`; pastikan role tetap `"user"` saat pendaftaran.

### Sprint 3 — Hardening & dokumentasi
- [ ] Hardening rules: validasi tambahan field `products` (mis. panjang nama, harga/stok angka wajar), `builds` (nama, items map, totalPrice), batasi ukuran dokumen.
- [ ] Uji skenario serangan umum: pengguna biasa mencoba menulis `products`, menaikkan role, membaca/menghapus `builds` orang lain, membuat dokumen `users` untuk uid lain.
- [ ] Perbarui panduan backend di `README.md` (setup, bootstrap admin `users/{uid}.role = "admin"`, seed katalog dari `/admin`, deploy rules/indexes).
- [ ] (Opsional, tetap gratis) reset password via email Firebase — rancang alurnya dan koordinasikan dengan Dirgie untuk UI.

### Sprint 4 — Deploy & verifikasi
- [ ] Deploy `firestore:rules`, `firestore:indexes`, `hosting` ke proyek Firebase.
- [ ] Verifikasi produksi: sign up user baru, buat dokumen `users/{uid}`, admin seed katalog, CRUD produk, simpan/muat rakitan, aturan menolak akses tak sah.
- [ ] Tambahkan catatan Environment Variables Vercel (`VITE_FIREBASE_*`) dan troubleshooting.
- [ ] Perbarui catatan di `.agent/.changes/syafa.md`.

## Rutinitas terus-menerus
- Pantau efisiensi kuota & perubahan skema; dokumentasikan setiap perubahan rules/skema di PR.
- Pastikan `npm run build` sukses dengan dan tanpa env Firebase.
- Jangan pernah commit `.env.local`, kunci, atau token.

## Wajib sebelum push
- [ ] `.agent/.changes/syafa.md` diperbarui (buat file bila belum ada).
- [ ] `firestore.rules` diuji (emulator/proyek asli) dan hasilnya ditulis di PR.
- [ ] Mode Demo tetap setara dengan Firebase.

## Definisi selesai
Semua operasi frontend berjalan di Mode Demo & Firebase; rules menolak akses tidak sah; tidak ada rahasia di repo; build sukses; panduan backend akurat.
