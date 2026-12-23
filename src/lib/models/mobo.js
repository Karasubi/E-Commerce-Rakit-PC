import * as THREE from 'three';
import { C, add, body, instanced, labelAt, makeDecal, matte, metal, part, pcbMat, rounded, satin } from './helpers.js';

export function buildMobo(root, ctx) {
  // --- main PCB with socket, DIMM slots, PCIe slots and headers ---
  const pcb = part(root, 'pcb', { stage: 2, explode: [0, -0.06, -0.38] });
  add(pcb, rounded(2.6, 2.1, 0.065, 0.08), pcbMat(0x101513), [0, 0, 0]);

  // dim copper traces on the board surface
  const traceMat = pcbMat(0x3b3025, { metalness: 0.65, roughness: 0.38 });
  for (const [x, y, w, h] of [
    [0.1, 0.5, 0.26, 0.012], [0.12, 0.42, 0.2, 0.012], [0.14, 0.34, 0.16, 0.012],
    [0.16, -0.02, 0.012, 0.36], [0.24, -0.02, 0.012, 0.36], [0.32, -0.02, 0.012, 0.36],
    [-0.98, -0.42, 0.012, 0.5], [-0.9, -0.42, 0.012, 0.5], [0.06, -0.95, 0.24, 0.012],
    [0.3, 0.72, 0.3, 0.012], [0.34, 0.78, 0.22, 0.012], [1.12, 0.62, 0.012, 0.3],
  ]) {
    add(pcb, rounded(w, h, 0.008, 0.004), traceMat, [x, y, 0.037]);
  }

  // mounting holes
  for (const [x, y] of [[-1.17, 0.94], [1.17, 0.94], [-1.17, -0.94], [1.17, -0.94], [0.12, 0.94], [0.12, -0.94]]) {
    add(pcb, new THREE.TorusGeometry(0.048, 0.014, 8, 28), metal(C.gold, { roughness: 0.36 }), [x, y, 0.036]);
    add(pcb, new THREE.CylinderGeometry(0.032, 0.032, 0.012, 20), matte(C.black), [x, y, 0.04], [Math.PI / 2, 0, 0]);
  }

  // CPU socket
  add(pcb, rounded(0.62, 0.62, 0.06, 0.06), matte(C.black, { roughness: 0.58 }), [-0.35, 0.34, 0.06]);
  add(pcb, rounded(0.47, 0.47, 0.025, 0.035), satin(C.silicon, { roughness: 0.42 }), [-0.35, 0.34, 0.098]);
  const pinGeo = new THREE.BoxGeometry(0.026, 0.026, 0.01);
  const pins = [];
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 9; j++) {
      pins.push([-0.35 - 0.16 + i * 0.04, 0.34 - 0.16 + j * 0.04, 0.112]);
    }
  }
  instanced(pcb, pinGeo, metal(C.gold, { roughness: 0.36 }), pins, false);
  add(pcb, rounded(0.62, 0.032, 0.045, 0.016), metal(C.steel, { roughness: 0.36 }), [-0.35, 0.035, 0.1]);
  add(pcb, rounded(0.075, 0.075, 0.05, 0.02), metal(C.steel, { roughness: 0.36 }), [0.01, 0.035, 0.105]);

  // 4 DIMM slots with mocha clips
  const slotYs = 0.24;
  [0.42, 0.56, 0.70, 0.84].forEach((x) => {
    add(pcb, rounded(0.08, 1.12, 0.11, 0.028), matte(C.black, { roughness: 0.55 }), [x, slotYs, 0.07]);
    add(pcb, rounded(0.03, 0.92, 0.018, 0.008), matte(0x050505), [x, slotYs, 0.128]);
    add(pcb, rounded(0.088, 0.1, 0.14, 0.028), metal(C.mocha, { roughness: 0.34 }), [x, slotYs + 0.52, 0.08]);
    add(pcb, rounded(0.088, 0.1, 0.14, 0.028), metal(C.mocha, { roughness: 0.34 }), [x, slotYs - 0.52, 0.08]);
  });

  // 24-pin ATX header
  add(pcb, rounded(0.13, 0.62, 0.16, 0.032), matte(C.black, { roughness: 0.55 }), [1.12, 0.15, 0.11]);
  const pin24 = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 2; c++) {
      pin24.push([1.085 + c * 0.07, 0.15 - 0.24 + r * 0.08, 0.195]);
    }
  }
  instanced(pcb, new THREE.BoxGeometry(0.038, 0.038, 0.012), metal(C.gold, { roughness: 0.38, color: C.darkSteel }), pin24, false);

  // PCIe slots
  const pcieYs = [-0.2, -0.55, -0.86];
  pcieYs.forEach((y, idx) => {
    if (idx === 0) add(pcb, rounded(1.36, 0.155, 0.065, 0.045), metal(C.mocha, { roughness: 0.34 }), [-0.42, y, 0.072]);
    add(pcb, rounded(1.24, 0.085, 0.11, 0.03), satin(C.darkSteel, { roughness: 0.4 }), [-0.42, y, idx === 0 ? 0.11 : 0.075]);
    add(pcb, rounded(1.1, 0.028, 0.025, 0.01), matte(C.black), [-0.42, y, idx === 0 ? 0.17 : 0.136]);
  });

  // headers, battery, audio caps
  add(pcb, rounded(0.34, 0.1, 0.13, 0.025), matte(C.black), [-0.82, -0.99, 0.08]);
  add(pcb, rounded(0.22, 0.1, 0.13, 0.025), matte(C.black), [-0.38, -0.99, 0.08]);
  add(pcb, rounded(0.26, 0.1, 0.13, 0.025), matte(C.black), [0.24, -0.99, 0.08]);
  add(pcb, new THREE.CylinderGeometry(0.135, 0.135, 0.028, 36), metal(C.steel, { roughness: 0.3 }), [0.34, -0.93, 0.052], [Math.PI / 2, 0, 0]);
  add(pcb, new THREE.CylinderGeometry(0.09, 0.09, 0.012, 28), body(C.graphite), [0.34, -0.93, 0.07], [Math.PI / 2, 0, 0]);
  const capMat = satin(C.nickel, { roughness: 0.34 });
  for (const [x, y] of [[-0.82, 0.72], [-0.92, 0.72], [0.16, 0.62], [0.16, 0.52], [0.2, -0.92], [0.9, 0.68]]) {
    add(pcb, new THREE.CylinderGeometry(0.036, 0.036, 0.1, 16), capMat, [x, y, 0.078], [Math.PI / 2, 0, 0]);
  }

  // --- VRM heatsinks (x-ray shells) ---
  const vrm = part(root, 'vrm', { shell: true, stage: 0, explode: [0.04, 0.46, 0.5] });
  const vrmBody = body(C.obsidianHi);
  add(vrm, rounded(0.94, 0.19, 0.16, 0.05), vrmBody, [-0.2, 0.91, 0.13]);
  const vrmFin = body(C.obsidian, { roughness: 0.42 });
  for (let i = 0; i < 15; i++) {
    const x = -0.63 + i * (0.86 / 14);
    add(vrm, new THREE.BoxGeometry(0.034, 0.22, 0.16), vrmFin, [x, 0.91, 0.265]);
  }
  add(vrm, rounded(0.86, 0.022, 0.022, 0.01), metal(C.mocha), [-0.2, 1.022, 0.26]);
  add(vrm, rounded(0.2, 0.48, 0.16, 0.05), vrmBody, [-1.15, 0.34, 0.12]);
  for (let i = 0; i < 8; i++) {
    add(vrm, new THREE.BoxGeometry(0.16, 0.032, 0.15), vrmFin, [-1.15, 0.14 + i * 0.058, 0.255]);
  }

  // --- rear I/O shield ---
  const io = part(root, 'ioShield', { shell: true, stage: 0, explode: [-0.36, 0.3, 0.54] });
  add(io, rounded(0.55, 0.45, 0.42, 0.075, 4), body(C.obsidian), [-1.0, 0.8, 0.23]);
  add(io, rounded(0.5, 0.095, 0.04, 0.028), metal(C.mocha, { roughness: 0.34 }), [-1.0, 0.945, 0.447]);
  add(io, rounded(0.18, 0.018, 0.02, 0.008), metal(C.champagne), [-1.15, 0.945, 0.47]);
  const decal = makeDecal('Z-DARK', '', { w: 0.4, color: '#efe2cf', align: 'left' });
  decal.position.set(-1.07, 0.79, 0.447);
  io.add(decal);

  // --- M.2 shield ---
  const m2 = part(root, 'm2', { shell: true, stage: 1, explode: [-0.22, -0.16, 0.56] });
  add(m2, rounded(1.04, 0.15, 0.055, 0.055), body(C.obsidianHi), [-0.48, -0.375, 0.12]);
  add(m2, rounded(0.46, 0.026, 0.02, 0.01), metal(C.champagne), [-0.76, -0.375, 0.153]);
  add(m2, rounded(0.14, 0.06, 0.02, 0.02), metal(C.darkSteel), [-0.06, -0.375, 0.153]);

  // --- chipset heatsink ---
  const chipset = part(root, 'chipset', { shell: true, stage: 1, explode: [0.35, -0.3, 0.52] });
  add(chipset, rounded(0.44, 0.44, 0.11, 0.09, 4), body(C.obsidian), [0.72, -0.62, 0.13]);
  add(chipset, rounded(0.26, 0.26, 0.045, 0.035), metal(C.mocha, { roughness: 0.34 }), [0.72, -0.62, 0.2], [0, 0, Math.PI / 4]);
  add(chipset, new THREE.CircleGeometry(0.045, 24), metal(C.champagne), [0.72, -0.62, 0.226]);

  labelAt(ctx, 'vrm', 'VRM 20+2 fase', 'Heatsink monoblok', [0.22, 0.94, 0.3]);
  labelAt(ctx, 'ioShield', 'Shield I/O belakang', 'Pelindung aluminium', [-1.0, 0.9, 0.446]);
  labelAt(ctx, 'pcb', 'PCB 6-lapis', 'PCIe 5.0 · 4× M.2', [0.24, 0.36, 0.14]);
  labelAt(ctx, 'm2', 'M.2 Shield', 'Pendingin NVMe Gen5', [-0.72, -0.375, 0.16]);
  labelAt(ctx, 'chipset', 'Chipset heatsink', 'Aliran udara pasif', [0.72, -0.62, 0.23]);
}
