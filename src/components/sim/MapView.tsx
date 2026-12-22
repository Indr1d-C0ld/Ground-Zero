import { useEffect, useRef } from "react";
import type * as Leaflet from "leaflet";
import { destination } from "@/lib/physics/core";
import { fireballAt, wrapLon } from "@/lib/physics/core";
import { contourHalfWidthKm, frontKm, plumeToLatLon } from "@/lib/physics/fallout";
import { falloutColor, mapTone, ringColor } from "@/lib/palette";
import type { Effects } from "@/lib/model/effects";
import type { Harm } from "@/lib/model/harm";
import { formatDist, formatRad, formatPressure } from "@/lib/format";
import { useStore, type MapStyleId } from "@/state/store";
import { nearestPlace } from "@/data/places";
import { useSim } from "@/hooks/useSimulation";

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

export function MapView() {
  const node = useRef<HTMLDivElement | null>(null);
  const sim = useSim();
  const simRef = useRef(sim);
  simRef.current = sim;
  const api = useRef<Api | null>(null);

  const styleId = useStore((s) => s.styleId);
  const layers = useStore((s) => s.layers);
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
      const a0 = st0.dets.find((d) => d.id === st0.activeId) ?? st0.dets[0];
      const renderer = L.svg({ padding: 0.5 });
      map = L.map(node.current, { zoomControl: false, attributionControl: false, minZoom: 2, worldCopyJump: true, renderer }).setView([a0.lat, a0.lon], 12);
      map.createPane("labels").style.zIndex = "390";
      map.getPane("labels")!.style.pointerEvents = "none";
      map.createPane("heat").style.zIndex = "380";
      map.getPane("heat")!.style.pointerEvents = "none";
      map.createPane("timeline").style.zIndex = "420";
      map.getPane("timeline")!.style.pointerEvents = "none";
      const timeRenderer = L.svg({ pane: "timeline" });

      const effectsLayer = L.layerGroup().addTo(map);
      const markersLayer = L.layerGroup().addTo(map);
      const timeLayer = L.layerGroup().addTo(map);
      let heatLayer: Leaflet.ImageOverlay | null = null;
      let tiles: Leaflet.TileLayer | null = null;
      let labelTiles: Leaflet.TileLayer | null = null;
      let styleSeen = "";
      let markersSeen = "";

      const ensureTiles = () => {
        const s = useStore.getState();
        const style = MAP_STYLES.find((x) => x.id === s.styleId) ?? MAP_STYLES[0];
        if (styleSeen === style.id) return;
        styleSeen = style.id;
        tiles?.remove();
        labelTiles?.remove();
        tiles = L.tileLayer(style.url, { maxZoom: 19, maxNativeZoom: style.maxNative, crossOrigin: true }).addTo(map!);
        labelTiles = style.labels ? L.tileLayer(style.labels, { pane: "labels", maxZoom: 19, maxNativeZoom: style.maxNative }).addTo(map!) : null;
      };

      map.on("zoomend", () => draw());
      map.on("click", (ev) => {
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
        const tone = mapTone(s.styleId);
        const ordered = [...effects].sort((a, b) => (a.det.id === s.activeId ? 1 : 0) - (b.det.id === s.activeId ? 1 : 0));
        for (const e of ordered) {
          const isActive = e.det.id === s.activeId;
          const dim = isActive ? 1 : 0.55;
          if (lay.fallout) {
            const n = e.fallout.length;
            e.fallout.forEach((c, i) => {
              const col = falloutColor(n - 1 - i, n, tone);
              L.polygon(c.polygon, { color: col, weight: 1, opacity: 0.9 * dim, fillColor: col, fillOpacity: 0.2 * dim, smoothFactor: 0.6 })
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
            const fill = r.group === "fireball" ? 0.5 : r.group === "crater" ? 0.5 : r.group === "emp" ? 0.04 : isThermal ? 0.04 : 0.1;
            L.circle([e.det.lat, e.det.lon], {
              radius: r.radiusM,
              color,
              weight: r.group === "fireball" ? 1.5 : 1.3,
              opacity: 0.95 * dim,
              dashArray: isThermal ? "6 5" : isRad ? "2 4" : r.group === "emp" ? "10 8" : undefined,
              fillColor: color,
              fillOpacity: fill * dim,
            })
              .bindTooltip(`<b>${r.label}</b> · ${formatDist(r.radiusM, s.units)}`, { sticky: true, className: "atl-tip" })
              .addTo(effectsLayer);
            // metres per screen pixel at this latitude and zoom: hide labels of rings too small to read
            const mpp = (156_543.03 * Math.cos((e.det.lat * Math.PI) / 180)) / 2 ** map.getZoom();
            if (lay.labels && isActive && r.radiusM / mpp > 34) {
              const text = r.group === "blast" ? r.short : r.short.replace("Ustioni di ", "").replace("Radiazione pronta ", "");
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
        const cont = map.getContainer();
        cont.classList.toggle("tone-light", tone === "light");
        cont.classList.toggle("mode-move", s.mapMode === "move");
        cont.classList.toggle("mode-add", s.mapMode === "add");
        cont.classList.toggle("mode-probe", s.mapMode === "probe");
        const key = JSON.stringify([effects.map((e) => [e.det.id, e.det.lat, e.det.lon]), s.activeId, s.probe]);
        if (key === markersSeen) return;
        markersSeen = key;
        markersLayer.clearLayers();
        effects.forEach((e, i) => {
          const isActive = e.det.id === s.activeId;
          const m = L.marker([e.det.lat, e.det.lon], {
            draggable: true,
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
        if (s.probe) {
          const pm = L.marker([s.probe.lat, s.probe.lon], {
            draggable: true,
            zIndexOffset: 2000,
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
        if (t == null) return;
        const tone = mapTone(s.styleId);
        for (const e of simRef.current.effects) {
          const tl = t - e.det.delayS;
          if (tl <= 0) continue;
          const surface = e.hobM < e.fireballM;
          const fb = fireballAt(e.yieldKt, surface, tl);
          if (fb > 0 && tl < 12 * e.tmaxS + 3 && e.rings[0].radiusM > 0) {
            L.circle([e.det.lat, e.det.lon], { radius: fb, renderer: timeRenderer, color: "#fff7e0", weight: 1, fillColor: "#fff2c4", fillOpacity: Math.max(0.15, 0.9 - tl / (12 * e.tmaxS + 3)) }).addTo(timeLayer);
          }
          const rs = e.shockRadiusAt(tl);
          if (rs > 5 && e.psiAt(rs) > 0.3) {
            L.circle([e.det.lat, e.det.lon], { radius: rs, renderer: timeRenderer, color: tone === "dark" ? "#ffffff" : "#1a1612", weight: 2.4, opacity: 0.95, fill: false })
              .bindTooltip(`Fronte d'urto · ${formatDist(rs, s.units)} · ${formatPressure(e.psiAt(rs), s.units)}`, { permanent: true, direction: "top", className: "atl-label" })
              .addTo(timeLayer);
          }
          if (e.plume.active) {
            const th = tl / 3600;
            if (th > 0.25) {
              const xKm = Math.min(frontKm(e.plume, th), e.plume.len[e.plume.len.length - 1]);
              const half = Math.max(contourHalfWidthKm(e.plume, xKm, 1), 1);
              const c = plumeToLatLon(e.plume, xKm, 0);
              const a = plumeToLatLon(e.plume, xKm, half);
              const b = plumeToLatLon(e.plume, xKm, -half);
              L.polyline([a, c, b], { renderer: timeRenderer, color: tone === "dark" ? "#e8f07a" : "#475715", weight: 2.5, dashArray: "6 4" })
                .bindTooltip(`Arrivo del fallout · ${formatDist(xKm * 1000, s.units)}`, { permanent: true, direction: "right", className: "atl-label" })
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
            bounds = bounds.extend(plumeToLatLon(e.plume, Math.min(e.falloutReachKm, (r * 14) / 1000), 0));
          }
        }
        if (bounds) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 }); // Leaflet animates short moves only: forcing it on far jumps left stale tiles behind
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
      fit();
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
  }, [sim.effects, styleId, layers, mapMode, probe, activeId, units, thr]);
  useEffect(() => {
    api.current?.heat();
  }, [sim.harm, layers.heat]);
  useEffect(() => {
    api.current?.drawTime();
  }, [timeS, sim.effects, units, styleId]);
  useEffect(() => {
    api.current?.fit();
  }, [sim.fitToken]);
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
      <p className="absolute right-0 bottom-0 z-[440] max-w-full truncate rounded-tl-md bg-surface/90 px-2 py-0.5 text-[10.5px] text-muted">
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
      </p>
    </>
  );
}

export type { Effects };
