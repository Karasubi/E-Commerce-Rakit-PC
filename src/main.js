import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import '@fontsource-variable/geist-mono';
import './style.css';

import { CATEGORIES, PRODUCTS, formatRp } from './data/products.js';
import { renderHardwareSVG } from './lib/fallback-svg.js';
import { computePower } from './lib/power.js';
import { MODE_CONFIG, Viewer3D, renderThumbnails } from './lib/viewer.js';

const $ = (id) => document.getElementById(id);
const bySku = new Map(PRODUCTS.map((p) => [p.sku, p]));
const CART_KEY = 'rakit.core.cart.v1';
const MAX_QTY = 9;

const MODE_NOTES = {
  assembly: 'Tampilan rakitan utuh',
  exploded: 'Lapisan terbuka dengan label bagian',
  xray: 'Sasis transparan, isi terlihat',
};

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = reducedQuery.matches;

const state = {
  query: '',
  category: 'Semua',
  sort: 'default',
  cart: loadCart(),
  thumbs: {},
  inspectorOpen: false,
  inspectorSku: null,
  inspectorTrigger: null,
  inspectorQty: 1,
  cartOpen: false,
  cartTrigger: null,
};

let heroViewer = null;
let inspectorViewer = null;
let webglBlocked = false;
let toastTimer = 0;

/* ------------------------------------------------------------------ */
/* Cart state                                                           */
/* ------------------------------------------------------------------ */
function loadCart() {
  const map = new Map();
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (Array.isArray(raw)) {
      for (const entry of raw) {
        const sku = entry?.sku;
        const qty = Math.min(MAX_QTY, Math.max(1, Math.trunc(Number(entry?.qty) || 0)));
        if (bySku.has(sku) && qty > 0) map.set(sku, qty);
      }
    }
  } catch {
    /* storage unavailable — keep an empty cart */
  }
  return map;
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify([...state.cart.entries()].map(([sku, qty]) => ({ sku, qty }))));
  } catch {
    /* storage unavailable — cart stays in memory */
  }
}

function cartLines() {
  return [...state.cart.entries()]
    .filter(([sku]) => bySku.has(sku))
    .map(([sku, qty]) => ({ product: bySku.get(sku), qty }));
}

/* ------------------------------------------------------------------ */
/* Toast                                                                */
/* ------------------------------------------------------------------ */
function showToast(message, ms = 2600) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), ms);
}

/* ------------------------------------------------------------------ */
/* Thumbnails                                                           */
/* ------------------------------------------------------------------ */
function thumbMarkup(product) {
  const src = state.thumbs[product.sku] || '';
  const img = src
    ? `<img class="is-thumb" src="${src}" alt="" data-thumb-sku="${product.sku}" />`
    : `<img alt="" data-thumb-sku="${product.sku}" hidden />`;
  return `${img}<span class="thumb-fallback" data-fallback-sku="${product.sku}">${renderHardwareSVG(product.model)}</span>`;
}

function applyThumbs() {
  document.querySelectorAll('img[data-thumb-sku]').forEach((img) => {
    const src = state.thumbs[img.dataset.thumbSku];
    if (!src) return;
    const reveal = () => {
      img.hidden = false;
      img.classList.add('is-thumb');
      const fallback = img.parentElement?.querySelector('[data-fallback-sku]');
      if (fallback) fallback.hidden = true;
    };
    img.onload = reveal;
    if (img.getAttribute('src') !== src) img.src = src;
    if (img.complete && img.naturalWidth > 0) reveal();
  });
}

async function scheduleThumbnails() {
  if (webglBlocked) return;
  const run = async () => {
    try {
      if (document.fonts?.ready) await document.fonts.ready;
    } catch {
      /* keep system fallback fonts for decals */
    }
    await new Promise((resolve) => setTimeout(resolve, 80));
    if (webglBlocked) return;
    const thumbs = await renderThumbnails(PRODUCTS);
    if (thumbs && Object.keys(thumbs).length) {
      state.thumbs = thumbs;
      applyThumbs();
    }
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 900 });
  else setTimeout(run, 220);
}

/* ------------------------------------------------------------------ */
/* Catalog                                                              */
/* ------------------------------------------------------------------ */
const categoryCounts = (() => {
  const counts = new Map(CATEGORIES.map((c) => [c, 0]));
  for (const p of PRODUCTS) {
    counts.set(p.category, (counts.get(p.category) || 0) + 1);
    counts.set('Semua', counts.get('Semua') + 1);
  }
  return counts;
})();

function visibleProducts() {
  const tokens = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let list = PRODUCTS.filter((p) => {
    if (state.category !== 'Semua' && p.category !== state.category) return false;
    if (!tokens.length) return true;
    const haystack = `${p.name} ${p.sku} ${p.category} ${p.brief} ${p.desc} ${p.specs.flat().join(' ')}`.toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  });
  const sorters = {
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    'tdp-desc': (a, b) => b.tdp - a.tdp,
  };
  if (sorters[state.sort]) list = [...list].sort(sorters[state.sort]);
  return list;
}

function renderPills() {
  $('category-pills').innerHTML = CATEGORIES.map((cat) => {
    const on = state.category === cat;
    return `<button type="button" class="pill${on ? ' is-active' : ''}" data-category="${esc(cat)}" aria-pressed="${on}">${esc(cat)}<span class="pill-count" aria-hidden="true">${categoryCounts.get(cat) || 0}</span></button>`;
  }).join('');
}

function cardMarkup(product, index) {
  const name = esc(product.name);
  const sku = product.sku;
  const delay = Math.min(index, 5) * 45;
  return `
    <article class="product-card" style="animation-delay:${delay}ms" aria-labelledby="card-title-${sku}">
      <div class="card-media">
        ${thumbMarkup(product)}
        <button type="button" class="card-open" data-inspect="${sku}" tabindex="-1" aria-hidden="true">
          <span class="card-cta-hint">Putar di bay 3D
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true"><path d="M3 8h9m-3.5-3.5L12 8l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
        </button>
      </div>
      <div class="card-body">
        <div class="card-meta">
          <span class="card-cat">${esc(product.category)}</span>
          <span class="card-sku">${sku}</span>
        </div>
        <h3 class="card-title" id="card-title-${sku}">
          <button type="button" data-inspect="${sku}">${name}</button>
        </h3>
        <p class="card-brief">${esc(product.brief)}</p>
        <div class="card-foot">
          <p class="card-price">${formatRp(product.price)}</p>
          <div class="card-actions">
            <button type="button" class="card-btn card-btn-ghost" data-inspect="${sku}" aria-label="Detail 3D ${name}">Detail 3D</button>
            <button type="button" class="card-btn card-btn-solid" data-add="${sku}">+ Keranjang<span class="visually-hidden"> — tambah ${name} ke rakitan</span></button>
          </div>
        </div>
      </div>
    </article>`;
}

function renderCatalog() {
  const list = visibleProducts();
  const total = PRODUCTS.length;
  const grid = $('product-grid');
  grid.innerHTML = list.map(cardMarkup).join('');
  grid.hidden = list.length === 0;
  $('empty-state').hidden = list.length !== 0;
  $('collection-count').textContent = `Menampilkan ${list.length} dari ${total} komponen`;
  applyThumbs();
  // keep the pressed state of category pills in sync even if rendered earlier
  $('category-pills').querySelectorAll('[data-category]').forEach((btn) => {
    const on = btn.dataset.category === state.category;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

function resetFilters() {
  state.query = '';
  state.category = 'Semua';
  state.sort = 'default';
  document.querySelectorAll('[data-search]').forEach((input) => {
    input.value = '';
  });
  $('sort').value = 'default';
  renderPills();
  renderCatalog();
  const first = $('category-pills').querySelector('[data-category]');
  first?.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ */
/* Cart drawer                                                          */
/* ------------------------------------------------------------------ */
function cartLineMarkup(line) {
  const p = line.product;
  const name = esc(p.name);
  const thumbInner = state.thumbs[p.sku]
    ? `<img class="is-thumb" src="${state.thumbs[p.sku]}" alt="" data-thumb-sku="${p.sku}" />`
    : `<img alt="" data-thumb-sku="${p.sku}" hidden /><span class="thumb-fallback" data-fallback-sku="${p.sku}">${renderHardwareSVG(p.model)}</span>`;
  return `
    <li class="cart-item" data-sku="${p.sku}">
      <div class="cart-item-thumb">${thumbInner}</div>
      <div class="cart-item-info">
        <div class="cart-item-top">
          <div>
            <p class="cart-item-name">${name}</p>
            <p class="cart-item-sku">${p.sku} · ${esc(p.category)}</p>
          </div>
          <p class="cart-item-price">${formatRp(p.price * line.qty)}</p>
        </div>
        <div class="cart-item-bottom">
          <div class="qty-stepper qty-stepper-sm" role="group" aria-label="Jumlah ${name}">
            <button type="button" class="qty-btn" data-cart-dec="${p.sku}" aria-label="Kurangi jumlah ${name}" ${line.qty <= 1 ? 'disabled' : ''}>−</button>
            <span class="qty-value"><span class="visually-hidden">Jumlah </span>${line.qty}</span>
            <button type="button" class="qty-btn" data-cart-inc="${p.sku}" aria-label="Tambah jumlah ${name}" ${line.qty >= MAX_QTY ? 'disabled' : ''}>+</button>
          </div>
          <button type="button" class="cart-remove" data-cart-remove="${p.sku}" aria-label="Hapus ${name} dari rakitan">Hapus</button>
        </div>
      </div>
    </li>`;
}

function updatePowerCard(lines) {
  const card = $('power-card');
  const pw = computePower(lines);
  card.classList.toggle('is-ok', pw.tone === 'ok');
  card.classList.toggle('is-warn', pw.tone === 'warn');
  $('power-tdp').textContent = `${pw.rawTdp} W`;
  $('power-status').textContent = pw.statusText;
  $('power-fill').style.width = `${pw.meterPct.toFixed(1)}%`;
  $('power-rec').textContent = pw.recommendedPsu > 0 ? `${pw.recommendedPsu} W` : '—';
  $('power-have').textContent = pw.psuCapacity > 0 ? `${pw.psuCapacity} W` : 'Belum ada PSU';
  $('power-margin').textContent = pw.marginText;
  $('power-note').textContent = pw.note;
}

function renderCart(focus = null) {
  const lines = cartLines();
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.product.price * l.qty, 0);

  $('cart-count').textContent = String(count);
  $('cart-count-sr').textContent = `, ${count} item`;
  $('cart-sub').textContent = count ? `${count} komponen dalam rakitan` : 'Belum ada komponen dipilih.';
  $('cart-empty').hidden = count > 0;
  $('cart-list').hidden = count === 0;
  $('cart-list').innerHTML = lines.map(cartLineMarkup).join('');
  $('power-card').hidden = count === 0;
  if (count > 0) updatePowerCard(lines);
  $('cart-subtotal').textContent = formatRp(subtotal);
  $('checkout-btn').disabled = count === 0;
  applyThumbs();

  if (focus && state.cartOpen) {
    const { sku, action } = focus;
    let target = $('cart-list').querySelector(`[data-cart-${action}="${sku}"]`);
    if (!target || target.disabled) target = $('cart-list').querySelector(`[data-cart-inc="${sku}"]`);
    if (!target || target.disabled) target = $('cart-close');
    target.focus({ preventScroll: true });
  }
}

function addToCart(sku, qty = 1, options = {}) {
  const product = bySku.get(sku);
  if (!product) return;
  const current = state.cart.get(sku) || 0;
  const next = Math.min(MAX_QTY, current + qty);
  if (next === current) {
    showToast(`${product.name} sudah mencapai batas ${MAX_QTY} unit per rakitan.`);
    return;
  }
  const added = next - current;
  state.cart.set(sku, next);
  saveCart();
  $('checkout-message').hidden = true;
  renderCart();
  showToast(`${product.name} ×${added} ditambahkan ke rakitan.`);

  const button = options.button;
  if (button) {
    if (!button._labelHTML) button._labelHTML = button.innerHTML;
    button.textContent = 'Ditambahkan';
    button.classList.add('card-added');
    clearTimeout(button._timer);
    button._timer = setTimeout(() => {
      button.innerHTML = button._labelHTML;
      button.classList.remove('card-added');
    }, 1400);
  }
}

function changeCartQty(sku, delta) {
  const product = bySku.get(sku);
  if (!product) return;
  const current = state.cart.get(sku) || 0;
  const next = current + delta;
  $('checkout-message').hidden = true;

  if (next <= 0) {
    state.cart.delete(sku);
    saveCart();
    renderCart();
    $('cart-close').focus({ preventScroll: true });
    showToast(`${product.name} dihapus dari rakitan.`);
    return;
  }
  if (next === current) return;
  state.cart.set(sku, Math.min(MAX_QTY, next));
  saveCart();
  renderCart({ sku, action: delta > 0 ? 'inc' : 'dec' });
}

function openCart(trigger = document.activeElement) {
  if (state.cartOpen) return;
  if (state.inspectorOpen) closeInspector({ restoreFocus: false, resumeHero: false });
  state.cartOpen = true;
  state.cartTrigger = trigger;
  $('checkout-message').hidden = true;
  renderCart();
  $('cart-drawer').hidden = false;
  document.body.classList.add('is-locked');
  setBackgroundInert(true);
  heroViewer?.stop();
  requestAnimationFrame(() => $('cart-close').focus({ preventScroll: true }));
}

function closeCart({ restoreFocus = true, resumeHero = true } = {}) {
  if (!state.cartOpen) return;
  state.cartOpen = false;
  $('cart-drawer').hidden = true;
  if (resumeHero && !state.inspectorOpen) {
    document.body.classList.remove('is-locked');
    setBackgroundInert(false);
    heroViewer?.start();
  }
  if (restoreFocus) {
    const trigger = state.cartTrigger;
    if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
    else $('cart-open').focus({ preventScroll: true });
  }
}

/* ------------------------------------------------------------------ */
/* 3D fallback + hover caption                                          */
/* ------------------------------------------------------------------ */
function showViewerFallback(container, model, message) {
  container.innerHTML = `<div class="viewer-fallback">${renderHardwareSVG(model)}<p>${esc(message)}</p></div>`;
  const bay = container.closest('.bay');
  if (bay) bay.classList.add('is-ready');
  const fallbackSvg = container.querySelector('svg');
  if (fallbackSvg) {
    fallbackSvg.style.width = 'min(72%, 420px)';
    fallbackSvg.style.height = 'auto';
  }
}

/** Keep the page behind an open dialog out of the tab order and accessibility tree. */
function setBackgroundInert(on) {
  document.querySelectorAll('#site-header, #main, .site-footer').forEach((el) => {
    el.inert = on;
  });
}

function setHoverCaption(el, info) {
  if (!el) return;
  if (!info) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  el.replaceChildren();
  el.append(document.createTextNode(info.title));
  if (info.note) {
    const note = document.createElement('span');
    note.textContent = ` — ${info.note}`;
    el.append(note);
  }
  el.hidden = false;
}

function setSpinButtons() {
  const heroBtn = $('hero-spin');
  const insBtn = $('inspector-spin');
  const apply = (btn, viewer) => {
    if (reducedMotion) {
      btn.disabled = true;
      btn.setAttribute('aria-pressed', 'false');
      btn.title = 'Dinonaktifkan mengikuti preferensi gerakan berkurang';
    } else {
      btn.disabled = webglBlocked;
      btn.setAttribute('aria-pressed', String(viewer ? viewer.autoRotateOn : true));
      btn.title = 'Hentikan atau lanjutkan putaran otomatis';
    }
  };
  apply(heroBtn, heroViewer);
  apply(insBtn, inspectorViewer);
}

/* ------------------------------------------------------------------ */
/* Hero bay                                                             */
/* ------------------------------------------------------------------ */
function setHeroMode(mode) {
  if (!heroViewer) return;
  heroViewer.setMode(mode);
  document.querySelectorAll('[data-hero-mode]').forEach((btn) => {
    const on = btn.dataset.heroMode === mode;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  $('hero-mode-note').textContent = MODE_NOTES[mode] || MODE_NOTES.assembly;
}

function initHero() {
  const bay = $('hero-bay');
  const container = $('hero-viewer');
  try {
    heroViewer = new Viewer3D(container, {
      type: 'gpu',
      mode: 'assembly',
      zoom: false,
      pageScroll: true,
      autoRotate: true,
      onPartHover: (info) => setHoverCaption($('hero-hover'), info),
      onAutoRotateChange: (on) => $('hero-spin').setAttribute('aria-pressed', String(on)),
    });
    bay.classList.add('is-ready');
    heroViewer.start();
  } catch (error) {
    console.warn('Bay 3D hero tidak tersedia:', error);
    webglBlocked = true;
    heroViewer = null;
    showViewerFallback(
      container,
      'gpu',
      'WebGL tidak tersedia di peramban ini. Menampilkan ilustrasi vektor Monolith R24 Studio; seluruh detail dan spesifikasi tetap dapat dibuka.',
    );
    document.querySelectorAll('[data-hero-mode]').forEach((btn) => {
      btn.disabled = true;
    });
    $('hero-mode-note').textContent = 'Mode vektor (tanpa WebGL)';
  }
  setSpinButtons();
}

/* ------------------------------------------------------------------ */
/* Inspector modal                                                      */
/* ------------------------------------------------------------------ */
let inspectorMode = 'assembly';

function updateExplodeOutput(v) {
  const pct = Math.round(v * 100);
  $('explode-output').textContent = `${pct}%`;
  const range = $('explode-range');
  range.style.setProperty('--fill', `${pct}%`);
  let text = '0%, rakitan utuh';
  if (pct > 0) text = v > 0.52 ? `${pct}%, lapisan terpisah dengan label bagian` : `${pct}%, lapisan mulai terbuka`;
  range.setAttribute('aria-valuetext', text);
}

function syncInspectorModeButtons(mode) {
  document.querySelectorAll('[data-ins-mode]').forEach((btn) => {
    const on = btn.dataset.insMode === mode;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

function setInspectorModeUi(mode) {
  inspectorMode = mode;
  syncInspectorModeButtons(mode);
  const explode = MODE_CONFIG[mode]?.explode ?? 0;
  $('explode-range').value = String(Math.round(explode * 100));
  updateExplodeOutput(explode);
}

function fillInspector(product) {
  $('inspector-cat').textContent = product.category;
  $('inspector-title').textContent = product.name;
  $('inspector-sku').textContent = product.sku;
  $('inspector-tdp').textContent = product.isPsu ? `${product.psuCapacity} W kapasitas` : `${product.tdp} W TDP`;
  $('inspector-price').textContent = formatRp(product.price);
  $('inspector-desc').textContent = product.desc;
  $('inspector-specs').innerHTML = product.specs
    .map(([key, value]) => `<div class="spec-row"><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`)
    .join('');
  state.inspectorQty = 1;
  $('inspector-qty').textContent = '1';
  $('inspector-qty-dec').disabled = true;
  $('inspector-qty-inc').disabled = false;
}

function disableInspectorViewerControls() {
  document.querySelectorAll('[data-ins-mode]').forEach((btn) => {
    btn.disabled = true;
  });
  $('explode-range').disabled = true;
  $('inspector-reset').disabled = true;
}

function openInspector(sku, trigger = document.activeElement) {
  const product = bySku.get(sku);
  if (!product) return;
  if (state.cartOpen) closeCart({ restoreFocus: false, resumeHero: false });

  if (!state.inspectorOpen) state.inspectorTrigger = trigger || $('cart-open');
  state.inspectorOpen = true;
  state.inspectorSku = sku;

  fillInspector(product);
  setInspectorModeUi('assembly');
  $('inspector-hover').hidden = true;
  $('inspector').hidden = false;
  document.body.classList.add('is-locked');
  setBackgroundInert(true);
  heroViewer?.stop();

  const container = $('inspector-viewer');
  const bay = container.closest('.bay');

  if (webglBlocked) {
    showViewerFallback(
      container,
      product.model,
      'WebGL tidak tersedia di peramban ini. Menampilkan ilustrasi vektor; seluruh spesifikasi dan pembelian tetap berfungsi.',
    );
    disableInspectorViewerControls();
  } else {
    try {
      const isNew = !inspectorViewer;
      if (isNew) {
        inspectorViewer = new Viewer3D(container, {
          type: product.model,
          mode: 'assembly',
          zoom: true,
          pageScroll: false,
          autoRotate: true,
          onPartHover: (info) => setHoverCaption($('inspector-hover'), info),
          onAutoRotateChange: (on) => $('inspector-spin').setAttribute('aria-pressed', String(on)),
        });
      } else {
        inspectorViewer.loadModel(product.model, 'assembly');
      }
      bay.classList.add('is-ready');
      container.dataset.label = `Model 3D ilustratif ${product.name}: ${product.brief}`;
      inspectorViewer.canvas.setAttribute(
        'aria-label',
        `Model 3D ilustratif ${product.name} — ${product.brief}. Mode rakit. Tarik untuk memutar, gunakan tombol panah untuk memutar, plus minus untuk zoom, dan R untuk mengatur ulang.`,
      );
      inspectorViewer.start();
    } catch (error) {
      console.warn('Bay 3D inspeksi tidak tersedia:', error);
      webglBlocked = true;
      inspectorViewer = null;
      showViewerFallback(
        container,
        product.model,
        'WebGL tidak tersedia di peramban ini. Menampilkan ilustrasi vektor; seluruh spesifikasi dan pembelian tetap berfungsi.',
      );
      disableInspectorViewerControls();
    }
  }

  setSpinButtons();
  requestAnimationFrame(() => $('inspector-close').focus({ preventScroll: true }));
}

function closeInspector({ restoreFocus = true, resumeHero = true } = {}) {
  if (!state.inspectorOpen) return;
  state.inspectorOpen = false;
  inspectorViewer?.stop();
  $('inspector').hidden = true;
  $('inspector-hover').hidden = true;
  setHoverCaption($('inspector-hover'), null);
  if (resumeHero && !state.cartOpen) {
    document.body.classList.remove('is-locked');
    setBackgroundInert(false);
    heroViewer?.start();
  }
  if (restoreFocus) {
    const trigger = state.inspectorTrigger;
    if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
    else $('cart-open').focus({ preventScroll: true });
  }
}

/* ------------------------------------------------------------------ */
/* Focus trap + global keys                                             */
/* ------------------------------------------------------------------ */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function activeDialog() {
  if (state.inspectorOpen) return $('inspector').querySelector('.inspector-panel');
  if (state.cartOpen) return $('cart-drawer').querySelector('.drawer-panel');
  return null;
}

function getFocusable(scope) {
  return [...scope.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0 && !el.hasAttribute('hidden'));
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (state.inspectorOpen) {
      event.preventDefault();
      closeInspector();
    } else if (state.cartOpen) {
      event.preventDefault();
      closeCart();
    }
    return;
  }
  if (event.key !== 'Tab') return;
  const scope = activeDialog();
  if (!scope) return;
  const items = getFocusable(scope);
  if (!items.length) {
    event.preventDefault();
    scope.focus?.();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (event.shiftKey) {
    if (active === first || !scope.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !scope.contains(active)) {
    event.preventDefault();
    first.focus();
  }
});

/* ------------------------------------------------------------------ */
/* Events                                                               */
/* ------------------------------------------------------------------ */
function bindEvents() {
  // Search (desktop header + collection toolbar stay in sync)
  const searchInputs = [...document.querySelectorAll('[data-search]')];
  searchInputs.forEach((input) => {
    input.addEventListener('input', () => {
      state.query = input.value;
      searchInputs.forEach((other) => {
        if (other !== input && other.value !== input.value) other.value = input.value;
      });
      renderCatalog();
    });
  });

  $('sort').addEventListener('change', (event) => {
    state.sort = event.target.value;
    renderCatalog();
  });

  $('category-pills').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    state.category = btn.dataset.category;
    renderPills();
    renderCatalog();
    const again = $('category-pills').querySelector(`[data-category="${btn.dataset.category}"]`);
    again?.focus({ preventScroll: true });
  });

  $('reset-filters').addEventListener('click', resetFilters);

  // Catalog cards
  $('product-grid').addEventListener('click', (event) => {
    const addBtn = event.target.closest('[data-add]');
    if (addBtn) {
      addToCart(addBtn.dataset.add, 1, { button: addBtn });
      return;
    }
    const inspectBtn = event.target.closest('[data-inspect]');
    if (inspectBtn) openInspector(inspectBtn.dataset.inspect, inspectBtn);
  });

  // Hero controls
  document.querySelectorAll('[data-hero-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setHeroMode(btn.dataset.heroMode));
  });
  $('hero-spin').addEventListener('click', () => {
    if (!heroViewer) return;
    heroViewer.setAutoRotate(!heroViewer.autoRotateOn);
    $('hero-spin').setAttribute('aria-pressed', String(heroViewer.autoRotateOn));
  });

  // Entry points to the flagship inspector
  $('nav-studio').addEventListener('click', () => openInspector('RC-GPU-24', $('nav-studio')));
  $('hero-open-gpu').addEventListener('click', () => openInspector('RC-GPU-24', $('hero-open-gpu')));
  $('studio-open-gpu').addEventListener('click', () => openInspector('RC-GPU-24', $('studio-open-gpu')));

  // Inspector modal
  $('inspector-close').addEventListener('click', () => closeInspector());
  $('inspector').querySelector('[data-close-inspector]').addEventListener('click', () => closeInspector());

  document.querySelectorAll('[data-ins-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!inspectorViewer) return;
      const mode = btn.dataset.insMode;
      inspectorViewer.setMode(mode);
      setInspectorModeUi(mode);
    });
  });

  $('explode-range').addEventListener('input', (event) => {
    if (!inspectorViewer) return;
    const v = Number(event.target.value) / 100;
    inspectorViewer.setExplode(v);
    const mode = v <= 0.001 ? 'assembly' : 'exploded';
    inspectorMode = mode;
    syncInspectorModeButtons(mode);
    updateExplodeOutput(v);
  });

  $('inspector-spin').addEventListener('click', () => {
    if (!inspectorViewer) return;
    inspectorViewer.setAutoRotate(!inspectorViewer.autoRotateOn);
    $('inspector-spin').setAttribute('aria-pressed', String(inspectorViewer.autoRotateOn));
  });

  $('inspector-reset').addEventListener('click', () => {
    inspectorViewer?.resetView();
  });

  $('inspector-qty-dec').addEventListener('click', () => {
    state.inspectorQty = Math.max(1, state.inspectorQty - 1);
    $('inspector-qty').textContent = String(state.inspectorQty);
    $('inspector-qty-dec').disabled = state.inspectorQty <= 1;
    $('inspector-qty-inc').disabled = state.inspectorQty >= MAX_QTY;
  });

  $('inspector-qty-inc').addEventListener('click', () => {
    state.inspectorQty = Math.min(MAX_QTY, state.inspectorQty + 1);
    $('inspector-qty').textContent = String(state.inspectorQty);
    $('inspector-qty-dec').disabled = state.inspectorQty <= 1;
    $('inspector-qty-inc').disabled = state.inspectorQty >= MAX_QTY;
  });

  $('inspector-add').addEventListener('click', () => {
    const sku = state.inspectorSku;
    if (!sku) return;
    addToCart(sku, state.inspectorQty);
    const btn = $('inspector-add');
    if (btn._label === undefined) btn._label = btn.textContent;
    btn.textContent = 'Ditambahkan ke rakitan';
    clearTimeout(btn._timer);
    btn._timer = setTimeout(() => {
      btn.textContent = btn._label;
    }, 1500);
  });

  // Cart drawer
  $('cart-open').addEventListener('click', (event) => openCart(event.currentTarget));
  $('cart-close').addEventListener('click', () => closeCart());
  $('cart-drawer').querySelector('[data-close-cart]').addEventListener('click', () => closeCart());

  $('cart-list').addEventListener('click', (event) => {
    const inc = event.target.closest('[data-cart-inc]');
    if (inc) {
      changeCartQty(inc.dataset.cartInc, 1);
      return;
    }
    const dec = event.target.closest('[data-cart-dec]');
    if (dec) {
      changeCartQty(dec.dataset.cartDec, -1);
      return;
    }
    const remove = event.target.closest('[data-cart-remove]');
    if (remove) {
      changeCartQty(remove.dataset.cartRemove, -MAX_QTY);
    }
  });

  $('cart-browse').addEventListener('click', () => {
    closeCart({ restoreFocus: false });
    const collection = $('koleksi');
    collection.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    const firstCard = $('product-grid').querySelector('.card-title button');
    if (firstCard) firstCard.focus({ preventScroll: true });
    else $('cart-open').focus({ preventScroll: true });
  });

  $('checkout-btn').addEventListener('click', () => {
    const lines = cartLines();
    if (!lines.length) return;
    const count = lines.reduce((n, l) => n + l.qty, 0);
    const total = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
    const pw = computePower(lines);
    const powerLine =
      pw.psuCapacity > 0
        ? ` Estimasi daya ${pw.rawTdp} W dengan PSU ${pw.psuCapacity} W (${pw.tone === 'ok' ? 'aman' : 'perlu PSU lebih besar'}).`
        : ` Estimasi daya ${pw.rawTdp} W; rekomendasi PSU minimum ${pw.recommendedPsu} W.`;
    const msg = $('checkout-message');
    msg.hidden = false;
    msg.textContent = `Simulasi pesanan terkirim: ${count} komponen, subtotal ${formatRp(total)}.${powerLine} Tim studio akan meninjau rakitan Anda pada jam kerja. Tidak ada pembayaran yang diproses.`;
    showToast('Simulasi pesanan terkirim.');
  });

  // Reduced-motion preference changes
  reducedQuery.addEventListener?.('change', (event) => {
    reducedMotion = event.matches;
    if (reducedMotion) heroViewer?.setAutoRotate(false);
    setSpinButtons();
  });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                 */
/* ------------------------------------------------------------------ */
function init() {
  renderPills();
  renderCatalog();
  bindEvents();
  initHero();
  renderCart();
  setSpinButtons();
  scheduleThumbnails();
}

init();
