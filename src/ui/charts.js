// Komponen grafik SVG/CSS buatan sendiri untuk dasbor performa Builder.
// Semua angka adalah estimasi ilustratif, bukan hasil benchmark resmi.

import { esc } from '../lib/html.js';

const clampPct = (value) => Math.max(0, Math.min(100, Number(value) || 0));

function toneForValue(value, invert = false) {
  if (value == null) return 'idle';
  const v = invert ? 100 - value : value;
  if (v >= 72) return 'good';
  if (v >= 45) return 'mid';
  return 'low';
}

/** Cincin skor 0–100. */
export function scoreRing({ value, label, sub = '', tone = 'accent' }) {
  const has = value != null && Number.isFinite(Number(value));
  const v = has ? Math.round(Math.max(0, Math.min(100, Number(value)))) : 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  const dash = (v / 100) * c;
  return `
    <div class="ring-card ring-${tone}${has ? '' : ' is-empty'}">
      <svg class="ring" viewBox="0 0 84 84" role="img" aria-label="${esc(label)}: ${has ? `${v} dari 100` : 'belum cukup komponen'}">
        <circle class="ring-track" cx="42" cy="42" r="${r}" />
        <circle class="ring-fill" cx="42" cy="42" r="${r}" stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 42 42)" />
        <text x="42" y="45" text-anchor="middle" class="ring-value">${has ? v : '—'}</text>
        <text x="42" y="57" text-anchor="middle" class="ring-unit">/100</text>
      </svg>
      <div class="ring-meta">
        <p class="ring-label">${esc(label)}</p>
        <p class="ring-sub">${esc(has ? sub : 'Pilih komponen terkait')}</p>
      </div>
    </div>`;
}

/** Bar mendatar dengan nilai dan keterangan. */
export function meterRow({ label, value, max = 100, display = '', tone = 'accent', hint = '', thin = false }) {
  const has = value != null && Number.isFinite(Number(value));
  const pct = has ? clampPct((Number(value) / max) * 100) : 0;
  return `
    <div class="meter-row${thin ? ' meter-row-thin' : ''}">
      <div class="meter-head">
        <span class="meter-label">${esc(label)}</span>
        <span class="meter-value tone-${tone}">${esc(has ? display || `${Math.round(Number(value))}` : '—')}</span>
      </div>
      <div class="meter-track" role="presentation"><span class="meter-fill tone-${tone}" style="width:${pct.toFixed(1)}%"></span></div>
      ${hint ? `<p class="meter-hint">${esc(hint)}</p>` : ''}
    </div>`;
}

/** Grafik batang FPS untuk 1080p / 1440p / 4K. */
export function fpsChart(fps, { partial = false, hasGpu = false } = {}) {
  const rows = [
    { key: 'fhd', label: '1080p', tag: 'Full HD' },
    { key: 'qhd', label: '1440p', tag: 'QHD' },
    { key: 'uhd', label: '4K', tag: 'UHD' },
  ];
  const max = 260;
  const bars = rows
    .map(({ key, label, tag }) => {
      const val = hasGpu && fps ? Number(fps[key]) || 0 : null;
      const pct = val == null ? 0 : Math.max(4, Math.min(100, (val / max) * 100));
      const tone = val == null ? 'idle' : val >= 140 ? 'good' : val >= 80 ? 'mid' : 'low';
      return `
        <div class="fps-col">
          <span class="fps-number tone-${tone}">${val == null ? '—' : `${val}<small> fps</small>`}</span>
          <div class="fps-track"><span class="fps-fill tone-${tone}" style="height:${pct.toFixed(1)}%"></span></div>
          <span class="fps-label">${label}</span>
          <span class="fps-tag">${tag}</span>
        </div>`;
    })
    .join('');
  return `
    <div class="fps-chart" role="img" aria-label="${
      hasGpu && fps
        ? `Estimasi frame rate: 1080p ${fps.fhd} fps, 1440p ${fps.qhd} fps, 4K ${fps.uhd} fps`
        : 'Belum ada kartu grafis dipilih'
    }">
      <div class="fps-bars">${bars}</div>
      <div class="fps-legend">
        <span><i class="dot tone-good"></i>≥140 fps</span>
        <span><i class="dot tone-mid"></i>80–139</span>
        <span><i class="dot tone-low"></i>&lt;80</span>
        ${partial ? '<span class="fps-partial">Tanpa CPU — angka mentah GPU</span>' : ''}
      </div>
    </div>`;
}

/** Segmen termal: suhu & kebisingan dengan ambang warna. */
export function tempBar({ label, value, unit = '°C', max = 100, hint = '' }) {
  const has = value != null && Number.isFinite(Number(value));
  const v = has ? Number(value) : 0;
  const pct = has ? clampPct((v / max) * 100) : 0;
  const tone = !has ? 'idle' : v <= 70 ? 'good' : v <= 84 ? 'mid' : 'low';
  return meterRow({ label, value: has ? v : null, max, display: `${has ? Math.round(v) : '—'} ${unit}`, tone, hint });
}

export function noiseBar(value, max = 45) {
  const has = value != null && Number.isFinite(Number(value));
  const v = has ? Number(value) : 0;
  const tone = !has ? 'idle' : v <= 28 ? 'good' : v <= 36 ? 'mid' : 'low';
  const label = !has ? '—' : v < 30 ? 'Sangat senyap' : v < 38 ? 'Senyap' : 'Terasa';
  return meterRow({
    label: 'Kebisingan sistem',
    value: has ? v : null,
    max,
    display: has ? `${v.toFixed(1)} dBA` : '—',
    tone,
    hint: has ? `Tingkat persepsi: ${label}` : '',
  });
}

export { toneForValue };
