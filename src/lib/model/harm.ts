/**
 * Casualty model on a population grid.
 *
 * Population: GeoNames cities (≥15 000 inhabitants) rasterised as density discs, or as
 * Clark exponential profiles ρ(r) = ρ₀·e^(−r/b), plus a uniform rural background on dry land.
 * By day the residents move towards the centres (daytime.ts).
 * For Hiroshima and Nagasaki the census by distance of August 1945 can replace today's cities.
 * Each cell gets, for every detonation, overpressure, thermal fluence and prompt dose.
 * Mortality and injury follow log-normal probit curves per shelter class, loosely fitted to
 * OTA (1979) bands for blast (>12 psi ≈ 98% dead; 5–12 psi ≈ 50% dead, 40% injured;
 * 2–5 psi ≈ 5% dead, 45% injured; 1–2 psi ≈ 25% injured), Glasstone ch. 12 for burns and
 * UNSCEAR / Hiroshima LSS for radiation (LD50 ≈ 4.5 Gy with care, ≈ 3 Gy without).
 * On real terrain (relief.ts) every hazard is corrected point by point, and nobody lives on water or steep slopes.
 * Different detonations are treated as independent hazards: survival probabilities multiply.
 */
import type { City } from "@/data/cities";
import { HISTORIC } from "@/data/historic";
import { haversineM, probit, wrapLon } from "@/lib/physics/core";
import { falloutAt, fanCells, halfWidthFor, plumeToLatLon } from "@/lib/physics/fallout";
import { dayFactor, dayHubs, dayProfile, samples, type DayProfile, type Place } from "@/lib/model/daytime";
import type { Effects } from "@/lib/model/effects";
import { habitable, slopePsi } from "@/lib/model/relief";
import type { Population, ShelterClass } from "@/lib/model/types";

const CLASSES: ShelterClass[] = ["outdoor", "ordinary", "substantial"];

const BLAST = {
  outdoor: { d50: 5.5, ds: 0.42, i50: 2.0, is: 0.9 },
  ordinary: { d50: 6.5, ds: 0.37, i50: 3.0, is: 0.9 },
  substantial: { d50: 18, ds: 0.35, i50: 7, is: 0.8 },
} as const;
const THERMAL_EXPOSED = { outdoor: 0.85, ordinary: 0.1, substantial: 0 } as const;
const PROMPT_PF = { outdoor: 1, ordinary: 2.2, substantial: 10 } as const;
const FALLOUT_PF = { outdoor: 1, ordinary: 3, substantial: 40 } as const;
const FIRE_ADD = { outdoor: 0.15, ordinary: 0.3, substantial: 0.08 } as const;

export type Hazards = { psi: number; q: number; gy: number; urban: boolean };

export type CellRates = { death: number; injury: number };

/** Equirectangular distance, accurate to <0.5% within a few hundred km. */
export function fastDist(lat0: number, lon0: number, lat: number, lon: number) {
  const dy = (lat - lat0) * 111_320;
  const dx = wrapLon(lon - lon0, 0) * 111_320 * Math.cos((((lat + lat0) / 2) * Math.PI) / 180);
  return Math.sqrt(dx * dx + dy * dy);
}

function normMix(pop: Population) {
  const s = pop.mix.outdoor + pop.mix.ordinary + pop.mix.substantial || 1;
  return { outdoor: pop.mix.outdoor / s, ordinary: pop.mix.ordinary / s, substantial: pop.mix.substantial / s };
}

/** Immediate (≤ 1 minute) hazards from every detonation combined. */
export function immediateRates(effects: Effects[], lat: number, lon: number, urban: boolean, pop: Population): CellRates & { psi: number; q: number; gy: number } {
  const mix = normMix(pop);
  const ld50 = pop.care === "normale" ? 4.5 : 3.0;
  let death = 0;
  let injury = 0;
  let maxPsi = 0;
  let maxQ = 0;
  let sumGy = 0;
  const hz: { g: number; psi: number; q: number; gy: number; e: Effects }[] = [];
  for (const e of effects) {
    const g = fastDist(e.det.lat, e.det.lon, lat, lon);
    if (g > e.lut.maxR) continue;
    let psi = e.lut.psi(g);
    let q = e.lut.q(g);
    let gy = e.lut.gy(g);
    if (e.shield) {
      const s = e.shield.at(lat, lon);
      psi = slopePsi(psi, s.slope);
      q *= s.heat;
      gy *= s.prompt;
    }
    hz.push({ g, psi, q, gy, e });
    maxPsi = Math.max(maxPsi, psi);
    maxQ = Math.max(maxQ, q);
    sumGy += gy;
  }
  if (hz.length === 0) return { death: 0, injury: 0, psi: 0, q: 0, gy: 0 };
  for (const c of CLASSES) {
    const w = mix[c];
    if (w <= 0) continue;
    let survive = 1;
    let unhurt = 1;
    for (const h of hz) {
      if (Math.hypot(h.g, h.e.hobM) < h.e.fireballM && h.e.rings[0].radiusM > 0) {
        survive = 0;
        unhurt = 0;
        break;
      }
      const b = BLAST[c];
      const bd = probit(h.psi, b.d50, b.ds);
      const bi = Math.max(probit(h.psi, b.i50, b.is), bd);
      const exposed = THERMAL_EXPOSED[c];
      const td = exposed * 0.9 * probit(h.q, h.e.burn.burn3 * 1.6, 0.3);
      const ti = Math.max(exposed * probit(h.q, h.e.burn.burn2, 0.3), td);
      let fd = 0;
      if (pop.firestorm && urban && h.q >= h.e.burn.ignite && h.psi < 30) fd = FIRE_ADD[c];
      survive *= (1 - bd) * (1 - td) * (1 - fd);
      unhurt *= (1 - bi) * (1 - ti);
    }
    const dose = sumGy / PROMPT_PF[c];
    const rd = probit(dose, ld50, 0.25);
    const ri = Math.max(probit(dose, 1, 0.35), rd);
    survive *= 1 - rd;
    unhurt *= 1 - ri;
    const d = 1 - survive;
    const hurt = Math.max(0, 1 - unhurt - d);
    death += w * d;
    injury += w * hurt;
  }
  return { death, injury, psi: maxPsi, q: maxQ, gy: sumGy };
}

/** Fallout mortality for a protracted dose (rad, outdoors free-field), per shelter mix. */
export function falloutRates(doseRad: number, pop: Population): CellRates {
  const mix = normMix(pop);
  const ld50 = (pop.care === "normale" ? 4.5 : 3.0) * 1.25; // protracted exposure is less effective
  let death = 0;
  let injury = 0;
  for (const c of CLASSES) {
    const gy = doseRad / 100 / FALLOUT_PF[c];
    const d = probit(gy, ld50, 0.3);
    const i = Math.max(0, probit(gy, 1, 0.35) - d);
    death += mix[c] * d;
    injury += mix[c] * i;
  }
  return { death, injury };
}

export type AffectedCity = {
  name: string;
  country: string;
  pop: number;
  distKm: number;
  deaths: number;
  injuries: number;
  falloutDeaths: number;
  maxPsi: number;
  falloutRad: number;
  lat: number;
  lon: number;
};

export type HarmGrid = {
  south: number;
  west: number;
  north: number;
  east: number;
  nx: number;
  ny: number;
  /** deaths per km² */
  deathDensity: Float32Array;
};

export type Harm = {
  deaths: number;
  injuries: number;
  exposed: number;
  displaced: number;
  falloutDeaths: number;
  falloutSick: number;
  evacuate: number;
  band: [number, number];
  urbanBurnKm2: number;
  sootTg: number;
  firestormLikely: boolean;
  bands: { label: string; people: number; deaths: number }[];
  doseBands: { label: string; people: number }[];
  cities: AffectedCity[];
  grid: HarmGrid | null;
  /** Day and night density around a centre near the bursts; only for a daytime population. */
  day: DayProfile | null;
  /** Only on real terrain. */
  relief: {
    /** People close enough to be burned on flat ground, and how many of them the terrain hides from the fireball. */
    inReach: number;
    hidden: number;
    /** Same scenario on flat ground; filled in by the worker. */
    flatDeaths?: number;
    flatInjuries?: number;
  } | null;
  ms: number;
};

function cityDensity(pop: number) {
  return pop > 5_000_000 ? 8000 : pop > 1_000_000 ? 5500 : pop > 200_000 ? 3500 : 2200;
}

type CityShape = { idx: number; lat: number; lon: number; pop: number; radiusM: number; dens: (r: number) => number; /** Outer edges of rings whose population is known one by one, m. */ rings?: number[] };

export function cityShape(c: City, idx: number, model: Population["model"], scale: number): CityShape {
  const P = c[4] * scale;
  const cat = c[5];
  const base = cityDensity(cat);
  if (model === "disc") {
    const radiusM = Math.sqrt(cat / base / Math.PI) * 1000;
    const rho = P / (Math.PI * (radiusM / 1000) ** 2);
    return { idx, lat: c[2], lon: c[3], pop: P, radiusM, dens: (r) => (r <= radiusM ? rho : 0) };
  }
  // Clark: ρ0 three times the mean disc density, truncated at 4b, renormalised.
  const rho0 = base * 3;
  const bKm = Math.sqrt(cat / (2 * Math.PI * rho0));
  const cut = 4 * bKm;
  const norm = 1 - Math.exp(-4) * (1 + 4);
  const k = P / (2 * Math.PI * rho0 * bKm * bKm * norm);
  return { idx, lat: c[2], lon: c[3], pop: P, radiusM: cut * 1000, dens: (r) => (r <= cut * 1000 ? k * rho0 * Math.exp(-r / 1000 / bKm) : 0) };
}

/** Historical population as a shape with one density per ring. */
function historicShape(id: string, idx: number, scale: number): CityShape {
  const h = HISTORIC[id];
  let inner = 0;
  const rings = h.zones.map((z) => {
    const rho = (z.people * scale) / (Math.PI * (z.toKm ** 2 - inner ** 2));
    inner = z.toKm;
    return { to: z.toKm * 1000, rho };
  });
  return {
    idx, lat: h.lat, lon: h.lon, pop: h.zones.reduce((a, z) => a + z.people, 0) * scale, radiusM: inner * 1000,
    dens: (r) => rings.find((x) => r <= x.to)?.rho ?? 0,
    rings: rings.map((x) => x.to),
  };
}

/**
 * The same city on the ground that can be lived on: where part of it is water or steep slopes it reaches
 * farther out instead of growing denser. Known rings stay where they are.
 */
function spread(sh: CityShape, livable: (la: number, lo: number) => number): CityShape {
  if (sh.rings) return sh;
  const far = 2.5;
  const n = 60;
  const step = (sh.radiusM * far) / n;
  const cos = Math.max(0.2, Math.cos((sh.lat * Math.PI) / 180));
  const share = Array.from({ length: n }, (_, i) => {
    const r = (i + 0.5) * step;
    let w = 0;
    for (let a = 0; a < 24; a++) w += livable(sh.lat + (r * Math.cos((a * Math.PI) / 12)) / 111_320, sh.lon + (r * Math.sin((a * Math.PI) / 12)) / (111_320 * cos));
    return w / 24;
  });
  if (share.every((w) => w > 0.98)) return sh;
  const people = (k: number, use: (i: number) => number) => share.reduce((s, _, i) => s + 2 * Math.PI * (i + 0.5) * (step / 1000) ** 2 * sh.dens(((i + 0.5) * step) / k) * use(i), 0);
  const want = people(1, () => 1);
  const held = (k: number) => people(k, (i) => share[i]);
  let lo = 1;
  let hi = far;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (held(mid) < want) lo = mid;
    else hi = mid;
  }
  // Hardly any good ground around: the city does live on slopes, so let it be a little denser too.
  const denser = Math.min(3, Math.max(1, want / Math.max(held(hi), 1e-9)));
  return { ...sh, radiusM: sh.radiusM * hi, dens: (r) => denser * sh.dens(r / hi) };
}

/** Bounding box; longitudes are continuous with `ref`, so it also works across the 180° meridian. */
function bboxOf(effects: Effects[], ref: number, extraKm: (e: Effects) => number) {
  let s = 90,
    n = -90,
    w = Infinity,
    ea = -Infinity;
  for (const e of effects) {
    const rKm = extraKm(e);
    const dLat = rKm / 111.32;
    const dLon = rKm / (111.32 * Math.max(0.2, Math.cos((e.det.lat * Math.PI) / 180)));
    s = Math.min(s, e.det.lat - dLat);
    n = Math.max(n, e.det.lat + dLat);
    const lon = wrapLon(e.det.lon, ref);
    w = Math.min(w, lon - dLon);
    ea = Math.max(ea, lon + dLon);
  }
  return { s, n, w, e: ea };
}

export function estimateHarm(
  effects: Effects[],
  cities: City[],
  pop: Population,
  windowH: [number, number],
  isLand: (lat: number, lon: number) => boolean = () => true,
): Harm {
  const t0 = performance.now();
  const empty: Harm = {
    deaths: 0, injuries: 0, exposed: 0, displaced: 0, falloutDeaths: 0, falloutSick: 0, evacuate: 0,
    band: [0, 0], urbanBurnKm2: 0, sootTg: 0, firestormLikely: false, bands: [], doseBands: [], cities: [], grid: null, day: null, relief: null, ms: 0,
  };
  if (effects.length === 0) return empty;

  // ---------- immediate effects grid ----------
  const ref = effects[0].det.lon;
  const bb = bboxOf(effects, ref, (e) => e.outerM / 1000 * 1.05);
  const midLat = (bb.s + bb.n) / 2;
  const cosLat = Math.max(0.2, Math.cos((midLat * Math.PI) / 180));
  const widthKm = (bb.e - bb.w) * 111.32 * cosLat;
  const heightKm = (bb.n - bb.s) * 111.32;
  const N = 200;
  const cellKm = Math.max(widthKm, heightKm) / N;
  const nx = Math.max(8, Math.ceil(widthKm / cellKm));
  const ny = Math.max(8, Math.ceil(heightKm / cellKm));
  const dLat = (bb.n - bb.s) / ny;
  const dLon = (bb.e - bb.w) / nx;
  const cellArea = (dLat * 111.32) * (dLon * 111.32 * cosLat); // km²

  const popGrid = new Float32Array(nx * ny);
  const urban = new Uint8Array(nx * ny);
  const owners: Map<number, { city: number; people: number }[]> = new Map();

  // candidate cities (incl. fallout reach for the city list)
  const reach = Math.max(...effects.map((e) => Math.max(e.outerM / 1000, e.harmReachKm))) + 30;
  const past = pop.historic ? HISTORIC[pop.historic] : undefined;
  const shapes: CityShape[] = [];
  for (let i = 0; i < cities.length; i++) {
    const c = cities[i];
    if (past && Math.abs(c[2] - past.lat) < 1 && haversineM(past.lat, past.lon, c[2], c[3]) < past.replaceKm * 1000) continue;
    let near = false;
    for (const e of effects) {
      if (Math.abs(c[2] - e.det.lat) > reach / 111 + 0.5) continue;
      if (haversineM(e.det.lat, e.det.lon, c[2], c[3]) < reach * 1000) {
        near = true;
        break;
      }
    }
    if (near) {
      const sh = cityShape(c, i, pop.model, pop.scale);
      sh.lon = wrapLon(sh.lon, ref);
      shapes.push(sh);
    }
  }
  if (past && pop.historic) {
    const sh = historicShape(pop.historic, cities.length, pop.scale);
    sh.lon = wrapLon(sh.lon, ref);
    shapes.push(sh);
  }
  /** Catalogue entry for a shape index; the historical population comes after the last city. */
  const entry = (idx: number): City =>
    idx < cities.length ? cities[idx] : [past!.label, "JP", past!.lat, past!.lon, 0, past!.zones.reduce((a, z) => a + z.people, 0)];

  // By day people move towards the centres. The census of 1945 is by residence only, so it stays as it is.
  const places: Place[] = [];
  if (pop.when === "giorno" && !past)
    for (let i = 0; i < cities.length; i++) {
      const c = cities[i];
      if (!effects.some((e) => Math.abs(c[2] - e.det.lat) < (reach + 90) / 111 && haversineM(e.det.lat, e.det.lon, c[2], c[3]) < (reach + 90) * 1000)) continue;
      const sh = cityShape(c, i, pop.model, pop.scale);
      places.push({ name: c[0], rank: c[5], lat: sh.lat, lon: sh.lon, pop: sh.pop, radiusM: sh.radiusM, dens: sh.dens });
    }
  const hubs = places.length ? dayHubs(places) : [];
  const present = hubs.length ? new Float32Array(nx * ny) : null;
  /** People present in a cell for each resident. */
  const inCell = (k: number, la: number, lo: number) => (present ? (present[k] ||= dayFactor(hubs, la, lo)) : 1);

  const shields = effects.flatMap((e) => e.shield ?? []);
  /** Share of a cell people can live on; 1 where the terrain is unknown. */
  const livable = (la: number, lo: number) => {
    for (const s of shields) {
      const w = habitable(s.terrain, la, wrapLon(lo, s.terrain.lon), Math.max(60, cellKm * 500));
      if (w !== null) return w;
    }
    return 1;
  };

  const inGrid = (lat: number, lon: number) => lat >= bb.s && lat < bb.n && lon >= bb.w && lon < bb.e;
  for (const flat of shapes) {
    const sh = shields.length ? spread(flat, livable) : flat;
    const rLat = sh.radiusM / 111_320;
    const rLon = rLat / Math.max(0.2, Math.cos((sh.lat * Math.PI) / 180));
    if (sh.lat + rLat < bb.s || sh.lat - rLat > bb.n || sh.lon + rLon < bb.w || sh.lon - rLon > bb.e) continue;
    if (sh.radiusM / 1000 < cellKm * 0.7) {
      if (!inGrid(sh.lat, sh.lon)) continue;
      const ix = Math.floor((sh.lon - bb.w) / dLon);
      const iy = Math.floor((sh.lat - bb.s) / dLat);
      const k = iy * nx + ix;
      const people = sh.pop * inCell(k, sh.lat, sh.lon);
      popGrid[k] += people;
      urban[k] = 1;
      pushOwner(owners, k, sh.idx, people);
      continue;
    }
    const x0 = Math.max(0, Math.floor((sh.lon - rLon - bb.w) / dLon));
    const x1 = Math.min(nx - 1, Math.floor((sh.lon + rLon - bb.w) / dLon));
    const y0 = Math.max(0, Math.floor((sh.lat - rLat - bb.s) / dLat));
    const y1 = Math.min(ny - 1, Math.floor((sh.lat + rLat - bb.s) / dLat));
    /** Cell, people, share of livable ground, ring: only for rings whose population is known one by one. */
    const cells: [number, number, number, number][] = [];
    const all = new Float64Array(sh.rings?.length ?? 0);
    const fit = new Float64Array(all.length);
    for (let iy = y0; iy <= y1; iy++) {
      const la = bb.s + (iy + 0.5) * dLat;
      for (let ix = x0; ix <= x1; ix++) {
        const lo = bb.w + (ix + 0.5) * dLon;
        const dy = (la - sh.lat) * 111_320;
        const dx = (lo - sh.lon) * 111_320 * Math.cos((sh.lat * Math.PI) / 180);
        const r = Math.hypot(dx, dy);
        const d = sh.dens(r);
        if (d <= 0) continue;
        const k = iy * nx + ix;
        const w = shields.length ? livable(la, lo) : 1;
        const people = d * cellArea * inCell(k, la, lo);
        if (d > 1500 && w > 0.1) urban[k] = 1;
        if (sh.rings && shields.length) {
          const ring = sh.rings.findIndex((to) => r <= to);
          all[ring] += people;
          fit[ring] += people * w;
          cells.push([k, people, w, ring]);
        } else if (w > 0) {
          popGrid[k] += people * w;
          pushOwner(owners, k, sh.idx, people * w);
        }
      }
    }
    for (const [k, people, w, ring] of cells) {
      const f = fit[ring] >= 0.2 * all[ring] ? (w * all[ring]) / fit[ring] : 1;
      if (f <= 0) continue;
      popGrid[k] += people * f;
      pushOwner(owners, k, sh.idx, people * f);
    }
  }

  const ruralCell = pop.rural * pop.scale * cellArea;
  const deathDensity = new Float32Array(nx * ny);
  const cityAgg = new Map<number, { deaths: number; injuries: number; maxPsi: number; fallDeaths: number; rad: number }>();
  const psiEdges = [20, 10, 5, 2, 1];
  const bandPeople = new Float64Array(psiEdges.length + 1);
  const bandDeaths = new Float64Array(psiEdges.length + 1);
  let deaths = 0;
  let injuries = 0;
  let exposed = 0;
  let displaced = 0;
  let burnM2 = 0;
  let inReach = 0;
  let hidden = 0;

  for (let iy = 0; iy < ny; iy++) {
    const la = bb.s + (iy + 0.5) * dLat;
    for (let ix = 0; ix < nx; ix++) {
      const k = iy * nx + ix;
      const lo = bb.w + (ix + 0.5) * dLon;
      const people = popGrid[k] + (urban[k] || ruralCell <= 0 || !isLand(la, lo) ? 0 : ruralCell);
      const r = immediateRates(effects, la, lo, urban[k] === 1, pop);
      if (urban[k] && r.q > 0 && effects.some((e) => r.q >= e.burn.ignite)) burnM2 += cellArea * 1e6;
      if (shields.length && people > 0) {
        const near = effects.filter((e) => e.lut.q(fastDist(e.det.lat, e.det.lon, la, lo)) >= e.burn.burn1);
        if (near.length) {
          inReach += people;
          if (near.every((e) => e.shield && e.shield.at(la, lo).seen < 0.5)) hidden += people;
        }
      }
      if (people <= 0 || (r.death <= 0 && r.injury <= 0 && r.psi < 1)) continue;
      const d = people * r.death;
      const inj = people * r.injury;
      deaths += d;
      injuries += inj;
      exposed += people;
      if (r.psi >= 2) displaced += people - d;
      deathDensity[k] = d / cellArea;
      let b = psiEdges.findIndex((edge) => r.psi >= edge);
      if (b < 0) b = psiEdges.length;
      bandPeople[b] += people;
      bandDeaths[b] += d;
      const own = owners.get(k);
      if (own) {
        const tot = popGrid[k] || 1;
        for (const o of own) {
          const a = cityAgg.get(o.city) ?? { deaths: 0, injuries: 0, maxPsi: 0, fallDeaths: 0, rad: 0 };
          a.deaths += (o.people / tot) * d;
          a.injuries += (o.people / tot) * inj;
          a.maxPsi = Math.max(a.maxPsi, r.psi);
          cityAgg.set(o.city, a);
        }
      }
    }
  }

  // ---------- fallout grid ----------
  let falloutDeaths = 0;
  let falloutSick = 0;
  let evacuate = 0;
  const doseEdges = [1000, 400, 100, 25];
  const doseBandPeople = new Float64Array(doseEdges.length);
  const active = effects.filter((e) => e.plume.active);
  if (active.length > 0) {
    const [t1, t2] = windowH;
    const totalDose = (la: number, lo: number) => {
      let d = 0;
      for (const e of active) d += falloutAt(e.plume, la, lo, t1, t2).dose;
      return d;
    };
    // Cities: evaluated individually (centre plus a ring of six points), so a narrow plume is never missed.
    const cityPoints = new Set<number>();
    for (const sh of shapes) {
      const rr = Math.min(sh.radiusM * 0.6, 8000);
      let dose = totalDose(sh.lat, sh.lon) * 0.4;
      for (let j = 0; j < 6; j++) {
        const ang = (j * Math.PI) / 3;
        const la = sh.lat + (Math.sin(ang) * rr) / 111_320;
        const lo = sh.lon + (Math.cos(ang) * rr) / (111_320 * Math.cos((sh.lat * Math.PI) / 180));
        dose += totalDose(la, lo) * 0.1;
      }
      if (dose < 1) continue;
      cityPoints.add(sh.idx);
      const imm = immediateRates(effects, sh.lat, sh.lon, true, pop);
      const there = hubs.length ? samples(sh, 6, 6).reduce((a, [la, lo, w]) => a + w * dayFactor(hubs, la, lo), 0) : sh.pop;
      const survivors = there * (1 - imm.death);
      const fr = falloutRates(dose, pop);
      const a = cityAgg.get(sh.idx) ?? { deaths: 0, injuries: 0, maxPsi: 0, fallDeaths: 0, rad: 0 };
      a.rad = dose;
      a.fallDeaths = survivors * fr.death;
      cityAgg.set(sh.idx, a);
      if (dose < 10) continue;
      falloutDeaths += survivors * fr.death;
      falloutSick += survivors * fr.injury;
      if (dose >= 100) evacuate += survivors;
      for (let b = 0; b < doseEdges.length; b++) {
        if (dose >= doseEdges[b]) {
          doseBandPeople[b] += survivors;
          break;
        }
      }
    }
    // Rural background: integrate in each plume's own frame (x downwind, y crosswind), or ray by ray for a fan.
    const rural = pop.rural * pop.scale;
    if (rural > 0) {
      const countryside = (e: Effects, la: number, lo: number, km2: number) => {
        const pl = e.plume;
        if (!isLand(la, lo)) return;
        const own = falloutAt(pl, la, lo, t1, t2).dose;
        if (own < 5) return;
        const dose = active.length > 1 ? totalDose(la, lo) : own;
        if (dose < 10) return;
        const weight = own / dose; // avoids double counting where plumes overlap
        const people = rural * km2 * weight;
        const imm = immediateRates(effects, la, lo, false, pop);
        const survivors = people * (1 - imm.death);
        const fr = falloutRates(dose, pop);
        falloutDeaths += survivors * fr.death;
        falloutSick += survivors * fr.injury;
        if (dose >= 100) evacuate += survivors;
        for (let b = 0; b < doseEdges.length; b++) {
          if (dose >= doseEdges[b]) {
            doseBandPeople[b] += survivors;
            break;
          }
        }
      };
      for (const e of active) {
        const pl = e.plume;
        if (pl.fan) {
          for (const c of fanCells(pl, 10, t1, t2)) countryside(e, c.lat, c.lon, c.km2);
          continue;
        }
        const x0 = -pl.gz[pl.gz.length - 1];
        const span = e.harmReachKm - x0;
        const nX = 140;
        const nY = 24;
        let xPrev = x0;
        for (let i = 1; i <= nX; i++) {
          const x = x0 + span * Math.pow(i / nX, 1.8);
          const dx = x - xPrev;
          const xm = (x + xPrev) / 2;
          xPrev = x;
          const half = halfWidthFor(pl, xm, 10, "dose", t1, t2);
          if (half <= 0) continue;
          const dy = (2 * half) / nY;
          for (let j = 0; j < nY; j++) {
            const ym = -half + (j + 0.5) * dy;
            const [la, lo] = plumeToLatLon(pl, xm, ym);
            countryside(e, la, lo, dx * dy);
          }
        }
      }
    }
  }

  const affected: AffectedCity[] = [];
  for (const [idx, a] of cityAgg) {
    const c = entry(idx);
    if (a.deaths + a.injuries < 5 && a.rad < 10 && a.maxPsi < 1) continue;
    const dist = Math.min(...effects.map((e) => haversineM(e.det.lat, e.det.lon, c[2], c[3])));
    affected.push({
      name: c[0], country: c[1], pop: c[5] * pop.scale, distKm: dist / 1000, deaths: a.deaths, injuries: a.injuries,
      falloutDeaths: a.fallDeaths, maxPsi: a.maxPsi, falloutRad: a.rad, lat: c[2], lon: c[3],
    });
  }
  affected.sort((x, y) => y.deaths + y.falloutDeaths + y.injuries * 0.3 - (x.deaths + x.falloutDeaths + x.injuries * 0.3));

  const urbanBurnKm2 = burnM2 / 1e6;
  const firestormLikely = pop.firestorm && urbanBurnKm2 > 4 && effects.some((e) => e.yieldKt >= 10);
  // ≈ 0.011 Tg of soot per 13 km² Hiroshima-like firestorm area (Toon et al. 2007 order of magnitude)
  const sootTg = urbanBurnKm2 > 0.2 ? 0.011 * (urbanBurnKm2 / 13) * (firestormLikely ? 1 : 0.25) : 0;

  const labels = ["oltre 20 psi", "10–20 psi", "5–10 psi", "2–5 psi", "1–2 psi", "sotto 1 psi"];
  const doseLabels = ["oltre 1000 rad", "400–1000 rad", "100–400 rad", "25–100 rad"];
  return {
    deaths,
    injuries,
    exposed,
    displaced,
    falloutDeaths,
    falloutSick,
    evacuate,
    band: [(deaths + falloutDeaths) * 0.4, (deaths + falloutDeaths) * 2.5],
    urbanBurnKm2,
    sootTg,
    firestormLikely,
    bands: labels.map((label, i) => ({ label, people: bandPeople[i], deaths: bandDeaths[i] })),
    doseBands: doseLabels.map((label, i) => ({ label, people: doseBandPeople[i] })),
    cities: affected.slice(0, 40),
    grid: { south: bb.s, west: bb.w, north: bb.n, east: bb.e, nx, ny, deathDensity },
    day: hubs.length ? ([...effects.map((e) => e.det), hubs[0]].map((p) => dayProfile(hubs, places, p.lat, p.lon)).find(Boolean) ?? null) : null,
    relief: shields.length ? { inReach, hidden } : null,
    ms: performance.now() - t0,
  };
}

function pushOwner(m: Map<number, { city: number; people: number }[]>, k: number, city: number, people: number) {
  const list = m.get(k);
  if (list) list.push({ city, people });
  else m.set(k, [{ city, people }]);
}
