/** Ground heights from the open elevation tiles: loading and lookup. No three.js here, the map uses it too. */

/** Lands below sea level with cities on them: south, north, west, east and level of their water, m. */
const BASINS: [number, number, number, number, number][] = [
  [36, 48, 46.4, 55, -28], // Caspian
  [32.65, 33.1, 35.4, 35.75, -212], // Sea of Galilee
  [30.7, 32.65, 35.2, 35.75, -430], // Jordan valley and Dead Sea
  [42.2, 43.3, 88.3, 90.4, -154], // Turpan
  [32.5, 33.9, -116.3, -115.2, -71], // Imperial Valley
];

export const lonToX = (lon: number, z: number) => ((lon + 180) / 360) * 2 ** z;
export const latToY = (lat: number, z: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** z;
};
/** Metres per tile at a latitude. */
export const tileSizeM = (lat: number, z: number) => (40_075_016.7 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;

export const DEM = (z: number, x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;

export async function tileImage(url: string, signal: AbortSignal): Promise<ImageBitmap | null> {
  try {
    const r = await fetch(url, { signal });
    if (!r.ok) return null;
    return await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  } catch {
    return null; // offline or no tile here: the ground stays flat
  }
}

/** Runs jobs a few at a time, nearest first. */
export async function pool<T>(items: T[], n: number, job: (t: T) => Promise<void>) {
  const q = items.slice();
  await Promise.all(
    Array.from({ length: n }, async () => {
      for (let it = q.shift(); it !== undefined; it = q.shift()) await job(it);
    }),
  );
}

/** Square of ground heights in Web Mercator, row 0 = north edge. Plain data: it travels to the worker as it is. */
export type Terrain = {
  data: Float32Array;
  /** Points per side. */
  size: number;
  /** Tile zoom, tile coordinates of the north-west corner and side in tiles. */
  z: number;
  x0: number;
  y0: number;
  n: number;
  /** Level of the open water, m: zero, or that of a basin below the sea. */
  sea: number;
  /** Circle it was loaded for. */
  lat: number;
  lon: number;
  radiusM: number;
};

export type TerrainFrame = Omit<Terrain, "data" | "size">;

/** What to load to cover a circle: about 200 points per radius, never finer than the source (≈ 10–30 m). */
export function terrainFrame(lat: number, lon: number, radiusM: number): TerrainFrame {
  const z = Math.max(0, Math.min(13, Math.ceil(Math.log2((40_075_016.7 * Math.cos((lat * Math.PI) / 180) * 200) / (256 * radiusM)))));
  const half = (radiusM * 1.03) / tileSizeM(lat, z);
  // farther from the equator the same distance takes more tiles: keep the poleward edge inside
  const edge = Math.min(85, Math.abs(lat) + radiusM / 111_320);
  const k = Math.min(3, Math.cos((lat * Math.PI) / 180) / Math.cos((edge * Math.PI) / 180));
  return { sea: seaLevel(lat, lon), z, x0: lonToX(lon, z) - half * k, y0: latToY(lat, z) - half * k, n: 2 * half * k, lat, lon, radiusM };
}

/** Level of the open water where a city lies below the sea, or zero. */
export const seaLevel = (lat: number, lon: number) => BASINS.find(([s, n, w, e]) => lat > s && lat < n && lon > w && lon < e)?.[4] ?? 0;

/**
 * Heights from the pixels of the tiles (RGBA), never below `floor`: the tiles also hold the bottom of the sea.
 * On some coasts the source has holes filled with nonsense, peaks of thousands of metres one or two pixels wide:
 * a point too far from the median of its surroundings takes that median. A median keeps cliffs and ridges.
 */
export function decodeHeights(px: ArrayLike<number>, w: number, h: number, pixelM: number, floor: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let k = 0, i = 0; k < out.length; k++, i += 4) out[k] = px[i + 3] === 0 ? 0 : Math.max(floor, px[i] * 256 + px[i + 1] + px[i + 2] / 256 - 32768);
  const gross = Math.max(150, pixelM * 4);
  const fine = Math.max(40, pixelM);
  const src = out.slice();
  const median = (x: number, y: number) => {
    const v: number[] = [];
    for (let b = Math.max(0, y - 2); b <= Math.min(h - 1, y + 2); b++) for (let a = Math.max(0, x - 2); a <= Math.min(w - 1, x + 2); a++) v.push(src[b * w + a]);
    return v.sort((a, b) => a - b)[v.length >> 1];
  };
  const faults: number[] = [];
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k++) {
      // cheap test first: a fault stands out from the point beside it or above it
      const jump = Math.max(x ? Math.abs(src[k] - src[k - 1]) : 0, y ? Math.abs(src[k] - src[k - w]) : 0, x < w - 1 ? Math.abs(src[k] - src[k + 1]) : 0, y < h - 1 ? Math.abs(src[k] - src[k + w]) : 0);
      if (jump > gross && Math.abs(src[k] - median(x, y)) > gross) faults.push(k);
    }
  // around a fault the filling has left ripples: there the test is stricter
  const done = new Set<number>();
  for (const k of faults)
    for (let y = Math.max(0, Math.floor(k / w) - 6); y <= Math.min(h - 1, Math.floor(k / w) + 6); y++)
      for (let x = Math.max(0, (k % w) - 6); x <= Math.min(w - 1, (k % w) + 6); x++) {
        const q = y * w + x;
        if (done.has(q)) continue;
        done.add(q);
        const m = median(x, y);
        if (Math.abs(src[q] - m) > fine) out[q] = m;
      }
  return out;
}

/** Heights at tile coordinates from decoded terrarium pixels (RGBA) of a w×h mosaic whose corner is tx0, ty0. */
export function terrainFrom(px: ArrayLike<number>, w: number, h: number, tx0: number, ty0: number, f: TerrainFrame, size: number): Terrain {
  // Polders stay: the deepest is at −7 m.
  const raw = decodeHeights(px, w, h, tileSizeM(f.lat, f.z) / 256, f.sea || -8);
  const at = (x: number, y: number) => raw[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  const data = new Float32Array(size * size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const fx = (f.x0 + (f.n * i) / (size - 1) - tx0) * 256 - 0.5;
      const fy = (f.y0 + (f.n * j) / (size - 1) - ty0) * 256 - 0.5;
      const x = Math.floor(fx);
      const y = Math.floor(fy);
      const u = fx - x;
      const v = fy - y;
      data[j * size + i] = (at(x, y) * (1 - u) + at(x + 1, y) * u) * (1 - v) + (at(x, y + 1) * (1 - u) + at(x + 1, y + 1) * u) * v;
    }
  return { data, size, ...f };
}

/** Terrain within a circle; null when no tile could be read. */
export async function loadTerrain(lat: number, lon: number, radiusM: number, signal: AbortSignal, size = 448): Promise<Terrain | null> {
  const f = terrainFrame(lat, lon, radiusM);
  const tx0 = Math.floor(f.x0);
  const ty0 = Math.floor(f.y0);
  const tx1 = Math.floor(f.x0 + f.n);
  const ty1 = Math.floor(f.y0 + f.n);
  const w = (tx1 - tx0 + 1) * 256;
  const h = (ty1 - ty0 + 1) * 256;
  const ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
  const max = 2 ** f.z;
  const jobs: { x: number; y: number }[] = [];
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) if (y >= 0 && y < max) jobs.push({ x, y });
  let got = 0;
  await pool(jobs, 6, async ({ x, y }) => {
    const bmp = await tileImage(DEM(f.z, ((x % max) + max) % max, y), signal);
    if (!bmp) return;
    ctx.drawImage(bmp, (x - tx0) * 256, (y - ty0) * 256);
    bmp.close();
    got++;
  });
  if (signal.aborted || got === 0 || got < jobs.length * 0.7) return null;
  return terrainFrom(ctx.getImageData(0, 0, w, h).data, w, h, tx0, ty0, f, size);
}

/** Open water, from its height: the tiles give the sea as zero or with its bottom, cut at −8 m on loading. */
export const isWater = (t: Terrain, h: number) => (t.sea ? h < t.sea + 0.6 : Math.abs(h) < 0.3 || h < -7.9);

/** Bilinear height, m; null outside the square. */
export function heightAt(t: Terrain, lat: number, lon: number): number | null {
  const m = 2 ** t.z;
  let x = lonToX(lon, t.z) - t.x0;
  if (x < 0) x += m;
  else if (x > m) x -= m;
  const u = (x / t.n) * (t.size - 1);
  const v = ((latToY(lat, t.z) - t.y0) / t.n) * (t.size - 1);
  if (!(u >= 0 && v >= 0 && u <= t.size - 1 && v <= t.size - 1)) return null;
  const i = Math.min(t.size - 2, Math.floor(u));
  const j = Math.min(t.size - 2, Math.floor(v));
  const a = u - i;
  const b = v - j;
  const d = t.data;
  const k = j * t.size + i;
  return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + t.size] * (1 - a) + d[k + t.size + 1] * a) * b;
}
