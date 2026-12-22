import { falloutAt } from "@/lib/physics/fallout";
import type { Effects } from "@/lib/model/effects";
import type { Tone } from "@/lib/palette";

type Rgb = [number, number, number];
const RAMP: Record<Tone, Rgb[]> = {
  dark: [[70, 92, 30], [112, 134, 40], [160, 176, 62], [208, 206, 108], [240, 226, 164], [255, 246, 222]],
  light: [[166, 176, 82], [142, 156, 54], [110, 126, 36], [80, 96, 26], [54, 66, 16], [32, 40, 8]],
};

const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const invMercY = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;

/** Smooth picture of the fallout field between the lowest and the highest contour asked for, with its corners. */
export function falloutRaster(e: Effects, tone: Tone, windowH: [number, number], n = 260): { url: string; bounds: [[number, number], [number, number]] } | null {
  const outer = e.fallout[0] && e.fallout.reduce((a, c) => (c.level < a.level ? c : a));
  if (!outer) return null;
  let s = 90, w = 1e9, no = -90, ea = -1e9;
  for (const [la, lo] of outer.polygon as [number, number][]) {
    s = Math.min(s, la); no = Math.max(no, la); w = Math.min(w, lo); ea = Math.max(ea, lo);
  }
  const padLat = (no - s) * 0.04, padLon = (ea - w) * 0.04;
  s -= padLat; no += padLat; w -= padLon; ea += padLon;
  const y0 = mercY(no), y1 = mercY(s);
  const aspect = ((ea - w) * Math.PI) / 180 / (y0 - y1);
  const nx = Math.max(24, Math.round(aspect >= 1 ? n : n * aspect));
  const ny = Math.max(24, Math.round(aspect >= 1 ? n / aspect : n));
  const c = document.createElement("canvas");
  c.width = nx;
  c.height = ny;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(nx, ny);
  const lo = Math.log(outer.level);
  const hi = Math.log(Math.max(...e.fallout.map((f) => f.level)) * 3);
  const ramp = RAMP[tone];
  const [t1, t2] = outer.mode === "rate" ? [0, 1] : windowH;
  for (let j = 0; j < ny; j++) {
    const lat = invMercY(y0 + ((j + 0.5) / ny) * (y1 - y0));
    for (let i = 0; i < nx; i++) {
      const f = falloutAt(e.plume, lat, w + ((i + 0.5) / nx) * (ea - w), t1, t2);
      const v = outer.mode === "rate" ? f.rateH1 : f.dose;
      if (!(v > 0)) continue;
      const t = (Math.log(v) - lo) / Math.max(hi - lo, 0.1);
      if (t < -0.06) continue;
      const k = Math.min(0.9999, Math.max(0, t)) * (ramp.length - 1);
      const a = ramp[Math.floor(k)], b = ramp[Math.floor(k) + 1], q = k - Math.floor(k);
      const o = (j * nx + i) * 4;
      for (let h = 0; h < 3; h++) img.data[o + h] = a[h] + (b[h] - a[h]) * q;
      img.data[o + 3] = Math.min(1, (t + 0.06) / 0.1) * (88 + 110 * Math.min(1, Math.max(0, t)));
    }
  }
  ctx.putImageData(img, 0, 0);
  return { url: c.toDataURL(), bounds: [[s, w], [no, ea]] };
}
