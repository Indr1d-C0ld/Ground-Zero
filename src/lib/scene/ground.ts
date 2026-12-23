/** What hills do to the effects, packed as a picture for the graphics card. Pure, so it can be tested without one. */
import type { Effects } from "@/lib/model/effects";
import { slopePsi } from "@/lib/model/relief";

/**
 * Polar table, one row per bearing (clockwise from north) and one column per step of distance. Four bytes a point:
 * factor on the overpressure as log2 (see `packGain`), factor on the heat, share of the fireball in view, spare.
 */
export type GroundTable = { data: Uint8Array<ArrayBuffer>; steps: number; bearings: number; radiusM: number };

/** Factors from 1/8 to 4 in a byte; exactly 1 falls on 153. */
export const packGain = (k: number) => Math.round(Math.min(1, Math.max(0, (Math.log2(k) + 3) / 5)) * 255);
export const unpackGain = (b: number) => 2 ** ((b / 255) * 5 - 3);

const DEG = 40;

export function groundTable(e: Effects): GroundTable | null {
  if (!e.shield) return null;
  const { steps, bearings, radiusM, seen, slope, scatter } = e.shield.table();
  // at one distance the pressure on flat ground is the same all around: the factor depends on the slope alone
  const wide = 2 * DEG + 1;
  const gain = new Uint8Array(steps * wide);
  const air = new Float32Array(steps);
  for (let i = 0; i < steps; i++) {
    const flat = Math.min(e.lut.psi(Math.max(1, (i * radiusM) / (steps - 1))), 1e4);
    for (let d = -DEG; d <= DEG; d++) gain[i * wide + d + DEG] = packGain(flat > 0 ? slopePsi(flat, d) / flat : 1);
    air[i] = scatter(i);
  }
  const data = new Uint8Array(steps * bearings * 4);
  // whole pixels at once: this runs at every movement of a slider
  const px = new Uint32Array(data.buffer);
  for (let a = 0, k = 0; a < bearings; a++)
    for (let i = 0; i < steps; i++, k++) {
      const v = seen[k];
      const s = (slope[k] < -DEG ? -DEG : slope[k] > DEG ? DEG : slope[k]) + DEG;
      const s0 = s >= wide - 1 ? wide - 2 : s | 0;
      const g = i * wide + s0;
      const blast = (gain[g] + (gain[g + 1] - gain[g]) * (s - s0) + 0.5) | 0;
      const heat = ((v + (1 - v) * air[i]) * 255 + 0.5) | 0;
      px[k] = blast | (heat << 8) | (((v * 255 + 0.5) | 0) << 16) | 0xff000000; // little endian, like every machine with WebGL 2
    }
  return { data, steps, bearings, radiusM };
}
