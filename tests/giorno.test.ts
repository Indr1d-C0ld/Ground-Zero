/** Popolazione di giorno e di notte: Batista e Silva et al., Nature Communications 11, 4631 (2020). */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { nest } from "@/data/cities";
import { dayFactor, dayHubs, dayProfile, samples, type Place } from "@/lib/model/daytime";
import { cityShape, estimateHarm } from "@/lib/model/harm";
import { computeEffects, resolveAtmo } from "@/lib/model/effects";
import { decodeScenario, encodeScenario, normaliseScenario, presetScenario } from "@/state/store";

const cities = nest(JSON.parse(readFileSync("src/data/cities.txt", "utf8")));
const around = (lat: number, lon: number): Place[] =>
  cities.flatMap((c, i) => {
    if (Math.abs(c[2] - lat) > 2.2 || Math.abs(c[3] - lon) > 3.6) return [];
    const s = cityShape(c, i, "clark", 1);
    return [{ name: c[0], rank: c[5], lat: c[2], lon: c[3], pop: s.pop, radiusM: s.radiusM, dens: s.dens }];
  });
const EU: [string, number, number][] = [["Milan", 45.464, 9.19], ["Paris", 48.853, 2.349], ["London", 51.509, -0.126], ["Berlin", 52.524, 13.411], ["Rome", 41.892, 12.511], ["Vienna", 48.208, 16.372], ["Budapest", 47.498, 19.04], ["Warsaw", 52.23, 21.01], ["Brussels", 50.85, 4.349], ["Munich", 48.137, 11.575], ["Hamburg", 53.551, 9.993], ["Prague", 50.088, 14.421], ["Lisbon", 38.717, -9.133], ["Naples", 40.852, 14.268]];
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

describe("giorno e notte", () => {
  const cases = EU.map(([name, lat, lon]) => {
    const places = around(lat, lon);
    const hubs = dayHubs(places);
    return { name, places, hubs, p: dayProfile(hubs, places, lat, lon)! };
  });
  test("le grandi città europee seguono le medie dello studio", () => {
    for (const c of cases) assert.equal(c.p.hub, c.name);
    const centre = mean(cases.map((c) => c.p.centre));
    const city = mean(cases.map((c) => c.p.cityDay / c.p.cityNight));
    const at5 = mean(cases.map((c) => c.p.day[9] / c.p.night[9]));
    assert.ok(centre > 1.7 && centre <= 1.9, `centro × ${centre}`); // 1,9
    assert.ok(Math.abs(city - 1.097) < 0.05, `città × ${city}`); // 1,097 ± 0,098
    assert.ok(at5 > 0.95 && at5 < 1.2, `a 5 km × ${at5}`); // appena sopra 1
  });
  test("nessuno appare o scompare", () => {
    for (const { name, places, hubs } of cases) {
      let night = 0;
      let day = 0;
      const [, lat, lon] = EU.find((e) => e[0] === name)!;
      for (const q of places) {
        if (Math.hypot(q.lat - lat, (q.lon - lon) * Math.cos((lat * Math.PI) / 180)) * 111 > 150) continue;
        for (const [la, lo, w] of samples(q)) {
          night += w;
          day += w * dayFactor(hubs, la, lo);
        }
      }
      assert.ok(Math.abs(day / night - 1) < 0.01, `${name}: ${day / night}`);
    }
  });
  test("un paese isolato non cambia", () => {
    const one: Place = { name: "x", rank: 60_000, lat: 40, lon: 0, pop: 60_000, radiusM: 3000, dens: () => 2000 };
    assert.equal(dayHubs([one]).length, 0);
    assert.equal(dayFactor([], 40, 0), 1);
  });
  test("uno scoppio in centro fa più vittime di giorno, uno in periferia di meno", () => {
    const s = presetScenario("ota-detroit");
    const run = (lat: number, lon: number, when: "notte" | "giorno") => {
      const e = computeEffects({ ...s.dets[0], lat, lon, yieldKt: 15, burst: "air", hobM: 580 }, resolveAtmo(s.env, null, 15), s.thr);
      return estimateHarm([e], cities, { ...s.pop, when }, [0, 168]);
    };
    const [n, d] = [run(45.464, 9.19, "notte"), run(45.464, 9.19, "giorno")];
    assert.ok(d.deaths > 1.4 * n.deaths && d.deaths < 1.95 * n.deaths, `${n.deaths} → ${d.deaths}`);
    assert.equal(n.day, null);
    assert.equal(d.day!.hub, "Milan");
    const belt = [run(45.31, 9.5, "notte"), run(45.31, 9.5, "giorno")]; // Lodi
    assert.ok(belt[1].deaths < 0.95 * belt[0].deaths, `${belt[0].deaths} → ${belt[1].deaths}`);
  });
  test("il giorno si riconosce anche se la prima detonazione è in mare aperto", () => {
    const s = presetScenario("ota-detroit");
    const e = [[0, -150], [45.464, 9.19]].map(([lat, lon]) => computeEffects({ ...s.dets[0], lat, lon }, resolveAtmo(s.env, null, s.dets[0].yieldKt), s.thr));
    assert.equal(estimateHarm(e, cities, { ...s.pop, when: "giorno" }, [0, 168]).day!.hub, "Milan");
  });
  test("la popolazione storica resta quella del censimento", () => {
    const s = presetScenario("hiroshima");
    const e = [computeEffects(s.dets[0], resolveAtmo(s.env, null, s.dets[0].yieldKt), s.thr)];
    const go = (when: "notte" | "giorno") => estimateHarm(e, cities, { ...s.pop, when }, s.thr.windowH);
    assert.equal(go("giorno").deaths, go("notte").deaths);
    assert.equal(go("giorno").day, null);
  });
  test("i link vecchi e i casi documentati restano di notte", () => {
    const s = presetScenario("ota-detroit", { ...presetScenario("ota-detroit"), pop: { ...presetScenario("ota-detroit").pop, when: "giorno" } });
    assert.equal(s.pop.when, "notte");
    const { when: _, ...old } = s.pop;
    assert.equal(normaliseScenario({ ...s, pop: old })!.pop.when, "notte");
    assert.equal(decodeScenario(encodeScenario({ ...s, pop: { ...s.pop, when: "giorno" } }))!.pop.when, "giorno");
  });
});
