/** Il fallout con un vento per ogni strato della nube. */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { cloudDims } from "@/lib/physics/core";
import { falloutAt, fanCells, fanRadii, fieldReader, frontLine, hotBearing, makePlume, plumeContour, plumeToLatLon, rateAt, reachKm, type Plume } from "@/lib/physics/fallout";
import { effectiveWind, falloutLayers, meanWind, type WindLevel } from "@/lib/physics/wind";
import { computeEffects, resolveAtmo } from "@/lib/model/effects";
import type { Detonation, WeatherSnap } from "@/lib/model/types";
import { decodeScenario, DEFAULT_ENV, DEFAULT_THR, encodeScenario, presetScenario } from "@/state/store";

const V = 15 / 2.23694;
/** Wind that turns evenly from the ground to 24 km. */
const turning = (deg: number, ms = V): WindLevel[] => Array.from({ length: 25 }, (_, i) => ({ h: i * 1000, ms, from: (270 + (deg * i) / 24 + 720) % 360 }));
/** Winds aloft over Hiroshima on 22 December 2026, 20 UTC, from Open-Meteo. */
const HIROSHIMA: WindLevel[] = [[10, 1.8, 9], [869, 2.5, 246], [1555, 7.9, 222], [3105, 10.7, 270], [4311, 26.2, 274], [5684, 32.2, 276], [7297, 36, 278], [9265, 39, 277], [10438, 38.9, 279], [11832, 44.6, 276], [13637, 43.6, 276], [16177, 40.2, 264], [18428, 23.2, 254], [20541, 18.8, 263], [23781, 7.4, 278]].map(([h, ms, from]) => ({ h, ms, from }));
const plume = (kt: number, lv: WindLevel[], fan = true): Plume => {
  const c = cloudDims(kt);
  const e = effectiveWind(lv, c.baseM, c.topM);
  return makePlume({ active: true, lat: 0, lon: 0, downwindDeg: (e.from + 180) % 360, windMs: e.ms, totalKt: kt, rain: false, strength: 1, layers: fan ? falloutLayers(lv, c.baseM, c.topM) : undefined });
};
const near = (got: number, want: number, tol: number, what: string) => assert.ok(Math.abs(got / want - 1) <= tol, `${what}: ${got}, atteso ${want} ±${tol * 100}%`);
/** Whole deposit: rate times area. */
const deposit = (p: Plume) => {
  const R = p.len[95] * 1.6;
  let s = 0;
  for (let i = 0; i < 110; i++) {
    const r0 = R * (i / 110) ** 3;
    const r1 = R * ((i + 1) / 110) ** 3;
    for (let j = 0; j < 720; j++) {
      const a = ((j + 0.5) / 360) * Math.PI;
      const r = (r0 + r1) / 2;
      const [la, lo] = plumeToLatLon(p, r * Math.cos(a), r * Math.sin(a));
      s += (falloutAt(p, la, lo, 0, 168).rateH1 * (r1 * r1 - r0 * r0) * Math.PI) / 720;
    }
  }
  return s;
};
const widthDeg = (p: Plume, level: number) => {
  const rays = fanRadii(p, level, "rate", 0, 168);
  const half = Math.max(...rays.map((r) => r.km)) / 2;
  const inside = rays.filter((r) => r.km > half).map((r) => ((r.deg - p.downwindDeg + 540) % 360) - 180);
  return Math.max(...inside) - Math.min(...inside);
};

describe("venti a strati", () => {
  test("le quote dell'attività sommano a uno, nove decimi nel cappello (§9.61)", () => {
    for (const kt of [1, 100, 15_000])
      for (const d of [0, 120, -400]) {
        const c = cloudDims(kt);
        const l = falloutLayers(turning(d), c.baseM, c.topM);
        near(l.reduce((s, x) => s + x.share, 0), 1, 1e-9, "somma");
        near(l.filter((x) => x.h > c.baseM).reduce((s, x) => s + x.share, 0), 0.9, 1e-9, "cappello");
        assert.ok(l.length <= 60, `${l.length} strati`);
      }
  });
  test("con un vento uniforme si ritrova la tabella del manuale", () => {
    for (const kt of [1, 100, 1000, 15_000]) {
      const one = plume(kt, turning(0), false);
      const many = plume(kt, turning(0));
      for (const level of [1000, 100, 10]) near(reachKm(many, level, "rate", 0, 168), reachKm(one, level, "rate", 0, 168), 0.01, `${kt} kt, ${level} rad/h`);
      for (const f of [0.02, 0.2, 0.5, 0.8]) {
        const x = one.len[60] * f;
        const [la, lo] = plumeToLatLon(one, x, one.half[60] * 0.3);
        near(falloutAt(many, la, lo, 0, 168).rateH1, rateAt(one, x, one.half[60] * 0.3), 0.01, `${kt} kt a ${x.toFixed(0)} km`);
      }
    }
  });
  test("la radioattività depositata non cambia: gli strati la spostano soltanto", () => {
    for (const kt of [15, 1000]) {
      const lv = turning(180);
      const p = plume(kt, lv);
      // the same slices, all pointing the same way
      const c = cloudDims(kt);
      const straight = makePlume({ ...p, layers: falloutLayers(lv, c.baseM, c.topM).map((l) => ({ ...l, downwindDeg: p.downwindDeg })) });
      near(deposit(p), deposit(straight), 0.03, `${kt} kt`);
    }
  });
  test("se il vento gira il pennacchio è più largo e più corto (§9.99)", () => {
    const flat = plume(1000, turning(0));
    let reach = reachKm(flat, 100, "rate", 0, 168);
    let width = widthDeg(flat, 100);
    for (const d of [60, 120, 180]) {
      const p = plume(1000, turning(d));
      const r = reachKm(p, 100, "rate", 0, 168);
      const w = widthDeg(p, 100);
      assert.ok(r < reach && w > width, `${d}°: ${r} km, ${w}°`);
      [reach, width] = [r, w];
    }
  });
  test("ogni strato segue il suo vento medio: il ventaglio sta fra le derive della nube", () => {
    // west wind below 9 km, south wind above
    const lv: WindLevel[] = [0, 8999, 9001, 24_000].map((h, i) => ({ h, ms: 15, from: i < 2 ? 270 : 180 }));
    const p = plume(1000, lv);
    const c = cloudDims(1000);
    const bearing = (h: number) => { const v = meanWind(lv, h, 400); return (Math.atan2(v.x, v.y) * 180) / Math.PI; };
    const hot = hotBearing(p);
    assert.ok(hot > bearing(c.topM) - 4 && hot < bearing(c.baseM) + 4, `${hot}° fra ${bearing(c.topM)}° e ${bearing(c.baseM)}°`);
  });
  test("lungo ogni direzione rateo e dose calano sempre", () => {
    for (const p of [plume(1000, turning(300)), plume(15, turning(500)), plume(15_000, turning(0)), plume(1000, turning(-120))])
    for (let a = 0; a < 360; a += 7)
      for (let r = 0.1, prev = [Infinity, Infinity]; r < 2000; r *= 1.12) {
        const [la, lo] = plumeToLatLon(p, r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180));
        const f = falloutAt(p, la, lo, 0, 168);
        assert.ok(f.rateH1 <= prev[0] * 1.001 && f.dose <= prev[1] * 1.001, `${a}°, ${r.toFixed(1)} km: ${prev} → ${f.rateH1},${f.dose}`);
        prev = [f.rateH1, f.dose];
      }
  });
  test("le curve passano per il loro livello e le celle coprono la loro area", () => {
    const p = plume(300, turning(150));
    const poly = plumeContour(p, 100, "dose", 0, 168);
    let hit = 0;
    for (const [la, lo] of poly) if (Math.abs(falloutAt(p, la, lo, 0, 168).dose / 100 - 1) < 0.1) hit++;
    assert.ok(hit > poly.length * 0.85, `${hit} punti su ${poly.length}`);
    const K = 111.195;
    let area = 0;
    poly.forEach(([y, x], i) => { const [v, u] = poly[(i + 1) % poly.length]; area += ((x * v - u * y) * K * K) / 2; });
    near(fanCells(p, 100, 0, 168).reduce((s, c) => s + c.km2, 0), Math.abs(area), 0.05, "area");
    assert.ok(frontLine(p, 5).every(([a, b]) => Number.isFinite(a) && Number.isFinite(b)));
  });
  test("tagliare la nube più fine non cambia il risultato", () => {
    for (const kt of [15, 300, 5000])
      for (const lv of [turning(120, 10), turning(-300), HIROSHIMA]) {
        const c = cloudDims(kt);
        const p = plume(kt, lv);
        const q = makePlume({ ...p, strength: 1, layers: falloutLayers(lv, c.baseM, c.topM, 4) });
        near(reachKm(p, 100, "dose", 0, 168), reachKm(q, 100, "dose", 0, 168), 0.06, `${kt} kt, portata`);
        const area = (x: Plume) => fanCells(x, 100, 0, 168).reduce((s, k) => s + k.km2, 0);
        near(area(p), area(q), 0.03, `${kt} kt, area dei 100 rad`);
      }
  });
  test("il fronte avanza con le ore e l'immagine segue i valori veri", () => {
    const p = plume(300, HIROSHIMA);
    const far = (t: number) => Math.max(...frontLine(p, t).map(([a, b]) => Math.hypot(a, b)));
    assert.ok(far(1) < far(3) && far(3) < far(8));
    const read = fieldReader(p, "dose", 0, 168);
    const off: number[] = [];
    for (let i = 0; i < 3000; i++) {
      const la = -3 + ((i * 0.618034) % 1) * 4;
      const lo = -1.5 + (i / 3000) * 4;
      const v = falloutAt(p, la, lo, 0, 168).dose;
      if (v > 5) off.push(Math.abs(Math.log(read(la, lo) / v)));
    }
    off.sort((a, b) => a - b);
    assert.ok(off.length > 200 && off[off.length >> 1] < 0.03, `errore mediano ${off[off.length >> 1]} su ${off.length} punti`);
  });
  test("calma, inversioni e quote mancanti non rompono nulla", () => {
    const odd: WindLevel[][] = [
      turning(0, 0), turning(1500), [0, 5000, 5001, 24_000].map((h, i) => ({ h, ms: 10, from: i < 2 ? 90 : 270 })), [0, 800, 1500].map((h) => ({ h, ms: 5, from: 10 })),
    ];
    for (const lv of odd)
      for (const kt of [0.01, 50, 100_000]) {
        const p = plume(kt, lv);
        for (const v of [reachKm(p, 10, "dose", 0, 168), hotBearing(p), ...plumeContour(p, 10, "dose", 0, 168).flat()]) assert.ok(Number.isFinite(v), `${kt} kt`);
      }
  });
  test("scenario: strati, vento medio, link vecchi e casi storici", () => {
    const aloft = turning(150);
    const w = { aloft, windMs: 3, windFromDeg: 90 } as WeatherSnap;
    const d: Detonation = { id: "t", lat: 45, lon: 9, place: "", weaponId: "x", yieldKt: 1000, fission: 0.5, burst: "surface", hobM: 0, burialM: 0, waterDepthM: 0, soil: "secco", delayS: 0 };
    const at = (windMode: "strati" | "quota") => computeEffects(d, resolveAtmo({ ...DEFAULT_ENV, windMode }, w, 1000), DEFAULT_THR);
    assert.equal(DEFAULT_ENV.windMode, "strati");
    assert.ok(at("strati").plume.fan && !at("quota").plume.fan);
    assert.equal(at("strati").atmo.windMs, at("quota").atmo.windMs);
    // without winds aloft the wind at the ground is used, as before
    assert.equal(resolveAtmo(DEFAULT_ENV, { ...w, aloft: undefined }, 1000).layers, undefined);
    const s = presetScenario("bravo");
    assert.equal(s.env.windMode, "manual");
    const old = decodeScenario(encodeScenario({ ...s, env: { ...s.env, windMode: "quota" } }))!;
    assert.equal(old.env.windMode, "quota");
  });
  test("il lavoro resta contenuto anche se il vento gira molto", () => {
    // cost = slices × bearings; timing it would depend on the machine
    for (const kt of [1, 300, 20_000])
      for (const d of [30, 180, 700, -1500]) {
        const p = plume(kt, turning(d));
        const work = p.fan!.slices.length * fanRadii(p, 100, "dose", 0, 168).length;
        assert.ok(work < 16_000, `${kt} kt, ${d}°: ${p.fan!.slices.length} strati, ${work} letture per giro`);
      }
  });
});
