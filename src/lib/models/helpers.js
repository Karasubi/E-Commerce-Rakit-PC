// Shared materials and geometry helpers for the procedural hardware models.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  obsidian: 0x15161a,
  obsidianHi: 0x1e1d22,
  graphite: 0x38353a,
  matte: 0x0e0d0f,
  soft: 0x262329,
  black: 0x09090b,
  champagne: 0xceac80,
  champagneHi: 0xe8c9a0,
  mocha: 0x9c8067,
  mochaHi: 0xb99a7e,
  copper: 0xb9784b,
  nickel: 0xb4a695,
  steel: 0x96948f,
  darkSteel: 0x67615b,
  gold: 0xcfa75d,
  pcb: 0x101613,
  silicon: 0x252329,
  rubber: 0x121011,
  pad: 0x8a6b54,
};

export const body = (c = C.obsidian, o = {}) =>
  new THREE.MeshPhysicalMaterial({
    color: c,
    metalness: 0.8,
    roughness: 0.35,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.1,
    ...o,
  });

export const satin = (c = C.graphite, o = {}) =>
  new THREE.MeshStandardMaterial({ color: c, metalness: 0.74, roughness: 0.45, envMapIntensity: 1.0, ...o });

export const matte = (c = C.matte, o = {}) =>
  new THREE.MeshStandardMaterial({ color: c, metalness: 0.24, roughness: 0.7, envMapIntensity: 0.8, ...o });

export const metal = (c = C.champagne, o = {}) =>
  new THREE.MeshStandardMaterial({ color: c, metalness: 0.95, roughness: 0.26, envMapIntensity: 1.3, ...o });

export const copper = (o = {}) => metal(C.copper, { roughness: 0.3, ...o });

export const pcbMat = (c = C.pcb, o = {}) =>
  new THREE.MeshStandardMaterial({ color: c, metalness: 0.38, roughness: 0.56, envMapIntensity: 0.8, ...o });

export const glassMat = (o = {}) =>
  new THREE.MeshPhysicalMaterial({
    color: 0x17181d,
    metalness: 0.25,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    envMapIntensity: 1.6,
    side: THREE.DoubleSide,
    ...o,
  });

export const glowMat = (c = C.champagneHi, intensity = 1.25, o = {}) =>
  new THREE.MeshStandardMaterial({
    color: 0x2a2118,
    emissive: new THREE.Color(c),
    emissiveIntensity: intensity,
    roughness: 0.35,
    metalness: 0.2,
    ...o,
  });

export const rounded = (w, h, d, r = 0.05, seg = 3) => {
  const rad = Math.max(0.001, Math.min(r, Math.min(w, h, d) * 0.48));
  return new RoundedBoxGeometry(w, h, d, seg, rad);
};

export const add = (parent, geo, material, pos = [0, 0, 0], rot = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
};

export const part = (parent, name, opts = {}) => {
  const g = new THREE.Group();
  g.name = name;
  g.userData = { ...opts };
  parent.add(g);
  return g;
};

export const instanced = (parent, geo, material, items, cast = true) => {
  const im = new THREE.InstancedMesh(geo, material, items.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  items.forEach((it, i) => {
    const [x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] = it;
    e.set(rx, ry, rz);
    q.setFromEuler(e);
    p.set(x, y, z);
    s.set(sx, sy, sz);
    im.setMatrixAt(i, m4.compose(p, q, s));
  });
  im.castShadow = cast;
  im.receiveShadow = true;
  im.instanceMatrix.needsUpdate = true;
  parent.add(im);
  return im;
};

export const labelAt = (ctx, partName, text, note, anchor) => {
  ctx.labels.push({ part: partName, text, note, anchor });
};

/** Text printed on a transparent plane; used sparingly for product wordmarks. */
export const makeDecal = (text, sub = '', opts = {}) => {
  const { w = 0.8, h = null, color = '#efe2cf', subColor = '#c2ab93', align = 'left', weight = 800 } = opts;
  const g = new THREE.Group();
  if (typeof document === 'undefined') return g;
  const cw = 1024;
  const ch = 160;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, cw, ch);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  const mainSize = sub ? 70 : 84;
  ctx.font = `${weight} ${mainSize}px "Bricolage Grotesque Variable", "Bricolage Grotesque", sans-serif`;
  const x = align === 'center' ? cw / 2 : 16;
  ctx.textAlign = align === 'center' ? 'center' : 'left';
  ctx.fillText(text, x, sub ? 58 : 82);
  if (sub) {
    ctx.fillStyle = subColor;
    ctx.font = '600 27px "Figtree Variable", "Figtree", sans-serif';
    ctx.fillText(sub, x, 122);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h ?? (w * ch) / cw), mat);
  mesh.renderOrder = 3;
  g.add(mesh);
  return g;
};

/** Fan with a rotor that can spin via ctx.spin. Axis: Z. */
export const makeFan = ({
  radius = 0.35,
  depth = 0.16,
  blades = 9,
  frame = false,
  dark = C.matte,
  bladeColor = 0x3d3936,
  hubColor = C.champagne,
  ringColor = C.mocha,
} = {}) => {
  const g = new THREE.Group();
  const rotor = new THREE.Group();
  g.add(rotor);

  add(rotor, new THREE.CylinderGeometry(radius * 0.31, radius * 0.31, depth * 0.96, 32), matte(dark), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(rotor, new THREE.CylinderGeometry(radius * 0.17, radius * 0.17, depth * 1.06, 28), metal(hubColor, { roughness: 0.3 }), [0, 0, 0], [Math.PI / 2, 0, 0]);

  const bladeMat = satin(bladeColor, { roughness: 0.52, metalness: 0.55 });
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2;
    const bm = add(rotor, rounded(radius * 0.54, radius * 0.21, depth * 0.14, radius * 0.07, 2), bladeMat);
    bm.position.set(Math.cos(a) * radius * 0.58, Math.sin(a) * radius * 0.58, 0);
    bm.rotation.set(0.56, 0, a);
  }

  add(g, new THREE.TorusGeometry(radius * 0.94, radius * 0.036, 10, 64), satin(ringColor, { roughness: 0.34, metalness: 0.9 }));

  if (frame) {
    const size = radius * 2.14;
    const rail = radius * 0.17;
    const fd = depth * 1.38;
    const fm = matte(dark, { roughness: 0.58, metalness: 0.42 });
    const off = size / 2 - rail / 2;
    add(g, rounded(size, rail, fd, rail * 0.35), fm, [0, off, 0]);
    add(g, rounded(size, rail, fd, rail * 0.35), fm, [0, -off, 0]);
    add(g, rounded(rail, size - rail * 1.4, fd, rail * 0.35), fm, [-off, 0, 0]);
    add(g, rounded(rail, size - rail * 1.4, fd, rail * 0.35), fm, [off, 0, 0]);
    const screwMat = metal(C.mocha, { roughness: 0.34 });
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        add(g, new THREE.CylinderGeometry(radius * 0.055, radius * 0.055, fd + 0.012, 16), screwMat, [sx * (off - rail * 0.05), sy * (off - rail * 0.05), 0], [Math.PI / 2, 0, 0]);
      }
    }
  }
  return { group: g, rotor };
};

export const tube = (parent, points, radius, material, segments = 56, radial = 10) => {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  return add(parent, new THREE.TubeGeometry(curve, segments, radius, radial, false), material);
};

/** RAM-style heat spreader: rounded base, clipped top corners, extruded in Z. */
export const heatspreaderGeo = (w = 0.64, h = 1.62, depth = 0.065) => {
  const r = 0.055;
  const cut = 0.16;
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - cut);
  s.lineTo(w / 2 - cut, h / 2);
  s.lineTo(-w / 2 + cut, h / 2);
  s.lineTo(-w / 2, h / 2 - cut);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
};
