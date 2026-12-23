import { useEffect, useMemo } from "react";
import { create } from "zustand";
import type { Effects } from "@/lib/model/effects";
import { loadTerrain, type Terrain } from "@/lib/terrain";

type Slot = Terrain | "loading" | "missing";

/** Terrains read so far, newest last. Shared by the map, the comparison and the report. */
const useSlots = create<{ slots: Record<string, Slot> }>(() => ({ slots: {} }));
const KEEP = 24;

/** Radii go in steps of a quarter, so that a slider does not ask for new tiles at every move. */
const stepped = (m: number) => Math.min(600_000, Math.round(1000 * 1.25 ** Math.ceil(Math.log(Math.max(m, 1000) / 1000) / Math.log(1.25))));
const place = (e: Effects) => `${e.det.lat.toFixed(5)},${e.det.lon.toFixed(5)}`;
const keyOf = (e: Effects) => `${place(e)},${stepped(e.outerM * 1.05)}`;

function put(key: string, slot: Slot) {
  useSlots.setState((s) => {
    const rest = Object.entries(s.slots).filter(([k]) => k !== key);
    return { slots: Object.fromEntries([...rest.slice(-KEEP), [key, slot]]) };
  });
}

function read(e: Effects, key: string) {
  put(key, "loading");
  loadTerrain(e.det.lat, e.det.lon, stepped(e.outerM * 1.05), new AbortController().signal)
    .catch(() => null)
    .then((t) => put(key, t ?? "missing"));
}

/** Forgets the failed readings, so they are tried again. */
export const retryTerrain = () => useSlots.setState((s) => ({ slots: Object.fromEntries(Object.entries(s.slots).filter(([, v]) => v !== "missing")) }));

export type Relief = {
  state: "spento" | "carico" | "pronto" | "assente";
  /** One per burst, null where it is not available yet. */
  list: (Terrain | null)[];
  keys: (string | null)[];
};

/** Terrain around each burst; reads the missing ones when the scenario asks for it. */
export function useTerrain(effects: Effects[], on: boolean): Relief {
  const slots = useSlots((s) => (on ? s.slots : null));
  const wanted = useMemo(() => effects.map(keyOf).join("|"), [effects]);
  useEffect(() => {
    if (!on) return;
    const t = window.setTimeout(() => {
      const have = useSlots.getState().slots;
      for (const e of effects) if (!e.contained && !have[keyOf(e)]) read(e, keyOf(e));
    }, 200);
    return () => window.clearTimeout(t);
  }, [on, wanted, slots]);
  return useMemo(() => {
    if (!on || !slots) return { state: "spento", list: [], keys: [] };
    const keys = effects.map((e) => {
      const exact = keyOf(e);
      if (typeof slots[exact] === "object") return exact;
      // while a wider or narrower one loads, keep the terrain already read at the same point
      return Object.keys(slots).findLast((k) => k.startsWith(`${place(e)},`) && typeof slots[k] === "object") ?? null;
    });
    const all = effects.filter((e) => !e.contained).map((e) => slots[keyOf(e)]);
    return {
      state: all.some((s) => s === undefined || s === "loading") ? "carico" : all.some((s) => s === "missing") ? "assente" : "pronto",
      list: keys.map((k) => (k ? (slots[k] as Terrain) : null)),
      keys,
    };
  }, [on, slots, effects]);
}
