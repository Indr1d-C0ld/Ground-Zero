/** Il fallout confrontato con le misure di sei test reali (DNA 1251-1-EX, DNA 6168F). */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { PROVE } from "@/data/ricadute";
import { runTrial, trialRows, trialScore } from "@/lib/model/confronto";
import { computeEffects, resolveAtmo } from "@/lib/model/effects";
import { haversineM } from "@/lib/physics/core";
import { GROUND } from "@/lib/physics/fallout";
import { DEFAULT_THR, presetScenario } from "@/state/store";

describe("fallout e test reali", () => {
  const rows = trialRows();
  test("i dati sono coerenti: curve annidate, venti in ordine di quota", () => {
    for (const t of PROVE) {
      t.venti.forEach((v, i) => assert.ok(v[1] >= 0 && v[1] <= 360 && v[2] > 0 && (!i || v[0] > t.venti[i - 1][0]), `${t.nome}, ${v[0]} piedi`));
      t.curve.forEach((c, i) => i && assert.ok(c.rate < t.curve[i - 1].rate && c.km2[0]! > t.curve[i - 1].km2[0]! && c.km[0]! > t.curve[i - 1].km[0]!, `${t.nome}, ${c.rate} R/h`));
    }
  });
  test("la mappa di Koon è in chilometri, non in miglia", () => {
    // Enyu sits at 21 on the axis labelled «statute miles»: its real distance from the shot point tells the unit
    const enyuKm = haversineM(11.4967, 165.3675, 11.5225, 165.565) / 1000;
    assert.ok(Math.abs(enyuKm / 21.2 - 1) < 0.05, `${enyuKm} km`);
    assert.deepEqual(PROVE.find((t) => t.id === "koon")!.curve.map((c) => c.km[0]), [10.2, 17.3, 41].map((v) => Math.round((v / 1.609344) * 10) / 10));
  });
  test("con i venti a strati le lunghezze restano in genere entro un fattore 2", () => {
    const s = trialScore(rows, "strati");
    assert.equal(s.n, 23);
    assert.ok(s.km < 1.85 && s.km2 < 2.5, `lunghezza × ${s.km}, area × ${s.km2}`);
    assert.ok(s.kmIn2 >= 16, `${s.kmIn2} su ${s.n}`);
  });
  test("gli strati fanno meglio del vento medio e non peggio dei modelli dell'epoca", () => {
    const [a, b, c, d] = (["strati", "medio", "dnaf1", "delfic"] as const).map((m) => trialScore(rows, m));
    assert.ok(a.km < b.km);
    assert.ok(a.km < Math.min(c.km, d.km) * 1.15 && a.km2 < Math.min(c.km2, d.km2) * 1.15);
  });
  test("senza la riduzione del terreno il modello eccede (§9.95)", () => {
    const bias = (g: number) => {
      const l = PROVE.flatMap((t) => runTrial(t, "strati", g).map((m, i) => Math.log(m.km2 / t.curve[i].km2[0]!)));
      return Math.exp(l.reduce((a, b) => a + b, 0) / l.length);
    };
    assert.ok(bias(1) > 1.5 && bias(GROUND) < bias(1) / 1.4, `${bias(1)}, ${bias(GROUND)}`);
  });
  test("il simulatore applica la riduzione del terreno", () => {
    const s = presetScenario("bravo");
    const d = { ...s.dets[0], fission: 0.5, burst: "surface" as const };
    assert.equal(computeEffects(d, resolveAtmo(s.env, null, d.yieldKt), DEFAULT_THR).plume.strength, 0.5 * GROUND);
  });
});
