// Uji firestore.rules terhadap Firebase Emulator Suite (Auth + Firestore).
// Jalankan lewat:  npm run test:rules
// (atau: firebase emulators:exec --only auth,firestore --project demo-rakit-core "node --test tests/rules-emulator.test.mjs")
//
// Semua operasi klien memakai REST emulator dengan ID token asli dari Auth
// emulator, sehingga aturan dievaluasi persis seperti permintaan pengguna.
// Seed dokumen admin memakai token "owner" yang melewati rules di emulator.

import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_PRODUCTS } from '../src/data/products.js';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-rakit-core';
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const AUTH_BASE = `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1`;
const FS_BASE = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;
const API_KEY = 'demo-api-key';

// Sengaja di masa lalu agar timestamp `new Date().toISOString()` dari uji
// store-firebase (yang berjalan setelah ini) selalu lebih baru.
const T0 = Date.parse('2025-01-01T00:00:00.000Z');
const at = (seconds) => new Date(T0 + seconds * 1000).toISOString();

/* ------------------------------------------------------------------ */
/* REST helpers                                                        */
/* ------------------------------------------------------------------ */
function toValue(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Nilai angka tidak terbatas tidak didukung REST.');
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  if (value && typeof value === 'object') return { mapValue: { fields: toFields(value) } };
  throw new Error(`Tipe nilai tidak didukung: ${typeof value}`);
}

function toFields(object) {
  const fields = {};
  for (const [key, value] of Object.entries(object)) {
    if (value !== undefined) fields[key] = toValue(value);
  }
  return fields;
}

async function fsRequest(method, path, { token, body, mask } = {}) {
  const url = new URL(`${FS_BASE}${path}`);
  if (mask) {
    for (const field of mask) url.searchParams.append('updateMask.fieldPaths', field);
  }
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* biarkan null */
  }
  if (!res.ok) {
    const err = new Error(`${method} ${path} → HTTP ${res.status}: ${text}`);
    err.status = res.status;
    err.body = json;
    throw err;
  }
  return json;
}

const getDoc = (path, token) => fsRequest('GET', path, { token });
const setDoc = (path, data, token) => fsRequest('PATCH', path, { token, body: { fields: toFields(data) } });
const updateDoc = (path, data, token, extraMask = []) =>
  fsRequest('PATCH', path, {
    token,
    body: { fields: toFields(data) },
    mask: [...Object.keys(data), ...extraMask],
  });
const addDoc = (collection, data, token) =>
  fsRequest('POST', `/${collection}`, { token, body: { fields: toFields(data) } });
const deleteDoc = (path, token) => fsRequest('DELETE', path, { token });

async function listDocs(collection, token) {
  const docs = [];
  let pageToken = '';
  do {
    const query = pageToken ? `?pageSize=300&pageToken=${encodeURIComponent(pageToken)}` : '?pageSize=300';
    const page = await fsRequest('GET', `/${collection}${query}`, { token });
    docs.push(...(page.documents ?? []));
    pageToken = page.nextPageToken ?? '';
  } while (pageToken);
  return { documents: docs };
}

async function runQuery(collectionId, token, fieldFilter) {
  const structuredQuery = { from: [{ collectionId }] };
  if (fieldFilter) {
    structuredQuery.where = {
      fieldFilter: {
        field: { fieldPath: fieldFilter.field },
        op: 'EQUAL',
        value: toValue(fieldFilter.value),
      },
    };
  }
  return fsRequest('POST', ':runQuery', { token, body: { structuredQuery } });
}

const OWNER = 'owner';

async function expectDenied(promise, label) {
  let denied = false;
  try {
    await promise;
  } catch (err) {
    if (err.status !== 403) throw err;
    denied = true;
  }
  assert.ok(denied, `${label} — seharusnya ditolak rules (HTTP 403)`);
}

async function authPost(endpoint, payload) {
  const res = await fetch(`${AUTH_BASE}/${endpoint}?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`Auth ${endpoint} gagal: ${JSON.stringify(json)}`);
  return json;
}

async function createAuthUser(email, password, displayName) {
  const created = await authPost('accounts:signUp', {
    email,
    password,
    returnSecureToken: true,
  });
  const updated = await authPost('accounts:update', {
    idToken: created.idToken,
    displayName,
    returnSecureToken: true,
  });
  return { uid: created.localId, email, idToken: updated.idToken || created.idToken };
}

/* ------------------------------------------------------------------ */
/* Fixture data                                                        */
/* ------------------------------------------------------------------ */
const seedOf = (category) => SEED_PRODUCTS.find((p) => p.category === category);

/**
 * Dokumen produk tersimpan: tanpa `id`, ditambah `updatedAt`, dan `specs`
 * dalam format Firestore (list of map { label, value }) karena Firestore
 * tidak mendukung array bersarang. Store mengonversi tuple view ↔ map ini.
 */
function storedProduct(seed, overrides = {}, updatedAt = at(0)) {
  const { id: _id, ...rest } = seed;
  return {
    ...rest,
    specs: seed.specs.map(([label, value]) => ({ label, value })),
    updatedAt,
    ...overrides,
  };
}

function productDoc(id, seed, overrides = {}, updatedAt = at(0)) {
  return { ...storedProduct(seed, overrides, updatedAt), sku: id };
}

const CPU_SEED = seedOf('cpu');
const MOBO_SEED = seedOf('motherboard');
const RAM_SEED = seedOf('ram');
const GPU_SEED = seedOf('gpu');
const SSD_SEED = seedOf('storage');
const PSU_SEED = seedOf('psu');
const COOL_SEED = seedOf('cooling');
const CASE_SEED = seedOf('case');

function validBuild(uid, overrides = {}) {
  return {
    uid,
    name: 'Workstation Uji Rules',
    items: { cpu: CPU_SEED.id, gpu: GPU_SEED.id },
    totalPrice: 15000000,
    createdAt: at(0),
    updatedAt: at(0),
    ...overrides,
  };
}

/* ------------------------------------------------------------------ */
/* Tests                                                               */
/* ------------------------------------------------------------------ */
test('firestore.rules — hardening & skenario serangan (emulator)', async (t) => {
  const suffix = Date.now().toString(36);
  const admin = await createAuthUser(`admin.${suffix}@rakit.test`, 'admin12345', 'Admin Uji');
  const userA = await createAuthUser(`usera.${suffix}@rakit.test`, 'usera12345', 'Pengguna A');
  const userB = await createAuthUser(`userb.${suffix}@rakit.test`, 'userb12345', 'Pengguna B');
  const userC = await createAuthUser(`userc.${suffix}@rakit.test`, 'userc12345', 'Pengguna C (tanpa profil)');

  // Bootstrap admin lewat "owner" (setara Firebase Console / Admin SDK).
  await setDoc(
    `/users/${admin.uid}`,
    {
      displayName: 'Admin Uji',
      email: admin.email,
      role: 'admin',
      createdAt: at(0),
      updatedAt: at(0),
    },
    OWNER,
  );

  /* ---------------------------------------------------------------- */
  await t.test('products: baca publik, tulis hanya admin', async () => {
    // Katalog kosong pun boleh dibaca tanpa login.
    const empty = await listDocs('products');
    assert.deepEqual(empty.documents ?? [], []);

    const payload = productDoc('TEST-PROD-1', CPU_SEED);

    await expectDenied(setDoc('/products/TEST-PROD-1', payload), 'tamu membuat produk');
    await expectDenied(setDoc('/products/TEST-PROD-1', payload, userA.idToken), 'pengguna biasa membuat produk');
    await expectDenied(setDoc('/products/TEST-PROD-1', payload, userC.idToken), 'pengguna tanpa dokumen profil membuat produk');

    // Admin boleh membuat produk valid.
    const created = await setDoc('/products/TEST-PROD-1', payload, admin.idToken);
    assert.equal(created.fields.sku.stringValue, 'TEST-PROD-1');

    // Publik (tanpa token) & pengguna biasa bisa membaca produk.
    const read = await getDoc('/products/TEST-PROD-1');
    assert.equal(read.fields.price.integerValue, String(CPU_SEED.price));

    await expectDenied(
      setDoc('/products/TEST-PROD-1', { ...payload, price: 1 }, userA.idToken),
      'pengguna biasa mengubah produk',
    );
    await expectDenied(deleteDoc('/products/TEST-PROD-1', userA.idToken), 'pengguna biasa menghapus produk');
    await expectDenied(deleteDoc('/products/TEST-PROD-1', userC.idToken), 'pengguna tanpa profil menghapus produk');

    // Admin boleh mengubah & menghapus.
    const updated = await setDoc('/products/TEST-PROD-1', { ...payload, price: 1, updatedAt: at(10) }, admin.idToken);
    assert.equal(updated.fields.price.integerValue, '1');
    await deleteDoc('/products/TEST-PROD-1', admin.idToken);
    // Baca produk diizinkan publik; dokumen yang sudah dihapus menghasilkan 404.
    await assert.rejects(getDoc('/products/TEST-PROD-1'), (err) => {
      assert.equal(err.status, 404, 'produk terhapus seharusnya 404');
      return true;
    });
  });

  /* ---------------------------------------------------------------- */
  await t.test('products: seluruh 52 katalog bawaan diterima rules', async () => {
    for (const seed of SEED_PRODUCTS) {
      await setDoc(`/products/${seed.id}`, storedProduct(seed, {}, at(0)), admin.idToken);
    }
    const listed = await listDocs('products');
    assert.equal(listed.documents.length, SEED_PRODUCTS.length);
  });

  /* ---------------------------------------------------------------- */
  await t.test('products: field wajib, key asing, tipe & batas angka', async () => {
    const id = 'TEST-INVALID-1';
    const base = productDoc(id, CPU_SEED);
    const put = (data, label, token = admin.idToken) =>
      expectDenied(setDoc(`/products/${id}`, data, token), label);

    // Field wajib hilang.
    for (const key of ['sku', 'name', 'brand', 'category', 'model', 'price', 'stock', 'tdp', 'brief', 'desc', 'specs', 'updatedAt']) {
      const data = { ...base };
      delete data[key];
      await put(data, `tanpa field ${key}`);
    }
    // Key asing / lintas kategori / field id.
    await put({ ...base, fieldAsing: true }, 'key asing');
    await put({ ...base, id }, 'field id di dalam dokumen');
    await put({ ...base, vramGB: 8 }, 'field kategori lain (CPU + vramGB)');
    // SKU harus sama dengan ID dokumen.
    await put({ ...base, sku: 'SKU-LAIN' }, 'sku tidak sama dengan doc id');
    // Tipe & batas umum.
    await put({ ...base, price: -1 }, 'harga negatif');
    await put({ ...base, price: 1.5 }, 'harga pecahan');
    await put({ ...base, price: 1000000001 }, 'harga di atas batas');
    await put({ ...base, price: '1000' }, 'harga berupa teks');
    await put({ ...base, stock: -1 }, 'stok negatif');
    await put({ ...base, stock: 100000 }, 'stok di atas batas');
    await put({ ...base, stock: 1.5 }, 'stok pecahan');
    await put({ ...base, tdp: 2001 }, 'tdp di atas batas');
    await put({ ...base, name: 'A' }, 'nama terlalu pendek');
    await put({ ...base, name: 'N'.repeat(121) }, 'nama terlalu panjang');
    await put({ ...base, brand: '' }, 'merek kosong');
    await put({ ...base, brief: 'B'.repeat(201) }, 'brief terlalu panjang');
    await put({ ...base, desc: 'D'.repeat(2001) }, 'deskripsi terlalu panjang');
    await put({ ...base, category: 'unknown' }, 'kategori tidak dikenal');
    await put({ ...base, model: 'unknown' }, 'model 3D tidak dikenal');
    await put({ ...base, updatedAt: '2026-12-24' }, 'timestamp salah format');
    await put({ ...base, updatedAt: '2026-12-24T10:00:00Z' }, 'timestamp tanpa milidetik');
    await put({ ...base, updatedAt: 12345 }, 'timestamp bukan string');
    // Spesifikasi (di Firestore: list of map { label, value }).
    await put({ ...base, specs: [] }, 'spesifikasi kosong');
    await put({ ...base, specs: Array.from({ length: 31 }, () => ({ label: 'Label', value: 'Nilai' })) }, 'spesifikasi > 30 baris');
    await put({ ...base, specs: [{ label: 'Label' }] }, 'baris spesifikasi tanpa value');
    await put({ ...base, specs: [{ value: 'Nilai' }] }, 'baris spesifikasi tanpa label');
    await put({ ...base, specs: [{ label: 'Label', value: 'Nilai', ekstra: 1 }] }, 'baris spesifikasi dengan key asing');
    await put({ ...base, specs: [{ label: '', value: 'Nilai' }] }, 'label spesifikasi kosong');
    await put({ ...base, specs: [{ label: 'Label', value: 'N'.repeat(121) }] }, 'nilai spesifikasi terlalu panjang');
    await put({ ...base, specs: ['Label: Nilai'] }, 'spesifikasi berupa teks, bukan map');
    // Baris pertama valid → diterima (baris lain divalidasi store).
    await setDoc('/products/TEST-SPEC-1', productDoc('TEST-SPEC-1', CPU_SEED, {
      specs: [{ label: 'Label', value: 'Nilai' }, { label: 'Baris 2', value: 'Nilai 2' }],
    }), admin.idToken);

    // Boundary sah: harga 0 / 1 miliar & stok 0 / 99999 diterima.
    const minDoc = productDoc('TEST-MIN-1', CPU_SEED, { price: 0, stock: 0 });
    const maxDoc = productDoc('TEST-MAX-1', CPU_SEED, { price: 1000000000, stock: 99999 });
    await setDoc('/products/TEST-MIN-1', minDoc, admin.idToken);
    await setDoc('/products/TEST-MAX-1', maxDoc, admin.idToken);

    // Update harus memakai updatedAt yang tidak mundur.
    await setDoc(`/products/${SEED_PRODUCTS[0].id}`, storedProduct(SEED_PRODUCTS[0], {}, at(5)), admin.idToken);
    await expectDenied(
      setDoc(`/products/${SEED_PRODUCTS[0].id}`, storedProduct(SEED_PRODUCTS[0], {}, at(1)), admin.idToken),
      'updatedAt lebih lama dari dokumen',
    );
    // Timestamp sama boleh (idempoten).
    await setDoc(`/products/${SEED_PRODUCTS[0].id}`, storedProduct(SEED_PRODUCTS[0], {}, at(5)), admin.idToken);
  });

  /* ---------------------------------------------------------------- */
  await t.test('products: validasi teknis per kategori', async () => {
    const mk = (seed, overrides) => productDoc('TEST-CAT-1', seed, overrides);
    const put = (data, label) => expectDenied(setDoc('/products/TEST-CAT-1', data, admin.idToken), label);

    // CPU
    await put(mk(CPU_SEED, { socket: 'AM4' }), 'CPU socket AM4');
    await put(mk(CPU_SEED, { cores: 1 }), 'CPU core 1');
    await put(mk(CPU_SEED, { threads: 300 }), 'CPU thread 300');
    await put(mk(CPU_SEED, { igpu: 'ya' }), 'CPU igpu bukan bool');
    await put(mk(CPU_SEED, { multiScore: 101 }), 'CPU skor > 100');
    await put(mk(CPU_SEED, { fpsCap: 500 }), 'CPU fpsCap > 400');
    await put(mk(CPU_SEED, { baseClock: '' }), 'CPU baseClock kosong');

    // Motherboard
    await put(mk(MOBO_SEED, { socket: 'LGA1200' }), 'mobo socket tidak dikenal');
    await put(mk(MOBO_SEED, { formFactor: 'E-ATX' }), 'mobo formFactor E-ATX');
    await put(mk(MOBO_SEED, { memType: 'DDR3' }), 'mobo memType DDR3');
    await put(mk(MOBO_SEED, { dimmSlots: 0 }), 'mobo dimmSlots 0');
    await put(mk(MOBO_SEED, { m2Slots: 9 }), 'mobo m2Slots 9');
    await put(mk(MOBO_SEED, { maxMemSpeed: 999 }), 'mobo maxMemSpeed 999');
    await put(mk(MOBO_SEED, { wifi: 1 }), 'mobo wifi bukan bool');
    await put(mk(MOBO_SEED, { chipset: '' }), 'mobo chipset kosong');

    // RAM
    await put(mk(RAM_SEED, { ramType: 'DDR3' }), 'RAM DDR3');
    await put(mk(RAM_SEED, { capacityGB: 0 }), 'RAM kapasitas 0');
    await put(mk(RAM_SEED, { modules: 0 }), 'RAM modul 0');
    await put(mk(RAM_SEED, { speedMTs: 999 }), 'RAM speed 999');
    await put(mk(RAM_SEED, { casLatency: 61 }), 'RAM CL 61');

    // GPU
    await put(mk(GPU_SEED, { vramGB: 0 }), 'GPU VRAM 0');
    await put(mk(GPU_SEED, { lengthMm: 99 }), 'GPU panjang 99mm');
    await put(mk(GPU_SEED, { slotWidth: 6 }), 'GPU slotWidth 6');
    await put(mk(GPU_SEED, { fps1080: 601 }), 'GPU fps1080 > 600');
    await put(mk(GPU_SEED, { renderScore: -1 }), 'GPU renderScore negatif');
    await put(mk(GPU_SEED, { aiScore: 'tinggi' }), 'GPU aiScore teks');

    // Storage
    await put(mk(SSD_SEED, { capacityGB: 50 }), 'SSD kapasitas 50GB');
    await put(mk(SSD_SEED, { interfaceLabel: '' }), 'SSD interface kosong');
    await put(mk(SSD_SEED, { readMBs: 30001 }), 'SSD read > 30000');
    await put(mk(SSD_SEED, { writeMBs: -1 }), 'SSD write negatif');
    await put(mk(SSD_SEED, { tbw: 10001 }), 'SSD tbw > 10000');

    // PSU
    await put(mk(PSU_SEED, { wattage: 99 }), 'PSU 99W');
    await put(mk(PSU_SEED, { efficiency: '80+ Titanium ' }), 'PSU efisiensi tidak dikenal');
    await put(mk(PSU_SEED, { modular: 'Modular' }), 'PSU modular tidak dikenal');

    // Cooling
    const aio = (overrides = {}) => mk(COOL_SEED, { coolerType: 'aio', heightMm: 0, radiatorMm: 240, ...overrides });
    const air = (overrides = {}) => mk(COOL_SEED, { coolerType: 'air', heightMm: 155, radiatorMm: 0, ...overrides });
    await put(aio({ heightMm: 155 }), 'AIO dengan heightMm != 0');
    await put(air({ radiatorMm: 240 }), 'air cooler dengan radiatorMm != 0');
    await put(aio({ socketSupport: [] }), 'cooler socketSupport kosong');
    await put(aio({ socketSupport: ['AM5', 'AM4'] }), 'cooler socketSupport elemen ke-2 invalid');
    await put(aio({ socketSupport: ['AM5', 'LGA1700', 'AM4'] }), 'cooler socketSupport elemen ke-3 invalid');
    await put(aio({ socketSupport: ['AM5', 'LGA1700', 'LGA1851', 'AM5'] }), 'cooler socketSupport > 3');
    await put(aio({ noiseDba: 9 }), 'cooler noiseDba < 10');
    await put(aio({ fanCount: 7 }), 'cooler fanCount 7');
    await put(aio({ coolerType: 'water' }), 'coolerType tidak dikenal');
    // Daftar 2 pilihan sah harus diterima.
    await setDoc(`/products/${COOL_SEED.id}`, storedProduct(COOL_SEED, { socketSupport: ['AM5', 'LGA1700'] }, at(5)), admin.idToken);
    // Kembalikan ke nilai seed.
    await setDoc(`/products/${COOL_SEED.id}`, storedProduct(COOL_SEED, {}, at(10)), admin.idToken);

    // Case
    await put(mk(CASE_SEED, { formFactors: ['ATX', 'E-ATX'] }), 'case formFactors elemen ke-2 invalid');
    await put(mk(CASE_SEED, { formFactors: [] }), 'case formFactors kosong');
    await put(mk(CASE_SEED, { maxGpuLengthMm: 50 }), 'case maxGpuLengthMm 50');
    await put(mk(CASE_SEED, { maxCoolerHeightMm: 300 }), 'case maxCoolerHeightMm 300');
    await put(mk(CASE_SEED, { maxRadiatorMm: 500 }), 'case maxRadiatorMm 500');
    await put(mk(CASE_SEED, { airflow: 101 }), 'case airflow 101');

    // Cross-category: payload CPU dilabeli GPU (jumlah key sama, field wajib beda).
    await put(mk(CPU_SEED, { category: 'gpu', model: 'gpu' }), 'payload CPU diklaim GPU');
  });

  /* ---------------------------------------------------------------- */
  await t.test('users: pendaftaran role "user", eskalasi role/email ditolak', async () => {
    // User A membuat profilnya sendiri (setara ensureUserDoc).
    const profileA = {
      displayName: 'Pengguna A',
      email: userA.email,
      role: 'user',
      createdAt: at(0),
      updatedAt: at(0),
    };
    await setDoc(`/users/${userA.uid}`, profileA, userA.idToken);

    // User B: role admin / uid lain ditolak.
    await expectDenied(
      setDoc(`/users/${userB.uid}`, { ...profileA, email: userB.email, role: 'admin' }, userB.idToken),
      'daftar dengan role admin',
    );
    await expectDenied(
      setDoc(`/users/${userC.uid}`, { ...profileA, email: userC.email, role: 'user' }, userB.idToken),
      'membuat dokumen users untuk uid lain',
    );
    await expectDenied(
      setDoc(`/users/${userB.uid}`, { ...profileA, email: userB.email, role: 'user', extra: true }, userB.idToken),
      'profil dengan field asing',
    );
    await expectDenied(
      setDoc(`/users/${userB.uid}`, { ...profileA, email: userB.email, role: 'user', displayName: 'N'.repeat(81) }, userB.idToken),
      'displayName > 80',
    );
    await expectDenied(
      setDoc(`/users/${userB.uid}`, { ...profileA, email: 'bukan-email', role: 'user' }, userB.idToken),
      'email tidak valid',
    );
    await expectDenied(
      setDoc(`/users/${userB.uid}`, { ...profileA, email: 'a b@c.d', role: 'user' }, userB.idToken),
      'email dengan spasi',
    );
    await expectDenied(
      setDoc(`/users/${userB.uid}`, { ...profileA, email: userB.email, role: 'user', createdAt: 'kemarin' }, userB.idToken),
      'createdAt salah format',
    );
    // User B mendaftar dengan benar.
    await setDoc(
      `/users/${userB.uid}`,
      { ...profileA, email: userB.email, displayName: 'Pengguna B' },
      userB.idToken,
    );

    // Pembacaan dokumen users.
    const own = await getDoc(`/users/${userA.uid}`, userA.idToken);
    assert.equal(own.fields.role.stringValue, 'user');
    await getDoc(`/users/${userA.uid}`, admin.idToken);
    await expectDenied(getDoc(`/users/${userA.uid}`), 'tamu membaca profil');
    await expectDenied(getDoc(`/users/${userA.uid}`, userB.idToken), 'pengguna B membaca profil A');
    await expectDenied(getDoc(`/users/${admin.uid}`, userA.idToken), 'pengguna A membaca profil admin');
    await expectDenied(listDocs('users', userA.idToken), 'pengguna biasa mendaftar semua users');
    const allUsers = await listDocs('users', admin.idToken);
    assert.ok((allUsers.documents ?? []).length >= 3, 'admin bisa membaca daftar users');

    // Update sah: hanya displayName + updatedAt.
    const renamed = await updateDoc(
      `/users/${userA.uid}`,
      { displayName: 'Pengguna A Baru', updatedAt: at(10) },
      userA.idToken,
    );
    assert.equal(renamed.fields.displayName.stringValue, 'Pengguna A Baru');
    assert.equal(renamed.fields.role.stringValue, 'user');

    // Eskalasi & field terlarang.
    await expectDenied(
      updateDoc(`/users/${userA.uid}`, { role: 'admin', updatedAt: at(20) }, userA.idToken),
      'menaikkan role lewat update',
    );
    await expectDenied(
      setDoc(`/users/${userA.uid}`, { ...profileA, displayName: 'Pengguna A Baru', role: 'admin', updatedAt: at(20) }, userA.idToken),
      'menaikkan role lewat overwrite',
    );
    await expectDenied(
      updateDoc(`/users/${userA.uid}`, { email: 'lain@rakit.test', updatedAt: at(20) }, userA.idToken),
      'mengubah email',
    );
    await expectDenied(
      updateDoc(`/users/${userA.uid}`, { createdAt: at(99), updatedAt: at(20) }, userA.idToken),
      'mengubah createdAt',
    );
    await expectDenied(
      updateDoc(`/users/${userA.uid}`, { extra: 'x', updatedAt: at(20) }, userA.idToken),
      'menambah field asing lewat update',
    );
    await expectDenied(
      updateDoc(`/users/${userA.uid}`, { displayName: 'N'.repeat(81), updatedAt: at(20) }, userA.idToken),
      'displayName > 80 lewat update',
    );
    await expectDenied(
      updateDoc(`/users/${userA.uid}`, { displayName: '', updatedAt: at(20) }, userA.idToken),
      'displayName kosong lewat update',
    );
    await expectDenied(
      updateDoc(`/users/${userA.uid}`, { displayName: 'Mundur', updatedAt: at(5) }, userA.idToken),
      'updatedAt mundur',
    );
    await expectDenied(deleteDoc(`/users/${userA.uid}`, userA.idToken), 'pengguna menghapus profilnya');
    await expectDenied(deleteDoc(`/users/${userA.uid}`, userB.idToken), 'pengguna B menghapus profil A');
    await expectDenied(
      updateDoc(`/users/${userA.uid}`, { displayName: 'Dibajak' }, userB.idToken),
      'pengguna B mengubah profil A',
    );
    // Admin pun tidak bisa menaikkan role dirinya lewat rules (harus via Console).
    await expectDenied(
      updateDoc(`/users/${admin.uid}`, { role: 'user', updatedAt: at(20) }, admin.idToken),
      'admin mengubah role sendiri lewat rules',
    );
    // Pastikan profil A tetap utuh.
    const finalA = await getDoc(`/users/${userA.uid}`, userA.idToken);
    assert.equal(finalA.fields.role.stringValue, 'user');
    assert.equal(finalA.fields.email.stringValue, userA.email);
  });

  /* ---------------------------------------------------------------- */
  await t.test('builds: isolasi kepemilikan & validasi penuh', async () => {
    // User A membuat rakitan valid.
    const created = await addDoc('builds', validBuild(userA.uid), userA.idToken);
    const buildId = created.name.split('/').pop();
    const buildPath = `/builds/${buildId}`;
    assert.equal(created.fields.uid.stringValue, userA.uid);

    // Validasi create — field wajib & key asing.
    const createInvalid = (data, label, token = userA.idToken) =>
      expectDenied(addDoc('builds', data, token), label);
    const fullItems = Object.fromEntries(
      ['cpu', 'motherboard', 'ram', 'gpu', 'storage', 'psu', 'cooling', 'case'].map((k, i) => [k, `ITEM-${i}`]),
    );

    for (const key of ['uid', 'name', 'items', 'totalPrice', 'createdAt', 'updatedAt']) {
      const data = validBuild(userA.uid);
      delete data[key];
      await createInvalid(data, `build tanpa field ${key}`);
    }
    await createInvalid({ ...validBuild(userA.uid), extra: 'x' }, 'build dengan field asing');
    await createInvalid(validBuild(userB.uid), 'build dengan uid orang lain');
    await createInvalid(validBuild(userA.uid, { createdAt: at(5) }), 'createdAt != updatedAt saat create');
    await createInvalid(validBuild(userA.uid, { name: 'A' }), 'nama build 1 karakter');
    await createInvalid(validBuild(userA.uid, { name: 'N'.repeat(81) }), 'nama build > 80');
    await createInvalid(validBuild(userA.uid, { name: 123 }), 'nama build bukan teks');
    await createInvalid(validBuild(userA.uid, { items: {} }), 'items kosong');
    await createInvalid(validBuild(userA.uid, { items: [] }), 'items berupa array');
    await createInvalid(validBuild(userA.uid, { items: { foo: 'X' } }), 'kategori item tidak dikenal');
    await createInvalid(validBuild(userA.uid, { items: { ...fullItems, foo: 'X' } }), 'items 8 kategori + key asing');
    await createInvalid(validBuild(userA.uid, { items: { cpu: 123 } }), 'id item bukan teks');
    await createInvalid(validBuild(userA.uid, { items: { cpu: 'ID DENGAN SPASI' } }), 'id item berisi spasi');
    await createInvalid(validBuild(userA.uid, { items: { cpu: 'X'.repeat(61) } }), 'id item > 60');
    await createInvalid(validBuild(userA.uid, { items: { cpu: '' } }), 'id item kosong');
    await createInvalid(validBuild(userA.uid, { totalPrice: -1 }), 'totalPrice negatif');
    await createInvalid(validBuild(userA.uid, { totalPrice: 1.5 }), 'totalPrice pecahan');
    await createInvalid(validBuild(userA.uid, { totalPrice: 10000000001 }), 'totalPrice > 10 miliar');
    await createInvalid(validBuild(userA.uid, { totalPrice: '1000' }), 'totalPrice teks');
    await createInvalid(validBuild(userA.uid, { orderedAt: 'kemarin' }), 'orderedAt salah format');
    await createInvalid(validBuild(userA.uid, { createdAt: '2026-12-24' }), 'createdAt salah format');
    await createInvalid(validBuild(userA.uid, { updatedAt: 123 }), 'updatedAt bukan string');
    // Boundary sah: 8 kategori lengkap, totalPrice 0 / 10 miliar, nama 2 & 80.
    const full = await addDoc('builds', validBuild(userA.uid, { items: fullItems, totalPrice: 10000000000, name: 'AB' }), userA.idToken);
    const fullId = full.name.split('/').pop();
    const zero = await addDoc('builds', validBuild(userA.uid, { totalPrice: 0, name: 'N'.repeat(80) }), userA.idToken);
    const zeroId = zero.name.split('/').pop();
    await deleteDoc(`/builds/${fullId}`, userA.idToken);
    await deleteDoc(`/builds/${zeroId}`, userA.idToken);

    // Isolasi baca.
    await getDoc(buildPath, userA.idToken);
    await expectDenied(getDoc(buildPath), 'tamu membaca build');
    await expectDenied(getDoc(buildPath, userB.idToken), 'pengguna B membaca build A');
    await expectDenied(getDoc(buildPath, admin.idToken), 'admin membaca build pengguna');
    await expectDenied(
      updateDoc(buildPath, { name: 'Dibajak', updatedAt: at(5) }, userB.idToken),
      'pengguna B mengubah build A',
    );
    await expectDenied(deleteDoc(buildPath, userB.idToken), 'pengguna B menghapus build A');
    await expectDenied(deleteDoc(buildPath, admin.idToken), 'admin menghapus build pengguna');

    // Update sah + timestamp.
    const updated = await updateDoc(
      buildPath,
      { name: 'Workstation Uji v2', totalPrice: 14999000, updatedAt: at(10) },
      userA.idToken,
    );
    assert.equal(updated.fields.name.stringValue, 'Workstation Uji v2');
    assert.equal(updated.fields.createdAt.stringValue, at(0), 'createdAt harus tetap');

    const ordered = await updateDoc(
      buildPath,
      { orderedAt: at(20), updatedAt: at(20) },
      userA.idToken,
    );
    assert.equal(ordered.fields.orderedAt.stringValue, at(20));

    const renamed = await updateDoc(buildPath, { name: 'Workstation Uji v3', updatedAt: at(30) }, userA.idToken);
    assert.equal(renamed.fields.orderedAt.stringValue, at(20), 'orderedAt lama harus bertahan');

    // Update tidak sah.
    const badUpdate = (partial, label) => expectDenied(updateDoc(buildPath, partial, userA.idToken), label);
    await badUpdate({ name: 'Mundur', updatedAt: at(25) }, 'updatedAt mundur');
    await badUpdate({ createdAt: at(40), updatedAt: at(40) }, 'mengubah createdAt');
    await badUpdate({ uid: userB.uid, updatedAt: at(40) }, 'mengubah uid');
    await badUpdate({ name: 'A', updatedAt: at(40) }, 'nama terlalu pendek');
    await badUpdate({ name: 'N'.repeat(81), updatedAt: at(40) }, 'nama terlalu panjang');
    await badUpdate({ items: {}, updatedAt: at(40) }, 'items dikosongkan');
    await badUpdate({ items: { cpu: 'X', foo: 'Y' }, updatedAt: at(40) }, 'kategori item asing');
    await badUpdate({ totalPrice: -5, updatedAt: at(40) }, 'totalPrice negatif');
    await badUpdate({ orderedAt: 'kemarin', updatedAt: at(40) }, 'orderedAt tidak valid');
    await badUpdate({ updatedAt: '2026-12-24' }, 'updatedAt salah format');
    await badUpdate({ extra: true, updatedAt: at(40) }, 'field asing');

    // Query list: hanya query yang dibatasi uid sendiri yang diizinkan.
    const ownList = await runQuery('builds', userA.idToken, { field: 'uid', value: userA.uid });
    const ownDocs = ownList.filter((r) => r.document);
    assert.equal(ownDocs.length, 1);
    assert.equal(ownDocs[0].document.name.split('/').pop(), buildId);

    const otherList = await runQuery('builds', userB.idToken, { field: 'uid', value: userB.uid });
    assert.equal(otherList.filter((r) => r.document).length, 0);

    await expectDenied(runQuery('builds', userB.idToken, { field: 'uid', value: userA.uid }), 'query uid orang lain');
    await expectDenied(runQuery('builds', userB.idToken), 'query builds tanpa filter');
    await expectDenied(runQuery('builds', admin.idToken), 'admin query semua builds');
    await expectDenied(runQuery('builds'), 'tamu query builds');

    // Pemilik menghapus build-nya sendiri.
    await deleteDoc(buildPath, userA.idToken);
    await expectDenied(getDoc(buildPath, userA.idToken), 'build terhapus masih bisa dibaca');
  });

  /* ---------------------------------------------------------------- */
  await t.test('jalur & subkoleksi tak dikenal selalu ditolak', async () => {
    const data = { foo: 'bar' };
    await expectDenied(setDoc('/settings/global', data, admin.idToken), 'admin menulis settings');
    await expectDenied(getDoc('/settings/global'), 'tamu membaca settings');
    await expectDenied(setDoc('/secrets/x', data, admin.idToken), 'admin menulis secrets');
    await expectDenied(getDoc('/secrets/x', admin.idToken), 'admin membaca secrets');
    await expectDenied(getDoc(`/products/${CPU_SEED.id}/reviews/1`), 'subkoleksi produk');
    await expectDenied(setDoc(`/products/${CPU_SEED.id}/reviews/1`, data, admin.idToken), 'admin menulis subkoleksi produk');
    await expectDenied(getDoc(`/users/${userA.uid}/private/1`, userA.idToken), 'subkoleksi users milik sendiri');
    await expectDenied(setDoc(`/users/${userA.uid}/private/1`, data, userA.idToken), 'menulis subkoleksi users');
    await expectDenied(getDoc('/builds/x/items/1', userA.idToken), 'subkoleksi builds');
  });
});
