import * as THREE from 'three';
import { C, add, body, instanced, labelAt, makeDecal, matte, metal, part, pcbMat, rounded, satin } from './helpers.js';

export function buildCpu(root, ctx) {
  // --- integrated heat spreader ---
  const ihs = part(root, 'ihs', { shell: true, stage: 0, explode: [0, 0.05, 0.68] });
  add(ihs, rounded(1.46, 1.46, 0.1, 0.12, 4), metal(0xb9a794, { roughness: 0.3, metalness: 0.94 }), [0, 0, 0.14]);
  add(ihs, rounded(1.22, 1.22, 0.034, 0.1, 4), metal(0xcbb9a5, { roughness: 0.27, metalness: 0.94 }), [0, 0, 0.2]);
  add(ihs, rounded(0.44, 0.018, 0.012, 0.008), metal(C.darkSteel), [0, 0.48, 0.221]);
  add(ihs, rounded(0.28, 0.018, 0.012, 0.008), metal(C.darkSteel), [0.08, 0.43, 0.221]);
  const decal = makeDecal('CORE X16', '', { w: 0.74, color: '#2a2119', align: 'center', weight: 800 });
  decal.position.set(0, -0.08, 0.219);
  ihs.add(decal);
  add(ihs, new THREE.CircleGeometry(0.068, 3), metal(C.gold, { roughness: 0.32 }), [-0.54, 0.54, 0.219], [0, 0, Math.PI / 2]);

  // --- thermal interface ---
  const tim = part(root, 'tim', { stage: 1, explode: [0, 0, 0.44] });
  add(
    tim,
    rounded(0.98, 0.98, 0.022, 0.06, 3),
    new THREE.MeshPhysicalMaterial({ color: C.pad, metalness: 0.55, roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.3, envMapIntensity: 1.15 }),
    [0, 0, 0.092],
  );

  // --- chiplet interposer ---
  const inter = part(root, 'interposer', { stage: 1, explode: [0, 0, 0.2] });
  add(inter, rounded(1.12, 1.12, 0.045, 0.06), satin(C.silicon, { metalness: 0.58, roughness: 0.42 }), [0, 0, 0.045]);
  const goldPad = metal(C.gold, { roughness: 0.36, metalness: 0.9 });
  const chipMat = body(0x3a332e, { metalness: 0.72, roughness: 0.3, clearcoat: 0.5 });
  for (const x of [-0.27, 0.27]) {
    add(inter, rounded(0.45, 0.43, 0.016, 0.03), goldPad, [x, 0.2, 0.071]);
    add(inter, rounded(0.4, 0.38, 0.035, 0.03), body(0x3a332e, { metalness: 0.72, roughness: 0.3, clearcoat: 0.5 }), [x, 0.2, 0.087]);
    add(inter, rounded(0.24, 0.018, 0.012, 0.006), metal(C.champagne), [x, 0.32, 0.107]);
  }
  add(inter, rounded(0.68, 0.27, 0.016, 0.03), goldPad, [0, -0.3, 0.071]);
  add(inter, rounded(0.62, 0.22, 0.035, 0.03), chipMat, [0, -0.3, 0.087]);
  const traceMat = metal(C.gold, { roughness: 0.4, metalness: 0.85 });
  add(inter, rounded(0.026, 0.25, 0.01, 0.006), traceMat, [-0.27, -0.04, 0.068]);
  add(inter, rounded(0.026, 0.25, 0.01, 0.006), traceMat, [0.27, -0.04, 0.068]);
  add(inter, rounded(0.72, 0.02, 0.01, 0.006), traceMat, [0, 0.52, 0.068]);
  add(inter, rounded(0.62, 0.02, 0.01, 0.006), traceMat, [0, -0.52, 0.068]);
  for (const [x, y] of [[-0.48, 0.48], [0.48, 0.48], [-0.48, -0.48], [0.48, -0.48]]) {
    add(inter, new THREE.CylinderGeometry(0.035, 0.035, 0.018, 16), metal(C.mocha), [x, y, 0.07], [Math.PI / 2, 0, 0]);
  }

  // --- substrate, SMDs and gold contact array ---
  const sub = part(root, 'substrate', { stage: 2, explode: [0, -0.02, -0.42] });
  add(sub, rounded(1.9, 1.9, 0.07, 0.1, 4), pcbMat(0x121813), [0, 0, -0.01]);
  const edgeGold = metal(C.gold, { roughness: 0.4 });
  add(sub, rounded(1.58, 0.018, 0.018, 0.008), edgeGold, [0, 0.855, 0.026]);
  add(sub, rounded(1.58, 0.018, 0.018, 0.008), edgeGold, [0, -0.855, 0.026]);
  add(sub, rounded(0.018, 1.7, 0.018, 0.008), edgeGold, [0.855, 0, 0.026]);
  add(sub, rounded(0.018, 1.7, 0.018, 0.008), edgeGold, [-0.855, 0, 0.026]);
  add(sub, new THREE.CircleGeometry(0.06, 3), edgeGold, [-0.82, 0.82, 0.027], [0, 0, Math.PI / 2]);
  const smdMat = satin(C.darkSteel, { roughness: 0.4 });
  const capMat = satin(C.nickel, { roughness: 0.35 });
  for (const y of [0.8, -0.8]) {
    for (let i = 0; i < 9; i++) {
      const x = -0.52 + i * 0.13;
      add(sub, rounded(0.075, 0.034, 0.03, 0.012), i % 2 ? smdMat : capMat, [x, y, 0.032]);
    }
  }
  for (const x of [0.8, -0.8]) {
    for (let i = 0; i < 7; i++) {
      const y = -0.48 + i * 0.16;
      add(sub, rounded(0.034, 0.085, 0.03, 0.012), i % 2 ? capMat : smdMat, [x, y, 0.032]);
    }
  }
  const padGeo = new THREE.BoxGeometry(0.038, 0.038, 0.012);
  const pads = [];
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 20; j++) {
      pads.push([-0.665 + i * 0.07, -0.665 + j * 0.07, -0.052]);
    }
  }
  instanced(sub, padGeo, metal(C.gold, { roughness: 0.34 }), pads, false);

  labelAt(ctx, 'ihs', 'IHS tembaga-nikel', 'Finishing matte · 16-core', [-0.73, 0.68, 0.19]);
  labelAt(ctx, 'tim', 'Thermal interface', 'Lapisan penghantar panas', [-0.5, -0.48, 0.092]);
  labelAt(ctx, 'interposer', '2× CCD + I/O die', 'Tata letak ilustratif', [0.48, 0.2, 0.095]);
  labelAt(ctx, 'substrate', 'Substrat 1,9 mm', 'Kontak pad emas', [0.93, -0.82, 0.03]);
}
