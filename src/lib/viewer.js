// Interactive 3D studio bay built on the exploded-view helpers.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Exploder, Labels, Picker, Xray } from './explode.js';
import { buildModel, disposeObject } from './models/index.js';
import { C, add, body, instanced, matte, metal } from './models/helpers.js';

const REDUCED =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const MODE_CONFIG = {
  assembly: { explode: 0, xray: false, labels: false },
  exploded: { explode: 1, xray: false, labels: true },
  xray: { explode: 0.4, xray: true, labels: true },
};

const FOV = 30;
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();

export function createStudioScene(renderer, env, { shadows = true, shadowSize = 1024 } = {}) {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.82;

  const key = new THREE.DirectionalLight(0xfff0dc, 2.5);
  key.position.set(3.2, 5.2, 4.4);
  key.castShadow = shadows;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.camera.left = -3.4;
  key.shadow.camera.right = 3.4;
  key.shadow.camera.top = 3.4;
  key.shadow.camera.bottom = -3.4;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 16;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xd8b287, 2.1);
  rim.position.set(-4.2, 2.6, -3.4);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xa9b7c6, 0.55);
  fill.position.set(-2.2, 1.2, 4.5);
  scene.add(fill);

  const hemi = new THREE.HemisphereLight(0xe6d6c2, 0x0b0b0d, 0.38);
  scene.add(hemi);

  return scene;
}

export function makePlatform(radius) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(radius, radius * 1.015, 0.09, 96), body(0x15151a, { roughness: 0.52, metalness: 0.72, clearcoat: 0.25 }), [0, -0.045, 0]);
  add(g, new THREE.CylinderGeometry(radius * 0.93, radius * 0.93, 0.014, 96), matte(0x0c0c0f, { roughness: 0.64 }), [0, 0.005, 0]);
  add(g, new THREE.TorusGeometry(radius * 0.965, 0.012, 8, 128), metal(C.mocha, { roughness: 0.34, metalness: 0.92 }), [0, 0.012, 0], [Math.PI / 2, 0, 0]);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.7, radius * 0.712, 128),
    new THREE.MeshBasicMaterial({ color: C.champagne, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.014;
  g.add(ring);

  const minor = [];
  const major = [];
  const total = 72;
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r = radius * (isMajor ? 0.865 : 0.89);
    const item = [Math.cos(a) * r, 0.017, Math.sin(a) * r, 0, Math.PI / 2 - a, 0];
    (isMajor ? major : minor).push(item);
  }
  const tickMat = metal(C.mocha, { roughness: 0.36, metalness: 0.9 });
  instanced(g, new THREE.BoxGeometry(0.011, 0.006, 0.06), tickMat, minor, false);
  instanced(g, new THREE.BoxGeometry(0.015, 0.007, 0.13), metal(C.champagne, { roughness: 0.34 }), major, false);
  return g;
}

function measureBox(box) {
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  return {
    center,
    halfW: Math.max(size.x * 0.58, size.z * 0.42),
    halfH: size.y * 0.56,
    depth: size.z,
  };
}

function fitDistance(measure, aspect, padding = 1.12, depthPad = 0.18) {
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const a = Math.max(aspect, 0.5);
  return Math.max(measure.halfH / tan, measure.halfW / (tan * a)) * padding + measure.depth * depthPad;
}

function prettyName(name = '') {
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/\d+$/, (m) => ` ${m}`);
}

export class Viewer3D {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      zoom: true,
      pageScroll: false,
      autoRotate: true,
      shadows: true,
      shadowSize: 1024,
      labelMargin: 22,
      onAutoRotateChange: null,
      onPartHover: null,
      onReady: null,
      ...options,
    };
    this.onAutoRotateChange = this.options.onAutoRotateChange;
    this.onPartHover = this.options.onPartHover;
    this.onReady = this.options.onReady;

    this.active = false;
    this.running = false;
    this.inView = true;
    this.raf = 0;
    this.lastTime = 0;
    this.userMoved = false;
    this.labelsOn = false;
    this.xrayOn = false;
    this.explodeNow = 0;
    this.explodeTarget = 0;
    this.mode = 'assembly';
    this.model = null;

    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || 600));
    const height = Math.max(1, Math.round(rect.height || 500));

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = this.options.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.scene = createStudioScene(this.renderer, this.envTexture, {
      shadows: this.options.shadows,
      shadowSize: this.options.shadowSize,
    });

    this.camera = new THREE.PerspectiveCamera(FOV, width / height, 0.05, 80);
    this.camera.position.set(2, 2, 6);

    this.canvas = this.renderer.domElement;
    this.canvas.className = 'viewer-canvas';
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('role', 'img');
    this.canvas.style.touchAction = this.options.pageScroll ? 'pan-y' : 'none';
    this.labelsOverlay = document.createElement('div');
    this.labelsOverlay.className = 'viewer-labels';
    this.labelsOverlay.setAttribute('aria-hidden', 'true');
    container.append(this.canvas, this.labelsOverlay);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.enableZoom = this.options.zoom;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.68;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = 1.53;
    this.controls.autoRotateSpeed = 0.68;
    this.autoRotateOn = Boolean(this.options.autoRotate) && !REDUCED;
    this.controls.autoRotate = this.autoRotateOn;

    this.controls.addEventListener('start', () => {
      this.userMoved = true;
      if (this.autoRotateOn) this.setAutoRotate(false);
    });

    this.picker = new Picker(this.canvas, this.camera, [], {
      color: 0xe6c090,
      onHover: (part) => this._handleHover(part),
    });

    this.labels = new Labels(this.labelsOverlay, this.camera, this.canvas, {
      margin: this.options.labelMargin,
      gap: 8,
    });

    this._loop = this._loop.bind(this);
    this._onResize = this._onResize.bind(this);
    this.resizeObserver = new ResizeObserver(this._onResize);
    this.resizeObserver.observe(container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        this.inView = entries[entries.length - 1].isIntersecting;
        this._syncLoop();
      },
      { threshold: 0.02 },
    );
    this.intersectionObserver.observe(container);

    this._onVisibility = () => this._syncLoop();
    document.addEventListener('visibilitychange', this._onVisibility);

    this.canvas.addEventListener('keydown', (e) => this._onKeyDown(e));

    this.loadModel(this.options.type || 'gpu', this.options.mode || 'assembly');
  }

  /** Load (or replace) the product shown in this bay. */
  loadModel(type, mode = 'assembly') {
    if (this.model) {
      this.picker.setParts([]);
      this.picker.hot = null;
      this.scene.remove(this.model.root);
      disposeObject(this.model.root);
      if (this.platform) {
        this.scene.remove(this.platform);
        disposeObject(this.platform);
      }
      this.labels.clear();
      this.model = null;
      this.platform = null;
    }

    const model = buildModel(type);
    this.model = model;

    const rawBox = new THREE.Box3().setFromObject(model.root);
    const center = rawBox.getCenter(new THREE.Vector3());
    model.root.position.set(-center.x, -center.y, -center.z);
    this.scene.add(model.root);
    model.root.updateMatrixWorld(true);

    const size = rawBox.getSize(new THREE.Vector3());
    const stageY = -size.y / 2 - 0.1;
    const radius = THREE.MathUtils.clamp(Math.max(size.x, size.z) * 0.68 + 0.36, 1.35, 2.6);
    this.platform = makePlatform(radius);
    this.platform.position.y = stageY;
    this.scene.add(this.platform);

    this.exploder = new Exploder(model.root);
    this.xray = new Xray(model.root);

    const platformBox = new THREE.Box3().setFromObject(this.platform);
    this.exploder.set(0);
    model.root.updateMatrixWorld(true);
    const boxAssembled = new THREE.Box3().setFromObject(model.root).union(platformBox);
    this.exploder.set(1);
    model.root.updateMatrixWorld(true);
    const boxExploded = new THREE.Box3().setFromObject(model.root).union(platformBox);
    this.exploder.set(0);
    model.root.updateMatrixWorld(true);
    this.fitA = measureBox(boxAssembled);
    this.fitB = measureBox(boxExploded);

    for (const def of model.labels) {
      const part = model.root.getObjectByName(def.part);
      if (part) this.labels.add(part, def.text, { note: def.note, anchor: def.anchor });
    }

    this.partInfo = new Map();
    for (const def of model.labels) {
      if (!this.partInfo.has(def.part)) this.partInfo.set(def.part, { title: def.text, note: def.note });
    }
    for (const part of model.root.children) {
      if (!this.partInfo.has(part.name)) this.partInfo.set(part.name, { title: prettyName(part.name), note: '' });
    }

    this.picker.setParts(model.root.children);
    this.viewDir = new THREE.Vector3(...model.viewDir).normalize();
    this.xrayOn = false;
    this.labelsOverlay.classList.remove('is-visible');

    this._updateCameraLimits();
    this.loadedType = type;

    // Apply the requested inspection mode without notifying UI during construction.
    this.explodeNow = MODE_CONFIG[mode]?.explode ?? 0;
    this.explodeTarget = this.explodeNow;
    this.mode = mode;
    this.userMoved = false;
    this.controls.target.set(0, 0, 0);
    this.camera.position.copy(this.viewDir).multiplyScalar(8);
    this.controls.update();
    this.setMode(mode, { notify: false });
    this.exploder.set(this.explodeNow);
    this._applyFrame(this.explodeNow);
    this._onResize();
  }

  _updateCameraLimits() {
    const aspect = this.camera.aspect || 1;
    const nearest = fitDistance(this.fitA, aspect);
    const farthest = Math.max(fitDistance(this.fitB, aspect), nearest);
    this.controls.minDistance = Math.max(1.1, nearest * 0.38);
    this.controls.maxDistance = farthest * 2.1 + 2;
  }

  _applyFrame(k) {
    const aspect = this.camera.aspect || 1;
    const center = _v1.copy(this.fitA.center).lerp(this.fitB.center, k);
    const dist = THREE.MathUtils.lerp(fitDistance(this.fitA, aspect), fitDistance(this.fitB, aspect), k);
    const dir = _v2.copy(this.camera.position).sub(this.controls.target);
    if (dir.lengthSq() < 1e-6) dir.copy(this.viewDir);
    else dir.normalize();
    this.controls.target.copy(center);
    this.camera.position.copy(center).addScaledVector(dir, dist);
  }

  _handleHover(part) {
    for (const item of this.labels.items) item.focus = Boolean(part) && item.object === part;
    const info = part ? this.partInfo?.get(part.name) : null;
    this.onPartHover?.(info ? { ...info, part: part.name } : null);
  }

  _onKeyDown(e) {
    const key = e.key;
    const rotateKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    const zoomKeys = ['+', '=', '-', '_'];
    if (!rotateKeys.includes(key) && !zoomKeys.includes(key) && key.toLowerCase() !== 'r') return;
    e.preventDefault();
    this.userMoved = true;
    if (this.autoRotateOn) this.setAutoRotate(false);
    const offset = _v1.copy(this.camera.position).sub(this.controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    if (key === 'ArrowLeft') spherical.theta -= 0.14;
    else if (key === 'ArrowRight') spherical.theta += 0.14;
    else if (key === 'ArrowUp') spherical.phi = Math.max(this.controls.minPolarAngle, spherical.phi - 0.1);
    else if (key === 'ArrowDown') spherical.phi = Math.min(this.controls.maxPolarAngle, spherical.phi + 0.1);
    else if (key === '+' || key === '=') spherical.radius = Math.max(this.controls.minDistance, spherical.radius * 0.9);
    else if (key === '-' || key === '_') spherical.radius = Math.min(this.controls.maxDistance, spherical.radius * 1.1);
    else if (key.toLowerCase() === 'r') {
      this.resetView();
      return;
    }
    spherical.makeSafe();
    offset.setFromSpherical(spherical);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  setMode(mode, { notify = true } = {}) {
    const config = MODE_CONFIG[mode] || MODE_CONFIG.assembly;
    this.mode = mode;
    if (!this.exploder) return;
    this.explodeTarget = config.explode;
    if (this.explodeNow === undefined) this.explodeNow = config.explode;
    this.xray.set(config.xray);
    this.xrayOn = config.xray;
    this.labelsOn = config.labels;
    this.labelsOverlay.classList.toggle('is-visible', this.labelsOn);
    this.canvas.setAttribute(
      'aria-label',
      `${this._labelForCanvas()} — mode ${mode === 'assembly' ? 'rakit' : mode === 'exploded' ? 'bongkar' : 'x-ray'}. Tarik untuk memutar, gunakan tombol panah untuk memutar dan plus minus untuk zoom.`,
    );
  }

  /** Free-form explode amount between 0 and 1. Turns x-ray off and shows labels past 52%. */
  setExplode(value) {
    if (!this.exploder) return;
    const v = THREE.MathUtils.clamp(Number(value) || 0, 0, 1);
    this.mode = v <= 0.001 ? 'assembly' : 'exploded';
    this.explodeTarget = v;
    if (this.xrayOn) {
      this.xray.set(false);
      this.xrayOn = false;
    }
    this.labelsOn = v > 0.52;
    this.labelsOverlay.classList.toggle('is-visible', this.labelsOn);
  }

  setLabelsVisible(on) {
    this.labelsOn = Boolean(on);
    this.labelsOverlay.classList.toggle('is-visible', this.labelsOn);
  }

  setXray(on) {
    if (!this.xray) return;
    this.xray.set(Boolean(on));
    this.xrayOn = Boolean(on);
    if (on && !this.labelsOn) this.setLabelsVisible(true);
  }

  setAutoRotate(on) {
    const next = Boolean(on) && !REDUCED;
    this.autoRotateOn = next;
    this.controls.autoRotate = next;
    this.onAutoRotateChange?.(next);
  }

  resetView() {
    if (!this.model) return;
    this.userMoved = false;
    this.controls.target.set(0, 0, 0);
    this.camera.position.copy(this.viewDir).multiplyScalar(8);
    this.camera.up.set(0, 1, 0);
    this.controls.update();
    this._applyFrame(this.explodeNow);
  }

  _labelForCanvas() {
    return this.container.dataset.label || 'Model 3D komponen PC';
  }

  _onResize() {
    const rect = this.container.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.fitA && this.fitB) {
      this._updateCameraLimits();
      if (!this.userMoved) this._applyFrame(this.explodeNow);
    }
  }

  start() {
    this.active = true;
    this._syncLoop();
  }

  stop() {
    this.active = false;
    this._syncLoop();
  }

  _syncLoop() {
    const should = this.active && this.inView && !document.hidden;
    if (should && !this.running) {
      this.running = true;
      this.lastTime = performance.now();
      this.raf = requestAnimationFrame(this._loop);
    } else if (!should && this.running) {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }
  }

  _loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.exploder) {
      if (REDUCED) {
        this.explodeNow = this.explodeTarget;
      } else if (Math.abs(this.explodeTarget - this.explodeNow) > 0.0004) {
        this.explodeNow += (this.explodeTarget - this.explodeNow) * (1 - Math.exp(-dt * 5.2));
      } else {
        this.explodeNow = this.explodeTarget;
      }
      this.exploder.set(this.explodeNow);

      if (!REDUCED && this.model) {
        const damping = 1 - 0.72 * this.explodeNow;
        for (const spin of this.model.spin) spin.rotor.rotation[spin.axis] += dt * spin.speed * damping;
      }

      if (!this.userMoved) this._applyFrame(this.explodeNow);
      this.controls.update(dt);
      this.renderer.render(this.scene, this.camera);
      if (this.labelsOn) this.labels.update();
    }

    this.raf = requestAnimationFrame(this._loop);
  }

  dispose() {
    this.active = false;
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.controls?.dispose();
    if (this.model) disposeObject(this.model.root);
    if (this.platform) disposeObject(this.platform);
    this.envTexture?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
    this.labelsOverlay.remove();
  }
}

/**
 * Render one studio still per product with a temporary renderer, so catalogue
 * cards show real 3D models without keeping nine WebGL contexts alive.
 */
export async function renderThumbnails(products, { width = 760, height = 560, quality = 0.9 } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  } catch (err) {
    return {};
  }
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const out = {};
  try {
    for (const product of products) {
      const scene = createStudioScene(renderer, env, { shadows: true, shadowSize: 1024 });
      const model = buildModel(product.model);
      const rawBox = new THREE.Box3().setFromObject(model.root);
      const center = rawBox.getCenter(new THREE.Vector3());
      model.root.position.set(-center.x, -center.y, -center.z);
      scene.add(model.root);
      model.root.updateMatrixWorld(true);

      const size = rawBox.getSize(new THREE.Vector3());
      const radius = THREE.MathUtils.clamp(Math.max(size.x, size.z) * 0.68 + 0.36, 1.35, 2.6);
      const platform = makePlatform(radius);
      platform.position.y = -size.y / 2 - 0.1;
      scene.add(platform);

      const box = new THREE.Box3().setFromObject(model.root).union(new THREE.Box3().setFromObject(platform));
      const measure = measureBox(box);
      const aspect = width / height;
      const camera = new THREE.PerspectiveCamera(FOV, aspect, 0.05, 80);
      const dir = new THREE.Vector3(...model.viewDir).normalize();
      const dist = fitDistance(measure, aspect, 1.08, 0.14);
      camera.position.copy(measure.center).addScaledVector(dir, dist);
      camera.lookAt(measure.center);

      renderer.render(scene, camera);
      out[product.sku] = renderer.domElement.toDataURL('image/webp', quality);

      disposeObject(model.root);
      disposeObject(platform);
      scene.clear();
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  } catch (err) {
    console.warn('Thumbnail generation skipped:', err);
  } finally {
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return out;
}
