// Konfigurasi Firebase dibaca dari environment Vite (.env.local).
// Tanpa kunci ini aplikasi berjalan dalam Mode Demo (localStorage).
// VITE_FIREBASE_USE_EMULATOR=true mengarahkan Auth & Firestore ke Firebase
// Emulator Suite di localhost (lihat README bagian "Emulator lokal").

const env = import.meta.env || {};

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
};

export const useFirebaseEmulators =
  String(env.VITE_FIREBASE_USE_EMULATOR || '').trim().toLowerCase() === 'true';

export const isFirebaseConfigured = useFirebaseEmulators
  ? Boolean(firebaseConfig.projectId)
  : Boolean(
      firebaseConfig.apiKey &&
        firebaseConfig.authDomain &&
        firebaseConfig.projectId &&
        firebaseConfig.appId,
    );

export const firebaseProjectId = firebaseConfig.projectId;
