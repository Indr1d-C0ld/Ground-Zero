/**
 * Civil population around ground zero in August 1945, by distance.
 * Glasstone & Dolan (1977), Table 12.09, from Oughterson & Warren (1956): zones of 0–0.6, 0.6–1.6 and
 * 1.6–3.1 miles. An unknown number of soldiers and of workers from outside is not included, and the
 * deaths are the early estimates of the Joint Commission.
 */
export type HistoricPopulation = {
  label: string;
  lat: number;
  lon: number;
  /** Today's cities whose centre is within this distance are left out. */
  replaceKm: number;
  zones: { toKm: number; people: number; killed: number; injured: number }[];
};

const MI = 1.609344;

export const HISTORIC: Record<string, HistoricPopulation> = {
  "hiroshima-1945": {
    label: "Hiroshima, agosto 1945",
    lat: 34.3955,
    lon: 132.4536,
    replaceKm: 15,
    zones: [
      { toKm: 0.6 * MI, people: 31_200, killed: 26_700, injured: 3_000 },
      { toKm: 1.6 * MI, people: 144_800, killed: 39_600, injured: 53_000 },
      { toKm: 3.1 * MI, people: 80_300, killed: 1_700, injured: 20_000 },
    ],
  },
  "nagasaki-1945": {
    label: "Nagasaki, agosto 1945",
    lat: 32.7737,
    lon: 129.8634,
    replaceKm: 15,
    zones: [
      { toKm: 0.6 * MI, people: 30_900, killed: 27_300, injured: 1_900 },
      { toKm: 1.6 * MI, people: 27_700, killed: 9_500, injured: 8_100 },
      { toKm: 3.1 * MI, people: 115_200, killed: 1_300, injured: 11_000 },
    ],
  },
};
