import { useEffect } from "react";
import { useStore } from "@/state/store";
import { weatherKey } from "@/lib/weatherKey";
import type { WeatherSnap } from "@/lib/model/types";
import type { WindLevel } from "@/lib/physics/wind";

const inflight = new Set<string>();

function num(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

/** From about 750 m to 24 km. */
const HPA = [925, 850, 700, 600, 500, 400, 300, 250, 200, 150, 100, 70, 50, 30];

function aloft(h: Record<string, unknown[]> | undefined, groundM: number, ms10: number | null, from10: number | null): WindLevel[] | undefined {
  if (!h) return undefined;
  const out: WindLevel[] = ms10 != null && from10 != null ? [{ h: 10, ms: ms10, from: from10 }] : [];
  for (const p of HPA) {
    const ms = num(h[`wind_speed_${p}hPa`]?.[0]);
    const from = num(h[`wind_direction_${p}hPa`]?.[0]);
    const z = num(h[`geopotential_height_${p}hPa`]?.[0]);
    // on high ground the lowest levels lie below the surface
    if (ms != null && from != null && z != null && z - groundM > 100) out.push({ h: Math.round(z - groundM), ms: Math.round(ms * 10) / 10, from: Math.round(from) });
  }
  return out.length > 3 ? out.sort((a, b) => a.h - b.h) : undefined;
}

/** Fetches current weather (Open-Meteo) for every detonation point, once per rounded location. */
export function useWeather() {
  const dets = useStore((s) => s.dets);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      for (const d of dets) {
        const key = weatherKey(d.lat, d.lon);
        if (inflight.has(key) || useStore.getState().weather[key]) continue;
        inflight.add(key);
        const f = new URL("https://api.open-meteo.com/v1/forecast");
        f.searchParams.set("latitude", d.lat.toFixed(3));
        f.searchParams.set("longitude", d.lon.toFixed(3));
        f.searchParams.set("current", "temperature_2m,relative_humidity_2m,precipitation,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,visibility");
        f.searchParams.set("hourly", HPA.flatMap((p) => [`wind_speed_${p}hPa`, `wind_direction_${p}hPa`, `geopotential_height_${p}hPa`]).join(","));
        f.searchParams.set("forecast_hours", "1");
        f.searchParams.set("wind_speed_unit", "ms");
        const e = new URL("https://api.open-meteo.com/v1/elevation");
        e.searchParams.set("latitude", d.lat.toFixed(3));
        e.searchParams.set("longitude", d.lon.toFixed(3));
        Promise.all([fetch(f).then((r) => r.json()), fetch(e).then((r) => r.json()).catch(() => null)])
          .then(([m, el]) => {
            const c = m?.current ?? {};
            const snap: WeatherSnap = {
              tempC: num(c.temperature_2m),
              rh: num(c.relative_humidity_2m),
              cloud: num(c.cloud_cover) != null ? Number(c.cloud_cover) / 100 : null,
              precipMm: num(c.precipitation),
              pressureHpa: num(c.surface_pressure),
              windMs: num(c.wind_speed_10m),
              windFromDeg: num(c.wind_direction_10m),
              visibilityM: num(c.visibility),
              elevationM: num(el?.elevation?.[0]),
              aloft: aloft(m?.hourly, num(el?.elevation?.[0]) ?? num(m?.elevation) ?? 0, num(c.wind_speed_10m), num(c.wind_direction_10m)),
              at: new Date().toISOString(),
            };
            // a lesson may have brought its own winds for this place in the meantime
            useStore.setState((s) => (s.weather[key] ? {} : { weather: { ...s.weather, [key]: snap } }));
          })
          .catch(() => useStore.setState((s) => (s.weather[key] ? {} : { weather: { ...s.weather, [key]: "error" } })))
          .finally(() => inflight.delete(key));
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [dets]);
}
