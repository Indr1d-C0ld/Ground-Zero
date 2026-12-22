import { nest, type City } from "@/data/cities";
import { loadCities } from "@/data/loadCities";
import { computeEffects } from "@/lib/model/effects";
import { estimateHarm } from "@/lib/model/harm";
import { isLand } from "@/lib/model/land";
import type { Detonation, Population, ResolvedAtmo, Thresholds } from "@/lib/model/types";

export type HarmRequest = { reqId: number; dets: Detonation[]; atmos: ResolvedAtmo[]; thr: Thresholds; pop: Population };

let cities: Promise<City[]> | null = null;
let latest = 0;

self.onmessage = async (ev: MessageEvent<HarmRequest>) => {
  const { reqId, dets, atmos, thr, pop } = ev.data;
  latest = reqId;
  try {
    cities ??= loadCities().then(nest);
    const list = await cities;
    if (reqId !== latest) return; // a newer request arrived while the catalogue was loading
    const effects = dets.map((d, i) => computeEffects(d, atmos[i], thr));
    const harm = estimateHarm(effects, list, pop, thr.windowH, isLand);
    const transfer: Transferable[] = harm.grid ? [harm.grid.deathDensity.buffer] : [];
    (self as unknown as Worker).postMessage({ reqId, harm }, transfer);
  } catch (e) {
    cities = null;
    self.postMessage({ reqId, error: e instanceof Error ? e.message : String(e) });
  }
};
