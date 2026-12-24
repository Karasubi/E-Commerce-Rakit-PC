// Halaman Admin: kelola daftar komponen, stok, harga, dan katalog Firestore.
// Hanya bisa diakses akun dengan role "admin".

import {
  CATEGORIES,
  COOLER_SOCKETS,
  FORM_FACTORS,
  MEM_TYPES,
  SEED_PRODUCTS,
  SOCKETS,
  categoryLabel,
  categoryShort,
  formatNumber,
  formatRp,
  modelFor,
} from '../data/products.js';
import { renderHardwareSVG } from '../lib/fallback-svg.js';
import { esc } from '../lib/html.js';
import { ICONS } from '../ui/chrome.js';
import { confirmDialog, openModal } from '../ui/modal.js';

const LOW_STOCK = 3;
const ORDER = CATEGORIES.map((c) => c.key);

const ID_PREFIX = {
  cpu: 'RC-CPU-',
  motherboard: 'RC-MB-',
  ram: 'RC-RAM-',
  gpu: 'RC-GPU-',
  storage: 'RC-SSD-',
  psu: 'RC-PSU-',
  cooling: 'RC-COOL-',
  case: 'RC-CAS-',
};

const MODEL_KEY = {
  cpu: 'cpu',
  motherboard: 'mobo',
  ram: 'ram',
  gpu: 'gpu',
  storage: 'ssd',
  psu: 'psu',
  case: 'case',
};

/* ------------------------------------------------------------------ */
/* Skema field teknis per kategori                                     */
/* ------------------------------------------------------------------ */
const TECH_FIELDS = {
  cpu: [
    { key: 'socket', label: 'Socket', type: 'select', options: SOCKETS, hint: 'Harus cocok dengan socket motherboard.' },
    { key: 'cores', label: 'Jumlah core', type: 'number', int: true, min: 2, max: 128 },
    { key: 'threads', label: 'Jumlah thread', type: 'number', int: true, min: 2, max: 256 },
    { key: 'baseClock', label: 'Base clock', type: 'text', placeholder: '4.2 GHz' },
    { key: 'boostClock', label: 'Boost clock', type: 'text', placeholder: '5.6 GHz' },
    { key: 'multiScore', label: 'Skor multi-thread', type: 'number', min: 0, max: 100, suffix: '/100' },
    { key: 'singleScore', label: 'Skor single-thread', type: 'number', min: 0, max: 100, suffix: '/100' },
    { key: 'fpsCap', label: 'Batas FPS CPU (fpsCap)', type: 'number', int: true, min: 30, max: 400, suffix: 'fps', hint: 'Batas atas frame rate yang bisa disuapi CPU.' },
    { key: 'igpu', label: 'Grafis terintegrasi (iGPU)', type: 'check', hint: 'Prosesor memiliki grafis terintegrasi', wide: true },
  ],
  motherboard: [
    { key: 'socket', label: 'Socket', type: 'select', options: SOCKETS },
    { key: 'formFactor', label: 'Form factor', type: 'select', options: FORM_FACTORS },
    { key: 'memType', label: 'Tipe memori', type: 'select', options: MEM_TYPES },
    { key: 'chipset', label: 'Chipset', type: 'text', placeholder: 'B650' },
    { key: 'dimmSlots', label: 'Slot DIMM', type: 'number', int: true, min: 1, max: 8 },
    { key: 'm2Slots', label: 'Slot M.2', type: 'number', int: true, min: 0, max: 8 },
    { key: 'maxMemSpeed', label: 'Kecepatan memori maksimum', type: 'number', int: true, min: 1000, max: 14000, suffix: 'MT/s' },
    { key: 'wifi', label: 'Wi-Fi terpasang', type: 'check', hint: 'Motherboard memiliki modul Wi-Fi', wide: true },
  ],
  ram: [
    { key: 'ramType', label: 'Tipe memori', type: 'select', options: MEM_TYPES },
    { key: 'capacityGB', label: 'Kapasitas total', type: 'number', int: true, min: 1, max: 512, suffix: 'GB' },
    { key: 'modules', label: 'Jumlah modul (stick)', type: 'number', int: true, min: 1, max: 8, suffix: '×' },
    { key: 'speedMTs', label: 'Kecepatan', type: 'number', int: true, min: 1000, max: 14000, suffix: 'MT/s' },
    { key: 'casLatency', label: 'CAS Latency', type: 'number', int: true, min: 1, max: 60, placeholder: '32' },
  ],
  gpu: [
    { key: 'vramGB', label: 'VRAM', type: 'number', int: true, min: 1, max: 96, suffix: 'GB' },
    { key: 'lengthMm', label: 'Panjang kartu', type: 'number', int: true, min: 100, max: 450, suffix: 'mm' },
    { key: 'slotWidth', label: 'Lebar slot', type: 'number', min: 1, max: 5, step: 0.1, suffix: 'slot' },
    { key: 'fps1080', label: 'Estimasi FPS 1080p', type: 'number', int: true, min: 0, max: 600, suffix: 'fps' },
    { key: 'fps1440', label: 'Estimasi FPS 1440p', type: 'number', int: true, min: 0, max: 600, suffix: 'fps' },
    { key: 'fps4k', label: 'Estimasi FPS 4K', type: 'number', int: true, min: 0, max: 600, suffix: 'fps' },
    { key: 'renderScore', label: 'Skor render', type: 'number', min: 0, max: 100, suffix: '/100' },
    { key: 'rayScore', label: 'Skor ray tracing', type: 'number', min: 0, max: 100, suffix: '/100' },
    { key: 'aiScore', label: 'Skor akselerasi AI', type: 'number', min: 0, max: 100, suffix: '/100' },
  ],
  storage: [
    { key: 'capacityGB', label: 'Kapasitas', type: 'number', int: true, min: 100, max: 16000, suffix: 'GB' },
    { key: 'interfaceLabel', label: 'Antarmuka', type: 'text', placeholder: 'PCIe Gen5 ×4' },
    { key: 'readMBs', label: 'Kecepatan baca', type: 'number', int: true, min: 0, max: 30000, suffix: 'MB/s' },
    { key: 'writeMBs', label: 'Kecepatan tulis', type: 'number', int: true, min: 0, max: 30000, suffix: 'MB/s' },
    { key: 'tbw', label: 'Ketahanan tulis', type: 'number', int: true, min: 0, max: 10000, suffix: 'TBW' },
  ],
  psu: [
    { key: 'wattage', label: 'Kapasitas daya', type: 'number', int: true, min: 100, max: 3000, suffix: 'W' },
    { key: 'efficiency', label: 'Sertifikasi efisiensi', type: 'select', options: ['80+ White', '80+ Bronze', '80+ Gold', '80+ Platinum', '80+ Titanium'] },
    { key: 'modular', label: 'Kabel', type: 'select', options: ['Full-Modular', 'Semi-Modular', 'Non-Modular'] },
  ],
  cooling: [
    { key: 'coolerType', label: 'Jenis pendingin', type: 'select', options: ['aio', 'air'], labels: { aio: 'AIO (liquid)', air: 'Udara (air cooler)' } },
    { key: 'radiatorMm', label: 'Ukuran radiator', type: 'number', int: true, min: 120, max: 480, step: 1, suffix: 'mm', when: 'aio' },
    { key: 'heightMm', label: 'Tinggi tower cooler', type: 'number', int: true, min: 40, max: 220, suffix: 'mm', when: 'air' },
    { key: 'noiseDba', label: 'Kebisingan', type: 'number', min: 10, max: 60, step: 0.1, suffix: 'dBA' },
    { key: 'fanCount', label: 'Jumlah kipas', type: 'number', int: true, min: 1, max: 6, suffix: 'kipas' },
    { key: 'socketSupport', label: 'Dukungan socket', type: 'checks', options: COOLER_SOCKETS, wide: true },
  ],
  case: [
    { key: 'formFactors', label: 'Dukungan motherboard', type: 'checks', options: FORM_FACTORS, wide: true },
    { key: 'maxGpuLengthMm', label: 'Panjang GPU maksimum', type: 'number', int: true, min: 100, max: 500, suffix: 'mm' },
    { key: 'maxCoolerHeightMm', label: 'Tinggi cooler maksimum', type: 'number', int: true, min: 40, max: 250, suffix: 'mm' },
    { key: 'maxRadiatorMm', label: 'Radiator maksimum', type: 'number', int: true, min: 0, max: 480, suffix: 'mm' },
    { key: 'airflow', label: 'Skor aliran udara', type: 'number', int: true, min: 0, max: 100, suffix: '/100' },
  ],
};

/* ------------------------------------------------------------------ */
/* Helper data                                                         */
/* ------------------------------------------------------------------ */
const capLabel = (gb) => {
  const n = Number(gb) || 0;
  return n >= 1000 && n % 1000 === 0 ? `${n / 1000}TB` : `${n}GB`;
};

function autoBrief(cat, p) {
  switch (cat) {
    case 'cpu':
      return `${p.cores}-Core / ${p.threads}-Thread · ${p.socket} · ${p.tdp}W TDP`;
    case 'motherboard':
      return `${p.formFactor} · ${p.socket} · ${p.chipset} · ${p.memType}`;
    case 'ram':
      return `${capLabel(p.capacityGB)} (${p.modules}×) · ${p.ramType}-${p.speedMTs} · CL${p.casLatency}`;
    case 'gpu':
      return `${p.vramGB}GB VRAM · ${p.lengthMm} mm · ${p.tdp}W TDP`;
    case 'storage':
      return `${capLabel(p.capacityGB)} · ${p.interfaceLabel} · ${formatNumber(p.readMBs)} MB/s`;
    case 'psu':
      return `${p.wattage}W · ${p.efficiency} · ${p.modular}`;
    case 'cooling':
      return p.coolerType === 'aio'
        ? `${p.radiatorMm}mm AIO · ${p.fanCount} kipas · ${p.noiseDba} dBA`
        : `Udara ${p.heightMm}mm · ${p.fanCount} kipas · ${p.noiseDba} dBA`;
    case 'case':
      return `${(p.formFactors || []).join('/')} · GPU ≤ ${p.maxGpuLengthMm} mm · ${p.maxCoolerHeightMm} mm cooler`;
    default:
      return '';
  }
}

function buildSpecs(cat, p) {
  const rows = [];
  switch (cat) {
    case 'cpu':
      rows.push(['Konfigurasi Core', `${p.cores}-Core / ${p.threads}-Thread`]);
      rows.push(['Soket', p.socket]);
      rows.push(['Clock Dasar / Boost', `${p.baseClock || '—'} / ${p.boostClock || '—'}`]);
      rows.push(['Estimasi TDP', `${p.tdp} W`]);
      rows.push(['Grafis Terintegrasi', p.igpu ? 'Tersedia (iGPU)' : 'Tidak ada']);
      rows.push(['Skor Multi / Single', `${p.multiScore} / ${p.singleScore}`]);
      break;
    case 'motherboard':
      rows.push(['Form Factor', p.formFactor]);
      rows.push(['Soket', p.socket]);
      rows.push(['Chipset', p.chipset]);
      rows.push(['Tipe Memori', `${p.memType} hingga ${formatNumber(p.maxMemSpeed)} MT/s`]);
      rows.push(['Slot DIMM / M.2', `${p.dimmSlots} DIMM · ${p.m2Slots} M.2`]);
      rows.push(['Konektivitas', p.wifi ? 'Wi-Fi terpasang' : 'LAN saja']);
      break;
    case 'ram':
      rows.push(['Kapasitas', `${capLabel(p.capacityGB)} (${p.modules} modul)`]);
      rows.push(['Tipe', p.ramType]);
      rows.push(['Kecepatan', `${p.ramType}-${p.speedMTs}`]);
      rows.push(['Latensi', `CL${p.casLatency}`]);
      break;
    case 'gpu':
      rows.push(['VRAM', `${p.vramGB}GB`]);
      rows.push(['Panjang / Lebar', `${p.lengthMm} mm · ${p.slotWidth} slot`]);
      rows.push(['Estimasi TDP', `${p.tdp} W`]);
      rows.push(['Estimasi FPS', `${p.fps1080} / ${p.fps1440} / ${p.fps4k} (1080p / 1440p / 4K)`]);
      rows.push(['Skor Render / RT / AI', `${p.renderScore} / ${p.rayScore} / ${p.aiScore}`]);
      break;
    case 'storage':
      rows.push(['Kapasitas', `${capLabel(p.capacityGB)} NVMe M.2`]);
      rows.push(['Antarmuka', p.interfaceLabel]);
      rows.push(['Kecepatan Baca / Tulis', `${formatNumber(p.readMBs)} / ${formatNumber(p.writeMBs)} MB/s`]);
      rows.push(['Ketahanan', `${formatNumber(p.tbw)} TBW`]);
      rows.push(['Estimasi TDP', `${p.tdp} W`]);
      break;
    case 'psu':
      rows.push(['Kapasitas Daya', `${p.wattage} W`]);
      rows.push(['Sertifikasi', p.efficiency]);
      rows.push(['Kabel', p.modular]);
      break;
    case 'cooling':
      if (p.coolerType === 'aio') rows.push(['Radiator', `${p.radiatorMm}mm`]);
      else rows.push(['Tinggi', `${p.heightMm} mm`]);
      rows.push(['Konfigurasi', `${p.fanCount} kipas`]);
      rows.push(['Kebisingan', `${p.noiseDba} dBA`]);
      rows.push(['Dukungan Soket', (p.socketSupport || []).join(' / ')]);
      rows.push(['Estimasi TDP', `${p.tdp} W`]);
      break;
    case 'case':
      rows.push(['Dukungan Motherboard', (p.formFactors || []).join(' / ')]);
      rows.push(['Panjang GPU Maksimum', `${p.maxGpuLengthMm} mm`]);
      rows.push(['Tinggi Cooler Maksimum', `${p.maxCoolerHeightMm} mm`]);
      rows.push(['Radiator Maksimum', `${p.maxRadiatorMm} mm`]);
      rows.push(['Skor Aliran Udara', `${p.airflow}/100`]);
      break;
    default:
      break;
  }
  return rows;
}

function stockState(stock) {
  const s = Number(stock) || 0;
  if (s <= 0) return { key: 'out', label: 'Habis', tone: 'low' };
  if (s <= LOW_STOCK) return { key: 'low', label: 'Menipis', tone: 'mid' };
  return { key: 'ok', label: 'Tersedia', tone: 'good' };
}

function hasValue(v) {
  return v !== undefined && v !== null && v !== '';
}

/** Saran ID unik berikutnya untuk kategori tertentu. */
function suggestId(products, category) {
  const prefix = ID_PREFIX[category] || 'RC-ITEM-';
  let max = 0;
  for (const p of products) {
    if (!String(p.id).startsWith(prefix)) continue;
    const n = Number(String(p.id).slice(prefix.length));
    if (Number.isInteger(n) && n > max) max = n;
  }
  let next = max + 1;
  while (products.some((p) => p.id === `${prefix}${String(next).padStart(2, '0')}`)) next += 1;
  return `${prefix}${String(next).padStart(2, '0')}`;
}

const todayLabel = () =>
  new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

class FieldError extends Error {
  constructor(field, message) {
    super(message);
    this.field = field;
  }
}

/* ------------------------------------------------------------------ */
/* View                                                                */
/* ------------------------------------------------------------------ */
export function createAdminView(ctx) {
  let root = null;
  let destroyed = false;
  let busy = false;
  const state = { query: '', category: 'all', stock: 'all' };

  const $ = (id) => root?.querySelector(`#${id}`) || null;
  const allProducts = () => ctx.products || [];
  const byId = () => new Map(allProducts().map((p) => [p.id, p]));
  const isFallback = () => Boolean(ctx.catalogFallback && ctx.store.mode === 'firebase');
  const canEditCatalog = () => ctx.user?.role === 'admin' && !isFallback();

  /* ------------------------------------------------------------------ */
  /* Denied state (bukan admin)                                          */
  /* ------------------------------------------------------------------ */
  function deniedMarkup() {
    const demo = ctx.store.mode === 'demo';
    return `
      <main id="app-main" class="page-main admin-page">
        <div class="shell">
          <section class="denied-card" aria-labelledby="denied-title">
            <span class="denied-icon" aria-hidden="true">${ICONS.lock}</span>
            <p class="hero-kicker">Akses terbatas</p>
            <h1 id="denied-title" class="denied-title">Halaman ini khusus admin studio.</h1>
            <p class="denied-text">
              Anda masuk sebagai <strong>${esc(ctx.user?.name || 'Pengguna')}</strong>
              (${esc(ctx.user?.email || '—')}) dengan peran <strong>Perakit</strong>.
              Pengelolaan katalog dan stok hanya bisa dilakukan akun ber-role <code>admin</code>.
            </p>
            ${
              demo
                ? `<div class="denied-tip"><strong>Mode Demo:</strong> keluar dari akun ini lalu masuk memakai akun admin
                    <code>admin@rakit.core</code> / <code>admin12345</code>.</div>`
                : `<div class="denied-tip"><strong>Firebase:</strong> minta pemilik proyek mengatur dokumen
                    <code>users/{uid Anda}</code> di Firestore Console dengan field <code>role: "admin"</code>, lalu muat ulang halaman ini.</div>`
            }
            <div class="denied-actions">
              <a class="btn btn-primary" href="/rakit" data-nav>Kembali ke Builder ${ICONS.arrowRight}</a>
              <a class="btn btn-ghost" href="/" data-nav>Beranda</a>
            </div>
          </section>
        </div>
        ${footerMarkup()}
      </main>`;
  }

  function footerMarkup() {
    return `
      <footer class="site-footer">
        <div class="shell footer-inner">
          <div class="footer-brand">
            <span class="brand-word">rakit<span class="brand-dot">.</span>core</span>
            <p>Komponen presisi untuk ruang kerja yang tenang.</p>
          </div>
          <div class="footer-meta">
            <p>Panel admin · ${ctx.store.mode === 'firebase' ? 'Data tersimpan di Firebase Firestore.' : 'Mode Demo · data tersimpan di localStorage peramban ini.'}</p>
            <p>Perubahan katalog dan stok langsung tercermin di halaman koleksi dan Builder.</p>
          </div>
        </div>
      </footer>`;
  }

  /* ------------------------------------------------------------------ */
  /* Derived data                                                        */
  /* ------------------------------------------------------------------ */
  function visibleProducts() {
    const tokens = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return allProducts().filter((p) => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      const st = stockState(p.stock).key;
      if (state.stock === 'low' && st !== 'low') return false;
      if (state.stock === 'out' && st !== 'out') return false;
      if (state.stock === 'ok' && st !== 'ok') return false;
      if (!tokens.length) return true;
      const hay = `${p.name} ${p.id} ${p.sku || ''} ${p.brand || ''} ${categoryLabel(p.category)} ${p.brief || ''} ${p.desc || ''}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
  }

  /* ------------------------------------------------------------------ */
  /* Template                                                            */
  /* ------------------------------------------------------------------ */
  function template() {
    const user = ctx.user;
    return `
      <main id="app-main" class="page-main admin-page">
        <section class="admin-hero">
          <div class="shell admin-hero-inner">
            <div>
              <p class="hero-kicker">Admin studio · ${esc(todayLabel())}</p>
              <h1 class="admin-title">Kelola <span class="hero-title-accent">katalog &amp; stok.</span></h1>
              <p class="admin-sub">
                Halo, <strong>${esc(user.name)}</strong>. Tambah, sunting, atau hapus komponen dan atur stoknya —
                perubahan langsung terbaca oleh halaman koleksi dan Builder.
              </p>
            </div>
            <div class="admin-hero-actions">
              <button type="button" class="btn btn-ghost" data-admin-seed>${ICONS.sparkle}<span>Muat katalog bawaan</span></button>
              <button type="button" class="btn btn-primary" data-add-product>${ICONS.plus}<span>Tambah komponen</span></button>
            </div>
          </div>
        </section>

        <div class="shell admin-body">
          <div id="adm-notice"></div>
          <div id="adm-stats" class="admin-stats" aria-label="Ringkasan inventori"></div>

          <section class="panel admin-panel" aria-labelledby="adm-list-title">
            <div class="admin-toolbar">
              <div class="admin-toolbar-head">
                <div>
                  <h2 id="adm-list-title" class="panel-title">Daftar komponen</h2>
                  <p class="panel-sub" id="adm-count" aria-live="polite">—</p>
                </div>
              </div>
              <div class="admin-filters">
                <label class="tool-search admin-search" for="adm-search">
                  ${ICONS.search}
                  <span class="visually-hidden">Cari komponen</span>
                  <input id="adm-search" type="search" placeholder="Cari nama, SKU, kategori…" autocomplete="off" />
                </label>
                <label class="tool-sort" for="adm-cat">
                  <span class="visually-hidden">Filter kategori</span>
                  <select id="adm-cat">
                    <option value="all">Semua kategori</option>
                    ${CATEGORIES.map((c) => `<option value="${c.key}">${esc(c.label)}</option>`).join('')}
                  </select>
                  <svg viewBox="0 0 20 20" width="14" height="14" fill="none" aria-hidden="true"><path d="m5.5 8 4.5 4.5L14.5 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </label>
                <label class="tool-sort" for="adm-stock">
                  <span class="visually-hidden">Filter status stok</span>
                  <select id="adm-stock">
                    <option value="all">Semua stok</option>
                    <option value="ok">Tersedia</option>
                    <option value="low">Menipis (≤${LOW_STOCK})</option>
                    <option value="out">Habis</option>
                  </select>
                  <svg viewBox="0 0 20 20" width="14" height="14" fill="none" aria-hidden="true"><path d="m5.5 8 4.5 4.5L14.5 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </label>
              </div>
            </div>
            <div id="adm-table-host"></div>
          </section>
        </div>

        <p class="visually-hidden" id="adm-live" role="status" aria-live="polite"></p>
        ${footerMarkup()}
      </main>`;
  }

  /* ------------------------------------------------------------------ */
  /* Notice + stats                                                      */
  /* ------------------------------------------------------------------ */
  function refreshNotice() {
    const host = $('adm-notice');
    if (!host) return;
    const firebase = ctx.store.mode === 'firebase';
    if (isFallback()) {
      host.innerHTML = `
        <div class="admin-notice is-warn" role="note">
          <span class="notice-icon" aria-hidden="true">${ICONS.alert}</span>
          <div>
            <strong>Koleksi <code>products</code> di Firestore masih kosong.</strong>
            <p>Tampilan sementara memakai katalog bawaan (${SEED_PRODUCTS.length} komponen) yang belum bisa diedit.
            Tekan <em>Muat katalog bawaan</em> untuk menyalinnya ke Firestore, atau <em>Tambah komponen</em> — katalog bawaan akan otomatis disalin lebih dulu.</p>
          </div>
        </div>`;
      return;
    }
    host.innerHTML = firebase
      ? `<div class="admin-notice">
          <span class="notice-icon" aria-hidden="true">${ICONS.sparkle}</span>
          <div>
            <strong>Terhubung ke Firebase Firestore${ctx.store.projectId ? ` · proyek <code>${esc(ctx.store.projectId)}</code>` : ''}.</strong>
            <p>Setiap perubahan komponen dan stok langsung tersimpan di cloud dan terlihat oleh semua pengunjung. Hanya akun dengan <code>users/{uid}.role = "admin"</code> yang diizinkan menulis.</p>
          </div>
        </div>`
      : `<div class="admin-notice">
          <span class="notice-icon" aria-hidden="true">${ICONS.sparkle}</span>
          <div>
            <strong>Mode Demo — data tersimpan di localStorage peramban ini.</strong>
            <p>Perubahan hanya terlihat di peramban ini. Isi <code>VITE_FIREBASE_*</code> di <code>.env</code> untuk beralih ke Firebase Auth + Firestore tanpa mengubah kode.</p>
          </div>
        </div>`;
  }

  function refreshStats() {
    const host = $('adm-stats');
    if (!host) return;
    const list = allProducts();
    const totalStock = list.reduce((n, p) => n + (Number(p.stock) || 0), 0);
    const low = list.filter((p) => stockState(p.stock).key === 'low').length;
    const out = list.filter((p) => stockState(p.stock).key === 'out').length;
    const value = list.reduce((n, p) => n + (Number(p.price) || 0) * (Number(p.stock) || 0), 0);
    const cats = new Set(list.map((p) => p.category)).size;
    const cards = [
      { label: 'Total komponen', value: formatNumber(list.length), sub: `${cats} dari ${CATEGORIES.length} kategori terisi`, tone: 'neutral' },
      { label: 'Total stok', value: formatNumber(totalStock), sub: 'unit siap dikirim', tone: 'neutral' },
      { label: 'Stok menipis', value: formatNumber(low), sub: `≤ ${LOW_STOCK} unit tersisa`, tone: low ? 'mid' : 'neutral' },
      { label: 'Stok habis', value: formatNumber(out), sub: 'tidak dapat dipilih pembeli', tone: out ? 'low' : 'neutral' },
      { label: 'Nilai inventori', value: formatRp(value), sub: 'harga × stok', tone: 'neutral', wide: true },
    ];
    host.innerHTML = cards
      .map(
        (c) => `
      <article class="stat-card${c.wide ? ' stat-wide' : ''} tone-${c.tone}">
        <p class="stat-label">${esc(c.label)}</p>
        <p class="stat-value">${esc(c.value)}</p>
        <p class="stat-sub">${esc(c.sub)}</p>
      </article>`,
      )
      .join('');
  }

  /* ------------------------------------------------------------------ */
  /* Table                                                               */
  /* ------------------------------------------------------------------ */
  function rowMarkup(product) {
    const id = esc(product.id);
    const name = esc(product.name);
    const stock = Math.max(0, Math.trunc(Number(product.stock) || 0));
    const st = stockState(stock);
    const editable = canEditCatalog();
    const dis = editable ? '' : 'disabled';
    return `
      <tr data-row-id="${id}">
        <td data-label="Komponen">
          <div class="adm-prod">
            <span class="adm-thumb" aria-hidden="true">${renderHardwareSVG(modelFor(product))}</span>
            <span class="adm-prod-text">
              <strong>${name}</strong>
              <small>${esc(product.sku || product.id)} · ${esc(product.brand || 'rakit.core')}</small>
            </span>
          </div>
        </td>
        <td data-label="Kategori"><span class="adm-cat">${esc(categoryShort(product.category))}<span class="visually-hidden"> — ${esc(categoryLabel(product.category))}</span></span></td>
        <td data-label="Harga" class="adm-num">${formatRp(product.price)}</td>
        <td data-label="Stok">
          <div class="stock-stepper" role="group" aria-label="Ubah stok ${name}">
            <button type="button" class="stock-btn" data-stock-dec="${id}" aria-label="Kurangi stok ${name}" ${stock <= 0 || !editable ? 'disabled' : ''}>−</button>
            <input class="stock-input" type="number" inputmode="numeric" min="0" max="9999" step="1" value="${stock}" data-stock-input="${id}" aria-label="Stok ${name}" ${dis} />
            <button type="button" class="stock-btn" data-stock-inc="${id}" aria-label="Tambah stok ${name}" ${dis}>+</button>
          </div>
        </td>
        <td data-label="Status"><span class="stock-badge tone-${st.tone}"><i aria-hidden="true"></i>${st.label}</span></td>
        <td data-label="Aksi">
          <div class="row-actions">
            <button type="button" class="icon-btn icon-btn-sm" data-edit-product="${id}" aria-label="Sunting ${name}" title="Sunting komponen" ${dis}>${ICONS.edit}</button>
            <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-delete-product="${id}" aria-label="Hapus ${name}" title="Hapus komponen" ${dis}>${ICONS.trash}</button>
          </div>
        </td>
      </tr>`;
  }

  function refreshTable() {
    const host = $('adm-table-host');
    if (!host) return;
    const all = allProducts();
    const list = visibleProducts();
    const count = $('adm-count');
    if (count) count.textContent = `Menampilkan ${list.length} dari ${all.length} komponen${canEditCatalog() ? '' : ' · katalog bawaan belum disalin ke Firestore'}`;

    if (!all.length) {
      host.innerHTML = `
        <div class="empty-state">
          <p class="empty-title">Katalog masih kosong.</p>
          <p class="empty-note">Tekan <strong>Muat katalog bawaan</strong> untuk menyalin ${SEED_PRODUCTS.length} komponen, atau tambah komponen baru.</p>
        </div>`;
      return;
    }
    if (!list.length) {
      host.innerHTML = `
        <div class="empty-state">
          <p class="empty-title">Tidak ada komponen yang cocok.</p>
          <p class="empty-note">Coba kata kunci lain atau longgarkan filter kategori/status stok.</p>
          <button type="button" class="btn btn-ghost" data-admin-reset-filter>Atur ulang filter</button>
        </div>`;
      return;
    }
    host.innerHTML = `
      <div class="admin-table-wrap">
        <table class="admin-table">
          <caption class="visually-hidden">Daftar komponen rakit.core</caption>
          <thead>
            <tr>
              <th scope="col">Komponen</th>
              <th scope="col">Kategori</th>
              <th scope="col">Harga</th>
              <th scope="col">Stok</th>
              <th scope="col">Status</th>
              <th scope="col"><span class="visually-hidden">Aksi</span><span aria-hidden="true">Aksi</span></th>
            </tr>
          </thead>
          <tbody>${list.map(rowMarkup).join('')}</tbody>
        </table>
      </div>`;
  }

  function refreshAll() {
    if (!root) return;
    refreshNotice();
    refreshStats();
    refreshTable();
  }

  function announce(message) {
    const el = $('adm-live');
    if (!el) return;
    el.textContent = '';
    requestAnimationFrame(() => {
      if (el.isConnected) el.textContent = message;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Stock quick edit                                                    */
  /* ------------------------------------------------------------------ */
  async function commitStock(id, value, focusSel = '') {
    const product = byId().get(id);
    if (!product || busy) return;
    const raw = Number(value);
    if (!Number.isFinite(raw)) {
      refreshTable();
      return;
    }
    const next = Math.max(0, Math.min(9999, Math.trunc(raw)));
    if (next === (Number(product.stock) || 0)) {
      // Samakan tampilan input bila nilai di-clamp.
      const input = root?.querySelector(`[data-stock-input="${CSS.escape(id)}"]`);
      if (input && Number(input.value) !== next) input.value = String(next);
      return;
    }
    busy = true;
    try {
      await ctx.store.saveProduct({ ...product, stock: next });
      await ctx.refreshProducts();
      if (destroyed || !root) return;
      refreshAll();
      const focusEl = focusSel ? root.querySelector(focusSel) : null;
      focusEl?.focus({ preventScroll: true });
      announce(`Stok ${product.name} diperbarui menjadi ${next}.`);
      ctx.showToast(`Stok ${product.name}: ${next} unit.`);
    } catch (error) {
      console.warn('Gagal memperbarui stok:', error);
      if (root) refreshAll();
      ctx.showToast('Gagal menyimpan stok. Periksa koneksi atau aturan Firestore.');
    } finally {
      busy = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Product modal (tambah / sunting)                                    */
  /* ------------------------------------------------------------------ */
  function fieldValue(f, product) {
    const v = product?.[f.key];
    if (f.type === 'check') return Boolean(v);
    if (f.type === 'checks') return Array.isArray(v) ? v : [];
    if (f.type === 'number') {
      if (hasValue(v)) return String(v);
      return '';
    }
    if (f.type === 'select') {
      if (hasValue(v) && !f.options.includes(String(v))) return String(v);
      return hasValue(v) ? String(v) : f.options[0];
    }
    return hasValue(v) ? String(v) : '';
  }

  function renderField(f, product) {
    const id = `pf-${f.key}`;
    const value = fieldValue(f, product);
    const wide = f.wide || f.type === 'checks' ? ' field-wide' : '';
    const when = f.when ? ` data-when-visible="${f.when}"` : '';
    if (f.type === 'check') {
      return `
        <div class="field field-check${wide}"${when}>
          <label class="check-switch" for="${id}">
            <input id="${id}" name="${f.key}" type="checkbox" ${value ? 'checked' : ''} />
            <span class="check-switch-ui" aria-hidden="true"></span>
            <span class="check-switch-text"><strong>${esc(f.label)}</strong>${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</span>
          </label>
        </div>`;
    }
    let control = '';
    if (f.type === 'select') {
      const opts = value && !f.options.includes(value) ? [value, ...f.options] : f.options;
      control = `<select id="${id}" name="${f.key}">${opts
        .map((o) => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${esc(f.labels?.[o] || o)}</option>`)
        .join('')}</select>`;
    } else if (f.type === 'checks') {
      control = `<div class="check-chips" role="group" aria-label="${esc(f.label)}">${f.options
        .map(
          (o) => `<label class="check-chip"><input type="checkbox" name="${f.key}" value="${esc(o)}" ${value.includes(o) ? 'checked' : ''} /><span>${esc(o)}</span></label>`,
        )
        .join('')}</div>`;
    } else if (f.type === 'number') {
      control = `<input id="${id}" name="${f.key}" type="number" inputmode="decimal" step="${f.step || 1}" min="${f.min ?? 0}"${
        f.max != null ? ` max="${f.max}"` : ''
      } value="${esc(value)}" placeholder="${esc(f.placeholder || '')}" />`;
    } else {
      control = `<input id="${id}" name="${f.key}" type="text" value="${esc(value)}" placeholder="${esc(f.placeholder || '')}" maxlength="80" />`;
    }
    return `
      <div class="field${wide}"${when}>
        <label for="${id}">${esc(f.label)}${f.type === 'checks' ? ' <span class="field-opt">boleh lebih dari satu</span>' : ''}</label>
        ${
          f.type === 'checks'
            ? control
            : `<div class="input-wrap${f.suffix ? ' has-suffix' : ''}">${control}${f.suffix ? `<span class="input-suffix" aria-hidden="true">${esc(f.suffix)}</span>` : ''}</div>`
        }
        ${f.hint && f.type !== 'check' ? `<p class="field-hint">${esc(f.hint)}</p>` : ''}
      </div>`;
  }

  function techMarkup(category, product) {
    const fields = TECH_FIELDS[category] || [];
    return `<div class="form-grid">${fields.map((f) => renderField(f, product)).join('')}</div>`;
  }

  function syncWhen(scope) {
    const typeSel = scope.querySelector('#pf-coolerType');
    if (!typeSel) return;
    const type = typeSel.value;
    scope.querySelectorAll('[data-when-visible]').forEach((el) => {
      el.hidden = el.dataset.whenVisible !== type;
    });
  }

  function readProductForm(form, category, original) {
    const fd = new FormData(form);
    const str = (key) => String(fd.get(key) ?? '').trim();

    const name = str('name');
    if (name.length < 2) throw new FieldError('name', 'Nama komponen minimal 2 karakter.');
    const brand = str('brand') || 'rakit.core';
    const priceRaw = str('price');
    const price = Number(priceRaw);
    if (priceRaw === '' || !Number.isFinite(price) || price < 0 || price > 1000000000 || !Number.isInteger(price)) {
      throw new FieldError('price', 'Harga harus berupa angka bulat rupiah 0–1.000.000.000.');
    }
    const stockRaw = str('stock');
    const stock = Number(stockRaw);
    if (stockRaw === '' || !Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock) || stock > 99999) {
      throw new FieldError('stock', 'Stok harus berupa angka bulat 0–99999.');
    }

    const tech = {};
    for (const f of TECH_FIELDS[category] || []) {
      // Field bersyarat (mis. radiatorMm hanya untuk AIO, heightMm hanya untuk
      // pendingin udara) disembunyikan; jangan paksa diisi. Nilai yang tidak
      // berlaku dinormalisasi ke 0 di bawah.
      if (f.when && f.when !== tech.coolerType) continue;
      if (f.type === 'check') {
        tech[f.key] = Boolean(form.elements[f.key]?.checked);
      } else if (f.type === 'checks') {
        const picked = [...form.querySelectorAll(`input[name="${f.key}"]:checked`)].map((el) => el.value);
        if (!picked.length) throw new FieldError(f.key, `Pilih minimal satu opsi untuk ${f.label.toLowerCase()}.`);
        tech[f.key] = picked;
      } else if (f.type === 'number') {
        const raw = String(form.elements[f.key]?.value ?? '').trim();
        const num = Number(raw);
        if (raw === '' || !Number.isFinite(num)) throw new FieldError(f.key, `${f.label} harus berupa angka.`);
        if (f.int && !Number.isInteger(num)) throw new FieldError(f.key, `${f.label} harus berupa bilangan bulat.`);
        if (f.min != null && num < f.min) throw new FieldError(f.key, `${f.label} minimal ${f.min}${f.suffix ? ` ${f.suffix}` : ''}.`);
        if (f.max != null && num > f.max) throw new FieldError(f.key, `${f.label} maksimal ${f.max}${f.suffix ? ` ${f.suffix}` : ''}.`);
        tech[f.key] = Math.round(num * 100) / 100;
      } else if (f.type === 'select') {
        tech[f.key] = str(f.key) || f.options[0];
      } else {
        const v = str(f.key);
        if (!v) throw new FieldError(f.key, `${f.label} belum diisi.`);
        tech[f.key] = v;
      }
    }

    // Normalisasi pendingin sesuai jenisnya.
    let tdp = Math.max(0, Math.round(Number(str('tdp')) || 0));
    if (category === 'cooling') {
      if (tech.coolerType === 'aio') tech.heightMm = 0;
      else tech.radiatorMm = 0;
      tdp = tdp || 15;
    }
    if (category === 'psu' || category === 'case') tdp = 0;
    if (category === 'motherboard' && !tdp) tdp = 25;
    if (category === 'ram' && !tdp) tdp = 10;
    if (category === 'storage' && !tdp) tdp = 8;

    const merged = { ...tech, tdp };
    const specs = buildSpecs(category, merged);
    const brief = str('brief') || autoBrief(category, merged);
    const desc = str('desc') || `${categoryLabel(category)} ${name} dari ${brand} untuk rakitan PC yang tenang dan presisi.`;
    const model = category === 'cooling' ? (tech.coolerType === 'aio' ? 'aio' : 'air') : MODEL_KEY[category];

    return {
      ...(original || {}),
      ...tech,
      name,
      brand,
      category,
      model,
      price,
      stock,
      tdp,
      brief,
      desc,
      specs,
    };
  }

  function openProductModal(existing = null) {
    if (!canEditCatalog()) {
      ctx.showToast(isFallback() ? 'Salin katalog bawaan ke Firestore terlebih dahulu.' : 'Akun Anda tidak memiliki izin mengubah katalog.');
      return;
    }
    const editing = Boolean(existing);
    const category = editing ? existing.category : 'cpu';
    const suggested = editing ? existing.id : suggestId(allProducts(), category);
    const tdpApplicable = (cat) => cat !== 'psu' && cat !== 'case';

    const modal = openModal({
      title: editing ? 'Sunting komponen' : 'Tambah komponen',
      kicker: editing ? 'Katalog · Mode sunting' : 'Katalog · Komponen baru',
      size: 'lg',
      content: `
        <form class="form-stack product-form" id="product-form" novalidate autocomplete="off">
          <div class="pf-id-row">
            <span class="pf-id-label">ID / SKU</span>
            <code class="pf-id" id="pf-id-display">${esc(suggested)}</code>
            <span class="pf-id-note">${editing ? 'ID tidak dapat diubah.' : 'Dibuat otomatis dari kategori.'}</span>
          </div>

          <fieldset class="form-section">
            <legend>Informasi umum</legend>
            <div class="form-grid">
              <div class="field field-wide">
                <label for="pf-category">Kategori</label>
                <div class="input-wrap">
                  <select id="pf-category" name="category" ${editing ? 'disabled' : ''}>
                    ${CATEGORIES.map((c) => `<option value="${c.key}" ${c.key === category ? 'selected' : ''}>${esc(c.label)} (${esc(c.short)})</option>`).join('')}
                  </select>
                </div>
                ${editing ? '<p class="field-hint">Kategori tidak diubah agar field teknis tetap konsisten.</p>' : ''}
              </div>
              <div class="field field-wide">
                <label for="pf-name">Nama komponen</label>
                <input id="pf-name" name="name" type="text" maxlength="80" required placeholder="mis. Monolith R24 Studio" value="${esc(existing?.name || '')}" />
              </div>
              <div class="field">
                <label for="pf-brand">Merek</label>
                <input id="pf-brand" name="brand" type="text" maxlength="40" placeholder="rakit.core" value="${esc(existing?.brand || 'rakit.core')}" />
              </div>
              <div class="field">
                <label for="pf-price">Harga</label>
                <div class="input-wrap has-suffix"><span class="input-prefix" aria-hidden="true">Rp</span><input id="pf-price" name="price" type="number" inputmode="numeric" min="0" step="1000" required placeholder="0" value="${existing?.price ?? ''}" /></div>
              </div>
              <div class="field">
                <label for="pf-stock">Stok</label>
                <div class="input-wrap has-suffix"><input id="pf-stock" name="stock" type="number" inputmode="numeric" min="0" max="99999" step="1" required placeholder="0" value="${existing?.stock ?? 0}" /><span class="input-suffix" aria-hidden="true">unit</span></div>
              </div>
              <div class="field" id="pf-tdp-field" ${tdpApplicable(category) ? '' : 'hidden'}>
                <label for="pf-tdp">Estimasi TDP</label>
                <div class="input-wrap has-suffix"><input id="pf-tdp" name="tdp" type="number" inputmode="numeric" min="0" step="1" placeholder="0" value="${existing?.tdp ?? ''}" /><span class="input-suffix" aria-hidden="true">W</span></div>
                <p class="field-hint">Dipakai untuk estimasi daya &amp; suhu.</p>
              </div>
              <div class="field field-wide">
                <label for="pf-brief">Ringkasan singkat <span class="field-opt">opsional — dibuat otomatis bila kosong</span></label>
                <input id="pf-brief" name="brief" type="text" maxlength="120" placeholder="Tampil di kartu koleksi" value="${esc(existing?.brief || '')}" />
              </div>
              <div class="field field-wide">
                <label for="pf-desc">Deskripsi <span class="field-opt">opsional</span></label>
                <textarea id="pf-desc" name="desc" rows="3" maxlength="400" placeholder="Ceritakan keunggulan komponen ini…">${esc(existing?.desc || '')}</textarea>
              </div>
            </div>
          </fieldset>

          <fieldset class="form-section">
            <legend>Spesifikasi teknis · <span id="pf-tech-cat">${esc(categoryLabel(category))}</span></legend>
            <div id="pf-tech">${techMarkup(category, existing || {})}</div>
          </fieldset>

          <p class="form-error" id="pf-error" role="alert" hidden></p>

          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-pf-cancel>Batal</button>
            <button type="submit" class="btn btn-primary" id="pf-submit">${editing ? 'Simpan perubahan' : 'Tambahkan komponen'}</button>
          </div>
        </form>`,
      onClose: () => {},
    });

    const scope = modal.el;
    const form = scope.querySelector('#product-form');
    const errorEl = scope.querySelector('#pf-error');
    const catSel = scope.querySelector('#pf-category');
    const techHost = scope.querySelector('#pf-tech');
    const idDisplay = scope.querySelector('#pf-id-display');
    const tdpField = scope.querySelector('#pf-tdp-field');
    const submit = scope.querySelector('#pf-submit');

    scope.querySelector('[data-pf-cancel]')?.addEventListener('click', () => modal.close('cancel'));

    catSel?.addEventListener('change', () => {
      if (editing) return;
      const cat = catSel.value;
      techHost.innerHTML = techMarkup(cat, {});
      scope.querySelector('#pf-tech-cat').textContent = categoryLabel(cat);
      idDisplay.textContent = suggestId(allProducts(), cat);
      if (tdpField) tdpField.hidden = !tdpApplicable(cat);
      const tdpInput = scope.querySelector('#pf-tdp');
      if (tdpInput) tdpInput.value = '';
      syncWhen(techHost);
      errorEl.hidden = true;
    });

    techHost.addEventListener('change', (event) => {
      if (event.target?.id === 'pf-coolerType') syncWhen(techHost);
    });
    syncWhen(techHost);

    const showError = (message, fieldName = '') => {
      errorEl.hidden = false;
      errorEl.textContent = message;
      if (fieldName) {
        const input = form.elements[fieldName];
        const target = input instanceof RadioNodeList ? input[0] : input;
        if (target && typeof target.focus === 'function') {
          target.focus({ preventScroll: false });
          target.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
        }
      }
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      errorEl.hidden = true;
      const cat = editing ? category : catSel.value;
      let product;
      try {
        product = readProductForm(form, cat, existing);
      } catch (error) {
        if (error instanceof FieldError) {
          showError(error.message, error.field);
          return;
        }
        console.warn('Validasi formulir gagal:', error);
        showError('Formulir belum valid. Periksa kembali isian Anda.');
        return;
      }

      // Bila katalog Firestore masih kosong dan memakai fallback, salin dulu katalog bawaan.
      if (isFallback()) {
        try {
          await ctx.store.importProducts(SEED_PRODUCTS);
        } catch (error) {
          console.warn('Gagal menyalin katalog bawaan:', error);
          showError('Gagal menyalin katalog bawaan ke Firestore. Periksa koneksi dan aturan Firestore.');
          return;
        }
      }

      const id = editing ? existing.id : suggestId(allProducts(), cat);
      const payload = { ...product, id, sku: id };
      submit.disabled = true;
      const originalLabel = submit.textContent;
      submit.textContent = 'Menyimpan…';
      try {
        await ctx.store.saveProduct(payload);
        await ctx.refreshProducts();
        if (destroyed) return;
        modal.close('saved');
        refreshAll();
        ctx.showToast(editing ? `Komponen “${payload.name}” diperbarui.` : `Komponen “${payload.name}” ditambahkan.`);
        announce(editing ? `${payload.name} diperbarui.` : `${payload.name} ditambahkan ke katalog.`);
        root?.querySelector(`[data-row-id="${CSS.escape(id)}"] [data-edit-product]`)?.focus({ preventScroll: true });
      } catch (error) {
        console.warn('Gagal menyimpan komponen:', error);
        showError('Gagal menyimpan komponen ke penyimpanan. Periksa koneksi internet atau aturan Firestore (hanya admin yang boleh menulis).');
        submit.disabled = false;
        submit.textContent = originalLabel;
      }
    });

    // Fokus awal ke nama komponen.
    requestAnimationFrame(() => {
      const nameInput = scope.querySelector('#pf-name');
      nameInput?.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Delete & seed                                                       */
  /* ------------------------------------------------------------------ */
  async function deleteProduct(id) {
    if (!canEditCatalog() || busy) return;
    const product = byId().get(id);
    if (!product) return;
    const ok = await confirmDialog({
      title: 'Hapus komponen dari katalog?',
      message: `“${product.name}” (${product.sku || product.id}) akan dihapus permanen. Rakitan tersimpan yang memakainya akan kehilangan komponen ini saat dimuat.`,
      confirmText: 'Hapus komponen',
    });
    if (!ok || destroyed || !root) return;
    busy = true;
    try {
      await ctx.store.deleteProduct(id);
      await ctx.refreshProducts();
      if (destroyed || !root) return;
      refreshAll();
      ctx.showToast(`Komponen “${product.name}” dihapus.`);
      announce(`${product.name} dihapus dari katalog.`);
    } catch (error) {
      console.warn('Gagal menghapus komponen:', error);
      ctx.showToast('Gagal menghapus komponen. Periksa koneksi atau aturan Firestore.');
    } finally {
      busy = false;
    }
  }

  async function seedCatalog() {
    if (busy || ctx.user?.role !== 'admin') return;
    const ok = await confirmDialog({
      title: 'Muat katalog bawaan?',
      message: `Seluruh ${SEED_PRODUCTS.length} komponen bawaan akan disalin ke katalog. Komponen dengan ID yang sama akan ditimpa dengan data bawaan (termasuk stok dan harga), komponen khusus yang Anda tambahkan tetap aman.`,
      confirmText: 'Muat katalog bawaan',
      tone: 'primary',
    });
    if (!ok || destroyed || !root) return;
    busy = true;
    try {
      const count = await ctx.store.importProducts(SEED_PRODUCTS);
      await ctx.refreshProducts();
      if (destroyed || !root) return;
      refreshAll();
      ctx.showToast(`${count} komponen bawaan dimuat ke katalog.`);
      announce(`${count} komponen bawaan berhasil dimuat.`);
    } catch (error) {
      console.warn('Gagal memuat katalog bawaan:', error);
      ctx.showToast('Gagal memuat katalog bawaan. Periksa koneksi atau aturan Firestore.');
    } finally {
      busy = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */
  function bindEvents() {
    const search = $('adm-search');
    search?.addEventListener('input', () => {
      state.query = search.value;
      refreshTable();
    });
    $('adm-cat')?.addEventListener('change', (event) => {
      state.category = event.target.value;
      refreshTable();
    });
    $('adm-stock')?.addEventListener('change', (event) => {
      state.stock = event.target.value;
      refreshTable();
    });

    root.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      if (target.closest('[data-add-product]')) {
        openProductModal(null);
        return;
      }
      if (target.closest('[data-admin-seed]')) {
        seedCatalog();
        return;
      }
      if (target.closest('[data-admin-reset-filter]')) {
        state.query = '';
        state.category = 'all';
        state.stock = 'all';
        if (search) search.value = '';
        const catSel = $('adm-cat');
        const stockSel = $('adm-stock');
        if (catSel) catSel.value = 'all';
        if (stockSel) stockSel.value = 'all';
        refreshTable();
        search?.focus({ preventScroll: true });
        return;
      }

      const editBtn = target.closest('[data-edit-product]');
      if (editBtn) {
        if (editBtn.disabled) return;
        openProductModal(byId().get(editBtn.dataset.editProduct) || null);
        return;
      }
      const delBtn = target.closest('[data-delete-product]');
      if (delBtn) {
        if (delBtn.disabled) return;
        deleteProduct(delBtn.dataset.deleteProduct);
        return;
      }
      const dec = target.closest('[data-stock-dec]');
      if (dec && !dec.disabled) {
        const id = dec.dataset.stockDec;
        const product = byId().get(id);
        if (product) commitStock(id, (Number(product.stock) || 0) - 1, `[data-stock-dec="${CSS.escape(id)}"]`);
        return;
      }
      const inc = target.closest('[data-stock-inc]');
      if (inc && !inc.disabled) {
        const id = inc.dataset.stockInc;
        const product = byId().get(id);
        if (product) commitStock(id, (Number(product.stock) || 0) + 1, `[data-stock-inc="${CSS.escape(id)}"]`);
        return;
      }
    });

    root.addEventListener('change', (event) => {
      const input = event.target instanceof Element ? event.target.closest('[data-stock-input]') : null;
      if (input) {
        commitStock(input.dataset.stockInput, input.value, `[data-stock-input="${CSS.escape(input.dataset.stockInput)}"]`);
      }
    });

    root.addEventListener('keydown', (event) => {
      const input = event.target instanceof Element ? event.target.closest('[data-stock-input]') : null;
      if (!input) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        input.blur();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */
  function render(container) {
    root = container;
    destroyed = false;
    if (ctx.user?.role !== 'admin') {
      root.innerHTML = deniedMarkup();
      return;
    }
    root.innerHTML = template();
    bindEvents();
    refreshAll();
  }

  function destroy() {
    destroyed = true;
    root = null;
  }

  return { render, destroy };
}
