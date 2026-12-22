import type { Ring } from "@/lib/model/types";
import type { MapStyleId } from "@/state/store";

export type Tone = "dark" | "light";

/** Base maps on which bright rings read well; the others need the darker set. */
export const mapTone = (style: MapStyleId): Tone => (style === "buio" || style === "satellite" ? "dark" : "light");

const ON_LIGHT: Record<string, string> = {
  fireball: "#a8481a",
  "psi-200": "#4a120d",
  "psi-50": "#651c12",
  "psi-20": "#7f2418",
  "psi-10": "#a53a1c",
  "psi-5": "#b4560f",
  "psi-3": "#94600a",
  "psi-2": "#7d5a10",
  "psi-1": "#5f5134",
  "psi-0.5": "#6b6455",
  burn3: "#c03a0a",
  ignite: "#955600",
  burn2: "#7a5608",
  burn1: "#69552a",
  crater: "#4b443a",
  surge: "#3b5663",
  emp: "#3f51b5",
};

export function ringColor(r: Pick<Ring, "id" | "group" | "color">, tone: Tone): string {
  if (tone === "dark") return r.color;
  if (ON_LIGHT[r.id]) return ON_LIGHT[r.id];
  if (r.group === "radiation") return Number(r.id.slice(3)) >= 4 ? "#0b6b5d" : "#2a7d69";
  return r.group === "blast" ? "#8a4a16" : r.color;
}

const FALLOUT: Record<Tone, string[]> = {
  // from the lowest to the highest level: the most dangerous one stands out most from the map
  dark: ["#4b5d1f", "#6f8424", "#98a83a", "#c3c865", "#e3df9c", "#f1efcc", "#f7f6e6"],
  light: ["#a7b04a", "#8f9c33", "#768624", "#5d6f1b", "#475715", "#333f10", "#222b0a"],
};

/** Colour of contour i of n, counted from the outermost. */
export function falloutColor(i: number, n: number, tone: Tone): string {
  const ramp = FALLOUT[tone];
  return ramp[n <= 1 ? 3 : Math.round((i / (n - 1)) * (ramp.length - 1))];
}
