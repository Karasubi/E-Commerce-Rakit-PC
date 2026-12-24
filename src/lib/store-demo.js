// Mode Demo — backend tiruan berbasis localStorage agar seluruh alur
// (daftar, masuk, admin, stok, simpan rakitan) bisa dicoba tanpa Firebase.
// Saat kunci VITE_FIREBASE_* diisi, aplikasi otomatis memakai Firestore + Auth.

import { SEED_PRODUCTS } from '../data/products.js';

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
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanName = String(name || '').trim();
      if (!cleanName) throw fail('auth/invalid-name', 'Nama belum diisi.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw fail('auth/invalid-email', 'Format email tidak valid.');
      if (String(password || '').length < 6) throw fail('auth/weak-password', 'Kata sandi minimal 6 karakter.');
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        throw fail('auth/email-already-in-use', 'Email sudah terdaftar.');
      }
      const user = {
        uid: `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        name: cleanName,
        email: cleanEmail,
        role: 'user',
        pass: await hashPassword(password),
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
      const cleanEmail = String(email || '').trim().toLowerCase();
      const hash = await hashPassword(password);
      const user = users.find((u) => u.email.toLowerCase() === cleanEmail && u.pass === hash);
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

    async listProducts() {
      return structuredClone(products);
    },

    async saveProduct(product) {
      const idx = products.findIndex((p) => p.id === product.id);
      const next = structuredClone(product);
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
      const map = new Map(products.map((p) => [p.id, p]));
      for (const item of items) map.set(item.id, structuredClone(item));
      products = [...map.values()];
      persistProducts();
      return items.length;
    },

    async listBuilds(uid) {
      return structuredClone(
        builds
          .filter((b) => b.uid === uid)
          .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))),
      );
    },

    async saveBuild(uid, build) {
      const now = new Date().toISOString();
      const idx = build.id ? builds.findIndex((b) => b.id === build.id && b.uid === uid) : -1;
      if (idx >= 0) {
        builds[idx] = { ...builds[idx], ...build, uid, updatedAt: now };
        persistBuilds();
        return structuredClone(builds[idx]);
      }
      const next = {
        id: `build-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        ...build,
        uid,
        createdAt: now,
        updatedAt: now,
      };
      builds.push(next);
      persistBuilds();
      return structuredClone(next);
    },

    async deleteBuild(id) {
      builds = builds.filter((b) => b.id !== id);
      persistBuilds();
    },
  };
}
