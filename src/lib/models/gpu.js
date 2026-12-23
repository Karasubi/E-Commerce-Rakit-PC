import * as THREE from 'three';
import { C, add, body, copper, instanced, labelAt, makeDecal, makeFan, matte, metal, part, pcbMat, rounded, satin } from './helpers.js';

export function buildGpu(root, ctx) {
  // --- shroud frame (ghosts in x-ray) ---
  const shroud = part(root, 'shroud', { shell: true, stage: 0, explode: [0, 0.08, 0.95] });
  const shellMat = body(C.obsidian);
  add(shroud, rounded(2.64, 0.16, 0.17, 0.075), shellMat, [0, 0.48, 0.22]);
  add(shroud, rounded(2.64, 0.15, 0.17, 0.07), body(C.obsidian), [0, -0.485, 0.22]);
  add(shroud, rounded(0.15, 1.12, 0.17, 0.07), body(C.obsidian), [-1.245, 0, 0.22]);
  add(shroud, rounded(0.15, 1.12, 0.17, 0.07), body(C.obsidian), [1.245, 0, 0.22]);
  add(shroud, rounded(0.72, 0.034, 0.035, 0.017), metal(C.champagne), [-0.68, 0.485, 0.305]);
  add(shroud, rounded(0.28, 0.02, 0.025, 0.01), metal(C.mocha), [1.04, 0.485, 0.307]);
  for (const [x, y] of [[-1.16, 0.48], [1.16, 0.48], [-1.16, -0.48], [1.16, -0.48]]) {
    add(shroud, new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20), metal(C.darkSteel), [x, y, 0.31], [Math.PI / 2, 0, 0]);
  }
  const decal = makeDecal('MONOLITH R24', '', { w: 0.84, color: '#efe2cf', align: 'left' });
  decal.position.set(0.18, 0.485, 0.311);
  shroud.add(decal);

  // --- three fans ---
  const fans = part(root, 'fans', { stage: 1, explode: [0, 0.05, 0.55] });
  for (const x of [-0.82, 0, 0.82]) {
    const f = makeFan({ radius: 0.355, depth: 0.16, blades: 9, dark: C.matte, bladeColor: 0x403c38, hubColor: C.champagne, ringColor: C.mocha });
    f.group.position.set(x, -0.005, 0.135);
    fans.add(f.group);
    ctx.spin.push({ rotor: f.rotor, axis: 'z', speed: 2.5 });
  }

  // --- fin stack + vapour chamber + heatpipes ---
  const heatsink = part(root, 'heatsink', { stage: 1, explode: [0, 0, 0.26] });
  const finMat = metal(0x83786c, { roughness: 0.38, metalness: 0.92 });
  const finGeo = new THREE.BoxGeometry(0.036, 0.82, 0.2);
  instanced(
    heatsink,
    finGeo,
    finMat,
    Array.from({ length: 48 }, (_, i) => [-1.1 + i * (2.2 / 47), -0.015, 0.02]),
  );
  add(heatsink, rounded(2.3, 0.84, 0.06, 0.03), satin(C.darkSteel, { roughness: 0.42 }), [0, -0.015, -0.11]);
  for (const y of [-0.26, 0.24]) {
    add(heatsink, new THREE.CylinderGeometry(0.034, 0.034, 2.28, 18), copper(), [0, y, -0.06], [0, 0, Math.PI / 2]);
  }

  // --- PCB, die, VRAM, PCIe edge, bracket ---
  const pcb = part(root, 'pcb', { stage: 2, explode: [0, -0.05, -0.32] });
  add(pcb, rounded(2.42, 0.94, 0.045, 0.03), pcbMat(C.pcb), [0, -0.02, -0.19]);
  add(pcb, rounded(0.6, 0.58, 0.02, 0.03), metal(C.darkSteel), [0, -0.02, -0.162]);
  add(pcb, rounded(0.5, 0.48, 0.04, 0.025), satin(C.silicon, { roughness: 0.38 }), [0, -0.02, -0.152]);
  const vramMat = matte(C.black, { roughness: 0.5 });
  for (const [x, y] of [[-0.42, 0.3], [-0.42, 0.1], [-0.42, -0.1], [-0.42, -0.3], [0.42, 0.3], [0.42, 0.1], [0.42, -0.1], [0.42, -0.3]]) {
    add(pcb, rounded(0.16, 0.13, 0.03, 0.02), vramMat, [x, y, -0.154]);
  }
  const vrmMat = satin(C.silicon, { roughness: 0.4 });
  for (let i = 0; i < 6; i++) {
    add(pcb, rounded(0.055, 0.08, 0.03, 0.015), vrmMat, [0.76 + i * 0.075, 0.3, -0.15]);
  }
  add(pcb, rounded(0.22, 0.12, 0.13, 0.025), matte(C.black, { roughness: 0.55 }), [0.72, 0.43, -0.14]);
  add(pcb, rounded(0.22, 0.12, 0.13, 0.025), matte(C.black, { roughness: 0.55 }), [1.0, 0.43, -0.14]);
  add(pcb, rounded(0.18, 0.012, 0.02, 0.006), metal(C.champagne), [0.72, 0.494, -0.14]);
  add(pcb, rounded(0.18, 0.012, 0.02, 0.006), metal(C.champagne), [1.0, 0.494, -0.14]);
  const gold = metal(C.gold, { roughness: 0.33 });
  add(pcb, rounded(0.33, 0.058, 0.045, 0.015), gold, [-0.81, -0.525, -0.19]);
  add(pcb, rounded(0.44, 0.058, 0.045, 0.015), gold, [-0.32, -0.525, -0.19]);
  const grooveMat = matte(C.black);
  for (let i = 0; i < 14; i++) {
    add(pcb, new THREE.BoxGeometry(0.008, 0.05, 0.012), grooveMat, [-0.94 + i * 0.042, -0.525, -0.166]);
  }
  add(pcb, rounded(0.045, 1.14, 0.25, 0.018), metal(C.steel, { roughness: 0.36 }), [-1.35, 0.03, -0.1]);
  add(pcb, rounded(0.13, 0.05, 0.25, 0.018), metal(C.steel, { roughness: 0.36 }), [-1.3, 0.6, -0.1]);
  for (const y of [-0.15, -0.32]) {
    add(pcb, rounded(0.06, 0.11, 0.13, 0.02), matte(C.black), [-1.385, y, -0.09]);
  }

  // --- backplate ---
  const backplate = part(root, 'backplate', { shell: true, stage: 0, explode: [0, 0, -0.68] });
  add(backplate, rounded(2.56, 1.02, 0.055, 0.05), body(C.obsidianHi), [0, 0, -0.275]);
  add(backplate, rounded(0.92, 0.03, 0.02, 0.01), metal(C.mocha), [-0.56, 0.38, -0.305]);
  add(backplate, rounded(0.35, 0.03, 0.02, 0.01), metal(C.champagne), [0.42, 0.38, -0.305]);
  add(backplate, new THREE.TorusGeometry(0.1, 0.016, 8, 36), metal(C.darkSteel), [0, -0.02, -0.306]);

  labelAt(ctx, 'shroud', 'Shroud aluminium', 'Frame anodized · 2.5 slot', [-1.24, 0.48, 0.3]);
  labelAt(ctx, 'fans', 'Triple-fan matte', '<22 dBA · static pressure', [0.82, 0.36, 0.24]);
  labelAt(ctx, 'heatsink', 'Vapor chamber + fins', 'Sirip rapat tembaga-nikel', [0.92, -0.36, 0.1]);
  labelAt(ctx, 'pcb', 'PCB 24GB GDDR7', 'PCIe 5.0 ×16', [0.38, 0.3, -0.14]);
  labelAt(ctx, 'backplate', 'Backplate penuh', 'Pendingin pasif tambahan', [1.08, -0.42, -0.305]);
}
