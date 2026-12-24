// Halaman beranda rakit.core: hero 3D, koleksi lengkap, inspeksi 3D, dan
// keranjang rakitan yang menjadi pintu masuk ke Builder.

import { CATEGORIES, categoryLabel, formatRp, modelFor } from '../data/products.js';
import { renderHardwareSVG } from '../lib/fallback-svg.js';
import { esc } from '../lib/html.js';
import { computePower } from '../lib/power.js';
import { MODE_CONFIG, Viewer3D, renderThumbnails } from '../lib/viewer.js';
import { ICONS } from '../ui/chrome.js';
import { openModal } from '../ui/modal.js';
import { navigate } from '../router.js';

const CART_KEY = 'rakit.core.cart.v1';
export const HANDOFF_KEY = 'rakit.core.builder.handoff.v1';
const MAX_QTY = 9;

const MODE_NOTES = {
  assembly: 'Tampilan rakitan utuh',
  exploded: 'Lapisan terbuka dengan label bagian',
  xray: 'Sasis transparan, isi terlihat',
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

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

function showViewerFallback(container, model, message) {
  container.innerHTML = `<div class="viewer-fallback">${renderHardwareSVG(model)}<p>${esc(message)}</p></div>`;
  const bay = container.closest('.bay');
  if (bay) bay.classList.add('is-ready');
  const svg = container.querySelector('svg');
  if (svg) {
    svg.style.width = 'min(72%, 420px)';
    svg.style.height = 'auto';
  }
}

export function createLandingView(ctx) {
  let root = null;
  let destroyed = false;
  let heroViewer = null;
  let webglBlocked = false;
  let toastTimer = 0;
  let thumbTimer = 0;
  let thumbRunning = false;
  let inspector = null; // { modal, viewer }
  let drawer = null; // { el, trigger }
  let cart = new Map();
  let thumbs = {};
  let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    query: '',
    category: 'all',
    sort: 'default',
    drawerOpen: false,
    inspectorQty: 1,
  };

  const products = () => ctx.products;
  const byId = () => new Map(ctx.products.map((p) => [p.id, p]));
  const $ = (id) => root?.querySelector(`#${id}`) || null;

  /* ------------------------------------------------------------------ */
  /* Toast                                                               */
  /* ------------------------------------------------------------------ */
  function showToast(message, ms = 2600) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), ms);
  }

  /* ------------------------------------------------------------------ */
  /* Cart state                                                          */
  /* ------------------------------------------------------------------ */
  function loadCart() {
    const map = new Map();
    const catalog = byId();
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      if (Array.isArray(raw)) {
        for (const entry of raw) {
          const id = entry?.id || entry?.sku;
          const qty = Math.min(MAX_QTY, Math.max(1, Math.trunc(Number(entry?.qty) || 0)));
          if (catalog.has(id) && qty > 0) map.set(id, qty);
        }
      }
    } catch {
      /* penyimpanan tidak tersedia — mulai kosong */
    }
    return map;
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify([...cart.entries()].map(([id, qty]) => ({ id, qty }))));
    } catch {
      /* penyimpanan tidak tersedia — keranjang bertahan di memori */
    }
  }

  function cartLines() {
    const catalog = byId();
    return [...cart.entries()]
      .filter(([id]) => catalog.has(id))
      .map(([id, qty]) => ({ product: catalog.get(id), qty }));
  }

  function cartCount() {
    return cartLines().reduce((n, l) => n + l.qty, 0);
  }

  function syncCartFab() {
    const fab = $('cart-fab');
    if (!fab) return;
    const count = cartCount();
    fab.querySelector('.cart-fab-count').textContent = String(count);
    fab.setAttribute('aria-label', `Buka rakitan Anda, ${count} item di keranjang`);
  }

  /* ------------------------------------------------------------------ */
  /* Thumbnails (dijadwalkan bertahap, cache per sesi)                   */
  /* ------------------------------------------------------------------ */
  function thumbMarkup(product) {
    const src = thumbs[product.sku] || '';
    const img = src
      ? `<img class="card-thumb is-thumb" src="${src}" alt="" data-thumb-sku="${esc(product.sku)}" />`
      : `<img class="card-thumb" alt="" data-thumb-sku="${esc(product.sku)}" hidden />`;
    return `${img}<span class="thumb-fallback" data-fallback-sku="${esc(product.sku)}">${renderHardwareSVG(modelFor(product))}</span>`;
  }

  function applyThumbs() {
    if (destroyed || !root) return;
    root.querySelectorAll('img[data-thumb-sku]').forEach((img) => {
      const src = thumbs[img.dataset.thumbSku];
      if (!src) return;
      const reveal = () => {
        img.hidden = false;
        img.classList.add('is-thumb');
        const fallback = img.parentElement?.querySelector(`[data-fallback-sku="${CSS.escape(img.dataset.thumbSku)}"]`);
        if (fallback) fallback.hidden = true;
      };
      img.onload = reveal;
      if (img.getAttribute('src') !== src) img.src = src;
      if (img.complete && img.naturalWidth > 0) reveal();
    });
  }

  function scheduleThumbs(delay = 220) {
    clearTimeout(thumbTimer);
    thumbTimer = setTimeout(runThumbs, delay);
  }

  async function runThumbs() {
    if (destroyed || webglBlocked || thumbRunning) return;
    thumbRunning = true;
    try {
      try {
        if (document.fonts?.ready) await document.fonts.ready;
      } catch {
        /* pakai font sistem untuk decal */
      }
      for (let guard = 0; guard < 16; guard++) {
        if (destroyed || webglBlocked) break;
        const pending = visibleProducts()
          .filter((p) => !thumbs[p.sku])
          .slice(0, 4);
        if (!pending.length) break;
        const out = await renderThumbnails(pending);
        const keys = out ? Object.keys(out) : [];
        if (!keys.length) break;
        thumbs = { ...thumbs, ...out };
        if (destroyed || !root) break;
        applyThumbs();
        await new Promise((resolve) => setTimeout(resolve, 36));
      }
    } catch (err) {
      console.warn('Thumbnail katalog dilewati:', err);
    } finally {
      thumbRunning = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Catalog                                                             */
  /* ------------------------------------------------------------------ */
  function visibleProducts() {
    const tokens = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let list = products().filter((p) => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (!tokens.length) return true;
      const haystack = `${p.name} ${p.id} ${p.sku || ''} ${p.brand || ''} ${categoryLabel(p.category)} ${p.brief} ${p.desc} ${
        Array.isArray(p.specs) ? p.specs.flat().join(' ') : ''
      }`.toLowerCase();
      return tokens.every((t) => haystack.includes(t));
    });
    const sorters = {
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      'tdp-desc': (a, b) => (b.tdp || 0) - (a.tdp || 0),
    };
    if (sorters[state.sort]) list = [...list].sort(sorters[state.sort]);
    return list;
  }

  function categoryCounts() {
    const counts = new Map(CATEGORIES.map((c) => [c.key, 0]));
    for (const p of products()) counts.set(p.category, (counts.get(p.category) || 0) + 1);
    return counts;
  }

  function renderPills() {
    const counts = categoryCounts();
    const total = products().length;
    const items = [{ key: 'all', label: 'Semua', count: total }, ...CATEGORIES.map((c) => ({ key: c.key, label: c.label, count: counts.get(c.key) || 0 }))];
    $('category-pills').innerHTML = items
      .map((item) => {
        const on = state.category === item.key;
        return `<button type="button" class="pill${on ? ' is-active' : ''}" data-category="${esc(item.key)}" aria-pressed="${on}">${esc(item.label)}<span class="pill-count" aria-hidden="true">${item.count}</span></button>`;
      })
      .join('');
  }

  function cardMarkup(product, index) {
    const name = esc(product.name);
    const id = esc(product.id);
    const out = Number(product.stock) <= 0;
    const low = !out && Number(product.stock) <= 3;
    const delay = Math.min(index, 6) * 45;
    const stockLabel = out ? 'Stok habis' : low ? `Sisa ${product.stock}` : `Stok ${product.stock}`;
    const stockClass = out ? 'is-out' : low ? 'is-low' : '';
    return `
      <article class="product-card${out ? ' is-out' : ''}" style="animation-delay:${delay}ms" aria-labelledby="card-title-${id}">
        <div class="card-media">
          ${thumbMarkup(product)}
          <span class="stock-badge ${stockClass}">${esc(stockLabel)}</span>
          <button type="button" class="card-open" data-inspect="${id}" tabindex="-1" aria-hidden="true">
            <span class="card-cta-hint">Putar di bay 3D ${ICONS.arrowRight}</span>
          </button>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span class="card-cat">${esc(categoryLabel(product.category))}</span>
            <span class="card-sku">${esc(product.sku || product.id)}</span>
          </div>
          <h3 class="card-title" id="card-title-${id}">
            <button type="button" data-inspect="${id}">${name}</button>
          </h3>
          <p class="card-brief">${esc(product.brief || '')}</p>
          <div class="card-foot">
            <p class="card-price">${formatRp(product.price)}</p>
            <div class="card-actions">
              <button type="button" class="card-btn card-btn-ghost" data-inspect="${id}" aria-label="Detail 3D ${name}">Detail 3D</button>
              <button type="button" class="card-btn card-btn-solid" data-add="${id}" ${out ? 'disabled' : ''}>
                ${out ? 'Stok habis' : '+ Keranjang'}<span class="visually-hidden">${out ? '' : ` — tambah ${name} ke rakitan`}</span>
              </button>
            </div>
          </div>
        </div>
      </article>`;
  }

  function renderCatalog() {
    const list = visibleProducts();
    const total = products().length;
    const grid = $('product-grid');
    if (!grid) return;
    grid.innerHTML = list.map(cardMarkup).join('');
    grid.hidden = list.length === 0;
    $('empty-state').hidden = list.length !== 0;
    $('collection-count').textContent = `Menampilkan ${list.length} dari ${total} komponen`;
    $('category-pills')
      .querySelectorAll('[data-category]')
      .forEach((btn) => {
        const on = btn.dataset.category === state.category;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    applyThumbs();
    scheduleThumbs(180);
  }

  function resetFilters() {
    state.query = '';
    state.category = 'all';
    state.sort = 'default';
    const search = $('collection-search');
    if (search) search.value = '';
    $('sort').value = 'default';
    renderPills();
    renderCatalog();
    $('category-pills').querySelector('[data-category]')?.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------ */
  /* Cart drawer                                                         */
  /* ------------------------------------------------------------------ */
  function cartLineMarkup(line) {
    const p = line.product;
    const name = esc(p.name);
    const src = thumbs[p.sku];
    const thumbInner = src
      ? `<img src="${src}" alt="" />`
      : `<span class="thumb-fallback">${renderHardwareSVG(modelFor(p))}</span>`;
    return `
      <li class="cart-item" data-id="${esc(p.id)}">
        <div class="cart-item-thumb">${thumbInner}</div>
        <div class="cart-item-info">
          <div class="cart-item-top">
            <div>
              <p class="cart-item-name">${name}</p>
              <p class="cart-item-sku">${esc(categoryLabel(p.category))} · ${esc(p.sku || p.id)}</p>
            </div>
            <p class="cart-item-price">${formatRp(p.price * line.qty)}</p>
          </div>
          <div class="cart-item-bottom">
            <div class="qty-stepper qty-stepper-sm" role="group" aria-label="Jumlah ${name}">
              <button type="button" class="qty-btn" data-cart-dec="${esc(p.id)}" aria-label="Kurangi jumlah ${name}" ${line.qty <= 1 ? 'disabled' : ''}>−</button>
              <span class="qty-value"><span class="visually-hidden">Jumlah </span>${line.qty}</span>
              <button type="button" class="qty-btn" data-cart-inc="${esc(p.id)}" aria-label="Tambah jumlah ${name}" ${line.qty >= MAX_QTY ? 'disabled' : ''}>+</button>
            </div>
            <button type="button" class="cart-remove" data-cart-remove="${esc(p.id)}" aria-label="Hapus ${name} dari rakitan">Hapus</button>
          </div>
        </div>
      </li>`;
  }

  function updatePowerCard(lines) {
    // Kartu daya berada di dalam drawer (portal #modal-root), di luar root landing.
    const scope = drawer?.el;
    if (!scope) return;
    const card = scope.querySelector('#power-card');
    const part = (id) => scope.querySelector(`#${id}`);
    const pw = computePower(lines);
    card.classList.toggle('is-ok', pw.tone === 'ok');
    card.classList.toggle('is-warn', pw.tone === 'warn');
    part('power-tdp').textContent = `${pw.rawTdp} W`;
    part('power-status').textContent = pw.statusText;
    part('power-fill').style.width = `${pw.meterPct.toFixed(1)}%`;
    part('power-rec').textContent = pw.recommendedPsu > 0 ? `${pw.recommendedPsu} W` : '—';
    part('power-have').textContent = pw.psuCapacity > 0 ? `${pw.psuCapacity} W` : 'Belum ada PSU';
    part('power-margin').textContent = pw.marginText;
    part('power-note').textContent = pw.note;
  }

  function renderCart(focus = null) {
    if (!drawer) return;
    const scope = drawer.el;
    const lines = cartLines();
    const count = lines.reduce((n, l) => n + l.qty, 0);
    const subtotal = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
    const q = (sel) => scope.querySelector(sel);

    q('#cart-sub').textContent = count ? `${count} komponen dalam rakitan` : 'Belum ada komponen dipilih.';
    q('#cart-empty').hidden = count > 0;
    q('#cart-list').hidden = count === 0;
    q('#cart-list').innerHTML = lines.map(cartLineMarkup).join('');
    q('#power-card').hidden = count === 0;
    if (count > 0) updatePowerCard(lines);
    q('#cart-subtotal').textContent = formatRp(subtotal);
    q('#builder-cta').disabled = count === 0;
    q('#checkout-btn').disabled = count === 0;
    syncCartFab();

    if (focus) {
      const { id, action } = focus;
      let target = q(`[data-cart-${action}="${CSS.escape(id)}"]`);
      if (!target || target.disabled) target = q(`[data-cart-inc="${CSS.escape(id)}"]`);
      if (!target || target.disabled) target = q('#cart-close');
      target?.focus({ preventScroll: true });
    }
  }

  function addToCart(id, qty = 1, options = {}) {
    const product = byId().get(id);
    if (!product) return;
    if (Number(product.stock) <= 0) {
      showToast(`${product.name} sedang habis stok.`);
      return;
    }
    const current = cart.get(id) || 0;
    const next = Math.min(MAX_QTY, Math.max(0, Number(product.stock)), current + qty);
    if (next === current) {
      showToast(`${product.name} sudah mencapai batas jumlah (${next} unit).`);
      return;
    }
    const added = next - current;
    cart.set(id, next);
    saveCart();
    drawer?.el.querySelector('#checkout-message')?.setAttribute('hidden', '');
    renderCart();
    syncCartFab();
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

  function changeCartQty(id, delta) {
    const product = byId().get(id);
    if (!product) return;
    const current = cart.get(id) || 0;
    const next = current + delta;
    drawer?.el.querySelector('#checkout-message')?.setAttribute('hidden', '');
    if (next <= 0) {
      cart.delete(id);
      saveCart();
      renderCart();
      drawer?.el.querySelector('#cart-close')?.focus({ preventScroll: true });
      showToast(`${product.name} dihapus dari rakitan.`);
      return;
    }
    const capped = Math.min(MAX_QTY, Math.max(1, Number(product.stock) || 1), next);
    if (capped === current) return;
    cart.set(id, capped);
    saveCart();
    renderCart({ id, action: delta > 0 ? 'inc' : 'dec' });
  }

  function drawerKeydown(event) {
    if (!drawer) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDrawer();
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = drawer.el.querySelector('.drawer-panel');
    const items = [...panel.querySelectorAll(FOCUSABLE)].filter(
      (el) => el.getClientRects().length > 0 && !el.hasAttribute('hidden') && !el.disabled,
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }

  function openDrawer(trigger = document.activeElement) {
    if (state.drawerOpen) return;
    if (inspector) closeInspectorInspectorFirst();
    state.drawerOpen = true;
    const host = document.getElementById('modal-root') || document.body;
    const el = document.createElement('div');
    el.className = 'drawer';
    el.innerHTML = `
      <div class="drawer-backdrop" data-close-cart></div>
      <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabindex="-1">
        <header class="drawer-head">
          <div>
            <h2 class="drawer-title" id="cart-title">Rakitan Anda</h2>
            <p class="drawer-sub" id="cart-sub">Belum ada komponen dipilih.</p>
          </div>
          <button type="button" class="icon-btn" id="cart-close" aria-label="Tutup rakitan">${ICONS.close}</button>
        </header>
        <div class="drawer-body">
          <div class="cart-empty" id="cart-empty">
            <p class="cart-empty-title">Rakitan masih kosong.</p>
            <p class="cart-empty-note">Tambahkan prosesor, kartu grafis, atau komponen lain untuk melihat estimasi daya dan kebutuhan PSU — lalu lanjutkan ke Builder untuk merakitnya dalam 3D.</p>
            <button type="button" class="btn btn-ghost" id="cart-browse">Jelajahi koleksi</button>
          </div>
          <ul class="cart-list" id="cart-list" aria-label="Komponen dalam rakitan"></ul>
          <section class="power-card" id="power-card" aria-labelledby="power-title" hidden>
            <div class="power-head">
              <h3 id="power-title" class="power-title">Estimasi daya rakitan</h3>
              <span class="power-status" id="power-status">—</span>
            </div>
            <p class="power-value"><strong id="power-tdp">0 W</strong> <span>estimasi TDP komponen</span></p>
            <div class="power-meter" aria-hidden="true"><span class="power-meter-fill" id="power-fill"></span></div>
            <dl class="power-rows">
              <div><dt>Rekomendasi PSU minimum</dt><dd id="power-rec">—</dd></div>
              <div><dt>Kapasitas PSU di rakitan</dt><dd id="power-have">Belum ada PSU</dd></div>
              <div><dt>Ruang cadangan (aman ≥25%)</dt><dd id="power-margin">—</dd></div>
            </dl>
            <p class="power-note" id="power-note"></p>
          </section>
        </div>
        <footer class="drawer-foot" id="cart-footer">
          <div class="cart-total-row">
            <span>Subtotal</span>
            <strong id="cart-subtotal">Rp 0</strong>
          </div>
          <p class="cart-foot-note">Lanjutkan ke Builder untuk memeriksa kompatibilitas, performa, termal, dan daya secara utuh.</p>
          <button type="button" class="btn btn-primary btn-block" id="builder-cta" disabled>Lanjut susun di Builder ${ICONS.arrowRight}</button>
          <button type="button" class="btn btn-ghost btn-block btn-slim" id="checkout-btn" disabled>Kirim simulasi pesanan</button>
          <p class="checkout-message" id="checkout-message" role="status" hidden></p>
        </footer>
      </div>`;
    host.append(el);
    drawer = { el, trigger };
    document.body.classList.add('is-locked');
    const app = document.getElementById('app');
    if (app) app.inert = true;
    heroViewer?.stop();
    document.addEventListener('keydown', drawerKeydown, true);

    el.addEventListener('click', (event) => {
      if (event.target.closest('[data-close-cart]') || event.target.closest('#cart-close')) {
        closeDrawer();
        return;
      }
      const inc = event.target.closest('[data-cart-inc]');
      if (inc) return changeCartQty(inc.dataset.cartInc, 1);
      const dec = event.target.closest('[data-cart-dec]');
      if (dec) return changeCartQty(dec.dataset.cartDec, -1);
      const remove = event.target.closest('[data-cart-remove]');
      if (remove) return changeCartQty(remove.dataset.cartRemove, -MAX_QTY);
      if (event.target.closest('#cart-browse')) {
        closeDrawer({ resumeHero: true, restoreFocus: false });
        $('koleksi')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        $('product-grid')?.querySelector('.card-title button')?.focus({ preventScroll: true });
        return;
      }
      if (event.target.closest('#builder-cta')) return goToBuilder();
      if (event.target.closest('#checkout-btn')) {
        const lines = cartLines();
        if (!lines.length) return;
        const count = lines.reduce((n, l) => n + l.qty, 0);
        const total = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
        const pw = computePower(lines);
        const powerLine =
          pw.psuCapacity > 0
            ? ` Estimasi daya ${pw.rawTdp} W dengan PSU ${pw.psuCapacity} W (${pw.tone === 'ok' ? 'aman' : 'perlu PSU lebih besar'}).`
            : ` Estimasi daya ${pw.rawTdp} W; rekomendasi PSU minimum ${pw.recommendedPsu} W.`;
        const msg = el.querySelector('#checkout-message');
        msg.hidden = false;
        msg.textContent = `Simulasi pesanan terkirim: ${count} komponen, subtotal ${formatRp(total)}.${powerLine} Tim studio akan meninjau rakitan Anda pada jam kerja. Tidak ada pembayaran yang diproses.`;
        showToast('Simulasi pesanan terkirim.');
      }
    });

    renderCart();
    requestAnimationFrame(() => el.querySelector('#cart-close')?.focus({ preventScroll: true }));
  }

  function closeDrawer({ restoreFocus = true, resumeHero = true } = {}) {
    if (!state.drawerOpen || !drawer) return;
    state.drawerOpen = false;
    const { el, trigger } = drawer;
    el.remove();
    drawer = null;
    document.removeEventListener('keydown', drawerKeydown, true);
    if (!inspector) {
      document.body.classList.remove('is-locked');
      const app = document.getElementById('app');
      if (app) app.inert = false;
      if (resumeHero) heroViewer?.start();
    }
    if (restoreFocus) {
      if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
      else $('cart-fab')?.focus({ preventScroll: true });
    }
  }

  function goToBuilder() {
    const items = {};
    for (const line of cartLines()) {
      const key = line.product.category;
      if (key && !items[key]) items[key] = line.product.id;
    }
    try {
      if (Object.keys(items).length) {
        localStorage.setItem(HANDOFF_KEY, JSON.stringify({ items, from: 'keranjang', at: Date.now() }));
      }
    } catch {
      /* abaikan */
    }
    closeDrawer({ restoreFocus: false, resumeHero: false });
    const target = ctx.user ? '/rakit' : '/masuk?next=%2Frakit';
    if ((ctx.user && window.location.pathname === '/rakit') || (!ctx.user && window.location.pathname === '/masuk')) return;
    navigate(target);
  }

  /* ------------------------------------------------------------------ */
  /* Inspector modal                                                     */
  /* ------------------------------------------------------------------ */
  function disposeInspector() {
    if (!inspector) return;
    const { viewer } = inspector;
    inspector = null;
    try {
      viewer?.dispose();
    } catch (err) {
      console.warn('Gagal membebaskan viewer inspeksi:', err);
    }
  }

  function closeInspectorInspectorFirst() {
    if (!inspector) return;
    const { modal } = inspector;
    modal.close('replaced');
  }

  function inspectorMarkup(product) {
    const out = Number(product.stock) <= 0;
    const tdpLabel = product.category === 'psu' ? `${product.wattage} W kapasitas` : `${product.tdp || 0} W TDP`;
    return `
      <div class="inspector-body ia-body">
        <div class="inspector-viewer-col">
          <div class="bay inspector-bay">
            <div class="viewer-frame inspector-frame">
              <div class="viewer inspector-viewer" data-ins-viewer data-label="Model 3D ilustratif ${esc(product.name)}"></div>
              <p class="viewer-hover" data-ins-hover hidden></p>
              <p class="viewer-loading" data-ins-loading>Menyiapkan bay 3D…</p>
            </div>
            <div class="inspector-controls">
              <div class="bay-modes" role="group" aria-label="Mode inspeksi">
                <button type="button" class="mode-btn is-active" data-ins-mode="assembly" aria-pressed="true">Rakit</button>
                <button type="button" class="mode-btn" data-ins-mode="exploded" aria-pressed="false">Bongkar</button>
                <button type="button" class="mode-btn" data-ins-mode="xray" aria-pressed="false">X-Ray</button>
              </div>
              <div class="inspector-actions">
                <button type="button" class="chip-btn" data-ins-spin aria-pressed="true">Putar otomatis</button>
                <button type="button" class="chip-btn" data-ins-reset>Atur ulang tampilan</button>
              </div>
            </div>
            <div class="explode-row">
              <label for="ia-explode" class="explode-label">Tingkat bongkar</label>
              <input id="ia-explode" class="explode-range" type="range" min="0" max="100" step="1" value="0" aria-valuetext="0%, rakitan utuh" />
              <output for="ia-explode" class="explode-value" data-ins-explode-out>0%</output>
            </div>
            <p class="bay-hint inspector-hint">
              <span>Tarik untuk memutar · gulir untuk zoom · tombol panah memutar, + / − zoom, R mengatur ulang</span>
            </p>
          </div>
          <p class="bay-disclaimer">Model 3D ilustratif & prosedural, bukan CAD resmi. Label bagian ditampilkan pada mode Bongkar dan X-Ray.</p>
        </div>
        <div class="inspector-detail-col">
          <div class="inspector-meta">
            <span class="inspector-sku">${esc(product.sku || product.id)}</span>
            <span class="inspector-tdp">${esc(tdpLabel)}</span>
          </div>
          <p class="inspector-price">${formatRp(product.price)}</p>
          <p class="inspector-desc">${esc(product.desc || '')}</p>
          <dl class="spec-list">
            ${(product.specs || [])
              .map(([key, value]) => `<div class="spec-row"><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`)
              .join('')}
          </dl>
          <div class="purchase-row">
            <div class="qty-stepper" role="group" aria-label="Jumlah">
              <button type="button" class="qty-btn" data-ins-qty-dec aria-label="Kurangi jumlah" disabled>−</button>
              <span class="qty-value" data-ins-qty aria-live="polite">1</span>
              <button type="button" class="qty-btn" data-ins-qty-inc aria-label="Tambah jumlah" ${out ? 'disabled' : ''}>+</button>
            </div>
            <button type="button" class="btn btn-primary btn-grow" data-ins-add ${out ? 'disabled' : ''}>${out ? 'Stok habis' : 'Tambah ke rakitan'}</button>
          </div>
          <p class="purchase-note">Ingin merakit PC utuh? Tambahkan komponen ke rakitan lalu pilih <strong>Lanjut susun di Builder</strong> untuk melihat pratinjau 3D dan grafik performanya.</p>
        </div>
      </div>`;
  }

  function openInspector(id) {
    const product = byId().get(id);
    if (!product) return;
    if (state.drawerOpen) closeDrawer({ restoreFocus: false, resumeHero: false });
    if (inspector) closeInspectorInspectorFirst();

    state.inspectorQty = 1;
    const modal = openModal({
      title: product.name,
      kicker: `${categoryLabel(product.category)} · Inspeksi 3D`,
      size: 'lg',
      content: inspectorMarkup(product),
      onClose: () => {
        disposeInspector();
        if (!state.drawerOpen) {
          document.body.classList.remove('is-locked');
          const app = document.getElementById('app');
          if (app) app.inert = false;
          heroViewer?.start();
        }
      },
    });

    const scope = modal.el;
    const viewerHost = scope.querySelector('[data-ins-viewer]');
    const hoverEl = scope.querySelector('[data-ins-hover]');
    const loading = scope.querySelector('[data-ins-loading]');
    const bay = viewerHost.closest('.bay');
    const viewerApi = { viewer: null };

    inspector = {
      modal,
      get viewer() {
        return viewerApi.viewer;
      },
    };

    const range = scope.querySelector('#ia-explode');
    const out = scope.querySelector('[data-ins-explode-out]');
    const syncModeButtons = (mode) => {
      scope.querySelectorAll('[data-ins-mode]').forEach((btn) => {
        const on = btn.dataset.insMode === mode;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    };
    const updateRange = (v) => {
      const pct = Math.round(v * 100);
      range.style.setProperty('--fill', `${pct}%`);
      out.textContent = `${pct}%`;
      range.setAttribute('aria-valuetext', pct === 0 ? '0%, rakitan utuh' : pct > 52 ? `${pct}%, lapisan terpisah dengan label bagian` : `${pct}%, lapisan mulai terbuka`);
    };

    const disableViewerControls = () => {
      scope.querySelectorAll('[data-ins-mode], [data-ins-spin], [data-ins-reset]').forEach((btn) => {
        btn.disabled = true;
      });
      range.disabled = true;
    };

    try {
      const viewer = new Viewer3D(viewerHost, {
        type: modelFor(product),
        mode: 'assembly',
        zoom: true,
        pageScroll: false,
        autoRotate: true,
        onPartHover: (info) => setHoverCaption(hoverEl, info),
        onAutoRotateChange: (on) => scope.querySelector('[data-ins-spin]')?.setAttribute('aria-pressed', String(on)),
      });
      viewerApi.viewer = viewer;
      bay.classList.add('is-ready');
      loading.hidden = true;
      viewer.start();
      if (reducedMotion) {
        const spin = scope.querySelector('[data-ins-spin]');
        spin.disabled = true;
        spin.title = 'Dinonaktifkan mengikuti preferensi gerakan berkurang';
      }
    } catch (error) {
      console.warn('Bay 3D inspeksi tidak tersedia:', error);
      if (loading) loading.hidden = true;
      showViewerFallback(
        viewerHost,
        modelFor(product),
        'WebGL tidak tersedia di peramban ini. Menampilkan ilustrasi vektor; seluruh spesifikasi dan pembelian tetap berfungsi.',
      );
      disableViewerControls();
    }

    scope.addEventListener('click', (event) => {
      const modeBtn = event.target.closest('[data-ins-mode]');
      if (modeBtn && viewerApi.viewer) {
        const mode = modeBtn.dataset.insMode;
        viewerApi.viewer.setMode(mode);
        syncModeButtons(mode);
        const explode = MODE_CONFIG[mode]?.explode ?? 0;
        range.value = String(Math.round(explode * 100));
        updateRange(explode);
        return;
      }
      if (event.target.closest('[data-ins-spin]') && viewerApi.viewer) {
        const viewer = viewerApi.viewer;
        viewer.setAutoRotate(!viewer.autoRotateOn);
        return;
      }
      if (event.target.closest('[data-ins-reset]') && viewerApi.viewer) {
        viewerApi.viewer.resetView();
        return;
      }
      const dec = event.target.closest('[data-ins-qty-dec]');
      const inc = event.target.closest('[data-ins-qty-inc]');
      if (dec || inc) {
        const maxQty = Math.min(MAX_QTY, Math.max(1, Number(product.stock) || 1));
        state.inspectorQty = Math.min(maxQty, Math.max(1, state.inspectorQty + (inc ? 1 : -1)));
        scope.querySelector('[data-ins-qty]').textContent = String(state.inspectorQty);
        scope.querySelector('[data-ins-qty-dec]').disabled = state.inspectorQty <= 1;
        scope.querySelector('[data-ins-qty-inc]').disabled = state.inspectorQty >= maxQty;
        return;
      }
      const add = event.target.closest('[data-ins-add]');
      if (add) {
        addToCart(product.id, state.inspectorQty);
        if (!add._label) add._label = add.textContent;
        add.textContent = 'Ditambahkan ke rakitan';
        clearTimeout(add._timer);
        add._timer = setTimeout(() => {
          add.textContent = add._label;
        }, 1500);
      }
    });

    range.addEventListener('input', () => {
      if (!viewerApi.viewer) return;
      const v = Number(range.value) / 100;
      viewerApi.viewer.setExplode(v);
      syncModeButtons(v <= 0.001 ? 'assembly' : 'exploded');
      updateRange(v);
    });

    requestAnimationFrame(() => {
      const closeBtn = scope.querySelector('[data-modal-close].icon-btn');
      closeBtn?.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Hero bay                                                            */
  /* ------------------------------------------------------------------ */
  function flagshipProduct() {
    const list = products();
    return (
      list.find((p) => p.id === 'RC-GPU-24') ||
      [...list].filter((p) => p.category === 'gpu').sort((a, b) => (b.vramGB || 0) - (a.vramGB || 0))[0] ||
      list[0]
    );
  }

  function heroMarkup(flag) {
    const gpu = flag?.category === 'gpu';
    return `
      <div class="bay-top">
        <div class="bay-id">
          <span class="bay-tag">Flagship · ${esc(flag?.id || '—')}</span>
          <span class="bay-title">${esc(flag?.name || 'Monolith R24 Studio')}</span>
        </div>
        <div class="bay-modes" role="group" aria-label="Mode inspeksi flagship">
          <button type="button" class="mode-btn is-active" data-hero-mode="assembly" aria-pressed="true">Rakit</button>
          <button type="button" class="mode-btn" data-hero-mode="exploded" aria-pressed="false">Bongkar</button>
          <button type="button" class="mode-btn" data-hero-mode="xray" aria-pressed="false">X-Ray</button>
        </div>
      </div>
      <div class="viewer-frame hero-viewer-frame">
        <div class="viewer hero-viewer" id="hero-viewer" data-label="Model 3D ilustratif ${esc(flag?.name || '')}"></div>
        <p class="viewer-hover" id="hero-hover" hidden></p>
        <p class="viewer-loading" id="hero-loading">Menyiapkan bay 3D…</p>
      </div>
      <div class="bay-hint">
        <span class="bay-hint-drag">Tarik untuk memutar</span>
        <span class="bay-hint-mode" id="hero-mode-note">Tampilan rakitan utuh</span>
        <button type="button" class="chip-btn" id="hero-spin" aria-pressed="true" title="Hentikan atau lanjutkan putaran">
          <svg viewBox="0 0 20 20" width="14" height="14" fill="none" aria-hidden="true"><path d="M16 10a6 6 0 1 1-1.8-4.3M16 4v3.6h-3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Putar otomatis</span>
        </button>
      </div>
      <dl class="hero-spec-strip" aria-label="Spesifikasi utama ${esc(flag?.name || '')}">
        <div><dt>${gpu ? 'VRAM' : 'Kategori'}</dt><dd>${gpu ? `${esc(flag.vramGB)} GB GDDR` : esc(categoryLabel(flag?.category))}</dd></div>
        <div><dt>${gpu ? 'Estimasi TDP' : 'Spesifikasi'}</dt><dd>${gpu ? `${esc(flag.tdp)} W` : esc(flag?.brief?.split('·')[0]?.trim() || '—')}</dd></div>
        <div><dt>Harga</dt><dd>${formatRp(flag?.price || 0)}</dd></div>
      </dl>`;
  }

  function heroActionsMarkup(user) {
    return user
      ? `<a class="btn btn-primary" href="/rakit" data-nav>Lanjutkan ke Builder ${ICONS.arrowRight}</a>
         <a class="btn btn-ghost" href="#koleksi">Jelajahi Koleksi</a>`
      : `<a class="btn btn-primary" href="/masuk?mode=daftar&next=%2Frakit" data-nav>Mulai Rakit PC ${ICONS.arrowRight}</a>
         <a class="btn btn-ghost" href="#koleksi">Jelajahi Koleksi</a>`;
  }

  function setHeroMode(mode) {
    if (!heroViewer) return;
    heroViewer.setMode(mode);
    root.querySelectorAll('[data-hero-mode]').forEach((btn) => {
      const on = btn.dataset.heroMode === mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    const note = $('hero-mode-note');
    if (note) note.textContent = MODE_NOTES[mode] || MODE_NOTES.assembly;
  }

  function initHero(flag) {
    const bay = $('hero-bay');
    const container = $('hero-viewer');
    const spin = $('hero-spin');
    try {
      heroViewer = new Viewer3D(container, {
        type: modelFor(flag),
        mode: 'assembly',
        zoom: false,
        pageScroll: true,
        autoRotate: true,
        onPartHover: (info) => setHoverCaption($('hero-hover'), info),
        onAutoRotateChange: (on) => spin?.setAttribute('aria-pressed', String(on)),
      });
      bay.classList.add('is-ready');
      heroViewer.start();
      if (reducedMotion) {
        spin.disabled = true;
        spin.setAttribute('aria-pressed', 'false');
        spin.title = 'Dinonaktifkan mengikuti preferensi gerakan berkurang';
      }
    } catch (error) {
      console.warn('Bay 3D hero tidak tersedia:', error);
      webglBlocked = true;
      heroViewer = null;
      $('hero-loading')?.setAttribute('hidden', '');
      showViewerFallback(
        container,
        modelFor(flag),
        'WebGL tidak tersedia di peramban ini. Menampilkan ilustrasi vektor; seluruh detail dan spesifikasi tetap dapat dibuka.',
      );
      root.querySelectorAll('[data-hero-mode]').forEach((btn) => {
        btn.disabled = true;
      });
      if (spin) spin.disabled = true;
      const note = $('hero-mode-note');
      if (note) note.textContent = 'Mode vektor (tanpa WebGL)';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Template                                                            */
  /* ------------------------------------------------------------------ */
  function template(flag, user) {
    const vramLabel = flag?.category === 'gpu' ? 'VRAM' : 'Kategori';
    return `
      <main id="app-main" class="page-main">
        <section class="hero" id="beranda" aria-labelledby="hero-title">
          <div class="shell hero-grid">
            <div class="hero-copy">
              <p class="hero-kicker">Katalog studio · Edisi 2026</p>
              <h1 id="hero-title" class="hero-title">
                Komponen presisi.<br />
                Dirancang untuk ruang kerja yang <span class="hero-title-accent">tenang.</span>
              </h1>
              <p class="hero-lede">
                Pilih komponen, lihat rakitan PC Anda tersusun langsung dalam 3D, dan pantau estimasi performa,
                daya, serta suhu sebelum satu rupiah pun dikeluarkan.
              </p>
              <div class="hero-actions" data-hero-actions>${heroActionsMarkup(user)}</div>
              <dl class="hero-facts" aria-label="Sekilas koleksi rakit.core">
                <div><dt>Komponen</dt><dd>${products().length} terkurasi</dd></div>
                <div><dt>Kategori</dt><dd>${CATEGORIES.length} kategori</dd></div>
                <div><dt>Garansi studio</dt><dd>Hingga 10 tahun</dd></div>
              </dl>
            </div>
            <div class="hero-stage-wrap">
              <div class="bay hero-bay" id="hero-bay">
                ${heroMarkup(flag)}
              </div>
              <p class="bay-disclaimer">
                Model 3D bersifat ilustratif dan dibuat secara prosedural — bukan CAD resmi pabrikan.
              </p>
            </div>
          </div>
        </section>

        <section class="pillars" aria-label="Prinsip material dan layanan">
          <div class="shell pillars-inner">
            <div class="pillar">
              <span class="pillar-label">01 · Material</span>
              <p class="pillar-text">Aluminium anodized CNC</p>
              <p class="pillar-note">Permukaan matte yang tidak menyilaukan di meja kerja.</p>
            </div>
            <div class="pillar">
              <span class="pillar-label">02 · Akurasi</span>
              <p class="pillar-text">Kompatibilitas & daya terhitung</p>
              <p class="pillar-note">Socket, tipe memori, ruang casing, dan kebutuhan PSU diperiksa otomatis saat merakit.</p>
            </div>
            <div class="pillar">
              <span class="pillar-label">03 · Layanan</span>
              <p class="pillar-text">Garansi Studio hingga 10 tahun</p>
              <p class="pillar-note">Pendampingan rakitan dan klaim langsung ke studio kami.</p>
            </div>
          </div>
        </section>

        <section class="collection" id="koleksi" aria-labelledby="collection-title">
          <div class="shell">
            <div class="section-head">
              <div>
                <h2 id="collection-title" class="section-title">Koleksi komponen</h2>
                <p class="section-sub" id="collection-count" aria-live="polite">Menampilkan ${products().length} dari ${products().length} komponen</p>
              </div>
              <div class="section-tools">
                <label class="tool-search tool-search-wide" for="collection-search">
                  ${ICONS.search}
                  <span class="visually-hidden">Cari komponen di koleksi</span>
                  <input id="collection-search" type="search" placeholder="Cari nama, SKU, kategori, soket…" autocomplete="off" />
                </label>
                <label class="tool-sort" for="sort">
                  <span class="visually-hidden">Urutkan komponen</span>
                  <select id="sort">
                    <option value="default">Urutan kurasi</option>
                    <option value="price-asc">Harga terendah</option>
                    <option value="price-desc">Harga tertinggi</option>
                    <option value="tdp-desc">TDP tertinggi</option>
                  </select>
                  <svg viewBox="0 0 20 20" width="14" height="14" fill="none" aria-hidden="true"><path d="m5.5 8 4.5 4.5L14.5 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </label>
              </div>
            </div>

            <div class="filter-bar" id="category-pills" role="group" aria-label="Filter kategori"></div>
            <div class="product-grid" id="product-grid"></div>
            <div class="empty-state" id="empty-state" hidden>
              <p class="empty-title">Belum ada komponen yang cocok.</p>
              <p class="empty-note">Coba kata kunci lain atau tampilkan semua kategori.</p>
              <button type="button" class="btn btn-ghost" id="reset-filters">Atur ulang filter</button>
            </div>
          </div>
        </section>

        <section class="studio-note" aria-labelledby="studio-note-title">
          <div class="shell studio-note-inner">
            <div>
              <h2 id="studio-note-title" class="studio-note-title">Dari bay inspeksi ke meja Anda.</h2>
              <p class="studio-note-text">
                Ingin melihat seluruh rakitan sekaligus? Buka <strong>Builder</strong>: pilih delapan komponen,
                lihat PC tersusun dalam 3D, lalu ikuti grafik performa, daya, termal, dan akustik yang diperbarui
                setiap kali Anda mengganti komponen.
              </p>
            </div>
            <a class="btn btn-primary" href="${user ? '/rakit' : '/masuk?mode=daftar&next=%2Frakit'}" data-nav>Mulai Rakit di Builder ${ICONS.arrowRight}</a>
          </div>
        </section>
      </main>

      <footer class="site-footer">
        <div class="shell footer-inner">
          <div class="footer-brand">
            <span class="brand-word">rakit<span class="brand-dot">.</span>core</span>
            <p>Komponen presisi untuk ruang kerja yang tenang.</p>
          </div>
          <div class="footer-meta">
            <p>Jam konsultasi studio: Senin–Sabtu, 10.00–19.00 WIB</p>
            <p>Pemesanan di halaman ini adalah simulasi. Tidak ada pembayaran yang diproses. Model 3D ilustratif & prosedural, bukan CAD resmi pabrikan.</p>
          </div>
        </div>
      </footer>

      <button type="button" class="cart-fab" id="cart-fab" aria-haspopup="dialog" aria-controls="cart-drawer">
        <span class="cart-fab-icon" aria-hidden="true">
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none"><path d="M3 4h2.2l1.9 8.6h7.7l1.6-6H6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.2" cy="15.8" r="1.3" fill="currentColor"/><circle cx="14" cy="15.8" r="1.3" fill="currentColor"/></svg>
        </span>
        <span class="cart-fab-label">Rakitan</span>
        <span class="cart-fab-count">0</span>
      </button>`;
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */
  function bindEvents() {
    const search = $('collection-search');
    search.addEventListener('input', () => {
      state.query = search.value;
      renderCatalog();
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
      $('category-pills').querySelector(`[data-category="${CSS.escape(btn.dataset.category)}"]`)?.focus({ preventScroll: true });
    });

    $('reset-filters').addEventListener('click', resetFilters);

    $('product-grid').addEventListener('click', (event) => {
      const addBtn = event.target.closest('[data-add]');
      if (addBtn) {
        if (!addBtn.disabled) addToCart(addBtn.dataset.add, 1, { button: addBtn });
        return;
      }
      const inspectBtn = event.target.closest('[data-inspect]');
      if (inspectBtn) openInspector(inspectBtn.dataset.inspect);
    });

    root.querySelectorAll('[data-hero-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setHeroMode(btn.dataset.heroMode));
    });

    $('hero-spin')?.addEventListener('click', () => {
      if (!heroViewer) return;
      heroViewer.setAutoRotate(!heroViewer.autoRotateOn);
    });

    // Klik area kosong pada kartu flagship untuk membuka inspeksi flagship.
    $('hero-bay')?.addEventListener('dblclick', () => {
      const flag = flagshipProduct();
      if (flag) openInspector(flag.id);
    });

    $('cart-fab').addEventListener('click', (event) => openDrawer(event.currentTarget));
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */
  function render(container) {
    root = container;
    cart = loadCart();
    const flag = flagshipProduct();
    root.innerHTML = template(flag, ctx.user);
    renderPills();
    renderCatalog();
    bindEvents();
    syncCartFab();
    initHero(flag);
  }

  function onAuthChange(user) {
    if (!root) return;
    const actions = $('hero-actions');
    if (actions) actions.innerHTML = heroActionsMarkup(user);
    const studioCta = root.querySelector('.studio-note-inner .btn');
    if (studioCta) {
      studioCta.setAttribute('href', user ? '/rakit' : '/masuk?mode=daftar&next=%2Frakit');
      studioCta.innerHTML = user ? `Mulai Rakit di Builder ${ICONS.arrowRight}` : `Daftar & Mulai Rakit ${ICONS.arrowRight}`;
    }
  }

  function onKeydown(event) {
    if (event.key === 'Escape' && state.drawerOpen) {
      event.preventDefault();
      closeDrawer();
    }
  }

  function destroy() {
    destroyed = true;
    clearTimeout(toastTimer);
    clearTimeout(thumbTimer);
    document.removeEventListener('keydown', onKeydown, true);
    if (drawer) {
      drawer.el.remove();
      drawer = null;
      document.removeEventListener('keydown', drawerKeydown, true);
    }
    state.drawerOpen = false;
    if (inspector) {
      const modal = inspector.modal;
      modal?.close('route', { silent: true });
      disposeInspector();
    }
    heroViewer?.dispose();
    heroViewer = null;
    document.body.classList.remove('is-locked');
    const app = document.getElementById('app');
    if (app) app.inert = false;
    root = null;
  }

  return { render, destroy, onAuthChange };
}
