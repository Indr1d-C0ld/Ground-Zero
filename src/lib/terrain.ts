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
  const sea = BASINS.find(([s, n, w, e]) => lat > s && lat < n && lon > w && lon < e)?.[4] ?? 0;
  return { sea, z, x0: lonToX(lon, z) - half * k, y0: latToY(lat, z) - half * k, n: 2 * half * k, lat, lon, radiusM };
}

/** Heights at tile coordinates from decoded terrarium pixels (RGBA) of a w×h mosaic whose corner is tx0, ty0. */
export function terrainFrom(px: ArrayLike<number>, w: number, h: number, tx0: number, ty0: number, f: TerrainFrame, size: number): Terrain {
  const at = (x: number, y: number) => {
    const i = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4;
    return px[i + 3] === 0 ? 0 : px[i] * 256 + px[i + 1] + px[i + 2] / 256 - 32768;
  };
  // The tiles also hold the bottom of the sea. Polders stay: the deepest is at −7 m.
  const floor = f.sea || -8;
  const data = new Float32Array(size * size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const fx = (f.x0 + (f.n * i) / (size - 1) - tx0) * 256 - 0.5;
      const fy = (f.y0 + (f.n * j) / (size - 1) - ty0) * 256 - 0.5;
      const x = Math.floor(fx);
      const y = Math.floor(fy);
      const u = fx - x;
      const v = fy - y;
      const h = (at(x, y) * (1 - u) + at(x + 1, y) * u) * (1 - v) + (at(x, y + 1) * (1 - u) + at(x + 1, y + 1) * u) * v;
      data[j * size + i] = Math.max(floor, h);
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
