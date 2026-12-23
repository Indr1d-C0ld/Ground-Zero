import { useEffect, useRef, useState } from "react";
import { Columns2, Crosshair, Layers, MapPin, Maximize2, Minus, Mountain, Map as MapIcon, Pause, Play, Plus, Redo2, Undo2, X } from "lucide-react";
import { redo, undo, useStore } from "@/state/store";
import { useSim } from "@/hooks/useSimulation";
import { mapBus } from "@/components/sim/MapView";
import { sceneBus } from "@/components/sim3d/bus";
import { formatDist } from "@/lib/format";
import { formatPressure, formatRad, formatTime, formatYield } from "@/lib/format";
import { RELIEF_COLORS } from "@/lib/reliefRaster";
import { falloutColor, mapTone, ringColor } from "@/lib/palette";
import { cx } from "@/components/ui";

export function MapToolbar() {
  const mapMode = useStore((s) => s.mapMode);
  const set = useStore((s) => s.set);
  const fit = useStore((s) => s.fit);
  const canUndo = useStore((s) => s.canUndo);
  const canRedo = useStore((s) => s.canRedo);
  const modes = [
    { id: "move" as const, icon: MapPin, label: "Sposta lo scoppio", text: "Sposta" },
    { id: "add" as const, icon: Plus, label: "Aggiungi detonazione", text: "Aggiungi" },
    { id: "probe" as const, icon: Crosshair, label: "Sonda puntuale", text: "Sonda" },
  ];
  return (
    <div className="stage-panel pointer-events-auto flex shrink-0 items-center gap-1 p-1 pointer-coarse:gap-0">
      {modes.map((m) => (
        <button
          key={m.id}
          title={m.label}
          onClick={() => set({ mapMode: mapMode === m.id ? "pan" : m.id })}
          aria-pressed={mapMode === m.id}
          className={cx("flex min-h-8 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[12px] pointer-coarse:min-h-10 pointer-coarse:min-w-10", mapMode === m.id ? "bg-ember text-on-ember" : "text-muted hover:bg-surface-2 hover:text-fg")}
        >
          <m.icon className="size-3.5" />
          <span className="hidden xl:inline">{m.text}</span>
        </button>
      ))}
      <span className="mx-0.5 h-5 w-px bg-line" />
      <button title="Annulla (Ctrl+Z)" disabled={!canUndo} onClick={undo} className="grid size-8 place-items-center pointer-coarse:size-10 rounded-lg text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30">
        <Undo2 className="size-3.5" />
      </button>
      <button title="Ripeti (Ctrl+Maiusc+Z)" disabled={!canRedo} onClick={redo} className="grid size-8 place-items-center pointer-coarse:size-10 rounded-lg text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30">
        <Redo2 className="size-3.5" />
      </button>
      <button title="Inquadra gli effetti" onClick={fit} className="grid size-8 place-items-center pointer-coarse:size-10 rounded-lg text-muted hover:bg-surface-2 hover:text-fg">
        <Maximize2 className="size-3.5" />
      </button>
    </div>
  );
}

/** Map or 3D scene, and the two maps side by side when a scenario is pinned. */
export function StageSwitch() {
  const stage = useStore((s) => s.stage);
  const pinned = useStore((s) => s.pinned);
  const split = useStore((s) => s.split);
  const set = useStore((s) => s.set);
  const btn = (on: boolean) => cx("flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium pointer-coarse:min-h-10", on ? "bg-ember text-on-ember shadow" : "text-muted hover:bg-surface-2 hover:text-fg");
  return (
    <div className="stage-panel pointer-events-auto flex items-center gap-1 p-1">
      <button aria-pressed={stage === "2d" && !split} onClick={() => set({ stage: "2d", split: false })} className={btn(stage === "2d" && !(split && pinned))}>
        <MapIcon className="size-3.5" /> Mappa
      </button>
      <button aria-pressed={stage === "3d"} onClick={() => set({ stage: "3d", split: false })} className={btn(stage === "3d")}>
        <Mountain className="size-3.5" /> 3D
      </button>
      {pinned && (
        <button title="Due mappe alla stessa scala" aria-pressed={split} onClick={() => set({ stage: "2d", split: true })} className={btn(stage === "2d" && split)}>
          <Columns2 className="size-3.5" />
          <span className="max-xl:hidden">Affianca</span>
        </button>
      )}
    </div>
  );
}

/** Zoom buttons and scale bar. */
export function StageCorner() {
  const stage = useStore((s) => s.stage);
  const units = useStore((s) => s.units);
  const mpp = mapBus((s) => s.mpp);
  const zoom = (d: number) => (stage === "3d" ? sceneBus.dolly(d > 0 ? 0.62 : 1.6) : mapBus.getState().zoom(d));
  const unit = units.distance === "km" ? 1 : 1.609344;
  let bar = 0;
  if (mpp > 0) {
    const max = (mpp * 110) / unit;
    const p = 10 ** Math.floor(Math.log10(max));
    bar = [5, 2, 1].map((k) => k * p).find((v) => v <= max) ?? p;
  }
  return (
    <div className="ml-auto flex flex-col items-end gap-2">
      <div className="stage-panel pointer-events-auto flex flex-col p-1 pointer-coarse:hidden">
        <button title="Ingrandisci" onClick={() => zoom(1)} className="stage-btn">
          <Plus className="size-4" />
        </button>
        <button title="Riduci" onClick={() => zoom(-1)} className="stage-btn">
          <Minus className="size-4" />
        </button>
      </div>
      {stage === "2d" && bar > 0 && (
        <div className="scalebar num" style={{ width: (bar * unit) / mpp }}>
          {formatDist(bar * unit, units)}
        </div>
      )}
    </div>
  );
}

const T_MIN = 1e-4;
const T_MAX = 86400 * 2;

export function TimelineBar() {
  const timeS = useStore((s) => s.timeS);
  const playing = useStore((s) => s.playing);
  const set = useStore((s) => s.set);
  const units = useStore((s) => s.units);
  const speed = useStore((s) => s.speed);
  const { effects, active } = useSim();
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const t = useStore.getState().timeS ?? T_MIN;
      const v = useStore.getState().speed;
      // compressed playback is logarithmic: one decade of time every ~2.4 seconds
      const next = v === "compressa" ? t * Math.pow(10, dt / 2.4) : t + dt * Number(v);
      if (next >= T_MAX) {
        set({ timeS: T_MAX, playing: false });
        return;
      }
      set({ timeS: next });
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [playing, set]);

  if (timeS == null)
    return (
      <button onClick={() => set({ timeS: T_MIN, playing: true })} className="ignite pointer-events-auto mx-auto flex items-center gap-2.5 rounded-full py-2 pr-5 pl-2 text-[13.5px] font-medium">
        <span className="grid size-8 place-items-center rounded-full bg-on-ember/15">
          <Play className="size-4 fill-current" />
        </span>
        Avvia la detonazione
      </button>
    );
  const pos = ((Math.log10(timeS) - Math.log10(T_MIN)) / (Math.log10(T_MAX) - Math.log10(T_MIN))) * 1000;
  const tl = timeS - active.det.delayS;
  const rs = tl > 0 ? active.shockRadiusAt(tl) : 0;
  const psi = rs > 0 ? active.psiAt(rs) : 0;
  let phase = "In attesa della detonazione";
  if (tl > 0) {
    if (tl < active.tmaxS * 0.1) phase = "Palla di fuoco in espansione; raggi X assorbiti dall'aria";
    else if (tl < active.tmaxS * 10) phase = "Impulso termico: il calore viaggia alla velocità della luce";
    else if (psi > 0.5 && rs > 0) phase = `Onda d'urto in corsa · fronte a ${formatPressure(psi, units)}`;
    else if (tl < active.cloud.riseS) phase = "La nube sale verso la tropopausa";
    else if (active.plume.active) phase = "Ricaduta: il fallout si deposita sottovento";
    else phase = "Nube stabilizzata; nessuna ricaduta locale significativa";
  }
  const marks = [
    { t: active.tmaxS, l: "picco termico" },
    { t: 1, l: "1 s" },
    { t: 60, l: "1 min" },
    { t: 3600, l: "1 h" },
    { t: 86400, l: "1 g" },
  ].filter((m, i) => i === 0 || Math.abs(Math.log10(m.t / active.tmaxS)) > 1.5);
  return (
    <div className="stage-panel pointer-events-auto mx-auto w-full max-w-3xl p-3">
      <div className="flex items-center gap-3">
        <button onClick={() => set({ playing: !playing, timeS: timeS >= T_MAX * 0.99 ? T_MIN : timeS })} className="grid size-9 shrink-0 place-items-center rounded-full bg-ember text-on-ember">
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="num text-[18px] leading-none whitespace-nowrap">t = {formatTime(timeS)}</span>
            <span className="truncate text-[11.5px] text-muted">{phase}</span>
          </div>
          <div className="relative mt-1.5">
            <input
              type="range"
              className="rng"
              aria-label="Tempo dallo scoppio"
              min={0}
              max={1000}
              value={pos}
              style={{ ["--p" as string]: `${pos / 10}%` }}
              onChange={(e) => set({ timeS: 10 ** (Math.log10(T_MIN) + (Number(e.target.value) / 1000) * (Math.log10(T_MAX) - Math.log10(T_MIN))), playing: false })}
            />
            <div className="pointer-events-none relative h-3 text-[9px] text-faint">
              {marks.map((mk) => {
                const p = ((Math.log10(mk.t) - Math.log10(T_MIN)) / (Math.log10(T_MAX) - Math.log10(T_MIN))) * 100;
                return (
                  <span key={mk.l} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${p}%` }}>
                    {mk.l}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 rounded-lg bg-surface-2 p-0.5 text-[11px] max-sm:hidden" role="group" aria-label="Velocità">
          {(
            [
              ["compressa", "Tutto", "Due giorni in mezzo minuto: il tempo scorre in scala logaritmica"],
              ["1", "1×", "Tempo reale"],
              ["10", "10×", "Dieci volte il tempo reale"],
            ] as const
          ).map(([id, l, tip]) => (
            <button key={id} title={tip} aria-pressed={speed === id} onClick={() => set({ speed: id })} className={cx("num min-h-7 rounded-md px-2", speed === id ? "bg-surface-3 text-fg shadow-sm" : "text-muted hover:text-fg")}>
              {l}
            </button>
          ))}
        </div>
        <button onClick={() => set({ timeS: null, playing: false })} className="grid size-7 shrink-0 place-items-center rounded-md text-faint hover:text-fg" title="Chiudi">
          <X className="size-4" />
        </button>
      </div>
      {effects.length > 1 && <p className="mt-1 text-[11px] text-faint">Scala logaritmica del tempo. Le detonazioni con ritardo compaiono al loro istante.</p>}
    </div>
  );
}

export function Legend() {
  const [open, setOpen] = useState(() => window.innerWidth >= 1500);
  const { active } = useSim();
  const units = useStore((s) => s.units);
  const thr = useStore((s) => s.thr);
  const layers = useStore((s) => s.layers);
  const reliefView = useStore((s) => s.reliefView);
  // in the 3D scene the colours leave room for the damage once the burst begins
  const seen = useStore((s) => s.stage !== "3d" || s.timeS === null);
  const tone = mapTone(useStore((s) => s.styleId));
  const rings = active.rings.filter((r) => r.radiusM > 0);
  return (
    <div className="stage-panel pointer-events-auto max-w-60 text-[11.5px]">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-3 py-2 text-left">
        <Layers className="size-3.5 text-muted" />
        <span className="flex-1 font-medium">Legenda</span>
        <span className="num text-faint">{formatYield(active.yieldKt)}</span>
      </button>
      {open && (
        <div className="space-y-1 px-3 pb-3">
          {rings.map((r) => (
            <div key={r.id} className="flex items-center gap-2">
              <span
                className="size-3 shrink-0 rounded-full border"
                style={{ borderColor: ringColor(r, tone), background: r.group === "thermal" || r.group === "radiation" ? "transparent" : `color-mix(in srgb, ${ringColor(r, tone)} 35%, transparent)`, borderStyle: r.group === "thermal" ? "dashed" : r.group === "radiation" ? "dotted" : "solid" }}
              />
              <span className="truncate text-muted">{r.group === "blast" ? `${r.short} · ${r.label}` : r.label}</span>
            </div>
          ))}
          {layers.fallout && active.fallout.length > 0 && (
            <div className="pt-1">
              <p className="mb-1 text-faint">{thr.falloutMode === "rate" ? "Fallout, rateo a H+1" : `Fallout, dose ${thr.windowH[0]}–${thr.windowH[1]} h`}</p>
              <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                {active.fallout.map((c, i) => (
                  <span key={c.level} className="inline-flex items-center gap-1">
                    <span className="size-2.5 rounded-sm" style={{ background: falloutColor(active.fallout.length - 1 - i, active.fallout.length, tone), outline: "1px solid var(--line-strong)" }} />
                    <span className="num">{formatRad(c.level, units, c.mode === "rate")}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
          {layers.relief && active.shield && seen && (
            <div className="pt-1">
              <p className="mb-1 text-faint">{reliefView === "calore" ? "Effetto del rilievo sul calore" : "Effetto del rilievo sull'onda"}</p>
              <p className="flex items-center gap-2 text-muted">
                <span className="size-3 shrink-0 rounded-sm" style={{ background: RELIEF_COLORS[tone].less, opacity: 0.7 }} />
                {reliefView === "calore" ? "In ombra: il lampo non arriva" : "Pendio opposto: più debole"}
              </p>
              {reliefView === "onda" && (
                <p className="flex items-center gap-2 text-muted">
                  <span className="size-3 shrink-0 rounded-sm" style={{ background: RELIEF_COLORS[tone].more, opacity: 0.7 }} />
                  Pendio rivolto allo scoppio: più forte
                </p>
              )}
            </div>
          )}
          {layers.heat && (
            <div className="pt-1">
              <p className="mb-1 text-faint">Morti per km²</p>
              <div className="h-2 rounded-full" style={{ background: "linear-gradient(to right, rgb(40,10,60), rgb(150,20,50), rgb(230,100,40), rgb(255,236,170))" }} />
              <div className="num flex justify-between text-faint">
                <span>1</span>
                <span>100</span>
                <span>20 000</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
