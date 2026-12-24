// Kerangka bersama: header, footer, bilah navigasi seluler, dan ikon SVG.
import { esc, initials } from '../lib/html.js';

const LOGO_SVG = `
<svg viewBox="0 0 28 28" width="28" height="28" fill="none" aria-hidden="true">
  <rect x="2" y="2" width="24" height="24" rx="7" stroke="currentColor" stroke-width="1.6" />
  <path d="M8 19V9h6.2a3.4 3.4 0 0 1 1.1 6.6L18.8 19h-3l-2.7-3H10.7v3H8Zm2.7-5.3h3.1a1.2 1.2 0 0 0 0-2.4h-3.1v2.4Z" fill="currentColor" />
  <circle cx="21.4" cy="8.6" r="1.6" fill="var(--accent)" />
</svg>`;

export const ICONS = {
  logout: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M8 4H4.8A1.8 1.8 0 0 0 3 5.8v8.4A1.8 1.8 0 0 0 4.8 16H8m4.5-3 3-3-3-3m3 3H7.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowRight: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  search: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="5.6" stroke="currentColor" stroke-width="1.6"/><path d="m13.4 13.4 3.4 3.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  close: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  lock: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><rect x="4" y="8.5" width="12" height="8.5" rx="2.2" stroke="currentColor" stroke-width="1.6"/><path d="M6.8 8.5V6.4a3.2 3.2 0 0 1 6.4 0v2.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="10" cy="12.8" r="1.2" fill="currentColor"/></svg>`,
  plus: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  edit: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="m4 16 .9-3.6L13.6 3.7a1.7 1.7 0 0 1 2.4 0l.3.3a1.7 1.7 0 0 1 0 2.4L7.6 15.1 4 16Zm8.4-11.2 2.8 2.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  trash: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M4 6h12M8 6V4.6c0-.6.4-1 1-1h2c.6 0 1 .4 1 1V6m2.2 0-.6 9.2a1.6 1.6 0 0 1-1.6 1.5H7a1.6 1.6 0 0 1-1.6-1.5L4.8 6M8.4 9v4.6m3.2-4.6v4.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  check: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="m4.5 10.4 3.4 3.4 7.6-7.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  alert: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M10 3.6 2.9 15.8h14.2L10 3.6Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 8.2v3.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="10" cy="13.8" r="0.9" fill="currentColor"/></svg>`,
  sparkle: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M10 2.8c.5 3.8 1.9 5.2 5.7 5.7-3.8.5-5.2 1.9-5.7 5.7-.5-3.8-1.9-5.2-5.7-5.7 3.8-.5 5.2-1.9 5.7-5.7Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M15.4 13.2c.2 1.5.8 2.1 2.3 2.3-1.5.2-2.1.8-2.3 2.3-.2-1.5-.8-2.1-2.3-2.3 1.5-.2 2.1-.8 2.3-2.3Z" fill="currentColor"/></svg>`,
  home: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><path d="M3.5 9.2 10 3.6l6.5 5.6v6.3a1 1 0 0 1-1 1h-3.7v-4.3H8.2v4.3H4.5a1 1 0 0 1-1-1V9.2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  chip: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><rect x="6" y="6" width="8" height="8" rx="1.6" stroke="currentColor" stroke-width="1.5"/><path d="M8.5 3v3M11.5 3v3M8.5 14v3M11.5 14v3M3 8.5h3M3 11.5h3M14 8.5h3M14 11.5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  grid: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><rect x="3.5" y="3.5" width="5.2" height="5.2" rx="1.2" stroke="currentColor" stroke-width="1.5"/><rect x="11.3" y="3.5" width="5.2" height="5.2" rx="1.2" stroke="currentColor" stroke-width="1.5"/><rect x="3.5" y="11.3" width="5.2" height="5.2" rx="1.2" stroke="currentColor" stroke-width="1.5"/><rect x="11.3" y="11.3" width="5.2" height="5.2" rx="1.2" stroke="currentColor" stroke-width="1.5"/></svg>`,
  user: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><circle cx="10" cy="6.8" r="3.1" stroke="currentColor" stroke-width="1.5"/><path d="M4 16.4c.7-2.7 3-4.1 6-4.1s5.3 1.4 6 4.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  save: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M4 4.6A1.6 1.6 0 0 1 5.6 3h7.2l3.2 3.2v9.2A1.6 1.6 0 0 1 14.4 17H5.6A1.6 1.6 0 0 1 4 15.4V4.6Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 3v4h5V3M7 17v-4.6h6V17" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  reset: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M4 10a6 6 0 1 0 1.8-4.3M4 4.2v3.6h3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M16 10H5m4.5-4.5L5 10l4.5 4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

export function brandMarkup() {
  return `<a class="brand" href="/" data-nav aria-label="rakit.core — beranda">
    <span class="brand-mark">${LOGO_SVG}</span>
    <span class="brand-word">rakit<span class="brand-dot">.</span>core</span>
  </a>`;
}

/** Isi dalam <header class="site-header" id="site-header">. */
export function headerMarkup({ active = '', user = null, mode = 'demo' } = {}) {
  const isAdmin = user?.role === 'admin';
  const buildHref = user ? '/rakit' : '/masuk?next=%2Frakit';
  const navLink = (href, label, key, extra = '') =>
    `<a href="${href}" data-nav class="${active === key ? 'is-current' : ''}" ${extra}>${label}</a>`;

  const nav = `
    <nav class="site-nav" aria-label="Navigasi utama">
      ${navLink('/', 'Beranda', 'beranda')}
      ${navLink('/#koleksi', 'Koleksi', 'koleksi', 'data-scroll-to="koleksi"')}
      ${navLink(buildHref, 'Rakit PC', 'rakit')}
      ${isAdmin ? navLink('/admin', 'Admin', 'admin') : ''}
    </nav>`;

  const tools = user
    ? `
      ${mode === 'demo' ? '<span class="mode-badge" title="Data tersimpan di localStorage peramban ini">Demo</span>' : ''}
      <div class="user-chip" title="${esc(user.email)}">
        <span class="user-avatar" aria-hidden="true">${esc(initials(user.name))}</span>
        <span class="user-meta">
          <span class="user-name">${esc(user.name)}</span>
          <span class="user-role">${isAdmin ? 'Admin studio' : 'Perakit'}</span>
        </span>
      </div>
      <button type="button" class="btn btn-ghost btn-sm btn-logout" data-logout aria-label="Keluar dari akun">${ICONS.logout}<span class="btn-label">Keluar</span></button>`
    : `
      ${mode === 'demo' ? '<span class="mode-badge" title="Masih memakai penyimpanan lokal peramban (Mode Demo)">Demo</span>' : ''}
      <a class="btn btn-ghost btn-sm" href="/masuk" data-nav>Masuk</a>
      <a class="btn btn-primary btn-sm" href="/masuk?mode=daftar" data-nav>Daftar</a>`;

  return `
    <div class="shell header-inner">
      ${brandMarkup()}
      ${nav}
      <div class="header-tools">${tools}</div>
    </div>`;
}

/** Bilah navigasi bawah untuk layar sempit (<= 860px). */
export function mobileBarMarkup({ active = '', user = null } = {}) {
  if (active === 'auth') return '';
  const isAdmin = user?.role === 'admin';
  const item = (href, label, icon, key, extra = '') => `
    <a href="${href}" data-nav class="mobile-bar-item${active === key ? ' is-current' : ''}" ${extra}>
      ${icon}<span>${label}</span>
    </a>`;
  return `
    ${item('/', 'Beranda', ICONS.home, 'beranda')}
    ${item(user ? '/rakit' : '/masuk?next=%2Frakit', 'Rakit PC', ICONS.chip, 'rakit')}
    ${isAdmin ? item('/admin', 'Admin', ICONS.grid, 'admin') : ''}
    ${
      user
        ? `<button type="button" class="mobile-bar-item" data-logout>${ICONS.logout}<span>Keluar</span></button>`
        : item('/masuk', 'Masuk', ICONS.user, 'auth')
    }`;
}

export function footerMarkup({ compact = false } = {}) {
  return `
  <div class="shell footer-inner">
    <div class="footer-brand">
      <span class="brand-word">rakit<span class="brand-dot">.</span>core</span>
      <p>Komponen presisi untuk ruang kerja yang tenang.</p>
    </div>
    <div class="footer-meta">
      <p>Jam konsultasi studio: Senin–Sabtu, 10.00–19.00 WIB</p>
      <p>${
        compact
          ? 'Rakitan Anda tersimpan di akun Anda. Model 3D bersifat ilustratif dan dibuat secara prosedural.'
          : 'Pemesanan di halaman ini adalah simulasi. Tidak ada pembayaran yang diproses. Model 3D bersifat ilustratif dan dibuat secara prosedural — bukan CAD resmi pabrikan.'
      }</p>
    </div>
  </div>`;
}
