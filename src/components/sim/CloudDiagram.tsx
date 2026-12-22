import type { Effects } from "@/lib/model/effects";
import { formatDist, formatWind } from "@/lib/format";
import { useStore } from "@/state/store";

type Puff = { x: number; y: number; r: number; tone: number };
const rand = (seed: number) => {
  let s = seed;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

/** Round clumps that fill the cap and the stem; the same cloud always comes out the same. */
function puffs(cx: number, top: number, base: number, rx: number, stemW: number, ground: number): { cap: Puff[]; stem: Puff[] } {
  const r = rand(7);
  const h = Math.max(base - top, 8);
  const cap: Puff[] = [];
  for (let i = 0; i < 120; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const size = h * (0.16 + 0.13 * r()) * (1.1 - 0.35 * d);
    // flat below, domed above
    const y = Math.sin(a) * d;
    cap.push({ x: cx + Math.cos(a) * d * (rx - size * 0.9), y: top + h * (0.56 + (y < 0 ? y * 0.5 : y * 0.3)) + size * 0.12, r: size, tone: r() });
  }
  cap.sort((a, b) => b.y - a.y + (a.tone - b.tone) * h * 0.25);
  const stem: Puff[] = [];
  const n = 46;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const w = stemW * (0.8 + 1.5 * Math.exp(-k * 9) + 0.7 * Math.max(0, k - 0.75) * 4);
    stem.push({ x: cx + (r() - 0.5) * w * 1.1, y: ground - (ground - base - h * 0.1) * k, r: w * (0.55 + 0.25 * r()), tone: r() });
  }
  return { cap, stem };
}

/** Side view of the stabilised mushroom cloud, with altitude references. */
export function CloudDiagram({ e }: { e: Effects }) {
  const units = useStore((s) => s.units);
  const W = 360;
  const H = 300;
  const m = { l: 40, r: 12, t: 12, b: 26 };
  const topKm = e.cloud.topM / 1000;
  const maxKm = Math.max(20, Math.ceil((topKm * 1.15) / 5) * 5);
  const halfWidthKm = Math.max(e.cloud.radiusM / 1000 * 1.25, maxKm * 0.45);
  const sy = (km: number) => H - m.b - (km / maxKm) * (H - m.t - m.b);
  const cx = (m.l + W - m.r) / 2;
  const sx = (km: number) => cx + (km / halfWidthKm) * ((W - m.l - m.r) / 2);
  const top = sy(topKm);
  const base = sy(e.cloud.baseM / 1000);
  const rx = sx(e.cloud.radiusM / 1000) - cx;
  const stemW = Math.max(3, rx * 0.22);
  const refs = [
    { km: 8.849, label: "Everest" },
    { km: 11, label: "Aereo di linea" },
    { km: 12, label: "Tropopausa (medie latitudini)", dash: true },
    { km: 18, label: "Concorde" },
    { km: 21, label: "U-2" },
    { km: 39, label: "Lancio di Baumgartner" },
    { km: 50, label: "Stratopausa", dash: true },
  ].filter((r) => r.km < maxKm);
  const ticks = Array.from({ length: Math.floor(maxKm / (maxKm > 40 ? 10 : 5)) + 1 }, (_, i) => i * (maxKm > 40 ? 10 : 5));
  // names keep at least one line of distance, going up
  const refY: number[] = [];
  refs.forEach((r, i) => refY.push(Math.min(sy(r.km) - 3, i ? refY[i - 1] - 10 : Infinity)));
  const fb = e.fireballM / 1000;
  const hob = e.hobM / 1000;
  const cloud = puffs(cx, top, base, rx, stemW, sy(0));
  const ratio = (halfWidthKm / maxKm) * ((H - m.t - m.b) / ((W - m.l - m.r) / 2));
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <defs>
          <radialGradient id="puff" cx="36%" cy="26%" r="78%">
            <stop offset="0%" stopColor="#fffaf0" />
            <stop offset="42%" stopColor="#e6d8c6" />
            <stop offset="78%" stopColor="#a48d78" />
            <stop offset="100%" stopColor="#75614f" />
          </radialGradient>
          <radialGradient id="dust" cx="32%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#e2c7a4" />
            <stop offset="50%" stopColor="#ab8b6b" />
            <stop offset="100%" stopColor="#5e4a39" />
          </radialGradient>
          <radialGradient id="ball">
            <stop offset="0%" stopColor="#fffdf2" />
            <stop offset="55%" stopColor="#ffd98a" />
            <stop offset="100%" stopColor="#ff8a3c" />
          </radialGradient>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a1024" />
            <stop offset="45%" stopColor="#24406f" />
            <stop offset="82%" stopColor="#7d9cc0" />
            <stop offset="100%" stopColor="#d3c3ab" />
          </linearGradient>
          <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="4" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="13" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <clipPath id="frame">
            <rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} rx="8" />
          </clipPath>
        </defs>
        <rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} rx="8" fill="url(#sky)" />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l - 3} x2={m.l} y1={sy(t)} y2={sy(t)} stroke="var(--faint)" />
            <text x={m.l - 6} y={sy(t) + 3} textAnchor="end" fontSize="9" fill="var(--faint)" className="num">
              {t} km
            </text>
          </g>
        ))}
        {refs.map((r) => (
          <g key={r.label}>
            <line x1={m.l} x2={W - m.r} y1={sy(r.km)} y2={sy(r.km)} stroke="#fff" strokeOpacity="0.35" strokeDasharray={r.dash ? "5 4" : "1 3"} />
          </g>
        ))}
        <g clipPath="url(#frame)">
          <g filter="url(#rough)">
            {cloud.stem.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={e.det.burst === "underwater" ? "url(#puff)" : "url(#dust)"} />
            ))}
            {cloud.cap.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="url(#puff)" opacity={0.86 + 0.14 * p.tone} />
            ))}
          </g>
        </g>
        {/* fireball at burst height, to scale */}
        {fb > 0 && <circle cx={cx} cy={sy(hob)} r={Math.max(1.5, sx(fb) - cx)} fill="url(#ball)" />}
        <line x1={m.l} x2={W - m.r} y1={sy(0)} y2={sy(0)} stroke="var(--fg)" strokeOpacity="0.5" />
        {refs.map((r, i) => (
          <text
            key={r.label}
            x={W - m.r - 3}
            y={refY[i]}
            textAnchor="end"
            fontSize="8.5"
            fill="#fff"
            stroke="#14233f"
            strokeWidth="2.2"
            strokeOpacity="0.75"
            paintOrder="stroke"
          >
            {r.label}
          </text>
        ))}
        {/* dimension lines */}
        <line x1={cx - rx} x2={cx + rx} y1={top - 6} y2={top - 6} stroke="#ffb56b" strokeWidth="0.9" />
        <text x={cx} y={top - 9} textAnchor="middle" fontSize="9.5" fill="#ffc890" className="num">
          ⌀ {formatDist(e.cloud.radiusM * 2, units)}
        </text>
        <text x={cx} y={top + 14} textAnchor="middle" fontSize="9" fill="#3a2a1c" fontWeight="600" className="num">
          {formatDist(e.cloud.topM, units)}
        </text>
        <text x={cx} y={H - 8} textAnchor="middle" fontSize="9" fill="var(--muted)">
          {ratio > 1.05 ? `in orizzontale la scala è ridotta ${formatWind(ratio)} volte` : ratio < 0.95 ? `in orizzontale la scala è ingrandita ${formatWind(1 / ratio)} volte` : "stessa scala in orizzontale e in verticale"}
        </text>
      </svg>
      <figcaption className="text-[11.5px] text-faint">
        Nube stabilizzata, dimensioni interpolate dalle curve di Glasstone (fig. 2.16) e dai filmati dei test. La palla di fuoco in basso è disegnata in scala, alla quota di scoppio.
      </figcaption>
    </figure>
  );
}
