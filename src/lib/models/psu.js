import * as THREE from 'three';
import { C, add, body, copper, glowMat, labelAt, makeDecal, makeFan, matte, metal, part, pcbMat, rounded, satin, tube } from './helpers.js';

export function buildPsu(root, ctx) {
  // --- outer casing (ghosts in x-ray) ---
  const casing = part(root, 'casing', { shell: true, stage: 0, explode: [0, 0.58, -0.05] });
  add(casing, rounded(2.28, 1.32, 1.46, 0.1, 4), body(C.obsidian), [0, 0, 0]);
  add(casing, rounded(0.03, 0.036, 1.16, 0.015), metal(C.mocha), [1.149, -0.23, 0]);
  add(casing, rounded(0.03, 0.03, 0.48, 0.012), metal(C.champagne), [1.149, 0.52, -0.3]);
  const decal = makeDecal('MONOCORE', '1000W · 80+ TITANIUM', { w: 1.05, color: '#efe2cf', align: 'left' });
  decal.rotation.y = Math.PI / 2;
  decal.position.set(1.153, 0.14, 0.1);
  casing.add(decal);
  for (const [x, z] of [[-0.92, -0.58], [0.92, -0.58], [-0.92, 0.58], [0.92, 0.58]]) {
    add(casing, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 20), metal(C.darkSteel), [x, -0.672, z], [0, 0, 0]);
  }

  // --- fan and grille ---
  const grille = part(root, 'fanGrille', { stage: 0, explode: [0, 0.12, 0.72] });
  const fan = makeFan({ radius: 0.43, depth: 0.12, blades: 7, dark: C.matte, bladeColor: 0x3f3b37, hubColor: C.champagne, ringColor: C.mocha });
  fan.group.position.set(0, 0, 0.745);
  grille.add(fan.group);
  ctx.spin.push({ rotor: fan.rotor, axis: 'z', speed: 1.9 });
  add(grille, new THREE.TorusGeometry(0.485, 0.045, 14, 72), satin(C.darkSteel, { roughness: 0.34, metalness: 0.9 }), [0, 0, 0.835]);
  add(grille, new THREE.TorusGeometry(0.2, 0.024, 10, 52), metal(C.mocha, { roughness: 0.32 }), [0, 0, 0.84]);
  for (let i = 0; i < 4; i++) {
    add(grille, rounded(0.99, 0.03, 0.03, 0.014), metal(C.mocha, { roughness: 0.34 }), [0, 0, 0.842], [0, 0, (i * Math.PI) / 4]);
  }
  add(grille, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 24), glowMat(C.champagneHi, 1.25), [0, 0, 0.846], [Math.PI / 2, 0, 0]);

  // --- internals: PCB, toroid, capacitors, heatsink, chokes, cables ---
  const inner = part(root, 'internals', { stage: 1, explode: [0, -0.12, -0.02] });
  add(inner, rounded(1.95, 0.055, 1.15, 0.03), pcbMat(0x121814), [0, -0.42, 0.02]);

  // main toroidal transformer
  add(inner, new THREE.TorusGeometry(0.27, 0.105, 16, 48), copper({ roughness: 0.32 }), [-0.5, -0.24, 0.04], [Math.PI / 2, 0, 0]);
  add(inner, new THREE.CylinderGeometry(0.155, 0.155, 0.17, 28), matte(C.black, { roughness: 0.5 }), [-0.5, -0.24, 0.04]);
  add(inner, new THREE.TorusGeometry(0.278, 0.024, 8, 48), metal(C.mocha), [-0.5, -0.24, 0.04], [Math.PI / 2, 0, 0]);

  // capacitor bank
  const capPos = [[0.06, 0.36], [0.3, 0.36], [0.54, 0.36], [0.78, 0.36], [0.14, 0.1], [0.42, 0.1]];
  capPos.forEach(([x, z], i) => {
    add(inner, new THREE.CylinderGeometry(0.086, 0.086, 0.46, 28), body(i % 2 ? C.graphite : C.obsidianHi, { roughness: 0.42 }), [x, -0.16, z]);
    add(inner, new THREE.CylinderGeometry(0.07, 0.07, 0.028, 24), metal(i % 3 === 0 ? C.champagne : C.mocha, { roughness: 0.3 }), [x, 0.082, z]);
    add(inner, new THREE.BoxGeometry(0.016, 0.42, 0.012), matte(C.black), [x, -0.16, z + 0.086]);
  });

  // secondary heatsink
  add(inner, rounded(0.7, 0.04, 0.28, 0.02), satin(C.darkSteel, { roughness: 0.4 }), [0.62, -0.36, -0.34]);
  for (let i = 0; i < 9; i++) {
    add(inner, new THREE.BoxGeometry(0.03, 0.44, 0.25), satin(C.darkSteel, { roughness: 0.38, metalness: 0.86 }), [0.32 + i * 0.072, -0.16, -0.34]);
  }
  // chokes and controller
  for (const [x, z] of [[-0.14, -0.34], [-0.14, 0.34], [0.3, -0.04]]) {
    add(inner, new THREE.CylinderGeometry(0.08, 0.08, 0.14, 24), matte(C.black, { roughness: 0.5 }), [x, -0.34, z]);
    add(inner, new THREE.CylinderGeometry(0.082, 0.082, 0.03, 24), metal(C.mocha, { roughness: 0.38 }), [x, -0.265, z]);
  }
  add(inner, rounded(0.26, 0.035, 0.2, 0.02), matte(C.black), [-0.08, -0.385, 0.6]);
  // output cables toward modular board
  const cableMat = matte(C.rubber, { roughness: 0.84, metalness: 0.08 });
  tube(inner, [[0.24, -0.37, -0.16], [0.42, -0.2, -0.38], [0.36, -0.08, -0.58], [0.3, -0.04, -0.73]], 0.033, cableMat, 36, 8);
  tube(inner, [[-0.06, -0.37, 0.12], [0.04, -0.16, -0.08], [0.08, -0.08, -0.36], [0.0, -0.03, -0.73]], 0.033, cableMat, 36, 8);
  tube(inner, [[0.52, -0.37, -0.08], [0.6, -0.18, -0.3], [0.58, -0.08, -0.52], [0.62, -0.03, -0.73]], 0.028, cableMat, 36, 8);

  // --- modular port panel (visible from the rear when assembled) ---
  const panel = part(root, 'modularPanel', { stage: 1, explode: [0, 0, -0.66] });
  add(panel, rounded(2.06, 1.05, 0.055, 0.05), body(C.soft, { roughness: 0.5 }), [0, 0, -0.758]);
  const socketMat = matte(C.black, { roughness: 0.5 });
  const rows = [
    { y: 0.22, xs: [-0.72, -0.43, -0.14, 0.15, 0.44, 0.73] },
    { y: -0.2, xs: [-0.55, -0.22, 0.11, 0.44] },
  ];
  rows.forEach(({ y, xs }) => {
    xs.forEach((x) => {
      add(panel, rounded(0.24, 0.17, 0.085, 0.028), socketMat, [x, y, -0.823]);
      add(panel, rounded(0.11, 0.022, 0.014, 0.007), metal(C.mocha), [x, y + 0.03, -0.871]);
    });
  });
  add(panel, rounded(0.36, 0.02, 0.014, 0.007), metal(C.champagne), [0.7, 0.45, -0.79]);

  labelAt(ctx, 'fanGrille', 'Mode Zero-RPM', 'Kipas diam hingga 40% beban', [0.36, 0.36, 0.85]);
  labelAt(ctx, 'casing', 'Sasis full-modular', 'Finishing anodized hitam', [1.14, 0.52, 0.55]);
  labelAt(ctx, 'internals', 'Trafo + kapasitor', 'Tata letak ilustratif', [-0.5, -0.1, 0.04]);
  labelAt(ctx, 'internals', 'PCB output modular', 'Kabel sleeved hitam', [0.82, -0.36, 0.38]);
  labelAt(ctx, 'modularPanel', 'Port modular', 'Konektor rata', [0.73, 0.22, -0.87]);
}
