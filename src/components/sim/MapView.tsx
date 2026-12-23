import { useEffect, useRef } from "react";
import { create } from "zustand";
import type * as Leaflet from "leaflet";
import { destination } from "@/lib/physics/core";
import { fireballAt, wrapLon } from "@/lib/physics/core";
import { frontLine } from "@/lib/physics/fallout";
import { falloutColor, mapTone, ringColor } from "@/lib/palette";
import type { Effects } from "@/lib/model/effects";
import type { Harm } from "@/lib/model/harm";
import { formatDist, formatRad, formatPressure } from "@/lib/format";
import { useStore, type MapStyleId } from "@/state/store";
import { isLand } from "@/lib/model/land";
import { nearestPlace } from "@/data/places";
import { usePinnedSim, useSim, type Simulation } from "@/hooks/useSimulation";
import { falloutRaster } from "@/lib/falloutRaster";
import { reliefRaster } from "@/lib/reliefRaster";
import { sceneState } from "@/lib/scene/state";
import { haversineM } from "@/lib/physics/core";

export const MAP_STYLES: { id: MapStyleId; label: string; url: string; labels?: string; attr: string; maxNative: number }[] = [
  {
    id: "buio",
    label: "Notte",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    labels: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    attr: "© Esri, HERE, Garmin, FAO, NOAA, USGS",
    maxNative: 16,
  },
  {
    id: "chiaro",
    label: "Carta",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    labels: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    attr: "© Esri, HERE, Garmin, FAO, NOAA, USGS",
    maxNative: 16,
  },
  { id: "strade", label: "Strade", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", attr: "© Esri, HERE, Garmin, USGS, OSM", maxNative: 19 },
  {
    id: "satellite",
    label: "Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    labels: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    attr: "© Esri, Maxar, Earthstar Geographics",
    maxNative: 19,
  },
  {
    id: "terreno",
    label: "Terreno",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}",
    labels: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    attr: "© Esri, USGS, NOAA",
    maxNative: 13,
  },
  { id: "rilievo", label: "Topografica", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", attr: "© Esri, HERE, Garmin, FAO, NOAA, USGS", maxNative: 19 },
  { id: "atlas", label: "National Geographic", url: "https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}", attr: "© Esri, National Geographic", maxNative: 16 },
];

function heatColor(t: number): [number, number, number] {
  // t in 0..1 — dark violet → crimson → amber → pale yellow
  const stops: [number, [number, number, number]][] = [
    [0, [40, 10, 60]],
    [0.35, [150, 20, 50]],
    [0.65, [230, 100, 40]],
    [1, [255, 236, 170]],
  ];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [a, ca] = stops[i - 1];
      const [b, cb] = stops[i];
      const f = (t - a) / (b - a);
      return [0, 1, 2].map((j) => Math.round(ca[j] + (cb[j] - ca[j]) * f)) as [number, number, number];
    }
  }
  return stops[stops.length - 1][1];
}

function heatImage(h: Harm): string | null {
  const g = h.grid;
  if (!g) return null;
  const c = document.createElement("canvas");
  c.width = g.nx;
  c.height = g.ny;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(g.nx, g.ny);
  for (let iy = 0; iy < g.ny; iy++) {
    for (let ix = 0; ix < g.nx; ix++) {
      const v = g.deathDensity[iy * g.nx + ix];
      const o = ((g.ny - 1 - iy) * g.nx + ix) * 4;
      if (v < 1) continue;
      const t = Math.min(1, Math.log10(v) / 4.3); // 1 → 20 000 deaths/km²
      const [r, gg, b] = heatColor(t);
      img.data[o] = r;
      img.data[o + 1] = gg;
      img.data[o + 2] = b;
      img.data[o + 3] = Math.round(90 + 140 * t);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

type Api = { draw: () => void; drawTime: () => void; fit: () => void; resize: () => void; zoom: (d: number) => void; heat: () => void };

/** Where the main map is looking, for the scale bar and for the second map that follows it. */
export const mapBus = create<{ mpp: number; dx: number; dy: number; zoom: (d: number) => void }>(() => ({ mpp: 0, dx: 0, dy: 0, zoom: () => {} }));

export function MapView({ left = 0, right = 0 }: { left?: number; right?: number }) {
  return <MapCore sim={useSim()} main left={left} right={right} />;
}

/** Read-only map of the pinned scenario: same ground scale and same offset from its own ground zero as the main one. */
export function PinnedMap() {
  const sim = usePinnedSim((s) => s.sim);
  return sim ? <MapCore sim={sim} main={false} left={0} right={0} /> : null;
}

/** Fixed picture of the current scenario on the light map, for the printed report. */
export function StillMap() {
  return <MapCore sim={useSim()} main={false} still left={0} right={0} />;
}

const equatorMpp = 156_543.03;

function MapCore({ sim, main, still = false, left, right }: { still?: boolean; sim: Simulation; main: boolean; left: number; right: number }) {
  const node = useRef<HTMLDivElement | null>(null);
  const inset = useRef({ left, right });
  inset.current = { left, right };
  const simRef = useRef(sim);
  simRef.current = sim;
  const api = useRef<Api | null>(null);

  const styleId = useStore((s) => s.styleId);
  const layers = useStore((s) => s.layers);
  const reliefView = useStore((s) => s.reliefView);
  const mapMode = useStore((s) => s.mapMode);
  const probe = useStore((s) => s.probe);
  const activeId = useStore((s) => s.activeId);
  const timeS = useStore((s) => s.timeS);
  const units = useStore((s) => s.units);
  const thr = useStore((s) => s.thr);

  useEffect(() => {
    let dead = false;
    let map: Leaflet.Map | null = null;
    void (async () => {
      const L = await import("leaflet");
      if (dead || !node.current) return;
      const st0 = useStore.getState();
      const a0 = simRef.current.active.det;
      const renderer = L.svg({ padding: 0.5 });
      map = L.map(node.current, { zoomControl: false, attributionControl: false, minZoom: 2, worldCopyJump: main, renderer, ...(main ? {} : { zoomSnap: 0, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, fadeAnimation: false }) }).setView([a0.lat, a0.lon], 12);
      renderer.addTo(map); // its <defs> hold the gradients of every ring
      map.createPane("labels").style.zIndex = "390";
      map.getPane("labels")!.style.pointerEvents = "none";
      map.createPane("heat").style.zIndex = "380";
      map.getPane("heat")!.style.pointerEvents = "none";
      map.createPane("fallout").style.zIndex = "385";
      map.getPane("fallout")!.style.pointerEvents = "none";
      map.createPane("relief").style.zIndex = "383";
      map.getPane("relief")!.style.pointerEvents = "none";
      map.createPane("timeline").style.zIndex = "420";
      map.getPane("timeline")!.style.pointerEvents = "none";
      const timeRenderer = L.svg({ pane: "timeline" });

      const effectsLayer = L.layerGroup().addTo(map);
      const markersLayer = L.layerGroup().addTo(map);
      const timeLayer = L.layerGroup().addTo(map);
      const falloutLayer = L.layerGroup().addTo(map);
      let falloutSeen: unknown[] = [];
      let falloutTimer = 0;
      const reliefLayer = L.layerGroup().addTo(map);
      let reliefSeen: unknown[] = [];
      let reliefTimer = 0;
      let heatLayer: Leaflet.ImageOverlay | null = null;
      let tiles: Leaflet.TileLayer | null = null;
      let labelTiles: Leaflet.TileLayer | null = null;
      let styleSeen = "";
      let markersSeen = "";

      // without a network there are still coastlines, from the land mask the model uses
      let coastLayer: Leaflet.GridLayer | null = null;
      const coast = () => {
        if (coastLayer || !map) return;
        const Coast = L.GridLayer.extend({
          createTile(this: Leaflet.GridLayer, c: Leaflet.Coords) {
            const el = document.createElement("canvas");
            const n = 64;
            el.width = el.height = n;
            const ctx = el.getContext("2d")!;
            ctx.fillStyle = (still ? "light" : mapTone(useStore.getState().styleId)) === "dark" ? "#24272d" : "#d3d2ca";
            const k = 2 ** c.z;
            for (let j = 0; j < n; j++) {
              const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (c.y + (j + 0.5) / n)) / k))) * 180) / Math.PI;
              for (let i = 0; i < n; i++) if (isLand(lat, ((((c.x + (i + 0.5) / n) / k) * 360) % 360) - 180)) ctx.fillRect(i, j, 1, 1);
            }
            return el;
          },
        });
        coastLayer = new (Coast as unknown as new (o: object) => Leaflet.GridLayer)({ zIndex: 0 }).addTo(map);
      };

      const ensureTiles = () => {
        const s = useStore.getState();
        const style = MAP_STYLES.find((x) => x.id === (still ? "chiaro" : s.styleId)) ?? MAP_STYLES[0];
        if (styleSeen === style.id) return;
        styleSeen = style.id;
        tiles?.remove();
        labelTiles?.remove();
        tiles = L.tileLayer(style.url, { maxZoom: 19, maxNativeZoom: style.maxNative, crossOrigin: true }).addTo(map!);
        tiles.on("tileerror", coast);
        if (!navigator.onLine) coast();
        labelTiles = style.labels ? L.tileLayer(style.labels, { pane: "labels", maxZoom: 19, maxNativeZoom: style.maxNative }).addTo(map!) : null;
        // Leaflet clears the tiles of the previous zoom once, 250 ms after loading: on a busy page that is too early
        // and they stay under the new ones, with every name written twice. Clear them again later.
        for (const t of [tiles, labelTiles]) t?.on("load", () => window.setTimeout(() => (t as unknown as { _pruneTiles: () => void })._pruneTiles(), 700));
      };

      map.on("zoomend", () => draw());
      const share = () => {
        const a = simRef.current.active.det;
        const c = map!.getCenter();
        const pad = (inset.current.right - inset.current.left) / 2;
        const mpp = (equatorMpp * Math.cos((a.lat * Math.PI) / 180)) / 2 ** map!.getZoom();
        const lon = wrapLon(c.lng, a.lon);
        mapBus.setState({ mpp, dx: haversineM(a.lat, a.lon, a.lat, lon) * Math.sign(lon - a.lon) - pad * mpp, dy: haversineM(a.lat, a.lon, c.lat, a.lon) * Math.sign(c.lat - a.lat) });
      };
      const follow = () => {
        const { mpp, dx, dy } = mapBus.getState();
        if (still || !mpp || !map) return;
        const a = simRef.current.active.det;
        const z = Math.log2((equatorMpp * Math.cos((a.lat * Math.PI) / 180)) / mpp);
        const n = destination(a.lat, a.lon, dy >= 0 ? 0 : 180, Math.abs(dy));
        const p = destination(n[0], a.lon, dx >= 0 ? 90 : 270, Math.abs(dx));
        map.setView([n[0], wrapLon(p[1], a.lon)], z, { animate: false });
      };
      if (main) {
        map.on("move zoomend", share);
        mapBus.setState({ zoom: (d) => map?.setZoom(map.getZoom() + d) });
      } else if (!still) {
        const stop = mapBus.subscribe(follow);
        map.on("unload", stop);
      }
      if (main) map.on("click", (ev) => {
        const s = useStore.getState();
        const { lat, lng } = ev.latlng;
        const lon = ((((lng + 180) % 360) + 360) % 360) - 180;
        if (s.mapMode === "probe") s.set({ probe: { lat, lon } });
        else if (s.mapMode === "add") {
          s.addDet(lat, lon, nearestPlace(lat, lon) ?? "");
          s.set({ mapMode: "pan" });
        } else if (s.mapMode === "move") {
          s.set({ mapMode: "pan" });
          s.patchDet(s.activeId, { lat, lon, place: nearestPlace(lat, lon) ?? "" });
        }
      });

      const draw = () => {
        if (!map) return;
        ensureTiles();
        const s = useStore.getState();
        const { effects } = simRef.current;
        effectsLayer.clearLayers();
        const lay = s.layers;
        const tone = (still ? "light" : mapTone(s.styleId));
        const ordered = [...effects].sort((a, b) => (a.det.id === s.activeId ? 1 : 0) - (b.det.id === s.activeId ? 1 : 0));
        for (const e of ordered) {
          const isActive = e.det.id === simRef.current.active.det.id;
          const dim = isActive ? 1 : 0.55;
          if (lay.fallout) {
            const n = e.fallout.length;
            e.fallout.forEach((c, i) => {
              const col = falloutColor(n - 1 - i, n, tone);
              L.polygon(c.polygon, { color: col, weight: 1, opacity: 0.75 * dim, fillColor: col, fillOpacity: 0.02, smoothFactor: 0.6 })
                .bindTooltip(
                  c.mode === "rate"
                    ? `Fallout: ${formatRad(c.level, s.units, true)} a H+1 (all'aperto)`
                    : `Fallout: ${formatRad(c.level, s.units)} accumulati fra ${s.thr.windowH[0]} e ${s.thr.windowH[1]} h (all'aperto)`,
                  { sticky: true, className: "atl-tip" },
                )
                .addTo(effectsLayer);
            });
          }
          const rings = e.rings
            .filter((r) => {
              if (r.radiusM <= 0) return false;
              if (r.group === "fireball") return lay.fireball;
              if (r.group === "blast") return lay.blast;
              if (r.group === "thermal") return lay.thermal;
              if (r.group === "radiation") return lay.radiation;
              if (r.group === "crater" || r.group === "surge") return lay.crater;
              if (r.group === "emp") return lay.emp;
              return false;
            })
            .sort((a, b) => b.radiusM - a.radiusM);
          const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
          for (const r of rings) {
            const color = ringColor(r, tone);
            const isThermal = r.group === "thermal";
            const isRad = r.group === "radiation";
            const glow = gradient(r.group === "fireball" ? "ball" : isThermal || isRad || r.group === "emp" ? "faint" : "ring", color);
            if (r.group === "blast" || r.group === "fireball")
              L.circle([e.det.lat, e.det.lon], { radius: r.radiusM, color, weight: 7, opacity: 0.16 * dim, fill: false, interactive: false }).addTo(effectsLayer);
            L.circle([e.det.lat, e.det.lon], {
              radius: r.radiusM,
              color,
              weight: r.group === "fireball" ? 1.5 : 1.3,
              opacity: 0.95 * dim,
              dashArray: isThermal ? "6 5" : isRad ? "2 4" : r.group === "emp" ? "10 8" : undefined,
              fillColor: glow,
              fillOpacity: dim,
            })
              .bindTooltip(`<b>${r.label}</b> · ${formatDist(r.radiusM, s.units)}`, { sticky: true, className: "atl-tip" })
              .addTo(effectsLayer);
            // metres per screen pixel at this latitude and zoom: hide labels of rings too small to read
            const mpp = (156_543.03 * Math.cos((e.det.lat * Math.PI) / 180)) / 2 ** map.getZoom();
            if (lay.labels && isActive && r.radiusM / mpp > 34) {
              const text = r.group === "blast" ? r.short : r.short.replace(/Ustioni di |Radiazione pronta |[- ]?burns|Prompt radiation /, "");
              const base = r.group === "blast" ? 62 : r.group === "thermal" ? 148 : r.group === "radiation" ? 236 : r.group === "emp" ? 0 : 320;
              // slide the label along its ring until it no longer touches the ones already placed
              const w = text.length * 6.5 + 8;
              let bearing = base;
              let p: [number, number] = [0, 0];
              let free = false;
              for (let k = 0; k < 14 && !free; k++) {
                bearing = (base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 11 + 360) % 360;
                p = destination(e.det.lat, e.det.lon, bearing, r.radiusM);
                p[1] = wrapLon(p[1], e.det.lon);
                const q = map.latLngToLayerPoint(p);
                const box = { x0: bearing > 180 ? q.x - 4 - w : q.x + 4, x1: bearing > 180 ? q.x - 4 : q.x + 4 + w, y0: q.y - 8, y1: q.y + 8 };
                free = placed.every((o) => box.x1 < o.x0 || box.x0 > o.x1 || box.y1 < o.y0 || box.y0 > o.y1);
                if (free) placed.push(box);
              }
              if (!free) continue;
              // a plain div, not a Leaflet tooltip: tooltips measure themselves and force a layout each
              L.marker(p, {
                interactive: false,
                keyboard: false,
                icon: L.divIcon({ className: "ring-label", iconSize: [0, 0], html: `<span class="${bearing > 180 ? "to-left" : ""}">${text}</span>` }),
              }).addTo(effectsLayer);
            }
          }
        }
        paintFallout(ordered, tone, s);
        paintRelief(ordered, tone, s);
        const cont = map.getContainer();
        cont.classList.toggle("tone-light", tone === "light");
        cont.classList.toggle("mode-move", s.mapMode === "move");
        cont.classList.toggle("mode-add", s.mapMode === "add");
        cont.classList.toggle("mode-probe", s.mapMode === "probe");
        const key = JSON.stringify([effects.map((e) => [e.det.id, e.det.lat, e.det.lon]), s.activeId, s.probe]);
        if (key === markersSeen) return;
        markersSeen = key;
        markersLayer.clearLayers();
        if (!main) follow();
        effects.forEach((e, i) => {
          const isActive = e.det.id === s.activeId;
          const m = L.marker([e.det.lat, e.det.lon], {
            draggable: main,
            title: main ? `Scoppio ${i + 1}: trascina per spostarlo` : `Scoppio ${i + 1}`,
            interactive: main,
            zIndexOffset: isActive ? 1000 : 500,
            icon: L.divIcon({
              className: `gz-mark ${isActive ? "" : "inactive"}`,
              iconSize: [18, 18],
              iconAnchor: [9, 9],
              html: effects.length > 1 ? `<span class="gz-n">${i + 1}</span>` : "",
            }),
          }).addTo(markersLayer);
          m.on("click", () => useStore.getState().set({ activeId: e.det.id }));
          m.on("dragend", () => {
            const p = m.getLatLng();
            useStore.getState().patchDet(e.det.id, { lat: p.lat, lon: p.lng, place: nearestPlace(p.lat, p.lng) ?? "" });
            useStore.getState().set({ activeId: e.det.id });
          });
        });
        if (s.probe && main) {
          const pm = L.marker([s.probe.lat, s.probe.lon], {
            draggable: true,
            zIndexOffset: 2000,
            title: "Sonda: trascina per spostarla",
            icon: L.divIcon({ className: "probe-mark", iconSize: [12, 12], iconAnchor: [6, 6] }),
          }).addTo(markersLayer);
          pm.on("dragend", () => {
            const p = pm.getLatLng();
            useStore.getState().set({ probe: { lat: p.lat, lon: p.lng } });
          });
          const act = effects.find((x) => x.det.id === s.activeId) ?? effects[0];
          L.polyline(
            [
              [act.det.lat, act.det.lon],
              [s.probe.lat, wrapLon(s.probe.lon, act.det.lon)],
            ],
            { color: "#ffffff", weight: 1, opacity: 0.6, dashArray: "3 5", interactive: false },
          ).addTo(markersLayer);
        }
      };

      /** Radial fills: almost clear inside, thicker towards the threshold, like light on the rim of a glass. */
      const gradient = (kind: "ring" | "faint" | "ball" | "front" | "flash" | "cloud", color: string): string => {
        const svg = (renderer as unknown as { _container?: SVGElement })._container;
        if (!svg) return color;
        const id = `gz${main ? "a" : still ? "c" : "b"}-${kind}-${color.replace(/[^a-z0-9]/gi, "")}`;
        if (!svg.querySelector(`#${id}`)) {
          const stops: Record<typeof kind, [number, string, number][]> = {
            ring: [[0, color, 0.05], [0.72, color, 0.07], [0.93, color, 0.16], [1, color, 0.3]],
            faint: [[0, color, 0], [0.86, color, 0.02], [1, color, 0.13]],
            ball: [[0, "#fffdf4", 0.95], [0.45, "#ffe9b0", 0.85], [0.8, "#ff9d3c", 0.7], [1, color, 0.35]],
            front: [[0, color, 0], [0.8, color, 0], [0.97, color, 0.32], [1, color, 0.55]],
            flash: [[0, "#fff6dc", 0.95], [0.18, "#ffe2a0", 0.6], [0.5, "#ffb45a", 0.22], [1, "#ff8a3c", 0]],
            cloud: [[0, "#fffaf0", 0.92], [0.5, "#e9ded0", 0.78], [0.82, "#b9aa98", 0.55], [1, "#8c7e70", 0]],
          };
          const ns = "http://www.w3.org/2000/svg";
          const defs = svg.querySelector("defs") ?? svg.insertBefore(document.createElementNS(ns, "defs"), svg.firstChild);
          const g = document.createElementNS(ns, "radialGradient");
          g.id = id;
          for (const [o, c, a] of stops[kind]) {
            const st = document.createElementNS(ns, "stop");
            st.setAttribute("offset", String(o));
            st.setAttribute("stop-color", c);
            st.setAttribute("stop-opacity", String(a));
            g.appendChild(st);
          }
          defs.appendChild(g);
        }
        return `url(#${id})`;
      };

      // the picture of the dose field costs tens of milliseconds: contours move at once, it follows when the slider rests
      const paintFallout = (list: Effects[], tone: "dark" | "light", s: ReturnType<typeof useStore.getState>) => {
        const key = [simRef.current.effects, tone, s.layers.fallout];
        if (key.every((v, i) => v === falloutSeen[i])) return;
        falloutSeen = key;
        window.clearTimeout(falloutTimer);
        falloutLayer.clearLayers();
        if (!s.layers.fallout) return;
        falloutTimer = window.setTimeout(() => {
          for (const e of list) {
            const r = falloutRaster(e, tone, s.thr.windowH);
            if (r && map) L.imageOverlay(r.url, r.bounds, { pane: "fallout", opacity: e.det.id === s.activeId ? 0.9 : 0.55 }).addTo(falloutLayer);
          }
        }, 140);
      };

      const paintRelief = (list: Effects[], tone: "dark" | "light", s: ReturnType<typeof useStore.getState>) => {
        const key = [simRef.current.effects, tone, s.layers.relief, s.reliefView];
        if (key.every((v, i) => v === reliefSeen[i])) return;
        reliefSeen = key;
        window.clearTimeout(reliefTimer);
        if (!s.layers.relief || !list.some((e) => e.shield)) {
          reliefLayer.clearLayers();
          return;
        }
        reliefTimer = window.setTimeout(() => {
          reliefLayer.clearLayers();
          for (const e of list) {
            const r = reliefRaster(e, s.reliefView, tone);
            if (r && map) L.imageOverlay(r.url, r.bounds, { pane: "relief", opacity: e.det.id === s.activeId || list.length === 1 ? 0.9 : 0.6 }).addTo(reliefLayer);
          }
        }, 140);
      };

      const heat = () => {
        if (!map) return;
        heatLayer?.remove();
        heatLayer = null;
        const s = useStore.getState();
        const h = simRef.current.harm;
        if (!s.layers.heat || !h?.grid) return;
        const url = heatImage(h);
        if (!url) return;
        heatLayer = L.imageOverlay(
          url,
          [
            [h.grid.south, h.grid.west],
            [h.grid.north, h.grid.east],
          ],
          { pane: "heat", opacity: 0.85, className: "heat-img" },
        ).addTo(map);
        const el = heatLayer.getElement();
        if (el) el.style.imageRendering = "pixelated";
      };

      const drawTime = () => {
        if (!map) return;
        timeLayer.clearLayers();
        const s = useStore.getState();
        const t = s.timeS;
        if (t == null || still) return;
        const tone = (still ? "light" : mapTone(s.styleId));
        for (const e of simRef.current.effects) {
          const tl = t - e.det.delayS;
          if (tl <= 0) continue;
          const at: [number, number] = [e.det.lat, e.det.lon];
          const sc = sceneState(e, t);
          if (sc.power > 0.02) {
            const reach = Math.max(...e.rings.filter((r) => r.group === "thermal").map((r) => r.radiusM), e.fireballM * 6);
            L.circle(at, { radius: reach * 1.25, renderer: timeRenderer, stroke: false, fillColor: gradient("flash", "#fff"), fillOpacity: Math.min(1, sc.power), interactive: false }).addTo(timeLayer);
          }
          if (sc.skirtOpacity > 0.03 && sc.skirtR > 0)
            L.circle(at, { radius: sc.skirtR, renderer: timeRenderer, stroke: false, fillColor: gradient("front", "#c9b79c"), fillOpacity: sc.skirtOpacity * 0.9, interactive: false }).addTo(timeLayer);
          if (sc.capOpacity > 0.03 && !(e.det.burst === "high" && e.hobM > 30_000)) {
            const drift = Math.min(tl * e.atmo.windMs, e.cloud.radiusM * 40);
            const p = destination(at[0], at[1], e.atmo.downwindDeg, drift);
            L.circle([p[0], wrapLon(p[1], at[1])], { radius: sc.capR * 1.12, renderer: timeRenderer, stroke: false, fillColor: gradient("cloud", "#fff"), fillOpacity: sc.capOpacity * 0.72, interactive: false })
              .bindTooltip(`Nube · ${formatDist(sc.capY + sc.capH / 2, s.units)} di quota`, { permanent: sc.capOpacity > 0.4, direction: "center", className: "atl-label" })
              .addTo(timeLayer);
          }
          const surface = e.hobM < e.fireballM;
          const fb = fireballAt(e.yieldKt, surface, tl);
          if (fb > 0 && tl < 12 * e.tmaxS + 3 && e.rings[0].radiusM > 0) {
            L.circle([e.det.lat, e.det.lon], { radius: fb, renderer: timeRenderer, color: "#fff7e0", weight: 1, fillColor: gradient("ball", "#ff8a3c"), fillOpacity: Math.max(0.15, 0.9 - tl / (12 * e.tmaxS + 3)) }).addTo(timeLayer);
          }
          const rs = e.shockRadiusAt(tl);
          if (rs > 5 && e.psiAt(rs) > 0.3) {
            L.circle([e.det.lat, e.det.lon], { radius: rs, renderer: timeRenderer, color: tone === "dark" ? "#ffffff" : "#1a1612", weight: 2, opacity: 0.95, fillColor: gradient("front", tone === "dark" ? "#ffffff" : "#5a4a38"), fillOpacity: Math.min(1, e.psiAt(rs) / 4) })
              .bindTooltip(`Fronte d'urto · ${formatDist(rs, s.units)} · ${formatPressure(e.psiAt(rs), s.units)}`, { permanent: true, direction: "top", className: "atl-label" })
              .addTo(timeLayer);
          }
          if (e.plume.active) {
            const th = tl / 3600;
            if (th > 0.25) {
              const line = frontLine(e.plume, th);
              const far = Math.max(...line.map(([la, lo]) => haversineM(e.det.lat, e.det.lon, la, lo)));
              L.polyline(line, { renderer: timeRenderer, color: tone === "dark" ? "#e8f07a" : "#475715", weight: 2.5, dashArray: "6 4" })
                .bindTooltip(`Arrivo del fallout · ${formatDist(far, s.units)}`, { permanent: true, direction: "right", className: "atl-label" })
                .addTo(timeLayer);
            }
          }
        }
      };

      const fit = () => {
        if (!map) return;
        const s = useStore.getState();
        const { effects } = simRef.current;
        let bounds: Leaflet.LatLngBounds | null = null;
        for (const e of effects) {
          const r = Math.max(
            ...e.rings.filter((x) => x.group !== "emp" || s.layers.emp).map((x) => x.radiusM),
            800,
          );
          const b = L.latLng(e.det.lat, e.det.lon).toBounds(r * 2.3);
          bounds = bounds ? bounds.extend(b) : b;
          if (s.layers.fallout && e.fallout.length) {
            // follow the plume, but keep the immediate effects legible
            // (when only the wind treatment differs, the plume is what is being compared)
            const close = s.split && s.pinned && s.pinned.scenario.env.windMode === s.env.windMode;
            const reach = Math.min(e.falloutReachKm * 1000, r * (close ? 4 : 14));
            // a fan may open far from its longest arm: frame every slice of the cloud
            for (const deg of e.plume.fan ? e.plume.fan.slices.map((x) => x.deg) : [e.falloutBearingDeg]) {
              const [la, lo] = destination(e.det.lat, e.det.lon, deg, e.plume.fan ? Math.min(reach, reach * (0.35 + 0.65 * Math.cos(((deg - e.falloutBearingDeg) * Math.PI) / 180) ** 2)) : reach);
              bounds = bounds.extend([la, wrapLon(lo, e.det.lon)]);
            }
          }
        }
        if (bounds) map.fitBounds(bounds, { paddingTopLeft: still ? [12, 12] : [inset.current.left + (inset.current.left && effects.some((e) => e.plume.active) ? 180 : 30), 76], paddingBottomRight: still ? [12, 12] : [inset.current.right + 30, 96], maxZoom: 15 }); // Leaflet animates short moves only: forcing it on far jumps left stale tiles behind
      };

      api.current = {
        draw,
        drawTime,
        fit,
        heat,
        resize: () => map?.invalidateSize(),
        zoom: (d) => map?.setZoom(map.getZoom() + d),
      };
      draw();
      if (main || still) fit();
      else follow();
      heat();
    })();
    return () => {
      dead = true;
      api.current = null;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    api.current?.draw();
  }, [sim.effects, styleId, layers, reliefView, mapMode, probe, activeId, units, thr]);
  useEffect(() => {
    api.current?.heat();
  }, [sim.harm, layers.heat]);
  useEffect(() => {
    api.current?.drawTime();
  }, [timeS, sim.effects, units, styleId]);
  useEffect(() => {
    if (main || still) api.current?.fit();
  }, [sim.fitToken, main, still]);
  useEffect(() => {
    const el = node.current;
    if (!el) return;
    const ro = new ResizeObserver(() => api.current?.resize());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const attr = (MAP_STYLES.find((x) => x.id === styleId) ?? MAP_STYLES[0]).attr;
  return (
    <>
      <div ref={node} className="absolute inset-0" />
      {main && <p style={{ right }} className="absolute bottom-0 z-[440] max-w-full truncate rounded-tl-md bg-surface/90 px-2 py-0.5 text-[10.5px] text-muted">
        <a className="hover:underline" href="https://www.esri.com" target="_blank" rel="noreferrer">
          Mappa {attr}
        </a>
        {" · "}
        <a className="hover:underline" href="https://www.geonames.org" target="_blank" rel="noreferrer">
          Città GeoNames
        </a>
        {" · "}
        <a className="hover:underline" href="https://open-meteo.com" target="_blank" rel="noreferrer">
          Meteo Open-Meteo
        </a>
        {sim.relief !== "spento" && (
          <>
            {" · "}
            <a className="hover:underline" href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">
              Rilievo AWS Terrain Tiles
            </a>
          </>
        )}
      </p>}
    </>
  );
}

export type { Effects };
