import { createContext, createElement, useContext, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { computeEffects, resolveAtmo, type Effects } from "@/lib/model/effects";
import type { Harm } from "@/lib/model/harm";
import type { ResolvedAtmo } from "@/lib/model/types";
import { useStore } from "@/state/store";
import { weatherKey } from "@/lib/weatherKey";

export type Simulation = {
  effects: Effects[];
  active: Effects;
  atmos: ResolvedAtmo[];
  harm: Harm | null;
  computing: boolean;
  error: string | null;
  /** Request to frame the map. Travels with the results, so the map never frames the previous scenario. */
  fitToken: number;
};

export const SimContext = createContext<Simulation | null>(null);

export function useSim(): Simulation {
  const s = useContext(SimContext);
  if (!s) throw new Error("SimContext missing");
  return s;
}

/** Runs the model and hands it to the panels. Kept out of App so that a new result does not re-render the whole page. */
export function SimulationProvider({ children }: { children: ReactNode }) {
  return createElement(SimContext.Provider, { value: useSimulationEngine() }, children);
}

function useSimulationEngine(): Simulation {
  // Deferred: a slider moves at once, map and panels follow as fast as they can and skip the steps in between.
  const dets = useDeferredValue(useStore((s) => s.dets));
  const activeId = useDeferredValue(useStore((s) => s.activeId));
  const env = useDeferredValue(useStore((s) => s.env));
  const thr = useDeferredValue(useStore((s) => s.thr));
  const pop = useDeferredValue(useStore((s) => s.pop));
  const weather = useDeferredValue(useStore((s) => s.weather));
  const fitToken = useDeferredValue(useStore((s) => s.fitToken));

  const atmos = useMemo(
    () =>
      dets.map((d) => {
        const w = weather[weatherKey(d.lat, d.lon)];
        return resolveAtmo(env, w && w !== "error" ? w : null);
      }),
    [dets, env, weather],
  );
  const effects = useMemo(() => dets.map((d, i) => computeEffects(d, atmos[i], thr)), [dets, atmos, thr]);
  const active = effects.find((e) => e.det.id === activeId) ?? effects[0];

  const [harm, setHarm] = useState<Harm | null>(null);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const worker = useRef<Worker | null>(null);
  const req = useRef(0);

  useEffect(() => {
    const w = new Worker(new URL("../workers/harm.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    w.onmessage = (ev: MessageEvent<{ reqId: number; harm?: Harm; error?: string }>) => {
      if (ev.data.reqId !== req.current) return;
      setError(ev.data.error ?? null);
      if (ev.data.harm) setHarm(ev.data.harm);
      setComputing(false);
    };
    return () => w.terminate();
  }, []);

  useEffect(() => {
    const id = ++req.current;
    setComputing(true);
    const t = window.setTimeout(() => {
      worker.current?.postMessage({ reqId: id, dets, atmos, thr, pop });
    }, 120);
    return () => window.clearTimeout(t);
  }, [dets, atmos, thr, pop]);

  return useMemo(() => ({ effects, active, atmos, harm, computing, error, fitToken }), [effects, active, atmos, harm, computing, error, fitToken]);
}
