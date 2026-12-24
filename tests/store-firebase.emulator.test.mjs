// Uji store-firebase.js terhadap Firebase Emulator Suite (Auth + Firestore).
// Jalankan lewat:  firebase emulators:exec --only auth,firestore --project demo-rakit-core "node --test tests/store-firebase.emulator.test.mjs"
//
// Menguji alur nyata lewat Firebase JS SDK: signUp + updateProfile + ensureUserDoc,
// pemulihan dokumen users/{uid} yang hilang, simpan/ubah/hapus rakitan,
// import batch katalog oleh admin, penolakan akses non-admin, pesan error auth,
// serta deteksi offline.

import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_PRODUCTS } from '../src/data/products.js';
import { createFirebaseStore } from '../src/lib/store-firebase.js';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-rakit-core';
const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const FS_BASE = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function toValue(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  if (typeof value === 'object') return { mapValue: { fields: toFields(value) } };
  throw new Error('Tipe tidak didukung');
}
function toFields(object) {
  const fields = {};
  for (const [key, value] of Object.entries(object)) fields[key] = toValue(value);
  return fields;
}
function fromValue(value) {
  if (!value) return undefined;
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return value.booleanValue;
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(fromValue);
  if ('mapValue' in value) {
    const out = {};
    for (const [k, v] of Object.entries(value.mapValue.fields || {})) out[k] = fromValue(v);
    return out;
  }
  return undefined;
}
function fromDoc(doc) {
  if (!doc) return null;
  const out = {};
  for (const [k, v] of Object.entries(doc.fields || {})) out[k] = fromValue(v);
  return out;
}

async function ownerRequest(method, path, data) {
  const headers = { Authorization: 'Bearer owner' };
  if (data !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${FS_BASE}${path}`, {
    method,
    headers,
    body: data !== undefined ? JSON.stringify({ fields: toFields(data) }) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`owner ${method} ${path} → ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

async function expectCode(promise, code, label = '') {
  const allowed = Array.isArray(code) ? code : [code];
  await assert.rejects(promise, (err) => {
    assert.ok(
      allowed.includes(err.code),
      `${label} kode error harus ${allowed.join(' / ')}, dapat ${err.code}: ${err.message}`,
    );
    return true;
  });
}

async function withNavigatorOffline(fn) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true });
  try {
    return await fn();
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original);
    else delete globalThis.navigator;
  }
}

test('store-firebase.js — alur nyata di emulator Auth + Firestore', async (t) => {
  const suffix = Date.now().toString(36);
  const config = {
    apiKey: 'demo-api-key',
    authDomain: `${PROJECT}.firebaseapp.com`,
    projectId: PROJECT,
    appId: '1:1234567890:web:abcdef123456',
  };
  const store = createFirebaseStore({ config, emulators: true, appName: `rakit-test-${suffix}` });

  const userEmail = `siti.${suffix}@rakit.test`;
  const adminEmail = `admin.${suffix}@rakit.test`;
  const password = 'rahasia123';
  let user = null;
  let createdBuildId = null;

  await t.test('offline: operasi auth & Firestore ditolak cepat dengan pesan ramah', async () => {
    await withNavigatorOffline(async () => {
      await expectCode(store.signIn(userEmail, password), 'auth/network-request-failed', 'signIn offline');
      await expectCode(store.listProducts(), 'unavailable', 'listProducts offline');
      await expectCode(store.deleteProduct('OFFLINE-1'), 'unavailable', 'deleteProduct offline');
    });
  });

  await t.test('signUp: validasi, updateProfile, ensureUserDoc role "user"', async () => {
    await expectCode(store.signUp({ name: 'A', email: userEmail, password }), 'auth/invalid-name', 'nama pendek');
    await expectCode(store.signUp({ name: 'Siti Uji', email: 'bukan-email', password }), 'auth/invalid-email', 'email salah');
    await expectCode(store.signUp({ name: 'Siti Uji', email: userEmail, password: '123' }), 'auth/weak-password', 'sandi lemah');

    user = await store.signUp({ name: '  Siti Uji  ', email: userEmail.toUpperCase(), password });
    assert.equal(user.role, 'user');
    assert.equal(user.name, 'Siti Uji');
    assert.equal(user.email, userEmail);
    assert.match(user.createdAt, ISO_RE);

    // Dokumen users/{uid} tersimpan benar (dicek lewat owner REST).
    const profile = fromDoc(await ownerRequest('GET', `/users/${user.uid}`));
    assert.equal(profile.role, 'user');
    assert.equal(profile.email, userEmail);
    assert.equal(profile.displayName, 'Siti Uji');
    assert.match(profile.createdAt, ISO_RE);
    assert.match(profile.updatedAt, ISO_RE);
    assert.equal(profile.createdAt, profile.updatedAt);

    // Daftar akun ganda & sandi salah memakai kode error yang dipetakan UI.
    await store.signOut();
    await expectCode(store.signUp({ name: 'Siti Lain', email: userEmail, password }), 'auth/email-already-in-use', 'email ganda');
    // Emulator mengembalikan auth/wrong-password; Firebase produksi bisa
    // auth/invalid-credential — keduanya dipetakan ke pesan sama di auth.js.
    await expectCode(
      store.signIn(userEmail, 'sandi-salah'),
      ['auth/invalid-credential', 'auth/wrong-password'],
      'sandi salah',
    );
    const signedIn = await store.signIn(userEmail, password);
    assert.equal(signedIn.uid, user.uid);
    assert.equal(signedIn.role, 'user');
  });

  await t.test('pengguna biasa ditolak menulis produk & reset password berfungsi', async () => {
    const seed = SEED_PRODUCTS[0];
    const nonAdminId = `NONADMIN-${suffix}`;
    await expectCode(
      store.saveProduct({ ...seed, id: nonAdminId, sku: nonAdminId }),
      'permission-denied',
      'saveProduct',
    );
    await expectCode(store.deleteProduct(seed.id), 'permission-denied', 'deleteProduct');
    await expectCode(store.importProducts(SEED_PRODUCTS), 'permission-denied', 'importProducts');
    const reset = await store.requestPasswordReset(userEmail);
    assert.deepEqual(reset, { simulated: false });
    await expectCode(store.requestPasswordReset('bukan-email'), 'auth/invalid-email', 'reset email salah');
  });

  await t.test('builds: simpan, perbarui, orderedAt konsisten, isolasi uid', async () => {
    await expectCode(store.saveBuild('uid-orang-lain', { name: 'Bajak', items: { cpu: 'X' }, totalPrice: 1 }), 'permission-denied');

    const created = await store.saveBuild(user.uid, {
      name: '  Workstation Store Uji  ',
      items: { cpu: 'RC-CPU-16', gpu: 'RC-GPU-01' },
      totalPrice: 15000000,
    });
    assert.match(created.id, /^[A-Za-z0-9]+$/);
    assert.equal(created.uid, user.uid);
    assert.equal(created.name, 'Workstation Store Uji');
    assert.match(created.createdAt, ISO_RE);
    assert.equal(created.createdAt, created.updatedAt);
    assert.equal(created.orderedAt, undefined);

    const storedCreate = fromDoc(await ownerRequest('GET', `/builds/${created.id}`));
    assert.equal(storedCreate.createdAt, created.createdAt);
    assert.equal(storedCreate.updatedAt, created.updatedAt);

    const orderTime = new Date(Date.now() + 1000).toISOString();
    const ordered = await store.saveBuild(user.uid, {
      id: created.id,
      name: 'Workstation Store Uji',
      items: { cpu: 'RC-CPU-16', gpu: 'RC-GPU-01' },
      totalPrice: 14999000,
      orderedAt: orderTime,
    });
    assert.equal(ordered.createdAt, created.createdAt);
    assert.equal(ordered.orderedAt, orderTime);
    assert.equal(ordered.totalPrice, 14999000);

    // Update tanpa orderedAt tidak boleh menghapus orderedAt lama di dokumen.
    const renamed = await store.saveBuild(user.uid, {
      id: created.id,
      name: 'Workstation Store Uji v2',
      items: { cpu: 'RC-CPU-16' },
      totalPrice: 9000000,
    });
    assert.equal(renamed.createdAt, created.createdAt);
    const storedAfter = fromDoc(await ownerRequest('GET', `/builds/${created.id}`));
    assert.equal(storedAfter.orderedAt, orderTime);
    assert.equal(storedAfter.createdAt, created.createdAt);
    assert.equal(storedAfter.name, 'Workstation Store Uji v2');
    assert.ok(storedAfter.updatedAt >= ordered.updatedAt);

    const list = await store.listBuilds(user.uid);
    assert.equal(list.length, 1);
    assert.equal(list[0].id, created.id);
    assert.equal(list[0].orderedAt, orderTime);

    // Validasi setara Mode Demo.
    await expectCode(store.saveBuild(user.uid, { name: 'A', items: { cpu: 'X' }, totalPrice: 1 }), 'invalid-argument');
    await expectCode(store.saveBuild(user.uid, { name: 'Valid', items: {}, totalPrice: 1 }), 'invalid-argument');
    await expectCode(store.saveBuild(user.uid, { name: 'Valid', items: { cpu: 'X' }, totalPrice: 1, orderedAt: 'kemarin' }), 'invalid-argument');
    // Mode Demo mengembalikan not-found; Firestore dengan rules mengembalikan
    // permission-denied karena resource.data tidak ada (tidak membocorkan
    // keberadaan dokumen). Keduanya sama-sama menolak pembaruan.
    await expectCode(
      store.saveBuild(user.uid, { id: 'tidak-ada', name: 'Valid', items: { cpu: 'X' }, totalPrice: 1 }),
      ['not-found', 'permission-denied'],
      'update rakitan yang tidak ada',
    );

    // Simpan id build untuk pengujian admin berikutnya.
    createdBuildId = created.id;
  });

  await t.test('admin: bootstrap role lewat console/owner, seed katalog batch, CRUD produk', async () => {
    await store.signOut();
    const adminUser = await store.signUp({ name: 'Admin Store', email: adminEmail, password });
    assert.equal(adminUser.role, 'user');

    // Setara Firebase Console: ubah users/{uid}.role menjadi "admin" lewat owner.
    const profile = fromDoc(await ownerRequest('GET', `/users/${adminUser.uid}`));
    await ownerRequest('PATCH', `/users/${adminUser.uid}`, { ...profile, role: 'admin' });
    await store.signOut();

    const admin = await store.signIn(adminEmail, password);
    assert.equal(admin.role, 'admin');
    assert.equal(admin.uid, adminUser.uid);

    const now = new Date().toISOString();
    const before = await store.listProducts();
    assert.ok(before.every((p) => ISO_RE.test(p.updatedAt)));

    const imported = await store.importProducts(SEED_PRODUCTS);
    assert.equal(imported, SEED_PRODUCTS.length);
    const afterImport = await store.listProducts();
    const seedIds = new Set(SEED_PRODUCTS.map((p) => p.id));
    assert.ok(SEED_PRODUCTS.every((seed) => afterImport.some((p) => p.id === seed.id)));
    assert.ok(afterImport.filter((p) => seedIds.has(p.id)).every((p) => ISO_RE.test(p.updatedAt) && p.updatedAt >= now));

    // `specs` di Firestore berupa list of map { label, value } (bukan array
    // bersarang), lalu dikembalikan ke tuple [label, value] oleh store.
    const wireDoc = fromDoc(await ownerRequest('GET', `/products/${SEED_PRODUCTS[0].id}`));
    assert.equal(typeof wireDoc.specs[0].label, 'string');
    assert.equal(typeof wireDoc.specs[0].value, 'string');
    const fromList = afterImport.find((p) => p.id === SEED_PRODUCTS[0].id);
    assert.ok(Array.isArray(fromList.specs[0]));
    assert.equal(fromList.specs[0][0], SEED_PRODUCTS[0].specs[0][0]);
    assert.equal(fromList.specs[0][1], SEED_PRODUCTS[0].specs[0][1]);

    // importProducts memvalidasi seluruh input sebelum menulis.
    await expectCode(store.importProducts([{ ...SEED_PRODUCTS[0], price: -5 }]), 'invalid-argument');

    // Batch > 450 operasi dipecah otomatis (450 + sisanya) agar aman di bawah
    // batas Firestore (500 operasi per batch).
    const chunkItems = Array.from({ length: 451 }, (_, i) => {
      const chunkId = `CHUNK-${i}-${suffix}`;
      return { ...structuredClone(SEED_PRODUCTS[0]), id: chunkId, sku: chunkId, name: `Komponen Chunk ${i}` };
    });
    const chunkCount = await store.importProducts(chunkItems);
    assert.equal(chunkCount, 451);
    const afterChunk = await store.listProducts();
    assert.equal(afterChunk.some((p) => p.id === `CHUNK-0-${suffix}`), true);
    assert.equal(afterChunk.some((p) => p.id === `CHUNK-450-${suffix}`), true);

    const customId = `STORE-TEST-${suffix}`;
    const custom = { ...structuredClone(SEED_PRODUCTS[0]), id: customId, sku: customId, name: 'Komponen Uji Store' };
    const saved = await store.saveProduct(custom);
    assert.equal(saved.id, customId);
    assert.match(saved.updatedAt, ISO_RE);
    assert.equal((await store.listProducts()).some((p) => p.id === customId), true);

    // Update produk (overwrite) tetap diterima, updatedAt naik.
    await new Promise((resolve) => setTimeout(resolve, 5));
    const savedAgain = await store.saveProduct({ ...saved, price: saved.price + 1000 });
    assert.equal(savedAgain.price, saved.price + 1000);
    assert.ok(savedAgain.updatedAt >= saved.updatedAt);

    await expectCode(store.saveProduct({ ...saved, price: 1000000001 }), 'invalid-argument');
    await expectCode(store.saveProduct({ ...saved, sku: 'SKU-BEDA' }), 'invalid-argument');

    await store.deleteProduct(customId);
    assert.equal((await store.listProducts()).some((p) => p.id === customId), false);

    // Admin bukan pemilik build → tidak boleh membaca/menghapus build pengguna.
    assert.deepEqual(await store.listBuilds(admin.uid), []);
    await expectCode(store.deleteBuild(createdBuildId), 'permission-denied', 'admin hapus build pengguna');
  });

  await t.test('pemilik tetap bisa mengakses build; profil hilang dipulihkan saat login', async () => {
    await store.signOut();
    const ownerAgain = await store.signIn(userEmail, password);
    assert.equal(ownerAgain.uid, user.uid);
    const builds = await store.listBuilds(user.uid);
    assert.equal(builds.length, 1, 'build pengguna tidak boleh terhapus oleh admin');
    await store.deleteBuild(builds[0].id);
    assert.deepEqual(await store.listBuilds(user.uid), []);

    // Simulasikan dokumen users/{uid} hilang (mis. pendaftaran lama) lalu login ulang.
    await store.signOut();
    await ownerRequest('DELETE', `/users/${user.uid}`);
    await assert.rejects(ownerRequest('GET', `/users/${user.uid}`), /404/);

    const repaired = await store.signIn(userEmail, password);
    assert.equal(repaired.role, 'user');
    assert.equal(repaired.uid, user.uid);
    const profile = fromDoc(await ownerRequest('GET', `/users/${user.uid}`));
    assert.ok(profile, 'dokumen users/{uid} harus dibuat ulang');
    assert.equal(profile.role, 'user');
    assert.equal(profile.email, userEmail);
    assert.equal(profile.displayName, 'Siti Uji', 'displayName dari Auth dipakai saat memulihkan profil');

    // signOut mengosongkan sesi.
    await store.signOut();
    await expectCode(store.listBuilds(user.uid), 'permission-denied', 'listBuilds setelah signOut');
  });
});
