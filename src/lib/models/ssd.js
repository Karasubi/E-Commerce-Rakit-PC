import * as THREE from 'three';
import { C, add, body, glowMat, labelAt, makeDecal, matte, metal, part, pcbMat, rounded, satin } from './helpers.js';

export function buildSsd(root, ctx) {
  // --- top heatsink shell ---
  const top = part(root, 'topHeatsink', { shell: true, stage: 0, explode: [0, 0.16, 0.72] });
  add(top, rounded(2.26, 0.68, 0.09, 0.06), body(C.obsidian), [0, 0, 0.15]);
  const finMat = body(C.obsidianHi, { roughness: 0.4 });
  for (const y of [-0.21, -0.105, 0, 0.105, 0.21]) {
    add(top, rounded(2.1, 0.048, 0.1, 0.024), finMat, [0, y, 0.213]);
  }
  add(top, rounded(0.68, 0.034, 0.03, 0.014), metal(C.champagne), [-0.66, 0.287, 0.198]);
  add(top, rounded(0.2, 0.034, 0.03, 0.014), metal(C.mocha), [0.9, 0.287, 0.198]);
  const decal = makeDecal('VAULT N4', '', { w: 0.62, color: '#efe2cf', align: 'left' });
  decal.position.set(0.2, -0.275, 0.197);
  top.add(decal);
  add(top, new THREE.CircleGeometry(0.032, 20), glowMat(C.champagneHi, 1.4), [-1.02, 0.26, 0.198]);

  // --- thermal pad ---
  const pad = part(root, 'thermalPad', { stage: 1, explode: [0, 0, 0.34] });
  add(pad, rounded(2.02, 0.56, 0.04, 0.04), new THREE.MeshPhysicalMaterial({ color: C.pad, metalness: 0.45, roughness: 0.52, clearcoat: 0.25, clearcoatRoughness: 0.45 }), [0, 0, 0.086]);
  add(pad, rounded(0.5, 0.12, 0.02, 0.02), matte(C.soft), [-0.5, 0, 0.062]);

  // --- PCB, controller, NAND, DRAM ---
  const pcb = part(root, 'pcb', { stage: 2, explode: [0, 0, -0.02] });
  add(pcb, rounded(2.5, 0.72, 0.045, 0.03), pcbMat(0x0f1512), [0, 0, 0.034]);
  const gold = metal(C.gold, { roughness: 0.34 });
  add(pcb, rounded(0.27, 0.2, 0.05, 0.015), gold, [-1.13, 0.17, 0.034]);
  add(pcb, rounded(0.27, 0.25, 0.05, 0.015), gold, [-1.13, -0.15, 0.034]);
  add(pcb, rounded(0.09, 0.075, 0.056, 0.02), matte(C.black), [-1.06, 0.025, 0.034]);
  const nandMat = satin(C.silicon, { roughness: 0.4, metalness: 0.58 });
  add(pcb, rounded(0.36, 0.46, 0.05, 0.035), nandMat, [-0.74, 0, 0.08]);
  add(pcb, rounded(0.36, 0.46, 0.05, 0.035), nandMat, [-0.3, 0, 0.08]);
  add(pcb, rounded(0.44, 0.44, 0.052, 0.04), body(0x36312e, { metalness: 0.72, roughness: 0.3, clearcoat: 0.5 }), [0.22, 0.02, 0.081]);
  add(pcb, rounded(0.2, 0.022, 0.015, 0.008), metal(C.champagne), [0.22, 0.17, 0.11]);
  add(pcb, rounded(0.28, 0.32, 0.05, 0.03), nandMat, [0.66, 0.02, 0.08]);
  add(pcb, rounded(0.22, 0.26, 0.05, 0.03), matte(C.black), [0.97, 0.02, 0.08]);
  const smd = metal(C.darkSteel, { roughness: 0.36 });
  for (const [x, z] of [[0.0, -0.26], [0.13, -0.26], [-0.58, -0.27], [-0.02, 0.285], [0.47, -0.27]]) {
    add(pcb, new THREE.CylinderGeometry(0.026, 0.026, 0.045, 12), smd, [x, z, 0.07], [Math.PI / 2, 0, 0]);
  }
  for (const [x, y] of [[-0.98, 0.3], [-0.5, -0.3], [0.45, 0.3], [0.96, -0.25]]) {
    add(pcb, rounded(0.08, 0.035, 0.025, 0.01), smd, [x, y, 0.066]);
  }

  // --- bottom plate ---
  const bottom = part(root, 'bottomPlate', { shell: true, stage: 0, explode: [0, -0.2, -0.72] });
  add(bottom, rounded(2.2, 0.64, 0.07, 0.055), body(C.obsidianHi), [0, 0, -0.13]);
  add(bottom, rounded(1.35, 0.034, 0.028, 0.014), metal(C.mocha), [-0.28, -0.24, -0.172]);
  add(bottom, rounded(0.24, 0.034, 0.028, 0.014), metal(C.champagne), [0.78, -0.24, -0.172]);

  labelAt(ctx, 'topHeatsink', 'Heatsink anodized', 'Sirip ekstrusi aluminium', [-1.0, 0.3, 0.2]);
  labelAt(ctx, 'thermalPad', 'Thermal pad', 'Antarmuka konduktif', [0.72, 0.28, 0.09]);
  labelAt(ctx, 'pcb', 'Kontroler Gen5', '14.000 MB/s baca', [0.24, 0.24, 0.11]);
  labelAt(ctx, 'pcb', 'NAND 4TB', '3.000 TBW', [-0.55, 0.24, 0.1]);
  labelAt(ctx, 'bottomPlate', 'Pelat bawah', 'Pendingin dua sisi', [-0.8, -0.3, -0.17]);
}
