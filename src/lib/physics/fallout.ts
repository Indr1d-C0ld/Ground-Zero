/**
 * Local fallout — idealised contours of Glasstone & Dolan (1977), Table 9.93.
 *
 * For a contact surface burst of W kilotons in a 15 mph effective wind the manual gives, for eight
 * unit-time (H+1) reference dose rates, the downwind length, the maximum width and the width at
 * ground zero, each as a·W^n. Those numbers are the model: contours are drawn from them, and the
 * dose rate at a point is the level of the contour that passes through it.
 *
 *  - contour dimensions depend on the total yield, dose rates scale with the fission fraction (§9.94);
 *  - downwind lengths scale with the wind by F = 1 + (v−15)/60 above 15 mph, 1 + (v−15)/30 below (§9.97);
 *  - fallout arrives after (x − cloud radius) / v (worked example at §9.98);
 *  - rates decay as t^-1.2, so the dose between t_a and t_b hours is 5·R₁·(t_a^-0.2 − t_b^-0.2);
 *  - the manual gives rates over a perfectly smooth plane; real level ground hides part of the radiation (GROUND, §9.95):
 *    the caller applies it through the strength of the plume;
 *  - rates above 10 000 rad/h at H+1 are not observed except at isolated spots (§9.94): capped there.
 *
 * With winds aloft the cloud is cut into slices (wind.ts, falloutLayers): each one draws the same contours along
 * its own mean wind, weighted by the activity it holds, and the rates add up. Where the wind does not turn the
 * sum is the table again; where it turns the pattern becomes wider and shorter, as §9.99 describes.
 *
 * It is a teaching device, not a dispersion forecast: the winds do not change in time or along the way, flat ground.
 */
import type { FalloutLayer } from "@/lib/physics/wind";
import { cloudDims, destination, EARTH_R, haversineM, wrapLon } from "@/lib/physics/core";

const MI = 1.609344;
const LEVELS = [3000, 1000, 300, 100, 30, 10, 3, 1];
/** Coefficients in statute miles: length a·W^0.45, maximum width b·W^n, ground-zero width c·W^m. */
const LENGTH = [0.95, 1.8, 4.5, 8.9, 16, 24, 30, 40];
const WIDTH: [number, number][] = [[0.0076, 0.86], [0.036, 0.76], [0.13, 0.66], [0.38, 0.6], [0.76, 0.56], [1.4, 0.53], [2.2, 0.5], [3.3, 0.48]];
const GZ_WIDTH: [number, number][] = [[0.026, 0.58], [0.06, 0.57], [0.2, 0.48], [0.39, 0.42], [0.53, 0.41], [0.68, 0.41], [0.89, 0.41], [1.5, 0.41]];

export const MAX_RATE = 10_000;
/** What is left of the ideal smooth-plane rate over ordinary level ground, §9.95 (0.5–0.6 on rough, hilly ground). */
export const GROUND = 0.7;
const LN_MAX = Math.log(MAX_RATE);
const LN_MIN = Math.log(0.01);
const N = 96;

export type Plume = {
  active: boolean;
  lat: number;
  lon: number;
  downwindDeg: number;
  totalKt: number;
  windMs: number;
  rain: boolean;
  /** Factor applied to the all-fission contact-burst rates: fission fraction × share deposited locally × ground roughness. */
  strength: number;
  cloudRadiusKm: number;
  /** Contour geometry (km) sampled from the highest to the lowest rate: length, half width, half width at ground zero. */
  len: Float64Array;
  half: Float64Array;
  gz: Float64Array;
  /** Slices of the cloud with their own wind; null = one effective wind. */
  fan: Fan | null;
};

export type PlumeInput = Pick<Plume, "active" | "lat" | "lon" | "downwindDeg" | "totalKt" | "windMs" | "rain" | "strength"> & { layers?: FalloutLayer[] };

type Slice = { cos: number; sin: number; deg: number; windMs: number; share: number; /** wind factor of §9.97 */ F: number };
type Shape = { len: Float64Array; half: Float64Array; gz: Float64Array };
/** shape = contours at 15 mph, which every slice stretches by its own wind factor. */
type Fan = { slices: Slice[]; shape: Shape };

/** Wind factor for downwind distances, §9.97. */
export function windFactor(windMs: number): number {
  const v = windMs * 2.23694;
  return v >= 15 ? 1 + (v - 15) / 60 : 1 + (v - 15) / 30;
}

/** Nested contours (km) from the highest to the lowest rate, at n levels. */
function contourShape(W: number, F: number, n: number): Shape {
  const lnL = LEVELS.map(Math.log);
  // log-log interpolation between tabulated rates, extended with the end slopes
  const at = (vals: number[], ln: number) => {
    let i = 0;
    while (i < lnL.length - 2 && ln < lnL[i + 1]) i++;
    const f = (ln - lnL[i]) / (lnL[i + 1] - lnL[i]);
    return Math.exp(vals[i] + f * (vals[i + 1] - vals[i]));
  };
  const len = LENGTH.map((a) => Math.log(a * MI * W ** 0.45 * F));
  const gz = GZ_WIDTH.map(([c, m]) => Math.log((c * MI * W ** m) / 2));
  const half = WIDTH.map(([b, k], i) => Math.max(Math.log((b * MI * W ** k) / 2), gz[i]));
  const out = { len: new Float64Array(n), half: new Float64Array(n), gz: new Float64Array(n) };
  for (let i = 0; i < n; i++) {
    const ln = LN_MAX + ((LN_MIN - LN_MAX) * i) / (n - 1);
    out.len[i] = at(len, ln);
    out.gz[i] = at(gz, ln);
    out.half[i] = Math.max(at(half, ln), out.gz[i]);
    if (i > 0) {
      // contours must nest
      out.len[i] = Math.max(out.len[i], out.len[i - 1]);
      out.half[i] = Math.max(out.half[i], out.half[i - 1]);
      out.gz[i] = Math.max(out.gz[i], out.gz[i - 1]);
    }
  }
  return out;
}

export function makePlume(p: PlumeInput): Plume {
  const W = Math.max(p.totalKt, 0.001);
  const windMs = Math.max(p.windMs, 0.5);
  // Rain scavenges the cloud early: same activity on a shorter footprint.
  const squeeze = p.rain ? 0.6 : 1;
  const out = contourShape(W, windFactor(windMs) * squeeze, N);
  const { layers, ...rest } = p;
  const pl: Plume = { ...rest, windMs, strength: p.strength / squeeze, cloudRadiusKm: cloudDims(W).radiusM / 1000, ...out, fan: null };
  if (layers && layers.length > 1)
    pl.fan = {
      shape: contourShape(W, squeeze, NF),
      slices: layers.map((l) => {
        const a = (l.downwindDeg * Math.PI) / 180;
        const ms = Math.max(l.ms, 0.5);
        return { cos: Math.cos(a), sin: Math.sin(a), deg: l.downwindDeg, windMs: ms, share: l.share, F: windFactor(ms) };
      }),
    };
  return pl;
}

/* ------------------------------------------------------------------ slices */

/** Levels kept for the slices: close enough to read a rate without refining inside the cell. */
const NF = 256;
const LN_STEP = (LN_MIN - LN_MAX) / (NF - 1);

/** sin(πu) for u in [0, 0.5], tabulated for the slices. */
const SIN = Float64Array.from({ length: 514 }, (_, i) => Math.sin((Math.PI * i) / 1024));
function quickProfile(x: number, d: number, m: number, g: number): number {
  if (x < 0 || x > d || 2 * x > d) return profile(x, d, m, g);
  const f = (1024 * x) / d;
  const i = f | 0;
  return g + (m - g) * (SIN[i] + (SIN[i + 1] - SIN[i]) * (f - i));
}

/** H+1 rate of the all-fission plume at 15 mph; the same reading as rateAt, made light because a fan asks for dozens per point. */
function shapeRate({ len, half, gz }: Shape, x: number, y: number): number {
  const ay = Math.abs(y);
  let lo = 0;
  let hi = NF - 1;
  if (ay > half[hi] || x > len[hi]) return 0;
  let wHi = quickProfile(x, len[hi], half[hi], gz[hi]);
  if (wHi < ay) return 0;
  let wLo = quickProfile(x, len[0], half[0], gz[0]);
  if (wLo >= ay) return MAX_RATE;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    const w = quickProfile(x, len[mid], half[mid], gz[mid]);
    if (w >= ay) {
      hi = mid;
      wHi = w;
    } else {
      lo = mid;
      wLo = w;
    }
  }
  let f: number;
  if (wLo >= 0) f = (ay - wLo) / (wHi - wLo);
  else {
    // beyond the tip of the inner contour: its end moves with the level, and near it the width opens like a square root
    const tip = x < 0 ? (-x - gz[lo]) / (gz[hi] - gz[lo]) : (x - len[lo]) / (len[hi] - len[lo]);
    f = tip + (1 - tip) * (wHi > 0 ? (ay / wHi) ** 2 : 1);
  }
  return Math.exp(LN_MAX + LN_STEP * (lo + f));
}

/** Rate, dose and arrival at a distance (km) and a bearing (given as cosine and sine), summed over the slices. */
function fanAt(pl: Plume, d: number, cos: number, sin: number, t1: number, t2: number): { rateH1: number; dose: number; arrivalH: number } {
  const { slices, shape } = pl.fan!;
  let rate = 0;
  let dose = 0;
  let first = Infinity;
  const end = t2 ** -0.2;
  for (const s of slices) {
    const x = d * (cos * s.cos + sin * s.sin);
    const y = d * (sin * s.cos - cos * s.sin);
    const r = shapeRate(shape, x > 0 ? x / s.F : x, y) * s.share * pl.strength;
    if (r <= 0) continue;
    const ta = Math.max(0.25, (x - pl.cloudRadiusKm) / (s.windMs * 3.6));
    rate += r;
    const from = ta > t1 ? ta : Math.max(t1, 0.05); // windowFactor, with its constant part taken out
    if (from < t2) dose += r * 5 * (from ** -0.2 - end);
    // traces from a far corner of the fan do not count as arrival
    if (ta < first && r > 0.01 * pl.strength) first = ta;
  }
  return { rateH1: rate, dose, arrivalH: rate > 0 && first === Infinity ? arrivalH(pl, d) : first };
}

/** Bearings (degrees) worth sampling: close together where the slices point, sparse elsewhere. */
function fanBearings(pl: Plume): number[] {
  const i100 = Math.round(indexOf(100));
  const gap = Math.min(1.2, Math.max(0.4, ((pl.half[i100] / pl.len[i100]) * 57.3) / 3));
  const all: number[] = [];
  for (let a = 0; a < 360; a += 5) all.push(a);
  for (const s of pl.fan!.slices) for (let k = -14; k <= 14; k++) all.push((s.deg + Math.sign(k) * gap * Math.abs(k) ** 1.25 + 360) % 360);
  all.sort((a, b) => a - b);
  const out: number[] = [];
  for (const a of all) if (!out.length || a - out[out.length - 1] >= gap * 0.8) out.push(a);
  return out;
}

const NR = 30;
type Rays = { key: string; bearings: number[]; r: Float64Array; rate: Float64Array; dose: Float64Array; arrival: Float64Array; radii: Map<string, { deg: number; km: number }[]> };
const rayCache = new WeakMap<Fan, Rays>();

/** Rate and dose along every bearing at a few distances: brackets for the contours of all the levels. */
function fanRays(pl: Plume, t1: number, t2: number): Rays {
  const fan = pl.fan!;
  const key = `${t1}|${t2}`;
  const hit = rayCache.get(fan);
  if (hit?.key === key) return hit;
  const bearings = fanBearings(pl);
  const near = pl.gz[0] * 0.3;
  const far = fan.shape.len[NF - 1] * Math.max(...fan.slices.map((s) => s.F));
  const r = Float64Array.from({ length: NR }, (_, i) => near * (far / near) ** (i / (NR - 1)));
  const rate = new Float64Array(bearings.length * NR);
  const dose = new Float64Array(bearings.length * NR);
  const arrival = new Float64Array(bearings.length * NR).fill(Infinity);
  bearings.forEach((deg, b) => {
    const c = Math.cos((deg * Math.PI) / 180);
    const s = Math.sin((deg * Math.PI) / 180);
    for (let i = 0; i < NR; i++) {
      const f = fanAt(pl, r[i], c, s, t1, t2);
      rate[b * NR + i] = f.rateH1;
      dose[b * NR + i] = f.dose;
      arrival[b * NR + i] = f.arrivalH;
      if (f.rateH1 <= 0) break;
    }
  });
  const rays: Rays = { key, bearings, r, rate, dose, arrival, radii: new Map() };
  rayCache.set(fan, rays);
  return rays;
}

/**
 * Distance (km) of a level along each bearing. Along a ray from ground zero every slice can only decrease,
 * and so does their sum: each bearing meets a contour once, however the wind turns.
 */
export function fanRadii(pl: Plume, level: number, mode: "rate" | "dose", t1: number, t2: number): { deg: number; km: number }[] {
  const { bearings, r, rate, dose, radii } = fanRays(pl, t1, t2);
  const known = radii.get(`${mode}|${level}`);
  if (known) return known;
  const grid = mode === "rate" ? rate : dose;
  const out = bearings.map((deg, b) => {
    let i = 0;
    while (i < NR && grid[b * NR + i] >= level) i++;
    if (i === NR) return { deg, km: r[NR - 1] };
    const c = Math.cos((deg * Math.PI) / 180);
    const s = Math.sin((deg * Math.PI) / 180);
    const at = (d: number) => {
      const f = fanAt(pl, d, c, s, t1, t2);
      return mode === "rate" ? f.rateH1 : f.dose;
    };
    if (i === 0 && at(r[0] * 1e-2) < level) return { deg, km: 0 };
    let lo = Math.log(i ? r[i - 1] : r[0] * 1e-2);
    let hi = Math.log(r[i]);
    let vLo = i ? grid[b * NR + i - 1] : at(r[0] * 1e-2);
    let vHi = grid[b * NR + i];
    // rates fall like a power of the distance: aim there, but keep a margin from both ends of the bracket
    const aim = () => lo + (hi - lo) * (vHi > 0 && vLo > vHi ? Math.min(0.92, Math.max(0.08, Math.log(vLo / level) / Math.log(vLo / vHi))) : 0.5);
    for (let k = 0; k < 3; k++) {
      const mid = aim();
      const v = at(Math.exp(mid));
      if (v >= level) [lo, vLo] = [mid, v];
      else [hi, vHi] = [mid, v];
    }
    return { deg, km: Math.exp(aim()) };
  });
  radii.set(`${mode}|${level}`, out);
  return out;
}

/**
 * Quick reader of the whole field for pictures: rate or dose (0 = none) interpolated between the rays.
 * A picture asks for tens of thousands of points; numbers shown to the user come from falloutAt instead.
 */
export function fieldReader(pl: Plume, mode: "rate" | "dose", t1: number, t2: number): (lat: number, lon: number) => number {
  if (!pl.fan)
    return (lat, lon) => {
      const f = falloutAt(pl, lat, lon, t1, t2);
      return mode === "rate" ? f.rateH1 : f.dose;
    };
  const rays = fanRays(pl, t1, t2);
  const { bearings, r } = rays;
  const grid = (mode === "rate" ? rays.rate : rays.dose).map((v) => Math.log(Math.max(v, 1e-6)));
  const nB = bearings.length;
  // for every tenth of a degree, the ray that comes before
  const before = new Uint16Array(3601);
  for (let i = 0, b = nB - 1; i <= 3600; i++) {
    while (bearings[(b + 1) % nB] <= i / 10 && (b === nB - 1 ? i === 0 || bearings[0] > (i - 1) / 10 : true)) b = (b + 1) % nB;
    before[i] = b;
  }
  const l0 = Math.log(r[0]);
  const dl = (Math.log(r[NR - 1]) - l0) / (NR - 1);
  return (lat, lon) => {
    const [x, y] = plumeXY(pl, lat, lon);
    const u = Math.max(0, (Math.log(Math.hypot(x, y) + 1e-9) - l0) / dl);
    if (u >= NR - 1) return 0;
    const deg = ((Math.atan2(y, x) * 180) / Math.PI + pl.downwindDeg + 720) % 360;
    let b = before[(deg * 10) | 0];
    let next = (b + 1) % nB;
    if (next && bearings[next] < deg) {
      b = next;
      next = (b + 1) % nB;
    }
    const span = (bearings[next] - bearings[b] + 360) % 360 || 360;
    const f = Math.min(1, ((deg - bearings[b] + 360) % 360) / span);
    const i = u | 0;
    const g = u - i;
    const p = b * NR + i;
    const q = next * NR + i;
    return Math.exp((grid[p] + (grid[p + 1] - grid[p]) * g) * (1 - f) + (grid[q] + (grid[q + 1] - grid[q]) * g) * f);
  };
}

/** Bearing along which a level reaches farthest; the effective wind when there is a single one. */
export function hotBearing(pl: Plume, level = 10, t1 = 0, t2 = 168): number {
  if (!pl.fan || !pl.active) return pl.downwindDeg;
  const best = fanRadii(pl, level, "dose", t1, t2).reduce((a, b) => (b.km > a.km ? b : a));
  return best.km > 0 ? best.deg : pl.downwindDeg;
}

/** Small areas that tile the ground above a dose, for sums over the countryside: centre and km². */
export function fanCells(pl: Plume, level: number, t1: number, t2: number, nR = 36): { lat: number; lon: number; km2: number }[] {
  const rays = fanRadii(pl, level, "dose", t1, t2);
  const out: { lat: number; lon: number; km2: number }[] = [];
  rays.forEach(({ deg, km }, i) => {
    if (km <= 0) return;
    const before = rays[(i - 1 + rays.length) % rays.length].deg;
    const after = rays[(i + 1) % rays.length].deg;
    const width = ((((after - before + 360) % 360) / 2) * Math.PI) / 180;
    for (let k = 0; k < nR; k++) {
      const r0 = km * (k / nR) ** 1.8;
      const r1 = km * ((k + 1) / nR) ** 1.8;
      const [lat, lon] = destination(pl.lat, pl.lon, deg, ((r0 + r1) / 2) * 1000);
      out.push({ lat, lon: wrapLon(lon, pl.lon), km2: (width * (r1 * r1 - r0 * r0)) / 2 });
    }
  });
  return out;
}

/** Line reached by the fallout at a time: across the axis with one wind, along the fan with many. */
export function frontLine(pl: Plume, tH: number): [number, number][] {
  if (!pl.fan) {
    const x = Math.min(frontKm(pl, tH), pl.len[N - 1]);
    const half = Math.max(contourHalfWidthKm(pl, x, 1), 1);
    return [plumeToLatLon(pl, x, half), plumeToLatLon(pl, x, 0), plumeToLatLon(pl, x, -half)];
  }
  const { bearings, r, rate, arrival } = fanRays(pl, 0, 168);
  const degs = pl.fan.slices.map((x) => x.deg);
  const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  const used = bearings.filter((deg) => degs.some((d) => apart(d, deg) < 4));
  const reached = used.map((deg) => {
    const b = bearings.indexOf(deg);
    let i = 0;
    while (i < NR && rate[b * NR + i] >= 1 && arrival[b * NR + i] <= tH) i++;
    if (!i) return pl.cloudRadiusKm;
    // reached on the last ring before the hour, and as far as the next one allows
    const a0 = arrival[b * NR + i - 1];
    const a1 = i < NR && rate[b * NR + i] >= 1 ? arrival[b * NR + i] : a0;
    return Math.max(r[i - 1] + (a1 > a0 ? ((r[i] - r[i - 1]) * (tH - a0)) / (a1 - a0) : 0), pl.cloudRadiusKm);
  });
  // start after the widest gap, so that the line does not close across the back of the fan
  let cut = 0;
  let gap = -1;
  used.forEach((deg, i) => {
    const g = (deg - used[(i - 1 + used.length) % used.length] + 360) % 360;
    if (g > gap) [gap, cut] = [g, i];
  });
  const turned = <T>(a: T[]) => [...a.slice(cut), ...a.slice(0, cut)];
  let km = turned(reached);
  // the slices are a finite number: smooth the steps between one and the next
  for (let k = 0; k < 3; k++) km = km.map((v, i) => (km[Math.max(0, i - 2)] + km[Math.max(0, i - 1)] + v + km[Math.min(km.length - 1, i + 1)] + km[Math.min(km.length - 1, i + 2)]) / 5);
  return turned(used).map((deg, i) => {
    const [la, lo] = destination(pl.lat, pl.lon, deg, km[i] * 1000);
    return [la, wrapLon(lo, pl.lon)];
  });
}

const levelAt = (i: number) => Math.exp(LN_MAX + ((LN_MIN - LN_MAX) * i) / (N - 1));
const indexOf = (level: number) => ((Math.log(level) - LN_MAX) / (LN_MIN - LN_MAX)) * (N - 1);

/** Half width (km) at downwind distance x of a contour with length d, half width m and ground-zero half width g; −1 outside. */
function profile(x: number, d: number, m: number, g: number): number {
  if (x < 0) return x >= -g ? Math.sqrt(g * g - x * x) : -1;
  if (x > d) return -1;
  const u = x / d;
  if (u <= 0.5) return g + (m - g) * Math.sin(Math.PI * u);
  const v = (u - 0.5) * 2;
  return m * Math.sqrt(1 - v * v);
}

function halfWidthIdx(pl: Plume, x: number, i: number): number {
  return profile(x, pl.len[i], pl.half[i], pl.gz[i]);
}

/** Half width (km) of the contour of a given H+1 rate (rad/h, as deposited) at distance x; 0 outside. */
export function contourHalfWidthKm(pl: Plume, x: number, rate: number): number {
  const f = indexOf(rate / pl.strength);
  if (f < 0) return 0;
  const i = Math.min(N - 2, Math.floor(f));
  const t = Math.min(1, f - i);
  const mix = (a: Float64Array) => a[i] * (a[i + 1] / a[i]) ** t;
  return Math.max(0, profile(x, mix(pl.len), mix(pl.half), mix(pl.gz)));
}

/** H+1 reference dose rate (rad/h) at plume coordinates (km). */
export function rateAt(pl: Plume, x: number, y: number): number {
  const ay = Math.abs(y);
  if (halfWidthIdx(pl, x, N - 1) < ay) return 0;
  if (halfWidthIdx(pl, x, 0) >= ay) return MAX_RATE * pl.strength;
  let lo = 0; // point is outside contour lo, inside contour hi
  let hi = N - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (halfWidthIdx(pl, x, mid) >= ay) hi = mid;
    else lo = mid;
  }
  // refine inside the cell
  let a = 0;
  let b = 1;
  const mix = (arr: Float64Array, t: number) => arr[lo] * (arr[hi] / arr[lo]) ** t;
  for (let k = 0; k < 7; k++) {
    const t = (a + b) / 2;
    if (profile(x, mix(pl.len, t), mix(pl.half, t), mix(pl.gz, t)) >= ay) b = t;
    else a = t;
  }
  return levelAt(lo + b) * pl.strength;
}

/** Arrival time of fallout at downwind distance x, hours. */
export function arrivalH(pl: Plume, xKm: number): number {
  return Math.max(0.25, (xKm - pl.cloudRadiusKm) / (pl.windMs * 3.6));
}

/** Downwind distance (km) of the arriving fallout front at time t (hours). */
export function frontKm(pl: Plume, tH: number): number {
  return pl.cloudRadiusKm + tH * pl.windMs * 3.6;
}

/** ∫ t^-1.2 dt over the window, counted from arrival. */
function windowFactor(ta: number, t1: number, t2: number): number {
  const a = Math.max(t1, ta, 0.05);
  return t2 <= a ? 0 : 5 * (a ** -0.2 - t2 ** -0.2);
}

/** Dose accumulated between t1 and t2 hours for a site with H+1 rate r1 and arrival ta. */
export function windowDose(r1: number, ta: number, t1: number, t2: number): number {
  return r1 * windowFactor(ta, t1, t2);
}

/** Plume-frame coordinates (km): x downwind, y crosswind to the right. Azimuthal, so exact at any distance. */
export function plumeXY(pl: Plume, lat: number, lon: number): [number, number] {
  const d = haversineM(pl.lat, pl.lon, lat, lon) / 1000;
  const φ1 = (pl.lat * Math.PI) / 180;
  const φ2 = (lat * Math.PI) / 180;
  const dλ = ((lon - pl.lon) * Math.PI) / 180;
  const brg = Math.atan2(Math.sin(dλ) * Math.cos(φ2), Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ));
  const a = brg - (pl.downwindDeg * Math.PI) / 180;
  return [d * Math.cos(a), d * Math.sin(a)];
}

/** Inverse of plumeXY. Longitudes stay continuous with the plume origin, also across the 180° meridian. */
export function plumeToLatLon(pl: Plume, xKm: number, yKm: number): [number, number] {
  const d = Math.min(Math.hypot(xKm, yKm) * 1000, Math.PI * EARTH_R * 0.99);
  const [la, lo] = destination(pl.lat, pl.lon, pl.downwindDeg + (Math.atan2(yKm, xKm) * 180) / Math.PI, d);
  return [la, wrapLon(lo, pl.lon)];
}

export type PointFallout = { rateH1: number; arrivalH: number; dose: number; xKm: number; yKm: number };

export function falloutAt(pl: Plume, lat: number, lon: number, t1: number, t2: number): PointFallout {
  if (!pl.active) return { rateH1: 0, arrivalH: Infinity, dose: 0, xKm: 0, yKm: 0 };
  const [x, y] = plumeXY(pl, lat, lon);
  if (pl.fan) {
    const d = Math.hypot(x, y);
    const a = d > 0 ? Math.atan2(y, x) + (pl.downwindDeg * Math.PI) / 180 : 0;
    return { ...fanAt(pl, d, Math.cos(a), Math.sin(a), t1, t2), xKm: x, yKm: y };
  }
  const rateH1 = rateAt(pl, x, y);
  const ta = arrivalH(pl, x);
  return { rateH1, arrivalH: ta, dose: windowDose(rateH1, ta, t1, t2), xKm: x, yKm: y };
}

/** Rate or windowed dose on the axis. */
function axisValue(pl: Plume, x: number, mode: "rate" | "dose", t1: number, t2: number): number {
  const r = rateAt(pl, x, 0);
  return mode === "rate" ? r : windowDose(r, arrivalH(pl, x), t1, t2);
}

/** Farthest downwind distance (km) at which the axis still reaches `level`; 0 if never. */
export function reachKm(pl: Plume, level: number, mode: "rate" | "dose", t1: number, t2: number): number {
  if (!pl.active) return 0;
  if (pl.fan) return Math.max(...fanRadii(pl, level, mode, t1, t2).map((r) => r.km));
  if (axisValue(pl, 0, mode, t1, t2) < level) return 0;
  let lo = 0;
  let hi = pl.len[N - 1];
  if (axisValue(pl, hi, mode, t1, t2) >= level) return hi;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (axisValue(pl, mid, mode, t1, t2) >= level) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Half width (km) at x of the area above `level`. */
export function halfWidthFor(pl: Plume, x: number, level: number, mode: "rate" | "dose", t1: number, t2: number): number {
  const k = mode === "rate" ? 1 : windowFactor(arrivalH(pl, x), t1, t2);
  return k > 0 ? contourHalfWidthKm(pl, x, level / k) : 0;
}

/** Closed contour polygon (lat, lon) for a level, or [] if the plume never reaches it. */
export function plumeContour(pl: Plume, level: number, mode: "rate" | "dose", t1: number, t2: number): [number, number][] {
  if (pl.fan && pl.active) {
    const rays = fanRadii(pl, level, mode, t1, t2);
    if (rays.every((r) => r.km <= 0)) return [];
    return rays.map(({ deg, km }) => {
      const [la, lo] = destination(pl.lat, pl.lon, deg, km * 1000);
      return [la, wrapLon(lo, pl.lon)];
    });
  }
  const xMax = reachKm(pl, level, mode, t1, t2);
  if (xMax <= 0) return [];
  let up = 0;
  let out = pl.gz[N - 1];
  for (let i = 0; i < 40; i++) {
    const mid = (up + out) / 2;
    if (axisValue(pl, -mid, mode, t1, t2) >= level) up = mid;
    else out = mid;
  }
  const right: [number, number][] = [];
  const left: [number, number][] = [];
  const add = (x: number) => {
    const h = halfWidthFor(pl, x, level, mode, t1, t2);
    right.push(plumeToLatLon(pl, x, h));
    left.push(plumeToLatLon(pl, x, -h));
  };
  const nUp = 16;
  for (let i = 0; i < nUp; i++) add(-up * Math.cos((Math.PI / 2) * (i / nUp)));
  const n = 150;
  for (let i = 0; i <= n; i++) add(xMax * (0.5 - 0.5 * Math.cos(Math.PI * (i / n))));
  return [...right, ...left.reverse()];
}

/** Profile for charts along the axis, or along the bearing of greatest reach when the plume is a fan. */
export function plumeAxisProfile(pl: Plume, t1: number, t2: number, maxKm: number, n = 120) {
  const out: { xKm: number; rateH1: number; dose: number; arrivalH: number }[] = [];
  const hot = pl.fan ? (hotBearing(pl, 10, t1, t2) * Math.PI) / 180 : 0;
  for (let i = 1; i <= n; i++) {
    const x = maxKm * (i / n) ** 1.6;
    if (pl.fan) {
      out.push({ xKm: x, ...fanAt(pl, x, Math.cos(hot), Math.sin(hot), t1, t2) });
      continue;
    }
    const r1 = rateAt(pl, x, 0);
    const ta = arrivalH(pl, x);
    out.push({ xKm: x, rateH1: r1, dose: windowDose(r1, ta, t1, t2), arrivalH: ta });
  }
  return out;
}
