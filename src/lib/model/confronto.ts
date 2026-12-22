/** The fallout model against six real tests: only yield, fission share and measured winds go in. */
import { PROVE, type Prova } from "@/data/ricadute";
import { cloudDims } from "@/lib/physics/core";
import { fanRadii, makePlume, type Plume } from "@/lib/physics/fallout";
import { effectiveWind, falloutLayers, type WindLevel } from "@/lib/physics/wind";

export type Misura = { km2: number; km: number; deg: number };

function measure(p: Plume, rate: number): Misura {
  const rays = fanRadii(p, rate, "rate", 0, 168);
  let km2 = 0;
  rays.forEach((a, i) => {
    const b = rays[(i + 1) % rays.length];
    km2 += (a.km * b.km * Math.sin((((b.deg - a.deg + 360) % 360) * Math.PI) / 180)) / 2;
  });
  const tip = rays.reduce((a, b) => (b.km > a.km ? b : a));
  return { km2, km: tip.km, deg: tip.deg };
}

/** Winds at the time of the burst, by height above the ground. */
export const trialWinds = (t: Prova): WindLevel[] => t.venti.map(([ft, from, mph]) => ({ h: (ft - t.sitoFt) * 0.3048, from, ms: mph * 0.44704 }));

/** Contours of one test. `ground` replaces the factor of the test, to see what another one would give. */
export function runTrial(t: Prova, mode: "strati" | "medio", ground = t.terreno): Misura[] {
  const { baseM, topM } = cloudDims(t.kt);
  const levels = trialWinds(t);
  const eff = effectiveWind(levels, baseM, topM);
  const downwindDeg = (eff.from + 180) % 360;
  // two equal halves along the mean wind: one wind, read with the same machinery
  const half = { h: baseM, ms: eff.ms, downwindDeg, share: 0.5 };
  const layers = mode === "strati" ? falloutLayers(levels, baseM, topM) : [half, half];
  const p = makePlume({ active: true, lat: 0, lon: 0, downwindDeg, windMs: eff.ms, totalKt: t.kt, rain: false, strength: t.fissione * ground, layers });
  return t.curve.map((c) => measure(p, c.rate));
}

export type Riga = { test: string; rate: number; oss: Misura; strati: Misura; medio: Misura; dnaf1: Misura | null; delfic: Misura | null };

export function trialRows(): Riga[] {
  return PROVE.flatMap((t) => {
    const strati = runTrial(t, "strati");
    const medio = runTrial(t, "medio");
    return t.curve.map((c, i) => {
      const at = (k: number): Misura | null => (c.km2[k] == null ? null : { km2: c.km2[k]!, km: c.km[k]!, deg: c.deg[k]! });
      return { test: t.nome, rate: c.rate, oss: at(0)!, strati: strati[i], medio: medio[i], dnaf1: at(1), delfic: at(2) };
    });
  });
}

export type Modello = "strati" | "medio" | "dnaf1" | "delfic";
/** Typical factor by which a model misses (geometric mean), how many contours fall within a factor 2, mean angle; on the contours all models give. */
export function trialScore(rows: Riga[], m: Modello) {
  const common = rows.filter((r) => r.dnaf1 && r.delfic);
  const ln = (k: "km" | "km2") => common.map((r) => Math.abs(Math.log(r[m]![k] / r.oss[k])));
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const within = (a: number[]) => a.filter((x) => x <= Math.LN2).length;
  const angle = common.map((r) => Math.abs(((r[m]!.deg - r.oss.deg + 540) % 360) - 180));
  return { n: common.length, km: Math.exp(mean(ln("km"))), km2: Math.exp(mean(ln("km2"))), kmIn2: within(ln("km")), km2In2: within(ln("km2")), deg: mean(angle) };
}
