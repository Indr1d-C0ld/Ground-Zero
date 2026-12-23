import { useEffect, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { Box, Building2, Camera, Clapperboard, Eye, Flame, Moon, Mountain, Plane, Sun, Sunset } from "lucide-react";
import { useSim } from "@/hooks/useSimulation";
import { useStore } from "@/state/store";
import { formatDist, formatInt } from "@/lib/format";
import { ringColor } from "@/lib/palette";
import { RELIEF_COLORS, reliefReach } from "@/lib/reliefRaster";
import { canShow3d } from "@/lib/scene/state";
import { haversineM } from "@/lib/physics/core";
import { Scene3dEngine, type Daylight, type Quality, type View3d } from "@/components/sim3d/engine";
import { sceneBus } from "@/components/sim3d/bus";
import { destination } from "@/lib/physics/core";
import { nearestPlace } from "@/data/places";
import { cx } from "@/components/ui";

const LIGHTS: { id: Daylight; label: string; icon: typeof Sun }[] = [
  { id: "giorno", label: "Giorno", icon: Sun },
  { id: "tramonto", label: "Tramonto", icon: Sunset },
  { id: "notte", label: "Notte", icon: Moon },
];
const VIEWS: { id: View3d; label: string; icon: typeof Eye }[] = [
  { id: "regia", label: "Regia automatica: la camera segue l'evento", icon: Clapperboard },
  { id: "panorama", label: "Panorama", icon: Mountain },
  { id: "vicino", label: "Vicino al punto zero", icon: Flame },
  { id: "terra", label: "Da terra", icon: Eye },
  { id: "alto", label: "Dall'alto", icon: Plane },
];

/** Offset east and south (m) of a point from ground zero. */
function offset(lat0: number, lon0: number, lat: number, lon: number) {
  const x = haversineM(lat0, lon0, lat0, lon) * Math.sign(((lon - lon0 + 540) % 360) - 180);
  return { x, z: haversineM(lat0, lon0, lat, lon0) * Math.sign(lat0 - lat) };
}

export function Scene3d({ left, right }: { left: number; right: number }) {
  const { active: e } = useSim();
  const layers = useStore((s) => s.layers);
  const units = useStore((s) => s.units);
  const probe = useStore((s) => s.probe);
  const daylight = useStore((s) => s.daylight);
  const quality = useStore((s) => s.quality3d);
  const fitToken = useStore((s) => s.fitToken);
  const set = useStore((s) => s.set);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const engine = useRef<Scene3dEngine | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [load, setLoad] = useState<[number, number]>([0, 1]);
  const [buildings, setBuildings] = useState(0);
  const [directed, setDirected] = useState(true);
  const mapMode = useStore((s) => s.mapMode);
  const down = useRef<{ x: number; y: number } | null>(null);
  const shown = canShow3d(e);

  const rings = useMemo(
    () =>
      e.rings
        .filter((r) => r.radiusM > 0 && ((r.group === "blast" && layers.blast) || (r.group === "thermal" && layers.thermal) || (r.group === "radiation" && layers.radiation)))
        .sort((a, b) => b.radiusM - a.radiusM),
    [e, layers],
  );

  useEffect(() => {
    if (!canvas.current || !shown) return;
    let en: Scene3dEngine;
    try {
      en = new Scene3dEngine(canvas.current);
    } catch {
      setFailed("Questo dispositivo non riesce ad aprire la vista tridimensionale (WebGL 2 non disponibile).");
      return;
    }
    engine.current = en;
    en.onProgress = (a, b) => setLoad([a, b]);
    en.onBuildings = setBuildings;
    en.onDirected = setDirected;
    sceneBus.dolly = (k) => en.dolly(k);
    if (import.meta.env.DEV || location.search.includes("prova3d")) (window as unknown as { scene3d: Scene3dEngine }).scene3d = en;
    const ro = new ResizeObserver(() => en.resize());
    ro.observe(canvas.current);
    // time runs outside React: sixty updates a second must not re-render anything
    const stop = useStore.subscribe((s, p) => {
      if (s.timeS !== p.timeS) en.setTime(s.timeS);
    });
    return () => {
      stop();
      ro.disconnect();
      sceneBus.dolly = () => {};
      en.dispose();
      engine.current = null;
    };
  }, [shown]);

  useEffect(() => {
    const en = engine.current;
    if (!en) return;
    en.setEffects(e);
    en.setTime(useStore.getState().timeS);
  }, [e, shown]);
  useEffect(() => engine.current?.setRings(rings.map((r) => ({ radiusM: r.radiusM, color: ringColor(r, "dark") }))), [rings, shown]);
  useEffect(() => engine.current?.setInsets(left, right), [left, right, shown]);
  useEffect(() => engine.current?.setFallout(layers.fallout), [layers.fallout, shown]);
  const reliefView = useStore((s) => s.reliefView);
  useEffect(() => engine.current?.setHint(e.shield && layers.relief ? { view: reliefView, radiusM: reliefReach(e, reliefView), ...RELIEF_COLORS.dark } : null), [e, layers.relief, reliefView, shown]);
  useEffect(() => engine.current?.setDaylight(daylight), [daylight, shown]);
  useEffect(() => engine.current?.setQuality(quality), [quality, shown]);
  useEffect(() => engine.current?.view("regia"), [fitToken]);

  if (!shown)
    return (
      <Message title="Qui la vista tridimensionale non serve">
        {e.contained
          ? "Lo scoppio è contenuto nel sottosuolo: in superficie si vedrebbe solo il terreno sobbalzare."
          : "A questa quota non si forma un fungo e al suolo non arriva onda d'urto. La mappa mostra ciò che conta: l'orizzonte dell'impulso elettromagnetico."}
      </Message>
    );
  if (failed) return <Message title="Vista 3D non disponibile">{failed}</Message>;

  const target = probe ? offset(e.det.lat, e.det.lon, probe.lat, probe.lon) : null;
  const loading = load[0] < load[1];
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0d12]">
      <canvas ref={canvas} className={cx("absolute inset-0 h-full w-full touch-none outline-none", mapMode !== "pan" ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing")}
        onPointerDown={(ev) => (down.current = { x: ev.clientX, y: ev.clientY })}
        onClick={(ev) => {
          const s = useStore.getState();
          const from = down.current;
          if (s.mapMode === "pan" || (from && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > 5)) return;
          const b = ev.currentTarget.getBoundingClientRect();
          const g = engine.current?.groundAt((ev.clientX - b.left) / b.width, (ev.clientY - b.top) / b.height);
          if (!g) return;
          const [lat, lon] = destination(e.det.lat, e.det.lon, ((Math.atan2(g.x, -g.z) * 180) / Math.PI + 360) % 360, Math.hypot(g.x, g.z));
          if (s.mapMode === "probe") s.set({ probe: { lat, lon }, mapMode: "pan", resultsTab: "sonda", panelR: true });
          else if (s.mapMode === "add") s.addDet(lat, lon, nearestPlace(lat, lon) ?? "");
          else s.patchDet(s.activeId, { lat, lon, place: nearestPlace(lat, lon) ?? "" });
          s.set({ mapMode: "pan" });
        }} aria-label="Vista tridimensionale dell'area colpita" />
      <RingLabels engine={engine} items={layers.labels ? rings.map((r) => ({ id: r.id, r: r.radiusM, text: r.group === "blast" ? r.short : r.short.replace("Ustioni di ", ""), color: ringColor(r, "dark") })) : []} downwind={e.atmo.downwindDeg} />
      {loading && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[445] h-0.5 bg-white/10">
          <div className="h-full bg-ember transition-[width] duration-500" style={{ width: `${Math.max(6, (load[0] / load[1]) * 100)}%` }} />
        </div>
      )}
      <div style={{ right: right ? right + 12 : 12 }} className="stage-panel pointer-events-auto absolute top-16 z-[450] flex flex-col gap-1 p-1">
        {VIEWS.map((v) => (
          <button key={v.id} title={v.id === "terra" && probe ? "Dal punto della sonda" : v.label} onClick={() => engine.current?.view(v.id, false, v.id === "terra" ? target : null)} className={cx("stage-btn", v.id === "regia" && directed && "is-on")}>
            <v.icon className="size-4" />
          </button>
        ))}
        <span className="mx-1 h-px bg-line" />
        {LIGHTS.map((l) => (
          <button key={l.id} title={l.label} aria-pressed={daylight === l.id} onClick={() => set({ daylight: l.id })} className={cx("stage-btn", daylight === l.id && "is-on")}>
            <l.icon className="size-4" />
          </button>
        ))}
        <span className="mx-1 h-px bg-line" />
        <button
          title={`Qualità: ${t(quality)}`}
          onClick={() => set({ quality3d: ({ alta: "media", media: "leggera", leggera: "alta" } as Record<Quality, Quality>)[quality] })}
          className="stage-btn"
        >
          <Box className="size-4" />
          <span className="num absolute right-0.5 bottom-0 text-[8px]">{{ alta: "A", media: "M", leggera: "L" }[quality]}</span>
        </button>
        <button
          title="Salva un'immagine della scena"
          className="stage-btn"
          onClick={async () => {
            const b = await engine.current?.snapshot();
            if (!b) return;
            const a = document.createElement("a");
            a.href = URL.createObjectURL(b);
            a.download = `ground-zero-${(e.det.place || "scena").split(",")[0].toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.png`;
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
          }}
        >
          <Camera className="size-4" />
        </button>
      </div>
      <Readout engine={engine} buildings={buildings} units={units} right={right} />
      <p style={{ right }} className="absolute bottom-0 z-[440] max-w-full truncate rounded-tl-md bg-surface/85 px-2 py-0.5 text-[10.5px] text-muted">
        Immagini © Esri, Maxar · Rilievo AWS Terrain Tiles · Edifici © OpenStreetMap, OpenMapTiles, OpenFreeMap
      </p>
    </div>
  );
}

function Message({ title, children }: { title: string; children: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-surface p-8 text-center">
      <div className="max-w-md">
        <h3 className="font-serif text-2xl">{title}</h3>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{children}</p>
      </div>
    </div>
  );
}

/** Names of the rings, pinned to the ground and moved directly in the DOM. */
function RingLabels({ engine, items, downwind }: { engine: React.RefObject<Scene3dEngine | null>; items: { id: string; r: number; text: string; color: string }[]; downwind: number }) {
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const en = engine.current;
      const el = box.current;
      if (!en || !el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const eye = en.eye();
      // on the side facing the viewer, a little apart from each other
      const facing = Math.atan2(eye.z, eye.x);
      const used: [number, number][] = [];
      items.forEach((it, i) => {
        const node = el.children[i] as HTMLElement | undefined;
        if (!node) return;
        const a = facing + 0.5 + (i % 2 ? 0.16 : 0);
        const p = en.project(Math.cos(a) * it.r, Math.sin(a) * it.r);
        const x = p ? p.u * w : -999;
        const y = p ? p.v * h : -999;
        const free = p && x > 0 && x < w - 40 && y > 40 && y < h - 20 && used.every(([ux, uy]) => Math.abs(ux - x) > 74 || Math.abs(uy - y) > 15);
        node.style.opacity = free ? "1" : "0";
        if (free) {
          used.push([x, y]);
          node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`;
        }
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [items, engine, downwind]);
  return (
    <div ref={box} className="pointer-events-none absolute inset-0 z-[430] overflow-hidden" aria-hidden>
      {items.map((it) => (
        <span key={it.id} className="num absolute top-0 left-0 flex items-center gap-1 text-[10.5px] whitespace-nowrap text-white opacity-0 transition-opacity duration-300 [text-shadow:0_0_3px_#000,0_0_7px_#000]">
          <i className="size-1.5 rounded-full" style={{ background: it.color }} />
          {it.text}
        </span>
      ))}
    </div>
  );
}

function Readout({ engine, buildings, units, right }: { right: number; engine: React.RefObject<Scene3dEngine | null>; buildings: number; units: Parameters<typeof formatDist>[1] }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    const id = window.setInterval(() => {
      const en = engine.current;
      if (!en || !ref.current) return;
      const p = en.eye();
      ref.current.textContent = `Occhio a ${formatDist(p.groundM, units)} dal punto zero, ${formatDist(Math.max(p.heightM, 1), units)} dal suolo`;
    }, 200);
    return () => window.clearInterval(id);
  }, [engine, units]);
  return (
    <p style={{ right: right + 64 }} className="pointer-events-none absolute top-[4.6rem] z-[440] hidden items-center gap-2 text-[11px] text-white/85 [text-shadow:0_0_4px_#000] lg:flex">
      <span ref={ref} className="num" />
      {buildings > 0 && (
        <span className="num inline-flex items-center gap-1">
          <Building2 className="size-3" /> {formatInt(buildings)} edifici
        </span>
      )}
    </p>
  );
}
