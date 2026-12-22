import type { City } from "@/data/cities";
// JSON in a .txt file on purpose: the server compresses text/plain, not application/json (1.3 MB → 0.45 MB).
import url from "@/data/cities.txt?url";

type Raw = [string, string, number, number, number];

/** GeoNames catalogue, one file shared by the page and the worker through the HTTP cache. */
export async function loadCities(): Promise<Raw[]> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Catalogo delle città non raggiungibile (${r.status})`);
  return (await r.json()) as Raw[];
}

export type { City };
