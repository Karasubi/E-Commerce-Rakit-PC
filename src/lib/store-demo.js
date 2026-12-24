// Mode Demo — backend tiruan berbasis localStorage agar seluruh alur
// (daftar, masuk, admin, stok, simpan rakitan) bisa dicoba tanpa Firebase.
// Saat kunci VITE_FIREBASE_* diisi, aplikasi otomatis memakai Firestore + Auth.
// Validasi & semantik operasi dijaga setara dengan store-firebase.js.

import { SEED_PRODUCTS } from '../data/products.js';
import {
  validateBuildFields,
  validateEmail,
  validateProductPayload,
  validateSignInInput,
  validateSignUpInput,
} from './store-validation.js';

const KEYS = {
  users: 'rakit.core.demo.v3.users',
  session: 'rakit.core.demo.v3.session',
  products: 'rakit.core.demo.v3.products',
  builds: 'rakit.core.demo.v3.builds',
};

const DEMO_ACCOUNTS = [
  { uid: 'demo-admin', name: 'Admin Studio', email: 'admin@rakit.core', password: 'admin12345', role: 'admin' },
  { uid: 'demo-user', name: 'Raka Pratama', email: 'user@rakit.core', password: 'user12345', role: 'user' },
];

export const DEMO_CREDENTIALS = DEMO_ACCOUNTS.map(({ email, password, role }) => ({ email, password, role }));

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* penyimpanan tidak tersedia — data tetap hidup selama sesi */
  }
}

async function hashPassword(password) {
  const text = `rakit.core::${password}`;
  try {
    if (globalThis.crypto?.subtle) {
      const data = new TextEncoder().encode(text);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    /* lanjut ke fallback */
  }
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return `fallback-${h.toString(16)}`;
}

function publicUser(user) {
  if (!user) return null;
  return { uid: user.uid, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}

function fail(code, message) {
  const err = new Error(message || code);
  err.code = code;
  return err;
}

export async function createDemoStore() {
  // Pastikan akun demo selalu ada tanpa menghapus pengguna yang mendaftar.
  let users = read(KEYS.users, null);
  if (!Array.isArray(users)) {
    users = [];
    for (const acc of DEMO_ACCOUNTS) {
      users.push({
        uid: acc.uid,
        name: acc.name,
        email: acc.email,
        role: acc.role,
        pass: await hashPassword(acc.password),
        createdAt: new Date().toISOString(),
      });
    }
    write(KEYS.users, users);
  } else {
    let changed = false;
    for (const acc of DEMO_ACCOUNTS) {
      if (!users.some((u) => u.email.toLowerCase() === acc.email.toLowerCase())) {
        users.push({
          uid: acc.uid,
          name: acc.name,
          email: acc.email,
          role: acc.role,
          pass: await hashPassword(acc.password),
          createdAt: new Date().toISOString(),
        });
        changed = true;
      }
    }
    if (changed) write(KEYS.users, users);
  }

  let products = read(KEYS.products, null);
  if (!Array.isArray(products)) {
    products = structuredClone(SEED_PRODUCTS);
    write(KEYS.products, products);
  }

  let builds = read(KEYS.builds, []);
  if (!Array.isArray(builds)) builds = [];

  const listeners = new Set();
  let currentUid = read(KEYS.session, null);

  const currentUser = () => publicUser(users.find((u) => u.uid === currentUid));

  const emit = () => {
    const user = currentUser();
    for (const cb of listeners) {
      try {
        cb(user);
      } catch (err) {
        console.warn('Auth listener error:', err);
      }
    }
  };

  const persistUsers = () => write(KEYS.users, users);
  const persistProducts = () => write(KEYS.products, products);
  const persistBuilds = () => write(KEYS.builds, builds);

  const assertOwnUid = (uid) => {
    if (!currentUid || uid !== currentUid) {
      throw fail('permission-denied', 'Akses rakitan ditolak: hanya pemilik akun yang diizinkan.');
    }
  };

  const prepareProduct = (item) => {
    const { id: rawId, ...rest } = structuredClone(item || {});
    const id = String(rawId || rest.sku || '').trim();
    const payload = validateProductPayload({ ...rest, updatedAt: new Date().toISOString() });
    if (!id || payload.sku !== id) {
      throw fail('invalid-argument', 'SKU komponen harus sama dengan ID dokumen.');
    }
    return { id, payload };
  };

  return {
    mode: 'demo',
    projectId: null,

    onAuthChange(cb) {
      listeners.add(cb);
      // Panggil setelah listener terpasang agar halaman menerima status awal.
      queueMicrotask(() => cb(currentUser()));
      return () => listeners.delete(cb);
    },

    async signUp({ name, email, password }) {
      const input = validateSignUpInput({ name, email, password });
      if (users.some((u) => u.email.toLowerCase() === input.email)) {
        throw fail('auth/email-already-in-use', 'Email sudah terdaftar.');
      }
      const user = {
        uid: `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        name: input.name,
        email: input.email,
        role: 'user',
        pass: await hashPassword(input.password),
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      persistUsers();
      currentUid = user.uid;
      write(KEYS.session, currentUid);
      emit();
      return publicUser(user);
    },

    async signIn(email, password) {
      const input = validateSignInInput(email, password);
      const hash = await hashPassword(input.password);
      const user = users.find((u) => u.email.toLowerCase() === input.email && u.pass === hash);
      if (!user) throw fail('auth/invalid-credential', 'Email atau kata sandi tidak cocok.');
      currentUid = user.uid;
      write(KEYS.session, currentUid);
      emit();
      return publicUser(user);
    },

    async signOut() {
      currentUid = null;
      try {
        localStorage.removeItem(KEYS.session);
      } catch {
        /* abaikan */
      }
      emit();
    },

    async requestPasswordReset(email) {
      validateEmail(email);
      // Mode Demo tidak dapat mengirim email sungguhan.
      return { simulated: true };
    },

    async listProducts() {
      return structuredClone(products);
    },

    async saveProduct(product) {
      const { id, payload } = prepareProduct(product);
      const next = { ...payload, id };
      const idx = products.findIndex((p) => p.id === id);
      if (idx >= 0) products[idx] = next;
      else products.push(next);
      persistProducts();
      return structuredClone(next);
    },

    async deleteProduct(id) {
      products = products.filter((p) => p.id !== id);
      persistProducts();
    },

    async importProducts(items) {
      if (!Array.isArray(items) || !items.length) return 0;
      const prepared = items.map(prepareProduct);
      const map = new Map(products.map((p) => [p.id, p]));
      for (const { id, payload } of prepared) map.set(id, { ...payload, id });
      products = [...map.values()];
      persistProducts();
      return prepared.length;
    },

    async listBuilds(uid) {
      assertOwnUid(uid);
      return structuredClone(
        builds
          .filter((b) => b.uid === uid)
          .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))),
      );
    },

    async saveBuild(uid, build) {
      assertOwnUid(uid);
      const fields = validateBuildFields(build);
      const now = new Date().toISOString();
      if (build.id) {
        const idx = builds.findIndex((b) => b.id === build.id);
        if (idx < 0) throw fail('not-found', 'Rakitan tidak ditemukan.');
        if (builds[idx].uid !== uid) {
          throw fail('permission-denied', 'Akses rakitan ditolak: hanya pemilik akun yang diizinkan.');
        }
        builds[idx] = { ...builds[idx], ...fields, uid, updatedAt: now };
        persistBuilds();
        return structuredClone(builds[idx]);
      }
      const next = {
        id: `build-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        ...fields,
        uid,
        createdAt: now,
        updatedAt: now,
      };
      builds.push(next);
      persistBuilds();
      return structuredClone(next);
    },

    async deleteBuild(id) {
      const idx = builds.findIndex((b) => b.id === id);
      if (idx < 0) throw fail('not-found', 'Rakitan tidak ditemukan.');
      if (!currentUid || builds[idx].uid !== currentUid) {
        throw fail('permission-denied', 'Akses rakitan ditolak: hanya pemilik akun yang diizinkan.');
      }
      builds.splice(idx, 1);
      persistBuilds();
    },
  };
}
