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
 *  - rates above 10 000 rad/h at H+1 are not observed except at isolated spots (§9.94): capped there.
 *
 * It is a teaching device, not a dispersion forecast: one wind, flat ground, no particle sizes.
 */
import { cloudDims, destination, EARTH_R, haversineM, wrapLon } from "@/lib/physics/core";

const MI = 1.609344;
const LEVELS = [3000, 1000, 300, 100, 30, 10, 3, 1];
/** Coefficients in statute miles: length a·W^0.45, maximum width b·W^n, ground-zero width c·W^m. */
const LENGTH = [0.95, 1.8, 4.5, 8.9, 16, 24, 30, 40];
const WIDTH: [number, number][] = [[0.0076, 0.86], [0.036, 0.76], [0.13, 0.66], [0.38, 0.6], [0.76, 0.56], [1.4, 0.53], [2.2, 0.5], [3.3, 0.48]];
const GZ_WIDTH: [number, number][] = [[0.026, 0.58], [0.06, 0.57], [0.2, 0.48], [0.39, 0.42], [0.53, 0.41], [0.68, 0.41], [0.89, 0.41], [1.5, 0.41]];

export const MAX_RATE = 10_000;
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
  /** Factor applied to the all-fission contact-burst rates: fission fraction × share deposited locally. */
  strength: number;
  cloudRadiusKm: number;
  /** Contour geometry (km) sampled from the highest to the lowest rate: length, half width, half width at ground zero. */
  len: Float64Array;
  half: Float64Array;
  gz: Float64Array;
};

export type PlumeInput = Pick<Plume, "active" | "lat" | "lon" | "downwindDeg" | "totalKt" | "windMs" | "rain" | "strength">;

/** Wind factor for downwind distances, §9.97. */
export function windFactor(windMs: number): number {
  const v = windMs * 2.23694;
  return v >= 15 ? 1 + (v - 15) / 60 : 1 + (v - 15) / 30;
}

export function makePlume(p: PlumeInput): Plume {
  const W = Math.max(p.totalKt, 0.001);
  const windMs = Math.max(p.windMs, 0.5);
  const lnL = LEVELS.map(Math.log);
  // log-log interpolation between tabulated rates, extended with the end slopes
  const at = (vals: number[], ln: number) => {
    let i = 0;
    while (i < lnL.length - 2 && ln < lnL[i + 1]) i++;
    const f = (ln - lnL[i]) / (lnL[i + 1] - lnL[i]);
    return Math.exp(vals[i] + f * (vals[i + 1] - vals[i]));
  };
  // Rain scavenges the cloud early: same activity on a shorter footprint.
  const squeeze = p.rain ? 0.6 : 1;
  const F = windFactor(windMs) * squeeze;
  const len = LENGTH.map((a) => Math.log(a * MI * W ** 0.45 * F));
  const gz = GZ_WIDTH.map(([c, m]) => Math.log((c * MI * W ** m) / 2));
  const half = WIDTH.map(([b, n], i) => Math.max(Math.log((b * MI * W ** n) / 2), gz[i]));
  const out = { len: new Float64Array(N), half: new Float64Array(N), gz: new Float64Array(N) };
  for (let i = 0; i < N; i++) {
    const ln = LN_MAX + ((LN_MIN - LN_MAX) * i) / (N - 1);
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
  return { ...p, windMs, strength: p.strength / squeeze, cloudRadiusKm: cloudDims(W).radiusM / 1000, ...out };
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
  if (!pl.active || axisValue(pl, 0, mode, t1, t2) < level) return 0;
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

/** Axis profile for charts. */
export function plumeAxisProfile(pl: Plume, t1: number, t2: number, maxKm: number, n = 120) {
  const out: { xKm: number; rateH1: number; dose: number; arrivalH: number }[] = [];
  for (let i = 1; i <= n; i++) {
    const x = maxKm * (i / n) ** 1.6;
    const r1 = rateAt(pl, x, 0);
    const ta = arrivalH(pl, x);
    out.push({ xKm: x, rateH1: r1, dose: windowDose(r1, ta, t1, t2), arrivalH: ta });
  }
  return out;
}
