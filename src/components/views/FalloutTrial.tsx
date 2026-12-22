import { useMemo, useState } from "react";
import { trialRows, trialScore, type Modello } from "@/lib/model/confronto";
import { LANG } from "@/i18n";

const LEFT = 66;
const RIGHT = 14;
const ROW = 15;
const HEAD = 22;
const DOM = [0.4, 1000];
const TICKS = [1, 10, 100, 1000];

/** Downwind length of each contour in six tests, observed and computed, with the scores of the models of the time. */
export function FalloutTrial() {
  const rows = useMemo(trialRows, []);
  const [hover, setHover] = useState<number | null>(null);
  // on a phone the drawing is narrower, not smaller: the labels stay readable
  const [W] = useState(() => (window.innerWidth < 640 ? 360 : 640));
  const num = (v: number) => v.toLocaleString(LANG, { maximumSignificantDigits: v >= 1000 ? 3 : 2 });
  const one = (v: number) => v.toLocaleString(LANG, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const x = (v: number) => LEFT + (Math.log(v / DOM[0]) / Math.log(DOM[1] / DOM[0])) * (W - LEFT - RIGHT);
  let y = 6;
  const placed = rows.map((r, i) => {
    const first = !i || rows[i - 1].test !== r.test;
    if (first) y += HEAD;
    const at = y;
    y += ROW;
    return { r, first, y: at };
  });
  const H = y + 30;
  const models: { id: Modello; name: string }[] = [
    { id: "strati", name: "Ground Zero, a strati" },
    { id: "medio", name: "Ground Zero, vento medio" },
    { id: "dnaf1", name: "DNAF-1" },
    { id: "delfic", name: "DELFIC" },
  ];
  const h = hover == null ? null : rows[hover];
  return (
    <figure className="my-6">
      <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-muted">
        <li className="flex items-center gap-1.5">
          <svg width="12" height="12" aria-hidden="true"><path d="M6 0.5L11.5 6L6 11.5L0.5 6Z" fill="var(--fg)" /></svg>Misurata sul posto
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4.5" fill="var(--ember)" /></svg>Calcolata, venti a strati
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="none" stroke="var(--emp)" strokeWidth="2" /></svg>Calcolata, vento medio
        </li>
      </ul>
      <div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none" role="img" aria-label="Lunghezza delle curve di fallout in sei test, misurata e calcolata" onPointerLeave={() => setHover(null)}>
          {TICKS.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={10} y2={H - 28} stroke="var(--line)" strokeWidth="0.8" />
              <text x={x(t)} y={H - 16} textAnchor={t === 1000 ? "end" : "middle"} fontSize="10" fill="var(--faint)" className="num">{t.toLocaleString(LANG)}</text>
            </g>
          ))}
          <text x={(LEFT + W - RIGHT) / 2} y={H - 3} textAnchor="middle" fontSize="10" fill="var(--muted)">Lunghezza sottovento, km</text>
          {placed.map(({ r, first, y: at }, i) => (
            <g key={i} onPointerEnter={() => setHover(i)}>
              {first && <text x={0} y={at - 8} fontSize="11.5" fontWeight="600" fill="var(--fg)">{r.test}</text>}
              <rect x={0} y={at - ROW / 2 + 1} width={W} height={ROW} fill={hover === i ? "var(--surface-2)" : "transparent"} />
              <text x={LEFT - 8} y={at + 4.5} textAnchor="end" fontSize="10" fill="var(--muted)" className="num">{r.rate.toLocaleString(LANG)} R/h</text>
              <line x1={x(r.oss.km)} x2={x(r.strati.km)} y1={at + 1} y2={at + 1} stroke="var(--line-strong)" strokeWidth="1.5" />
              <circle cx={x(r.medio.km)} cy={at + 1} r="3.6" fill="var(--bg)" stroke="var(--emp)" strokeWidth="1.8" />
              <circle cx={x(r.strati.km)} cy={at + 1} r="4.2" fill="var(--ember)" stroke="var(--bg)" strokeWidth="1" />
              <path d={`M${x(r.oss.km)} ${at - 4}l5 5l-5 5l-5 -5Z`} fill="var(--fg)" stroke="var(--bg)" strokeWidth="1" />
            </g>
          ))}
        </svg>
      </div>
      <p className="min-h-[1.5em] text-[12.5px] text-muted" aria-live="polite">
        {h
          ? `${h.test}, ${h.rate.toLocaleString(LANG)} R/h: misurata ${num(h.oss.km)} km, a strati ${num(h.strati.km)} km, vento medio ${num(h.medio.km)} km`
          : "Ogni riga è una curva: il rateo a un'ora dallo scoppio. Passa sopra una riga per leggere i valori."}
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-[13px] leading-snug">
          <thead>
            <tr>
              {["Modello", "Lunghezza: scarto tipico", "entro un fattore 2", "Area: scarto tipico", "entro un fattore 2", "Direzione"].map((t, i) => (
                <th key={i} className="border-b-2 border-line-strong px-2 py-1.5 text-left font-medium">{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {models.map(({ id, name }) => {
              const s = trialScore(rows, id);
              return (
                <tr key={id} className="border-b border-line">
                  <td className="px-2 py-1.5 text-fg">{name}</td>
                  {[`× ${one(s.km)}`, `${s.kmIn2} / ${s.n}`, `× ${one(s.km2)}`, `${s.km2In2} / ${s.n}`, `${Math.round(s.deg)}°`].map((v, i) => (
                    <td key={i} className="num px-2 py-1.5 whitespace-nowrap text-muted">{v}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <details className="mt-3 text-[13px]">
        <summary className="cursor-pointer text-muted">Tutti i valori, curva per curva</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-[12px] leading-snug">
            <thead>
              <tr>
                {["Test", "R/h a H+1", "km, misurata", "km, a strati", "km, vento medio", "km, DELFIC", "km², misurata", "km², a strati", "km², DELFIC"].map((t) => (
                  <th key={t} className="border-b border-line-strong px-2 py-1 text-left font-medium">{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-line">
                  <td className="px-2 py-1">{r.test}</td>
                  {[r.rate, r.oss.km, r.strati.km, r.medio.km, r.delfic?.km, r.oss.km2, r.strati.km2, r.delfic?.km2].map((v, k) => (
                    <td key={k} className="num px-2 py-1 text-muted">{v == null ? "–" : num(v)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <figcaption className="mt-2 text-[12px] text-faint">Scarto tipico: media geometrica del rapporto fra calcolato e misurato, sulle curve date per tutti i modelli. Venti e schede dei test: DNA 1251-1-EX (1979). Curve misurate, DNAF-1 e DELFIC: DNA 6168F, con la scala di Koon corretta. Le curve Ground Zero sono calcolate ora, nel browser.</figcaption>
    </figure>
  );
}
