/** Winds aloft and the single "effective wind" that Glasstone & Dolan use to draw fallout (§9.84). */

export type WindLevel = {
  /** Height above the ground, m. */
  h: number;
  ms: number;
  /** Direction the wind comes from, degrees. */
  from: number;
};

type Vec = { x: number; y: number };
const toVec = (w: { ms: number; from: number }): Vec => {
  const a = ((w.from + 180) * Math.PI) / 180;
  return { x: Math.sin(a) * w.ms, y: Math.cos(a) * w.ms };
};
const toWind = (v: Vec): { ms: number; from: number } => ({ ms: Math.hypot(v.x, v.y), from: ((Math.atan2(v.x, v.y) * 180) / Math.PI + 180 + 360) % 360 });

/** Wind at a height, components interpolated between the levels; constant beyond the first and the last. */
export function windAt(levels: WindLevel[], h: number): { ms: number; from: number } {
  const l = levels;
  if (h <= l[0].h) return l[0];
  for (let i = 1; i < l.length; i++) {
    if (h > l[i].h) continue;
    const t = (h - l[i - 1].h) / Math.max(l[i].h - l[i - 1].h, 1);
    const a = toVec(l[i - 1]);
    const b = toVec(l[i]);
    return toWind({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return l[l.length - 1];
}

/** Vector mean from the ground to a height: a particle falling at constant speed is carried by it. */
export function meanWind(levels: WindLevel[], top: number, n = 40): Vec {
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i++) {
    const v = toVec(windAt(levels, ((i + 0.5) / n) * top));
    x += v.x / n;
    y += v.y / n;
  }
  return { x, y };
}

/** Mean of the average winds below the base and below the top of the cloud. */
export function effectiveWind(levels: WindLevel[], baseM: number, topM: number): { ms: number; from: number } {
  const a = meanWind(levels, baseM);
  const b = meanWind(levels, topM);
  return toWind({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
}

/** Angle between the drift of particles from the base and from the top of the cloud: how much the plume is fanned out. */
export function shearDeg(levels: WindLevel[], baseM: number, topM: number): number {
  const a = toWind(meanWind(levels, baseM)).from;
  const b = toWind(meanWind(levels, topM)).from;
  return Math.abs(((b - a + 540) % 360) - 180);
}
