// Memilih backend: Firebase (bila env terisi) atau Mode Demo (localStorage).

import { isFirebaseConfigured } from './firebase-config.js';

export async function createStore() {
  if (isFirebaseConfigured) {
    const { createFirebaseStore } = await import('./store-firebase.js');
    return createFirebaseStore();
  }
  const { createDemoStore } = await import('./store-demo.js');
  return createDemoStore();
}

export { isFirebaseConfigured };
