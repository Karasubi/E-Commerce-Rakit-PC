import * as THREE from 'three';
import { C, add, body, heatspreaderGeo, labelAt, makeDecal, matte, metal, part, pcbMat, rounded, satin } from './helpers.js';

export function buildRam(root, ctx) {
  [-0.36, 0.36].forEach((mx, index) => {
    const tag = index === 0 ? 'A' : 'B';
    const sign = index === 0 ? -1 : 1;

    // Front heat spreader (ghosts in x-ray)
    const front = part(root, `front${tag}`, { shell: true, stage: 0, explode: [sign * 0.34, 0.05, 0.64] });
    add(front, heatspreaderGeo(0.64, 1.62, 0.065), body(C.obsidian), [mx, 0.055, 0.075]);
    add(front, rounded(0.52, 0.042, 0.032, 0.018), metal(C.mocha), [mx, 0.62, 0.118]);
    add(front, rounded(0.26, 0.042, 0.032, 0.018), metal(C.champagne), [mx - 0.13, 0.53, 0.118]);
    const decal = makeDecal('VELOCE', '', { w: 0.42, color: '#efe2cf', align: 'left' });
    decal.position.set(mx - 0.1, -0.56, 0.12);
    front.add(decal);
    add(front, new THREE.CircleGeometry(0.045, 20), metal(C.champagne), [mx + 0.22, -0.58, 0.115]);

    // Back heat spreader
    const back = part(root, `back${tag}`, { shell: true, stage: 0, explode: [sign * 0.34, 0, -0.64] });
    add(back, heatspreaderGeo(0.64, 1.62, 0.065), body(C.obsidianHi), [mx, 0.055, -0.075]);
    add(back, rounded(0.5, 0.042, 0.032, 0.018), metal(C.darkSteel), [mx, 0.58, -0.118]);
    add(back, rounded(0.2, 0.03, 0.02, 0.01), metal(C.mocha), [mx - 0.15, -0.52, -0.118]);

    // PCB and DDR5 packages
    const pcb = part(root, `pcb${tag}`, { stage: 1, explode: [sign * 0.3, 0, 0] });
    add(pcb, rounded(0.58, 1.64, 0.038, 0.025), pcbMat(C.pcb), [mx, 0.06, 0]);
    const chipMat = satin(C.silicon, { roughness: 0.4, metalness: 0.55 });
    const pmicMat = matte(C.black);
    for (let i = 0; i < 8; i++) {
      const y = 0.52 - i * 0.14;
      add(pcb, rounded(0.24, 0.118, 0.045, 0.02), chipMat, [mx, y, 0.042]);
      add(pcb, rounded(0.24, 0.118, 0.045, 0.02), chipMat, [mx, y, -0.042]);
    }
    add(pcb, rounded(0.17, 0.1, 0.04, 0.02), pmicMat, [mx - 0.02, -0.66, 0.04]);
    add(pcb, rounded(0.17, 0.1, 0.04, 0.02), pmicMat, [mx - 0.02, -0.66, -0.04]);
    const tiny = metal(C.darkSteel);
    for (const sx of [-0.25, 0.25]) {
      for (const sy of [0.63, 0.7, -0.72]) {
        add(pcb, new THREE.CylinderGeometry(0.022, 0.022, 0.05, 10), tiny, [mx + sx, sy, 0.04], [Math.PI / 2, 0, 0]);
      }
    }
    const gold = metal(C.gold, { roughness: 0.34 });
    add(pcb, rounded(0.22, 0.12, 0.044, 0.015), gold, [mx - 0.15, -0.83, 0]);
    add(pcb, rounded(0.22, 0.12, 0.044, 0.015), gold, [mx + 0.15, -0.83, 0]);
    add(pcb, rounded(0.085, 0.028, 0.03, 0.008), pcbMat(0x1b211b), [mx, -0.885, 0]);
  });

  labelAt(ctx, 'frontA', 'Heatspreader aluminium', 'Profil rendah 33 mm', [-0.64, 0.72, 0.12]);
  labelAt(ctx, 'pcbA', 'DDR5 IC ×16', '2×32GB · 6400 MT/s', [-0.56, 0.4, 0.07]);
  labelAt(ctx, 'frontB', 'Anodized matte', 'Tanpa pencahayaan berlebih', [0.58, 0.68, 0.12]);
  labelAt(ctx, 'backB', 'Backplate alloy', 'Pelindung panas pasif', [0.66, -0.48, -0.12]);
}
