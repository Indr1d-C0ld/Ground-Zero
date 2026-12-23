import type { Effects } from "@/lib/model/effects";
import { slopePsi } from "@/lib/model/relief";
import type { Tone } from "@/lib/palette";

/** Sheltered and worse than on flat ground, on dark and light maps. */
export const RELIEF_COLORS: Record<Tone, { less: string; more: string }> = {
  dark: { less: "#9db4ff", more: "#f0764a" },
  light: { less: "#3f59c2", more: "#ad421a" },
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const invMercY = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;

/** Distance within which the terrain makes a difference worth showing: burns, or half a psi. */
export function reliefReach(e: Effects, view: "calore" | "onda"): number {
  const matters = view === "calore" ? (g: number) => e.lut.q(g) >= e.burn.burn1 : (g: number) => e.lut.psi(g) >= 0.5;
  let r = e.shield?.radiusM ?? 0;
  while (r > 100 && !matters(r)) r *= 0.97;
  return r;
}

/** Picture of what the terrain changes around one burst: heat that does not arrive, or blast weaker and stronger. */
export function reliefRaster(e: Effects, view: "calore" | "onda", tone: Tone, n = 360): { url: string; bounds: [[number, number], [number, number]] } | null {
  const sh = e.shield;
  if (!sh) return null;
  const reach = reliefReach(e, view);
  if (reach < 200) return null;
  const { lat, lon } = e.det;
  const dLat = reach / 111_320;
  const dLon = dLat / Math.max(0.05, Math.cos((lat * Math.PI) / 180));
  const s = lat - dLat, no = Math.min(85, lat + dLat), w = lon - dLon, ea = lon + dLon;
  const y0 = mercY(no), y1 = mercY(s);
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(n, n);
  const less = rgb(RELIEF_COLORS[tone].less);
  const more = rgb(RELIEF_COLORS[tone].more);
  for (let j = 0; j < n; j++) {
    const la = invMercY(y0 + ((j + 0.5) / n) * (y1 - y0));
    for (let i = 0; i < n; i++) {
      const lo = w + ((i + 0.5) / n) * (ea - w);
      const g = Math.hypot((la - lat) * 111_320, (lo - lon) * 111_320 * Math.cos((((la + lat) / 2) * Math.PI) / 180));
      if (g > reach) continue;
      let v: number; // −1 sheltered … +1 worse
      if (view === "calore") v = sh.seenAt(la, lo) - 1;
      else {
        const slope = sh.slopeAt(la, lo);
        if (Math.abs(slope) < 1) continue;
        const flat = e.lut.psi(g);
        v = flat > 0 ? Math.log(slopePsi(flat, slope) / flat) / Math.log(2.5) : 0;
      }
      if (Math.abs(v) < 0.12) continue;
      const col = v < 0 ? less : more;
      const o = (j * n + i) * 4;
      img.data[o] = col[0];
      img.data[o + 1] = col[1];
      img.data[o + 2] = col[2];
      img.data[o + 3] = 50 + 120 * Math.min(1, Math.abs(v));
    }
  }
  ctx.putImageData(img, 0, 0);
  return { url: c.toDataURL(), bounds: [[s, w], [no, ea]] };
}
