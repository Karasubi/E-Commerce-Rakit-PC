// Store Firebase — Auth (email/password) + Cloud Firestore.
// Semua operasi berjalan di sisi klien; keamanan dijaga lewat firestore.rules.

import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { firebaseConfig } from './firebase-config.js';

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

function publicUser(uid, email, name, role) {
  return { uid, email, name: name || (email ? email.split('@')[0] : 'Pengguna'), role: role === 'admin' ? 'admin' : 'user' };
}

export function createFirebaseStore() {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  const listeners = new Set();
  let current = null;
  let authResolved = false;

  const emit = () => {
    for (const cb of listeners) {
      try {
        cb(current);
      } catch (err) {
        console.warn('Auth listener error:', err);
      }
    }
  };

  const resolveUser = async (fbUser) => {
    if (!fbUser) return null;
    let profile = null;
    try {
      const snap = await getDoc(doc(db, 'users', fbUser.uid));
      if (snap.exists()) profile = snap.data();
    } catch (err) {
      console.warn('Profil pengguna tidak dapat dibaca:', err);
    }
    return publicUser(
      fbUser.uid,
      fbUser.email || profile?.email || '',
      fbUser.displayName || profile?.displayName || profile?.name || '',
      profile?.role,
    );
  };

  onAuthStateChanged(auth, async (fbUser) => {
    current = await resolveUser(fbUser);
    authResolved = true;
    emit();
  });

  const ensureUserDoc = async (fbUser, name) => {
    const ref = doc(db, 'users', fbUser.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, clean({
        displayName: name,
        email: fbUser.email || '',
        role: 'user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
    }
  };

  return {
    mode: 'firebase',
    projectId: firebaseConfig.projectId || null,

    onAuthChange(cb) {
      listeners.add(cb);
      if (authResolved) queueMicrotask(() => cb(current));
      return () => listeners.delete(cb);
    },

    async signUp({ name, email, password }) {
      const cleanName = String(name || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanName) {
        const err = new Error('Nama belum diisi.');
        err.code = 'auth/invalid-name';
        throw err;
      }
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      try {
        await updateProfile(cred.user, { displayName: cleanName });
        await ensureUserDoc(cred.user, cleanName);
      } catch (err) {
        console.warn('Profil awal gagal disimpan:', err);
      }
      current = publicUser(cred.user.uid, cleanEmail, cleanName, 'user');
      authResolved = true;
      emit();
      return current;
    },

    async signIn(email, password) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const user = await resolveUser(cred.user);
      current = user;
      authResolved = true;
      emit();
      return user;
    },

    async signOut() {
      await fbSignOut(auth);
      current = null;
      emit();
    },

    async listProducts() {
      const snap = await getDocs(collection(db, 'products'));
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    },

    async saveProduct(product) {
      const { id, ...data } = clean(product);
      await setDoc(doc(db, 'products', id), clean({ ...data, updatedAt: new Date().toISOString() }));
      return { ...data, id };
    },

    async deleteProduct(id) {
      await deleteDoc(doc(db, 'products', id));
    },

    async importProducts(items) {
      // Batch dibatasi 500 operasi; katalog kita jauh di bawah itu.
      const batch = writeBatch(db);
      for (const item of items) {
        const { id, ...data } = clean(item);
        batch.set(doc(db, 'products', id), clean({ ...data, updatedAt: new Date().toISOString() }));
      }
      await batch.commit();
      return items.length;
    },

    async listBuilds(uid) {
      const q = query(collection(db, 'builds'), where('uid', '==', uid));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ ...d.data(), id: d.id }))
        .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    },

    async saveBuild(uid, build) {
      const now = new Date().toISOString();
      const data = clean({ ...build, uid, updatedAt: now });
      if (build.id) {
        const ref = doc(db, 'builds', build.id);
        const { id, ...rest } = data;
        await updateDoc(ref, clean(rest));
        return { ...build, ...rest, id: build.id };
      }
      const { id, ...rest } = data;
      const ref = await addDoc(collection(db, 'builds'), { ...rest, createdAt: now });
      return { ...rest, id: ref.id, createdAt: now };
    },

    async deleteBuild(id) {
      await deleteDoc(doc(db, 'builds', id));
    },
  };
}
