import * as THREE from 'three';
import { C, add, body, glassMat, labelAt, makeDecal, makeFan, matte, metal, part, pcbMat, rounded, satin } from './helpers.js';

export function buildCase(root, ctx) {
  // --- structural aluminium frame (stays put) ---
  const frame = part(root, 'frame', { stage: 2, explode: [0, 0, 0] });
  const alloy = body(C.obsidian);
  add(frame, rounded(1.32, 0.1, 2.1, 0.08, 4), alloy, [0, 1.1, 0]);
  add(frame, rounded(1.32, 0.11, 2.1, 0.08, 4), body(C.obsidianHi), [0, -1.09, 0]);
  for (const x of [-0.615, 0.615]) {
    for (const z of [-0.975, 0.975]) {
      add(frame, rounded(0.09, 2.08, 0.09, 0.04), body(C.obsidian), [x, 0, z]);
    }
  }
  add(frame, rounded(1.2, 1.98, 0.045, 0.06), body(C.obsidianHi, { roughness: 0.42 }), [0, 0, -1.0]);
  // top vent inset and slats
  add(frame, rounded(0.78, 0.024, 0.62, 0.02), matte(C.black, { roughness: 0.56 }), [0, 1.152, 0.25]);
  for (let i = 0; i < 6; i++) {
    add(frame, rounded(0.022, 0.014, 0.55, 0.006), metal(C.darkSteel, { roughness: 0.35 }), [-0.28 + i * 0.112, 1.168, 0.25]);
  }
  add(frame, rounded(0.8, 0.022, 0.05, 0.012), metal(C.champagne, { roughness: 0.3 }), [0, 1.152, -0.72]);
  add(frame, rounded(0.34, 0.022, 0.05, 0.012), metal(C.mocha, { roughness: 0.34 }), [0.26, 1.152, -0.83]);
  // front I/O on the top edge
  add(frame, rounded(0.3, 0.032, 0.075, 0.016), matte(C.black), [0.36, 1.16, 0.9]);
  add(frame, new THREE.CylinderGeometry(0.022, 0.022, 0.016, 20), metal(C.champagne), [0.28, 1.177, 0.9]);
  add(frame, new THREE.CylinderGeometry(0.022, 0.022, 0.016, 20), metal(C.mocha), [0.36, 1.177, 0.9]);
  add(frame, rounded(0.06, 0.014, 0.028, 0.008), matte(C.black), [0.44, 1.177, 0.9]);
  // feet
  for (const x of [-0.52, 0.52]) {
    for (const z of [-0.82, 0.82]) {
      add(frame, new THREE.CylinderGeometry(0.085, 0.075, 0.075, 28), body(C.obsidianHi), [x, -1.18, z]);
    }
  }
  // rear vents
  for (let i = 0; i < 7; i++) {
    add(frame, rounded(0.62, 0.03, 0.016, 0.01), matte(C.black), [0, 0.78 - i * 0.09, -1.026]);
  }

  // --- front smoked glass ---
  const front = part(root, 'frontGlass', { shell: true, stage: 0, explode: [0, 0, 0.72] });
  add(front, rounded(1.22, 2.02, 0.035, 0.05, 4), glassMat(), [0, 0, 1.04]);
  const decal = makeDecal('ATELIER FRAME 01', '', { w: 0.7, color: '#efe2cf', align: 'left' });
  decal.position.set(-0.02, 0.86, 1.061);
  front.add(decal);
  add(front, rounded(0.3, 0.018, 0.012, 0.008), metal(C.champagne), [-0.38, -0.88, 1.062]);
  add(front, new THREE.TorusGeometry(0.06, 0.01, 8, 28), metal(C.mocha), [0.4, -0.88, 1.062]);

  // --- right smoked glass side ---
  const side = part(root, 'sideGlass', { shell: true, stage: 0, explode: [0.62, 0, 0.06] });
  add(side, rounded(0.035, 2.02, 1.86, 0.05, 4), glassMat(), [0.675, 0, -0.02]);
  // slim machined pull tab
  add(side, rounded(0.028, 0.3, 0.035, 0.014), metal(C.mocha, { roughness: 0.34 }), [0.7, 0.2, 0.86]);

  // --- interior assembly: tray, board, cooler, GPU, PSU shroud, radiator, intake fans ---
  const core = part(root, 'core', { stage: 1, explode: [0, 0.04, 0.18] });
  add(core, rounded(0.035, 1.62, 1.7, 0.025), satin(C.graphite, { roughness: 0.5 }), [-0.535, 0.2, -0.08]);
  add(core, rounded(0.04, 1.22, 1.18, 0.03), pcbMat(C.pcb), [-0.505, 0.3, -0.02]);
  // gold board edge accents
  add(core, rounded(0.012, 1.14, 0.018, 0.006), metal(C.gold, { roughness: 0.4 }), [-0.482, 0.3, 0.562]);
  add(core, rounded(0.012, 0.018, 1.1, 0.006), metal(C.gold, { roughness: 0.4 }), [-0.482, 0.9, -0.02]);
  // VRM blocks
  add(core, rounded(0.09, 0.18, 0.44, 0.04), body(C.obsidianHi), [-0.45, 0.8, -0.2]);
  add(core, rounded(0.09, 0.4, 0.16, 0.04), body(C.obsidianHi), [-0.45, 0.72, 0.26]);
  // pump block on CPU
  add(core, new THREE.CylinderGeometry(0.17, 0.17, 0.13, 40), body(C.obsidian), [-0.42, 0.44, 0.02], [0, 0, Math.PI / 2]);
  add(core, new THREE.TorusGeometry(0.095, 0.015, 8, 36), metal(C.champagne), [-0.352, 0.44, 0.02], [0, Math.PI / 2, 0]);
  // four DIMM sticks
  for (let i = 0; i < 4; i++) {
    const z = 0.24 + i * 0.065;
    add(core, rounded(0.065, 0.62, 0.042, 0.02), body(C.obsidianHi), [-0.44, 0.48, z]);
    add(core, rounded(0.068, 0.022, 0.046, 0.008), metal(C.champagne, { roughness: 0.34 }), [-0.44, 0.78, z]);
  }
  // GPU slab with mocha side inlay
  add(core, rounded(0.42, 0.15, 1.08, 0.055), body(C.obsidian), [-0.24, 0.04, -0.08]);
  add(core, rounded(0.026, 0.036, 0.92, 0.012), metal(C.mocha, { roughness: 0.34 }), [-0.024, 0.075, -0.08]);
  add(core, rounded(0.026, 0.026, 0.3, 0.012), metal(C.champagne, { roughness: 0.32 }), [-0.024, 0.075, -0.5]);
  add(core, rounded(0.03, 0.04, 0.06, 0.015), metal(C.champagne), [-0.024, 0.0, 0.36]);
  // PSU shroud
  add(core, rounded(0.96, 0.4, 1.7, 0.07), body(C.obsidianHi, { roughness: 0.42 }), [0, -0.78, 0]);
  add(core, rounded(0.02, 0.034, 1.45, 0.012), metal(C.mocha, { roughness: 0.34 }), [0.486, -0.62, 0]);
  add(core, rounded(0.02, 0.022, 0.3, 0.012), metal(C.champagne), [0.486, -0.62, -0.5]);
  // top 360mm radiator
  add(core, rounded(0.95, 0.12, 0.92, 0.05), body(C.obsidian), [0, 0.97, 0.2]);
  add(core, rounded(0.02, 0.036, 0.8, 0.012), metal(C.champagne, { roughness: 0.32 }), [0.486, 0.97, 0.2]);
  for (let i = 0; i < 3; i++) {
    add(core, new THREE.CylinderGeometry(0.15, 0.15, 0.045, 32), matte(C.black), [0.24, 0.9, -0.05 + i * 0.23], [0, 0, Math.PI / 2]);
  }
  // two front intake fans behind the glass
  for (const y of [0.55, 0.1]) {
    const f = makeFan({ radius: 0.19, depth: 0.09, blades: 8, dark: C.matte, bladeColor: 0x3e3a36, hubColor: C.champagne, ringColor: C.mocha });
    f.group.position.set(0.2, y, 0.64);
    core.add(f.group);
    ctx.spin.push({ rotor: f.rotor, axis: 'z', speed: 2.2 });
  }

  labelAt(ctx, 'frame', 'Rangka CNC aluminium', 'Anodized matte', [0.615, 1.06, 0.98]);
  labelAt(ctx, 'frontGlass', 'Smoked tempered glass', 'Kaca depan transparan', [-0.46, 0.74, 1.065]);
  labelAt(ctx, 'sideGlass', 'Panel samping kaca', 'Smoked tempered glass', [0.695, 0.82, -0.55]);
  labelAt(ctx, 'core', 'Jalur kabel tersembunyi', 'Di balik motherboard tray', [-0.52, 0.95, -0.84]);
  labelAt(ctx, 'core', 'Dukungan radiator 360mm', 'Di bagian atas sasis', [0.48, 0.98, 0.48]);
}
