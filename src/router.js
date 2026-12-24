// Router History API ringan untuk SPA rakit.core.
// Rute berbasis path bersih: /, /masuk, /rakit, /admin.

const ROUTES = [
  { path: '/', view: 'landing' },
  { path: '/masuk', view: 'auth' },
  { path: '/rakit', view: 'builder' },
  { path: '/admin', view: 'admin' },
];

export function currentLocation() {
  const url = new URL(window.location.href);
  return {
    path: url.pathname.replace(/\/+$/, '') || '/',
    query: url.searchParams,
    hash: url.hash || '',
    href: url.pathname + url.search + url.hash,
  };
}

/** @returns {{name:string}} */
export function resolveRoute(path) {
  const found = ROUTES.find((r) => r.path === path);
  return { name: found ? found.view : 'not-found' };
}

/** Navigasi programatik (pushState atau replaceState). */
export function navigate(to, { replace = false } = {}) {
  const url = new URL(to, window.location.origin);
  const next = url.pathname + url.search + url.hash;
  const now = window.location.pathname + window.location.search + window.location.hash;
  if (url.origin !== window.location.origin) {
    window.location.href = url.href;
    return;
  }
  if (next === now) {
    window.dispatchEvent(new PopStateEvent('popstate'));
    return;
  }
  if (replace) window.history.replaceState(null, '', next);
  else window.history.pushState(null, '', next);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** Ganti query string tanpa menambah riwayat (mis. mode form masuk/daftar). */
export function replaceQuery(path, params) {
  const qs = params.toString();
  window.history.replaceState(null, '', qs ? `${path}?${qs}` : path);
}

/** Validasi tujuan redirect internal agar tidak menjadi open redirect. */
export function safeNext(raw, fallback = '/rakit') {
  if (!raw) return fallback;
  const value = String(raw);
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('://') || value.includes('\\')) return fallback;
  return value;
}

/** Intersepsi klik tautan internal [data-nav] / same-origin agar memakai SPA router. */
export function bindLinkInterception() {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest?.('a[href]');
    if (!anchor) return;
    if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
    const href = anchor.getAttribute('href') || '';
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    event.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  });
}
