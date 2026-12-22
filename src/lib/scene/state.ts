/**
 * What the 3D scene shows at a given instant, from the same numbers as the 2D map.
 * Pure function of the computed effects and of time, so it can be tested without a GPU.
 * All lengths in metres, heights above the ground at ground zero.
 */
import { cloudTopAt, solveRadius } from "@/lib/physics/core";
import type { Effects } from "@/lib/model/effects";

export type SceneKind = "air" | "surface" | "buried" | "water";

export type SceneState = {
  /** Nothing has happened yet. */
  before: boolean;
  kind: SceneKind;
  fireballR: number;
  fireballY: number;
  /** Radiated power relative to the second maximum (Glasstone eq. 7.86 shape). */
  power: number;
  /** 1 = incandescent, 0 = cold. Drives the glow inside the cloud. */
  heat: number;
  shockR: number;
  shockPsi: number;
  shockOpacity: number;
  capY: number;
  capR: number;
  capH: number;
  capOpacity: number;
  stemR: number;
  stemOpacity: number;
  /** Dust raised by the blast wind along the ground. */
  skirtR: number;
  skirtH: number;
  skirtOpacity: number;
  /** Condensation shell behind the shock, only in humid air. */
  shellR: number;
  shellOpacity: number;
  /** Distance reached by falling fallout, downwind from ground zero. */
  falloutFrontM: number;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Normalised thermal pulse after breakaway: P/Pmax = 2τ² / (1 + τ⁴), τ = t / t_max. */
export function thermalPower(tau: number): number {
  return tau <= 0 ? 0 : (2 * tau * tau) / (1 + tau ** 4);
}

/** The scene can be drawn for bursts that shape the lower atmosphere above ground. */
export function canShow3d(e: Effects): boolean {
  return !e.contained && !(e.det.burst === "high" && e.hobM > 30_000);
}

/** Half side of the area worth showing. */
export function sceneRadiusM(e: Effects): number {
  const r1 = solveRadius(e.psiAt, 1, 1, 60_000 * Math.cbrt(e.yieldKt));
  return clamp(Math.max(e.cloud.radiusM * 2.4, e.cloud.topM * 1.5, r1 * 1.5, e.hobM * 2.2), 4000, 140_000);
}

export function sceneState(e: Effects, tS: number | null): SceneState {
  const kind: SceneKind = e.det.burst === "underwater" ? "water" : e.det.burst === "subsurface" ? "buried" : e.det.burst === "surface" ? "surface" : "air";
  const zero: SceneState = {
    before: true, kind, fireballR: 0, fireballY: e.hobM, power: 0, heat: 0, shockR: 0, shockPsi: 0, shockOpacity: 0,
    capY: 0, capR: 0, capH: 0, capOpacity: 0, stemR: 0, stemOpacity: 0, skirtR: 0, skirtH: 0, skirtOpacity: 0, shellR: 0, shellOpacity: 0, falloutFrontM: 0,
  };
  const t = tS == null ? -1 : tS - e.det.delayS;
  if (t <= 0) return zero;

  const tm = e.tmaxS;
  const tau = t / tm;
  const lit = kind === "air" || kind === "surface";
  const Rf = lit ? e.fireballM : e.fireballM * 0.45;
  const { topM, baseM, radiusM, riseS } = e.cloud;

  // Fireball: supersonic growth, then it cools while it rises.
  const grow = Math.min(1, (t / (tm * 0.9)) ** 0.4);
  const fireballR = Rf * grow;
  const heat = lit ? 1 - smooth(Math.log(tm * 6), Math.log(tm * 170), Math.log(t)) : 0;
  const first = Math.exp(-(((Math.log(t) - Math.log(tm * 0.02)) / 0.9) ** 2)) * 0.5;
  const power = lit ? Math.max(thermalPower(tau), first) : 0;

  // Shock front, drawn while it can still break windows.
  const shockR = e.shockRadiusAt(t);
  const psiRaw = shockR > 0 ? e.psiAt(Math.max(shockR, 1)) : 0;
  const shockPsi = Number.isFinite(psiRaw) ? psiRaw : 1e4;
  const shockOpacity = smooth(0.25, 1.2, shockPsi) * smooth(0, 1, t / (tm * 0.25));

  // Cloud: the fireball becomes the cap, climbs and spreads below the tropopause.
  const thick = Math.max(topM - baseM, Rf);
  const f = cloudTopAt(1, riseS, t);
  const startTop = e.hobM + Rf;
  const top = Math.max(startTop, mix(startTop, topM, f));
  const wide = 1 - Math.exp(-4.5 * (t / riseS) ** 0.9); // it goes on spreading for minutes after it stops climbing
  const capR = mix(fireballR, radiusM, wide * Math.min(1, f * 1.4));
  const capH = mix(fireballR * 2, thick, f ** 1.1);
  const capY = Math.max(top - capH / 2, kind === "air" ? 0 : capH * 0.3);
  const capOpacity = smooth(tm * 7, tm * 34, t) * mix(1, 0.72, smooth(riseS, riseS * 6, t)) * (1 - smooth(riseS * 14, riseS * 70, t)); // then the winds tear it apart

  // Stem: dust drawn up behind the cap. Weak when the burst is high above the ground.
  const lofted = kind === "air" ? 1 - smooth(4, 14, e.hobM / Rf) : 1;
  // §2.17: half the cloud radius below 20 kt, a fifth to a tenth in the megaton range
  const share = mix(0.5, 0.15, clamp(Math.log10(e.yieldKt / 20) / Math.log10(100)));
  const stemR = Math.min(capR * 0.6, radiusM * share) * (kind === "water" ? 1.6 : 1);
  const stemOpacity = lofted * smooth(tm * 8, tm * 40 + 4, t) * mix(1, 0.6, smooth(riseS, riseS * 5, t)) * (1 - smooth(riseS * 6, riseS * 30, t));

  // Dust behind the shock on the ground, up to where the wind can still lift it (≈2 psi).
  const r2 = solveRadius(e.psiAt, 2, 1, 60_000 * Math.cbrt(e.yieldKt));
  const skirtMax = kind === "water" ? Math.max(e.baseSurgeM * 1.6, radiusM) : Math.max(r2, Rf * 1.6);
  const tGround = Math.max(e.arrivalAt(0), tm);
  const spread = t > tGround ? Math.min(shockR * 0.97, skirtMax * (1 - Math.exp(-(t - tGround) / (e.arrivalAt(skirtMax) * 0.55 + 0.1)))) : 0;
  const skirtR = Math.max(spread, 0);
  const skirtH = Math.min(skirtR * 0.13, Rf * 0.9) + (kind === "water" ? 250 : 0) * clamp(skirtR / 800);
  const skirtOpacity = (t > tGround ? 1 : 0) * smooth(0, Rf * 0.5, skirtR) * mix(1, 0, smooth(riseS * 0.12, riseS * 1.1, t)) * (kind === "air" ? 0.7 : 1);

  // Condensation shell: rarefaction behind the shock in moist air (Crossroads Baker is the classic case).
  const wet = kind === "water" ? 1 : smooth(74, 92, e.atmo.rh);
  const shellR = shockR * 0.86;
  const shellOpacity = wet * smooth(6, 3, shockPsi) * smooth(0.7, 1.6, shockPsi) * 0.6;

  return {
    before: false, kind, fireballR, fireballY: Math.max(e.hobM, kind === "surface" ? 0 : e.hobM), power, heat,
    shockR, shockPsi, shockOpacity, capY, capR, capH, capOpacity, stemR, stemOpacity, skirtR, skirtH, skirtOpacity, shellR, shellOpacity,
    falloutFrontM: e.plume.active && t > 900 ? (e.plume.cloudRadiusKm + (t / 3600) * e.plume.windMs * 3.6) * 1000 : 0,
  };
}
