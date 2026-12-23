import * as THREE from 'three';
import { buildAio } from './aio.js';
import { buildAir } from './air.js';
import { buildCase } from './case.js';
import { buildCpu } from './cpu.js';
import { buildGpu } from './gpu.js';
import { buildMobo } from './mobo.js';
import { buildPsu } from './psu.js';
import { buildRam } from './ram.js';
import { buildSsd } from './ssd.js';

const BUILDERS = {
  cpu: buildCpu,
  gpu: buildGpu,
  mobo: buildMobo,
  ram: buildRam,
  ssd: buildSsd,
  psu: buildPsu,
  aio: buildAio,
  air: buildAir,
  case: buildCase,
};

const VIEW_DIRS = {
  case: [0.72, 0.27, 1],
  psu: [0.86, 0.34, 1],
  gpu: [0.56, 0.3, 1],
  mobo: [0.4, 0.26, 1],
  ram: [0.46, 0.28, 1],
};

/**
 * Build one illustrative part as an exploded-view assembly.
 * @param {string} type one of cpu, gpu, mobo, ram, ssd, psu, aio, air, case
 */
export function buildModel(type) {
  const root = new THREE.Group();
  root.name = `rakit-model-${type}`;
  const ctx = { labels: [], spin: [] };
  const builder = BUILDERS[type] || BUILDERS.cpu;
  builder(root, ctx);
  return {
    root,
    labels: ctx.labels,
    spin: ctx.spin,
    viewDir: VIEW_DIRS[type] || [0.5, 0.32, 1],
  };
}

/** Dispose every geometry, material and texture below an object. */
export function disposeObject(object) {
  if (!object) return;
  object.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = o.material ? [].concat(o.material) : [];
    for (const m of mats) {
      if (!m) continue;
      for (const key of Object.keys(m)) {
        const value = m[key];
        if (value && value.isTexture) value.dispose();
      }
      m.dispose();
    }
  });
}
