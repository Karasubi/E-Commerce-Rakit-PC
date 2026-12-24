// Store Firebase — Auth (email/password) + Cloud Firestore.
// Semua operasi berjalan di sisi klien; keamanan dijaga lewat firestore.rules.
// Setiap operasi jaringan dibatasi waktu + diberi pesan error ramah agar
// pengguna tidak menggantung saat offline / sinyal lambat (paket Spark).

import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { firebaseConfig, useFirebaseEmulators } from './firebase-config.js';
import {
  validateBuildFields,
  validateEmail,
  validateProductPayload,
  validateSignInInput,
  validateSignUpInput,
} from './store-validation.js';

const PROFILE_TIMEOUT_MS = 5000;
const READ_TIMEOUT_MS = 8000;
const WRITE_TIMEOUT_MS = 12000;
const BATCH_TIMEOUT_MS = 20000;
const AUTH_TIMEOUT_MS = 15000;
// Firestore membatasi 500 operasi per batch; sisakan margin aman.
const MAX_BATCH_OPS = 450;

const OFFLINE_AUTH_MSG = 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.';
const TIMEOUT_AUTH_MSG = 'Server terlalu lama merespons. Periksa koneksi internet Anda lalu coba lagi.';
const OFFLINE_DB_MSG = 'Tidak dapat terhubung ke server Firestore. Periksa koneksi internet Anda.';
const TIMEOUT_DB_MSG = 'Server Firestore terlalu lama merespons. Periksa koneksi lalu coba lagi.';

function makeError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function withTimeout(promise, ms, code, message) {
  let timer = 0;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(makeError(code, message)), ms);
  });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => clearTimeout(timer));
}

function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function clean(value) {
  // Firestore menolak nilai undefined.
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) out[k] = clean(v);
    }
    return out;
  }
  return value;
}

function toIsoOrUndefined(value) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

// Firestore menolak array bersarang, jadi `specs` (di view berupa tuple
// [label, value]) disimpan sebagai list of map { label, value } dan
// dikembalikan lagi ke bentuk tuple saat dibaca.
function specsToFirestore(specs) {
  return specs.map(([label, value]) => ({ label, value }));
}

function specsFromFirestore(specs) {
  if (!Array.isArray(specs)) return [];
  return specs.map((row) => {
    if (Array.isArray(row)) return row;
    if (row && typeof row === 'object' && 'label' in row && 'value' in row) {
      return [row.label, row.value];
    }
    return ['', ''];
  });
}

function productToFirestore(payload) {
  return clean({ ...payload, specs: specsToFirestore(payload.specs) });
}

function productFromFirestore(data, id) {
  return { ...data, specs: specsFromFirestore(data?.specs), id };
}

function publicUser(uid, email, name, role, createdAt) {
  return {
    uid,
    email,
    name: name || (email ? email.split('@')[0] : 'Pengguna'),
    role: role === 'admin' ? 'admin' : 'user',
    ...(createdAt ? { createdAt } : {}),
  };
}

function normalizeFirestoreError(error) {
  if (!error) return error;
  const code = error.code || '';
  const message = String(error.message || '');
  if (code === 'unavailable' || /network|offline|failed to fetch/i.test(message)) {
    return makeError('unavailable', OFFLINE_DB_MSG);
  }
  if (code === 'resource-exhausted') {
    return makeError('resource-exhausted', 'Kuota Firestore hari ini sedang penuh atau terlalu banyak permintaan. Coba lagi nanti.');
  }
  if (code === 'permission-denied') {
    return makeError('permission-denied', 'Akses ditolak oleh aturan Firestore.');
  }
  if (code === 'unauthenticated') {
    return makeError('unauthenticated', 'Sesi Anda berakhir. Silakan masuk kembali.');
  }
  if (code === 'not-found') {
    return makeError('not-found', 'Data tidak ditemukan di Firestore.');
  }
  return error;
}

// `options` hanya untuk pengujian (emulator/injeksi konfigurasi); aplikasi
// memanggil createFirebaseStore() tanpa argumen sehingga memakai env Vite.
export function createFirebaseStore(options = {}) {
  const config = options.config || firebaseConfig;
  const useEmulators = options.emulators ?? useFirebaseEmulators;
  const app = initializeApp(config, options.appName);
  const auth = getAuth(app);
  const db = getFirestore(app);

  if (useEmulators) {
    // Port mengikuti firebase.json (emulators.auth = 9099, emulators.firestore = 8080).
    const authUrl = options.authEmulatorUrl || 'http://127.0.0.1:9099';
    connectAuthEmulator(auth, authUrl, { disableWarnings: true });
    connectFirestoreEmulator(db, options.firestoreEmulatorHost || '127.0.0.1', options.firestoreEmulatorPort || 8080);
  }

  const listeners = new Set();
  let current = null;
  let authResolved = false;
  let lastAuthUid = null;
  // Saat signUp, onAuthStateChanged bisa terpicu sebelum ensureUserDoc selesai.
  // Handler menunggu gerbang ini agar tidak membaca dokumen yang belum dibuat
  // (bisa meninggalkan cache SDK yang basi) dan tidak balapan menulis profil.
  let signUpGate = null;
  // Efisiensi kuota Spark: dokumen users/{uid} dibaca sekali per sesi lalu
  // di-cache. Pembacaan & penulisan yang berjalan bersamaan digabung agar
  // onAuthStateChanged dan signIn/signUp tidak menembak Firestore dua kali.
  const profileCache = new Map();
  const profileReads = new Map();
  const profileJobs = new Map();

  const emit = () => {
    for (const cb of listeners) {
      try {
        cb(current);
      } catch (err) {
        console.warn('Auth listener error:', err);
      }
    }
  };

  const runAuth = (start) => {
    if (isOffline()) {
      return Promise.reject(makeError('auth/network-request-failed', OFFLINE_AUTH_MSG));
    }
    return withTimeout(
      Promise.resolve().then(start),
      AUTH_TIMEOUT_MS,
      'auth/timeout',
      TIMEOUT_AUTH_MSG,
    );
  };

  const runFirestore = (start, { write = false, timeoutMs } = {}) => {
    if (isOffline()) {
      return Promise.reject(makeError('unavailable', OFFLINE_DB_MSG));
    }
    const ms = timeoutMs || (write ? WRITE_TIMEOUT_MS : READ_TIMEOUT_MS);
    return withTimeout(
      Promise.resolve().then(start),
      ms,
      'firestore/timeout',
      TIMEOUT_DB_MSG,
    ).catch((error) => {
      throw normalizeFirestoreError(error);
    });
  };

  const assertOwnUid = (uid) => {
    if (!auth.currentUser || auth.currentUser.uid !== uid) {
      throw makeError('permission-denied', 'Akses rakitan ditolak: hanya pemilik akun yang diizinkan.');
    }
  };

  // Baca users/{uid} sekali; hasil: data profil, null bila dokumen belum ada,
  // atau undefined bila gagal (offline/timeout/aturan) — jangan di-cache.
  const readProfile = (uid) => {
    if (profileCache.has(uid)) return Promise.resolve(profileCache.get(uid));
    if (profileReads.has(uid)) return profileReads.get(uid);
    const job = (async () => {
      try {
        // getDocFromServer: selalu tanya server (bukan cache lokal) agar profil
        // yang baru dibuat tidak terbaca kosong tepat setelah login.
        const snap = await withTimeout(
          getDocFromServer(doc(db, 'users', uid)),
          PROFILE_TIMEOUT_MS,
          'firestore/timeout',
          TIMEOUT_DB_MSG,
        );
        if (snap.exists()) {
          const data = snap.data();
          // Cache per uid (dibersihkan saat signOut/ganti akun). Sengaja tidak
          // bergantung pada auth.currentUser karena pada event onAuthStateChanged
          // pertama nilainya bisa belum terisi.
          profileCache.set(uid, data);
          return data;
        }
        return null;
      } catch (err) {
        // Offline / aturan menolak / timeout: tetap lanjut dengan data Auth.
        console.warn('Profil pengguna tidak dapat dibaca:', err?.code || err?.message || err);
        return undefined;
      } finally {
        profileReads.delete(uid);
      }
    })();
    profileReads.set(uid, job);
    return job;
  };

  // Satu penulisan dokumen users/{uid} per uid pada satu waktu (hindari dobel tulis
  // saat signUp dan onAuthStateChanged berjalan bersamaan).
  const ensureUserDoc = (fbUser, name) => {
    const uid = fbUser.uid;
    if (profileCache.has(uid)) return Promise.resolve(profileCache.get(uid));
    if (profileJobs.has(uid)) return profileJobs.get(uid);
    const job = (async () => {
      const fallbackName = fbUser.email ? fbUser.email.split('@')[0] : 'Pengguna';
      const displayName = String(name || fbUser.displayName || fallbackName).trim().slice(0, 80) || 'Pengguna';
      const now = new Date().toISOString();
      const data = {
        displayName,
        email: fbUser.email || '',
        role: 'user',
        createdAt: now,
        updatedAt: now,
      };
      await runFirestore(() => setDoc(doc(db, 'users', uid), clean(data)), { write: true });
      profileCache.set(uid, data);
      return data;
    })().finally(() => profileJobs.delete(uid));
    profileJobs.set(uid, job);
    return job;
  };

  // Pemulihan profil yang tahan race: tepat setelah login/daftar, token Auth
  // untuk Firestore bisa belum tersinkron sehingga baca pertama tampak kosong /
  // tulis pertama ditolak. Coba ulang singkat, baca ulang dulu sebelum menulis.
  const repairJobs = new Map();
  const repairProfile = (fbUser, name) => {
    const uid = fbUser.uid;
    if (repairJobs.has(uid)) return repairJobs.get(uid);
    const job = (async () => {
      for (let attempt = 0; ; attempt += 1) {
        try {
          return await ensureUserDoc(fbUser, name);
        } catch (err) {
          const retryable = err?.code === 'permission-denied' || err?.code === 'unavailable';
          if (!retryable || attempt >= 2) throw err;
          await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
          profileCache.delete(uid);
          const existing = await readProfile(uid);
          if (existing) return existing;
        }
      }
    })().finally(() => repairJobs.delete(uid));
    repairJobs.set(uid, job);
    return job;
  };

  const resolveUser = async (fbUser, { repair = true } = {}) => {
    if (!fbUser) return null;
    let profile = profileCache.get(fbUser.uid) || null;
    const email = fbUser.email || profile?.email || '';
    const name = fbUser.displayName || profile?.displayName || profile?.name || (email ? email.split('@')[0] : 'Pengguna');

    // Saat offline, langsung pakai data Auth (hemat waktu & kuota).
    if (!profile && !isOffline()) {
      const result = await readProfile(fbUser.uid);
      if (result) {
        profile = result;
      } else if (result === null && repair) {
        // Dokumen users/{uid} belum ada (mis. pendaftaran lama/gagal simpan):
        // buat ulang dengan role "user" lewat jalur yang tahan race token Auth.
        try {
          profile = await repairProfile(fbUser, name);
        } catch (err) {
          console.warn('Dokumen profil pengguna gagal dibuat ulang:', err?.code || err?.message || err);
        }
      }
    }

    return publicUser(
      fbUser.uid,
      email,
      name,
      profile?.role,
      profile?.createdAt || toIsoOrUndefined(fbUser.metadata?.creationTime),
    );
  };

  onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      profileCache.clear();
      profileReads.clear();
      lastAuthUid = null;
    } else if (lastAuthUid && lastAuthUid !== fbUser.uid) {
      profileCache.clear();
      profileReads.clear();
    }
    if (fbUser) lastAuthUid = fbUser.uid;
    if (fbUser && signUpGate) {
      try {
        await signUpGate;
      } catch {
        /* lanjutkan; resolveUser akan memulihkan bila perlu */
      }
    }
    try {
      current = await resolveUser(fbUser);
    } catch (err) {
      console.warn('Gagal memulihkan sesi pengguna:', err);
      current = fbUser
        ? publicUser(fbUser.uid, fbUser.email || '', fbUser.displayName || '', 'user')
        : null;
    }
    authResolved = true;
    emit();
  });

  return {
    mode: 'firebase',
    projectId: config.projectId || null,

    onAuthChange(cb) {
      listeners.add(cb);
      if (authResolved) queueMicrotask(() => cb(current));
      return () => listeners.delete(cb);
    },

    async signUp({ name, email, password }) {
      const input = validateSignUpInput({ name, email, password });
      let releaseGate = () => {};
      const gate = new Promise((resolve) => {
        releaseGate = resolve;
      });
      const previousGate = signUpGate;
      signUpGate = gate;
      try {
        const cred = await runAuth(() => createUserWithEmailAndPassword(auth, input.email, input.password));
        let profile = null;
        try {
          await withTimeout(
            updateProfile(cred.user, { displayName: input.name }),
            AUTH_TIMEOUT_MS,
            'auth/timeout',
            TIMEOUT_AUTH_MSG,
          );
          profile = await ensureUserDoc(cred.user, input.name);
        } catch (err) {
          console.warn('Profil awal gagal disimpan:', err?.code || err?.message || err);
          // Pengguna tetap masuk; resolveUser akan mencoba membuat ulang profil saat sesi dipulihkan.
        }
        current = publicUser(cred.user.uid, input.email, input.name, 'user', profile?.createdAt);
        authResolved = true;
        emit();
        return current;
      } finally {
        signUpGate = previousGate;
        releaseGate();
      }
    },

    async signIn(email, password) {
      const input = validateSignInInput(email, password);
      const cred = await runAuth(() => signInWithEmailAndPassword(auth, input.email, input.password));
      // repaired=true: bila dokumen users/{uid} hilang (mis. pendaftaran lama),
      // buat ulang profil ber-role "user" saat login eksplisit.
      const user = await resolveUser(cred.user, { repair: true });
      current = user;
      authResolved = true;
      emit();
      return user;
    },

    async signOut() {
      await runAuth(() => fbSignOut(auth));
      profileCache.clear();
      profileReads.clear();
      lastAuthUid = null;
      current = null;
      emit();
    },

    async requestPasswordReset(email) {
      const cleanEmail = validateEmail(email);
      await runAuth(() => sendPasswordResetEmail(auth, cleanEmail));
      return { simulated: false };
    },

    async listProducts() {
      const snap = await runFirestore(() => getDocs(collection(db, 'products')));
      return snap.docs.map((d) => productFromFirestore(d.data(), d.id));
    },

    async saveProduct(product) {
      const { id: rawId, ...rest } = clean(product || {});
      const id = String(rawId || rest.sku || '').trim();
      const now = new Date().toISOString();
      const payload = validateProductPayload({ ...rest, updatedAt: now });
      if (!id || payload.sku !== id) {
        throw makeError('invalid-argument', 'SKU komponen harus sama dengan ID dokumen.');
      }
      await runFirestore(() => setDoc(doc(db, 'products', id), productToFirestore(payload)), { write: true });
      return { ...payload, id };
    },

    async deleteProduct(id) {
      if (!id) throw makeError('invalid-argument', 'ID komponen belum diisi.');
      await runFirestore(() => deleteDoc(doc(db, 'products', String(id))), { write: true });
    },

    async importProducts(items) {
      if (!Array.isArray(items) || !items.length) return 0;
      const now = new Date().toISOString();
      const prepared = items.map((item) => {
        const { id: rawId, ...rest } = clean(item || {});
        const id = String(rawId || rest.sku || '').trim();
        const payload = validateProductPayload({ ...rest, updatedAt: now });
        if (!id || payload.sku !== id) {
          throw makeError('invalid-argument', 'SKU komponen harus sama dengan ID dokumen.');
        }
        return { id, payload };
      });

      // Batch ≤ 450 operasi agar tidak melampaui batas Firestore (500).
      for (let offset = 0; offset < prepared.length; offset += MAX_BATCH_OPS) {
        const chunk = prepared.slice(offset, offset + MAX_BATCH_OPS);
        await runFirestore(
          () => {
            const batch = writeBatch(db);
            for (const { id, payload } of chunk) {
              batch.set(doc(db, 'products', id), productToFirestore(payload));
            }
            return batch.commit();
          },
          { write: true, timeoutMs: BATCH_TIMEOUT_MS },
        );
      }
      return prepared.length;
    },

    async listBuilds(uid) {
      assertOwnUid(uid);
      const q = query(collection(db, 'builds'), where('uid', '==', uid));
      const snap = await runFirestore(() => getDocs(q));
      return snap.docs
        .map((d) => ({ ...d.data(), id: d.id }))
        .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    },

    async saveBuild(uid, build) {
      assertOwnUid(uid);
      const fields = validateBuildFields(build);
      const now = new Date().toISOString();
      if (build.id) {
        const id = String(build.id);
        const data = clean({ ...fields, uid, updatedAt: now });
        // updateDoc tidak menyentuh createdAt / orderedAt lama; rules mengunci uid & createdAt.
        await runFirestore(() => updateDoc(doc(db, 'builds', id), data), { write: true });
        // Baca ulang agar bentuk kembalian setara Mode Demo: createdAt dan
        // orderedAt lama yang tidak dikirim tetap ada di hasil.
        const ref = doc(db, 'builds', id);
        const snap = await runFirestore(() => getDoc(ref));
        return { ...(snap.data() || data), id };
      }
      const data = clean({ ...fields, uid, createdAt: now, updatedAt: now });
      const ref = await runFirestore(() => addDoc(collection(db, 'builds'), data), { write: true });
      return { ...data, id: ref.id };
    },

    async deleteBuild(id) {
      if (!id) throw makeError('invalid-argument', 'ID rakitan belum diisi.');
      await runFirestore(() => deleteDoc(doc(db, 'builds', String(id))), { write: true });
    },
  };
}
