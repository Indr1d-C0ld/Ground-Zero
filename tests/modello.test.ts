/**
 * Il modello contro la letteratura e contro i casi documentati.
 *   npm test
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readFileSync } from "node:fs";
import { nest } from "@/data/cities";
import { HISTORIC } from "@/data/historic";
import { PRESETS } from "@/data/presets";
import { weaponById } from "@/data/weapons";
import { craterDims, empHorizonM, fireballRadiusM, optimumHobM, overpressurePsi, promptDoseGy, radiusForPsi } from "@/lib/physics/core";
import { arrivalH, contourHalfWidthKm, falloutAt, makePlume, plumeContour, plumeToLatLon, plumeXY, rateAt, reachKm, windowDose } from "@/lib/physics/fallout";
import { formatDist, formatPeople, formatRad, formatYield } from "@/lib/format";
import { formatRoute, parseRoute } from "@/state/router";
import { computeEffects, resolveAtmo } from "@/lib/model/effects";
import { estimateHarm } from "@/lib/model/harm";
import { isLand } from "@/lib/model/land";
import type { Detonation } from "@/lib/model/types";
import { decodeScenario, DEFAULT_ENV, DEFAULT_POP, DEFAULT_THR, encodeScenario, presetScenario } from "@/state/store";

const cities = nest(JSON.parse(readFileSync("src/data/cities.txt", "utf8")));
const MI = 1.609344;
const MPH = 1 / 2.23694;
const near = (got: number, want: number, tol: number, what = "") =>
  assert.ok(Math.abs(got / want - 1) <= tol, `${what} ${got.toPrecision(4)}, atteso ${want} ±${tol * 100}%`);
const plume = (kt: number, o: object = {}) =>
  makePlume({ active: true, lat: 0, lon: 0, downwindDeg: 90, totalKt: kt, windMs: 15 * MPH, rain: false, strength: 1, ...o });
const ENV = { ...DEFAULT_ENV, windMode: "manual" as const, atmoMode: "manual" as const };
const det = (o: Partial<Detonation>): Detonation => ({
  id: "t", lat: 45, lon: 9, place: "", weaponId: "x", yieldKt: 1000, fission: 0.5, burst: "surface", hobM: 0, burialM: 50, waterDepthM: 30, soil: "secco", delayS: 0, ...o,
});
const run = (id: string) => {
  const s = presetScenario(id);
  const e = s.dets.map((d) => computeEffects(d, resolveAtmo(s.env, null), s.thr));
  return { s, e: e[0], h: estimateHarm(e, cities, s.pop, s.thr.windowH, isLand) };
};

describe("onda d'urto", () => {
  test("raggi dei 5 psi", () => {
    near(radiusForPsi(15, 5, 580), 1600, 0.05, "Hiroshima");
    near(radiusForPsi(1000, 5, optimumHobM(1000)), 7000, 0.1, "1 Mt in aria");
    near(radiusForPsi(1000, 5, 0), 4500, 0.1, "1 Mt al suolo");
  });
  test("la quota ottimale è davvero il massimo", () => {
    for (const p of [1, 2, 3, 5, 10, 20]) {
      const best = Math.max(...Array.from({ length: 300 }, (_, i) => radiusForPsi(1, p, i * 4)));
      near(radiusForPsi(1, p, optimumHobM(1, p)), best, 0.005, `${p} psi`);
    }
  });
  test("la pressione cala con la distanza", () => {
    for (const h of [0, 580, 1830, 4000])
      for (let r = 50, prev = Infinity; r < 40_000; r *= 1.03) {
        const p = overpressurePsi(1000, r, h);
        assert.ok(p <= prev * 1.001, `quota ${h}, ${r} m`);
        prev = p;
      }
  });
});

describe("altri effetti", () => {
  test("palla di fuoco: 5700 piedi di diametro per 1 Mt (§2.05)", () => near(2 * fireballRadiusM(1000, false), 5700 * 0.3048, 0.03));
  test("radiazione pronta: 5 Gy a 0,72 km per 1 kt e 2,9 km per 1 Mt (fig. 8.33)", () => {
    near(promptDoseGy(1, 1, 720), 5, 0.05);
    near(promptDoseGy(1000, 1, 2870), 5, 0.05);
  });
  test("EMP: orizzonte di Starfish Prime", () => near(empHorizonM(400_000), 2_290_000, 0.02));
});

describe("crateri", () => {
  test("curve 2 di fig. 6.72 (suolo asciutto) a 110 piedi scalati: 155 e 98 piedi, in scala W^0,3", () => {
    const c = craterDims(20, 270 * 0.3048, "secco");
    near(c.radius, 155 * 0.3048 * 20 ** 0.3, 0.03);
    near(c.depth, 98 * 0.3048 * 20 ** 0.3, 0.03);
  });
  test("Sedan: 390 m di diametro, 98 m di profondità", () => {
    const { e } = run("sedan");
    near(e.craterRadiusM * 2, 390, 0.05, "diametro");
    near(e.craterDepthM, 98, 0.2, "profondità");
  });
  test("Castle Bravo e Ivy Mike: quasi 2 km di diametro", () => {
    near(run("bravo").e.craterRadiusM * 2, 1980, 0.1);
    near(run("ivy-mike").e.craterRadiusM * 2, 1900, 0.15);
  });
  test("oltre la profondità di contenimento non c'è cratere", () => {
    const c = craterDims(100, 700);
    assert.ok(c.contained && c.radius === 0);
  });
});

describe("fallout (Glasstone, tab. 9.93)", () => {
  const TAB: [number, number, number, number][] = [
    [3000, 0.95, 0.0076, 0.86], [1000, 1.8, 0.036, 0.76], [300, 4.5, 0.13, 0.66], [100, 8.9, 0.38, 0.6],
    [30, 16, 0.76, 0.56], [10, 24, 1.4, 0.53], [3, 30, 2.2, 0.5], [1, 40, 3.3, 0.48],
  ];
  test("lunghezza e larghezza di ogni curva, da 15 kt a 15 Mt", () => {
    for (const W of [15, 100, 1000, 15_000]) {
      const p = plume(W);
      for (const [rate, a, b, n] of TAB) {
        const len = a * MI * W ** 0.45;
        near(reachKm(p, rate, "rate", 0, 168), len, 0.01, `${W} kt ${rate} rad/h lunghezza`);
        const width = Math.max(b * MI * W ** n, 2 * contourHalfWidthKm(p, 0, rate));
        near(2 * contourHalfWidthKm(p, len / 2, rate), width, 0.02, `${W} kt ${rate} rad/h larghezza`);
      }
    }
  });
  test("esempio svolto a §9.98: 10 Mt, metà fissione, vento di 30 miglia orarie", () => {
    const p = plume(10_000, { windMs: 30 * MPH, strength: 0.5 });
    for (const [mi, rate, hours] of [[100, 900, 2.6], [200, 310, 6], [300, 180, 9.3]]) {
      near(rateAt(p, mi * MI, 0), rate, 0.05, `${mi} miglia, rateo`);
      near(arrivalH(p, mi * MI), hours, 0.04, `${mi} miglia, arrivo`);
    }
  });
  test("non deposita più radioattività di quanta ne esista (§9.14)", () => {
    for (const W of [1, 15, 100, 1000, 15_000])
      for (const rain of [false, true]) {
        const p = plume(W, { rain });
        const k = p.len.length - 1;
        let sum = 0;
        let xp = -p.gz[k];
        for (let i = 1; i <= 400; i++) {
          const x = -p.gz[k] + (p.len[k] + p.gz[k]) * (i / 400) ** 2.2;
          let yp = 0;
          for (let j = 1; j <= 40; j++) {
            const y = p.half[k] * (j / 40) ** 2;
            sum += 2 * rateAt(p, (x + xp) / 2, (y + yp) / 2) * (x - xp) * (y - yp);
            yp = y;
          }
          xp = x;
        }
        const share = sum / W / (2900 * MI * MI);
        assert.ok(share > 0.4 && share < 1, `${W} kt pioggia=${rain}: quota ${share.toFixed(2)}`);
      }
  });
  test("le curve sono annidate: il rateo cala allontanandosi dall'asse", () => {
    for (const W of [0.1, 15, 1000, 50_000]) {
      const p = plume(W);
      for (const f of [-0.0005, 0.001, 0.01, 0.1, 0.5]) {
        let prev = Infinity;
        for (let j = 0; j <= 60; j++) {
          const r = rateAt(p, f * p.len[60], (j / 60) * p.half[95]);
          assert.ok(r <= prev * 1.0001, `${W} kt`);
          prev = r;
        }
      }
    }
  });
  test("regola del 7 e 10 e somma delle finestre", () => {
    near(7 ** -1.2, 0.1, 0.05);
    near(windowDose(100, 1, 0, 24) + windowDose(100, 1, 24, 168), windowDose(100, 1, 0, 168), 1e-9);
  });
  test("andata e ritorno fra mappa e pennacchio, anche oltre il 180° meridiano", () => {
    const p = plume(15_000, { lat: 11.7, lon: 165.3, downwindDeg: 80 });
    for (const [x, y] of [[100, 5], [2400, -90], [3500, 60]]) {
      const [la, lo] = plumeToLatLon(p, x, y);
      const [bx, by] = plumeXY(p, la, lo - 360);
      near(bx, x, 1e-6);
      assert.ok(Math.abs(by - y) < 1e-3);
    }
  });
  test("Castle Bravo: poligoni continui attraverso il 180° meridiano", () => {
    const { e } = run("bravo");
    for (const c of e.fallout)
      for (let i = 1; i < c.polygon.length; i++) assert.ok(Math.abs(c.polygon[i][1] - c.polygon[i - 1][1]) < 20, "salto di longitudine");
    assert.ok(Math.max(...e.fallout.at(-1)!.polygon.map((q) => q[1])) > 180);
  });
  test("il punto dentro una curva ha almeno quel valore", () => {
    const p = plume(100, { lat: 45, lon: 9 });
    const poly = plumeContour(p, 100, "dose", 0, 168);
    for (const q of poly.filter((_, i) => i % 9 === 0)) near(falloutAt(p, q[0], q[1], 0, 168).dose || 100, 100, 0.12);
  });
});

describe("casi storici", () => {
  test("Tsar Bomba: nessun cratere e nessun pennacchio locale", () => {
    const { e } = run("tsar");
    assert.equal(e.craterRadiusM, 0);
    assert.equal(e.plume.active, false);
  });
  test("Trinity: fallout locale, Hiroshima e Nagasaki no", () => {
    assert.ok(run("trinity").e.plume.active);
    assert.ok(!run("hiroshima").e.plume.active);
    assert.ok(!run("nagasaki").e.plume.active);
  });
  test("morti civili del 1945 entro ±40% della tab. 12.09, e per zona entro 15 punti", () => {
    for (const id of ["hiroshima", "nagasaki"]) {
      const { s, e, h } = run(id);
      const key = s.pop.historic!;
      const H = HISTORIC[key];
      near(h.deaths, H.zones.reduce((a, z) => a + z.killed, 0), 0.4, id);
      H.zones.forEach((z, i) => {
        HISTORIC.prova = { ...H, zones: H.zones.map((q, j) => ({ ...q, people: i === j ? q.people : 0 })) };
        const g = estimateHarm([e], [], { ...s.pop, historic: "prova", rural: 0 }, [0, 168], isLand);
        delete HISTORIC.prova;
        assert.ok(Math.abs(g.deaths / z.people - z.killed / z.people) < 0.15, `${id}, fino a ${z.toKm.toFixed(1)} km: ${(g.deaths / z.people).toFixed(2)} contro ${(z.killed / z.people).toFixed(2)}`);
      });
    }
  });
  test("OTA 1979: Detroit e Leningrado entro un fattore 1,7", () => {
    for (const [id, want] of [["ota-detroit", 470_000], ["ota-leningrad", 890_000]] as const) {
      const f = run(id).h.deaths / want;
      assert.ok(f > 1 / 1.7 && f < 1.7, `${id} ×${f.toFixed(2)}`);
    }
  });
  test("ogni caso usa un ordigno esistente e non dipende dal meteo di oggi", () => {
    for (const p of PRESETS) {
      assert.ok(p.shots.every((s) => weaponById(s.weaponId)), p.id);
      const { env } = presetScenario(p.id);
      assert.deepEqual([env.windMode, env.atmoMode], ["manual", "manual"], p.id);
    }
  });
});

describe("vittime", () => {
  const thr = DEFAULT_THR;
  const atmo = resolveAtmo(ENV, null);
  test("in mezzo all'oceano nessuno muore", () => {
    const h = estimateHarm([computeEffects(det({ lat: 35, lon: -40 }), atmo, thr)], cities, DEFAULT_POP, [0, 168], isLand);
    assert.equal(h.deaths + h.falloutDeaths, 0);
  });
  test("il conto non cambia con le curve accese sulla mappa", () => {
    const go = (falloutDose: number[]) => estimateHarm([computeEffects(det({}), atmo, { ...thr, falloutDose })], cities, DEFAULT_POP, [0, 168], isLand).falloutDeaths;
    near(go([1000]), go([1000, 400, 100, 25, 5, 1]), 1e-9);
  });
  test("a cavallo del 180° meridiano il risultato non dipende da come è scritta la longitudine", () => {
    const go = (lon: number) => estimateHarm([computeEffects(det({ lat: -18.14, lon }), atmo, thr)], cities, DEFAULT_POP, [0, 168], isLand);
    const a = go(178.44);
    const b = go(178.44 - 360);
    assert.ok(a.deaths > 1000);
    near(b.deaths, a.deaths, 0.001);
    near(b.falloutDeaths, a.falloutDeaths, 0.001);
  });
  test("ripararsi salva vite", () => {
    const go = (mix: typeof DEFAULT_POP.mix) => {
      const h = estimateHarm([computeEffects(det({}), atmo, thr)], cities, { ...DEFAULT_POP, mix }, [0, 168], isLand);
      return h.deaths + h.falloutDeaths;
    };
    const [o, c, r] = [{ outdoor: 1, ordinary: 0, substantial: 0 }, { outdoor: 0, ordinary: 1, substantial: 0 }, { outdoor: 0, ordinary: 0, substantial: 1 }].map(go);
    assert.ok(o > c && c > r, `${o} ${c} ${r}`);
  });
  test("terre emerse", () => {
    for (const [la, lo, want] of [[45.46, 9.19, true], [40, 12, false], [35, -40, false], [44, -87, false], [-25, 134, true], [39.5, 9, true]] as const) assert.equal(isLand(la, lo), want, `${la},${lo}`);
  });
});

test("link condivisi: lo scenario torna identico, meteo compreso", () => {
  const s = { ...presetScenario("bravo"), weather: { "11.70,165.27": { tempC: 27, rh: 80, cloud: 0.5, precipMm: 0, pressureHpa: 1008, windMs: 7, windFromDeg: 80, visibilityM: 20_000, elevationM: 0, at: "2026-12-22T18:00:00Z" } } };
  assert.deepEqual(decodeScenario(encodeScenario(s)), s);
});

test("numeri scritti per intero: gli zeri delle migliaia non spariscono", () => {
  assert.equal(formatRad(30_000), "30.000 rad");
  assert.equal(formatRad(4_700), "4.700 rad");
  assert.equal(formatPeople(4_700), "4.700");
  assert.equal(formatYield(1500), "1,5 Mt");
  assert.equal(formatDist(2_000), "2 km");
});

describe("indirizzi delle sezioni", () => {
  const base = { view: "sim" as const, encyclopediaChapter: null, archiveWeapon: null, historyTab: "cronologia" as const, galleryTopic: "", presetId: null, stage: "2d" as const, lesson: null };
  test("andata e ritorno", () => {
    for (const s of [
      base,
      { ...base, presetId: "bravo" },
      { ...base, presetId: "bravo", stage: "3d" as const },
      { ...base, stage: "3d" as const },
      { ...base, view: "enciclopedia" as const, encyclopediaChapter: "fallout" },
      { ...base, view: "archivio" as const, archiveWeapon: "tsar" },
      { ...base, view: "storia" as const, historyTab: "arsenali" as const },
      { ...base, view: "galleria" as const, galleryTopic: "onda-urto" },
    ])
      assert.deepEqual({ ...base, ...parseRoute(formatRoute(s)) }, s);
  });
  test("indirizzi sconosciuti", () => {
    assert.equal(parseRoute("#/altro"), null);
    assert.deepEqual(parseRoute("#/simulatore/inventato"), { view: "sim", stage: "2d" });
  });
});
