import * as THREE from 'three';
import { C, add, body, copper, instanced, labelAt, makeFan, matte, metal, part, rounded, satin, tube } from './helpers.js';

export function buildAir(root, ctx) {
  // --- two fans mounted in front of the fin stacks ---
  for (const [name, xc, ex] of [['fanLeft', -0.39, -0.1], ['fanRight', 0.39, 0.1]]) {
    const fanPart = part(root, name, { stage: 0, explode: [ex, 0.02, 0.8] });
    const f = makeFan({ radius: 0.345, depth: 0.19, frame: true, blades: 9, dark: C.matte, bladeColor: 0x3e3a36, hubColor: C.champagne, ringColor: C.mocha });
    f.group.position.set(xc, 0.36, 0.31);
    fanPart.add(f.group);
    ctx.spin.push({ rotor: f.rotor, axis: 'z', speed: 2.15 });
  }

  // --- dual fin towers ---
  const towerData = [['towerLeft', -0.4, -0.08], ['towerRight', 0.4, 0.08]];
  for (const [name, xc, ex] of towerData) {
    const tower = part(root, name, { shell: true, stage: 1, explode: [ex, 0.05, 0.2] });
    const finGeo = new THREE.BoxGeometry(0.64, 0.027, 0.6);
    instanced(
      tower,
      finGeo,
      satin(0x3b3734, { roughness: 0.42, metalness: 0.8 }),
      Array.from({ length: 30 }, (_, i) => [xc, -0.2 + i * 0.04, -0.14]),
    );
    add(tower, rounded(0.69, 0.055, 0.66, 0.036), body(C.obsidian), [xc, 1.0, -0.14]);
    add(tower, rounded(0.48, 0.024, 0.03, 0.012), metal(C.champagne, { roughness: 0.32 }), [xc, 0.985, 0.193]);
    add(tower, rounded(0.2, 0.024, 0.03, 0.012), metal(C.mocha, { roughness: 0.34 }), [xc + 0.24, 0.985, 0.193]);
    // side trim on the outer edge
    add(tower, new THREE.BoxGeometry(0.02, 1.1, 0.61), body(C.obsidianHi, { roughness: 0.4 }), [xc + Math.sign(xc) * 0.325, 0.38, -0.14]);
  }

  // --- 6 copper heatpipes weaving through both towers ---
  const pipes = part(root, 'heatpipes', { stage: 2, explode: [0, 0, -0.48] });
  const zs = [-0.33, -0.24, -0.15, -0.06, 0.03, 0.12];
  const xb = [-0.2, -0.12, -0.04, 0.04, 0.12, 0.2];
  zs.forEach((z, i) => {
    const x0 = xb[i];
    tube(
      pipes,
      [
        [x0, -0.87, z], [x0 * 1.12, -0.76, z], [-0.4, -0.48, z + 0.005], [-0.41, -0.05, z], [-0.41, 0.45, z],
        [-0.4, 0.95, z], [-0.22, 1.09, z], [0, 1.115, z], [0.22, 1.09, z], [0.4, 0.95, z],
        [0.41, 0.45, z], [0.41, -0.2, z],
      ],
      0.035,
      copper({ roughness: 0.29 }),
      64,
      10,
    );
  });

  // --- base and mounting brackets ---
  const base = part(root, 'base', { stage: 2, explode: [0, -0.42, -0.16] });
  add(base, rounded(0.92, 0.075, 0.56, 0.036), metal(C.darkSteel, { roughness: 0.34 }), [0, -0.89, -0.14]);
  add(base, rounded(0.72, 0.11, 0.5, 0.045), copper({ roughness: 0.3 }), [0, -0.82, -0.14]);
  const bracketMat = matte(C.soft, { roughness: 0.55 });
  for (const x of [-0.56, 0.56]) {
    add(base, rounded(0.14, 0.09, 0.78, 0.036), bracketMat, [x, -0.88, -0.14]);
    add(base, new THREE.CylinderGeometry(0.04, 0.04, 0.12, 16), metal(C.steel, { roughness: 0.36 }), [x, -0.81, -0.44], [Math.PI / 2, 0, 0]);
    add(base, new THREE.CylinderGeometry(0.05, 0.05, 0.025, 20), metal(C.champagne), [x, -0.81, -0.505], [Math.PI / 2, 0, 0]);
  }

  labelAt(ctx, 'towerLeft', 'Dual-fin black tower', 'Sirip hitam anodized', [-0.7, 1.0, 0.18]);
  labelAt(ctx, 'towerRight', 'Tinggi total 158 mm', 'Profil dual-tower', [0.7, 1.02, 0.18]);
  labelAt(ctx, 'heatpipes', '6× heatpipe tembaga', 'Jalur pindah panas', [-0.25, 1.08, -0.24]);
  labelAt(ctx, 'fanLeft', 'Fan 120mm', 'Akustik hingga 21 dBA', [-0.7, 0.66, 0.43]);
  labelAt(ctx, 'base', 'Basis tembaga-nikel', 'Kontak langsung IHS', [-0.44, -0.89, 0.14]);
}
