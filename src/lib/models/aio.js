import * as THREE from 'three';
import { C, add, body, glowMat, instanced, labelAt, makeFan, matte, metal, part, rounded, satin, tube } from './helpers.js';

export function buildAio(root, ctx) {
  // --- 360mm radiator (shell ghosts in x-ray) ---
  const rad = part(root, 'radiator', { shell: true, stage: 1, explode: [0, 0.08, -0.3] });
  const finGeo = new THREE.BoxGeometry(0.018, 0.9, 0.24);
  instanced(
    rad,
    finGeo,
    satin(0x786c61, { roughness: 0.4, metalness: 0.9 }),
    Array.from({ length: 50 }, (_, i) => [-1.04 + i * (2.08 / 49), 0.5, 0]),
  );
  add(rad, rounded(2.56, 0.15, 0.34, 0.06), body(C.obsidian), [-0.02, 0.98, 0]);
  add(rad, rounded(2.56, 0.15, 0.34, 0.06), body(C.obsidian), [-0.02, 0.02, 0]);
  add(rad, rounded(0.14, 1.05, 0.34, 0.06), body(C.obsidian), [-1.27, 0.5, 0]);
  add(rad, rounded(0.14, 1.05, 0.34, 0.06), body(C.obsidian), [1.23, 0.5, 0]);
  add(rad, rounded(1.2, 0.036, 0.026, 0.014), metal(C.champagne, { roughness: 0.32 }), [-0.48, 0.995, 0.174]);
  add(rad, rounded(0.36, 0.036, 0.026, 0.014), metal(C.mocha, { roughness: 0.34 }), [0.78, 0.995, 0.174]);
  add(rad, rounded(1.6, 0.02, 0.02, 0.01), metal(C.darkSteel, { roughness: 0.36 }), [-0.15, 0.06, 0.174]);

  // --- three 120mm pressure fans ---
  const fans = part(root, 'fans', { stage: 0, explode: [0, 0.08, 0.64] });
  for (const x of [-0.82, 0, 0.82]) {
    const f = makeFan({ radius: 0.335, depth: 0.17, frame: true, blades: 9, dark: C.matte, bladeColor: 0x3e3a36, hubColor: C.champagne, ringColor: C.mocha });
    f.group.position.set(x, 0.5, 0.33);
    fans.add(f.group);
    ctx.spin.push({ rotor: f.rotor, axis: 'z', speed: 2.05 });
  }

  // --- pump block ---
  const pump = part(root, 'pump', { stage: 1, explode: [-0.16, -0.42, 0.36] });
  add(pump, rounded(0.72, 0.72, 0.06, 0.08), metal(C.darkSteel, { roughness: 0.36 }), [-0.6, -0.56, 0.115]);
  add(pump, new THREE.CylinderGeometry(0.36, 0.36, 0.26, 64), body(C.obsidian), [-0.6, -0.56, 0.27], [Math.PI / 2, 0, 0]);
  add(pump, new THREE.TorusGeometry(0.255, 0.035, 12, 72), metal(C.champagne, { roughness: 0.28 }), [-0.6, -0.56, 0.408]);
  add(pump, new THREE.CylinderGeometry(0.222, 0.222, 0.026, 64), body(C.black, { roughness: 0.12, metalness: 0.68, clearcoat: 1 }), [-0.6, -0.56, 0.412], [Math.PI / 2, 0, 0]);
  add(pump, new THREE.TorusGeometry(0.105, 0.014, 10, 60), glowMat(C.champagneHi, 1.3), [-0.6, -0.56, 0.43]);
  add(pump, new THREE.CylinderGeometry(0.036, 0.036, 0.022, 24), metal(C.champagne), [-0.6, -0.56, 0.435], [Math.PI / 2, 0, 0]);
  // inlet / outlet fittings
  for (const y of [-0.4, -0.7]) {
    add(pump, new THREE.CylinderGeometry(0.07, 0.07, 0.12, 28), metal(C.mocha, { roughness: 0.34 }), [-0.215, y, 0.28], [0, 0, Math.PI / 2]);
    add(pump, new THREE.TorusGeometry(0.074, 0.016, 8, 28), metal(C.champagne), [-0.16, y, 0.28], [0, Math.PI / 2, 0]);
  }

  // --- braided tubes ---
  const tubes = part(root, 'tubes', { stage: 2, explode: [0.28, -0.12, 0.28] });
  const rubber = matte(C.rubber, { roughness: 0.84, metalness: 0.08 });
  tube(tubes, [[1.18, 0.22, 0.04], [1.38, 0.02, 0.18], [1.35, -0.4, 0.3], [0.95, -0.68, 0.36], [0.3, -0.55, 0.34], [-0.12, -0.4, 0.28]], 0.058, rubber, 72, 12);
  tube(tubes, [[1.18, 0.06, 0.04], [1.44, -0.18, 0.2], [1.4, -0.6, 0.34], [0.98, -0.84, 0.38], [0.3, -0.82, 0.36], [-0.12, -0.7, 0.28]], 0.058, rubber, 72, 12);
  // subtle braid collars along the runs
  for (const [x, y, z, rz] of [[1.33, -0.3, 0.27, 0], [1.37, -0.48, 0.32, 0], [0.95, -0.68, 0.36, 0.35], [0.3, -0.55, 0.34, 1.45], [0.3, -0.82, 0.36, 1.45]]) {
    const collar = new THREE.TorusGeometry(0.062, 0.012, 8, 28);
    add(tubes, collar, metal(C.mocha, { roughness: 0.36 }), [x, y, z], [0, Math.PI / 2, rz]);
  }

  labelAt(ctx, 'radiator', 'Radiator 360mm', 'Aluminium matte', [-1.27, 0.98, 0.12]);
  labelAt(ctx, 'fans', '3× fan 120mm', 'Static pressure', [0.92, 0.84, 0.42]);
  labelAt(ctx, 'pump', 'Blok pompa', 'Pompa 18 dBA', [-0.9, -0.44, 0.4]);
  labelAt(ctx, 'tubes', 'Selang berlapis kain', 'Profil akustik senyap', [1.38, -0.42, 0.34]);
}
