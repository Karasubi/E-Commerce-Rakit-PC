// Mesin analisis rakitan: kompatibilitas, daya, performa, termal, dan biaya.
// Semua angka performa adalah estimasi ilustratif dari skor tiap komponen.

import { CATEGORIES, categoryLabel } from '../data/products.js';
import { computePower } from './power.js';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const round = (v) => Math.round(v);
const byKey = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

export const EMPTY_BUILD = Object.freeze(Object.fromEntries(CATEGORIES.map((c) => [c.key, null])));

export function analyzeBuild(build = {}) {
  const get = (key) => build?.[key] || null;
  const cpu = get('cpu');
  const motherboard = get('motherboard');
  const ram = get('ram');
  const gpu = get('gpu');
  const storage = get('storage');
  const psu = get('psu');
  const cooling = get('cooling');
  const casing = get('case');
  const selected = { cpu, motherboard, ram, gpu, storage, psu, cooling, case: casing };

  /* ------------------------------------------------------------------ */
  /* Daya                                                                */
  /* ------------------------------------------------------------------ */
  const lines = CATEGORIES.filter((c) => selected[c.key]).map((c) => {
    const item = selected[c.key];
    return {
      product: {
        tdp: Number(item.tdp) || 0,
        isPsu: c.key === 'psu',
        psuCapacity: c.key === 'psu' ? Number(item.wattage) || 0 : 0,
      },
      qty: 1,
    };
  });
  const power = computePower(lines);

  /* ------------------------------------------------------------------ */
  /* Kompatibilitas                                                      */
  /* ------------------------------------------------------------------ */
  const checks = [];
  const add = (id, label, parts, status, detail) => checks.push({ id, label, parts, status, detail });

  // Socket CPU <-> Motherboard
  if (!cpu || !motherboard) {
    add('socket', 'Socket CPU & motherboard', ['cpu', 'motherboard'], 'idle', !cpu ? 'Pilih prosesor untuk memeriksa socket.' : 'Pilih motherboard untuk memeriksa socket.');
  } else if (cpu.socket === motherboard.socket) {
    add('socket', 'Socket CPU & motherboard', ['cpu', 'motherboard'], 'ok', `${cpu.socket} cocok antara ${cpu.name} dan ${motherboard.name}.`);
  } else {
    add('socket', 'Socket CPU & motherboard', ['cpu', 'motherboard'], 'bad', `CPU memakai ${cpu.socket || '—'}, sedangkan motherboard memakai ${motherboard.socket || '—'}.`);
  }

  // Tipe memori RAM <-> Motherboard
  if (!ram || !motherboard) {
    add('memory', 'Tipe memori RAM & motherboard', ['ram', 'motherboard'], 'idle', !ram ? 'Pilih memori untuk memeriksa dukungan motherboard.' : 'Pilih motherboard untuk memeriksa tipe memori.');
  } else if ((ram.ramType || '') !== (motherboard.memType || '')) {
    add('memory', 'Tipe memori RAM & motherboard', ['ram', 'motherboard'], 'bad', `RAM ${ram.ramType || '—'} tidak cocok dengan motherboard yang hanya menerima ${motherboard.memType || '—'}.`);
  } else {
    const speed = Number(ram.speedMTs) || 0;
    const maxSpeed = Number(motherboard.maxMemSpeed) || 0;
    if (maxSpeed && speed > maxSpeed) {
      add('memory', 'Tipe memori RAM & motherboard', ['ram', 'motherboard'], 'warn', `${ram.ramType} cocok, tetapi RAM ${speed} MT/s akan berjalan di ${maxSpeed} MT/s (batas motherboard).`);
    } else {
      add('memory', 'Tipe memori RAM & motherboard', ['ram', 'motherboard'], 'ok', `${ram.ramType} ${speed} MT/s didukung motherboard (maks. ${maxSpeed} MT/s).`);
    }
  }

  // Slot DIMM
  if (ram && motherboard) {
    const modules = Number(ram.modules) || 1;
    const slots = Number(motherboard.dimmSlots) || 0;
    if (modules > slots) {
      add('dimm', 'Slot memori tersedia', ['ram', 'motherboard'], 'bad', `Modul RAM butuh ${modules} slot, motherboard hanya punya ${slots} slot DIMM.`);
    } else {
      add('dimm', 'Slot memori tersedia', ['ram', 'motherboard'], 'ok', `${modules} dari ${slots} slot DIMM terpakai.`);
    }
  }

  // Form factor motherboard <-> casing
  if (motherboard && casing) {
    const supported = Array.isArray(casing.formFactors) ? casing.formFactors : [];
    if (supported.includes(motherboard.formFactor)) {
      add('formfactor', 'Ukuran motherboard di casing', ['motherboard', 'case'], 'ok', `${motherboard.formFactor} didukung ${casing.name}.`);
    } else {
      add('formfactor', 'Ukuran motherboard di casing', ['motherboard', 'case'], 'bad', `Casing ${casing.name} hanya mendukung ${supported.join(' / ') || '—'}, bukan ${motherboard.formFactor}.`);
    }
  }

  // Panjang GPU <-> clearance casing
  if (gpu && casing) {
    const len = Number(gpu.lengthMm) || 0;
    const maxLen = Number(casing.maxGpuLengthMm) || 0;
    if (len > maxLen) {
      add('gpu-clearance', 'Ruang kartu grafis di casing', ['gpu', 'case'], 'bad', `GPU ${len} mm melebihi batas ${maxLen} mm pada ${casing.name}.`);
    } else {
      add('gpu-clearance', 'Ruang kartu grafis di casing', ['gpu', 'case'], 'ok', `GPU ${len} mm muat di ${casing.name} (maks. ${maxLen} mm, sisa ${maxLen - len} mm).`);
    }
  }

  // Dukungan socket pendingin
  if (cooling && cpu) {
    const sockets = Array.isArray(cooling.socketSupport) ? cooling.socketSupport : [];
    if (sockets.includes(cpu.socket)) {
      add('cooler-socket', 'Dukungan socket pendingin', ['cooling', 'cpu'], 'ok', `${cooling.name} mendukung socket ${cpu.socket}.`);
    } else {
      add('cooler-socket', 'Dukungan socket pendingin', ['cooling', 'cpu'], 'bad', `${cooling.name} tidak menyertakan bracket untuk socket ${cpu.socket}.`);
    }
  }

  // Clearance pendingin di casing
  if (cooling && casing) {
    if (cooling.coolerType === 'aio') {
      const rad = Number(cooling.radiatorMm) || 0;
      const maxRad = Number(casing.maxRadiatorMm) || 0;
      if (rad > maxRad) {
        add('cooler-fit', 'Ruang pendingin di casing', ['cooling', 'case'], 'bad', `Radiator ${rad}mm tidak muat di ${casing.name} (maks. ${maxRad}mm).`);
      } else {
        add('cooler-fit', 'Ruang pendingin di casing', ['cooling', 'case'], 'ok', `Radiator ${rad}mm muat di ${casing.name} (maks. ${maxRad}mm).`);
      }
    } else {
      const height = Number(cooling.heightMm) || 0;
      const maxHeight = Number(casing.maxCoolerHeightMm) || 0;
      if (height > maxHeight) {
        add('cooler-fit', 'Ruang pendingin di casing', ['cooling', 'case'], 'bad', `Cooler udara ${height} mm melebihi batas ${maxHeight} mm pada ${casing.name}.`);
      } else {
        add('cooler-fit', 'Ruang pendingin di casing', ['cooling', 'case'], 'ok', `Cooler udara ${height} mm muat di ${casing.name} (maks. ${maxHeight} mm).`);
      }
    }
  }

  // Slot M.2
  if (storage && motherboard) {
    const slots = Number(motherboard.m2Slots) || 0;
    if (slots < 1) {
      add('m2', 'Slot M.2 penyimpanan', ['storage', 'motherboard'], 'bad', `${motherboard.name} tidak memiliki slot M.2.`);
    } else {
      add('m2', 'Slot M.2 penyimpanan', ['storage', 'motherboard'], 'ok', `1 dari ${slots} slot M.2 terpakai untuk ${storage.name}.`);
    }
  }

  // Kecukupan PSU
  if (psu) {
    if (!(power.rawTdp > 0)) {
      add('psu', 'Kapasitas PSU', ['psu'], 'idle', 'Tambahkan komponen berdaya untuk menghitung kebutuhan PSU.');
    } else if (power.tone === 'ok') {
      add('psu', 'Kapasitas PSU', ['psu'], 'ok', `PSU ${power.psuCapacity} W aman untuk beban ${power.rawTdp} W (rekomendasi ${power.recommendedPsu} W).`);
    } else {
      add('psu', 'Kapasitas PSU', ['psu'], 'bad', `PSU ${power.psuCapacity} W di bawah rekomendasi ${power.recommendedPsu} W untuk estimasi TDP ${power.rawTdp} W.`);
    }
  } else if (power.rawTdp > 0) {
    add('psu', 'Kapasitas PSU', ['psu'], 'idle', `Pilih PSU minimal ${power.recommendedPsu} W untuk estimasi TDP ${power.rawTdp} W.`);
  }

  // Ketersediaan stok
  const picked = CATEGORIES.map((c) => selected[c.key]).filter(Boolean);
  if (picked.length) {
    const empty = picked.filter((p) => (Number(p.stock) || 0) <= 0);
    if (empty.length) {
      add('stock', 'Ketersediaan stok', picked.map((p) => p.category), 'bad', `Stok habis: ${empty.map((p) => p.name).join(', ')}.`);
    } else {
      add('stock', 'Ketersediaan stok', picked.map((p) => p.category), 'ok', `Semua ${picked.length} komponen terpilih tersedia di stok.`);
    }
  }

  const missing = CATEGORIES.filter((c) => c.required && !selected[c.key]).map((c) => c.key);
  const blocking = checks.filter((c) => c.status === 'bad');
  const warnings = checks.filter((c) => c.status === 'warn');
  const issues = [...blocking, ...warnings];
  const ready = missing.length === 0 && blocking.length === 0;

  /* ------------------------------------------------------------------ */
  /* Performa                                                            */
  /* ------------------------------------------------------------------ */
  const ramScore = ram
    ? clamp(
        50 * Math.min(1, (Number(ram.capacityGB) || 0) / 64) +
          (ram.ramType === 'DDR4'
            ? 35 * clamp(((Number(ram.speedMTs) || 0) - 2133) / (3600 - 2133), 0, 1)
            : 35 * clamp(((Number(ram.speedMTs) || 0) - 4800) / (7200 - 4800), 0, 1)) +
          (ram.ramType === 'DDR5' ? 15 : 0),
        0,
        100,
      )
    : 0;
  const ssdScore = storage
    ? clamp(80 * Math.min(1, (Number(storage.readMBs) || 0) / 14000) + 20 * Math.min(1, (Number(storage.capacityGB) || 0) / 4000), 0, 100)
    : 0;

  const fpsPartial = Boolean(gpu && !cpu);
  let fps = null;
  if (gpu) {
    if (cpu) {
      const cap = Number(cpu.fpsCap) || 180;
      fps = {
        fhd: round(Math.min(Number(gpu.fps1080) || 0, cap)),
        qhd: round(Math.min(Number(gpu.fps1440) || 0, cap * 1.12)),
        uhd: round(Math.min(Number(gpu.fps4k) || 0, cap * 1.25)),
      };
    } else {
      fps = {
        fhd: round(Number(gpu.fps1080) || 0),
        qhd: round(Number(gpu.fps1440) || 0),
        uhd: round(Number(gpu.fps4k) || 0),
      };
    }
  }
  const weightedFps = fps ? fps.fhd * 0.3 + fps.qhd * 0.45 + fps.uhd * 0.25 : 0;
  const gamingScore = fps ? clamp(round(weightedFps / 1.8), 0, 100) : null;

  const productivityScore = cpu
    ? clamp(round(0.55 * (Number(cpu.multiScore) || 0) + 0.2 * (Number(cpu.singleScore) || 0) + 0.15 * ramScore + 0.1 * ssdScore), 0, 100)
    : null;

  const creatorScore = gpu && cpu
    ? clamp(round(0.4 * (Number(gpu.renderScore) || 0) + 0.3 * (Number(cpu.multiScore) || 0) + 0.15 * ramScore + 0.15 * ssdScore), 0, 100)
    : null;

  const vramScore = gpu ? clamp(((Number(gpu.vramGB) || 0) / 24) * 100, 0, 100) : 0;
  const rayScore = gpu
    ? clamp(round(0.65 * (Number(gpu.rayScore) || 0) + 0.2 * (cpu ? Number(cpu.multiScore) || 0 : 60) + 0.15 * ramScore), 0, 100)
    : null;
  const aiScore = gpu
    ? clamp(round(0.5 * (Number(gpu.aiScore) || 0) + 0.2 * vramScore + 0.15 * ramScore + 0.15 * ssdScore), 0, 100)
    : null;
  const rayAiScore = gpu && rayScore != null && aiScore != null ? round((rayScore + aiScore) / 2) : null;

  const scores = {
    gaming: gamingScore,
    productivity: productivityScore,
    creator: creatorScore,
    rayAi: rayAiScore,
  };

  /* ------------------------------------------------------------------ */
  /* Termal & akustik                                                    */
  /* ------------------------------------------------------------------ */
  const coolerCapacityW = cooling
    ? cooling.coolerType === 'aio'
      ? (Number(cooling.radiatorMm) || 240) * 0.75
      : (Number(cooling.heightMm) || 155) * 1.3
    : 0;
  const cpuLoadW = cpu ? (Number(cpu.tdp) || 0) * 1.15 : 0;
  const cpuTempC = cooling && cpu ? round(clamp(36 + (cpuLoadW / Math.max(1, coolerCapacityW)) * 34, 35, 98)) : null;

  const airflow = casing ? Number(casing.airflow) || 80 : 62;
  const gpuTempC = gpu ? round(clamp(52 + ((Number(gpu.tdp) || 0) / 360) * 22 + (92 - airflow) * 0.12, 45, 95)) : null;

  const gpuNoise = gpu ? 24 + (Number(gpu.tdp) || 0) / 36 : 0;
  const caseNoise = casing ? Math.max(0, (92 - airflow) * 0.12) : 3;
  const systemNoiseDba = cooling || gpu ? Math.round((Math.max(Number(cooling?.noiseDba) || 0, gpuNoise) + caseNoise) * 10) / 10 : null;

  const thermalScore =
    cpuTempC != null || gpuTempC != null
      ? round(
          clamp(
            100 - Math.max(0, (cpuTempC ?? 58) - 55) * 1.6 - Math.max(0, (gpuTempC ?? 60) - 62) * 1.2 - Math.max(0, (systemNoiseDba ?? 28) - 30) * 1.1,
            0,
            100,
          ),
        )
      : null;

  const coolingSummary = {
    cpuTempC,
    gpuTempC,
    noiseDba: systemNoiseDba,
    thermalScore,
    coolerCapacityW: cooling ? round(coolerCapacityW) : null,
    airflow,
  };

  /* ------------------------------------------------------------------ */
  /* Harga                                                               */
  /* ------------------------------------------------------------------ */
  const totalPrice = picked.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
  const breakdown = CATEGORIES.map((c) => ({
    key: c.key,
    label: categoryLabel(c.key),
    price: selected[c.key] ? Number(selected[c.key].price) || 0 : 0,
  })).filter((b) => b.price > 0);

  const lowStock = picked.filter((p) => {
    const s = Number(p.stock) || 0;
    return s > 0 && s <= 3;
  });

  return {
    selected,
    picked,
    missing,
    checks,
    blocking,
    warnings,
    issues,
    ready,
    power,
    fps,
    fpsPartial,
    scores,
    ramScore: round(ramScore),
    ssdScore: round(ssdScore),
    cooling: coolingSummary,
    totalPrice,
    breakdown,
    lowStock,
    count: picked.length,
  };
}

/** Ringkasan singkat komponen untuk kartu pilihan di Builder. */
export function productHighlights(product) {
  if (!product) return [];
  switch (product.category) {
    case 'cpu':
      return [`${product.cores || '—'}C / ${product.threads || '—'}T`, product.socket, `${product.tdp} W`];
    case 'motherboard':
      return [product.formFactor, product.socket, product.memType, `${product.m2Slots || 0}× M.2`];
    case 'ram':
      return [`${product.capacityGB}GB (${product.modules}×)`, `${product.ramType}-${product.speedMTs}`, `CL${product.casLatency}`];
    case 'gpu':
      return [`${product.vramGB}GB VRAM`, `${product.lengthMm} mm`, `${product.tdp} W`];
    case 'storage':
      return [`${product.capacityGB >= 1000 ? `${product.capacityGB / 1000}TB` : `${product.capacityGB}GB`}`, product.interfaceLabel, `${product.readMBs} MB/s`];
    case 'psu':
      return [`${product.wattage} W`, product.efficiency, product.modular];
    case 'cooling':
      return [
        product.coolerType === 'aio' ? `AIO ${product.radiatorMm}mm` : `Udara ${product.heightMm}mm`,
        `${product.noiseDba} dBA`,
        `${product.fanCount} kipas`,
      ];
    case 'case':
      return [Array.isArray(product.formFactors) ? product.formFactors.join('/') : '—', `GPU ≤ ${product.maxGpuLengthMm} mm`, `Cooler ≤ ${product.maxCoolerHeightMm} mm`];
    default:
      return [];
  }
}

/** Grid ringkasan untuk kartu spesifikasi (admin / detail). */
export function categoryTitle(key) {
  return byKey[key]?.label || categoryLabel(key);
}
