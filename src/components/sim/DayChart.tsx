import { useState } from "react";
import { LANG, t } from "@/i18n";
import type { DayProfile } from "@/lib/model/daytime";

const W = 290;
const H = 150;
const L = 34;
const B = 22;
const MAX_KM = 20;

/** Density by distance from the centre, at night and on a working day. */
export function DayChart({ p }: { p: DayProfile }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(...p.day, ...p.night, 1);
  const x = (km: number) => L + (km / MAX_KM) * (W - L - 8);
  const y = (v: number) => H - B - (v / max) * (H - B - 12);
  const path = (v: number[]) => v.map((d, i) => `${i ? "L" : "M"}${x(p.km[i]).toFixed(1)},${y(d).toFixed(1)}`).join("");
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = [0.2, 0.5, 1, 2].map((k) => k * pow).find((s) => max / s <= 5) ?? pow * 2;
  const ticks = Array.from({ length: Math.floor(max / step) }, (_, i) => (i + 1) * step);
  const n = (v: number) => Number(v.toPrecision(2)).toLocaleString(LANG);
  const k = p.cityDay / p.cityNight - 1;
  const pct = `${k < 0 ? "−" : "+"}${Math.abs(Math.round(k * 100))}%`;
  const centre = p.centre.toLocaleString(LANG, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <div className="rounded-xl border border-line bg-surface-2/50 p-3">
      <ul className="mb-1 flex gap-4 text-[11.5px] text-muted">
        <li className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full" style={{ background: "var(--ember)" }} />Di giorno
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full" style={{ background: "var(--emp)" }} />Di notte
        </li>
      </ul>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full select-none"
        role="img"
        aria-label={`Persone per chilometro quadrato a seconda della distanza dal centro: di giorno in centro × ${centre}`}
        onPointerLeave={() => setAt(null)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const km = ((((e.clientX - box.left) / box.width) * W - L) / (W - L - 8)) * MAX_KM;
          setAt(Math.max(0, Math.min(p.km.length - 1, Math.round(km / (p.km[1] - p.km[0]) - 0.5))));
        }}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - 8} y1={y(v)} y2={y(v)} stroke="var(--line)" />
            <text x={L - 5} y={y(v) + 3} textAnchor="end" fontSize="8.5" fill="var(--faint)" className="num">{v.toLocaleString(LANG, { notation: "compact" })}</text>
          </g>
        ))}
        <line x1={L} x2={W - 8} y1={y(0)} y2={y(0)} stroke="var(--line-strong)" />
        {[0, 5, 10, 15, 20].map((v) => (
          <text key={v} x={x(v)} y={H - 9} textAnchor={v === 20 ? "end" : "middle"} fontSize="8.5" fill="var(--faint)" className="num">{v === 20 ? "20 km" : v}</text>
        ))}
        <path d={path(p.night)} fill="none" stroke="var(--emp)" strokeWidth="2" strokeLinejoin="round" />
        <path d={path(p.day)} fill="none" stroke="var(--ember)" strokeWidth="2" strokeLinejoin="round" />
        {at != null && (
          <g>
            <line x1={x(p.km[at])} x2={x(p.km[at])} y1={8} y2={y(0)} stroke="var(--line-strong)" />
            <circle cx={x(p.km[at])} cy={y(p.night[at])} r="4" fill="var(--emp)" stroke="var(--surface)" strokeWidth="2" />
            <circle cx={x(p.km[at])} cy={y(p.day[at])} r="4" fill="var(--ember)" stroke="var(--surface)" strokeWidth="2" />
          </g>
        )}
      </svg>
      <p className="min-h-[2.8em] text-[11.5px] leading-snug text-muted">
        {at == null
          ? `Persone per km² a seconda della distanza dal centro (${t(p.hub)}). Di giorno il centro è a × ${centre}, l'intera città a ${pct}.`
          : `A ${p.km[at].toLocaleString(LANG)} km dal centro: ${n(p.day[at])} persone per km² di giorno, ${n(p.night[at])} di notte.`}
      </p>
    </div>
  );
}
