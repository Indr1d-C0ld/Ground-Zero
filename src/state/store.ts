import { create } from "zustand";
import { LESSONS, type Case } from "@/data/lessons";
import { PRESETS } from "@/data/presets";
import { weaponById } from "@/data/weapons";
import { weatherKey } from "@/lib/weatherKey";
import { formatYield } from "@/lib/format";
import type { Detonation, Environment, LayerKey, Population, Thresholds, Units, WeatherSnap } from "@/lib/model/types";

export type MapMode = "pan" | "move" | "add" | "probe";
export type View = "sim" | "rapporto" | "enciclopedia" | "archivio" | "storia" | "galleria";
export type HistoryTab = "cronologia" | "arsenali" | "test";
export type ResultsTab = "sintesi" | "confronto" | "sonda" | "profili" | "nube" | "tempo" | "citta" | "note";
export type MapStyleId = "buio" | "chiaro" | "atlas" | "strade" | "terreno" | "satellite" | "rilievo";

export type Scenario = {
  dets: Detonation[];
  activeId: string;
  env: Environment;
  pop: Population;
  thr: Thresholds;
  /** Weather read for each point, so a saved or shared scenario keeps giving the same numbers. */
  weather?: Record<string, WeatherSnap>;
};

export type SavedScenario = { name: string; savedAt: string; scenario: Scenario };

type State = Omit<Scenario, "weather"> & {
  view: View;
  layers: Record<LayerKey, boolean>;
  styleId: MapStyleId;
  units: Units;
  theme: "dark" | "light";
  mapMode: MapMode;
  probe: { lat: number; lon: number } | null;
  timeS: number | null;
  playing: boolean;
  fitToken: number;
  presetId: string | null;
  weather: Record<string, WeatherSnap | "error">;
  saved: SavedScenario[];
  canUndo: boolean;
  canRedo: boolean;
  encyclopediaChapter: string | null;
  archiveWeapon: string | null;
  historyTab: HistoryTab;
  /** Scenario set aside to be compared with the one being edited. */
  pinned: { label: string; scenario: Scenario } | null;
  /** Guided lessons in the left panel: null = closed, id null = list. */
  lesson: { id: string | null; step: number } | null;
  /** Two maps side by side (needs a pinned scenario). */
  split: boolean;
  /** What the terrain layer shows: where the heat does not arrive, or where the blast is weaker and stronger. */
  reliefView: "calore" | "onda";
  /** Side panels of the simulator, on wide screens. */
  panelL: boolean;
  panelR: boolean;
  /** Playback: "compressa" squeezes two days into half a minute, the others are multiples of real time. */
  speed: "compressa" | "1" | "10";
  resultsTab: ResultsTab;
  /** Map or 3D scene in the middle of the simulator. */
  stage: "2d" | "3d";
  daylight: "giorno" | "tramonto" | "notte";
  quality3d: "alta" | "media" | "leggera";
  galleryTopic: string;

  set: (p: Partial<State>) => void;
  patchDet: (id: string, p: Partial<Detonation>) => void;
  patchEnv: (p: Partial<Environment>) => void;
  patchPop: (p: Partial<Population>) => void;
  patchThr: (p: Partial<Thresholds>) => void;
  addDet: (lat: number, lon: number, place?: string) => void;
  removeDet: (id: string) => void;
  duplicateDet: (id: string) => void;
  chooseWeapon: (weaponId: string) => void;
  applyPreset: (id: string) => void;
  toggleLayer: (k: LayerKey) => void;
  fit: () => void;
  pin: () => void;
  swapPinned: () => void;
  openChapter: (id: string) => void;
  startLesson: (id: string | null) => void;
  goToStep: (step: number) => void;
  closeLesson: () => void;
  saveScenario: (name: string) => void;
  loadScenario: (s: Scenario) => void;
  deleteSaved: (name: string) => void;
};

let counter = 1;
export const newId = () => `d${Date.now().toString(36)}${(counter++).toString(36)}`;

export const DEFAULT_ENV: Environment = {
  windMode: "strati",
  windMs: 6,
  windFrom: 270,
  atmoMode: "meteo",
  visibilityKm: 24,
  rh: 60,
  cloud: 0.3,
  rain: false,
  pressureHpa: 1013,
  terrain: "piatto",
};

export const DEFAULT_POP: Population = {
  mix: { outdoor: 0.1, ordinary: 0.85, substantial: 0.05 },
  model: "clark",
  when: "notte",
  scale: 1,
  rural: 20,
  firestorm: false,
  care: "collassata",
  historic: null,
};

export const DEFAULT_THR: Thresholds = {
  psi: [20, 10, 5, 2, 1],
  thermal: { burn3: true, burn2: false, burn1: true, ignite: true },
  promptGy: [8, 4.5, 1],
  falloutMode: "dose",
  falloutRate: [3000, 1000, 300, 100, 30, 10],
  falloutDose: [1000, 400, 100, 25, 5],
  windowH: [0, 168],
};

const DEFAULT_LAYERS: Record<LayerKey, boolean> = {
  fireball: true,
  blast: true,
  thermal: true,
  radiation: true,
  fallout: true,
  crater: true,
  emp: true,
  heat: false,
  relief: true,
  labels: true,
};

export function presetScenario(id: string, base?: Pick<Scenario, "pop" | "thr">): Scenario {
  const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
  const dets: Detonation[] = p.shots.map((s) => {
    const w = weaponById(s.weaponId);
    return {
      id: newId(),
      lat: s.lat,
      lon: s.lon,
      place: s.place,
      weaponId: s.weaponId,
      yieldKt: s.yieldKt,
      fission: s.fission ?? w?.fission ?? 1,
      burst: s.burst,
      hobM: s.hobM ?? 500,
      burialM: s.burialM ?? 50,
      waterDepthM: s.waterDepthM ?? 30,
      soil: s.soil ?? "secco",
      delayS: 0,
    };
  });
  // A documented case never uses today's weather: its numbers must not change from one day to the next.
  const env: Environment = {
    ...DEFAULT_ENV,
    windMode: "manual",
    atmoMode: "manual",
    windMs: p.wind?.ms ?? 6,
    windFrom: p.wind?.from ?? 270,
    ...p.air,
  };
  const pop = { ...(base?.pop ?? DEFAULT_POP), when: "notte" as const, scale: p.popScale ?? 1, mix: p.mix ?? DEFAULT_POP.mix, firestorm: p.firestorm ?? false, historic: p.historic ?? null, rural: p.kind === "test" ? 0 : DEFAULT_POP.rural };
  return { dets, activeId: dets[0].id, env, pop, thr: base?.thr ?? DEFAULT_THR };
}

function loadSaved(): SavedScenario[] {
  try {
    const raw = (localStorage.getItem("groundzero:saved") ?? localStorage.getItem("atlante:saved"));
    return raw ? (JSON.parse(raw) as SavedScenario[]) : [];
  } catch {
    return [];
  }
}

function persistSaved(list: SavedScenario[]) {
  try {
    localStorage.setItem("groundzero:saved", JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
}

function loadPrefs(): Partial<State> {
  try {
    const raw = (localStorage.getItem("groundzero:prefs") ?? localStorage.getItem("atlante:prefs"));
    return raw ? (JSON.parse(raw) as Partial<State>) : {};
  } catch {
    return {};
  }
}

export function encodeScenario(s: Scenario): string {
  const json = JSON.stringify(s);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const finite = (v: unknown, a: number, b: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const BURSTS: Detonation["burst"][] = ["air-opt", "air", "surface", "subsurface", "underwater", "high"];

/** Turns whatever came from a link or a file into a scenario the model can run, or null. */
export function normaliseScenario(raw: unknown): Scenario | null {
  const s = raw as Partial<Scenario> | null;
  if (!s || typeof s !== "object" || !Array.isArray(s.dets)) return null;
  const dets = s.dets
    .filter((d) => d && typeof d === "object" && Number.isFinite(d.lat) && Number.isFinite(d.lon))
    .slice(0, 60)
    .map((d): Detonation => ({
      id: String(d.id ?? newId()),
      lat: finite(d.lat, -89, 89, 0),
      lon: finite(d.lon, -180, 180, 0),
      place: String(d.place ?? "").slice(0, 120),
      weaponId: String(d.weaponId ?? ""),
      yieldKt: finite(d.yieldKt, 0.001, 100_000, 15),
      fission: finite(d.fission, 0, 1, 0.5),
      burst: BURSTS.includes(d.burst) ? d.burst : "air-opt",
      hobM: finite(d.hobM, 0, 600_000, 500),
      burialM: finite(d.burialM, 0, 5000, 50),
      waterDepthM: finite(d.waterDepthM, 0, 11_000, 30),
      soil: d.soil === "umido" || d.soil === "corallo" ? d.soil : "secco",
      delayS: finite(d.delayS, 0, 1e6, 0),
    }));
  if (!dets.length) return null;
  return {
    dets,
    activeId: dets.some((d) => d.id === s.activeId) ? s.activeId! : dets[0].id,
    env: { ...DEFAULT_ENV, ...s.env, terrain: s.env?.terrain === "reale" ? "reale" : "piatto" },
    pop: { ...DEFAULT_POP, ...s.pop, mix: { ...DEFAULT_POP.mix, ...s.pop?.mix }, when: s.pop?.when === "giorno" ? "giorno" : "notte" },
    weather: s.weather,
    thr: { ...DEFAULT_THR, ...s.thr, thermal: { ...DEFAULT_THR.thermal, ...s.thr?.thermal } },
  };
}

export function decodeScenario(hash: string): Scenario | null {
  try {
    const bin = atob(hash.replace(/-/g, "+").replace(/_/g, "/"));
    return normaliseScenario(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))));
  } catch {
    return null;
  }
}

/** Reads a file written by "Esporta scenario". */
export function readScenarioFile(text: string): Scenario | null {
  try {
    const j = JSON.parse(text) as { scenario?: unknown };
    return normaliseScenario(j.scenario ?? j);
  } catch {
    return null;
  }
}

function initialScenario(): { scenario: Scenario; presetId: string | null } {
  if (typeof location !== "undefined" && location.hash.startsWith("#s=")) {
    const s = decodeScenario(location.hash.slice(3));
    if (s) return { scenario: s, presetId: null };
  }
  return { scenario: presetScenario("hiroshima"), presetId: "hiroshima" };
}

/** The scenario as it stands, with the weather it was computed with. */
export function currentScenario(): Scenario {
  const s = useStore.getState();
  const weather: Record<string, WeatherSnap> = {};
  if (s.env.windMode !== "manual" || s.env.atmoMode === "meteo")
    for (const d of s.dets) {
      const key = weatherKey(d.lat, d.lon);
      const w = s.weather[key];
      if (w && w !== "error") weather[key] = w;
    }
  return { dets: s.dets, activeId: s.activeId, env: s.env, pop: s.pop, thr: s.thr, ...(Object.keys(weather).length ? { weather } : {}) };
}

let beforeLesson: { scenario: Scenario; presetId: string | null } | null = null;

/** Weather without the winds brought by a lesson. */
const readings = (w: State["weather"]): State["weather"] => Object.fromEntries(Object.entries(w).filter(([, x]) => x === "error" || !x.fixed));

function caseScenario(c: Case): Scenario {
  const s = presetScenario(c.preset);
  const det = { ...s.dets[0], ...c.det };
  const blank = { tempC: null, rh: null, cloud: null, precipMm: null, pressureHpa: null, windMs: null, windFromDeg: null, visibilityM: null, elevationM: null };
  return {
    ...s,
    dets: [det],
    env: { ...s.env, ...(c.aloft && { windMode: "strati" as const }), ...c.env },
    pop: { ...s.pop, ...c.pop },
    ...(c.aloft && { weather: { [weatherKey(det.lat, det.lon)]: { ...blank, aloft: c.aloft, fixed: true } } }),
  };
}

const init = initialScenario();
const prefs = loadPrefs();
const matchMediaSafe = (q: string) => typeof matchMedia === "function" && matchMedia(q).matches;

export const useStore = create<State>((set, get) => ({
  ...init.scenario,
  weather: init.scenario.weather ?? {},
  view: "sim",
  layers: { ...DEFAULT_LAYERS, ...(prefs.layers ?? {}) },
  styleId: (prefs.styleId as MapStyleId) ?? "buio",
  units: prefs.units ?? { distance: "km", pressure: "psi", dose: "Gy" },
  theme: prefs.theme ?? "dark",
  mapMode: "pan",
  probe: null,
  timeS: null,
  playing: false,
  fitToken: 1,
  presetId: init.presetId,
  canUndo: false,
  canRedo: false,
  saved: loadSaved(),
  encyclopediaChapter: null,
  archiveWeapon: null,
  historyTab: "cronologia",
  pinned: null,
  split: false,
  lesson: null,
  reliefView: "calore",
  panelL: true,
  panelR: true,
  speed: "compressa",
  resultsTab: "sintesi",
  stage: "2d",
  daylight: prefs.daylight ?? "giorno",
  quality3d: prefs.quality3d ?? (matchMediaSafe("(pointer: coarse)") ? "leggera" : "alta"),
  galleryTopic: "",

  set: (p) => set(p),
  patchDet: (id, p) => set((s) => ({ dets: s.dets.map((d) => (d.id === id ? { ...d, ...p } : d)), presetId: null })),
  patchEnv: (p) => set((s) => ({ env: { ...s.env, ...p }, presetId: null })),
  patchPop: (p) => set((s) => ({ pop: { ...s.pop, ...p }, presetId: null })),
  patchThr: (p) => set((s) => ({ thr: { ...s.thr, ...p } })),
  addDet: (lat, lon, place) =>
    set((s) => {
      const src = s.dets.find((d) => d.id === s.activeId) ?? s.dets[0];
      const d: Detonation = { ...src, id: newId(), lat, lon, place: place ?? "", delayS: 0 };
      return { dets: [...s.dets, d], activeId: d.id, presetId: null };
    }),
  removeDet: (id) =>
    set((s) => {
      if (s.dets.length <= 1) return {};
      const dets = s.dets.filter((d) => d.id !== id);
      return { dets, activeId: s.activeId === id ? dets[0].id : s.activeId, presetId: null };
    }),
  duplicateDet: (id) =>
    set((s) => {
      const src = s.dets.find((d) => d.id === id);
      if (!src) return {};
      const d = { ...src, id: newId(), lat: src.lat + 0.05, lon: src.lon + 0.05 };
      return { dets: [...s.dets, d], activeId: d.id };
    }),
  chooseWeapon: (weaponId) => {
    const w = weaponById(weaponId);
    if (!w) return;
    const s = get();
    s.patchDet(s.activeId, { weaponId, yieldKt: w.yNom, fission: w.fission });
    set({ view: "sim", fitToken: s.fitToken + 1 });
  },
  applyPreset: (id) => {
    const s = get();
    const sc = presetScenario(id, s);
    set({ ...sc, presetId: id, view: "sim", fitToken: s.fitToken + 1, probe: null, timeS: null, playing: false });
  },
  toggleLayer: (k) => set((s) => ({ layers: { ...s.layers, [k]: !s.layers[k] } })),
  fit: () => set((s) => ({ fitToken: s.fitToken + 1 })),
  pin: () => {
    const s = get();
    const d = activeDet(s);
    const label = [PRESETS.find((p) => p.id === s.presetId)?.label ?? d.place.split(",")[0], formatYield(d.yieldKt)].filter(Boolean).join(" · ");
    set({ pinned: { label, scenario: currentScenario() }, resultsTab: "confronto" });
  },
  swapPinned: () => {
    const s = get();
    if (!s.pinned) return;
    const back = s.pinned.scenario;
    s.pin();
    s.loadScenario(back);
  },
  startLesson: (id) => {
    const s = get();
    if (!s.lesson) beforeLesson = { scenario: currentScenario(), presetId: s.presetId };
    set({ view: "sim", panelL: true, lesson: { id, step: 0 } });
    if (id) get().goToStep(0);
  },
  goToStep: (step) => {
    const s = get();
    const st = LESSONS.find((l) => l.id === s.lesson?.id)?.steps[step];
    if (!s.lesson || !st) return;
    const a = caseScenario(st.a);
    set({
      ...a,
      weather: { ...readings(s.weather), ...a.weather },
      presetId: null,
      lesson: { ...s.lesson, step },
      pinned: st.b ? { label: st.b.label, scenario: caseScenario(st.b) } : null,
      split: st.stage === "split",
      stage: st.stage === "3d" ? "3d" : "2d",
      resultsTab: st.tab ?? "sintesi",
      timeS: st.time === "play" ? 1e-4 : (st.time ?? null),
      playing: st.time === "play",
      probe: st.probe ?? null,
      reliefView: st.relief ?? "calore",
      mapMode: "pan",
      fitToken: s.fitToken + 1,
    });
  },
  closeLesson: () => {
    const back = beforeLesson;
    beforeLesson = null;
    set((s) => ({ lesson: null, pinned: null, split: false, timeS: null, playing: false, weather: readings(s.weather) }));
    if (back) {
      get().loadScenario(back.scenario);
      set({ presetId: back.presetId });
    }
  },
  openChapter: (id) => set({ view: "enciclopedia", encyclopediaChapter: id }),
  saveScenario: (name) => {
    const s = get();
    const entry: SavedScenario = {
      name,
      savedAt: new Date().toISOString(),
      scenario: currentScenario(),
    };
    const saved = [entry, ...s.saved.filter((x) => x.name !== name)].slice(0, 30);
    persistSaved(saved);
    set({ saved });
  },
  loadScenario: ({ weather, ...sc }) => set((s) => ({ ...sc, weather: { ...s.weather, ...weather }, presetId: null, fitToken: s.fitToken + 1, view: "sim" })),
  deleteSaved: (name) => {
    const saved = get().saved.filter((x) => x.name !== name);
    persistSaved(saved);
    set({ saved });
  },
}));

/* ---- undo / redo ---- */
type Snapshot = Pick<State, "dets" | "activeId" | "env" | "pop" | "thr" | "presetId">;
const past: Snapshot[] = [];
const future: Snapshot[] = [];
let restoring = false;
let lastChange = 0;
const snapshot = (s: State): Snapshot => ({ dets: s.dets, activeId: s.activeId, env: s.env, pop: s.pop, thr: s.thr, presetId: s.presetId });

useStore.subscribe((s, prev) => {
  if (restoring || (s.dets === prev.dets && s.env === prev.env && s.pop === prev.pop && s.thr === prev.thr)) return;
  const now = Date.now();
  // dragging a slider is one step, not a hundred
  if (now - lastChange > 600 || past.length === 0) {
    past.push(snapshot(prev));
    if (past.length > 60) past.shift();
  }
  lastChange = now;
  future.length = 0;
  if (!s.canUndo || s.canRedo) useStore.setState({ canUndo: true, canRedo: false });
});

function restore(from: Snapshot[], to: Snapshot[]) {
  const snap = from.pop();
  if (!snap) return;
  to.push(snapshot(useStore.getState()));
  restoring = true;
  useStore.setState((s) => ({ ...snap, canUndo: past.length > 0, canRedo: future.length > 0, fitToken: s.fitToken + 1 }));
  restoring = false;
  lastChange = 0;
}
export const undo = () => restore(past, future);
export const redo = () => restore(future, past);

/** Light base maps go with the light theme; a map chosen on purpose (satellite, streets…) stays. */
export function setTheme(theme: "dark" | "light") {
  useStore.setState((s) => ({
    theme,
    styleId: theme === "light" && s.styleId === "buio" ? "chiaro" : theme === "dark" && s.styleId === "chiaro" ? "buio" : s.styleId,
  }));
}

// persist display preferences
useStore.subscribe((s, prev) => {
  if (s.layers !== prev.layers || s.styleId !== prev.styleId || s.units !== prev.units || s.theme !== prev.theme || s.daylight !== prev.daylight || s.quality3d !== prev.quality3d) {
    try {
      localStorage.setItem("groundzero:prefs", JSON.stringify({ layers: s.layers, styleId: s.styleId, units: s.units, theme: s.theme, daylight: s.daylight, quality3d: s.quality3d }));
    } catch {
      /* ignore */
    }
  }
});

export const activeDet = (s: Pick<State, "dets" | "activeId">) => s.dets.find((d) => d.id === s.activeId) ?? s.dets[0];

// lets the capture and check scripts drive the page during development
if (import.meta.env?.DEV && typeof window !== "undefined") (window as unknown as { store: typeof useStore }).store = useStore;
