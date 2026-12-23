/**
 * What hills and valleys do to the immediate effects.
 *
 * Heat travels in a straight line: a point gets the share of the fireball it can see over the terrain,
 * plus the light scattered by the air, of which a hillside hides about half.
 *
 * Prompt radiation also needs a line of sight, but the air scatters it round the ridge: the dose drops by a
 * factor that grows with the angles under which burst and target see the ridge, up to five (DNA report on
 * collateral damage, ADA071371, fig. 3.9, from the calculations of Albert).
 *
 * The blast wave bends round obstacles, so line of sight does not matter (Glasstone & Dolan §3.36). What
 * matters is the slope of the ground the wave runs on: pressure rises on slopes facing the burst and drops on
 * those facing away, and is back to normal at the foot. This is the "local slope" method of the DNA manual
 * EM-1 (§2-37 to 2-41). Its curves are followed within 10% by Whitham's simple wave,
 * acosh M' = acosh M + θ/2 (θ in radians, positive uphill). EM-1 neglects slopes below 10°.
 */
import { heightAt, isWater, type Terrain } from "@/lib/terrain";

const P0 = 14.7;
const RAD = Math.PI / 180;
/** Earth radius with the usual refraction of light near the ground. */
const R_EARTH = 6_371_000 * 1.15;
/** Eye level above the terrain model, m. */
const EYE = 3;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Peak overpressure (psi) on a slope, from the one on flat ground. Degrees, positive when it faces the burst. */
export function slopePsi(psi: number, deg: number): number {
  if (!(psi > 0) || Math.abs(deg) < 0.5) return psi;
  const w = Math.acosh(Math.sqrt(1 + ((6 / 7) * psi) / P0)) + (Math.max(-40, Math.min(40, deg)) * RAD) / 2;
  const p = w <= 0 ? 0 : (7 / 6) * (Math.cosh(w) ** 2 - 1) * P0;
  return Math.min(3 * psi, Math.max(psi / 6, p));
}

/** ln of the protection factor against prompt radiation, by reduced angle (degrees), read from fig. 3.9. */
const PROTECTION: [number, number][] = [
  [7, 0],
  [12.8, Math.log(1.4)],
  [17.2, Math.log(2)],
  [22.7, Math.log(2.5)],
  [33, Math.log(3.3)],
  [47, Math.log(5)],
];

/** Share of the prompt dose that still arrives behind a ridge. Elevation angles of the ridge, degrees. */
export function ridgeDose(fromBurst: number, fromTarget: number): number {
  // Burst higher than the ridge: only the bend counts.
  const s = Math.max(0, fromBurst);
  const d = Math.max(0, fromTarget + Math.min(0, fromBurst));
  const u = (s ** 0.83 + (d / 1.62) ** 0.83) ** (1 / 0.83);
  if (u <= PROTECTION[0][0]) return 1;
  for (let i = 1; i < PROTECTION.length; i++) {
    const [a, fa] = PROTECTION[i - 1];
    const [b, fb] = PROTECTION[i];
    if (u <= b) return Math.exp(-(fa + ((fb - fa) * (u - a)) / (b - a)));
  }
  return 1 / 5;
}

/** Share of a disc above the height y (in radii from its centre). */
const above = (y: number) => (y >= 1 ? 0 : y <= -1 ? 1 : (Math.acos(y) - y * Math.sqrt(1 - y * y)) / Math.PI);

export type ShieldPoint = {
  /** Share of the fireball in view, 0–1. */
  seen: number;
  /** Factors on the thermal fluence and on the prompt dose. */
  heat: number;
  prompt: number;
  /** Slope along the path of the blast wave, degrees; positive when it faces the burst. Already weighted. */
  slope: number;
};

export type Shield = {
  radiusM: number;
  /** Height above sea level at ground zero, m. */
  groundM: number;
  terrain: Terrain;
  at: (lat: number, lon: number) => ShieldPoint;
  /** Single values, for pictures made of many points. */
  seenAt: (lat: number, lon: number) => number;
  slopeAt: (lat: number, lon: number) => number;
  /** The whole table, for the 3D scene: rows by bearing from north, columns by distance from zero to radiusM. */
  table: () => { steps: number; bearings: number; radiusM: number; seen: Float32Array; slope: Float32Array; scatter: (step: number) => number };
};

export type ShieldInput = { hobM: number; fireballM: number; visKm: number };

/**
 * How much of a place people can live on, 0–1: nobody on the water or on ground steeper than about 20°.
 * Null outside the terrain.
 */
export function habitable(t: Terrain, lat: number, lon: number, stepM = 60): number | null {
  const dLat = stepM / 111_320;
  const dLon = dLat / Math.max(0.05, Math.cos(lat * RAD));
  const h = heightAt(t, lat, lon);
  const n = heightAt(t, lat + dLat, lon);
  const s = heightAt(t, lat - dLat, lon);
  const e = heightAt(t, lat, lon + dLon);
  const w = heightAt(t, lat, lon - dLon);
  if (h === null || n === null || s === null || e === null || w === null) return null;
  if (isWater(t, h)) return 0;
  return 1 - smooth(8, 22, Math.atan(Math.hypot(n - s, e - w) / (2 * stepM)) / RAD);
}

const NA = 480;
const NR = 256;
const OPEN: ShieldPoint = { seen: 1, heat: 1, prompt: 1, slope: 0 };

/** Terrain seen from ground zero on a polar table, 0.75° by radius/256. It does not depend on the weapon. */
type Profile = {
  dr: number;
  groundM: number;
  /** Height above sea level less the curvature of the Earth, m. */
  z: Float32Array;
  /** Highest ridge towards the burst: tangent of its elevation seen from here, and its step (0 = none). */
  tan: Float32Array;
  ridge: Uint16Array;
  /** Slope along the ray, degrees, positive away from the burst uphill. */
  slope: Float32Array;
};

const profiles = new WeakMap<Terrain, Profile>();

/** Rise per step from height h at step i to the ground at step j. */
const steep = (z: Float32Array, j: number, i: number, h: number) => (z[j] - h) / (i - j);

function profileOf(t: Terrain): Profile {
  const known = profiles.get(t);
  if (known) return known;
  const dr = t.radiusM / NR;
  const n = NA * (NR + 1);
  const p: Profile = { dr, groundM: heightAt(t, t.lat, t.lon) ?? 0, z: new Float32Array(n), tan: new Float32Array(n), ridge: new Uint16Array(n), slope: new Float32Array(n) };
  const base = Math.max(1, Math.round(60 / dr));
  const hull = new Uint16Array(NR + 1);
  for (let a = 0; a < NA; a++) {
    const north = Math.cos((a / NA) * 2 * Math.PI) / 111_320;
    const east = Math.sin((a / NA) * 2 * Math.PI) / 111_320;
    const k = a * (NR + 1);
    const z = p.z.subarray(k, k + NR + 1);
    for (let i = 0; i <= NR; i++) {
      const r = i * dr;
      const la = t.lat + r * north;
      const lo = t.lon + (r * east) / Math.max(0.05, Math.cos(((la + t.lat) / 2) * RAD));
      z[i] = (heightAt(t, la, lo) ?? 0) - (r * r) / (2 * R_EARTH);
    }
    // The ridge is a corner of the upper hull of the ground already crossed.
    let top = 0;
    for (let i = 1; i <= NR; i++) {
      if (top > 0) {
        let q = top - 1;
        const eye = z[i] + EYE;
        while (q > 0 && steep(z, hull[q - 1], i, eye) >= steep(z, hull[q], i, eye)) q--;
        p.tan[k + i] = steep(z, hull[q], i, eye) / dr;
        p.ridge[k + i] = hull[q];
      }
      while (top > 1 && steep(z, hull[top - 2], i, z[i]) >= steep(z, hull[top - 1], i, z[i])) top--;
      hull[top++] = i;
      const lo = Math.max(0, i - base);
      const hi = Math.min(NR, i + base);
      p.slope[k + i] = Math.atan((z[hi] - z[lo]) / ((hi - lo) * dr)) / RAD;
    }
  }
  profiles.set(t, p);
  return p;
}

/** Shields of the terrain around one burst. */
export function makeShield(b: ShieldInput, terrain: Terrain): Shield {
  const p = profileOf(terrain);
  const { dr } = p;
  const { lat: lat0, lon: lon0, radiusM } = terrain;
  const centre = p.groundM + b.hobM;
  const rf = Math.max(b.fireballM, 1);
  // A burst near the ground shows only the part above it, on flat terrain too.
  const whole = above((p.groundM - centre) / rf);
  const n = NA * (NR + 1);
  const seenT = new Float32Array(n).fill(1);
  const slopeT = new Float32Array(n);
  // Near ground zero the wave comes from above and the slope hardly matters.
  const running = Float32Array.from({ length: NR + 1 }, (_, i) => (b.hobM > 0 ? smooth(0.8, 1.3, (i * dr) / b.hobM) : smooth(0, 1, (i * dr) / rf)));
  for (let a = 0, k = 0; a < NA; a++)
    for (let i = 0; i <= NR; i++, k++) {
      if (p.ridge[k] > 0) {
        // height of the sight line above ground zero, in radii from the centre of the fireball
        const y = (p.z[k] + EYE + p.tan[k] * i * dr - centre) / rf;
        if (y > -1) seenT[k] = Math.min(1, above(y) / whole);
      }
      const deg = p.slope[k];
      const steepness = Math.abs(deg);
      if (steepness > 5) slopeT[k] = deg * running[i] * (steepness < 12 ? smooth(5, 12, steepness) : 1);
    }
  // The dose is asked for by the probe and by the count of casualties, not while a slider moves.
  let promptT: Float32Array | null = null;
  const prompt = () => {
    if (promptT) return promptT;
    promptT = new Float32Array(n).fill(1);
    for (let a = 0, k = 0; a < NA; a++)
      for (let i = 0; i <= NR; i++, k++) {
        const at = p.ridge[k];
        if (!at) continue;
        const s = Math.atan2(p.z[k - i + at] - centre, at * dr) / RAD;
        const d = Math.atan(p.tan[k]) / RAD;
        if (s + d > 0) promptT[k] = ridgeDose(s, d);
      }
    return promptT;
  };
  /** Finds the cell of the tables a point falls in, and the weights of its corners; false outside. */
  const cell = { r: 0, a0: 0, a1: 0, u: 0, v: 0 };
  const find = (lat: number, lon: number) => {
    const dy = (lat - lat0) * 111_320;
    let dLon = lon - lon0;
    if (dLon > 180) dLon -= 360;
    else if (dLon < -180) dLon += 360;
    const dx = dLon * 111_320 * Math.cos(((lat + lat0) / 2) * RAD);
    const r = Math.sqrt(dx * dx + dy * dy);
    if (r >= radiusM) return false;
    const i = Math.min(NR - 1, Math.floor(r / dr));
    const az = ((Math.atan2(dx, dy) / (2 * Math.PI) + 1) % 1) * NA;
    const a = Math.floor(az);
    cell.r = r;
    cell.v = r / dr - i;
    cell.u = az - a;
    cell.a0 = (a % NA) * (NR + 1) + i;
    cell.a1 = ((a + 1) % NA) * (NR + 1) + i;
    return true;
  };
  const look = (t: Float32Array) => {
    const { a0, a1, u, v } = cell;
    return (t[a0] * (1 - v) + t[a0 + 1] * v) * (1 - u) + (t[a1] * (1 - v) + t[a1 + 1] * v) * u;
  };

  // Light scattered by the air, from Koschmieder's law, against the model's total transmission.
  const scatter = (r: number) => 0.5 * (1 - Math.exp((-3 * Math.hypot(r, b.hobM)) / 1000 / Math.max(b.visKm, 2)));

  return {
    radiusM,
    groundM: p.groundM,
    terrain,
    table: () => ({ steps: NR + 1, bearings: NA, radiusM, seen: seenT, slope: slopeT, scatter: (step) => scatter(step * dr) }),
    seenAt: (lat, lon) => (find(lat, lon) ? look(seenT) : 1),
    slopeAt: (lat, lon) => (find(lat, lon) ? look(slopeT) : 0),
    at(lat, lon) {
      const doses = prompt();
      if (!find(lat, lon)) return OPEN;
      const seen = look(seenT);
      return { seen, heat: seen + (1 - seen) * scatter(cell.r), prompt: look(doses), slope: look(slopeT) };
    },
  };
}
