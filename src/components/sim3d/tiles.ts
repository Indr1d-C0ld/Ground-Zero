/** Web Mercator helpers and tile loading for the 3D terrain. */
import { LinearFilter, SRGBColorSpace, CanvasTexture, LinearMipmapLinearFilter, type Texture } from "three";

export const lonToX = (lon: number, z: number) => ((lon + 180) / 360) * 2 ** z;
export const latToY = (lat: number, z: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** z;
};
/** Metres per tile at a latitude. */
export const tileSizeM = (lat: number, z: number) => (40_075_016.7 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;

const IMAGERY = (z: number, x: number, y: number) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
const DEM = (z: number, x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;

async function image(url: string, signal: AbortSignal): Promise<ImageBitmap | null> {
  try {
    const r = await fetch(url, { signal });
    if (!r.ok) return null;
    return await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  } catch {
    return null; // offline or no tile here: the scene keeps its plain ground
  }
}

/** Runs jobs a few at a time, nearest first. */
async function pool<T>(items: T[], n: number, job: (t: T) => Promise<void>) {
  const q = items.slice();
  await Promise.all(
    Array.from({ length: n }, async () => {
      for (let it = q.shift(); it !== undefined; it = q.shift()) await job(it);
    }),
  );
}

export type Patch = {
  z: number;
  /** Fractional tile coordinates of the north-west corner and side in tiles. */
  x0: number;
  y0: number;
  n: number;
  /** World metres: west/north corner and side. */
  west: number;
  north: number;
  side: number;
};

/** Square of n×n tiles centred (to the tile) on the origin. */
export function makePatch(lat: number, lon: number, z: number, n: number): Patch {
  const cx = lonToX(lon, z);
  const cy = latToY(lat, z);
  const x0 = Math.floor(cx) - (n - 1) / 2;
  const y0 = Math.floor(cy) - (n - 1) / 2;
  const m = tileSizeM(lat, z);
  return { z, x0, y0, n, west: (x0 - cx) * m, north: (y0 - cy) * m, side: n * m };
}

export function imageryTexture(p: Patch, signal: AbortSignal, anisotropy: number, onUpdate: () => void): { texture: CanvasTexture; done: Promise<number> } {
  const c = document.createElement("canvas");
  c.width = c.height = p.n * 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#3a3f3a";
  ctx.fillRect(0, 0, c.width, c.height);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = anisotropy;
  texture.flipY = false;
  const mid = (p.n - 1) / 2;
  const jobs = Array.from({ length: p.n * p.n }, (_, i) => ({ i: i % p.n, j: Math.floor(i / p.n) })).sort((a, b) => Math.hypot(a.i - mid, a.j - mid) - Math.hypot(b.i - mid, b.j - mid));
  const max = 2 ** p.z;
  let ok = 0;
  let pending = 0;
  const done = pool(jobs, 8, async ({ i, j }) => {
    const y = p.y0 + j;
    if (y < 0 || y >= max) return;
    const bmp = await image(IMAGERY(p.z, (((p.x0 + i) % max) + max) % max, y), signal);
    if (!bmp || signal.aborted) return;
    ctx.drawImage(bmp, i * 256, j * 256);
    bmp.close();
    ok++;
    if (++pending >= 8) {
      pending = 0;
      texture.needsUpdate = true;
      onUpdate();
    }
  }).then(() => {
    if (!signal.aborted) {
      texture.needsUpdate = true;
      onUpdate();
    }
    return ok;
  });
  return { texture, done };
}

export type HeightField = { data: Float32Array; size: number; patch: Patch };

/** Elevation over a patch, resampled on size×size points (row 0 = north edge). */
export async function heightField(p: Patch, size: number, signal: AbortSignal): Promise<HeightField> {
  const dz = Math.min(3, p.z);
  const z = Math.min(14, p.z - dz);
  const k = 2 ** (z - p.z); // patch tiles → elevation tiles
  const ax = p.x0 * k;
  const ay = p.y0 * k;
  const span = p.n * k;
  const tx0 = Math.floor(ax);
  const ty0 = Math.floor(ay);
  const tx1 = Math.floor(ax + span - 1e-9);
  const ty1 = Math.floor(ay + span - 1e-9);
  const w = (tx1 - tx0 + 1) * 256;
  const h = (ty1 - ty0 + 1) * 256;
  const data = new Float32Array(size * size);
  const c = new OffscreenCanvas(w, h);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const max = 2 ** z;
  const jobs: { x: number; y: number }[] = [];
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) jobs.push({ x, y });
  await pool(jobs, 6, async ({ x, y }) => {
    if (y < 0 || y >= max) return;
    const bmp = await image(DEM(z, ((x % max) + max) % max, y), signal);
    if (!bmp) return;
    ctx.drawImage(bmp, (x - tx0) * 256, (y - ty0) * 256);
    bmp.close();
  });
  if (signal.aborted) return { data, size, patch: p };
  const px = ctx.getImageData(0, 0, w, h).data;
  const at = (x: number, y: number) => {
    const i = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4;
    if (px[i + 3] === 0) return 0;
    return Math.max(-8, px[i] * 256 + px[i + 1] + px[i + 2] / 256 - 32768); // no sea floor
  };
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const fx = (ax + (span * i) / (size - 1) - tx0) * 256 - 0.5;
      const fy = (ay + (span * j) / (size - 1) - ty0) * 256 - 0.5;
      const x = Math.floor(fx);
      const y = Math.floor(fy);
      const u = fx - x;
      const v = fy - y;
      data[j * size + i] = (at(x, y) * (1 - u) + at(x + 1, y) * u) * (1 - v) + (at(x, y + 1) * (1 - u) + at(x + 1, y + 1) * u) * v;
    }
  return { data, size, patch: p };
}

/** Bilinear height at world metres; null outside. */
export function sampleHeight(f: HeightField, x: number, z: number): number | null {
  const u = ((x - f.patch.west) / f.patch.side) * (f.size - 1);
  const v = ((z - f.patch.north) / f.patch.side) * (f.size - 1);
  if (u < 0 || v < 0 || u > f.size - 1 || v > f.size - 1) return null;
  const i = Math.min(f.size - 2, Math.floor(u));
  const j = Math.min(f.size - 2, Math.floor(v));
  const a = u - i;
  const b = v - j;
  const d = f.data;
  const k = j * f.size + i;
  return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + f.size] * (1 - a) + d[k + f.size + 1] * a) * b;
}
