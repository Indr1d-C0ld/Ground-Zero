import { memo, useMemo, useState, type ReactNode } from "react";
import { LANG, LOCALE, t } from "@/i18n";
import { Columns2, Copy, Crosshair, Plus, Search, Trash2, X } from "lucide-react";
import { PRESETS } from "@/data/presets";
import { byTopic } from "@/data/gallery";
import { Lightbox, useLightbox } from "@/components/Lightbox";
import { HISTORIC } from "@/data/historic";
import { ORIGIN_LABEL, TEST_DEVICE, weaponById, weapons } from "@/data/weapons";
import { loadPlaces, searchPlaces } from "@/data/places";
import { cloudDims, optimumHobM } from "@/lib/physics/core";
import { effectiveWind, falloutLayers, shearDeg, type FalloutLayer, type WindLevel } from "@/lib/physics/wind";
import { formatDeg, formatDist, formatYield, formatWind } from "@/lib/format";
import type { BurstKind, Detonation } from "@/lib/model/types";
import { activeDet, currentScenario, useStore } from "@/state/store";
import { useSim } from "@/hooks/useSimulation";
import { ReliefSection } from "@/components/sim/ReliefPanel";
import { DayChart } from "@/components/sim/DayChart";
import { weatherKey } from "@/lib/weatherKey";
import { MAP_STYLES } from "@/components/sim/MapView";
import { Button, Callout, Chip, Section, Segmented, Slider, Toggle, NumberField, cx } from "@/components/ui";

const BURSTS: { id: BurstKind; label: string; hint: string }[] = [
  { id: "air-opt", label: "Aria ottimale", hint: "Quota che massimizza il raggio dei 5 psi: lo scenario di massima distruzione urbana." },
  { id: "air", label: "Aria, quota libera", hint: "Scegli la quota: sotto la palla di fuoco nasce fallout locale." },
  { id: "surface", label: "Al suolo", hint: "Contatto col terreno: cratere, onda più breve ma intensa, molto fallout." },
  { id: "subsurface", label: "Sotterraneo", hint: "Sepolto: cratere da scavo o, in profondità, scoppio contenuto." },
  { id: "underwater", label: "Subacqueo", hint: "In acqua: colonna, base surge, onde. Pochi effetti termici." },
  { id: "high", label: "Alta quota", hint: "Sopra 30 km: niente onda al suolo, domina l'impulso elettromagnetico." },
];

type Tab = "scenario" | "ambiente" | "popolazione" | "soglie";

export function Controls({ tool }: { tool?: ReactNode }) {
  const [tab, setTab] = useState<Tab>("scenario");
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-line p-2.5">
        <div className="min-w-0 flex-1">
        <Segmented
          size="sm"
          value={tab}
          onChange={setTab}
          options={[
            { id: "scenario", label: "Scenario" },
            { id: "ambiente", label: "Ambiente" },
            { id: "popolazione", label: "Persone" },
            { id: "soglie", label: "Soglie" },
          ]}
        />
        </div>
        {tool}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "scenario" && <ScenarioTab />}
        {tab === "ambiente" && <EnvironmentTab />}
        {tab === "popolazione" && <PopulationTab />}
        {tab === "soglie" && <ThresholdTab />}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- */

function ScenarioTab() {
  const presetId = useStore((s) => s.presetId);
  const applyPreset = useStore((s) => s.applyPreset);
  const kinds = [
    { id: "storico", label: "Impieghi in guerra" },
    { id: "test", label: "Test storici" },
    { id: "studio", label: "Studi ufficiali" },
  ] as const;
  const preset = PRESETS.find((p) => p.id === presetId);
  const pics = preset?.topic ? byTopic(preset.topic, new Set(), 4) : [];
  const lb = useLightbox();
  return (
    <>
      <Section title="Casi di studio" kicker="Partire da un evento documentato" chapter="test">
        {kinds.map((k) => (
          <div key={k.id}>
            <p className="mb-1.5 text-[11px] text-faint">{k.label}</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.filter((p) => p.kind === k.id).map((p) => (
                <Chip key={p.id} active={presetId === p.id} onClick={() => applyPreset(p.id)} title={p.year}>
                  {p.label}
                </Chip>
              ))}
            </div>
          </div>
        ))}
        {pics.length > 0 && (
          <div className="grid grid-cols-4 gap-1">
            {pics.map((g, i) => (
              <button key={g.id} title={g.title} onClick={() => lb.open(pics, i)} className={i === 0 ? "col-span-4 overflow-hidden rounded-md" : "overflow-hidden rounded-md"}>
                <img src={g.mini} alt={g.title} loading="lazy" decoding="async" className={i === 0 ? "h-36 w-full object-cover" : "h-14 w-full object-cover"} />
              </button>
            ))}
          </div>
        )}
        <Lightbox state={lb.state} onClose={lb.close} onIndex={(i) => lb.set((s) => (s ? { ...s, i } : s))} />
        {preset && (
          <Callout>
            <span className="font-medium text-fg">
              {preset.label}, {preset.year}.
            </span>{" "}
            {preset.note}
            {preset.reference && <span className="mt-1.5 block text-ember">{preset.reference}</span>}
          </Callout>
        )}
      </Section>
      <DetonationList />
      <DetonationEditor />
      <ScenarioIO />
    </>
  );
}

function DetonationList() {
  const dets = useStore((s) => s.dets);
  const activeId = useStore((s) => s.activeId);
  const set = useStore((s) => s.set);
  const remove = useStore((s) => s.removeDet);
  const dup = useStore((s) => s.duplicateDet);
  const mapMode = useStore((s) => s.mapMode);
  return (
    <Section
      title={`Detonazioni (${dets.length})`}
      kicker="Uno o più punti di scoppio"
      right={
        <Button variant={mapMode === "add" ? "solid" : "outline"} onClick={() => set({ mapMode: mapMode === "add" ? "pan" : "add" })} title="Clicca sulla mappa per aggiungere un punto">
          <Plus className="size-3.5" /> Aggiungi
        </Button>
      }
    >
      {mapMode === "add" && <Callout tone="warn">Clicca sulla mappa nel punto del nuovo scoppio. Erediterà l'ordigno di quello selezionato.</Callout>}
      <ul className="space-y-1">
        {dets.map((d, i) => {
          const w = weaponById(d.weaponId);
          const on = d.id === activeId;
          return (
            <li key={d.id}>
              <div
                className={cx(
                  "flex items-center gap-2 rounded-lg border px-2 py-1.5",
                  on ? "border-ember/60 bg-ember-soft" : "border-line hover:border-line-strong",
                )}
              >
                <button onClick={() => set({ activeId: d.id })} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  <span className={cx("num grid size-5 shrink-0 place-items-center rounded-full text-[10px]", on ? "bg-ember text-on-ember" : "bg-surface-3 text-muted")}>{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px]">{d.place || "Punto senza nome"}</span>
                    <span className="num block truncate text-[11px] text-faint">
                      {w?.name ?? (d.weaponId === TEST_DEVICE ? "Dispositivo sperimentale" : "Ipotetico")} · {formatYield(d.yieldKt)} · {BURSTS.find((b) => b.id === d.burst)?.label}
                      {d.delayS > 0 ? ` · +${d.delayS} s` : ""}
                    </span>
                  </span>
                </button>
                <button title="Duplica" onClick={() => dup(d.id)} className="p-1 text-faint pointer-coarse:p-3 hover:text-fg">
                  <Copy className="size-3.5" />
                </button>
                {dets.length > 1 && (
                  <button title="Rimuovi" onClick={() => remove(d.id)} className="p-1 text-faint pointer-coarse:p-3 hover:text-blast">
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {dets.length > 1 && (
        <p className="text-[11.5px] leading-snug text-faint">
          Con più detonazioni i rischi si combinano punto per punto (le probabilità di sopravvivenza si moltiplicano) e le dosi di fallout si sommano.
        </p>
      )}
    </Section>
  );
}

function DetonationEditor() {
  const det = useStore(activeDet);
  const patch = useStore((s) => s.patchDet);
  const chooseWeapon = useStore((s) => s.chooseWeapon);
  const set = useStore((s) => s.set);
  const units = useStore((s) => s.units);
  const weapon = weaponById(det.weaponId);
  const up = (p: Partial<Detonation>) => patch(det.id, p);
  const [q, setQ] = useState("");
  const [placeQ, setPlaceQ] = useState("");
  const [catalogue, setCatalogue] = useState(false);
  const hits = useMemo(() => searchPlaces(placeQ, 6), [placeQ, catalogue]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return weapons
      .filter((w) => `${w.name} ${w.aka ?? ""} ${t(ORIGIN_LABEL[w.origin])} ${t(w.kind)} ${w.delivery}`.toLowerCase().includes(s))
      .slice(0, 10);
  }, [q]);

  return (
    <Section title="Punto e ordigno" kicker={`Detonazione selezionata`} chapter="energia">
      <div className="relative">
        <label className="flex items-center gap-2 rounded-md border border-line bg-surface-2 px-2 focus-within:border-ember">
          <Crosshair className="size-3.5 text-faint" />
          <input
            value={placeQ}
            onFocus={() => void loadPlaces().then(() => setCatalogue(true))}
            onChange={(e) => setPlaceQ(e.target.value)}
            aria-label="Cerca una città"
            placeholder={det.place || "Cerca una città (34 000 nel catalogo)"}
            className="min-h-8 w-full bg-transparent pointer-coarse:min-h-11 text-[12.5px] outline-none placeholder:text-faint"
          />
          {placeQ && (
            <button onClick={() => setPlaceQ("")}>
              <X className="size-3.5 text-faint" />
            </button>
          )}
        </label>
        {hits.length > 0 && (
          <ul className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-md border border-line-strong bg-surface shadow-xl">
            {hits.map((h) => (
              <li key={`${h.label}${h.lat}`}>
                <button
                  className="w-full px-3 py-1.5 text-left text-[12.5px] hover:bg-surface-2"
                  onClick={() => {
                    up({ lat: h.lat, lon: h.lon, place: h.label });
                    setPlaceQ("");
                    set({ fitToken: useStore.getState().fitToken + 1 });
                  }}
                >
                  {h.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="num text-[11px] text-faint">
        {det.lat.toFixed(4)}°, {det.lon.toFixed(4)}° · trascina il segnaposto, o usa «Sposta» sopra la mappa
      </p>

      <div className="relative">
        <label className="flex items-center gap-2 rounded-md border border-line bg-surface-2 px-2 focus-within:border-ember">
          <Search className="size-3.5 text-faint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Cerca un ordigno"
            placeholder="Ordigno dall'archivio: B61, Tsar, W88, Francia…"
            className="min-h-8 w-full bg-transparent pointer-coarse:min-h-11 text-[12.5px] outline-none placeholder:text-faint"
          />
        </label>
        {list.length > 0 && (
          <ul className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-md border border-line-strong bg-surface shadow-xl">
            {list.map((w) => (
              <li key={w.id}>
                <button
                  className="flex w-full items-baseline justify-between gap-3 px-3 py-1.5 text-left text-[12.5px] hover:bg-surface-2"
                  onClick={() => {
                    chooseWeapon(w.id);
                    setQ("");
                  }}
                >
                  <span>
                    {w.name} <span className="text-faint">· {t(ORIGIN_LABEL[w.origin])} · {w.year}</span>
                  </span>
                  <span className="num shrink-0 text-muted">{formatYield(w.yNom)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {weapon && (
        <div className="rounded-lg border border-line bg-surface-2/50 p-2.5 text-[12px]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-medium">{weapon.name}</span>
            <button className="text-[11px] text-ember hover:underline" onClick={() => set({ view: "archivio", archiveWeapon: weapon.id })}>
              scheda d'archivio →
            </button>
          </div>
          <p className="text-faint">
            {t(ORIGIN_LABEL[weapon.origin])} · {t(weapon.kind)} · {weapon.year} · resa {formatYield(weapon.yMin)}–{formatYield(weapon.yMax)} ({t(weapon.confidence)})
          </p>
        </div>
      )}

      <Slider label="Potenza" log min={0.001} max={100_000} value={det.yieldKt} onChange={(v) => up({ yieldKt: roundYield(v) })} display={formatYield(det.yieldKt)} />
      <div className="flex flex-wrap gap-1">
        {[0.02, 1, 15, 100, 300, 1000, 5000, 50000].map((y) => (
          <Chip key={y} active={Math.abs(det.yieldKt - y) < y * 0.01} onClick={() => up({ yieldKt: y })}>
            {formatYield(y)}
          </Chip>
        ))}
      </div>
      <Slider
        label="Frazione di fissione"
        min={0}
        max={100}
        value={det.fission * 100}
        onChange={(v) => up({ fission: Math.round(v) / 100 })}
        display={`${Math.round(det.fission * 100)}%`}
        hint="Pesa su fallout e radiazione pronta. Le armi termonucleari moderne sono in genere circa metà fissione."
      />

      <p className="kicker pt-1">Natura dello scoppio</p>
      <div className="grid grid-cols-2 gap-1">
        {BURSTS.map((b) => (
          <button
            key={b.id}
            title={b.hint}
            onClick={() => up({ burst: b.id, hobM: b.id === "high" && det.hobM < 5000 ? 30_000 : b.id === "air" && det.hobM > 20_000 ? 600 : det.hobM })}
            className={cx(
              "min-h-8 rounded-md border px-2 text-left text-[12px] pointer-coarse:min-h-11",
              det.burst === b.id ? "border-ember bg-ember-soft text-ember" : "border-line text-muted hover:text-fg",
            )}
          >
            {b.label}
          </button>
        ))}
      </div>
      <p className="text-[11.5px] leading-snug text-faint">{BURSTS.find((b) => b.id === det.burst)?.hint}</p>
      {det.burst === "air" && (
        <>
          <Slider label="Quota di scoppio" log min={10} max={20_000} value={det.hobM} onChange={(v) => up({ hobM: Math.round(v) })} display={formatDist(det.hobM, units)} />
          <div className="flex flex-wrap gap-1">
            {[
              ["Ottima 20 psi", 20],
              ["Ottima 10 psi", 10],
              ["Ottima 5 psi", 5],
              ["Ottima 2 psi", 2],
              ["Ottima 1 psi", 1],
            ].map(([l, p]) => (
              <Chip key={l} onClick={() => up({ hobM: Math.round(optimumHobM(det.yieldKt, p as number)) })}>
                {l}
              </Chip>
            ))}
          </div>
        </>
      )}
      {det.burst === "high" && (
        <Slider label="Quota" log min={5000} max={600_000} value={det.hobM} onChange={(v) => up({ hobM: Math.round(v / 100) * 100 })} display={formatDist(det.hobM, units)} hint="Starfish Prime: 400 km. Sopra i 30 km l'EMP E1 diventa l'effetto principale." />
      )}
      {det.burst === "subsurface" && (
        <Slider
          label="Profondità di sepoltura"
          log
          min={1}
          max={1500}
          value={det.burialM}
          onChange={(v) => up({ burialM: Math.round(v) })}
          display={`${Math.round(det.burialM)} m`}
          hint={`Profondità scalata ${Math.round(det.burialM / Math.cbrt(det.yieldKt))} m/kt^⅓. Il contenimento richiede in genere oltre ~120 m/kt^⅓ (Sedan: 41).`}
        />
      )}
      {(det.burst === "surface" || det.burst === "subsurface") && (
        <div>
          <p className="mb-1 text-[12.5px] text-muted">Terreno, per il cratere</p>
          <Segmented
            size="sm"
            value={det.soil}
            onChange={(v) => up({ soil: v })}
            options={[
              { id: "secco", label: "Asciutto" },
              { id: "umido", label: "Umido" },
              { id: "corallo", label: "Atollo", title: "Barriera corallina satura d'acqua, come Bikini ed Enewetak" },
            ]}
          />
        </div>
      )}
      {det.burst === "underwater" && (
        <Slider label="Profondità dell'acqua" log min={5} max={2000} value={det.waterDepthM} onChange={(v) => up({ waterDepthM: Math.round(v) })} display={`${Math.round(det.waterDepthM)} m`} />
      )}
      <div className="flex items-center justify-between gap-3 text-[12.5px]">
        <span className="text-muted">Ritardo rispetto al primo scoppio</span>
        <NumberField label="Ritardo rispetto al primo scoppio" className="w-28" value={det.delayS} min={0} step={1} suffix="s" onChange={(v) => up({ delayS: Math.max(0, v) })} />
      </div>
    </Section>
  );
}

function roundYield(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
}

const ScenarioIO = memo(function ScenarioIO() {
  const saved = useStore((s) => s.saved);
  const save = useStore((s) => s.saveScenario);
  const load = useStore((s) => s.loadScenario);
  const del = useStore((s) => s.deleteSaved);
  const [name, setName] = useState("");
  return (
    <Section title="Scenari salvati" kicker="Nel browser, solo su questo dispositivo" defaultOpen={false}>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Nome dello scenario"
          placeholder="Nome dello scenario"
          className="min-h-8 w-full rounded-md border border-line bg-surface-2 px-2 text-[12.5px] outline-none focus:border-ember"
        />
        <Button variant="outline" disabled={!name.trim()} onClick={() => { save(name.trim()); setName(""); }}>
          Salva
        </Button>
      </div>
      {saved.length === 0 && <p className="text-[12px] text-faint">Nessuno scenario salvato.</p>}
      <ul className="divide-y divide-line">
        {saved.map((s) => (
          <li key={s.name} className="flex items-center gap-2 py-1.5">
            <button className="min-w-0 flex-1 text-left" onClick={() => load(s.scenario)}>
              <span className="block truncate text-[12.5px]">{s.name}</span>
              <span className="block text-[11px] text-faint">
                {s.scenario.dets.length} detonazioni · {new Date(s.savedAt).toLocaleString(LOCALE)}
              </span>
            </button>
            <button className="p-1 text-faint pointer-coarse:p-3 hover:text-blast" onClick={() => del(s.name)}>
              <Trash2 className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </Section>
  );
});

/* -------------------------------------------------------------- */

function EnvironmentTab() {
  const env = useStore((s) => s.env);
  const patch = useStore((s) => s.patchEnv);
  const det = useStore(activeDet);
  const weather = useStore((s) => s.weather[weatherKey(det.lat, det.lon)]);
  const w = weather && weather !== "error" ? weather : null;
  return (
    <>
      <ReliefSection />
      <Section title="Meteo nel punto" kicker={w?.fixed ? "Venti misurati in un test" : "Open-Meteo, condizioni attuali"} chapter="termico">
        {weather === "error" && <Callout tone="warn">Meteo non raggiungibile: si usano valori di riferimento.</Callout>}
        {!weather && <p className="text-[12px] text-faint">Lettura in corso…</p>}
        {w && !w.fixed && (
          <dl className="num grid grid-cols-3 gap-2 text-[12px]">
            <Mini k="Temperatura" v={w.tempC != null ? `${w.tempC.toFixed(0)} °C` : "—"} />
            <Mini k="Umidità" v={w.rh != null ? `${Math.round(w.rh)}%` : "—"} />
            <Mini k="Nubi" v={w.cloud != null ? `${Math.round(w.cloud * 100)}%` : "—"} />
            <Mini k="Visibilità" v={w.visibilityM != null ? `${Math.round(w.visibilityM / 1000)} km` : "—"} />
            <Mini k="Pressione" v={w.pressureHpa != null ? `${Math.round(w.pressureHpa)} hPa` : "—"} />
            <Mini k="Quota suolo" v={w.elevationM != null ? `${Math.round(w.elevationM)} m` : "—"} />
            <Mini k="Vento" v={w.windMs != null ? `${formatWind(w.windMs)} m/s` : "—"} />
            <Mini k="Da" v={w.windFromDeg != null ? formatDeg(w.windFromDeg) : "—"} />
            <Mini k="Pioggia" v={w.precipMm != null ? `${w.precipMm} mm` : "—"} />
          </dl>
        )}
        {env.windMode === "manual" && env.atmoMode === "manual" ? (
          <p className="text-[11.5px] leading-snug text-faint">Solo informativo: lo scenario usa i valori manuali qui sotto. I casi storici non dipendono mai dal meteo di oggi.</p>
        ) : (
          w && (
            <p className="text-[11.5px] leading-snug text-faint">
              {w.fixed ? "Questi venti vengono da una lezione e non dal meteo di oggi. " : w.at ? `Letto il ${new Date(w.at).toLocaleString(LOCALE, { dateStyle: "medium", timeStyle: "short" })}. ` : ""}Resta salvato con lo scenario e nei link condivisi.{" "}
              <button className="text-ember underline" onClick={() => useStore.setState((s) => ({ weather: Object.fromEntries(Object.entries(s.weather).filter(([k]) => k !== weatherKey(det.lat, det.lon))), dets: [...s.dets] }))}>
                Rileggi
              </button>
            </p>
          )
        )}
      </Section>
      <Section title="Vento per il fallout" kicker="Direzione e velocità del trasporto" chapter="fallout">
        <Segmented
          value={env.windMode}
          onChange={(v) => patch({ windMode: v })}
          options={[
            { id: "strati", label: "A strati", title: "Ogni quota della nube con il suo vento, dai venti attuali fino a 24 km" },
            { id: "quota", label: "Medio", title: "Un solo vento efficace fra il suolo e la nube, dai venti attuali fino a 24 km" },
            { id: "meteo", label: "Al suolo", title: "Vento attuale a 10 metri" },
            { id: "manual", label: "Manuale" },
          ]}
        />
        {(env.windMode === "quota" || env.windMode === "strati") &&
          (w?.aloft ? <WindProfile levels={w.aloft} yieldKt={det.yieldKt} layered={env.windMode === "strati"} /> : w && <Callout tone="warn">Venti in quota non disponibili in questo punto: si usa quello al suolo.</Callout>)}
        {env.windMode === "manual" && (
          <>
            <Slider label="Velocità" min={0.5} max={40} step={0.5} value={env.windMs} onChange={(v) => patch({ windMs: v })} display={`${formatWind(env.windMs)} m/s · ${Math.round(env.windMs * 3.6)} km/h`} />
            <WindRose from={env.windFrom} onChange={(v) => patch({ windFrom: v })} />
          </>
        )}
        <p className="text-[11.5px] leading-snug text-faint">
          {env.windMode === "strati"
            ? "Il fallout cade per ore attraverso venti diversi. Qui la nube è divisa in strati: ciò che parte da una quota cade lungo la direzione del vento medio fra quella quota e il suolo, e i pennacchi degli strati si sommano. Se i venti girano con la quota, il pennacchio diventa più largo e più corto (Glasstone, §9.99)."
            : "Il fallout cade per ore attraverso venti diversi. Glasstone lo riassume in un solo «vento efficace»: la media fra il vento medio sotto la base della nube e quello sotto la sommità (§9.84). Se i venti cambiano direzione con la quota, il pennacchio reale è più largo e più corto: scegli «A strati» per vederlo."}
        </p>
      </Section>
      <Section title="Atmosfera" kicker="Trasmissione del calore e onda d'urto" chapter="termico">
        <Segmented value={env.atmoMode} onChange={(v) => patch({ atmoMode: v })} options={[{ id: "meteo", label: "Dal meteo" }, { id: "manual", label: "Manuale" }]} />
        {env.atmoMode === "manual" && (
          <>
            <Slider label="Visibilità" log min={1} max={80} value={env.visibilityKm} onChange={(v) => patch({ visibilityKm: Math.round(v) })} display={`${Math.round(env.visibilityKm)} km`} hint="Foschia e smog assorbono il lampo termico: 10 km di visibilità accorciano molto i raggi delle ustioni." />
            <Slider label="Umidità relativa" min={0} max={100} value={env.rh} onChange={(v) => patch({ rh: Math.round(v) })} display={`${Math.round(env.rh)}%`} />
            <Slider label="Copertura nuvolosa" min={0} max={100} value={env.cloud * 100} onChange={(v) => patch({ cloud: v / 100 })} display={`${Math.round(env.cloud * 100)}%`} hint="Con nubi sopra lo scoppio una parte del calore viene riflessa verso il suolo; qui si considera solo l'attenuazione." />
            <Slider label="Pressione al suolo" min={600} max={1050} value={env.pressureHpa} onChange={(v) => patch({ pressureHpa: Math.round(v) })} display={`${Math.round(env.pressureHpa)} hPa`} hint="Città d'alta quota (La Paz, 650 hPa): l'onda si propaga un po' più lontano a pari sovrapressione relativa." />
            <Toggle on={env.rain} onChange={(v) => patch({ rain: v })} label="Pioggia in corso" hint="Rainout: il fallout cade prima e più concentrato." />
          </>
        )}
      </Section>
    </>
  );
}

/** Winds from the ground to the top of the cloud: speed as length, direction as heading (hodograph). */
export function WindProfile({ levels, yieldKt, layered }: { levels: WindLevel[]; yieldKt: number; layered: boolean }) {
  const c = cloudDims(yieldKt);
  const eff = effectiveWind(levels, c.baseM, c.topM);
  const shear = shearDeg(levels, c.baseM, c.topM);
  const top = Math.max(c.topM * 1.12, 12_000);
  const used = levels.filter((l) => l.h <= top);
  const max = Math.max(...used.map((l) => l.ms), 5);
  const H = 190;
  const y = (h: number) => H - 16 - (h / top) * (H - 28);
  return (
    <div className="rounded-xl border border-line bg-surface-2/50 p-3">
      <svg viewBox={`0 0 290 ${H}`} className="w-full" role="img" aria-label="Vento alle diverse quote">
        <rect x="34" y={y(c.topM)} width="246" height={Math.max(2, y(c.baseM) - y(c.topM))} rx="6" fill="var(--ember)" opacity="0.13" />
        <text x="276" y={y(c.topM) + 11} textAnchor="end" fontSize="9" fill="var(--ember)">{LANG === "en" ? "cloud" : "nube"}</text>
        {[0, 5, 10, 15, 20, 25, 30, 40].filter((k) => k * 1000 <= top).map((k) => (
          <g key={k}>
            <line x1="34" x2="280" y1={y(k * 1000)} y2={y(k * 1000)} stroke="var(--line)" />
            <text x="29" y={y(k * 1000) + 3} textAnchor="end" fontSize="8.5" fill="var(--faint)" className="num">{k} km</text>
          </g>
        ))}
        <path d={used.map((l, i) => `${i ? "L" : "M"}${(40 + (l.ms / max) * 170).toFixed(1)},${y(l.h).toFixed(1)}`).join("")} fill="none" stroke="var(--emp)" strokeWidth="1.6" />
        {used.map((l) => {
          const x = 40 + (l.ms / max) * 170;
          return (
            <g key={l.h} transform={`translate(${x.toFixed(1)} ${y(l.h).toFixed(1)}) rotate(${l.from + 180})`}>
              <title>{`${(l.h / 1000).toFixed(1)} km: ${l.ms.toFixed(0)} m/s da ${formatDeg(l.from)}`}</title>
              <path d="M0 -7 L3.6 5 L0 2.6 L-3.6 5 Z" fill="var(--fg)" />
            </g>
          );
        })}
        <text x="40" y={H - 3} fontSize="8.5" fill="var(--faint)">0</text>
        <text x="210" y={H - 3} textAnchor="middle" fontSize="8.5" fill="var(--faint)" className="num">{max.toFixed(0)} m/s</text>
      </svg>
      <p className="mt-1 text-[12px]">
        Vento efficace <span className="num text-ember">{formatWind(eff.ms)} m/s</span> da {formatDeg(eff.from)}
        {shear > 25 && (
          <span className="block text-[11.5px] text-muted">
            Base e sommità della nube derivano in direzioni diverse di {Math.round(shear)}°{layered ? ": il pennacchio si apre a ventaglio." : ": il pennacchio reale si apre a ventaglio."}
          </span>
        )}
      </p>
      {layered && <DriftFan layers={falloutLayers(levels, c.baseM, c.topM)} baseM={c.baseM} />}
    </div>
  );
}

/** Seen from above: where the material of each slice drifts in an hour, coloured by its height. */
function DriftFan({ layers, baseM }: { layers: FalloutLayer[]; baseM: number }) {
  const size = 132;
  const c = size / 2;
  const max = Math.max(...layers.map((l) => l.ms), 1);
  const top = Math.max(...layers.map((l) => l.h));
  const end = (l: FalloutLayer) => {
    const a = (l.downwindDeg * Math.PI) / 180;
    const r = (l.ms / max) * (c - 16);
    return [c + Math.sin(a) * r, c - Math.cos(a) * r] as const;
  };
  const tint = (h: number) => `color-mix(in oklab, var(--ember) ${Math.round((h / top) * 100)}%, var(--emp))`;
  return (
    <div className="mt-2 flex items-center gap-3 border-t border-line pt-2">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="shrink-0" role="img" aria-label="Direzione in cui cade il fallout di ogni strato, vista dall'alto">
        <circle cx={c} cy={c} r={c - 16} fill="var(--surface-2)" stroke="var(--line)" />
        <circle cx={c} cy={c} r={(c - 16) / 2} fill="none" stroke="var(--line)" strokeDasharray="2 3" />
        {["N", "E", "S", LANG === "en" ? "W" : "O"].map((l, i) => (
          <text key={l} x={c + [0, 1, 0, -1][i] * (c - 7)} y={c + [-1, 0, 1, 0][i] * (c - 7) + 3} textAnchor="middle" fontSize="9" fill="var(--faint)">
            {l}
          </text>
        ))}
        {layers.map((l) => {
          const [x, y] = end(l);
          return (
            <line key={l.h} x1={c} y1={c} x2={x} y2={y} stroke={tint(l.h)} strokeWidth={l.h < baseM ? 1 : 2} strokeLinecap="round" opacity={l.h < baseM ? 0.7 : 0.95}>
              <title>{`Da ${(l.h / 1000).toFixed(1)} km: verso ${formatDeg(l.downwindDeg)}, ${Math.round(l.ms * 3.6)} km/h`}</title>
            </line>
          );
        })}
        <circle cx={c} cy={c} r="2.5" fill="var(--fg)" />
      </svg>
      <div className="min-w-0 text-[11.5px] leading-snug text-muted">
        <p>Dove cade ciò che parte da ogni quota, visto dall'alto.</p>
        <p className="mt-1.5 flex items-center gap-1.5 text-faint">
          <span className="num">{(layers[0].h / 1000).toFixed(0)}</span>
          <span className="h-1.5 flex-1 rounded-full" style={{ background: "linear-gradient(90deg, var(--emp), var(--ember))" }} />
          <span className="num">{(top / 1000).toFixed(0)} km</span>
        </p>
        <p className="mt-1.5 text-faint">Bordo del cerchio: {Math.round(max * 3.6)} km in un'ora. Tratti sottili: il gambo, con un decimo della radioattività.</p>
      </div>
    </div>
  );
}

function Mini({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-md bg-surface-2/60 px-2 py-1">
      <dt className="font-sans text-[10.5px] text-faint">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

function WindRose({ from, onChange }: { from: number; onChange: (v: number) => void }) {
  const size = 120;
  const c = size / 2;
  const a = ((from - 90) * Math.PI) / 180;
  const to = ((from + 180 - 90) * Math.PI) / 180;
  return (
    <div className="flex items-center gap-4">
      <svg
        width={size}
        height={size}
        className="shrink-0 cursor-crosshair touch-none"
        onPointerDown={(e) => {
          const handle = (ev: PointerEvent | React.PointerEvent) => {
            const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
            const x = ev.clientX - rect.left - c;
            const y = ev.clientY - rect.top - c;
            const deg = (Math.atan2(y, x) * 180) / Math.PI + 90;
            onChange(Math.round((deg + 360) % 360));
          };
          handle(e);
          const move = (ev: PointerEvent) => handle(ev);
          const upFn = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", upFn);
          };
          window.addEventListener("pointermove", move);
          window.addEventListener("pointerup", upFn);
        }}
      >
        <circle cx={c} cy={c} r={c - 4} fill="var(--surface-2)" stroke="var(--line-strong)" />
        {Array.from({ length: 16 }, (_, i) => {
          const t = ((i * 22.5 - 90) * Math.PI) / 180;
          const r1 = i % 4 === 0 ? c - 14 : c - 9;
          return <line key={i} x1={c + Math.cos(t) * r1} y1={c + Math.sin(t) * r1} x2={c + Math.cos(t) * (c - 5)} y2={c + Math.sin(t) * (c - 5)} stroke="var(--faint)" />;
        })}
        {["N", "E", "S", LANG === "en" ? "W" : "O"].map((l, i) => {
          const t = ((i * 90 - 90) * Math.PI) / 180;
          return (
            <text key={l} x={c + Math.cos(t) * (c - 22)} y={c + Math.sin(t) * (c - 22) + 4} textAnchor="middle" fontSize="10" fill="var(--muted)">
              {l}
            </text>
          );
        })}
        <line x1={c + Math.cos(a) * (c - 10)} y1={c + Math.sin(a) * (c - 10)} x2={c + Math.cos(to) * 20} y2={c + Math.sin(to) * 20} stroke="var(--ember)" strokeWidth="2.5" markerEnd="url(#arr)" />
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--ember)" />
          </marker>
        </defs>
      </svg>
      <div className="text-[12px]">
        <p className="text-muted">Proviene da</p>
        <p className="num text-[15px]">{formatDeg(from)}</p>
        <p className="mt-1 text-faint">Il pennacchio va verso {formatDeg((from + 180) % 360)}. Trascina sulla rosa.</p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- */

function PopulationTab() {
  const pop = useStore((s) => s.pop);
  const patch = useStore((s) => s.patchPop);
  const day = useSim().harm?.day;
  const sideBySide = () => {
    const s = useStore.getState();
    const now = currentScenario();
    s.set({
      pinned: { label: "Di notte", scenario: { ...now, pop: { ...now.pop, when: "notte" } } },
      pop: { ...s.pop, when: "giorno" },
      layers: { ...s.layers, heat: true },
      resultsTab: "confronto",
      stage: "2d",
      split: true,
    });
  };
  const total = pop.mix.outdoor + pop.mix.ordinary + pop.mix.substantial || 1;
  const setMix = (k: keyof typeof pop.mix, v: number) => {
    // keep the sum at 1 by redistributing the remainder proportionally among the other classes
    const others = (Object.keys(pop.mix) as (keyof typeof pop.mix)[]).filter((x) => x !== k);
    const rest = 1 - v;
    const sumOthers = others.reduce((a, x) => a + pop.mix[x], 0) || 1;
    const mix = { ...pop.mix, [k]: v };
    for (const o of others) mix[o] = (pop.mix[o] / sumOthers) * rest;
    patch({ mix });
  };
  const presets = [
    { label: "Notte, in casa", when: "notte" as const, mix: { outdoor: 0.02, ordinary: 0.96, substantial: 0.02 } },
    { label: "Giorno, senza allarme", when: "giorno" as const, mix: { outdoor: 0.25, ordinary: 0.72, substantial: 0.03 } },
    { label: "Allarme di 10 minuti", mix: { outdoor: 0.05, ordinary: 0.75, substantial: 0.2 } },
    { label: "Protezione civile piena", mix: { outdoor: 0.01, ordinary: 0.3, substantial: 0.69 } },
  ];
  return (
    <>
      <Section title="Ora del giorno" kicker="Dove si trovano le persone" chapter="modello">
        <Segmented
          value={pop.when}
          onChange={(v) => patch({ when: v })}
          options={[
            { id: "notte", label: "Notte" },
            { id: "giorno", label: "Giorno feriale" },
          ]}
        />
        <p className="text-[11.5px] leading-snug text-faint">
          {pop.when === "notte"
            ? "Ognuno è dove abita, come nei censimenti."
            : "Molti sono al lavoro o a scuola: i centri si riempiono e le cinture dei pendolari si svuotano, a parità di persone."}
        </p>
        {pop.when === "giorno" &&
          (pop.historic ? (
            <Callout>La popolazione storica è nota solo per residenza: qui il giorno non cambia nulla.</Callout>
          ) : day ? (
            <DayChart p={day} />
          ) : (
            <p className="text-[11.5px] text-faint">Nessun centro con più di 100.000 persone nei dintorni: la distribuzione resta quella della notte.</p>
          ))}
        {!pop.historic && (
          <Button variant="outline" onClick={sideBySide}>
            <Columns2 className="size-3.5" /> Affianca notte e giorno
          </Button>
        )}
      </Section>
      <Section title="Quanto sono riparate" kicker="Ripartizione fra condizioni di riparo" chapter="sanita">
        <div className="flex flex-wrap gap-1">
          {presets.map((p) => (
            <Chip key={p.label} onClick={() => patch({ mix: p.mix, ...(p.when && { when: p.when }) })}>
              {p.label}
            </Chip>
          ))}
        </div>
        <MixBar mix={pop.mix} />
        <Slider label="All'aperto" min={0} max={100} value={(pop.mix.outdoor / total) * 100} onChange={(v) => setMix("outdoor", v / 100)} display={`${Math.round((pop.mix.outdoor / total) * 100)}%`} hint="Esposti al lampo termico e alla radiazione: le ustioni dominano nelle zone medie." />
        <Slider label="In edifici ordinari" min={0} max={100} value={(pop.mix.ordinary / total) * 100} onChange={(v) => setMix("ordinary", v / 100)} display={`${Math.round((pop.mix.ordinary / total) * 100)}%`} hint="Protetti dal calore ma esposti a crolli e vetri. Fattore di protezione dal fallout ≈ 3." />
        <Slider label="In rifugi sostanziali" min={0} max={100} value={(pop.mix.substantial / total) * 100} onChange={(v) => setMix("substantial", v / 100)} display={`${Math.round((pop.mix.substantial / total) * 100)}%`} hint="Cantine e rifugi in cemento armato: fattore di protezione dal fallout ≈ 40." />
      </Section>
      <Section title="Densità" kicker="Come la popolazione è distribuita" chapter="modello">
        {pop.historic && HISTORIC[pop.historic] && (
          <Callout>
            <span className="font-medium text-fg">{HISTORIC[pop.historic].label}.</span> Popolazione civile per distanza dal punto zero, da Glasstone e Dolan, tab. 12.09. Sostituisce le città di oggi entro {HISTORIC[pop.historic].replaceKm} km.{" "}
            <button className="text-ember underline" onClick={() => patch({ historic: null })}>
              Usa la popolazione di oggi
            </button>
          </Callout>
        )}
        <Segmented
          value={pop.model}
          onChange={(v) => patch({ model: v })}
          options={[
            { id: "clark", label: "Profilo urbano" },
            { id: "disc", label: "Dischi uniformi" },
          ]}
        />
        <p className="text-[11.5px] leading-snug text-faint">
          {pop.model === "clark"
            ? "Ogni città ha un centro denso che si dirada verso la periferia (modello di Clark, ρ = ρ₀·e^(−r/b)): più realistico per gli scoppi sul centro."
            : "Ogni città è un disco a densità costante, come nella versione originale: più semplice da leggere."}
        </p>
        <Slider label="Scala della popolazione" log min={0.05} max={3} value={pop.scale} onChange={(v) => patch({ scale: Math.round(v * 100) / 100 })} display={`× ${pop.scale.toFixed(2)}`} hint="Moltiplica gli abitanti: utile per avvicinarsi a un anno passato o futuro." />
        <Slider label="Densità rurale di fondo" min={0} max={500} step={5} value={pop.rural} onChange={(v) => patch({ rural: v })} display={`${Math.round(pop.rural)} ab/km²`} hint="Applicata solo alle terre emerse, fuori dalle città. Azzerala per i deserti." />
      </Section>
      <Section title="Ipotesi sanitarie" kicker="Che cosa succede dopo" chapter="sanita">
        <Segmented
          value={pop.care}
          onChange={(v) => patch({ care: v })}
          options={[
            { id: "collassata", label: "Sanità sopraffatta" },
            { id: "normale", label: "Cure disponibili" },
          ]}
        />
        <p className="text-[11.5px] leading-snug text-faint">
          Dose letale mediana (LD50) {pop.care === "normale" ? "≈ 4,5 Gy con terapia di supporto" : "≈ 3 Gy senza cure: dopo un attacco su una città gli ospedali sono distrutti o sommersi"}.
        </p>
        <Toggle on={pop.firestorm} onChange={(v) => patch({ firestorm: v })} label="Tempesta di fuoco urbana" hint="Incendi che si fondono in un'unica colonna (Hiroshima, Amburgo 1943): morti per asfissia e calore anche nei rifugi." />
      </Section>
    </>
  );
}

function MixBar({ mix }: { mix: { outdoor: number; ordinary: number; substantial: number } }) {
  const t = mix.outdoor + mix.ordinary + mix.substantial || 1;
  return (
    <div className="flex h-2.5 overflow-hidden rounded-full bg-surface-3">
      <span style={{ width: `${(mix.outdoor / t) * 100}%`, background: "var(--heat)" }} />
      <span style={{ width: `${(mix.ordinary / t) * 100}%`, background: "var(--muted)" }} />
      <span style={{ width: `${(mix.substantial / t) * 100}%`, background: "var(--rad)" }} />
    </div>
  );
}

/* -------------------------------------------------------------- */

function ThresholdTab() {
  const thr = useStore((s) => s.thr);
  const patch = useStore((s) => s.patchThr);
  const layers = useStore((s) => s.layers);
  const toggle = useStore((s) => s.toggleLayer);
  const styleId = useStore((s) => s.styleId);
  const set = useStore((s) => s.set);
  const units = useStore((s) => s.units);
  const [psiNew, setPsiNew] = useState(3);
  const allPsi = [200, 50, 20, 10, 5, 3, 2, 1, 0.5];
  const windows: [string, [number, number]][] = [
    ["Prima ora", [0, 1]],
    ["Primo giorno", [0, 24]],
    ["Prima settimana", [0, 168]],
    ["Primo mese", [0, 720]],
    ["Dal giorno 2 al 14", [24, 336]],
  ];
  return (
    <>
      <Section title="Livelli sulla mappa" kicker="Che cosa disegnare">
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              ["fireball", "Palla di fuoco", "#fff1d6"],
              ["blast", "Onda d'urto", "var(--blast)"],
              ["thermal", "Calore", "var(--heat)"],
              ["radiation", "Radiazione pronta", "var(--rad)"],
              ["fallout", "Fallout", "var(--fall)"],
              ["crater", "Cratere / surge", "#8a8175"],
              ["emp", "Orizzonte EMP", "var(--emp)"],
              ["heat", "Mappa delle vittime", "#c0283a"],
              ["relief", "Ombra dei rilievi", "var(--emp)"],
              ["labels", "Etichette sugli anelli", "var(--muted)"],
            ] as const
          ).map(([k, l, c]) => (
            <button
              key={k}
              onClick={() => toggle(k)}
              className={cx("flex min-h-8 items-center gap-2 rounded-md border pointer-coarse:min-h-11 px-2 text-left text-[12px]", layers[k] ? "border-line-strong text-fg" : "border-line text-faint")}
            >
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: layers[k] ? c : "transparent", border: `1.5px solid ${c}` }} />
              {l}
            </button>
          ))}
        </div>
        <label className="block text-[12.5px]">
          <span className="text-muted">Base cartografica</span>
          <select value={styleId} onChange={(e) => set({ styleId: e.target.value as typeof styleId })} className="mt-1 min-h-8 w-full rounded-md border border-line bg-surface-2 px-2">
            {MAP_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </Section>
      <Section title="Sovrapressioni" kicker="Anelli dell'onda d'urto" chapter="onda-urto">
        <div className="flex flex-wrap gap-1">
          {Array.from(new Set([...allPsi, ...thr.psi]))
            .sort((a, b) => b - a)
            .map((p) => (
              <Chip key={p} active={thr.psi.includes(p)} onClick={() => patch({ psi: thr.psi.includes(p) ? thr.psi.filter((x) => x !== p) : [...thr.psi, p] })}>
                {units.pressure === "kPa" ? `${Math.round(p * 6.895)} kPa` : `${p} psi`}
              </Chip>
            ))}
        </div>
        <div className="flex items-center gap-2 text-[12.5px]">
          <span className="text-muted">Soglia personalizzata</span>
          <NumberField label="Soglia personalizzata" className="w-24" value={psiNew} min={0.1} max={1000} step={0.1} suffix="psi" onChange={setPsiNew} />
          <Button variant="outline" onClick={() => !thr.psi.includes(psiNew) && psiNew > 0 && patch({ psi: [...thr.psi, psiNew] })}>
            Aggiungi
          </Button>
        </div>
      </Section>
      <Section title="Calore" kicker="Soglie termiche" chapter="termico">
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              ["burn3", "Ustioni 3° grado"],
              ["ignite", "Innesco incendi"],
              ["burn2", "Ustioni 2° grado"],
              ["burn1", "Ustioni 1° grado"],
            ] as const
          ).map(([k, l]) => (
            <Chip key={k} active={thr.thermal[k]} onClick={() => patch({ thermal: { ...thr.thermal, [k]: !thr.thermal[k] } })}>
              {l}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Radiazione pronta" kicker="Dosi nei primi secondi" chapter="radiazione-iniziale">
        <div className="flex flex-wrap gap-1">
          {[20, 8, 4.5, 2, 1, 0.5, 0.1].map((g) => (
            <Chip key={g} active={thr.promptGy.includes(g)} onClick={() => patch({ promptGy: thr.promptGy.includes(g) ? thr.promptGy.filter((x) => x !== g) : [...thr.promptGy, g] })}>
              {units.dose === "rad" ? `${g * 100} rad` : `${g} Gy`}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Fallout" kicker="Che cosa misurano le curve" chapter="fallout">
        <Segmented
          value={thr.falloutMode}
          onChange={(v) => patch({ falloutMode: v })}
          options={[
            { id: "dose", label: "Dose accumulata" },
            { id: "rate", label: "Rateo a H+1" },
          ]}
        />
        {thr.falloutMode === "dose" ? (
          <>
            <p className="text-[11.5px] leading-snug text-faint">Dose totale all'aperto nella finestra scelta, partendo dall'arrivo della nube. Decadimento t^−1,2 (Way–Wigner).</p>
            <div className="flex flex-wrap gap-1">
              {windows.map(([l, w]) => (
                <Chip key={l} active={thr.windowH[0] === w[0] && thr.windowH[1] === w[1]} onClick={() => patch({ windowH: w })}>
                  {l}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {[3000, 1000, 400, 100, 25, 5, 1].map((d) => (
                <Chip key={d} active={thr.falloutDose.includes(d)} onClick={() => patch({ falloutDose: thr.falloutDose.includes(d) ? thr.falloutDose.filter((x) => x !== d) : [...thr.falloutDose, d] })}>
                  {d} rad
                </Chip>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="text-[11.5px] leading-snug text-faint">Rateo di riferimento a un'ora dallo scoppio (H+1), il modo classico di disegnare le curve nei manuali di protezione civile.</p>
            <div className="flex flex-wrap gap-1">
              {[3000, 1000, 300, 100, 30, 10, 1].map((d) => (
                <Chip key={d} active={thr.falloutRate.includes(d)} onClick={() => patch({ falloutRate: thr.falloutRate.includes(d) ? thr.falloutRate.filter((x) => x !== d) : [...thr.falloutRate, d] })}>
                  {d} rad/h
                </Chip>
              ))}
            </div>
          </>
        )}
        <p className="text-[11.5px] text-faint">La finestra di dose vale anche per il conteggio delle vittime da fallout.</p>
      </Section>
      <Section title="Unità di misura" kicker="Visualizzazione">
        <Segmented value={units.distance} onChange={(v) => set({ units: { ...units, distance: v } })} options={[{ id: "km", label: "Metri, km" }, { id: "mi", label: "Piedi, miglia" }]} />
        <Segmented value={units.pressure} onChange={(v) => set({ units: { ...units, pressure: v } })} options={[{ id: "psi", label: "psi" }, { id: "kPa", label: "kPa" }]} />
        <Segmented value={units.dose} onChange={(v) => set({ units: { ...units, dose: v } })} options={[{ id: "Gy", label: "Gray (Gy)" }, { id: "rad", label: "rad" }]} />
      </Section>
    </>
  );
}
