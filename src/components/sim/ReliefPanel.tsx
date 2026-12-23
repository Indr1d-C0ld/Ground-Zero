import { useId, useMemo, useState } from "react";
import { Columns2, Loader2, RotateCcw } from "lucide-react";
import { LANG } from "@/i18n";
import { useSim } from "@/hooks/useSimulation";
import { retryTerrain } from "@/hooks/useTerrain";
import { currentScenario, useStore } from "@/state/store";
import type { Effects } from "@/lib/model/effects";
import { slopePsi } from "@/lib/model/relief";
import { reliefReach } from "@/lib/reliefRaster";
import { heightAt } from "@/lib/terrain";
import { destination } from "@/lib/physics/core";
import { formatDeg, formatDist, formatPeople } from "@/lib/format";
import { Button, Callout, Section, Segmented, Slider } from "@/components/ui";

/** Flat ground or the real hills, what the map shows of them, and a vertical section through the burst. */
export function ReliefSection() {
  const env = useStore((s) => s.env);
  const patch = useStore((s) => s.patchEnv);
  const view = useStore((s) => s.reliefView);
  const set = useStore((s) => s.set);
  const { active, relief, harm } = useSim();
  const on = env.terrain === "reale";
  const sideBySide = () => {
    const now = currentScenario();
    const s = useStore.getState();
    s.set({
      pinned: { label: "Terreno piatto", scenario: { ...now, env: { ...now.env, terrain: "piatto" } } },
      env: { ...s.env, terrain: "reale" },
      layers: { ...s.layers, relief: true },
      resultsTab: "confronto",
      stage: "2d",
      split: true,
    });
  };
  return (
    <Section title="Terreno" kicker="Colline e valli" chapter="modello">
      <Segmented
        value={env.terrain}
        onChange={(v) => patch({ terrain: v })}
        options={[
          { id: "piatto", label: "Piatto" },
          { id: "reale", label: "Rilievo reale", title: "Quote vere del terreno, lette da AWS Terrain Tiles" },
        ]}
      />
      <p className="text-[11.5px] leading-snug text-faint">
        {on
          ? "Dove una collina copre la palla di fuoco il lampo non arriva, e la radiazione pronta cala. L'onda d'urto invece aggira gli ostacoli: aumenta sui pendii rivolti allo scoppio e cala su quelli opposti."
          : "Come nei manuali: ogni effetto dipende solo dalla distanza, e le zone sono cerchi."}
      </p>
      {on && relief === "carico" && (
        <p className="flex items-center gap-2 text-[12px] text-muted" role="status">
          <Loader2 className="size-3.5 animate-spin" /> Leggo le quote del terreno…
        </p>
      )}
      {on && relief === "assente" && (
        <Callout tone="warn">
          Quote del terreno non raggiungibili: per ora il calcolo usa un terreno piatto.{" "}
          <button className="inline-flex items-center gap-1 text-ember underline" onClick={retryTerrain}>
            <RotateCcw className="size-3" /> Riprova
          </button>
        </Callout>
      )}
      {on && active.shield && (
        <>
          <div>
            <p className="mb-1.5 text-[11.5px] text-faint">Sulla mappa</p>
            <Segmented
              size="sm"
              value={view}
              onChange={(v) => {
                const s = useStore.getState();
                set({ reliefView: v, layers: { ...s.layers, relief: true } });
              }}
              options={[
                { id: "calore", label: "Ombra dal calore" },
                { id: "onda", label: "Onda d'urto" },
              ]}
            />
          </div>
          <CrossSection e={active} />
          {harm?.relief && harm.relief.inReach > 0 && (
            <p className="text-[12px] text-muted">
              Nascoste alla palla di fuoco: <span className="num text-fg">{formatPeople(harm.relief.hidden)}</span> persone su {formatPeople(harm.relief.inReach)} a distanza di ustione.
            </p>
          )}
        </>
      )}
      <Button variant="outline" onClick={sideBySide}>
        <Columns2 className="size-3.5" /> Affianca piatto e reale
      </Button>
    </Section>
  );
}

/** Bearing along which the terrain hides the most ground. */
function shadiest(e: Effects, reach: number): number {
  let best = 0;
  let most = -1;
  for (let deg = 0; deg < 360; deg += 5) {
    let hidden = 0;
    for (let i = 1; i <= 24; i++) {
      const [la, lo] = destination(e.det.lat, e.det.lon, deg, (reach * i) / 24);
      hidden += 1 - e.shield!.seenAt(la, lo);
    }
    if (hidden > most) {
      most = hidden;
      best = deg;
    }
  }
  return best;
}

const N = 160;
const W = 290;
const H = 158;

/** Ground, burst, sight lines and shadows along one bearing. Heights are exaggerated to fit. */
function CrossSection({ e }: { e: Effects }) {
  const units = useStore((s) => s.units);
  const unit = units.distance === "km" ? 1000 : 1609.344;
  const clip = useId();
  const [bearing, setBearing] = useState<number | null>(null);
  const shield = e.shield!;
  const reach = useMemo(() => Math.max(reliefReach(e, "calore"), reliefReach(e, "onda") * 0.7, 1000), [e]);
  const auto = useMemo(() => shadiest(e, reach), [e, reach]);
  const deg = bearing ?? auto;
  const pts = useMemo(
    () =>
      Array.from({ length: N + 1 }, (_, i) => {
        const r = (reach * i) / N;
        const [la, lo] = destination(e.det.lat, e.det.lon, deg, r);
        const flat = e.lut.psi(r);
        return { r, h: Math.max(0, heightAt(shield.terrain, la, lo) ?? 0), seen: shield.seenAt(la, lo), gain: flat > 0 ? slopePsi(flat, shield.slopeAt(la, lo)) / flat : 1 };
      }),
    [e, shield, deg, reach],
  );
  const burst = shield.groundM + e.hobM;
  const low = Math.min(...pts.map((p) => p.h));
  const high = Math.max(burst + e.fireballM, ...pts.map((p) => p.h)) * 1.02;
  const x = (r: number) => 34 + (r / reach) * (W - 44);
  const y = (h: number) => 8 + ((high - h) / Math.max(high - low, 1)) * (H - 58);
  const base = H - 44;
  const tick = [0.1, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100].find((k) => (reach / unit) * 0.99 < k * 5)! * unit;
  // runs of ground from which more than half of the fireball is hidden
  const shadows: [number, number][] = [];
  pts.forEach((p, i) => {
    if (p.seen >= 0.5) return;
    const last = shadows.at(-1);
    if (last && last[1] === i - 1) last[1] = i;
    else shadows.push([i, i]);
  });
  const strip = (color: (p: (typeof pts)[number]) => string | null, top: number) =>
    pts.slice(1).map((p, i) => {
      const c = color(p);
      return c ? <rect key={i} x={x(pts[i].r)} y={top} width={x(p.r) - x(pts[i].r) + 0.3} height="6" fill={c} shapeRendering="crispEdges" /> : null;
    });
  return (
    <div className="rounded-xl border border-line bg-surface-2/50 p-3">
      <p className="mb-1 text-[11.5px] text-muted">
        Sezione del terreno verso {formatDeg(deg)}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Sezione verticale del terreno, con lo scoppio e le zone in ombra">
        {shadows.map(([a, b]) => {
          const from = pts[Math.max(0, a - 1)];
          const line = `M${x(0)},${y(burst)}L${x(pts[b].r)},${y(pts[b].h)}`;
          return (
            <g key={a}>
              <path d={`M${x(from.r)},${y(from.h)}L${x(pts[b].r)},${y(pts[b].h)}${pts.slice(a, b + 1).reverse().map((p) => `L${x(p.r).toFixed(1)},${y(p.h).toFixed(1)}`).join("")}Z`} fill="var(--emp)" opacity="0.35" />
              <path d={line} stroke="var(--ember)" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.8" fill="none" />
            </g>
          );
        })}
        <path d={`M${x(0)},${base}${pts.map((p) => `L${x(p.r).toFixed(1)},${y(p.h).toFixed(1)}`).join("")}L${x(reach)},${base}Z`} fill="var(--surface-3)" stroke="var(--line-strong)" strokeWidth="0.8" />
        <clipPath id={clip}>
          <rect x={x(0)} y="0" width={W} height={H} />
        </clipPath>
        <ellipse clipPath={`url(#${clip})`} cx={x(0)} cy={y(burst)} rx={Math.max(2.5, (e.fireballM / reach) * (W - 44))} ry={Math.max(2.5, y(burst) - y(burst + e.fireballM))} fill="var(--heat)" opacity="0.9" />
        {strip((p) => (p.seen < 0.88 ? `color-mix(in srgb, var(--emp) ${Math.round((1 - p.seen) * 100)}%, transparent)` : null), base + 5)}
        {strip((p) => (Math.abs(Math.log(p.gain)) < 0.11 ? null : `color-mix(in srgb, ${p.gain < 1 ? "var(--emp)" : "var(--blast)"} ${Math.round(Math.min(1, Math.abs(Math.log(p.gain)) / Math.log(2.5)) * 100)}%, transparent)`), base + 15)}
        <rect x={x(0)} y={base + 5} width={W - 44} height="6" fill="none" stroke="var(--line-strong)" strokeWidth="0.5" />
        <rect x={x(0)} y={base + 15} width={W - 44} height="6" fill="none" stroke="var(--line-strong)" strokeWidth="0.5" />
        <text x="30" y={base + 10.5} textAnchor="end" fontSize="7.5" fill="var(--faint)">{LANG === "en" ? "heat" : "calore"}</text>
        <text x="30" y={base + 20.5} textAnchor="end" fontSize="7.5" fill="var(--faint)">{LANG === "en" ? "blast" : "onda"}</text>
        {Array.from({ length: Math.floor(reach / tick) }, (_, i) => (i + 1) * tick).map((r) => (
          <g key={r}>
            <path d={`M${x(r)},${base + 21}v3`} stroke="var(--line-strong)" strokeWidth="0.8" />
            <text x={Math.min(x(r), W - 12)} y={H - 8} textAnchor="middle" fontSize="8.5" fill="var(--faint)" className="num">{formatDist(r, units)}</text>
          </g>
        ))}
        <text x="30" y={y(high) + 7} textAnchor="end" fontSize="8" fill="var(--faint)" className="num">{Math.round(high)} m</text>
        <text x="30" y={base} textAnchor="end" fontSize="8" fill="var(--faint)" className="num">{Math.round(low)} m</text>
      </svg>
      <p className="mt-1 text-[11px] leading-snug text-faint">
        <span className="text-emp">■</span> più riparato e <span className="text-blast">■</span> più colpito che sul terreno piatto. Le quote sono esagerate rispetto alle distanze.
      </p>
      <Slider label="Direzione della sezione" min={0} max={355} step={5} value={deg} onChange={setBearing} display={formatDeg(deg)} />
    </div>
  );
}
