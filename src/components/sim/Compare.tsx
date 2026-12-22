import { ArrowLeftRight, Columns2, Pin, PinOff } from "lucide-react";
import { LOCALE } from "@/i18n";
import { usePinnedSim, useSim, type Simulation } from "@/hooks/useSimulation";
import { useStore } from "@/state/store";
import { formatDist, formatPeople, formatPressure, formatTime, formatYield } from "@/lib/format";
import { radiusForPsi, solveRadius } from "@/lib/physics/core";
import { Button, Callout } from "@/components/ui";

type Row = { label: string; get: (s: Simulation) => number; fmt: (v: number) => string };

/** Current scenario (A) against the pinned one (B), metric by metric. */
export function Compare() {
  const a = useSim();
  const b = usePinnedSim((s) => s.sim);
  const pinned = useStore((s) => s.pinned);
  const units = useStore((s) => s.units);
  const pin = useStore((s) => s.pin);
  const swap = useStore((s) => s.swapPinned);
  const set = useStore((s) => s.set);
  if (!pinned)
    return (
      <div className="space-y-3 p-4">
        <h3 className="font-serif text-xl">Confronto fra due scenari</h3>
        <p className="text-[13px] leading-relaxed text-muted">
          Metti da parte lo scenario che hai davanti, poi cambia quello che vuoi: potenza, quota, città, riparo. Qui troverai i due casi fianco a fianco, e sulla mappa potrai vederli alla stessa scala.
        </p>
        <Button variant="solid" onClick={pin}>
          <Pin className="size-3.5" /> Metti da parte questo scenario
        </Button>
      </div>
    );
  const dist = (v: number) => (v > 0 ? formatDist(v, units) : "—");
  const psi = (p: number) => ({ label: `Raggio dei ${formatPressure(p, units)}`, get: (s: Simulation) => ringOr(s, p), fmt: dist });
  const groups: { title: string; rows: Row[] }[] = [
    {
      title: "Persone",
      rows: [
        { label: "Morti", get: (s) => (s.harm ? s.harm.deaths + s.harm.falloutDeaths : NaN), fmt: formatPeople },
        { label: "Feriti", get: (s) => s.harm?.injuries ?? NaN, fmt: formatPeople },
        { label: "Morti da fallout", get: (s) => s.harm?.falloutDeaths ?? NaN, fmt: formatPeople },
        { label: "Da evacuare", get: (s) => s.harm?.evacuate ?? NaN, fmt: formatPeople },
      ],
    },
    {
      title: "Distanze",
      rows: [
        psi(20),
        psi(5),
        psi(1),
        { label: "Ustioni di 3° grado", get: (s) => solveRadius(s.active.fluenceAt, s.active.burn.burn3, 1, 400_000), fmt: dist },
        { label: "Radiazione pronta, 5 Gy", get: (s) => solveRadius(s.active.promptAt, 5, 1, 30_000), fmt: dist },
        { label: "Fallout, portata", get: (s) => (s.active.plume.active ? s.active.falloutReachKm * 1000 : 0), fmt: dist },
      ],
    },
    {
      title: "Fenomeni",
      rows: [
        { label: "Potenza totale", get: (s) => s.effects.reduce((t, e) => t + e.yieldKt, 0), fmt: formatYield },
        { label: "Quota di scoppio", get: (s) => s.active.hobM, fmt: dist },
        { label: "Palla di fuoco", get: (s) => s.active.fireballM, fmt: dist },
        { label: "Cratere, diametro", get: (s) => s.active.craterRadiusM * 2, fmt: dist },
        { label: "Sommità della nube", get: (s) => s.active.cloud.topM, fmt: dist },
        { label: "Picco del calore", get: (s) => s.active.tmaxS, fmt: formatTime },
      ],
    },
  ];
  // over open sea or a test site there is nobody to compare
  const nobody = [a, b].every((s) => s?.harm && groups[0].rows.every((r) => r.get(s) === 0));
  return (
    <div className="space-y-4 p-4">
      <div className="grid grid-cols-2 gap-2">
        <Side letter="A" tone="ember" label="Scenario attuale" sub={`${a.active.det.place.split(",")[0] || "Punto sulla mappa"} · ${formatYield(a.active.yieldKt)}`} />
        <Side letter="B" tone="emp" label="Messo da parte" sub={pinned.label} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button variant="outline" onClick={() => set({ stage: "2d", split: true })}>
          <Columns2 className="size-3.5" /> Affianca le mappe
        </Button>
        <Button variant="outline" onClick={swap}>
          <ArrowLeftRight className="size-3.5" /> Scambia
        </Button>
        <Button onClick={() => set({ pinned: null, split: false })}>
          <PinOff className="size-3.5" /> Togli
        </Button>
      </div>
      {!b ? (
        <p className="text-[12px] text-faint">Calcolo in corso…</p>
      ) : (
        (nobody ? groups.slice(1) : groups).map((g) => (
          <section key={g.title}>
            <h4 className="kicker mb-1.5">{g.title}</h4>
            <ul className="space-y-2.5">
              {g.rows.map((r) => (
                <CompareRow key={r.label} label={r.label} a={r.get(a)} b={r.get(b)} fmt={r.fmt} />
              ))}
            </ul>
          </section>
        ))
      )}
      <Callout>I due scenari usano le stesse soglie. Cambiando una sola cosa alla volta si vede che cosa pesa davvero: di solito quota di scoppio e riparo contano quanto la potenza.</Callout>
    </div>
  );
}

const ringOr = (s: Simulation, p: number) => (s.active.contained ? 0 : radiusForPsi(s.active.yieldKt, p, s.active.hobM) * s.active.pressureFactor * s.active.blastScale);

function Side({ letter, tone, label, sub }: { letter: string; tone: "ember" | "emp"; label: string; sub: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2/60 p-2.5">
      <p className="flex items-center gap-2 text-[11.5px] text-muted">
        <span className="grid size-5 place-items-center rounded-full text-[11px] font-medium" style={{ background: `var(--${tone})`, color: "var(--bg)" }}>
          {letter}
        </span>
        {label}
      </p>
      <p className="mt-1 text-[13px] leading-snug">{sub}</p>
    </div>
  );
}

function CompareRow({ label, a, b, fmt }: { label: string; a: number; b: number; fmt: (v: number) => string }) {
  const max = Math.max(a || 0, b || 0, 1e-12);
  const ratio = a > 0 && b > 0 ? a / b : null;
  const say = ratio == null ? "" : ratio > 1.03 ? `A ×${ratio.toLocaleString(LOCALE, { maximumFractionDigits: ratio < 10 ? 1 : 0 })}` : ratio < 0.97 ? `B ×${(1 / ratio).toLocaleString(LOCALE, { maximumFractionDigits: 1 / ratio < 10 ? 1 : 0 })}` : "pari";
  return (
    <li>
      <p className="flex items-baseline justify-between text-[12.5px]">
        <span>{label}</span>
        <span className="num text-[11px] text-faint">{say}</span>
      </p>
      {(
        [
          [a, "ember"],
          [b, "emp"],
        ] as const
      ).map(([v, c]) => (
        <span key={c} className="mt-1 grid grid-cols-[minmax(0,1fr)_5.2rem] items-center gap-2">
          <span className="h-1.5 overflow-hidden rounded-full bg-surface-3">
            <span className="block h-full rounded-full" style={{ width: `${Number.isFinite(v) ? (v / max) * 100 : 0}%`, background: `var(--${c})` }} />
          </span>
          <span className="num text-right text-[12px]">{Number.isFinite(v) ? fmt(v) : "…"}</span>
        </span>
      ))}
    </li>
  );
}
