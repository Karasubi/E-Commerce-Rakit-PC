// Bay 3D khusus Builder: menyusun komponen pilihan ke dalam casing
// menjadi satu rakitan PC utuh yang bisa diputar dan diintip isinya.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildModel, disposeObject } from './models/index.js';
import { createStudioScene, makePlatform } from './viewer.js';
import { modelFor } from '../data/products.js';

const REDUCED =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const FOV = 30;
const CASE_GHOST_COLOR = 0xcdae86;

// Penempatan tiap model (koordinat lokal model dikonversi ke ruang casing).
// Casing: lebar X 1.32, tinggi Y 2.1, kedalaman Z 2.1, panel kaca di +X.
const PLACEMENT = {
  motherboard: { rotY: Math.PI / 2, scale: 0.64, pos: [-0.47, 0.2, -0.02] },
  cpu: { rotY: Math.PI / 2, scale: 0.12, pos: [-0.37, 0.418, 0.204] },
  ram: { rotY: Math.PI / 2, scale: 0.3, pos: [-0.35, 0.5, -0.43] },
  gpu: { rotY: Math.PI / 2, scale: 0.55, pos: [-0.19, -0.1, -0.1] },
  storage: { rotY: Math.PI / 2, scale: 0.22, pos: [-0.37, -0.04, 0.31] },
  psu: { rotY: Math.PI / 2, scale: 0.42, pos: [0.02, -0.76, 0] },
  aio: { rotY: Math.PI / 2, scale: 0.4, pos: [-0.38, 0.644, -0.04] },
  air: { rotY: Math.PI / 2, scale: 0.36, pos: [-0.34, 0.72, 0.18] },
};

const ORDER = ['case', 'motherboard', 'cpu', 'cooling', 'ram', 'gpu', 'storage', 'psu'];

export class BuildViewer {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      autoRotate: true,
      onAutoRotateChange: null,
      onSelectPart: null,
      ...options,
    };

    this.build = {};
    this.activeCategory = null;
    this.groups = new Map();
    this.spins = [];
    this.content = null;
    this.highlight = null;
    this.fallbackReason = null;
    this.active = false;
    this.running = false;
    this.inView = true;
    this.userMoved = false;
    this.raf = 0;
    this.lastTime = 0;

    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || 600));
    const height = Math.max(1, Math.round(rect.height || 520));

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.scene = createStudioScene(this.renderer, this.envTexture, { shadows: true, shadowSize: 1024 });

    this.camera = new THREE.PerspectiveCamera(FOV, width / height, 0.05, 80);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.enableZoom = true;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.68;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = 1.52;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 10;
    this.controls.autoRotateSpeed = 0.62;
    this.autoRotateOn = Boolean(this.options.autoRotate) && !REDUCED;
    this.controls.autoRotate = this.autoRotateOn;
    this.controls.addEventListener('start', () => {
      this.userMoved = true;
      if (this.autoRotateOn) this.setAutoRotate(false);
    });

    this.viewDir = new THREE.Vector3(1.38, 0.44, 0.95).normalize();

    this.canvas = this.renderer.domElement;
    this.canvas.className = 'viewer-canvas';
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute(
      'aria-label',
      'Pratinjau 3D rakitan PC Anda. Tarik untuk memutar, gulir untuk zoom, tombol panah untuk memutar.',
    );
    this.canvas.style.touchAction = 'none';
    container.append(this.canvas);

    // Platform turntable
    this.platform = makePlatform(1.72);
    this.platform.position.y = -1.3;
    this.scene.add(this.platform);

    this._loop = this._loop.bind(this);
    this._onResize = this._onResize.bind(this);
    this._onVisibility = () => this._syncLoop();
    document.addEventListener('visibilitychange', this._onVisibility);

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

    this.canvas.addEventListener('keydown', (e) => this._onKeyDown(e));

    this.resetView();
  }

  /** Ganti seluruh isi rakitan sesuai pilihan terbaru. */
  update(build, activeCategory = null) {
    this.build = build || {};
    this.activeCategory = activeCategory;
    this._rebuild();
    this._updateHighlight();
    this._syncAria();
  }

  setActiveCategory(categoryKey) {
    this.activeCategory = categoryKey;
    this._updateHighlight();
  }

  _clearContent() {
    if (this.highlight) {
      this.scene.remove(this.highlight);
      this.highlight.geometry?.dispose();
      this.highlight.material?.dispose();
      this.highlight = null;
    }
    if (this.content) {
      this.scene.remove(this.content);
      disposeObject(this.content);
      this.content = null;
    }
    this.groups.clear();
    this.spins = [];
  }

  _rebuild() {
    this._clearContent();
    const root = new THREE.Group();
    root.name = 'rakitan-pc';
    this.content = root;
    this.scene.add(root);

    const casing = this.build.case;
    if (casing) {
      const model = buildModel(modelFor(casing));
      const core = model.root.getObjectByName('core');
      if (core) core.visible = false;
      // Kaca dibuat lebih transparan agar isi rakitan terbaca jelas.
      model.root.traverse((obj) => {
        if (!obj.isMesh) return;
        const isSide = obj.parent?.name === 'sideGlass';
        const isFront = obj.parent?.name === 'frontGlass';
        if (isSide || isFront) {
          obj.material.transparent = true;
          obj.material.opacity = isSide ? 0.13 : 0.17;
          obj.material.depthWrite = false;
        }
      });
      root.add(model.root);
      this.groups.set('case', model.root);
    } else {
      // Rangka hantu saat casing belum dipilih.
      const geometry = new THREE.BoxGeometry(1.32, 2.1, 2.1);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry),
        new THREE.LineBasicMaterial({ color: CASE_GHOST_COLOR, transparent: true, opacity: 0.28 }),
      );
      geometry.dispose();
      root.add(edges);
      this.groups.set('case', edges);
    }

    for (const key of ORDER) {
      if (key === 'case') continue;
      const product = this.build[key];
      if (!product) continue;
      const type = modelFor(product);
      const place = PLACEMENT[type];
      if (!place) continue;
      const model = buildModel(type);
      const holder = new THREE.Group();
      holder.name = `part-${key}`;
      holder.add(model.root);
      holder.rotation.y = place.rotY;
      holder.scale.setScalar(place.scale);
      holder.position.set(...place.pos);
      root.add(holder);
      this.groups.set(key, holder);
      for (const spin of model.spin || []) this.spins.push(spin);
    }
  }

  _updateHighlight() {
    if (this.highlight) {
      this.scene.remove(this.highlight);
      this.highlight.geometry?.dispose();
      this.highlight.material?.dispose();
      this.highlight = null;
    }
    const key = this.activeCategory;
    if (!key || key === 'case') return;
    const target = this.groups.get(key);
    if (!target) return;
    this.highlight = new THREE.BoxHelper(target, 0xdfc39d);
    this.highlight.material.transparent = true;
    this.highlight.material.opacity = 0.85;
    this.highlight.material.depthTest = false;
    this.highlight.renderOrder = 20;
    this.scene.add(this.highlight);
  }

  _syncAria() {
    const names = ORDER.map((key) => (this.build[key] ? this.build[key].name : null)).filter(Boolean);
    const summary = names.length ? `Komponen terpasang: ${names.join(', ')}.` : 'Belum ada komponen terpasang. Casing ditampilkan sebagai rangka.';
    this.canvas.setAttribute(
      'aria-label',
      `Pratinjau 3D rakitan PC. ${summary} Tarik untuk memutar, gulir untuk zoom, tombol panah untuk memutar, R untuk mengatur ulang.`,
    );
  }

  _onKeyDown(e) {
    const key = e.key;
    const rotateKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    const zoomKeys = ['+', '=', '-', '_'];
    if (!rotateKeys.includes(key) && !zoomKeys.includes(key) && key.toLowerCase() !== 'r') return;
    e.preventDefault();
    this.userMoved = true;
    if (this.autoRotateOn) this.setAutoRotate(false);
    const offset = new THREE.Vector3().copy(this.camera.position).sub(this.controls.target);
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

  _fitDistance() {
    const aspect = Math.max(0.5, this.camera.aspect || 1);
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const halfH = 1.42;
    const halfW = 1.08;
    return Math.max(halfH / tan, halfW / (tan * aspect)) * 1.08;
  }

  resetView() {
    this.userMoved = false;
    this.controls.target.set(0, 0.02, 0);
    const dist = this._fitDistance();
    this.camera.position.copy(this.viewDir).multiplyScalar(dist).add(this.controls.target);
    this.camera.up.set(0, 1, 0);
    this.controls.update();
  }

  setAutoRotate(on) {
    const next = Boolean(on) && !REDUCED;
    this.autoRotateOn = next;
    this.controls.autoRotate = next;
    this.options.onAutoRotateChange?.(next);
  }

  _onResize() {
    const rect = this.container.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (!this.userMoved) this.resetView();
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

    if (!REDUCED) {
      for (const spin of this.spins) {
        spin.rotor.rotation[spin.axis] += dt * spin.speed * 0.8;
      }
    }
    this.controls.update(dt);
    this.renderer.render(this.scene, this.camera);
    if (this.highlight) this.highlight.update();
    this.raf = requestAnimationFrame(this._loop);
  }

  dispose() {
    this.active = false;
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    document.removeEventListener('visibilitychange', this._onVisibility);
    this._clearContent();
    this.controls?.dispose();
    if (this.platform) disposeObject(this.platform);
    this.envTexture?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
