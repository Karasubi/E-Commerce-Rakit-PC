// Validasi sisi klien yang mencerminkan firestore.rules.
// Dipakai bersama oleh store-firebase.js dan store-demo.js agar perilaku
// Mode Demo dan Firebase setara (field wajib, batas angka, ukuran dokumen).
// Rules tetap menjadi penjaga utama; validasi ini memberi pesan error yang
// ramah dan mencegah penulisan data tidak valid sebelum menyentuh jaringan.

import { CATEGORIES, COOLER_SOCKETS, FORM_FACTORS, MEM_TYPES, SOCKETS } from '../data/products.js';

const CATEGORY_KEYS = CATEGORIES.map((c) => c.key);
const TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRODUCT_ID_RE = /^[A-Za-z0-9._-]+$/;

const COMMON_PRODUCT_KEYS = [
  'sku', 'name', 'brand', 'category', 'model', 'price', 'stock', 'tdp',
  'brief', 'desc', 'specs', 'updatedAt',
];

const PRODUCT_ALLOWED_KEYS = new Set([
  ...COMMON_PRODUCT_KEYS,
  'socket', 'cores', 'threads', 'baseClock', 'boostClock', 'igpu',
  'multiScore', 'singleScore', 'fpsCap', 'formFactor', 'memType',
  'chipset', 'dimmSlots', 'm2Slots', 'maxMemSpeed', 'wifi', 'ramType',
  'capacityGB', 'modules', 'speedMTs', 'casLatency', 'vramGB',
  'lengthMm', 'slotWidth', 'fps1080', 'fps1440', 'fps4k', 'renderScore',
  'rayScore', 'aiScore', 'interfaceLabel', 'readMBs', 'writeMBs', 'tbw',
  'wattage', 'efficiency', 'modular', 'coolerType', 'radiatorMm',
  'heightMm', 'socketSupport', 'noiseDba', 'fanCount', 'formFactors',
  'maxGpuLengthMm', 'maxCoolerHeightMm', 'maxRadiatorMm', 'airflow',
]);

const CATEGORY_REQUIRED_KEYS = {
  cpu: ['socket', 'cores', 'threads', 'baseClock', 'boostClock', 'igpu', 'multiScore', 'singleScore', 'fpsCap'],
  motherboard: ['socket', 'formFactor', 'memType', 'chipset', 'dimmSlots', 'm2Slots', 'maxMemSpeed', 'wifi'],
  ram: ['ramType', 'capacityGB', 'modules', 'speedMTs', 'casLatency'],
  gpu: ['vramGB', 'lengthMm', 'slotWidth', 'fps1080', 'fps1440', 'fps4k', 'renderScore', 'rayScore', 'aiScore'],
  storage: ['capacityGB', 'interfaceLabel', 'readMBs', 'writeMBs', 'tbw'],
  psu: ['wattage', 'efficiency', 'modular'],
  cooling: ['coolerType', 'radiatorMm', 'heightMm', 'noiseDba', 'fanCount', 'socketSupport'],
  case: ['formFactors', 'maxGpuLengthMm', 'maxCoolerHeightMm', 'maxRadiatorMm', 'airflow'],
};

const EFFICIENCIES = ['80+ White', '80+ Bronze', '80+ Gold', '80+ Platinum', '80+ Titanium'];
const MODULARS = ['Full-Modular', 'Semi-Modular', 'Non-Modular'];
const MODELS = ['cpu', 'mobo', 'ram', 'gpu', 'ssd', 'psu', 'aio', 'air', 'case'];

function fail(message, field, code = 'invalid-argument') {
  const err = new Error(message);
  err.code = code;
  if (field) err.field = field;
  return err;
}

export function isIsoTimestamp(value) {
  return typeof value === 'string' && TS_RE.test(value);
}

function assertStr(value, min, max, field, label) {
  if (typeof value !== 'string' || value.length < min || value.length > max) {
    throw fail(`${label} harus berupa teks ${min}–${max} karakter.`, field);
  }
}

function assertInt(value, min, max, field, label) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw fail(`${label} harus berupa angka bulat ${min}–${max}.`, field);
  }
}

function assertNum(value, min, max, field, label) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw fail(`${label} harus berupa angka ${min}–${max}.`, field);
  }
}

function assertBool(value, field, label) {
  if (typeof value !== 'boolean') throw fail(`${label} harus bernilai ya/tidak.`, field);
}

function assertIn(value, allowed, field, label) {
  if (!allowed.includes(value)) {
    throw fail(`${label} harus salah satu dari: ${allowed.join(', ')}.`, field);
  }
}

function assertProductIdList(value, min, max, field, label, allowed) {
  if (!Array.isArray(value) || value.length < min || value.length > max) {
    throw fail(`${label} harus berupa daftar berisi ${min}–${max} pilihan.`, field);
  }
  for (const item of value) {
    if (!allowed.includes(item)) {
      throw fail(`${label} berisi pilihan yang tidak dikenal.`, field);
    }
  }
}

function validateProductCategory(data) {
  const category = data.category;
  const required = CATEGORY_REQUIRED_KEYS[category];
  for (const key of required) {
    if (!(key in data)) {
      throw fail(`Field teknis "${key}" wajib untuk kategori ${category}.`, key);
    }
  }

  switch (category) {
    case 'cpu':
      assertIn(data.socket, SOCKETS, 'socket', 'Socket');
      assertInt(data.cores, 2, 128, 'cores', 'Jumlah core');
      assertInt(data.threads, 2, 256, 'threads', 'Jumlah thread');
      assertStr(data.baseClock, 1, 40, 'baseClock', 'Base clock');
      assertStr(data.boostClock, 1, 40, 'boostClock', 'Boost clock');
      assertBool(data.igpu, 'igpu', 'Grafis terintegrasi');
      assertNum(data.multiScore, 0, 100, 'multiScore', 'Skor multi-thread');
      assertNum(data.singleScore, 0, 100, 'singleScore', 'Skor single-thread');
      assertInt(data.fpsCap, 30, 400, 'fpsCap', 'Batas FPS CPU');
      break;
    case 'motherboard':
      assertIn(data.socket, SOCKETS, 'socket', 'Socket');
      assertIn(data.formFactor, FORM_FACTORS, 'formFactor', 'Form factor');
      assertIn(data.memType, MEM_TYPES, 'memType', 'Tipe memori');
      assertStr(data.chipset, 1, 40, 'chipset', 'Chipset');
      assertInt(data.dimmSlots, 1, 8, 'dimmSlots', 'Slot DIMM');
      assertInt(data.m2Slots, 0, 8, 'm2Slots', 'Slot M.2');
      assertInt(data.maxMemSpeed, 1000, 14000, 'maxMemSpeed', 'Kecepatan memori maksimum');
      assertBool(data.wifi, 'wifi', 'Wi-Fi');
      break;
    case 'ram':
      assertIn(data.ramType, MEM_TYPES, 'ramType', 'Tipe memori');
      assertInt(data.capacityGB, 1, 512, 'capacityGB', 'Kapasitas');
      assertInt(data.modules, 1, 8, 'modules', 'Jumlah modul');
      assertInt(data.speedMTs, 1000, 14000, 'speedMTs', 'Kecepatan');
      assertInt(data.casLatency, 1, 60, 'casLatency', 'CAS Latency');
      break;
    case 'gpu':
      assertInt(data.vramGB, 1, 96, 'vramGB', 'VRAM');
      assertInt(data.lengthMm, 100, 450, 'lengthMm', 'Panjang kartu');
      assertNum(data.slotWidth, 1, 5, 'slotWidth', 'Lebar slot');
      assertInt(data.fps1080, 0, 600, 'fps1080', 'Estimasi FPS 1080p');
      assertInt(data.fps1440, 0, 600, 'fps1440', 'Estimasi FPS 1440p');
      assertInt(data.fps4k, 0, 600, 'fps4k', 'Estimasi FPS 4K');
      assertNum(data.renderScore, 0, 100, 'renderScore', 'Skor render');
      assertNum(data.rayScore, 0, 100, 'rayScore', 'Skor ray tracing');
      assertNum(data.aiScore, 0, 100, 'aiScore', 'Skor akselerasi AI');
      break;
    case 'storage':
      assertInt(data.capacityGB, 100, 16000, 'capacityGB', 'Kapasitas');
      assertStr(data.interfaceLabel, 1, 40, 'interfaceLabel', 'Antarmuka');
      assertInt(data.readMBs, 0, 30000, 'readMBs', 'Kecepatan baca');
      assertInt(data.writeMBs, 0, 30000, 'writeMBs', 'Kecepatan tulis');
      assertInt(data.tbw, 0, 10000, 'tbw', 'Ketahanan tulis');
      break;
    case 'psu':
      assertInt(data.wattage, 100, 3000, 'wattage', 'Kapasitas daya');
      assertIn(data.efficiency, EFFICIENCIES, 'efficiency', 'Sertifikasi efisiensi');
      assertIn(data.modular, MODULARS, 'modular', 'Jenis kabel');
      break;
    case 'cooling': {
      assertIn(data.coolerType, ['aio', 'air'], 'coolerType', 'Jenis pendingin');
      assertInt(data.radiatorMm, 0, 480, 'radiatorMm', 'Ukuran radiator');
      assertInt(data.heightMm, 0, 220, 'heightMm', 'Tinggi tower cooler');
      const normalized = data.coolerType === 'aio' ? data.heightMm === 0 : data.radiatorMm === 0;
      if (!normalized) {
        throw fail('Pendingin AIO harus heightMm = 0, pendingin udara harus radiatorMm = 0.', 'coolerType');
      }
      assertNum(data.noiseDba, 10, 60, 'noiseDba', 'Kebisingan');
      assertInt(data.fanCount, 1, 6, 'fanCount', 'Jumlah kipas');
      assertProductIdList(data.socketSupport, 1, 3, 'socketSupport', 'Dukungan socket', COOLER_SOCKETS);
      break;
    }
    case 'case':
      assertProductIdList(data.formFactors, 1, 3, 'formFactors', 'Dukungan motherboard', FORM_FACTORS);
      assertInt(data.maxGpuLengthMm, 100, 500, 'maxGpuLengthMm', 'Panjang GPU maksimum');
      assertInt(data.maxCoolerHeightMm, 40, 250, 'maxCoolerHeightMm', 'Tinggi cooler maksimum');
      assertInt(data.maxRadiatorMm, 0, 480, 'maxRadiatorMm', 'Radiator maksimum');
      assertInt(data.airflow, 0, 100, 'airflow', 'Skor aliran udara');
      break;
    default:
      break;
  }
}

/**
 * Validasi payload produk lengkap (setelah store menambahkan updatedAt).
 * Field `id` (doc ID) diabaikan karena tidak disimpan di dalam dokumen.
 * @returns {object} salinan bersih tanpa `id`
 */
export function validateProductPayload(product) {
  if (!product || typeof product !== 'object' || Array.isArray(product)) {
    throw fail('Data komponen tidak valid.');
  }
  const data = {};
  for (const [key, value] of Object.entries(product)) {
    if (key === 'id') continue;
    if (!PRODUCT_ALLOWED_KEYS.has(key)) {
      throw fail(`Field "${key}" tidak dikenal pada komponen.`, key);
    }
    data[key] = value;
  }
  for (const key of COMMON_PRODUCT_KEYS) {
    if (!(key in data)) throw fail(`Field "${key}" wajib diisi pada komponen.`, key);
  }
  if (typeof data.sku !== 'string' || data.sku.length < 1 || data.sku.length > 60 || !PRODUCT_ID_RE.test(data.sku)) {
    throw fail('SKU hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung (1–60 karakter).', 'sku');
  }
  assertStr(data.name, 2, 120, 'name', 'Nama komponen');
  assertStr(data.brand, 1, 80, 'brand', 'Merek');
  assertIn(data.category, CATEGORY_KEYS, 'category', 'Kategori');
  assertIn(data.model, MODELS, 'model', 'Model 3D');
  assertInt(data.price, 0, 1000000000, 'price', 'Harga');
  assertInt(data.stock, 0, 99999, 'stock', 'Stok');
  assertInt(data.tdp, 0, 2000, 'tdp', 'Estimasi TDP');
  assertStr(data.brief, 1, 200, 'brief', 'Ringkasan');
  assertStr(data.desc, 1, 2000, 'desc', 'Deskripsi');
  if (!Array.isArray(data.specs) || data.specs.length < 1 || data.specs.length > 30) {
    throw fail('Spesifikasi harus berupa daftar 1–30 baris.', 'specs');
  }
  for (let i = 0; i < data.specs.length; i += 1) {
    const row = data.specs[i];
    if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || typeof row[1] !== 'string'
      || row[0].length < 1 || row[0].length > 80 || row[1].length < 1 || row[1].length > 120) {
      throw fail(`Baris spesifikasi ke-${i + 1} harus berisi label dan nilai teks.`, 'specs');
    }
  }
  if (!isIsoTimestamp(data.updatedAt)) throw fail('updatedAt komponen tidak valid.', 'updatedAt');
  validateProductCategory(data);
  return data;
}

function validateBuildItems(items) {
  if (!items || typeof items !== 'object' || Array.isArray(items)) {
    throw fail('Komponen rakitan (items) harus berupa objek.', 'items');
  }
  const keys = Object.keys(items);
  if (keys.length < 1 || keys.length > 8) {
    throw fail('Rakitan harus berisi 1–8 kategori komponen.', 'items');
  }
  for (const key of keys) {
    if (!CATEGORY_KEYS.includes(key)) {
      throw fail(`Kategori "${key}" tidak dikenal pada rakitan.`, 'items');
    }
    const value = items[key];
    if (typeof value !== 'string' || value.length < 1 || value.length > 60 || !PRODUCT_ID_RE.test(value)) {
      throw fail(`ID komponen untuk "${key}" tidak valid.`, 'items');
    }
  }
  const clean = {};
  for (const key of keys) clean[key] = items[key];
  return clean;
}

/**
 * Validasi field rakitan yang dikirim dari Builder.
 * `uid`, `createdAt`, `updatedAt` diurus store (dan dikunci rules).
 * @returns {{name: string, items: object, totalPrice: number, orderedAt?: string}}
 */
export function validateBuildFields(build) {
  if (!build || typeof build !== 'object' || Array.isArray(build)) {
    throw fail('Data rakitan tidak valid.');
  }
  const name = typeof build.name === 'string' ? build.name.trim() : '';
  if (name.length < 2 || name.length > 80) {
    throw fail('Nama rakitan harus 2–80 karakter.', 'name');
  }
  const items = validateBuildItems(build.items);
  if (!Number.isInteger(build.totalPrice) || build.totalPrice < 0 || build.totalPrice > 10000000000) {
    throw fail('Total harga rakitan harus berupa angka bulat 0–10.000.000.000.', 'totalPrice');
  }
  const clean = { name, items, totalPrice: build.totalPrice };
  if (build.orderedAt !== undefined && build.orderedAt !== null) {
    if (!isIsoTimestamp(build.orderedAt)) throw fail('Waktu simulasi pesanan (orderedAt) tidak valid.', 'orderedAt');
    clean.orderedAt = build.orderedAt;
  }
  return clean;
}

/* -------------------------------------------------------------------- */
/* Auth                                                                  */
/* -------------------------------------------------------------------- */
export function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

export function validateEmail(email, code = 'auth/invalid-email') {
  const clean = normalizeEmail(email);
  if (!EMAIL_RE.test(clean) || clean.length > 200) {
    throw fail('Format email tidak valid.', 'email', code);
  }
  return clean;
}

export function validateSignUpInput({ name, email, password } = {}) {
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    throw fail('Nama harus 2–80 karakter.', 'name', 'auth/invalid-name');
  }
  const cleanEmail = validateEmail(email);
  const pass = String(password || '');
  if (pass.length < 6) {
    throw fail('Kata sandi minimal 6 karakter.', 'password', 'auth/weak-password');
  }
  return { name: cleanName, email: cleanEmail, password: pass };
}

export function validateSignInInput(email, password) {
  const cleanEmail = validateEmail(email);
  const pass = String(password || '');
  if (!pass) throw fail('Kata sandi belum diisi.', 'password', 'auth/missing-password');
  return { email: cleanEmail, password: pass };
}
