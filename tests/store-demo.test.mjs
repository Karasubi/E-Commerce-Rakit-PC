// Uji Mode Demo (localStorage) tanpa jaringan.
// Jalankan: node --test tests/store-demo.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  #data = new Map();
  getItem(key) {
    return this.#data.has(key) ? this.#data.get(key) : null;
  }
  setItem(key, value) {
    this.#data.set(key, String(value));
  }
  removeItem(key) {
    this.#data.delete(key);
  }
  clear() {
    this.#data.clear();
  }
}

globalThis.localStorage = new MemoryStorage();

const { SEED_PRODUCTS } = await import('../src/data/products.js');
const { createDemoStore, DEMO_CREDENTIALS } = await import('../src/lib/store-demo.js');
const { validateProductPayload } = await import('../src/lib/store-validation.js');

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

async function expectCode(promise, code) {
  await assert.rejects(promise, (err) => {
    assert.equal(err.code, code, `kode error harus ${code}, dapat ${err.code}: ${err.message}`);
    return true;
  });
}

test('Mode Demo — kesetaraan perilaku store dengan Firebase', async (t) => {
  localStorage.clear();
  const store = await createDemoStore();

  await t.test('akun demo tersedia & login salah ditolak dengan kode Firebase', async () => {
    assert.equal(store.mode, 'demo');
    assert.equal(DEMO_CREDENTIALS.length, 2);
    await expectCode(store.signIn('user@rakit.core', 'salah'), 'auth/invalid-credential');
    const admin = await store.signIn('admin@rakit.core', 'admin12345');
    assert.equal(admin.role, 'admin');
    assert.equal(admin.email, 'admin@rakit.core');
    await store.signOut();
    const user = await store.signIn('user@rakit.core', 'user12345');
    assert.equal(user.role, 'user');
    await store.signOut();
  });

  await t.test('signUp tervalidasi, role selalu "user", email ganda ditolak', async () => {
    await expectCode(store.signUp({ name: 'A', email: 'a@b.co', password: 'rahasia1' }), 'auth/invalid-name');
    await expectCode(store.signUp({ name: 'Budi', email: 'bukan-email', password: 'rahasia1' }), 'auth/invalid-email');
    await expectCode(store.signUp({ name: 'Budi', email: 'budi@contoh.id', password: '123' }), 'auth/weak-password');

    const created = await store.signUp({ name: '  Budi Santoso  ', email: 'Budi@Contoh.ID', password: 'rahasia1' });
    assert.equal(created.name, 'Budi Santoso');
    assert.equal(created.email, 'budi@contoh.id');
    assert.equal(created.role, 'user');
    assert.match(created.createdAt, ISO_RE);
    assert.equal('pass' in created, false);

    await store.signOut();
    await expectCode(store.signUp({ name: 'Budi Lain', email: 'budi@contoh.id', password: 'rahasia2' }), 'auth/email-already-in-use');
    const again = await store.signIn('BUDI@contoh.id', 'rahasia1');
    assert.equal(again.uid, created.uid);
    await store.signOut();
  });

  await t.test('reset password Mode Demo disimulasikan tanpa error', async () => {
    const res = await store.requestPasswordReset('user@rakit.core');
    assert.deepEqual(res, { simulated: true });
    await expectCode(store.requestPasswordReset('bukan-email'), 'auth/invalid-email');
  });

  await t.test('katalog: listProducts, saveProduct, validasi, hapus, import batch', async () => {
    const products = await store.listProducts();
    assert.equal(products.length, SEED_PRODUCTS.length);

    const base = structuredClone(SEED_PRODUCTS[0]);
    const custom = { ...base, id: 'TEST-CPU-01', sku: 'TEST-CPU-01', name: 'Komponen Uji Validasi' };
    const saved = await store.saveProduct(custom);
    assert.equal(saved.id, 'TEST-CPU-01');
    assert.match(saved.updatedAt, ISO_RE);

    await expectCode(store.saveProduct({ ...custom, id: 'X-1', sku: 'X-1', price: -1 }), 'invalid-argument');
    await expectCode(store.saveProduct({ ...custom, id: 'X-2', sku: 'X-2', stock: 100000 }), 'invalid-argument');
    await expectCode(store.saveProduct({ ...custom, id: 'X-3', sku: 'X-4' }), 'invalid-argument');
    await expectCode(store.saveProduct({ ...custom, id: 'X-5', sku: 'X-5', fieldAsing: true }), 'invalid-argument');
    await expectCode(store.saveProduct({ ...custom, id: 'X-6', sku: 'X-6', category: 'gpu' }), 'invalid-argument');

    await store.deleteProduct('TEST-CPU-01');
    assert.equal((await store.listProducts()).some((p) => p.id === 'TEST-CPU-01'), false);

    const imported = await store.importProducts(SEED_PRODUCTS);
    assert.equal(imported, SEED_PRODUCTS.length);
    const after = await store.listProducts();
    assert.equal(after.length, SEED_PRODUCTS.length);
    assert.ok(after.every((p) => ISO_RE.test(p.updatedAt)));
    // Validator klien harus menerima seluruh katalog bawaan.
    assert.ok(SEED_PRODUCTS.every((p) => validateProductPayload({ ...p, updatedAt: new Date().toISOString() })));
  });

  await t.test('rakitan: createdAt/updatedAt/orderedAt konsisten & input tidak valid ditolak', async () => {
    await store.signIn('user@rakit.core', 'user12345');
    const items = { cpu: 'RC-CPU-16', gpu: 'RC-GPU-02' };
    const created = await store.saveBuild('demo-user', { name: '  Workstation Uji  ', items, totalPrice: 15000000 });
    assert.match(created.id, /^build-/);
    assert.equal(created.name, 'Workstation Uji');
    assert.equal(created.uid, 'demo-user');
    assert.match(created.createdAt, ISO_RE);
    assert.equal(created.createdAt, created.updatedAt);
    assert.equal(created.orderedAt, undefined);

    const orderTime = new Date(Date.now() + 1000).toISOString();
    const ordered = await store.saveBuild('demo-user', {
      id: created.id,
      name: 'Workstation Uji',
      items,
      totalPrice: 14999000,
      orderedAt: orderTime,
    });
    assert.equal(ordered.createdAt, created.createdAt);
    assert.equal(ordered.orderedAt, orderTime);
    assert.equal(ordered.totalPrice, 14999000);
    assert.ok(ordered.updatedAt >= created.updatedAt);

    const renamed = await store.saveBuild('demo-user', { id: created.id, name: 'Workstation Uji v2', items, totalPrice: 14999000 });
    assert.equal(renamed.createdAt, created.createdAt);
    assert.equal(renamed.orderedAt, orderTime, 'orderedAt lama tidak boleh hilang saat update tanpa orderedAt');
    assert.ok(renamed.updatedAt >= ordered.updatedAt);

    await expectCode(store.saveBuild('demo-user', { name: 'A', items, totalPrice: 1000 }), 'invalid-argument');
    await expectCode(store.saveBuild('demo-user', { name: 'Valid', items: {}, totalPrice: 1000 }), 'invalid-argument');
    await expectCode(store.saveBuild('demo-user', { name: 'Valid', items: { foo: 'RC-CPU-16' }, totalPrice: 1000 }), 'invalid-argument');
    await expectCode(store.saveBuild('demo-user', { name: 'Valid', items: { cpu: 123 }, totalPrice: 1000 }), 'invalid-argument');
    await expectCode(store.saveBuild('demo-user', { name: 'Valid', items, totalPrice: -1 }), 'invalid-argument');
    await expectCode(store.saveBuild('demo-user', { name: 'Valid', items, totalPrice: 1.5 }), 'invalid-argument');
    await expectCode(store.saveBuild('demo-user', { name: 'Valid', items, totalPrice: 1000, orderedAt: 'kemarin' }), 'invalid-argument');
    await expectCode(store.saveBuild('demo-user', { id: 'build-tidak-ada', name: 'Valid', items, totalPrice: 1000 }), 'not-found');
    await expectCode(store.saveBuild('demo-admin', { name: 'Valid', items, totalPrice: 1000 }), 'permission-denied');
    await expectCode(store.listBuilds('demo-admin'), 'permission-denied');

    const list = await store.listBuilds('demo-user');
    assert.equal(list.length, 1);
    assert.equal(list[0].id, created.id);
    await store.signOut();
  });

  await t.test('isolasi rakitan antar pengguna di Mode Demo', async () => {
    await store.signIn('user@rakit.core', 'user12345');
    const mine = await store.listBuilds('demo-user');
    assert.equal(mine.length, 1);
    const buildId = mine[0].id;
    await store.signOut();

    await store.signIn('admin@rakit.core', 'admin12345');
    assert.deepEqual(await store.listBuilds('demo-admin'), []);
    await expectCode(store.deleteBuild(buildId), 'permission-denied');
    await expectCode(
      store.saveBuild('demo-admin', { id: buildId, name: 'Bajak', items: { cpu: 'RC-CPU-16' }, totalPrice: 1 }),
      'permission-denied',
    );
    await store.signOut();

    await store.signIn('user@rakit.core', 'user12345');
    const still = await store.listBuilds('demo-user');
    assert.equal(still.length, 1, 'rakitan pengguna lain tidak boleh terhapus/berubah');
    await store.deleteBuild(buildId);
    assert.deepEqual(await store.listBuilds('demo-user'), []);
    await expectCode(store.deleteBuild(buildId), 'not-found');
    await store.signOut();
  });

  await t.test('data demo bertahan di localStorage untuk store berikutnya', async () => {
    const fresh = await createDemoStore();
    const admin = await fresh.signIn('admin@rakit.core', 'admin12345');
    assert.equal(admin.role, 'admin');
    await fresh.signOut();
    const custom = await fresh.signIn('budi@contoh.id', 'rahasia1');
    assert.equal(custom.role, 'user');
  });
});
