import { LAND_H, LAND_RLE, LAND_W } from "@/data/landmask";

let mask: Uint8Array | null = null;

function decode(): Uint8Array {
  const bin = atob(LAND_RLE);
  const out = new Uint8Array(LAND_W * LAND_H);
  let p = 0;
  for (let y = 0; y < LAND_H; y++) {
    let x = 0;
    let land = 0;
    while (x < LAND_W) {
      let n = 0;
      let shift = 0;
      let b: number;
      do {
        b = bin.charCodeAt(p++);
        n |= (b & 127) << shift;
        shift += 7;
      } while (b & 128);
      if (land) out.fill(1, y * LAND_W + x, y * LAND_W + x + n);
      x += n;
      land ^= 1;
    }
  }
  return out;
}

/** True on land, false on seas and large lakes. Cells of 0.1° (≈ 11 km): coastlines are approximate. */
export function isLand(lat: number, lon: number): boolean {
  mask ??= decode();
  const x = Math.floor((((lon + 180) % 360) + 360) % 360 * 10);
  const y = Math.min(LAND_H - 1, Math.max(0, Math.floor((90 - lat) * 10)));
  return mask[y * LAND_W + Math.min(x, LAND_W - 1)] === 1;
}
