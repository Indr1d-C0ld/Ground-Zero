import type { Simulation } from "@/hooks/useSimulation";
import { t } from "@/i18n";
import type { Scenario } from "@/state/store";
import { ORIGIN_LABEL, TEST_DEVICE, weaponById } from "@/data/weapons";

export type Cell = string | number;

/** Every number of the current results as rows: section, item, value, unit, note. SI units, whatever the screen shows. */
export function resultRows(sim: Simulation): Cell[][] {
  const r = (v: number, d = 0) => (Number.isFinite(v) ? Number(v.toFixed(d)) : "");
  const rows: Cell[][] = [["sezione", "voce", "valore", "unità", "nota"]];
  sim.effects.forEach((e, i) => {
    const sec = `scoppio ${i + 1}`;
    const w = weaponById(e.det.weaponId);
    rows.push([sec, "luogo", e.det.place, "", ""], [sec, "latitudine", r(e.det.lat, 5), "°", ""], [sec, "longitudine", r(e.det.lon, 5), "°", ""]);
    rows.push([sec, "ordigno", w?.name ?? (e.det.weaponId === TEST_DEVICE ? "dispositivo sperimentale" : "ipotetico"), "", w ? ORIGIN_LABEL[w.origin] : ""]);
    rows.push([sec, "potenza", e.yieldKt, "kt", ""], [sec, "frazione di fissione", r(e.det.fission, 2), "", ""], [sec, "tipo di scoppio", e.det.burst, "", ""], [sec, "quota", r(e.hobM), "m", ""], [sec, "ritardo", e.det.delayS, "s", ""]);
    rows.push([sec, "visibilità", r(e.atmo.visKm, 1), "km", ""], [sec, "vento", r(e.atmo.windMs, 1), "m/s", ""], [sec, "vento da", r(e.atmo.windFromDeg), "°", e.atmo.layers ? "efficace; fallout a strati" : ""]);
    rows.push([sec, "palla di fuoco, raggio", r(e.fireballM), "m", ""], [sec, "picco del calore", r(e.tmaxS, 3), "s", ""]);
    rows.push([sec, "cratere, raggio", r(e.craterRadiusM), "m", ""], [sec, "cratere, profondità", r(e.craterDepthM), "m", ""]);
    rows.push([sec, "nube, sommità", r(e.cloud.topM), "m", ""], [sec, "nube, base", r(e.cloud.baseM), "m", ""], [sec, "nube, raggio", r(e.cloud.radiusM), "m", ""]);
    for (const x of e.rings) if (x.radiusM > 0) rows.push([sec, x.label, r(x.radiusM), "m", x.group === "blast" ? `${x.short}, arrivo ${r(e.arrivalAt(x.radiusM), 1)} s` : x.short]);
    if (e.plume.active) rows.push([sec, "fallout, portata", r(e.falloutReachKm), "km", `verso ${r(e.falloutBearingDeg)}°`]);
  });
  const h = sim.harm;
  if (h) {
    const p = "persone";
    rows.push([p, "distribuzione", h.day ? "giorno feriale" : "residenza", "", ""]);
    rows.push([p, "terreno", h.relief ? "rilievo reale" : "terreno piatto", "", ""]);
    if (h.relief) rows.push([p, "morti sul terreno piatto", r(h.relief.flatDeaths ?? NaN), "", ""], [p, "feriti sul terreno piatto", r(h.relief.flatInjuries ?? NaN), "", ""], [p, "a distanza di ustione", r(h.relief.inReach), "", ""], [p, "nascosti dalle colline", r(h.relief.hidden), "", ""]);
    rows.push([p, "morti immediati", r(h.deaths), "", ""], [p, "morti da fallout", r(h.falloutDeaths), "", ""], [p, "fascia plausibile, minimo", r(h.band[0]), "", ""], [p, "fascia plausibile, massimo", r(h.band[1]), "", ""]);
    rows.push([p, "feriti", r(h.injuries), "", ""], [p, "malati da fallout", r(h.falloutSick), "", ""], [p, "senza casa", r(h.displaced), "", ""], [p, "da evacuare", r(h.evacuate), "", ""], [p, "esposti", r(h.exposed), "", ""]);
    for (const b of h.bands) if (b.people > 0) rows.push(["fasce di sovrapressione", t(b.label), r(b.people), "persone", `${r(b.deaths)} morti`]);
    for (const c of h.cities) rows.push(["centri abitati", `${t(c.name)} (${c.country})`, r(c.deaths + c.falloutDeaths), "morti", `${r(c.distKm, 1)} km, ${r(c.injuries)} feriti, ${r(c.falloutRad)} rad`]);
  }
  return rows;
}

/** Spreadsheet-ready: BOM for Excel, semicolons and decimal commas where the decimal comma is used. */
export function toCsv(rows: Cell[][], lang: "it" | "en"): string {
  const sep = lang === "it" ? ";" : ",";
  const cell = (v: Cell) => {
    if (typeof v === "number") return lang === "it" ? String(v).replace(".", ",") : String(v);
    // a cell starting with these characters would run as a formula when the file is opened
    const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /["\n\r;,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return `\uFEFF${rows.map((r) => r.map(cell).join(sep)).join("\r\n")}\r\n`;
}

export function download(name: string, content: string | Blob, type = "text/plain") {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const fileStem = (s: Scenario) =>
  `ground-zero-${(s.dets[0].place.split(",")[0] || "scenario").normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "scenario"}`;

export const scenarioFile = (s: Scenario) => JSON.stringify({ app: "ground-zero", format: 1, scenario: s }, null, 2);
