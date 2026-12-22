/**
 * Where people are on a working day, starting from where they live.
 *
 * Batista e Silva et al. (Nature Communications 11, 4631, 2020) mapped day and night population of the EU on 1 km cells.
 * In the 34 cities above one million the day/night ratio peaks at 1.9 in the centre, falls quickly within 5 km and then
 * stays just above 1; the city as a whole (777 km² on average) gains 9.7%, drawn from the commuting belt around it.
 * Here the centre gains a Gaussian bump of that height, whose width grows with the cube root of the population; the people
 * come from the belt and, where the belt is empty, from the city itself, so that nobody is created or lost.
 * Below one million the bump shrinks and vanishes at 100 000: an assumption, the study does not cover smaller cities.
 */
export type Place = { name: string; rank: number; lat: number; lon: number; pop: number; radiusM: number; dens: (r: number) => number };
export type Hub = { name: string; lat: number; lon: number; people: number; peak: number; widthKm: number; belt: number; own: number };

/** Radius of the average city of the study (777 km²). */
const CITY_KM = 16;
const PEAK = 0.9;
/** Width of the bump for 2.5 million people. Over 14 large European cities the model gives × 1.8 in the centre, × 1.05 at 5 km and +7% for the city. */
const WIDTH_KM = 3.1;
const WIDTH_POP = 2.5e6;
const MAX_BELT_LOSS = 0.25;
/** Extent of the city and of its commuting belt, in widths: about 16 and 45 km for 2.5 million people. */
const CITY = 5.2;
const REACH = 14.5;

const distKm = (la0: number, lo0: number, la: number, lo: number) => {
  const dx = (((lo - lo0 + 540) % 360) - 180) * Math.cos((((la + la0) / 2) * Math.PI) / 180);
  return 111.32 * Math.hypot(la - la0, dx);
};
const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bump = (h: Hub, r: number) => h.peak * Math.exp(-((r / h.widthKm) ** 2));
const inReach = (h: Hub, r: number) => 1 - ramp((REACH - 2) * h.widthKm, REACH * h.widthKm, r);
const inBelt = (h: Hub, r: number) => ramp(CITY * h.widthKm, (CITY + 1.5) * h.widthKm, r) * inReach(h, r);
const factorOf = (h: Hub, r: number) => (r >= REACH * h.widthKm ? 1 : (1 + bump(h, r)) * (1 - h.belt * inBelt(h, r) - h.own * inReach(h, r)));

type Sample = [lat: number, lon: number, people: number];

/** A place as a handful of weighted points that follow its density. */
export function samples(p: Omit<Place, "name" | "rank">, NR = 16, NA = 8): Sample[] {
  if (p.radiusM < 800) return [[p.lat, p.lon, p.pop]];
  const out: Sample[] = [];
  let sum = 0;
  for (let i = 0; i < NR; i++) {
    const r = ((i + 0.5) / NR) * p.radiusM;
    const w = p.dens(r) * r;
    if (w <= 0) continue;
    for (let j = 0; j < NA; j++) {
      const a = ((j + (i % 2) / 2) / NA) * 2 * Math.PI;
      out.push([p.lat + (Math.cos(a) * r) / 111_320, p.lon + (Math.sin(a) * r) / (111_320 * Math.max(0.2, Math.cos((p.lat * Math.PI) / 180))), w]);
      sum += w;
    }
  }
  for (const s of out) s[2] *= p.pop / sum;
  return out;
}

/** Centres that fill up by day, largest first; a place inside the reach of a larger centre belongs to its belt. */
export function dayHubs(places: Place[]): Hub[] {
  const hubs: Hub[] = [];
  const cache = new Map<Place, Sample[]>();
  for (const p of [...places].sort((a, b) => b.rank - a.rank)) {
    if (p.rank < 50_000) break;
    if (hubs.some((h) => distKm(h.lat, h.lon, p.lat, p.lon) < REACH * h.widthKm)) continue;
    let people = 0;
    for (const q of places) if (Math.abs(q.lat - p.lat) < 0.2 && distKm(p.lat, p.lon, q.lat, q.lon) < CITY_KM) people += q.pop;
    const peak = PEAK * Math.min(1, Math.max(0, Math.log10(people / 1e5)));
    if (peak <= 0) continue;
    const h: Hub = { name: p.name, lat: p.lat, lon: p.lon, people, peak, widthKm: WIDTH_KM * Math.cbrt(people / WIDTH_POP), belt: 0, own: 0 };
    const reach = REACH * h.widthKm;
    let gain = 0;
    let belt = 0;
    let all = 0;
    for (const q of places) {
      if (Math.abs(q.lat - p.lat) * 111 > reach + q.radiusM / 1000 || distKm(p.lat, p.lon, q.lat, q.lon) > reach + q.radiusM / 1000) continue;
      let s = cache.get(q);
      if (!s) cache.set(q, (s = samples(q)));
      for (const [la, lo, w] of s) {
        const r = distKm(p.lat, p.lon, la, lo);
        const b = bump(h, r);
        gain += w * b;
        belt += w * (1 + b) * inBelt(h, r);
        all += w * (1 + b) * inReach(h, r);
      }
    }
    h.belt = belt > 0 ? Math.min(MAX_BELT_LOSS, gain / belt) : 0;
    h.own = all > 0 ? Math.max(0, gain - h.belt * belt) / all : 0;
    hubs.push(h);
  }
  return hubs;
}

/** People present by day for each resident, at a point. */
export function dayFactor(hubs: Hub[], lat: number, lon: number) {
  let f = 1;
  for (const h of hubs) if (Math.abs(h.lat - lat) * 111 < REACH * h.widthKm) f *= factorOf(h, distKm(h.lat, h.lon, lat, lon));
  return f;
}

export type DayProfile = { hub: string; km: number[]; night: number[]; day: number[]; cityNight: number; cityDay: number; centre: number };

/** Density by distance from the centre nearest to a point, by night and by day; null when no centre is near. */
export function dayProfile(hubs: Hub[], places: Place[], lat: number, lon: number): DayProfile | null {
  let hub: Hub | null = null;
  let best = Infinity;
  for (const h of hubs) {
    const d = distKm(h.lat, h.lon, lat, lon) / h.widthKm;
    if (d < REACH && d < best) [hub, best] = [h, d];
  }
  if (!hub) return null;
  const { lat: la0, lon: lo0 } = hub;
  const near = places.filter((q) => distKm(la0, lo0, q.lat, q.lon) < 20 + q.radiusM / 1000);
  const cosLat = Math.max(0.2, Math.cos((la0 * Math.PI) / 180));
  const out: DayProfile = { hub: hub.name, km: [], night: [], day: [], cityNight: 0, cityDay: 0, centre: factorOf(hub, 0) };
  const step = 0.5;
  const NA = 16;
  for (let r = step / 2; r < 20; r += step) {
    let n = 0;
    let d = 0;
    for (let j = 0; j < NA; j++) {
      const a = (j / NA) * 2 * Math.PI;
      const la = la0 + (Math.cos(a) * r) / 111.32;
      const lo = lo0 + (Math.sin(a) * r) / (111.32 * cosLat);
      let rho = 0;
      for (const q of near) {
        const m = distKm(q.lat, q.lon, la, lo) * 1000;
        if (m <= q.radiusM) rho += q.dens(m);
      }
      n += rho / NA;
      d += (rho * dayFactor(hubs, la, lo)) / NA;
    }
    out.km.push(r);
    out.night.push(n);
    out.day.push(d);
    if (r < CITY_KM) {
      out.cityNight += n * 2 * Math.PI * r * step;
      out.cityDay += d * 2 * Math.PI * r * step;
    }
  }
  return out;
}
