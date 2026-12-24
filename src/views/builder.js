// Halaman Builder: "Build Your Own PC" dengan pratinjau 3D rakitan utuh,
// pemilih komponen per kategori, grafik performa/daya/termal, pemeriksaan
// kompatibilitas, penyimpanan rakitan, dan simulasi pesanan.

import { CATEGORIES, categoryLabel, categoryShort, formatRp, modelFor } from '../data/products.js';
import { analyzeBuild, productHighlights } from '../lib/analyze.js';
import { BuildViewer } from '../lib/build-viewer.js';
import { renderHardwareSVG } from '../lib/fallback-svg.js';
import { esc, formatDateTime } from '../lib/html.js';
import { ICONS } from '../ui/chrome.js';
import { fpsChart, meterRow, noiseBar, scoreRing, tempBar } from '../ui/charts.js';
import { confirmDialog, openModal } from '../ui/modal.js';
import { HANDOFF_KEY } from './landing.js';

const DRAFT_PREFIX = 'rakit.core.builder.draft.v1.';
const ORDER = CATEGORIES.map((c) => c.key);
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const CATEGORY_HELP = {
  cpu: 'Otak rakitan — menentukan kompatibilitas socket dengan motherboard dan skor produktivitas.',
  motherboard: 'Fondasi semua komponen: socket CPU, tipe memori, jumlah slot DIMM, dan slot M.2.',
  ram: 'Kapasitas dan kecepatan memori untuk gaming, multitasking, dan aplikasi berat.',
  gpu: 'Penentu performa grafis, frame rate, dan akselerasi ray tracing serta AI.',
  storage: 'Penyimpanan NVMe M.2 untuk sistem operasi, game, dan proyek kreatif.',
  psu: 'Catu daya dengan kapasitas yang menutup estimasi TDP plus margin aman 25%.',
  cooling: 'Pendingin udara atau AIO yang sesuai socket, ruang casing, dan tingkat kebisingan.',
  case: 'Casing yang menentukan ruang GPU, tinggi cooler, radiator, dan aliran udara.',
};

const CHECK_ICONS = {
  ok: ICONS.check,
  warn: ICONS.alert,
  bad: ICONS.close,
  idle: ICONS.sparkle,
};

const emptyItems = () => Object.fromEntries(ORDER.map((k) => [k, null]));

function tagTone(status) {
  if (status === 'bad') return 'low';
  if (status === 'warn') return 'mid';
  if (status === 'ok') return 'good';
  return 'idle';
}

export function createBuilderView(ctx) {
  let root = null;
  let viewer = null;
  let webglBlocked = false;
  let destroyed = false;
  let build = emptyItems();
  let analysis = analyzeBuild(build);
  let active = 'cpu';
  let loadedBuildId = null;
  let loadedBuildName = '';
  let savedBuilds = [];
  let saving = false;

  const $ = (id) => root?.querySelector(`#${id}`) || null;
  const byId = () => new Map(ctx.products.map((p) => [p.id, p]));
  const uid = () => ctx.user?.uid || 'guest';

  /* ------------------------------------------------------------------ */
  /* Toast + live region                                                 */
  /* ------------------------------------------------------------------ */
  function showToast(message, ms = 2800) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('is-visible'), ms);
  }

  function announce(message) {
    const el = $('b-live');
    if (!el) return;
    el.textContent = '';
    requestAnimationFrame(() => {
      if (el.isConnected) el.textContent = message;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Draft & handoff                                                     */
  /* ------------------------------------------------------------------ */
  function draftKey() {
    return `${DRAFT_PREFIX}${uid()}`;
  }

  function draftIds() {
    const out = {};
    for (const key of ORDER) if (build[key]) out[key] = build[key].id;
    return out;
  }

  function saveDraft() {
    try {
      localStorage.setItem(draftKey(), JSON.stringify({ items: draftIds(), active, savedAt: Date.now() }));
    } catch {
      /* penyimpanan tidak tersedia */
    }
  }

  function readDraft() {
    try {
      const raw = JSON.parse(localStorage.getItem(draftKey()) || 'null');
      if (!raw || typeof raw !== 'object') return null;
      return raw;
    } catch {
      return null;
    }
  }

  function consumeHandoff() {
    try {
      const raw = JSON.parse(localStorage.getItem(HANDOFF_KEY) || 'null');
      localStorage.removeItem(HANDOFF_KEY);
      if (raw && raw.items && typeof raw.items === 'object') return raw.items;
    } catch {
      /* abaikan */
    }
    return null;
  }

  function applyItems(ids) {
    const catalog = byId();
    build = emptyItems();
    for (const key of ORDER) {
      const id = ids?.[key];
      if (id && catalog.has(id)) build[key] = catalog.get(id);
    }
  }

  function firstEmptyKey(from = -1) {
    for (let step = 1; step <= ORDER.length; step++) {
      const key = ORDER[(from + step + ORDER.length) % ORDER.length];
      if (!build[key]) return key;
    }
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* Viewer                                                              */
  /* ------------------------------------------------------------------ */
  function setSpinButton() {
    const btn = $('b-spin');
    if (!btn) return;
    if (REDUCED) {
      btn.disabled = true;
      btn.setAttribute('aria-pressed', 'false');
      btn.title = 'Dinonaktifkan mengikuti preferensi gerakan berkurang';
      return;
    }
    btn.disabled = webglBlocked || !viewer;
    btn.setAttribute('aria-pressed', String(viewer ? viewer.autoRotateOn : false));
  }

  function initViewer() {
    const host = $('b-viewer-host');
    const loading = $('b-viewer-loading');
    try {
      viewer = new BuildViewer(host, {
        autoRotate: true,
        onAutoRotateChange: (on) => $('b-spin')?.setAttribute('aria-pressed', String(on)),
      });
      viewer.start();
      if (loading) loading.hidden = true;
      $('build-bay')?.classList.add('is-ready');
      root.querySelectorAll('.build-bay [data-needs-viewer]').forEach((el) => {
        el.disabled = false;
      });
    } catch (error) {
      console.warn('Pratinjau 3D Builder tidak tersedia:', error);
      webglBlocked = true;
      viewer = null;
      if (loading) loading.hidden = true;
      if (host) {
        host.innerHTML = `<div class="viewer-fallback">${renderHardwareSVG('case')}<p>WebGL tidak tersedia di peramban ini. Pratinjau 3D diganti ilustrasi casing; pemilihan komponen dan grafik performa tetap berfungsi penuh.</p></div>`;
      }
      $('build-bay')?.classList.add('is-ready');
      root.querySelectorAll('[data-needs-viewer]').forEach((el) => {
        el.disabled = true;
      });
    }
    setSpinButton();
  }

  function refreshViewer() {
    const note = $('b-viewer-note');
    if (viewer) {
      viewer.update(build, active);
    }
    if (note) {
      const count = analysis.count;
      note.textContent = build.case
        ? `${count}/8 komponen terpasang — sorotan mengikuti kategori aktif`
        : 'Pilih casing untuk melihat sasis lengkap — komponen tetap ditata di posisi aslinya';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Top strip                                                           */
  /* ------------------------------------------------------------------ */
  function statusInfo() {
    if (analysis.ready) return { tone: 'good', title: 'Siap dirakit', detail: 'Semua komponen lengkap, kompatibel, dan tersedia.' };
    if (analysis.blocking.length) {
      return { tone: 'low', title: 'Perlu penyesuaian', detail: `${analysis.blocking.length} masalah kompatibilitas harus diperbaiki.` };
    }
    const missingLabels = analysis.missing.map((key) => categoryLabel(key)).join(', ');
    return { tone: 'mid', title: `Belum lengkap · ${analysis.count}/8`, detail: `Masih perlu: ${missingLabels || '—'}.` };
  }

  function refreshTop() {
    const host = $('b-top');
    if (!host) return;
    const status = statusInfo();
    const { scores, power, cooling } = analysis;
    const orderBtn = analysis.ready
      ? `<button type="button" class="btn btn-primary" data-action="order">Kirim simulasi pesanan ${ICONS.arrowRight}</button>`
      : `<button type="button" class="btn btn-primary" data-action="order" disabled title="Lengkapi dan perbaiki kompatibilitas rakitan terlebih dahulu">Kirim simulasi pesanan ${ICONS.arrowRight}</button>`;
    const fourth =
      cooling.cpuTempC != null
        ? { label: 'Suhu CPU (estimasi)', value: `${cooling.cpuTempC} °C` }
        : cooling.gpuTempC != null
          ? { label: 'Suhu GPU (estimasi)', value: `${cooling.gpuTempC} °C` }
          : { label: 'Kebisingan', value: cooling.noiseDba != null ? `${cooling.noiseDba} dBA` : '—' };

    host.innerHTML = `
      <div class="build-strip">
        <div class="build-status is-${status.tone}">
          <span class="status-dot" aria-hidden="true"></span>
          <div>
            <strong>${esc(status.title)}</strong>
            <span>${esc(status.detail)}</span>
          </div>
        </div>
        <dl class="build-stats">
          <div><dt>Total estimasi</dt><dd>${formatRp(analysis.totalPrice)}</dd></div>
          <div><dt>Skor gaming</dt><dd>${scores.gaming ?? '—'}${scores.gaming != null ? '<small>/100</small>' : ''}</dd></div>
          <div><dt>Beban daya</dt><dd>${power.rawTdp} W</dd></div>
          <div><dt>${esc(fourth.label)}</dt><dd>${esc(fourth.value)}</dd></div>
        </dl>
        <div class="build-strip-cta">${orderBtn}</div>
      </div>
      ${loadedBuildName ? `<p class="build-editing">Menyunting rakitan tersimpan: <strong>${esc(loadedBuildName)}</strong></p>` : ''}
      <p class="checkout-message" id="b-order-msg" role="status" hidden></p>`;
    if (pendingOrderMessage) {
      const msg = $('b-order-msg');
      if (msg) {
        msg.hidden = false;
        msg.textContent = pendingOrderMessage;
      }
    }
  }

  let pendingOrderMessage = '';

  /* ------------------------------------------------------------------ */
  /* Slots + installed                                                   */
  /* ------------------------------------------------------------------ */
  function slotTone(key) {
    const mine = analysis.checks.filter((c) => c.parts.includes(key) && c.id !== 'stock');
    if (mine.some((c) => c.status === 'bad')) return 'bad';
    if (mine.some((c) => c.status === 'warn')) return 'warn';
    return '';
  }

  function refreshSlots() {
    const host = $('b-slots');
    if (!host) return;
    host.innerHTML = CATEGORIES.map((cat, index) => {
      const product = build[cat.key];
      const tone = product ? slotTone(cat.key) : '';
      const isActive = active === cat.key;
      const value = product ? product.name : 'Belum dipilih';
      return `
        <button type="button" role="tab" id="slot-tab-${cat.key}" aria-selected="${isActive}" aria-controls="b-picker-panel" tabindex="${isActive ? 0 : -1}"
          class="slot-tab${isActive ? ' is-active' : ''}${product ? ' is-filled' : ''}${tone ? ` is-${tone}` : ''}" data-slot="${cat.key}">
          <span class="slot-num" aria-hidden="true">0${index + 1}</span>
          <span class="slot-text">
            <span class="slot-label">${esc(categoryLabel(cat.key))}</span>
            <span class="slot-value">${esc(value)}</span>
          </span>
          <span class="slot-mark${tone ? ` is-${tone}` : product ? ' is-ok' : ''}" aria-hidden="true">${tone === 'bad' ? '!' : tone === 'warn' ? '!' : product ? '✓' : '·'}</span>
        </button>`;
    }).join('');
  }

  function refreshInstalled() {
    const host = $('b-installed');
    if (!host) return;
    host.innerHTML = `
      <div class="installed-head">
        <span>Komponen terpasang</span>
        <span>${analysis.count}/8</span>
      </div>
      <ul class="installed-grid">
        ${CATEGORIES.map((cat) => {
          const product = build[cat.key];
          const tone = product ? slotTone(cat.key) : '';
          return `<li>
            <button type="button" class="installed-item${product ? ' is-filled' : ''}${tone ? ` is-${tone}` : ''}${active === cat.key ? ' is-active' : ''}" data-focus-cat="${cat.key}" title="${esc(product ? `${product.name} — ganti kategori ${categoryLabel(cat.key)}` : `Pilih ${categoryLabel(cat.key)}`)}">
              <span class="installed-cat">${esc(categoryShort(cat.key))}</span>
              <span class="installed-name">${esc(product ? product.name : '—')}</span>
            </button>
          </li>`;
        }).join('')}
      </ul>`;
  }

  /* ------------------------------------------------------------------ */
  /* Picker                                                              */
  /* ------------------------------------------------------------------ */
  function candidateCheck(product, key) {
    const hypothetical = analyzeBuild({ ...build, [key]: product });
    const mine = hypothetical.checks.filter((c) => c.parts.includes(key) && c.id !== 'stock');
    const bad = mine.find((c) => c.status === 'bad');
    if (bad) return { tone: 'low', label: 'Tidak cocok', detail: bad.detail, icon: ICONS.close };
    const warn = mine.find((c) => c.status === 'warn');
    if (warn) return { tone: 'mid', label: 'Perhatian', detail: warn.detail, icon: ICONS.alert };
    return { tone: 'good', label: 'Cocok', detail: '', icon: ICONS.check };
  }

  function pickerCard(product, key) {
    const selected = build[key]?.id === product.id;
    const out = Number(product.stock) <= 0;
    const compat = out ? null : candidateCheck(product, key);
    const stock = Number(product.stock) || 0;
    const stockLabel = out ? 'Stok habis' : stock <= 3 ? `Sisa ${stock}` : `Stok ${stock}`;
    const highlights = productHighlights(product).filter(Boolean);
    const id = esc(product.id);
    return `
      <article class="pick-card${selected ? ' is-selected' : ''}${out ? ' is-out' : ''}" aria-label="${esc(product.name)}">
        <div class="pick-thumb" aria-hidden="true">${renderHardwareSVG(modelFor(product))}</div>
        <div class="pick-body">
          <div class="pick-meta">
            <span class="pick-brand">${esc(product.brand || 'rakit.core')}</span>
            <span class="pick-sku">${esc(product.sku || product.id)}</span>
          </div>
          <h4 class="pick-name">${esc(product.name)}</h4>
          <p class="pick-brief">${esc(product.brief || '')}</p>
          <div class="pick-specs">${highlights.map((h) => `<span>${esc(h)}</span>`).join('')}</div>
          ${
            compat
              ? `<p class="pick-compat tone-${compat.tone}" title="${esc(compat.detail || compat.label)}">
                  <span class="pick-compat-icon" aria-hidden="true">${compat.icon}</span>
                  <span><strong>${esc(compat.label)}</strong>${compat.detail ? ` — ${esc(compat.detail)}` : ''}</span>
                </p>`
              : `<p class="pick-compat tone-low"><span class="pick-compat-icon" aria-hidden="true">${ICONS.alert}</span><span><strong>Stok habis</strong> — tidak dapat dipilih saat ini.</span></p>`
          }
        </div>
        <div class="pick-side">
          <p class="pick-price">${formatRp(product.price)}</p>
          <p class="pick-stock${out ? ' is-out' : stock <= 3 ? ' is-low' : ''}">${esc(stockLabel)}</p>
          <button type="button" class="btn btn-sm ${selected ? 'btn-ghost' : 'btn-primary'}" data-pick="${id}" ${selected || out ? 'disabled' : ''}>
            ${selected ? `${ICONS.check} Dipilih` : out ? 'Stok habis' : 'Pilih'}
          </button>
        </div>
      </article>`;
  }

  function refreshPicker() {
    const head = $('b-picker-head');
    const list = $('b-picker');
    if (!head || !list) return;
    const cat = CATEGORIES.find((c) => c.key === active) || CATEGORIES[0];
    const step = CATEGORIES.indexOf(cat) + 1;
    const selected = build[active];
    const items = ctx.products.filter((p) => p.category === active);
    head.innerHTML = `
      <div>
        <p class="picker-kicker">Langkah ${step} dari ${CATEGORIES.length}</p>
        <h2 id="picker-title" class="picker-title">${esc(cat.label)}</h2>
        <p class="picker-sub">${esc(CATEGORY_HELP[active] || '')}</p>
      </div>
      ${selected ? `<button type="button" class="chip-btn" data-unpick="${esc(active)}">Lepas pilihan</button>` : ''}`;
    list.setAttribute('aria-labelledby', 'picker-title');
    if (!items.length) {
      list.innerHTML = `<p class="picker-empty">Belum ada komponen ${esc(cat.label.toLowerCase())} di katalog. Admin dapat menambahkannya di halaman Admin.</p>`;
      return;
    }
    list.innerHTML = items.map((p) => pickerCard(p, active)).join('');
  }

  /* ------------------------------------------------------------------ */
  /* Dashboard                                                           */
  /* ------------------------------------------------------------------ */
  function refreshDashboard() {
    const host = $('b-dashboard');
    if (!host) return;
    const { scores, fps, fpsPartial, power, cooling, checks, blocking, warnings, totalPrice, breakdown, missing, lowStock, picked } = analysis;
    const hasCpu = Boolean(build.cpu);
    const hasGpu = Boolean(build.gpu);
    const hasPsu = Boolean(build.psu);

    const perfCard = `
      <article class="dash-card dash-perf" aria-labelledby="dash-perf-title">
        <header class="dash-head">
          <div><h3 id="dash-perf-title" class="dash-title">Skor performa</h3><p class="dash-sub">Gabungan skor komponen terpilih (0–100).</p></div>
        </header>
        <div class="ring-grid">
          ${scoreRing({ value: scores.gaming, label: 'Gaming', sub: fps ? `≈ ${fps.qhd} fps @1440p` : 'Butuh GPU & CPU', tone: 'accent' })}
          ${scoreRing({ value: scores.productivity, label: 'Produktivitas', sub: 'CPU + RAM + SSD', tone: 'mocha' })}
          ${scoreRing({ value: scores.creator, label: 'Creator', sub: 'Render + encode + VRAM', tone: 'accent' })}
          ${scoreRing({ value: scores.rayAi, label: 'Ray Tracing & AI', sub: 'RT + akselerasi AI', tone: 'mocha' })}
        </div>
      </article>`;

    const fpsCard = `
      <article class="dash-card dash-fps" aria-labelledby="dash-fps-title">
        <header class="dash-head">
          <div><h3 id="dash-fps-title" class="dash-title">Estimasi frame rate</h3><p class="dash-sub">${
            hasGpu
              ? `Kelas ${esc(build.gpu.name)}${fpsPartial ? ' — pilih CPU agar batas CPU ikut dihitung' : ' dengan batas CPU terpasang'}`
              : 'Pilih kartu grafis untuk melihat estimasi FPS.'
          }</p></div>
        </header>
        ${fpsChart(fps, { partial: fpsPartial, hasGpu })}
        <p class="dash-note">Estimasi ilustratif pada preset grafis tinggi tanpa upscaling; hasil nyata bergantung pada game dan driver.</p>
      </article>`;

    const powerTone = hasPsu ? (power.tone === 'ok' ? 'good' : 'low') : power.rawTdp > 0 ? 'mid' : 'idle';
    const powerMax = Math.max(power.psuCapacity || 0, power.recommendedPsu || 0, power.rawTdp || 0, 1);
    const powerCard = `
      <article class="dash-card dash-power" aria-labelledby="dash-power-title">
        <header class="dash-head">
          <div><h3 id="dash-power-title" class="dash-title">Daya & catu daya</h3><p class="dash-sub">Perkiraan beban puncak dan kebutuhan PSU.</p></div>
          <span class="status-tag tone-${powerTone}">${esc(power.statusText)}</span>
        </header>
        ${meterRow({
          label: 'Beban estimasi vs acuan daya',
          value: power.rawTdp,
          max: powerMax,
          display: `${power.rawTdp} W`,
          tone: powerTone,
          hint: hasPsu
            ? `Kapasitas PSU ${power.psuCapacity} W · ruang cadangan ${power.marginText}`
            : power.recommendedPsu
              ? `Rekomendasi minimum ${power.recommendedPsu} W — belum ada PSU terpasang`
              : 'Tambahkan komponen untuk menghitung beban daya.',
        })}
        <dl class="kv-grid">
          <div><dt>Estimasi TDP total</dt><dd>${power.rawTdp} W</dd></div>
          <div><dt>Rekomendasi PSU</dt><dd>${power.recommendedPsu ? `${power.recommendedPsu} W` : '—'}</dd></div>
          <div><dt>PSU terpasang</dt><dd>${hasPsu ? `${power.psuCapacity} W` : 'Belum ada'}</dd></div>
          <div><dt>Ruang cadangan</dt><dd>${power.marginText}</dd></div>
        </dl>
        <p class="dash-note">${esc(power.note)}</p>
      </article>`;

    const thermoTone = cooling.thermalScore == null ? 'idle' : cooling.thermalScore >= 72 ? 'good' : cooling.thermalScore >= 45 ? 'mid' : 'low';
    const thermalCard = `
      <article class="dash-card dash-thermal" aria-labelledby="dash-thermal-title">
        <header class="dash-head">
          <div><h3 id="dash-thermal-title" class="dash-title">Termal & akustik</h3><p class="dash-sub">Perkiraan suhu saat beban penuh dan kebisingan sistem.</p></div>
          <span class="status-tag tone-${thermoTone}">Skor termal ${cooling.thermalScore != null ? `${cooling.thermalScore}/100` : '—'}</span>
        </header>
        <div class="temp-bars">
          ${tempBar({ label: 'Suhu CPU', value: cooling.cpuTempC, hint: build.cooling && build.cpu ? `Pendingin: ${build.cooling.name}` : 'Pilih CPU dan pendingin untuk estimasi suhu CPU.' })}
          ${tempBar({ label: 'Suhu GPU', value: cooling.gpuTempC, hint: build.case && build.gpu ? `Aliran udara casing: ${cooling.airflow}/100` : 'Pilih GPU dan casing untuk estimasi suhu GPU.' })}
          ${noiseBar(cooling.noiseDba)}
        </div>
        <p class="dash-note">Ambang nyaman: CPU ≤ 70 °C, GPU ≤ 70 °C, kebisingan ≤ 30 dBA.</p>
      </article>`;

    const compatCard = `
      <article class="dash-card dash-compat" aria-labelledby="dash-compat-title">
        <header class="dash-head">
          <div><h3 id="dash-compat-title" class="dash-title">Kompatibilitas komponen</h3><p class="dash-sub">${picked.length ? `${blocking.length} masalah · ${warnings.length} peringatan` : 'Belum ada komponen untuk diperiksa.'}</p></div>
          <span class="status-tag tone-${blocking.length ? 'low' : warnings.length ? 'mid' : picked.length ? 'good' : 'idle'}">${
            blocking.length ? 'Ada masalah' : warnings.length ? 'Perlu perhatian' : picked.length ? 'Baik' : 'Menunggu'
          }</span>
        </header>
        ${
          checks.length
            ? `<ul class="check-list">${checks
                .map(
                  (c) => `
              <li class="check-item is-${c.status}">
                <span class="check-icon" aria-hidden="true">${CHECK_ICONS[c.status] || CHECK_ICONS.idle}</span>
                <div><p class="check-label">${esc(c.label)}</p><p class="check-detail">${esc(c.detail)}</p></div>
              </li>`,
                )
                .join('')}</ul>`
            : `<p class="dash-empty">Mulai pilih prosesor dan motherboard — setiap kombinasi akan diperiksa socket, tipe memori, slot, ruang casing, pendingin, dan kapasitas PSU.</p>`
        }
      </article>`;

    const maxPrice = Math.max(1, ...breakdown.map((b) => b.price));
    const budgetCard = `
      <article class="dash-card dash-budget" aria-labelledby="dash-budget-title">
        <header class="dash-head">
          <div><h3 id="dash-budget-title" class="dash-title">Estimasi biaya</h3><p class="dash-sub">${picked.length} dari ${CATEGORIES.length} komponen dipilih.</p></div>
          <p class="budget-total">${formatRp(totalPrice)}</p>
        </header>
        ${
          breakdown.length
            ? `<ul class="budget-list">${breakdown
                .map(
                  (b) => `
              <li>
                <span class="budget-label">${esc(b.label)}</span>
                <span class="budget-bar"><i style="width:${((b.price / maxPrice) * 100).toFixed(1)}%"></i></span>
                <span class="budget-value">${formatRp(b.price)}</span>
              </li>`,
                )
                .join('')}</ul>`
            : `<p class="dash-empty">Belum ada komponen dipilih — total estimasi akan muncul di sini.</p>`
        }
        ${
          missing.length
            ? `<p class="dash-note">Belum dipilih: ${missing.map((k) => esc(categoryLabel(k))).join(', ')}.</p>`
            : `<p class="dash-note">Semua kategori sudah terisi${lowStock.length ? ` · stok menipis: ${lowStock.map((p) => esc(p.name)).join(', ')}` : ''}.</p>`
        }
      </article>`;

    host.innerHTML = perfCard + fpsCard + powerCard + thermalCard + compatCard + budgetCard;
  }

  /* ------------------------------------------------------------------ */
  /* Saved builds                                                        */
  /* ------------------------------------------------------------------ */
  function refreshSaved() {
    const host = $('b-saved');
    const sub = $('saved-sub');
    if (!host) return;
    if (sub) {
      sub.textContent = savedBuilds.length
        ? `${savedBuilds.length} rakitan tersimpan di akun ${ctx.user?.email || ''}`
        : 'Rakitan yang Anda simpan akan muncul di sini.';
    }
    if (!savedBuilds.length) {
      host.innerHTML = `<p class="saved-empty">Belum ada rakitan tersimpan. Tekan <strong>Simpan rakitan</strong> untuk menyimpan konfigurasi ini ke akun Anda.</p>`;
      return;
    }
    host.innerHTML = `<ul class="saved-list">${savedBuilds
      .map((b) => {
        const count = b.items ? Object.values(b.items).filter(Boolean).length : 0;
        const isCurrent = b.id && b.id === loadedBuildId;
        return `
        <li class="saved-item${isCurrent ? ' is-current' : ''}">
          <div class="saved-info">
            <p class="saved-name">${esc(b.name || 'Rakitan tanpa nama')}${b.orderedAt ? ' <span class="ordered-tag">Pesanan simulasi</span>' : ''}${isCurrent ? ' <span class="current-tag">Sedang disunting</span>' : ''}</p>
            <p class="saved-meta">${count}/8 komponen · ${formatRp(b.totalPrice || 0)} · ${esc(formatDateTime(b.updatedAt))}</p>
          </div>
          <div class="saved-actions">
            <button type="button" class="btn btn-sm btn-ghost" data-load-build="${esc(b.id)}">Muat</button>
            <button type="button" class="icon-btn icon-btn-sm" data-delete-build="${esc(b.id)}" aria-label="Hapus rakitan ${esc(b.name || '')}">${ICONS.trash}</button>
          </div>
        </li>`;
      })
      .join('')}</ul>`;
  }

  async function reloadSaved() {
    try {
      savedBuilds = await ctx.store.listBuilds(ctx.user.uid);
    } catch (error) {
      console.warn('Daftar rakitan gagal dimuat:', error);
      savedBuilds = [];
      showToast('Daftar rakitan tersimpan gagal dimuat.');
    }
    refreshSaved();
  }

  /* ------------------------------------------------------------------ */
  /* Refresh orchestration                                               */
  /* ------------------------------------------------------------------ */
  function refreshAll() {
    if (!root) return;
    analysis = analyzeBuild(build);
    refreshTop();
    refreshSlots();
    refreshInstalled();
    refreshPicker();
    refreshDashboard();
    refreshViewer();
  }

  function selectProduct(id) {
    const product = byId().get(id);
    if (!product || product.category !== active) return;
    if (Number(product.stock) <= 0) {
      showToast(`${product.name} sedang habis stok.`);
      return;
    }
    if (build[active]?.id === product.id) return;
    const wasEmpty = !build[active];
    build[active] = product;
    pendingOrderMessage = '';
    saveDraft();
    const currentKey = active;
    if (wasEmpty) {
      const next = firstEmptyKey(ORDER.indexOf(currentKey));
      if (next) active = next;
    }
    refreshAll();
    announce(
      `${product.name} dipilih untuk ${categoryLabel(currentKey)}. ${
        analysis.blocking.length ? `${analysis.blocking.length} masalah kompatibilitas terdeteksi.` : analysis.ready ? 'Rakitan siap dirakit.' : `Masih kurang ${analysis.missing.length} komponen.`
      }`,
    );
    // Gulir daftar picker ke atas saat berpindah kategori otomatis.
    if (active !== currentKey) $('b-picker')?.scrollTo?.({ top: 0 });
  }

  function unpickActive() {
    if (!build[active]) return;
    const name = build[active].name;
    build[active] = null;
    pendingOrderMessage = '';
    saveDraft();
    refreshAll();
    announce(`${name} dilepas dari ${categoryLabel(active)}.`);
  }

  function setActive(key, { focus = false } = {}) {
    if (!ORDER.includes(key) || active === key) return;
    active = key;
    saveDraft();
    refreshSlots();
    refreshInstalled();
    refreshPicker();
    refreshViewer();
    if (focus) $(`slot-tab-${key}`)?.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------ */
  /* Save / load / delete / order                                        */
  /* ------------------------------------------------------------------ */
  async function persistBuild(name, extra = {}) {
    const payload = {
      ...(loadedBuildId ? { id: loadedBuildId } : {}),
      name,
      items: draftIds(),
      totalPrice: analysis.totalPrice,
      ...extra,
    };
    const saved = await ctx.store.saveBuild(ctx.user.uid, payload);
    loadedBuildId = saved.id || loadedBuildId;
    loadedBuildName = saved.name || name;
    await reloadSaved();
    return saved;
  }

  function openSaveModal() {
    if (saving) return;
    if (!analysis.count) {
      showToast('Pilih minimal satu komponen sebelum menyimpan rakitan.');
      return;
    }
    const defaultName = loadedBuildName || `Rakitan ${CATEGORIES.length - analysis.missing.length}/8 komponen`;
    const modal = openModal({
      title: 'Simpan rakitan',
      kicker: 'Rakitan tersimpan',
      size: 'sm',
      content: `
        <form class="form-stack" id="save-build-form" novalidate>
          <div class="field">
            <label for="build-name">Nama rakitan</label>
            <input id="build-name" name="name" type="text" maxlength="60" required placeholder="mis. Workstation Render 1440p" value="${esc(defaultName)}" />
            <p class="field-hint">${loadedBuildId ? 'Rakitan tersimpan ini akan diperbarui.' : 'Rakitan baru akan ditambahkan ke daftar tersimpan.'}</p>
          </div>
          <dl class="save-summary">
            <div><dt>Komponen</dt><dd>${analysis.count}/8 terpilih</dd></div>
            <div><dt>Total estimasi</dt><dd>${formatRp(analysis.totalPrice)}</dd></div>
            <div><dt>Status</dt><dd>${esc(statusInfo().title)}</dd></div>
          </dl>
          <p class="form-error" id="save-error" role="alert" hidden></p>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-save-cancel>Batal</button>
            <button type="submit" class="btn btn-primary" id="save-submit">${loadedBuildId ? 'Perbarui rakitan' : 'Simpan rakitan'}</button>
          </div>
        </form>`,
      onClose: () => {},
    });
    const scope = modal.el;
    const input = scope.querySelector('#build-name');
    const error = scope.querySelector('#save-error');
    const submit = scope.querySelector('#save-submit');
    scope.querySelector('[data-save-cancel]')?.addEventListener('click', () => modal.close('cancel'));
    scope.querySelector('#save-build-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const name = input.value.trim();
      if (name.length < 2) {
        error.hidden = false;
        error.textContent = 'Nama rakitan minimal 2 karakter.';
        input.focus();
        return;
      }
      saving = true;
      submit.disabled = true;
      submit.textContent = 'Menyimpan…';
      error.hidden = true;
      try {
        await persistBuild(name);
        modal.close('saved');
        toastAndKeep(`Rakitan “${name}” tersimpan.`);
        refreshAll();
      } catch (err) {
        console.warn('Simpan rakitan gagal:', err);
        error.hidden = false;
        error.textContent = 'Gagal menyimpan rakitan. Periksa koneksi atau aturan Firestore Anda.';
        submit.disabled = false;
        submit.textContent = loadedBuildId ? 'Perbarui rakitan' : 'Simpan rakitan';
      } finally {
        saving = false;
      }
    });
    requestAnimationFrame(() => {
      input.focus({ preventScroll: true });
      input.select();
    });
  }

  function toastAndKeep(message) {
    pendingOrderMessage = '';
    showToast(message);
    const top = $('b-top');
    if (top) {
      // refreshAll sudah dipanggil setelah ini; pesan toast cukup sebagai konfirmasi.
    }
  }

  async function loadBuild(id) {
    const record = savedBuilds.find((b) => b.id === id);
    if (!record) return;
    applyItems(record.items || {});
    loadedBuildId = record.id;
    loadedBuildName = record.name || '';
    pendingOrderMessage = '';
    active = firstEmptyKey(-1) || 'cpu';
    saveDraft();
    refreshAll();
    announce(`Rakitan ${loadedBuildName} dimuat.`);
    showToast(`Rakitan “${loadedBuildName}” dimuat.`);
    $('build-bay')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  }

  async function deleteBuild(id) {
    const record = savedBuilds.find((b) => b.id === id);
    if (!record) return;
    const ok = await confirmDialog({
      title: 'Hapus rakitan tersimpan?',
      message: `“${record.name || 'Rakitan tanpa nama'}” akan dihapus permanen dari akun Anda. Komponen yang sedang ada di Builder tidak ikut terhapus.`,
      confirmText: 'Hapus rakitan',
    });
    if (!ok) return;
    try {
      await ctx.store.deleteBuild(id);
      if (loadedBuildId === id) {
        loadedBuildId = null;
        loadedBuildName = '';
      }
      await reloadSaved();
      refreshAll();
      showToast('Rakitan tersimpan dihapus.');
    } catch (err) {
      console.warn('Hapus rakitan gagal:', err);
      showToast('Gagal menghapus rakitan. Coba lagi.');
    }
  }

  function openOrderModal() {
    if (!analysis.ready) {
      showToast('Lengkapi dan perbaiki kompatibilitas rakitan sebelum mengirim simulasi pesanan.');
      return;
    }
    const name = loadedBuildName || `Rakitan ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}`;
    const has = analysis.picked;
    const modal = openModal({
      title: 'Kirim simulasi pesanan',
      kicker: 'Konfirmasi',
      size: 'md',
      content: `
        <div class="order-review">
          <p class="order-lede">Rakitan <strong>${esc(name)}</strong> sudah lengkap dan lolos pemeriksaan kompatibilitas. Berikut ringkasannya:</p>
          <ul class="order-list">
            ${has.map((p) => `<li><span><small>${esc(categoryLabel(p.category))}</small>${esc(p.name)}</span><strong>${formatRp(p.price)}</strong></li>`).join('')}
          </ul>
          <dl class="kv-grid kv-grid-2">
            <div><dt>Total estimasi</dt><dd>${formatRp(analysis.totalPrice)}</dd></div>
            <div><dt>Skor gaming</dt><dd>${analysis.scores.gaming}/100</dd></div>
            <div><dt>Beban daya</dt><dd>${analysis.power.rawTdp} W · PSU ${analysis.power.psuCapacity} W</dd></div>
            <div><dt>Suhu CPU</dt><dd>${analysis.cooling.cpuTempC} °C</dd></div>
          </dl>
          <p class="order-note">Ini adalah simulasi — tidak ada pembayaran yang diproses dan tidak ada data kartu yang diminta. Tim studio akan meninjau rakitan Anda pada jam kerja.</p>
          <p class="form-error" id="order-error" role="alert" hidden></p>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-order-cancel>Batal</button>
            <button type="button" class="btn btn-primary" data-order-confirm>Kirim simulasi</button>
          </div>
        </div>`,
      onClose: () => {},
    });
    const scope = modal.el;
    const error = scope.querySelector('#order-error');
    scope.querySelector('[data-order-cancel]')?.addEventListener('click', () => modal.close('cancel'));
    scope.querySelector('[data-order-confirm]')?.addEventListener('click', async (event) => {
      const btn = event.currentTarget;
      if (saving) return;
      saving = true;
      btn.disabled = true;
      btn.textContent = 'Mengirim…';
      try {
        await persistBuild(name, { orderedAt: new Date().toISOString() });
        pendingOrderMessage = `Simulasi pesanan terkirim: ${has.length} komponen, total ${formatRp(analysis.totalPrice)}. Tim studio akan meninjau rakitan Anda pada jam kerja. Tidak ada pembayaran yang diproses.`;
        modal.close('ordered');
        refreshAll();
        showToast('Simulasi pesanan terkirim.');
      } catch (err) {
        console.warn('Simulasi pesanan gagal:', err);
        error.hidden = false;
        error.textContent = 'Gagal mengirim simulasi pesanan. Periksa koneksi atau aturan Firestore Anda.';
        btn.disabled = false;
        btn.textContent = 'Kirim simulasi';
      } finally {
        saving = false;
      }
    });
  }

  async function startNewBuild() {
    if (analysis.count) {
      const ok = await confirmDialog({
        title: 'Mulai rakitan baru?',
        message: 'Komponen yang sedang dipilih akan dikosongkan. Rakitan yang sudah tersimpan tidak ikut terhapus.',
        confirmText: 'Mulai baru',
        tone: 'primary',
      });
      if (!ok) return;
    }
    build = emptyItems();
    loadedBuildId = null;
    loadedBuildName = '';
    pendingOrderMessage = '';
    active = 'cpu';
    saveDraft();
    refreshAll();
    announce('Rakitan baru dimulai.');
    showToast('Rakitan baru siap diisi.');
  }

  /* ------------------------------------------------------------------ */
  /* Template                                                            */
  /* ------------------------------------------------------------------ */
  function shellMarkup() {
    const user = ctx.user;
    return `
      <main id="app-main" class="page-main builder-page">
        <section class="builder-hero">
          <div class="shell">
            <div class="builder-top">
              <div class="builder-top-copy">
                <p class="hero-kicker">Build Your Own PC</p>
                <h1 class="builder-title">Rakit PC Anda, <span class="hero-title-accent">lihat hasilnya.</span></h1>
                <p class="builder-sub">Halo, <strong>${esc(user.name)}</strong>. Pilih komponen di panel kanan — pratinjau 3D rakitan utuh dan grafik performa diperbarui langsung setiap kali Anda mengganti pilihan.</p>
              </div>
              <div class="builder-actions">
                <button type="button" class="btn btn-primary" data-action="save">${ICONS.save}<span>Simpan rakitan</span></button>
                <button type="button" class="btn btn-ghost" data-action="new">${ICONS.reset}<span>Rakitan baru</span></button>
              </div>
            </div>
            <div id="b-top"></div>
          </div>
        </section>

        <section class="builder-main" aria-label="Ruang rakit">
          <div class="shell builder-grid">
            <div class="builder-left">
              <div class="bay build-bay" id="build-bay">
                <div class="bay-top">
                  <div class="bay-id">
                    <span class="bay-tag">Pratinjau 3D · Langsung</span>
                    <span class="bay-title" id="viewer-title">Rakitan PC Anda</span>
                  </div>
                  <div class="bay-modes build-viewer-tools">
                    <button type="button" class="chip-btn" id="b-spin" data-needs-viewer aria-pressed="true" title="Hentikan atau lanjutkan putaran">Putar otomatis</button>
                    <button type="button" class="chip-btn" id="b-reset" data-needs-viewer title="Atur ulang kamera">Atur ulang</button>
                  </div>
                </div>
                <div class="viewer-frame build-viewer-frame">
                  <div class="viewer build-viewer" id="b-viewer-host"></div>
                  <p class="viewer-loading" id="b-viewer-loading">Menyiapkan pratinjau 3D…</p>
                </div>
                <div class="bay-hint">
                  <span class="bay-hint-drag">Tarik untuk memutar</span>
                  <span class="bay-hint-mode" id="b-viewer-note">Pilih casing untuk melihat sasis lengkap</span>
                </div>
                <div class="build-installed" id="b-installed"></div>
              </div>
              <p class="bay-disclaimer">Pratinjau 3D ilustratif & prosedural — komponen diskalakan agar mudah dibaca, bukan CAD resmi pabrikan. Klik komponen terpasang untuk menyorotnya.</p>
            </div>

            <div class="builder-right">
              <section class="panel picker-panel" aria-label="Pemilih komponen">
                <div class="slot-tabs" id="b-slots" role="tablist" aria-label="Kategori komponen"></div>
                <div class="picker-head" id="b-picker-head"></div>
                <div class="picker-list" id="b-picker" role="tabpanel" aria-labelledby="picker-title"></div>
              </section>
            </div>
          </div>

          <div class="shell builder-dash-wrap">
            <div class="section-head section-head-dash">
              <div>
                <p class="hero-kicker">Dashboard performa</p>
                <h2 class="section-title">Status rakitan Anda</h2>
              </div>
              <p class="section-sub">Grafik dan skor adalah estimasi ilustratif, bukan hasil benchmark resmi.</p>
            </div>
            <div id="b-dashboard" class="dash-grid" aria-live="off"></div>
          </div>

          <div class="shell builder-saved-wrap">
            <section class="panel saved-panel" aria-labelledby="saved-title">
              <div class="panel-head">
                <div>
                  <h2 id="saved-title" class="panel-title">Rakitan tersimpan</h2>
                  <p class="panel-sub" id="saved-sub">Rakitan yang Anda simpan akan muncul di sini.</p>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-action="save">${ICONS.save}<span>Simpan rakitan</span></button>
              </div>
              <div id="b-saved"></div>
            </section>
          </div>
        </section>

        <p class="visually-hidden" id="b-live" role="status" aria-live="polite"></p>

        <footer class="site-footer">
          <div class="shell footer-inner">
            <div class="footer-brand">
              <span class="brand-word">rakit<span class="brand-dot">.</span>core</span>
              <p>Komponen presisi untuk ruang kerja yang tenang.</p>
            </div>
            <div class="footer-meta">
              <p>Rakitan Anda disimpan di akun${ctx.store.mode === 'firebase' ? ' (Firebase Firestore)' : ' (Mode Demo · localStorage)'}.</p>
              <p>Simulasi pesanan tidak memproses pembayaran. Model 3D ilustratif & prosedural, bukan CAD resmi pabrikan.</p>
            </div>
          </div>
        </footer>
      </main>`;
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */
  function bindEvents() {
    root.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const slot = target.closest('[data-slot]');
      if (slot) {
        setActive(slot.dataset.slot);
        return;
      }
      const focusCat = target.closest('[data-focus-cat]');
      if (focusCat) {
        const key = focusCat.dataset.focusCat;
        setActive(key);
        $('b-slots')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
        $(`slot-tab-${key}`)?.focus({ preventScroll: true });
        return;
      }
      const pick = target.closest('[data-pick]');
      if (pick) {
        if (!pick.disabled) selectProduct(pick.dataset.pick);
        return;
      }
      const unpick = target.closest('[data-unpick]');
      if (unpick) {
        unpickActive();
        return;
      }
      const loadBtn = target.closest('[data-load-build]');
      if (loadBtn) {
        loadBuild(loadBtn.dataset.loadBuild);
        return;
      }
      const delBtn = target.closest('[data-delete-build]');
      if (delBtn) {
        deleteBuild(delBtn.dataset.deleteBuild);
        return;
      }
      const action = target.closest('[data-action]');
      if (action) {
        const kind = action.dataset.action;
        if (kind === 'save') openSaveModal();
        else if (kind === 'new') startNewBuild();
        else if (kind === 'order') openOrderModal();
        return;
      }
      if (target.closest('#b-spin')) {
        if (!viewer) return;
        viewer.setAutoRotate(!viewer.autoRotateOn);
        return;
      }
      if (target.closest('#b-reset')) {
        viewer?.resetView();
      }
    });

    // Navigasi panah pada tab kategori (roving tabindex)
    $('b-slots')?.addEventListener('keydown', (event) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(event.key in keys)) return;
      if (!(event.target instanceof Element) || !event.target.closest('[data-slot]')) return;
      event.preventDefault();
      const index = ORDER.indexOf(active);
      const next = ORDER[(index + keys[event.key] + ORDER.length) % ORDER.length];
      setActive(next, { focus: true });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */
  async function render(container) {
    root = container;
    destroyed = false;
    loadedBuildId = null;
    loadedBuildName = '';
    pendingOrderMessage = '';

    const handoff = consumeHandoff();
    const draft = readDraft();
    const seed = { ...(draft?.items || {}), ...(handoff || {}) };
    applyItems(seed);
    active = ORDER.includes(draft?.active) ? draft.active : 'cpu';
    if (handoff) {
      active = firstEmptyKey(-1) || 'cpu';
      showToast('Komponen dari keranjang dipindahkan ke Builder.');
    } else if (build[active]) {
      active = firstEmptyKey(ORDER.indexOf(active)) || active;
    }
    saveDraft();

    root.innerHTML = shellMarkup();
    bindEvents();
    initViewer();
    refreshAll();
    refreshSaved();
    await reloadSaved();
    if (destroyed) return;
    refreshSaved();
  }

  function destroy() {
    destroyed = true;
    try {
      viewer?.dispose();
    } catch (err) {
      console.warn('Gagal membebaskan viewer Builder:', err);
    }
    viewer = null;
    clearTimeout(showToast._timer);
    root = null;
  }

  return { render, destroy };
}
