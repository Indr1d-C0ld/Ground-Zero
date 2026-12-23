import { useRef, useState, type ReactNode } from "react";
import { LANG, LOCALE, t } from "@/i18n";
import { ArrowLeft, Braces, FileUp, Printer, Sheet } from "lucide-react";
import { StillMap } from "@/components/sim/MapView";
import { CloudDiagram } from "@/components/sim/CloudDiagram";
import { useSim } from "@/hooks/useSimulation";
import { useTitle } from "@/hooks/useTitle";
import { currentScenario, encodeScenario, readScenarioFile, useStore } from "@/state/store";
import { PRESETS } from "@/data/presets";
import { ORIGIN_LABEL, TEST_DEVICE, weaponById } from "@/data/weapons";
import { download, fileStem, resultRows, scenarioFile, toCsv } from "@/lib/exportScenario";
import { formatArea, formatDeg, formatDist, formatPeople, formatPressure, formatRad, formatTime, formatWind, formatYield } from "@/lib/format";
import { ringColor } from "@/lib/palette";
import { Button } from "@/components/ui";

const BURST: Record<string, string> = {
  "air-opt": "In aria, quota ottimale per 5 psi", air: "In aria", surface: "Al suolo", subsurface: "Sotterraneo", underwater: "Subacqueo", high: "Alta quota",
};

/** The scenario on paper: always light, laid out for A4, ready for "print to PDF". */
export function Report() {
  useTitle("Rapporto");
  const sim = useSim();
  const { active: e, harm, effects } = sim;
  const units = useStore((s) => s.units);
  const pop = useStore((s) => s.pop);
  const thr = useStore((s) => s.thr);
  const env = useStore((s) => s.env);
  const presetId = useStore((s) => s.presetId);
  const set = useStore((s) => s.set);
  const load = useStore((s) => s.loadScenario);
  const file = useRef<HTMLInputElement | null>(null);
  const [bad, setBad] = useState(false);
  const preset = PRESETS.find((p) => p.id === presetId);
  const sc = currentScenario();
  const stem = fileStem(sc);
  const link = `${location.origin}${location.pathname}#s=${encodeScenario(sc)}`;
  const rings = e.rings.filter((r) => r.radiusM > 0).sort((a, b) => b.radiusM - a.radiusM);
  const notes = Array.from(new Set(effects.flatMap((x) => x.notes)));
  const cloudless = e.contained || (e.det.burst === "high" && e.hobM > 30_000);
  return (
    <div className="report-scroll min-h-0 flex-1 overflow-y-auto bg-bg">
      <div className="no-print sticky top-0 z-[500] border-b border-line bg-bg">
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-2 px-4 py-2.5">
          <Button onClick={() => set({ view: "sim" })}>
            <ArrowLeft className="size-3.5" /> Simulatore
          </Button>
          <span className="flex-1" />
          <Button variant="outline" title="Tutti i risultati in un foglio di calcolo" onClick={() => download(`${stem}.csv`, toCsv(resultRows(sim), LANG), "text/csv;charset=utf-8")}>
            <Sheet className="size-3.5" /> CSV
          </Button>
          <Button variant="outline" title="Lo scenario in un file, da riaprire qui" onClick={() => download(`${stem}.json`, scenarioFile(sc), "application/json")}>
            <Braces className="size-3.5" /> Esporta scenario
          </Button>
          <Button variant="outline" onClick={() => file.current?.click()}>
            <FileUp className="size-3.5" /> Importa
          </Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (ev) => {
              const f = ev.target.files?.[0];
              ev.target.value = "";
              const s = f && f.size < 2_000_000 ? readScenarioFile(await f.text()) : null;
              setBad(!s);
              if (s) {
                load(s);
                set({ view: "rapporto" });
              }
            }}
          />
          <Button variant="solid" onClick={() => window.print()}>
            <Printer className="size-3.5" /> Stampa o salva in PDF
          </Button>
        </div>
        {bad && <p className="mx-auto max-w-[210mm] px-4 pb-2 text-[12.5px] text-blast">Questo file non contiene uno scenario di Ground Zero.</p>}
      </div>
      <article data-theme="light" className="report mx-auto my-6 max-w-[210mm] bg-surface p-[14mm] text-fg shadow-2xl max-sm:my-0 max-sm:p-5">
        <header className="border-b-2 border-fg pb-3">
          <p className="kicker">Ground Zero · rapporto di scenario</p>
          <h1 className="font-serif text-[34px] leading-tight">{preset ? preset.label : e.det.place || "Punto sulla mappa"}</h1>
          <p className="text-[14px] text-muted">
            {formatYield(e.yieldKt)} · {BURST[e.det.burst]}
            {e.hobM > 0 && `, ${formatDist(e.hobM, units)}`}
            {effects.length > 1 && ` · ${effects.length} detonazioni`} · {new Date().toLocaleDateString(LOCALE, { dateStyle: "long" })}
          </p>
        </header>

        <section className="mt-4 grid grid-cols-4 gap-3 max-sm:grid-cols-2">
          <Key big={harm ? formatPeople(harm.deaths + harm.falloutDeaths) : "…"} label="morti stimati" sub={harm ? `fra ${formatPeople(harm.band[0])} e ${formatPeople(harm.band[1])}` : ""} />
          <Key big={harm ? formatPeople(harm.injuries) : "…"} label="feriti" sub={harm ? `${formatPeople(harm.displaced)} senza casa` : ""} />
          <Key big={formatDist(e.outerM, units)} label="effetti immediati" sub="fino a questa distanza" />
          <Key big={e.plume.active ? formatDist(e.falloutReachKm * 1000, units) : "assente"} label="fallout locale" sub={e.plume.active ? `verso ${formatDeg(e.falloutBearingDeg)}` : "palla di fuoco staccata dal suolo"} />
        </section>

        <div className="report-map relative mt-4 h-[96mm] overflow-hidden rounded-lg border border-line-strong">
          <StillMap />
        </div>

        <Block title="Parametri">
          <table className="report-table">
            <thead>
              <tr>
                <th>#</th><th>Luogo</th><th>Ordigno</th><th>Potenza</th><th>Fissione</th><th>Scoppio</th><th>Quota</th><th>Ritardo</th>
              </tr>
            </thead>
            <tbody>
              {effects.map((x, i) => {
                const w = weaponById(x.det.weaponId);
                return (
                  <tr key={x.det.id}>
                    <td>{i + 1}</td>
                    <td>{x.det.place || `${x.det.lat.toFixed(3)}, ${x.det.lon.toFixed(3)}`}</td>
                    <td>{w ? `${w.name} (${ORIGIN_LABEL[w.origin]})` : x.det.weaponId === TEST_DEVICE ? "Dispositivo sperimentale" : "Ipotetico"}</td>
                    <td className="num">{formatYield(x.yieldKt)}</td>
                    <td className="num">{Math.round(x.det.fission * 100)}%</td>
                    <td>{BURST[x.det.burst]}</td>
                    <td className="num">{x.hobM > 0 ? formatDist(x.hobM, units) : "—"}</td>
                    <td className="num">{x.det.delayS} s</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[12.5px]">
            Aria: visibilità {Math.round(e.atmo.visKm)} km, umidità {Math.round(e.atmo.rh)}%, nubi {Math.round(e.atmo.cloud * 100)}%, {Math.round(e.atmo.pressureHpa)} hPa. Vento {formatWind(e.atmo.windMs)} m/s da {formatDeg(e.atmo.windFromDeg)} ({env.windMode === "manual" ? "scelto a mano" : e.atmo.layers ? "efficace; il fallout usa il vento di ogni strato" : e.atmo.shearDeg !== undefined ? "efficace, dai venti in quota" : "a 10 metri"}). Persone{harm?.day ? " (giorno feriale)" : ""}: {Math.round(pop.mix.outdoor * 100)}% all'aperto, {Math.round(pop.mix.ordinary * 100)}% in edifici comuni, {Math.round(pop.mix.substantial * 100)}% in rifugio. {e.shield ? "Terreno: rilievo reale, quote AWS Terrain Tiles; i raggi in tabella valgono in piano." : "Terreno piatto."}
          </p>
        </Block>

        <Block title="Zone di effetto">
          <table className="report-table">
            <thead>
              <tr>
                <th>Effetto</th><th>Soglia</th><th>Raggio</th><th>Area</th><th>Arrivo</th>
              </tr>
            </thead>
            <tbody>
              {rings.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: ringColor(r, "light") }} />
                    {r.label}
                  </td>
                  <td className="num">{r.short}</td>
                  <td className="num">{formatDist(r.radiusM, units)}</td>
                  <td className="num">{formatArea(Math.PI * r.radiusM ** 2, units)}</td>
                  <td className="num">{r.group === "blast" ? formatTime(e.arrivalAt(r.radiusM)) : r.group === "thermal" || r.group === "radiation" ? "immediato" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Block>

        <div className="grid grid-cols-2 gap-6 max-sm:grid-cols-1">
          {!cloudless && (
            <Block title="Nube">
              <CloudDiagram e={e} />
            </Block>
          )}
          {harm && (
            <Block title="Persone">
              <table className="report-table">
                <tbody>
                  {(
                    [
                      ["Morti nel primo minuto", harm.deaths],
                      ["Morti da fallout", harm.falloutDeaths],
                      ["Feriti", harm.injuries],
                      ["Malati da fallout", harm.falloutSick],
                      ["Senza casa", harm.displaced],
                      ["Da evacuare", harm.evacuate],
                      ["Esposti agli effetti immediati", harm.exposed],
                      ...(harm.relief ? ([["Nascosti dalle colline al lampo", harm.relief.hidden], ["Morti sul terreno piatto", harm.relief.flatDeaths ?? NaN]] as const) : []),
                    ] as const
                  ).map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td className="num text-right">{formatPeople(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preset?.reference && <p className="mt-2 text-[12px] text-muted">Confronto storico. {preset.reference}</p>}
            </Block>
          )}
        </div>

        {harm && harm.cities.length > 0 && (
          <Block title="Centri abitati">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Città</th><th>Distanza</th><th>Sovrapressione</th><th>Morti</th><th>Feriti</th><th>Fallout, {thr.windowH[0]}–{thr.windowH[1]} h</th>
                </tr>
              </thead>
              <tbody>
                {harm.cities.slice(0, 14).map((c) => (
                  <tr key={`${c.name}${c.lat}`}>
                    <td>{t(c.name)}</td>
                    <td className="num">{formatDist(c.distKm * 1000, units)}</td>
                    <td className="num">{formatPressure(c.maxPsi, units)}</td>
                    <td className="num">{formatPeople(c.deaths + c.falloutDeaths)}</td>
                    <td className="num">{formatPeople(c.injuries)}</td>
                    <td className="num">{c.falloutRad >= 1 ? formatRad(c.falloutRad, units) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Block>
        )}

        <Block title="Come leggere questi numeri">
          <p>
            Sono stime educative, non previsioni: il modello dà ordini di grandezza, con la popolazione delle città di oggi o, nei due casi del 1945, con quella dell'epoca. Non simula il collasso dei soccorsi, gli incendi nei giorni successivi, gli effetti sul clima e sul cibo.
          </p>
          {notes.length > 0 && (
            <ul className="mt-1.5 list-disc pl-5">
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[11.5px] text-muted">
            Fonti: Glasstone e Dolan, The Effects of Nuclear Weapons (1977); Brode, formule dell'onda d'urto (1986); Office of Technology Assessment, The Effects of Nuclear War (1979); popolazione GeoNames; meteo Open-Meteo; mappa © Esri.{" "}
            <a href={link} className="underline">Apri questo scenario nel simulatore</a>.
          </p>
        </Block>
      </article>
    </div>
  );
}

function Key({ big, label, sub }: { big: string; label: string; sub: string }) {
  return (
    <div className="border-l-2 border-ember pl-2.5">
      <p className="num text-[21px] leading-tight">{big}</p>
      <p className="text-[12.5px] font-medium">{label}</p>
      <p className="text-[11px] leading-snug text-muted">{sub}</p>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="report-block mt-5 text-[13px] leading-relaxed">
      <h2 className="mb-1.5 font-serif text-[19px]">{title}</h2>
      {children}
    </section>
  );
}
