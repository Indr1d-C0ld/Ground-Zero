/** Scena, venti in quota, confronto, esportazioni, lezioni e traduzione. */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readFileSync } from "node:fs";
import { CHAPTERS, GLOSSARY, TESTS, TIMELINE } from "@/data/encyclopedia";
import { CHAPTERS_1 } from "@/data/en/chapters-1";
import { CHAPTERS_2 } from "@/data/en/chapters-2";
import { GLOSSARY_EN, TESTS_EN, TIMELINE_EN } from "@/data/en/reference";
import { LESSONS } from "@/data/lessons";
import { PRESETS } from "@/data/presets";
import { PROVE } from "@/data/ricadute";
import { weapons } from "@/data/weapons";
import { toCsv } from "@/lib/exportScenario";
import { trialRows, trialScore, trialWinds } from "@/lib/model/confronto";
import { computeEffects, resolveAtmo } from "@/lib/model/effects";
import type { WindLevel } from "@/lib/physics/wind";
import { weatherKey } from "@/lib/weatherKey";
import { effectiveWind, falloutLayers, meanWind, shearDeg, windAt } from "@/lib/physics/wind";
import { cloudDims, cloudTopAt } from "@/lib/physics/core";
import { canShow3d, sceneState, thermalPower } from "@/lib/scene/state";
import { currentScenario, decodeScenario, encodeScenario, normaliseScenario, presetScenario, readScenarioFile, useStore } from "@/state/store";
import { formatRoute, parseRoute } from "@/state/router";
// @ts-expect-error the tool is plain JavaScript
import { dictionary, missing, sentences, wrap } from "../tools/i18n.mjs";

const effectsOf = (id: string) => {
  const s = presetScenario(id);
  return computeEffects(s.dets[0], resolveAtmo(s.env, null, s.dets[0].yieldKt), s.thr);
};

describe("scena", () => {
  test("la nube sale sempre e si ferma alla sua sommità", () => {
    for (const [kt, top, rise] of [[15, 7300, 480], [1000, 21_000, 480], [15_000, 40_000, 360]]) {
      let prev = 0;
      for (const t of [5, 30, 60, 120, 240]) {
        const h = cloudTopAt(top, rise, t);
        assert.ok(h > prev && h <= top, `${kt} kt a ${t} s`);
        prev = h;
      }
    }
    // Glasstone, fig. 2.12, con le grandezze che il modello dà a 1 Mt: 43% dopo un minuto, 90% dopo tre
    const c = effectsOf("ota-detroit").cloud;
    const at = (t: number) => cloudTopAt(c.topM, c.riseS, t) / c.topM;
    assert.ok(Math.abs(at(60) - 0.43) < 0.05, String(at(60)));
    assert.ok(Math.abs(at(180) - 0.9) < 0.05, String(at(180)));
  });
  test("lo stato resta finito a ogni istante, per ogni caso visibile in 3D", () => {
    for (const p of PRESETS) {
      const e = effectsOf(p.id);
      if (!canShow3d(e)) continue;
      for (let t = 1e-5; t < 2e5; t *= 1.7)
        for (const [k, v] of Object.entries(sceneState(e, t))) if (typeof v === "number") assert.ok(Number.isFinite(v), `${p.id} ${k} a ${t}`);
    }
    assert.equal(canShow3d(effectsOf("starfish")), false);
  });
  test("l'impulso termico ha il massimo a t = tmax", () => {
    let best = 0;
    let at = 0;
    for (let x = 0.05; x < 10; x += 0.01) if (thermalPower(x) > best) [best, at] = [thermalPower(x), x];
    assert.ok(Math.abs(at - 1) < 0.15, `massimo a ${at}`);
  });
});

describe("venti in quota", () => {
  const flat: WindLevel[] = [0, 3000, 9000, 15_000].map((h) => ({ h, ms: 10, from: 270 }));
  test("un vento uniforme resta sé stesso", () => {
    const w = effectiveWind(flat, 9000, 15_000);
    assert.ok(Math.abs(w.ms - 10) < 1e-6 && Math.abs(w.from - 270) < 1e-6);
    assert.ok(shearDeg(flat, 9000, 15_000) < 1e-6);
  });
  test("passa dal nord senza saltare", () => {
    const w = windAt([{ h: 0, ms: 10, from: 350 }, { h: 1000, ms: 10, from: 10 }], 500);
    assert.ok(w.from > 359.9 || w.from < 0.1, String(w.from));
  });
  test("il vento medio pesa gli strati", () => {
    const m = meanWind([{ h: 0, ms: 0, from: 270 }, { h: 10_000, ms: 20, from: 270 }], 10_000);
    assert.ok(Math.abs(m.x - 10) < 0.1 && Math.abs(m.y) < 1e-6, `${m.x} ${m.y}`);
  });
});

describe("scenari in file e link", () => {
  test("andata e ritorno", () => {
    const s = presetScenario("bravo");
    assert.equal(decodeScenario(encodeScenario(s))!.dets[0].yieldKt, 15_000);
    assert.equal(readScenarioFile(JSON.stringify({ app: "ground-zero", scenario: s }))!.dets[0].lat, s.dets[0].lat);
  });
  test("un contenuto estraneo non rompe niente", () => {
    for (const bad of ["", "{}", "[]", "null", '{"dets":[]}', '{"dets":[{"lat":"x"}]}', '{"scenario":3}']) assert.equal(readScenarioFile(bad), null);
    const s = normaliseScenario({ dets: [{ lat: 45, lon: 900, yieldKt: -5, burst: "boh", soil: "x" }] })!;
    assert.deepEqual([s.dets[0].lon, s.dets[0].yieldKt, s.dets[0].burst, s.dets[0].soil], [180, 0.001, "air-opt", "secco"]);
  });
  test("CSV: separatori, virgolette e formule", () => {
    assert.equal(toCsv([["a;b", 1.5, '"x"', "=1+1"]], "it"), '\uFEFF"a;b";1,5;"""x""";\'=1+1\r\n');
    assert.equal(toCsv([["a", 1.5]], "en"), "\uFEFFa,1.5\r\n");
  });
});

describe("lezioni", () => {
  test("ogni passo apre un caso esistente e ogni capitolo c'è", () => {
    for (const l of LESSONS) {
      assert.ok(CHAPTERS.some((c) => c.id === l.chapter), l.chapter);
      for (const s of l.steps) {
        for (const c of [s.a, s.b]) if (c) assert.ok(PRESETS.some((p) => p.id === c.preset), c.preset);
        assert.ok(!s.quiz || s.quiz.options[s.quiz.right]);
        assert.ok(s.stage !== "split" || s.b, `${l.id}: affiancare vuole due casi`);
      }
    }
  });
  test("alla fine ritorna lo scenario di prima", () => {
    const g = useStore.getState;
    g().applyPreset("tsar");
    g().startLesson("vento");
    g().goToStep(1);
    assert.equal(g().split, true);
    assert.equal(formatRoute(g()), "#/lezioni/vento");
    g().closeLesson();
    assert.equal(g().dets[0].yieldKt, 50_000);
    assert.equal(g().pinned, null);
    assert.deepEqual(parseRoute("#/lezioni/vento")!.lesson, { id: "vento", step: 0 });
  });
});

describe("lezione sui venti in quota", () => {
  const g = useStore.getState;
  const key = weatherKey(11.497, 165.368);
  test("porta i venti misurati e non li lascia in giro", () => {
    g().applyPreset("hiroshima");
    useStore.setState({ weather: {} });
    g().startLesson("venti-in-quota");
    const w = g().weather[key];
    assert.ok(w && w !== "error" && w.fixed && w.aloft!.length > 20);
    assert.equal(g().env.windMode, "strati");
    g().goToStep(1);
    assert.ok(g().pinned!.scenario.env.windMode === "quota" && g().pinned!.scenario.weather![key].aloft);
    // the winds of the next test replace those of the previous one, at the same place
    const before = g().weather[key];
    g().goToStep(2);
    assert.notDeepEqual(g().weather[key], before);
    assert.ok(currentScenario().weather![key].fixed, "un link condiviso si porta dietro i venti");
    g().closeLesson();
    assert.equal(g().weather[key], undefined);
    assert.equal(g().dets[0].yieldKt, 15);
  });
  test("i numeri citati nel testo sono quelli del modello", () => {
    const row = (name: string, rate: number) => trialRows().find((r) => r.test.includes(name) && r.rate === rate)!;
    const km = (r: ReturnType<typeof row>) => [r.oss.km, r.strati.km, r.medio.km].map(Math.round);
    assert.deepEqual(km(row("Koon", 250)), [11, 17, 35]);
    assert.deepEqual(km(row("Koon", 100)), [26, 31, 68]);
    const z = row("Zuni", 100);
    const off = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
    assert.ok(off(z.medio.deg, 315) < 15 && off(z.strati.deg, 0) < 5 && off(z.strati.deg, z.oss.deg) < off(z.medio.deg, z.oss.deg));
    const drift = (kt: number, from: number, to: number) => falloutLayers(trialWinds(PROVE.find((p) => p.kt === kt)!), cloudDims(kt).baseM, cloudDims(kt).topM).filter((l) => l.h > from && l.h < to).map((l) => l.downwindDeg);
    assert.ok(drift(3500, 15_000, 18_500).every((d) => off(d, 0) < 10), "base a nord");
    assert.ok(drift(3500, 24_000, 30_000).every((d) => off(d, 315) < 12), "sommità a nord-ovest");
    assert.ok(drift(3500, 0, 6_000).every((d) => off(d, 270) < 12), "gambo a ovest");
    const s = (["strati", "medio"] as const).map((m) => trialScore(trialRows(), m).km.toFixed(1));
    assert.deepEqual(s, ["1.8", "2.1"]);
  });
});

describe("inglese", () => {
  test("nessuna frase dell'interfaccia senza traduzione", () => assert.deepEqual([...missing().keys()], []));
  test("i segnaposto coincidono", () => {
    for (const [k, v] of Object.entries(dictionary() as Record<string, string>)) assert.deepEqual((v.match(/\{\d\}/g) ?? []).sort(), (k.match(/\{\d\}/g) ?? []).sort(), k);
  });
  test("il plugin avvolge testo, attributi e frasi con valori", () => {
    const has = (k: string) => ["Ciao", "Ha {0} anni", "Titolo"].includes(k);
    const out = wrap('const a = <p title="Titolo"> Ciao {n}</p>; const b = `Ha ${n + 1} anni`; const c = { Ciao: "ciao" };', "x.tsx", has)!;
    assert.match(out, /title=\{__t\("Titolo"\)\}/);
    assert.match(out, /\{" " \+ __t\("Ciao"\) \+ " "\}/);
    assert.match(out, /__f\("Ha \{0\} anni", n \+ 1\)/);
    assert.match(out, /\{ Ciao: "ciao" \}/);
    assert.equal(sentences("type T = 'Ciao';", "x.ts").length, 0);
  });
  test("schede, capitoli e tabelle hanno la stessa forma", () => {
    const en = [...CHAPTERS_1, ...CHAPTERS_2];
    assert.deepEqual(en.map((c) => [c.id, c.blocks.map((b) => b.t)]), CHAPTERS.map((c) => [c.id, c.blocks.map((b) => b.t)]));
    assert.equal(GLOSSARY_EN.length, GLOSSARY.length);
    assert.deepEqual(TIMELINE_EN.map((x) => x.tag), TIMELINE.map((x) => x.tag));
    assert.deepEqual(TESTS_EN.map((x) => [x.date, x.yieldKt, x.type]), TESTS.map((x) => [x.date, x.yieldKt, x.type]));
    const w = JSON.parse(readFileSync("src/data/en/weapons.json", "utf8"));
    for (const x of weapons) assert.ok(w[x.id]?.summary, x.id);
  });
});
