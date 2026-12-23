/**
 * The 3D scene: real terrain, satellite imagery and OpenStreetMap buildings around ground zero, with the
 * explosion driven frame by frame by sceneState(). Plain Three.js, no React.
 */
import {
  BufferAttribute, BufferGeometry, Color, Data3DTexture, DataTexture, DepthTexture, FloatType, HalfFloatType, LinearFilter, Matrix4, Mesh, NearestFilter, NoBlending,
  OrthographicCamera, PerspectiveCamera, PlaneGeometry, RedFormat, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, SphereGeometry, Texture, UnsignedByteType, UnsignedIntType,
  Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, BackSide, DoubleSide, CustomBlending, OneFactor, AddEquation, type IUniform,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { groundTable } from "@/lib/scene/ground";
import { seaLevel } from "@/lib/terrain";
import { sceneRadiusM, sceneState, type SceneState } from "@/lib/scene/state";
import type { Effects } from "@/lib/model/effects";
import { falloutAt } from "@/lib/physics/fallout";
import type { BuildingMesh } from "@/components/sim3d/buildings.worker";
import { BLUR_FRAG, UP_FRAG, BUILDING_FRAG, BUILDING_VERT, CLOUD_FRAG, FINAL_FRAG, FULLSCREEN_VERT, SKY_FRAG, SKY_VERT, TERRAIN_FRAG, TERRAIN_VERT } from "@/components/sim3d/shaders";
import { heightField, imageryTexture, latToY, lonToX, makePatch, sampleHeight, tileSizeM, type HeightField, type Patch } from "@/components/sim3d/tiles";

export type Daylight = "giorno" | "tramonto" | "notte";
export type Quality = "alta" | "media" | "leggera";
export type View3d = "regia" | "panorama" | "terra" | "alto" | "vicino";
export type Ring3d = { radiusM: number; color: string };

type U = Record<string, IUniform>;
const LUT_N = 1024;
const TILES = 7;

const SKY: Record<Daylight, { sun: Vector3; sunC: Color; amb: Color; zen: Color; haze: Color; night: number; exposure: number }> = {
  giorno: { sun: new Vector3(-0.55, 0.62, 0.42), sunC: new Color(2.35, 2.1, 1.75), amb: new Color(0.34, 0.42, 0.56), zen: new Color(0.045, 0.13, 0.36), haze: new Color(0.46, 0.58, 0.72), night: 0, exposure: 0.8 },
  tramonto: { sun: new Vector3(-0.86, 0.15, 0.3), sunC: new Color(2.5, 1.35, 0.68), amb: new Color(0.3, 0.32, 0.46), zen: new Color(0.055, 0.1, 0.25), haze: new Color(0.78, 0.5, 0.36), night: 0.25, exposure: 1 },
  notte: { sun: new Vector3(0.4, 0.55, -0.5), sunC: new Color(0.11, 0.14, 0.22), amb: new Color(0.034, 0.045, 0.08), zen: new Color(0.004, 0.008, 0.022), haze: new Color(0.022, 0.032, 0.058), night: 1, exposure: 1.35 },
};

/** Tileable value noise with a cellular component, 64³. */
function noiseTexture(): Data3DTexture {
  const n = 64;
  const rnd = (seed: number) => {
    let s = seed >>> 0;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  };
  const cells = (g: number, seed: number) => {
    const r = rnd(seed);
    return { g, p: Float32Array.from({ length: g * g * g * 3 }, r) };
  };
  const w = [cells(5, 11), cells(11, 23)];
  const lat = [6, 13].map((g, i) => ({ g, v: Float32Array.from({ length: g * g * g }, rnd(91 + i)) }));
  const out = new Uint8Array(n * n * n);
  const worley = (c: { g: number; p: Float32Array }, x: number, y: number, z: number) => {
    const { g, p } = c;
    const X = x * g, Y = y * g, Z = z * g;
    const xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z);
    let best = 9;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let d = -1; d <= 1; d++) {
          const i = ((((zi + d + g) % g) * g + ((yi + b + g) % g)) * g + ((xi + a + g) % g)) * 3;
          const dx = xi + a + p[i] - X, dy = yi + b + p[i + 1] - Y, dz = zi + d + p[i + 2] - Z;
          const q = dx * dx + dy * dy + dz * dz;
          if (q < best) best = q;
        }
    return 1 - Math.min(1, Math.sqrt(best));
  };
  const value = (l: { g: number; v: Float32Array }, x: number, y: number, z: number) => {
    const { g, v } = l;
    const X = x * g, Y = y * g, Z = z * g;
    const xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z);
    const s = (t: number) => t * t * (3 - 2 * t);
    const u = s(X - xi), t = s(Y - yi), q = s(Z - zi);
    const at = (a: number, b: number, d: number) => v[(((zi + d) % g) * g + ((yi + b) % g)) * g + ((xi + a) % g)];
    const m = (a: number, b: number, k: number) => a + (b - a) * k;
    return m(m(m(at(0, 0, 0), at(1, 0, 0), u), m(at(0, 1, 0), at(1, 1, 0), u), t), m(m(at(0, 0, 1), at(1, 0, 1), u), m(at(0, 1, 1), at(1, 1, 1), u), t), q);
  };
  let k = 0;
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = (x + 0.5) / n, b = (y + 0.5) / n, c = (z + 0.5) / n;
        const v = 0.42 * worley(w[0], a, b, c) + 0.2 * worley(w[1], a, b, c) + 0.26 * value(lat[0], a, b, c) + 0.12 * value(lat[1], a, b, c);
        out[k++] = Math.max(0, Math.min(255, (v * 1.35 - 0.17) * 255));
      }
  const t = new Data3DTexture(out, n, n, n);
  t.format = RedFormat;
  t.type = UnsignedByteType;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

export class Scene3dEngine {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(48, 1, 5, 1e6);
  private controls: OrbitControls;
  private abort = new AbortController();
  private worker: Worker | null = null;
  private raf = 0;
  private frame = 0;
  private disposed = false;

  private effects!: Effects;
  private R = 10_000;
  private time: number | null = null;
  private groundY = 0;
  private fields: HeightField[] = [];
  private terrain: Mesh<BufferGeometry, ShaderMaterial>[] = [];
  private buildings: Mesh<BufferGeometry, ShaderMaterial>[] = [];
  private shared: U;
  private skyMat: ShaderMaterial;
  private cloudMat: ShaderMaterial;
  private finalMat: ShaderMaterial;
  private blurMat: ShaderMaterial;
  private upMat: ShaderMaterial;
  private quad = new Mesh(new PlaneGeometry(2, 2), undefined as unknown as ShaderMaterial);
  private quadScene = new Scene();
  private quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private rtScene!: WebGLRenderTarget;
  private rtCloud!: WebGLRenderTarget;
  private rtBloom: WebGLRenderTarget[] = [];
  private lut = new DataTexture(new Float32Array(LUT_N * 4), LUT_N, 1, RGBAFormat, FloatType);
  private hills: DataTexture | null = null;
  private fall: DataTexture | null = null;
  private fallWhen: DataTexture | null = null;
  private fallTimer = 0;
  private daylight: Daylight = "giorno";
  private quality: Quality = "alta";
  private scaleNow = 1;
  private slow = 0;
  private dirty = 3;
  private tween: { t: number; p0: Vector3; p1: Vector3; q0: Vector3; q1: Vector3; ms: number } | null = null;
  private size = new Vector2(2, 2);
  /** Seen from above the cloud would hide the ground: it turns into a veil. */
  private veil = 1;
  private veilTo = 1;
  private insets = { left: 0, right: 0 };
  private smoothFlash = 0;
  /** The camera follows the event until the viewer takes over. */
  private directed = true;
  onDirected: (on: boolean) => void = () => {};
  private reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Terrain level under the horizon. */
  private lowest = 0;
  onProgress: (loaded: number, total: number) => void = () => {};
  onBuildings: (n: number) => void = () => {};
  private loadState = { done: 0, total: 0, buildings: 0 };

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false });
    this.renderer.autoClear = false;
    this.renderer.toneMapping = 0;
    this.lut.minFilter = this.lut.magFilter = LinearFilter;
    // float textures may not be filterable everywhere: nearest is fine at 1024 samples
    if (!this.renderer.extensions.has("OES_texture_float_linear")) this.lut.minFilter = this.lut.magFilter = NearestFilter;

    const v = () => new Vector3();
    this.shared = {
      uLut: { value: this.lut }, uLutR: { value: 1 }, uSun: { value: v() }, uSunColor: { value: new Color() }, uAmbient: { value: new Color() }, uBurstPos: { value: v() },
      uBurstColor: { value: new Color(0, 0, 0) }, uBurstRef: { value: 1 }, uHaze: { value: new Color() }, uHazeD: { value: 1e5 }, uCam: { value: v() }, uShade: { value: new Vector4() },
      uTime: { value: -1 }, uShockR: { value: 0 }, uShockO: { value: 0 }, uFireR: { value: 0 }, uFireY: { value: 0 }, uIgnite: { value: 5 }, uSkirtR: { value: 0 },
      uRings: { value: 0 }, uRing: { value: Array.from({ length: 10 }, () => new Vector4()) }, uRingO: { value: 0.85 }, uFall: { value: null }, uFallBox: { value: new Vector4() },
      uFallWhen: { value: null }, uHours: { value: 0 }, uFallO: { value: 0 }, uCrater: { value: 0 }, uFade: { value: 1e5 }, uNight: { value: 0 }, uHills: { value: null }, uHillsBox: { value: v() }, uLift: { value: 0 }, uHint: { value: new Vector4() }, uHintLess: { value: new Color() }, uHintMore: { value: new Color() }, uZenith: { value: new Color() }, uFlash: { value: 0 },
    };
    this.skyMat = new ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: this.pick(["uSun", "uSunColor", "uZenith", "uHaze", "uNight"]), side: BackSide, depthWrite: false });
    const sky = new Mesh(new SphereGeometry(1, 48, 24), this.skyMat);
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    this.scene.add(sky);

    this.cloudMat = new ShaderMaterial({
      vertexShader: FULLSCREEN_VERT, fragmentShader: CLOUD_FRAG, depthTest: false, depthWrite: false, blending: NoBlending,
      uniforms: {
        ...this.pick(["uSun", "uSunColor", "uAmbient", "uHaze", "uHazeD", "uCam"]),
        uDepth: { value: null }, uNoise: { value: noiseTexture() }, uInvVP: { value: new Matrix4() }, uFrame: { value: 0 }, uRes: { value: new Vector2() }, uSteps: { value: 56 },
        uCap: { value: new Vector4() }, uStem: { value: new Vector4() }, uSkirt: { value: new Vector4() }, uShell: { value: new Vector4() }, uBall: { value: new Vector4() },
        uDust: { value: new Color(0.58, 0.49, 0.4) }, uCloudCol: { value: new Color(0.93, 0.89, 0.85) }, uDrift: { value: new Vector2(1, 0) }, uPhase: { value: 0 }, uGround: { value: 0 },
      },
    });
    this.blurMat = new ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader: BLUR_FRAG, depthTest: false, depthWrite: false, uniforms: { uTex: { value: null }, uPx: { value: new Vector2() }, uFirst: { value: 0 } } });
    this.upMat = new ShaderMaterial({
      vertexShader: FULLSCREEN_VERT, fragmentShader: UP_FRAG, depthTest: false, depthWrite: false, transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendEquation: AddEquation,
      uniforms: { uTex: { value: null }, uPx: { value: new Vector2() }, uGain: { value: 0.85 } },
    });
    this.finalMat = new ShaderMaterial({
      vertexShader: FULLSCREEN_VERT, fragmentShader: FINAL_FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        uScene: { value: null }, uCloud: { value: null }, uBloom: { value: null }, uPx: { value: new Vector2() }, uCam: this.shared.uCam,
        uInvVP: this.cloudMat.uniforms.uInvVP, uWave: { value: new Vector4() }, uExposure: { value: 1 }, uFlash: { value: 0 }, uGrain: { value: 0.012 }, uTimeS: { value: 0 },
      },
    });
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.497;
    this.controls.zoomToCursor = true;
    this.controls.addEventListener("start", () => {
      this.tween = null;
      if (this.directed) this.onDirected((this.directed = false));
    });
    this.controls.addEventListener("change", () => this.touch());
    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  private pick(keys: string[]): U {
    return Object.fromEntries(keys.map((k) => [k, this.shared[k]]));
  }
  private touch(n = 3) {
    this.dirty = Math.max(this.dirty, n);
  }

  /* ---------------------------------------------------------------- scenario */

  /** New results. Terrain is reloaded only when the place or the size of the scene changed. */
  setEffects(e: Effects) {
    const prev = this.effects;
    this.effects = e;
    const R = sceneRadiusM(e);
    const moved = !prev || prev.det.lat !== e.det.lat || prev.det.lon !== e.det.lon || R > this.R * 1.25 || R < this.R / 1.9;
    if (moved) {
      this.R = R;
      this.loadTerrain();
      if (!prev) this.view("regia", true);
      else this.view(this.directed ? "regia" : "panorama", true);
    }
    this.fillLut();
    this.fillHills();
    window.clearTimeout(this.fallTimer);
    if (moved) this.clearFallout(); // the old picture belongs to another place
    this.fallTimer = window.setTimeout(() => this.fillFallout(), moved ? 0 : 140);
    this.shared.uCrater.value = e.craterRadiusM;
    this.shared.uIgnite.value = e.burn.ignite;
    const down = (e.atmo.downwindDeg * Math.PI) / 180;
    (this.cloudMat.uniforms.uDrift.value as Vector2).set(Math.sin(down), -Math.cos(down));
    this.cloudMat.uniforms.uDust.value = e.det.burst === "underwater" ? new Color(0.86, 0.89, 0.92) : new Color(0.58, 0.49, 0.4);
    this.light();
    this.apply();
  }

  setTime(t: number | null) {
    this.time = t;
    this.apply();
  }

  setRings(rings: Ring3d[]) {
    const u = this.shared.uRing.value as Vector4[];
    const c = new Color();
    const list = rings.filter((r) => r.radiusM > 0).slice(0, 10);
    list.forEach((r, i) => {
      c.set(r.color);
      u[i].set(c.r, c.g, c.b, r.radiusM);
    });
    this.shared.uRings.value = list.length;
    this.touch();
  }

  setFallout(on: boolean) {
    this.shared.uFallO.value = on ? 0.85 : 0;
    this.touch();
  }

  /** Colours the ground by what the hills change, until the burst; after it the damage itself is there to see. */
  setHint(h: { view: "calore" | "onda"; radiusM: number; less: string; more: string } | null) {
    (this.shared.uHint.value as Vector4).set(!h ? 0 : h.view === "calore" ? 1 : 2, h?.radiusM ?? 0, 0, 0);
    if (h) {
      (this.shared.uHintLess.value as Color).set(h.less);
      (this.shared.uHintMore.value as Color).set(h.more);
    }
    this.touch();
  }

  setDaylight(d: Daylight) {
    this.daylight = d;
    this.light();
    this.apply();
  }

  setQuality(q: Quality) {
    this.quality = q;
    this.scaleNow = 1;
    this.resize();
  }

  private light() {
    const s = SKY[this.daylight];
    (this.shared.uSun.value as Vector3).copy(s.sun).normalize();
    (this.shared.uSunColor.value as Color).copy(s.sunC);
    (this.shared.uAmbient.value as Color).copy(s.amb);
    (this.shared.uZenith.value as Color).copy(s.zen);
    (this.shared.uHaze.value as Color).copy(s.haze);
    this.shared.uNight.value = s.night;
    this.finalMat.uniforms.uExposure.value = s.exposure;
    // meteorological visibility: contrast falls to 2% at that distance; never so thick as to hide the scene
    const vis = (this.effects?.atmo.visKm ?? 25) * 1000;
    this.shared.uHazeD.value = Math.max(vis * 2.6, this.R * 7);
  }

  private fillLut() {
    const e = this.effects;
    const max = Math.max(this.R * 1.5, e.outerM * 1.2);
    const d = this.lut.image.data as Float32Array;
    for (let i = 0; i < LUT_N; i++) {
      const g = ((i + 0.5) / LUT_N) ** 2 * max;
      const p = e.psiAt(Math.max(g, 1));
      d[i * 4] = e.arrivalAt(g);
      d[i * 4 + 1] = Math.min(Number.isFinite(p) ? p : 1e4, 1e4);
      d[i * 4 + 2] = Math.min(e.fluenceAt(g), 1e5);
      d[i * 4 + 3] = 1;
    }
    this.shared.uLutR.value = max;
    this.lut.needsUpdate = true;
  }

  /** Factors of the terrain on heat and blast, or none on flat ground. */
  private fillHills() {
    const g = groundTable(this.effects);
    const box = this.shared.uHillsBox.value as Vector3;
    if (!g) {
      box.set(0, 0, 0);
      return;
    }
    if (!this.hills || this.hills.image.width !== g.steps || this.hills.image.height !== g.bearings) {
      this.hills?.dispose();
      this.hills = new DataTexture(g.data, g.steps, g.bearings, RGBAFormat, UnsignedByteType);
      this.hills.minFilter = this.hills.magFilter = LinearFilter;
      this.hills.wrapT = RepeatWrapping;
      this.shared.uHills.value = this.hills;
    } else this.hills.image.data = g.data;
    this.hills.needsUpdate = true;
    box.set(g.radiusM, g.steps, g.bearings);
  }

  private clearFallout() {
    this.fall?.dispose();
    this.fallWhen?.dispose();
    this.fall = this.fallWhen = null;
    this.shared.uFall.value = this.shared.uFallWhen.value = null;
    (this.shared.uFallBox.value as Vector4).set(0, 0, 0, 0); // every point falls outside
  }

  /**
   * Dose field over the scene, coloured by level like the 2D contours. Tens of thousands of readings: it waits for
   * the sliders to stop, lays down a coarse picture at once and then refines it a few rows at a time.
   */
  private fillFallout(n = 64) {
    const e = this.effects;
    if (!e?.plume.active) return this.clearFallout();
    const half = this.R * 1.4;
    const data = new Uint8Array(n * n * 4);
    const when = new Uint8Array(n * n).fill(255);
    const stops: [number, number, number, number][] = [[5, 92, 112, 44], [25, 126, 148, 52], [100, 168, 178, 70], [400, 214, 206, 112], [1000, 244, 236, 176], [10_000, 255, 250, 230]];
    const mLat = 111_320;
    const mLon = 111_320 * Math.cos((e.det.lat * Math.PI) / 180);
    let j = 0;
    const rows = () => {
      const until = performance.now() + 16;
      for (; j < n && performance.now() < until; j++)
        for (let i = 0; i < n; i++) {
          const x = -half + ((i + 0.5) / n) * 2 * half;
          const z = -half + ((j + 0.5) / n) * 2 * half;
          const { dose, arrivalH } = falloutAt(e.plume, e.det.lat - z / mLat, e.det.lon + x / mLon, 0, 168);
          if (dose < 3) continue;
          when[j * n + i] = Math.min(255, Math.max(0, (Math.log(arrivalH / 0.2) / Math.log(1000)) * 255)); // 0.2 to 200 hours, read back in the terrain shader
          let k = 0;
          while (k < stops.length - 2 && dose > stops[k + 1][0]) k++;
          const [d0, ...a] = stops[k];
          const [d1, ...b] = stops[k + 1];
          const t = Math.min(1, Math.max(0, Math.log(dose / d0) / Math.log(d1 / d0)));
          const q = (j * n + i) * 4;
          for (let c = 0; c < 3; c++) data[q + c] = (a[c] + (b[c] - a[c]) * t) * 0.62;
          data[q + 3] = Math.min(1, Math.log10(dose / 3) / 3 + 0.12) * 165;
        }
      if (j < n) this.fallTimer = window.setTimeout(rows, 0);
      else {
        this.showFallout(data, when, n, half);
        if (n < 256) this.fallTimer = window.setTimeout(() => this.fillFallout(256), 0);
      }
    };
    rows();
  }

  private showFallout(data: Uint8Array<ArrayBuffer>, when: Uint8Array<ArrayBuffer>, n: number, half: number) {
    this.clearFallout();
    this.fall = new DataTexture(data, n, n, RGBAFormat, UnsignedByteType);
    this.fall.minFilter = this.fall.magFilter = LinearFilter;
    this.fall.needsUpdate = true;
    this.shared.uFall.value = this.fall;
    this.fallWhen = new DataTexture(when, n, n, RedFormat, UnsignedByteType);
    this.fallWhen.minFilter = this.fallWhen.magFilter = LinearFilter;
    this.fallWhen.needsUpdate = true;
    this.shared.uFallWhen.value = this.fallWhen;
    (this.shared.uFallBox.value as Vector4).set(-half, -half, 1 / (2 * half), 1 / (2 * half));
    this.touch();
  }

  /* ---------------------------------------------------------------- terrain */

  private clearWorld() {
    this.abort.abort();
    this.abort = new AbortController();
    this.worker?.terminate();
    this.worker = null;
    for (const m of [...this.terrain, ...this.buildings]) {
      this.scene.remove(m);
      m.geometry.dispose();
      (m.material.uniforms.uMap?.value as Texture | undefined)?.dispose();
      m.material.dispose();
    }
    this.terrain = [];
    this.buildings = [];
    this.fields = [];
  }

  private loadTerrain() {
    this.clearWorld();
    const { lat, lon } = this.effects.det;
    const signal = this.abort.signal;
    const zOuter = Math.max(2, Math.min(15, Math.floor(Math.log2((40_075_017 * Math.cos((lat * Math.PI) / 180) * TILES) / (this.R * 3.4)))));
    const zooms = [zOuter, zOuter + 2, zOuter + 4].map((z) => Math.min(z, 18)).filter((z, i, a) => a.indexOf(z) === i);
    const patches = zooms.map((z) => makePatch(lat, lon, z, TILES));
    this.loadState = { done: 0, total: patches.length * 2, buildings: 0 };
    this.shared.uFade.value = Math.min(...[patches[0]].map((p) => Math.min(-p.west, p.west + p.side, -p.north, p.north + p.side)));
    const step = () => {
      this.loadState.done++;
      if (!signal.aborted) this.onProgress(this.loadState.done, this.loadState.total);
    };
    this.onProgress(0, this.loadState.total);
    const aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    let coarser: Texture | null = null;
    patches.forEach((p, i) => {
      const { texture, done } = imageryTexture(p, signal, aniso, () => this.touch());
      void done.then(step);
      const inner = patches[i + 1];
      const up = patches[i - 1];
      const mat = new ShaderMaterial({
        vertexShader: TERRAIN_VERT, fragmentShader: TERRAIN_FRAG, side: DoubleSide,
        uniforms: { ...this.shared, uMap: { value: texture }, uMapUp: { value: coarser }, uUp: { value: up ? new Vector4((p.west - up.west) / up.side, (p.north - up.north) / up.side, p.side / up.side, 0) : new Vector4() }, uHole: { value: inner ? new Vector4(inner.west + 1, inner.north + 1, inner.west + inner.side - 1, inner.north + inner.side - 1) : new Vector4(1, 1, 0, 0) } },
      });
      coarser = texture;
      const mesh = new Mesh(gridGeometry(p, null, 0), mat);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.terrain.push(mesh);
    });

    const heights = patches.map((p) =>
      heightField(p, 193, signal, seaLevel(lat, lon)).then((f) => {
        step();
        return f;
      }),
    );
    void Promise.all(heights).then((fields) => {
      if (signal.aborted) return;
      this.fields = fields;
      const finest = fields[fields.length - 1];
      this.groundY = sampleHeight(finest, 0, 0) ?? 0;
      this.lowest = 0;
      fields.forEach((f, i) => {
        this.terrain[i].geometry.dispose();
        this.terrain[i].geometry = gridGeometry(f.patch, f, this.groundY);
        for (const h of f.data) this.lowest = Math.min(this.lowest, h - this.groundY);
      });
      this.cloudMat.uniforms.uGround.value = this.lowest;
      this.apply();
      void this.loadBuildings(signal);
    });
  }

  /** Terrain height relative to ground zero. */
  heightAt(x: number, z: number): number {
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const h = sampleHeight(this.fields[i], x, z);
      if (h !== null) return h - this.groundY;
    }
    return 0;
  }

  private async loadBuildings(signal: AbortSignal) {
    const { lat, lon } = this.effects.det;
    const budget = { alta: 70_000, media: 35_000, leggera: 12_000 }[this.quality];
    let url = "";
    try {
      url = ((await (await fetch("https://tiles.openfreemap.org/planet", { signal })).json()) as { tiles: string[] }).tiles[0];
    } catch {
      return;
    }
    const z = 14;
    const size = tileSizeM(lat, z);
    const maxR = Math.min(this.R * 0.55, size * 3.2);
    const cx = lonToX(lon, z);
    const cy = latToY(lat, z);
    const jobs: { x: number; y: number; d: number }[] = [];
    const k = Math.ceil(maxR / size);
    for (let j = -k; j <= k; j++)
      for (let i = -k; i <= k; i++) {
        const x = Math.floor(cx) + i;
        const y = Math.floor(cy) + j;
        const d = Math.hypot(Math.max(x - cx, 0, cx - x - 1), Math.max(y - cy, 0, cy - y - 1)) * size;
        if (d < maxR) jobs.push({ x, y, d });
      }
    jobs.sort((a, b) => a.d - b.d);
    if (signal.aborted) return;
    const worker = new Worker(new URL("./buildings.worker.ts", import.meta.url), { type: "module" });
    this.worker = worker;
    let count = 0;
    let next = 0;
    const send = () => {
      const j = jobs[next];
      if (!j || count >= budget) return;
      worker.postMessage({ id: next++, url: url.replace("{z}", String(z)).replace("{x}", String(((j.x % 2 ** z) + 2 ** z) % 2 ** z)).replace("{y}", String(j.y)), west: (j.x - cx) * size, north: (j.y - cy) * size, side: size, maxR, limit: budget - count });
    };
    worker.onmessage = (ev: MessageEvent<{ id: number; mesh: BuildingMesh | null }>) => {
      if (signal.aborted) return;
      const m = ev.data.mesh;
      if (m && m.count) {
        count += m.count;
        this.addBuildings(m);
        this.onBuildings(count);
      }
      send();
    };
    send();
    send();
    send();
  }

  private addBuildings(m: BuildingMesh) {
    const g = new BufferGeometry();
    const base = new Float32Array(m.pos.length / 3);
    for (let i = 0; i < m.count; i++) base.fill(this.heightAt(m.centres[i * 2], m.centres[i * 2 + 1]) - 1.5, m.ranges[i * 2], m.ranges[i * 2 + 1]);
    g.setAttribute("position", new BufferAttribute(m.pos, 3));
    g.setAttribute("info", new BufferAttribute(m.info, 4));
    g.setAttribute("normal", new BufferAttribute(m.normal, 4, true));
    g.setAttribute("base", new BufferAttribute(base, 1));
    g.setIndex(new BufferAttribute(m.index, 1));
    const mesh = new Mesh(g, new ShaderMaterial({ vertexShader: BUILDING_VERT, fragmentShader: BUILDING_FRAG, uniforms: this.shared, side: DoubleSide }));
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.buildings.push(mesh);
    this.touch();
  }

  /* ---------------------------------------------------------------- camera */

  /** Where the directed camera should stand now: close for the flash, farther as the shock and the cloud grow. */
  private direct(): { p: Vector3; q: Vector3 } {
    const e = this.effects;
    const s = this.state();
    const t = Math.max(this.time ?? 0, 0);
    const wide = Math.max(e.cloud.topM * 1.05, e.hobM * 1.3);
    const now = s.before ? Math.max(e.fireballM * 5, e.hobM * 2, 1500) : Math.max(e.fireballM * 5, e.hobM * 2, (s.capY + s.capH * 0.5) * 1.12, Math.min(s.shockR, wide * 0.7) * 0.85, 1500);
    const size = Math.min(now, wide * 1.15);
    const a = 2.24 + 0.055 * Math.log(1 + t * 4); // a slow turn around the column
    const d = size * 1.75;
    const y = size * 0.36 + this.R * 0.02;
    return { p: new Vector3(Math.cos(a) * d, y, Math.sin(a) * d), q: new Vector3(0, size * 0.36, 0) };
  }

  view(v: View3d, instant = false, probe?: { x: number; z: number } | null) {
    this.directed = v === "regia";
    this.veilTo = v === "alto" ? 0.08 : 1;
    this.onDirected(this.directed);
    if (v === "regia") {
      const { p, q } = this.direct();
      if (instant) {
        this.camera.position.copy(p);
        this.controls.target.copy(q);
      }
      this.tween = null;
      this.touch(8);
      return;
    }
    const e = this.effects;
    const top = Math.max(e.cloud.topM, e.hobM * 1.2);
    const p = new Vector3();
    const q = new Vector3();
    if (v === "panorama") {
      const d = Math.max(top * 2.05, this.R * 0.95);
      p.set(-d * 0.62, top * 0.62 + this.R * 0.1, d * 0.78);
      q.set(0, top * 0.4, 0);
    } else if (v === "alto") {
      const d = Math.max(e.outerM * 0.95, 2500);
      p.set(0, d * 2.1, d * 0.35);
      q.set(0, 0, 0);
    } else if (v === "vicino") {
      const d = Math.max(e.fireballM * 6, 1400);
      p.set(-d * 0.8, d * 0.42, d * 0.62);
      q.set(0, Math.max(e.hobM * 0.8, d * 0.08), 0);
    } else {
      const d = probe ? Math.hypot(probe.x, probe.z) : Math.max(e.fireballM * 9, 5200);
      const x = probe ? probe.x : -d * 0.72;
      const z = probe ? probe.z : d * 0.69;
      p.set(x, this.heightAt(x, z) + 28, z);
      q.set(x * 0.4, p.y + d * 0.2, z * 0.4);
    }
    if (instant || this.reduced) {
      this.camera.position.copy(p);
      this.controls.target.copy(q);
      this.tween = null;
    } else this.tween = { t: performance.now(), p0: this.camera.position.clone(), p1: p, q0: this.controls.target.clone(), q1: q, ms: 1600 };
    this.touch(8);
  }

  /** Point of the ground under a screen position (0..1), in metres east and south of ground zero. */
  groundAt(u: number, v: number): { x: number; z: number } | null {
    const dir = new Vector3(u * 2 - 1, 1 - v * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const p = this.camera.position.clone();
    for (let i = 0; i < 400; i++) {
      const h = p.y - this.heightAt(p.x, p.z);
      if (h < 2) return { x: p.x, z: p.z };
      if (p.length() > this.R * 6) return null;
      p.addScaledVector(dir, Math.max(h * 0.5, 2));
    }
    return null;
  }
  dolly(k: number) {
    const d = this.camera.position.clone().sub(this.controls.target);
    this.tween = { t: performance.now(), p0: this.camera.position.clone(), p1: this.controls.target.clone().addScaledVector(d, k), q0: this.controls.target.clone(), q1: this.controls.target.clone(), ms: 350 };
    if (this.directed) this.onDirected((this.directed = false));
    this.touch();
  }

  /** Distance and bearing of the eye from ground zero, for the readout. */
  eye(): { groundM: number; heightM: number; x: number; z: number } {
    const p = this.camera.position;
    return { groundM: Math.hypot(p.x, p.z), heightM: p.y - this.heightAt(p.x, p.z), x: p.x, z: p.z };
  }
  /** Screen position (0..1) of a point on the ground, null when behind. */
  project(x: number, z: number, y = 0): { u: number; v: number } | null {
    const p = new Vector3(x, this.heightAt(x, z) + y, z).project(this.camera);
    return p.z > 1 || p.z < -1 ? null : { u: p.x * 0.5 + 0.5, v: 0.5 - p.y * 0.5 };
  }

  /* ---------------------------------------------------------------- frame */

  state(): SceneState {
    return sceneState(this.effects, this.time);
  }

  private apply() {
    const e = this.effects;
    if (!e) return;
    const s = this.state();
    const u = this.shared;
    const c = this.cloudMat.uniforms;
    const t = this.time == null ? -1 : this.time - e.det.delayS;
    u.uTime.value = s.before ? -1 : t;
    u.uShockR.value = s.shockR;
    u.uShockO.value = s.shockOpacity;
    u.uFireR.value = s.fireballR;
    u.uFireY.value = s.fireballY;
    u.uSkirtR.value = s.skirtR;
    u.uHours.value = t / 3600;
    // the glowing ball rides inside the rising cap
    const ballY = Math.max(s.fireballY, s.capY - s.capH * 0.05);
    (u.uBurstPos.value as Vector3).set(0, Math.max(ballY, s.fireballR * 0.5, 40), 0);
    u.uBurstRef.value = Math.max(e.fireballM * 5, 300);
    u.uLift.value = Math.min(1, Math.max(0, (ballY - e.hobM) / Math.max(e.hobM * 3, e.fireballM * 6, 1500)));
    const lum = s.power * 15 + s.heat * s.heat * 1.6;
    (u.uBurstColor.value as Color).setRGB(1 * lum, 0.86 * lum * (0.6 + 0.4 * s.heat), 0.66 * lum * (0.35 + 0.65 * s.heat));
    (c.uCap.value as Vector4).set(s.capY, Math.max(s.capR, 1), Math.max(s.capH, 1), s.capOpacity * this.veil);
    const lean = Math.min(0.32, e.atmo.windMs / 90) * Math.min(1, t / Math.max(e.cloud.riseS, 1));
    (c.uStem.value as Vector4).set(Math.max(s.stemR, 1), s.stemOpacity * this.veil, s.capY, s.before ? 0 : lean);
    (c.uSkirt.value as Vector4).set(Math.max(s.skirtR, 1), Math.max(s.skirtH, 1), s.skirtOpacity * Math.max(this.veil, 0.35), 0);
    (c.uShell.value as Vector4).set(Math.max(s.shellR, 1), s.shellOpacity, e.hobM, 0);
    // while it glows the ball is a surface; then the volume takes over
    const surface = s.capOpacity < 0.6 ? 1 : 0;
    (c.uBall.value as Vector4).set(ballY, s.fireballR * (1 - 0.3 * s.capOpacity) * surface, s.heat, Math.min(1, s.power));
    c.uPhase.value = 1.6 * Math.log(1 + Math.max(t, 0) / (e.cloud.riseS * 0.02));
    const sun = u.uSun.value as Vector3;
    const off = s.capY / Math.max(sun.y, 0.2);
    (u.uShade.value as Vector4).set(-sun.x * off + (c.uDrift.value as Vector2).x * lean * s.capY, -sun.z * off + (c.uDrift.value as Vector2).y * lean * s.capY, s.capR, s.capOpacity * 0.55 * (1 - (u.uNight.value as number)));
    (this.finalMat.uniforms.uWave.value as Vector4).set(e.hobM, Math.max(s.shockR, 1), s.shockOpacity * Math.min(1, s.shockPsi / 6) * (s.shockR > s.fireballR * 1.02 ? 1 : 0), 0);
    this.touch();
  }

  /** Space covered by side panels: ground zero stays centred in what is left. */
  setInsets(left: number, right: number) {
    this.insets = { left, right };
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(2, Math.round(r.width));
    const h = Math.max(2, Math.round(r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, { alta: 1.75, media: 1.25, leggera: 1 }[this.quality]) * this.scaleNow;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.size.set(Math.round(w * dpr), Math.round(h * dpr));
    this.camera.aspect = w / h;
    const free = Math.max(w - this.insets.left - this.insets.right, 200);
    // keep the framing of the free area: widen the field when the panels make it narrower than it is tall
    this.camera.fov = 48 * Math.min(1.25, Math.max(1, (0.9 * h) / free));
    this.camera.setViewOffset(w, h, (this.insets.right - this.insets.left) / 2, 0, w, h);
    this.camera.updateProjectionMatrix();
    for (const t of [this.rtScene, this.rtCloud, ...this.rtBloom]) t?.dispose();
    const { x, y } = this.size;
    const depth = new DepthTexture(x, y, UnsignedIntType);
    this.rtScene = new WebGLRenderTarget(x, y, { type: HalfFloatType, depthTexture: depth, samples: this.quality === "leggera" ? 0 : 4 });
    const k = { alta: 0.6, media: 0.5, leggera: 0.36 }[this.quality];
    this.rtCloud = new WebGLRenderTarget(Math.ceil(x * k), Math.ceil(y * k), { type: HalfFloatType, depthBuffer: false });
    this.rtBloom = [2, 4, 8, 16, 32, 64].map((d) => new WebGLRenderTarget(Math.ceil(x / d), Math.ceil(y / d), { type: HalfFloatType, depthBuffer: false }));
    this.cloudMat.uniforms.uSteps.value = { alta: 72, media: 50, leggera: 32 }[this.quality];
    this.touch(4);
  }

  private pass(mat: ShaderMaterial, target: WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCam);
  }

  private last = 0;
  private loop(now: number) {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.tween) {
      const w = this.tween;
      const k = Math.min(1, (now - w.t) / w.ms);
      const s = k * k * k * (k * (k * 6 - 15) + 10);
      this.camera.position.lerpVectors(w.p0, w.p1, s);
      this.controls.target.lerpVectors(w.q0, w.q1, s);
      if (k >= 1) this.tween = null;
      this.touch();
    }
    if (this.directed && this.effects) {
      const { p, q } = this.direct();
      const gap = this.camera.position.distanceTo(p) / Math.max(p.length(), 1);
      if (gap > 0.002) {
        const k = this.reduced ? 1 : 0.04 + Math.min(0.09, gap * 0.12); // catches up faster after a jump in time
        this.camera.position.lerp(p, k);
        this.controls.target.lerp(q, k);
        this.touch();
      }
    }
    if (Math.abs(this.veil - this.veilTo) > 0.005 && this.effects) {
      this.veil += (this.veilTo - this.veil) * 0.08;
      this.apply();
    }
    this.controls.update();
    if (this.dirty <= 0 || !this.effects) return;
    this.dirty--;
    this.adapt(now);
    this.render(now);
  }

  /** Lowers the resolution when frames are slow, so the scene stays fluid on modest GPUs. */
  private adapt(now: number) {
    const dt = now - this.last;
    this.last = now;
    if (dt > 400) return; // paused in between
    this.slow = this.slow * 0.9 + (dt > 45 ? 1 : 0) * 0.1;
    if (this.slow > 0.75 && this.scaleNow > 0.55) {
      this.scaleNow *= 0.82;
      this.slow = 0;
      this.resize();
    }
  }

  private render(now: number) {
    const cam = this.camera;
    const floor = this.heightAt(cam.position.x, cam.position.z) + 12;
    if (cam.position.y < floor) cam.position.y = floor;
    const dist = cam.position.length();
    cam.near = Math.max(1.5, Math.min(cam.position.y - floor + 6, dist * 0.02));
    cam.far = Math.max(this.R * 8, dist * 4);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    (this.shared.uCam.value as Vector3).copy(cam.position);
    const inv = this.cloudMat.uniforms.uInvVP.value as Matrix4;
    inv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();

    // the flash as an eye would see it: strong when near, one soft pulse, gentler if the viewer asked for less motion
    const s = this.state();
    const target = s.before ? 0 : Math.min(this.reduced ? 0.08 : 0.4, s.power * Math.min(0.5, (this.effects.fireballM * 9) / Math.max(dist, 1)));
    this.smoothFlash += (target - this.smoothFlash) * 0.35;
    if (Math.abs(target - this.smoothFlash) > 0.004) this.touch();
    this.finalMat.uniforms.uFlash.value = this.smoothFlash;
    // the whole sky lights up: same colour in the air and at the horizon, so no edge shows
    const k = s.power * 0.4;
    // a camera stops down when the fireball lights the scene, and opens up again as it fades
    this.finalMat.uniforms.uExposure.value = SKY[this.daylight].exposure / (1 + 1.9 * s.power + 0.35 * s.heat);
    const h = SKY[this.daylight].haze;
    (this.shared.uHaze.value as Color).setRGB(h.r + k, h.g + k * 0.93, h.b + k * 0.82);

    const r = this.renderer;
    r.setRenderTarget(this.rtScene);
    r.clear();
    r.render(this.scene, cam);

    this.cloudMat.uniforms.uDepth.value = this.rtScene.depthTexture;
    this.cloudMat.uniforms.uFrame.value = this.frame++ % 8;
    this.pass(this.cloudMat, this.rtCloud);

    // bloom: from the cloud pass, where everything incandescent lives, plus the lit ground
    this.blurMat.uniforms.uFirst.value = 1;
    this.blurMat.uniforms.uTex.value = this.rtCloud.texture;
    (this.blurMat.uniforms.uPx.value as Vector2).set(1 / this.rtCloud.width, 1 / this.rtCloud.height);
    this.pass(this.blurMat, this.rtBloom[0]);
    this.blurMat.uniforms.uFirst.value = 0;
    for (let i = 1; i < this.rtBloom.length; i++) {
      this.blurMat.uniforms.uTex.value = this.rtBloom[i - 1].texture;
      (this.blurMat.uniforms.uPx.value as Vector2).set(1 / this.rtBloom[i - 1].width, 1 / this.rtBloom[i - 1].height);
      this.pass(this.blurMat, this.rtBloom[i]);
    }
    for (let i = this.rtBloom.length - 1; i > 0; i--) {
      this.upMat.uniforms.uTex.value = this.rtBloom[i].texture;
      (this.upMat.uniforms.uPx.value as Vector2).set(1 / this.rtBloom[i].width, 1 / this.rtBloom[i].height);
      this.pass(this.upMat, this.rtBloom[i - 1]);
    }
    const f = this.finalMat.uniforms;
    f.uScene.value = this.rtScene.texture;
    f.uCloud.value = this.rtCloud.texture;
    f.uBloom.value = this.rtBloom[0].texture;
    (f.uPx.value as Vector2).set(1 / this.rtCloud.width, 1 / this.rtCloud.height);
    f.uTimeS.value = now / 1000;
    this.pass(this.finalMat, null);
  }

  /** PNG of the current view. */
  async snapshot(): Promise<Blob | null> {
    this.render(performance.now());
    return new Promise((ok) => this.canvas.toBlob(ok, "image/png"));
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.fallTimer);
    this.clearWorld();
    this.controls.dispose();
    for (const t of [this.rtScene, this.rtCloud, ...this.rtBloom]) t.dispose();
    (this.cloudMat.uniforms.uNoise.value as Data3DTexture).dispose();
    for (const m of [this.skyMat, this.cloudMat, this.finalMat, this.blurMat, this.upMat]) m.dispose();
    this.lut.dispose();
    this.hills?.dispose();
    this.fall?.dispose();
    this.fallWhen?.dispose();
    this.renderer.dispose();
  }
}

/** Regular grid over a patch with a skirt that hides the seams between levels of detail. */
function gridGeometry(p: Patch, f: HeightField | null, ground: number): BufferGeometry {
  const n = f ? f.size : 2;
  const m = n + 2; // one extra ring for the skirt
  const pos = new Float32Array(m * m * 3);
  const uv = new Float32Array(m * m * 2);
  const skirt = new Float32Array(m * m);
  const drop = p.side / 60;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < m; i++) {
      const a = Math.min(n - 1, Math.max(0, i - 1));
      const b = Math.min(n - 1, Math.max(0, j - 1));
      const edge = i === 0 || j === 0 || i === m - 1 || j === m - 1;
      const x = p.west + (p.side * a) / (n - 1);
      const z = p.north + (p.side * b) / (n - 1);
      const k = j * m + i;
      const h = f ? f.data[b * f.size + a] - ground : 0;
      pos[k * 3] = x;
      pos[k * 3 + 1] = h - (x * x + z * z) / 12_742_000 - (edge ? drop : 0); // curvature of the Earth
      pos[k * 3 + 2] = z;
      uv[k * 2] = a / (n - 1);
      uv[k * 2 + 1] = b / (n - 1);
      skirt[k] = edge ? 1 : 0;
    }
  const idx = new Uint32Array((m - 1) * (m - 1) * 6);
  let q = 0;
  for (let j = 0; j < m - 1; j++)
    for (let i = 0; i < m - 1; i++) {
      const a = j * m + i;
      idx.set([a, a + m, a + 1, a + 1, a + m, a + m + 1], q);
      q += 6;
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("uv", new BufferAttribute(uv, 2));
  g.setAttribute("skirt", new BufferAttribute(skirt, 1));
  g.setIndex(new BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return g;
}
