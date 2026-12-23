import { nest, type City } from "@/data/cities";
import { loadCities } from "@/data/loadCities";
import { computeEffects, onTerrain } from "@/lib/model/effects";
import { estimateHarm } from "@/lib/model/harm";
import { isLand } from "@/lib/model/land";
import type { Terrain } from "@/lib/terrain";
import type { Detonation, Population, ResolvedAtmo, Thresholds } from "@/lib/model/types";

export type HarmRequest = {
  reqId: number;
  dets: Detonation[];
  atmos: ResolvedAtmo[];
  thr: Thresholds;
  pop: Population;
  /** Key of the terrain of each burst, and those not sent before. */
  terrains: (string | null)[];
  fresh: Record<string, Terrain>;
};

let cities: Promise<City[]> | null = null;
let latest = 0;
/** Terrains of the last request: the page sends again whatever is not among them. */
let known: Record<string, Terrain> = {};

self.onmessage = async (ev: MessageEvent<HarmRequest>) => {
  const { reqId, dets, atmos, thr, pop, terrains, fresh } = ev.data;
  latest = reqId;
  const all = { ...known, ...fresh };
  known = Object.fromEntries(terrains.flatMap((k) => (k && all[k] ? [[k, all[k]]] : [])));
  const here = known;
  try {
    cities ??= loadCities().then(nest);
    const list = await cities;
    if (reqId !== latest) return; // a newer request arrived while the catalogue was loading
    const flat = dets.map((d, i) => computeEffects(d, atmos[i], thr));
    const effects = flat.map((e, i) => onTerrain(e, terrains[i] ? here[terrains[i]] : null));
    const harm = estimateHarm(effects, list, pop, thr.windowH, isLand);
    if (harm.relief) {
      const h = estimateHarm(flat, list, pop, thr.windowH, isLand);
      harm.relief.flatDeaths = h.deaths + h.falloutDeaths;
      harm.relief.flatInjuries = h.injuries;
    }
    const transfer: Transferable[] = harm.grid ? [harm.grid.deathDensity.buffer] : [];
    (self as unknown as Worker).postMessage({ reqId, harm }, transfer);
  } catch (e) {
    cities = null;
    self.postMessage({ reqId, error: e instanceof Error ? e.message : String(e) });
  }
};
