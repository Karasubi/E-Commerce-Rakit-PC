// Titik masuk aplikasi rakit.core: memilih store (Firebase / Demo), memantau
// sesi, lalu merender halaman sesuai rute (/ , /masuk , /rakit , /admin).

import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import '@fontsource-variable/geist-mono';
import './style.css';
import './app.css';

import { SEED_PRODUCTS } from './data/products.js';
import { createStore } from './lib/store.js';
import { bindLinkInterception, currentLocation, navigate, resolveRoute, safeNext } from './router.js';
import { headerMarkup, mobileBarMarkup } from './ui/chrome.js';
import { closeActiveModal } from './ui/modal.js';
import { createAdminView } from './views/admin.js';
import { createAuthView } from './views/auth.js';
import { createBuilderView } from './views/builder.js';
import { createLandingView } from './views/landing.js';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const AUTH_TIMEOUT_MS = 8000;

const ROUTES = {
  landing: {
    active: 'beranda',
    title: 'rakit.core — Komponen presisi untuk ruang kerja yang tenang',
    create: createLandingView,
  },
  auth: {
    active: 'auth',
    title: 'Masuk & Daftar — rakit.core',
    create: createAuthView,
  },
  builder: {
    active: 'rakit',
    title: 'Builder 3D — rakit.core',
    create: createBuilderView,
  },
  admin: {
    active: 'admin',
    title: 'Admin Studio — rakit.core',
    create: createAdminView,
  },
};

const appEl = document.getElementById('app');
const headerEl = document.getElementById('site-header');
const viewHost = document.getElementById('view');
const mobileEl = document.getElementById('mobile-bar');
const toastEl = document.getElementById('toast');

let store = null;
let user = null;
let authResolved = false;
let mounted = null; // { name, key, view }
let toastTimer = 0;

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */
function showToast(message, ms = 2800) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), ms);
}

/* ------------------------------------------------------------------ */
/* Katalog bersama                                                     */
/* ------------------------------------------------------------------ */
// Firestore bisa saja tidak kunjung menjawab (proyek salah, offline, atau
// aturan jaringan). Batasi waktu tunggu agar boot tidak menggantung di splash.
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Waktu permintaan katalog habis.')), ms);
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function refreshProducts() {
  let list = [];
  let fallback = false;

  if (store.mode === 'firebase') {
    try {
      const rows = await withTimeout(store.listProducts(), 6000);
      list = Array.isArray(rows) ? rows : [];
      if (!list.length) {
        list = structuredClone(SEED_PRODUCTS);
        fallback = true;
      }
    } catch (error) {
      console.warn('Katalog Firestore gagal dimuat:', error);
      list = structuredClone(SEED_PRODUCTS);
      fallback = true;
    }
  } else {
    try {
      const rows = await store.listProducts();
      list = Array.isArray(rows) ? rows : [];
    } catch (error) {
      console.warn('Katalog lokal gagal dimuat:', error);
      list = structuredClone(SEED_PRODUCTS);
      fallback = true;
    }
  }

  ctx.products = list;
  ctx.catalogFallback = fallback;
  return list;
}

const ctx = {
  store: null,
  user: null,
  products: [],
  catalogFallback: false,
  showToast,
  refreshProducts,
};

/* ------------------------------------------------------------------ */
/* Chrome (header + bilah seluler)                                     */
/* ------------------------------------------------------------------ */
function renderChrome(active) {
  if (headerEl) headerEl.innerHTML = headerMarkup({ active, user, mode: store.mode });
  if (mobileEl) {
    const markup = mobileBarMarkup({ active, user });
    mobileEl.innerHTML = markup;
    mobileEl.hidden = !markup;
  }
}

/* ------------------------------------------------------------------ */
/* Navigasi & render rute                                              */
/* ------------------------------------------------------------------ */
function scrollToHash(hash, { smooth = false } = {}) {
  if (!hash) return false;
  let id = hash.replace(/^#/, '');
  try {
    id = decodeURIComponent(id);
  } catch {
    /* biarkan apa adanya */
  }
  if (!id) return false;
  const target = document.getElementById(id);
  if (!target) return false;
  target.scrollIntoView({ behavior: smooth && !REDUCED ? 'smooth' : 'auto', block: 'start' });
  return true;
}

function routeKey(loc) {
  const qs = loc.query.toString();
  return qs ? `${loc.path}?${qs}` : loc.path;
}

/** @returns {boolean} false bila rute dialihkan (guard). */
function guardRoute(name, loc) {
  if ((name === 'builder' || name === 'admin') && !user) {
    navigate(`/masuk?next=${encodeURIComponent(loc.path)}`, { replace: true });
    return false;
  }
  if (name === 'auth' && user) {
    navigate(safeNext(loc.query.get('next'), '/rakit'), { replace: true });
    return false;
  }
  return true;
}

function unmountView() {
  closeActiveModal();
  if (mounted) {
    try {
      mounted.view.destroy();
    } catch (error) {
      console.warn('Gagal membersihkan halaman sebelumnya:', error);
    }
    mounted = null;
  }
  if (appEl) appEl.inert = false;
  document.body.classList.remove('is-locked');
  if (viewHost) viewHost.innerHTML = '';
}

function handleRoute() {
  if (!store || !authResolved) return;
  const loc = currentLocation();
  const found = resolveRoute(loc.path);

  if (found.name === 'not-found') {
    navigate('/', { replace: true });
    return;
  }
  if (!guardRoute(found.name, loc)) return;

  const key = routeKey(loc);

  // Rute yang sama (mis. hanya hash / klik "Koleksi"): jangan render ulang.
  if (mounted && mounted.name === found.name && mounted.key === key) {
    if (loc.hash) scrollToHash(loc.hash, { smooth: true });
    return;
  }

  unmountView();

  const meta = ROUTES[found.name];
  document.title = meta.title;
  renderChrome(meta.active);

  const view = meta.create(ctx);
  mounted = { name: found.name, key, view };

  try {
    view.render(viewHost, { query: loc.query, hash: loc.hash });
  } catch (error) {
    console.error('Halaman gagal dirender:', error);
    unmountView();
    viewHost.innerHTML = `
      <main id="app-main" class="page-main">
        <div class="shell">
          <div class="empty-state">
            <p class="empty-title">Halaman gagal dimuat.</p>
            <p class="empty-note">Muat ulang peramban untuk mencoba lagi. Bila masalah berlanjut, periksa konsol pengembang.</p>
            <button type="button" class="btn btn-ghost" data-reload-page>Muat ulang</button>
          </div>
        </div>
      </main>`;
    bindReload();
    return;
  }

  const main = viewHost?.querySelector('#app-main');
  main?.setAttribute('tabindex', '-1');

  if (loc.hash) {
    // Tunggu satu frame agar tata letak halaman baru siap sebelum menggulir.
    requestAnimationFrame(() => {
      if (!scrollToHash(loc.hash)) window.scrollTo(0, 0);
    });
  } else {
    window.scrollTo(0, 0);
  }
}

/* ------------------------------------------------------------------ */
/* Perubahan sesi                                                      */
/* ------------------------------------------------------------------ */
function handleAuthChange(nextUser) {
  const was = user;
  user = nextUser || null;
  ctx.user = user;
  authResolved = true;

  const loc = currentLocation();
  const found = resolveRoute(loc.path);

  // Pengguna keluar saat berada di halaman terlindungi → kembali ke formulir masuk.
  if (!user && (found.name === 'builder' || found.name === 'admin')) {
    closeActiveModal();
    navigate(`/masuk?next=${encodeURIComponent(loc.path)}`, { replace: true });
    if (was) showToast('Sesi berakhir. Silakan masuk kembali.');
    return;
  }

  if (found.name === 'not-found') return;

  // Di halaman masuk: pengguna yang berhasil masuk langsung diarahkan ke Builder.
  if (found.name === 'auth' && user) {
    navigate(safeNext(loc.query.get('next'), '/rakit'), { replace: true });
    return;
  }

  const meta = ROUTES[found.name];
  if (meta) renderChrome(meta.active);
  mounted?.view.onAuthChange?.(user);
}

async function doLogout(trigger) {
  if (!store || trigger?.dataset?.busy === '1') return;
  if (trigger) trigger.dataset.busy = '1';
  const wasProtected = mounted?.name === 'builder' || mounted?.name === 'admin';
  try {
    await store.signOut();
    if (!wasProtected) showToast('Anda telah keluar dari akun.');
  } catch (error) {
    console.warn('Gagal keluar:', error);
    showToast('Gagal keluar dari akun. Coba lagi.');
  } finally {
    if (trigger) delete trigger.dataset.busy;
  }
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */
function bindReload() {
  viewHost?.querySelector('[data-reload-page]')?.addEventListener('click', () => window.location.reload());
}

function renderBootError(error) {
  if (viewHost) {
    viewHost.innerHTML = `
      <main id="app-main" class="page-main">
        <div class="shell">
          <div class="empty-state">
            <p class="empty-title">Aplikasi gagal disiapkan.</p>
            <p class="empty-note">${String(error?.message || error || 'Kesalahan tidak diketahui.')}</p>
            <button type="button" class="btn btn-ghost" data-reload-page>Muat ulang</button>
          </div>
        </div>
      </main>`;
    bindReload();
  }
}

async function boot() {
  bindLinkInterception();

  document.addEventListener('click', (event) => {
    const btn = event.target instanceof Element ? event.target.closest('[data-logout]') : null;
    if (!btn) return;
    event.preventDefault();
    doLogout(btn);
  });

  window.addEventListener('popstate', handleRoute);

  try {
    store = await createStore();
  } catch (error) {
    console.error('Gagal menyiapkan penyimpanan:', error);
    renderBootError(error);
    return;
  }
  ctx.store = store;
  await refreshProducts();

  // Tunggu status autentikasi pertama sebelum menentukan guard rute.
  await new Promise((resolve) => {
    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      console.warn('Status autentikasi belum tersedia setelah batas waktu — lanjut sebagai tamu.');
      resolve();
    }, AUTH_TIMEOUT_MS);

    store.onAuthChange((nextUser) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        user = nextUser || null;
        ctx.user = user;
        authResolved = true;
        resolve();
        return;
      }
      handleAuthChange(nextUser);
    });
  });

  authResolved = true;
  ctx.user = user;
  handleRoute();
}

boot();
