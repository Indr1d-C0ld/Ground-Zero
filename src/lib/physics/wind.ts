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

/** A slice of the cloud: the mean wind its particles fall through and the share of the activity it holds. */
export type FalloutLayer = { h: number; ms: number; downwindDeg: number; share: number };

/** Activity lofted by a contact land burst: about 90% in the mushroom head, the rest in the stem (§9.61). */
export const HEAD_SHARE = 0.9;
/** Turning of the wind between base and top of the head already contained in the contour table (§9.93, §9.99). */
export const TABLE_SHEAR_DEG = 15;

/**
 * The cloud cut into slices. A particle that starts at height h and falls at constant speed lands along the
 * direction of the mean wind between the ground and h, whatever its size: each slice draws its own plume and
 * the fan of the slices is the fallout plot. Activity is taken as uniform with height inside head and stem.
 *
 * The table already includes 15° of shear inside the head. A wind that turns by 15° between base and top moves
 * the drift, which averages it with everything below, by 7.5° × (1 − base/top), about 3°: that much is taken
 * out of the fan of the head (in quadrature), so that an ordinary wind gives back the pattern of the manual.
 *
 * detail > 1 cuts thinner slices: the tests use it to check that the ordinary cut is thin enough.
 */
export function falloutLayers(levels: WindLevel[], baseM: number, topM: number, detail = 1): FalloutLayer[] {
  const eff = effectiveWind(levels, baseM, topM);
  const slice = (h: number) => ({ h, ...toWind(meanWind(levels, h, 60)) });
  const turn = (a: number, b: number) => ((b - a + 540) % 360) - 180;
  /** Slices between two heights, split where the direction turns fast. */
  const cut = (from: number, to: number, min: number, stepDeg: number) => {
    const fine = Array.from({ length: 64 }, (_, i) => slice(from + ((i + 0.5) / 64) * (to - from)));
    const out: { h: number; ms: number; from: number; n: number }[] = [];
    const total = fine.reduce((t, f, i) => t + (i ? Math.abs(turn(fine[i - 1].from, f.from)) : 0), 0);
    const step = Math.max(stepDeg, total / (24 * detail)); // at most about thirty slices, however the wind turns
    let group: typeof fine = [];
    let swept = 0;
    const flush = () => {
      if (!group.length) return;
      const v = group.reduce((s, g) => ({ x: s.x + toVec(g).x / group.length, y: s.y + toVec(g).y / group.length }), { x: 0, y: 0 });
      out.push({ h: group.reduce((s, g) => s + g.h, 0) / group.length, ...toWind(v), n: group.length });
      group = [];
      swept = 0;
    };
    for (const [i, f] of fine.entries()) {
      const d = i ? Math.abs(turn(fine[i - 1].from, f.from)) : 0;
      if (group.length >= 64 / min || (group.length && swept + d > step)) flush();
      else swept += d;
      group.push(f);
    }
    flush();
    return out;
  };
  const head = cut(baseM, topM, 4 * detail, 3 / detail);
  const stem = cut(baseM * 0.1, baseM, 3 * detail, 6 / detail);
  // unwrapped deviations from the effective wind, following the height
  let prev = turn(eff.from, head[0].from);
  const dev = head.map((s, i) => (i ? (prev += turn(head[i - 1].from, s.from)) : prev));
  const range = Math.max(...dev) - Math.min(...dev);
  const own = (TABLE_SHEAR_DEG / 2) * (1 - baseM / topM);
  const keep = range > own ? Math.sqrt(1 - (own / range) ** 2) : 0;
  return [
    ...stem.map((s) => ({ h: s.h, ms: s.ms, downwindDeg: (s.from + 180) % 360, share: ((1 - HEAD_SHARE) * s.n) / 64 })),
    ...head.map((s, i) => ({ h: s.h, ms: s.ms, downwindDeg: (eff.from + dev[i] * keep + 180 + 720) % 360, share: (HEAD_SHARE * s.n) / 64 })),
  ];
}
