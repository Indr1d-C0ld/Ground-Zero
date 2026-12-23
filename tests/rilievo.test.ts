/** Rilievo: pendenze (EM-1, tab. 2-5), radiazione dietro le creste (ADA071371, fig. 3.9) e Nagasaki 1945. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { describe, test } from "node:test";
import { nest } from "@/data/cities";
import { LESSONS } from "@/data/lessons";
import { computeEffects, onTerrain, probePoint, resolveAtmo } from "@/lib/model/effects";
import { estimateHarm } from "@/lib/model/harm";
import { isLand } from "@/lib/model/land";
import { habitable, ridgeDose, slopePsi } from "@/lib/model/relief";
import { destination } from "@/lib/physics/core";
import { groundTable, packGain, unpackGain } from "@/lib/scene/ground";
import { decodeHeights, heightAt, isWater, terrainFrame, terrainFrom, type Terrain } from "@/lib/terrain";
import { decodeScenario, encodeScenario, normaliseScenario, presetScenario } from "@/state/store";

const cities = nest(JSON.parse(readFileSync("src/data/cities.txt", "utf8")));
const near = (a: number, b: number, rel: number, what = "") => assert.ok(Math.abs(a / b - 1) <= rel, `${what} ${a} invece di ${b}`);

const nagasakiGround = (): Terrain => {
  const { quote, fonte: _, ...t } = JSON.parse(readFileSync("tests/dati/nagasaki.json", "utf8"));
  const raw = inflateSync(Buffer.from(quote, "base64"));
  const data = new Float32Array(t.size * t.size);
  let h = 0;
  for (let i = 0; i < data.length; i++) data[i] = h += raw.readInt16LE(i * 2);
  return { ...t, data };
};
/** Ground made up from a formula of the metres east and north of the burst. */
const made = (lat: number, lon: number, radiusM: number, h: (east: number, north: number) => number, size = 448): Terrain => {
  const f = terrainFrame(lat, lon, radiusM);
  const data = new Float32Array(size * size);
  const m = 2 ** f.z;
  for (let j = 0; j < size; j++) {
    const la = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (f.y0 + (f.n * j) / (size - 1))) / m))) * 180) / Math.PI;
    for (let i = 0; i < size; i++) {
      const lo = ((f.x0 + (f.n * i) / (size - 1)) / m) * 360 - 180;
      data[j * size + i] = h((lo - lon) * 111_320 * Math.cos((lat * Math.PI) / 180), (la - lat) * 111_320);
    }
  }
  return { ...f, data, size };
};
const flatOf = (id: string) => {
  const s = presetScenario(id);
  return { s, e: computeEffects(s.dets[0], resolveAtmo(s.env, null), s.thr) };
};
const harmOf = (e: ReturnType<typeof computeEffects>, s: ReturnType<typeof presetScenario>) => estimateHarm([e], cities, s.pop, s.thr.windowH, isLand);

describe("onda sui pendii", () => {
  test("la formula ritrova la tabella 2-5 del manuale EM-1 entro il 10%", () => {
    for (const [deg, flat] of [[30, 3.5], [26, 4.1], [14.5, 6], [-14.5, 15], [-26, 18.5], [-30, 20]]) near(slopePsi(flat, deg), 10, 0.1, `${deg}°`);
  });
  test("in piano non cambia nulla, e la pressione cresce con la pendenza", () => {
    for (const p of [0.3, 2, 10, 60]) {
      near(slopePsi(p, 0), p, 1e-6);
      let last = 0;
      for (let d = -40; d <= 40; d += 5) {
        const v = slopePsi(p, d);
        assert.ok(v >= last && Number.isFinite(v), `${p} psi a ${d}°`);
        last = v;
      }
    }
  });
});

test("dietro una cresta la dose cala come nella figura 3.9, al massimo cinque volte", () => {
  for (const [s, t, f] of [[0, 25, 2], [0, 45, 3.3], [4, 14.5, 1.7], [16.5, 18, 3.3], [16, 42, 5]]) near(1 / ridgeDose(s, t), f, 0.2, `${s}°/${t}°`);
  assert.equal(ridgeDose(0, 0), 1);
  assert.ok(ridgeDose(80, 80) >= 0.199);
});

describe("terreni inventati", () => {
  const { s, e } = flatOf("nagasaki");
  const { lat, lon } = e.det;
  const at = (g: ReturnType<typeof onTerrain>, east: number) => {
    const [la, lo] = destination(lat, lon, 90, east);
    return probePoint(g, la, lo, 0, 168);
  };
  test("una pianura, anche in quota, dà gli stessi numeri del terreno piatto", () => {
    const g = onTerrain(e, made(lat, lon, e.outerM * 1.05, () => 120));
    for (const r of [300, 1000, 2500, 4000]) {
      const a = at(e, r), b = at(g, r);
      near(b.psi, a.psi, 1e-3, `psi a ${r}`);
      near(b.fluence, a.fluence, 1e-3, `calore a ${r}`);
      near(b.promptGy, a.promptGy, 1e-3, `dose a ${r}`);
    }
    const a = harmOf(e, s), b = harmOf(g, s);
    near(b.deaths, a.deaths, 0.002);
    near(b.injuries, a.injuries, 0.002);
    assert.equal(a.relief, null);
    assert.equal(Math.round(b.relief!.hidden), 0);
  });
  test("una cresta fa ombra solo dietro, e l'onda sale davanti e scende dietro", () => {
    // ridge 450 m high, 2 km to the east, with 24° sides
    const g = onTerrain(e, made(lat, lon, e.outerM * 1.05, (x) => 20 + Math.max(0, 450 - Math.abs(x - 2000) * 0.45)));
    const front = at(g, 1500), back = at(g, 2400), far = at(g, 4600);
    assert.ok(front.shade!.seen > 0.99 && back.shade!.seen < 0.01);
    assert.ok(front.psi > 1.4 * front.shade!.flatPsi && back.psi < 0.7 * back.shade!.flatPsi);
    assert.ok(back.fluence < 0.3 * back.shade!.flatFluence && back.fluence > 0);
    assert.ok(back.promptGy < 0.8 * back.shade!.flatGy);
    near(far.psi, far.shade!.flatPsi, 0.01, "in piano oltre la cresta");
    const west = destination(lat, lon, 270, 2400);
    assert.ok(probePoint(g, west[0], west[1], 0, 168).shade!.seen > 0.99);
  });
});

describe("Nagasaki 1945", () => {
  const { s, e } = flatOf("nagasaki");
  const ground = nagasakiGround();
  const g = onTerrain(e, ground);
  const at = (deg: number, r: number) => {
    const [la, lo] = destination(e.det.lat, e.det.lon, deg, r);
    return probePoint(g, la, lo, 0, 168);
  };
  test("a 8 000 piedi: danni leggeri a sud-est, dietro la collina, pesanti a sud-sud-est", () => {
    const se = at(112, 2438), sse = at(158, 2438);
    near(se.shade!.flatPsi, 2.65, 0.05);
    assert.ok(se.psi < 1 && se.shade!.seen < 0.05, `SE ${se.psi} psi`);
    near(sse.psi, sse.shade!.flatPsi, 0.05, "SSE");
    assert.ok(sse.shade!.seen > 0.95);
  });
  test("l'ombra del monte Konpira è lunga circa un chilometro", () => {
    const lengths = [100, 110, 120].map((deg) => {
      let n = 0;
      for (let r = 1000; r < 4500; r += 50) if (at(deg, r).shade!.seen < 0.5) n += 50;
      return n;
    });
    const mean = lengths.reduce((a, b) => a + b) / lengths.length;
    assert.ok(mean > 700 && mean < 1900, String(lengths));
  });
  test("le vittime cambiano poco e la popolazione resta quella del 1945", () => {
    const a = harmOf(e, s), b = harmOf(g, s);
    assert.ok(b.deaths / a.deaths > 0.95 && b.deaths / a.deaths < 1.12, `${a.deaths} → ${b.deaths}`);
    near(b.exposed, a.exposed, 0.01, "esposti");
    assert.ok(b.relief!.hidden > 0.1 * b.relief!.inReach && b.relief!.hidden < 0.3 * b.relief!.inReach);
  });
  test("le sonde della lezione dicono quello che c'è scritto", () => {
    const probes = LESSONS.find((l) => l.id === "colline")!.steps.flatMap((x) => (x.probe ? [x.probe] : []));
    assert.equal(probes.length, 2);
    const [behind, open] = probes.map((p) => probePoint(g, p.lat, p.lon, 0, 168));
    for (const p of [behind, open]) near(p.groundM, 2438, 0.03);
    assert.ok(behind.psi < 1 && behind.shade!.seen < 0.05 && behind.shade!.slope < -10);
    near(open.psi, 2.6, 0.05);
  });
});

test("nessuno abita in mare o sui pendii ripidi", () => {
  const t = made(44, 9, 5000, (x) => (x < -500 ? -30 : x < 500 ? 10 : 10 + (x - 500) * 0.5));
  const w = (east: number) => habitable(t, 44, 9 + east / 111_320 / Math.cos((44 * Math.PI) / 180), 50)!;
  assert.ok(w(0) > 0.95);
  assert.ok(w(2000) < 0.05);
  const px = new Uint8Array(4 * 4 * 4);
  for (let i = 0; i < 16; i++) px.set([127, 0, 0, 255], i * 4); // −256 m everywhere: the bottom of the sea
  const sea = terrainFrom(px, 4, 4, 0, 0, terrainFrame(44, 9, 5000), 8);
  assert.ok(isWater(sea, sea.data[0]));
  const galilee = terrainFrom(px, 4, 4, 0, 0, terrainFrame(32.79, 35.53, 5000), 8);
  assert.equal(galilee.sea, -212);
  assert.equal(heightAt(ground0(), 10, 10), null);
});
const ground0 = () => made(44, 9, 1000, () => 5, 16);

test("i link di prima restano sul terreno piatto, quelli nuovi ricordano il rilievo", () => {
  const s = presetScenario("nagasaki");
  assert.equal(s.env.terrain, "piatto");
  const { terrain: _, ...old } = s.env;
  assert.equal(normaliseScenario({ ...s, env: old as typeof s.env })!.env.terrain, "piatto");
  assert.equal(normaliseScenario({ ...s, env: { ...s.env, terrain: "luna" as "reale" } })!.env.terrain, "piatto");
  assert.equal(decodeScenario(encodeScenario({ ...s, env: { ...s.env, terrain: "reale" } }))!.env.terrain, "reale");
});

describe("Rilievo nella scena 3D", () => {
  test("la tabella per la scheda grafica ripete lo schermo delle colline", () => {
    const e = onTerrain(flatOf("nagasaki").e, nagasakiGround());
    const g = groundTable(e)!;
    assert.equal(packGain(1), 153);
    // mean distance between the table and the model, reading the model `turn` degrees away
    const gap = (turn: number) => {
      let heat = 0;
      let blast = 0;
      let n = 0;
      for (let a = 0; a < g.bearings; a += 7)
        for (let i = 20; i < g.steps - 1; i += 9, n++) {
          const r = (i * g.radiusM) / (g.steps - 1);
          const s = e.shield!.at(...destination(e.det.lat, e.det.lon, ((a * 360) / g.bearings + turn) % 360, r));
          const k = (a * g.steps + i) * 4;
          const flat = e.lut.psi(r);
          heat += Math.abs(g.data[k + 1] / 255 - s.heat);
          blast += Math.abs(unpackGain(g.data[k]) / (slopePsi(flat, s.slope) / flat) - 1);
        }
      return { heat: heat / n, blast: blast / n };
    };
    const right = gap(0);
    assert.ok(right.heat < 0.01 && right.blast < 0.03, `differenze medie ${right.heat} e ${right.blast}`);
    assert.ok(gap(90).heat > 0.1, "girata di un quarto non deve combaciare");
  });
  test("senza rilievo la scena resta quella in piano", () => {
    assert.equal(groundTable(flatOf("nagasaki").e), null);
  });
});

describe("Quote sbagliate nella fonte", () => {
  const W = 64;
  const tile = (h: (x: number, y: number) => number) => {
    const px = new Uint8Array(W * W * 4);
    for (let i = 0; i < W * W; i++) {
      const v = Math.round((h(i % W, Math.floor(i / W)) + 32768) * 256);
      px.set([v >> 16, (v >> 8) & 255, v & 255, 255], i * 4);
    }
    return px;
  };
  test("la punta di 9000 m sulla costa a nord di Nagasaki sparisce", () => {
    const bad = [[129, -38, 1, 1], [-133, 41, 1, 1], [-840, 228, 7907, 9010], [-891, 226, 5689, 6281], [-31, 6, 1, 0], [472, -118, 1, 0]];
    const out = decodeHeights(tile((x, y) => bad[y - 30]?.[x - 30] ?? 1), W, W, 32, -8);
    assert.ok(Math.max(...out) < 60, `resta ${Math.max(...out)}`);
  });
  test("scogliere, creste e vette vere restano", () => {
    const real = (x: number, y: number) => (x < 20 ? 2 : 420) + Math.max(0, 300 - Math.abs(x - 45) * 28) + Math.max(0, 200 - Math.hypot(x - 32, y - 32) * 40);
    const out = decodeHeights(tile(real), W, W, 32, -8);
    let worst = 0;
    for (let i = 0; i < W * W; i++) worst = Math.max(worst, Math.abs(out[i] - real(i % W, Math.floor(i / W))));
    assert.ok(worst < 0.01, `cambia di ${worst}`);
  });
});
