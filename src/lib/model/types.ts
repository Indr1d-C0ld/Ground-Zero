import type { FalloutLayer, WindLevel } from "@/lib/physics/wind";
import type { Soil } from "@/lib/physics/core";

export type BurstKind = "air-opt" | "air" | "surface" | "subsurface" | "underwater" | "high";

export type Detonation = {
  id: string;
  lat: number;
  lon: number;
  place: string;
  weaponId: string;
  yieldKt: number;
  fission: number;
  burst: BurstKind;
  hobM: number;
  burialM: number;
  waterDepthM: number;
  /** Ground under the burst; matters for craters. */
  soil: Soil;
  /** Seconds after the first detonation. */
  delayS: number;
};

export type WeatherSnap = {
  tempC: number | null;
  rh: number | null;
  cloud: number | null;
  precipMm: number | null;
  pressureHpa: number | null;
  windMs: number | null;
  windFromDeg: number | null;
  visibilityM: number | null;
  elevationM: number | null;
  /** Winds up to the stratosphere, sorted by height. */
  aloft?: WindLevel[];
  /** Winds measured at a real test and carried by a lesson: never replaced by a reading, dropped when the lesson ends. */
  fixed?: boolean;
  /** When it was read (ISO), kept with saved and shared scenarios. */
  at?: string;
};

export type Environment = {
  /** strati = every slice of the cloud with its own wind; quota = one effective wind through the cloud; meteo = wind at 10 m. */
  windMode: "strati" | "quota" | "meteo" | "manual";
  windMs: number;
  windFrom: number;
  atmoMode: "meteo" | "manual";
  visibilityKm: number;
  rh: number;
  cloud: number;
  rain: boolean;
  pressureHpa: number;
  /** Flat ground, or the real hills and valleys around each burst (see relief.ts). */
  terrain: "piatto" | "reale";
};

export type ShelterClass = "outdoor" | "ordinary" | "substantial";

export type Population = {
  /** Fractions of people outdoors, in ordinary buildings, in substantial shelters (normalised). */
  mix: Record<ShelterClass, number>;
  model: "disc" | "clark";
  /** At home, as in the census, or where they work and study on a working day (see daytime.ts). */
  when: "notte" | "giorno";
  scale: number;
  rural: number;
  firestorm: boolean;
  care: "normale" | "collassata";
  /** Historical population replacing today's cities around the target (see data/historic.ts). */
  historic: string | null;
};

export type Thresholds = {
  psi: number[];
  thermal: { burn3: boolean; burn2: boolean; burn1: boolean; ignite: boolean };
  promptGy: number[];
  falloutMode: "rate" | "dose";
  falloutRate: number[];
  falloutDose: number[];
  windowH: [number, number];
};

export type LayerKey =
  | "fireball"
  | "blast"
  | "thermal"
  | "radiation"
  | "fallout"
  | "crater"
  | "emp"
  | "heat"
  | "relief"
  | "labels";

export type Units = { distance: "km" | "mi"; pressure: "psi" | "kPa"; dose: "Gy" | "rad" };

export type Ring = {
  id: string;
  group: "fireball" | "blast" | "thermal" | "radiation" | "crater" | "surge" | "emp";
  label: string;
  short: string;
  detail: string;
  radiusM: number;
  color: string;
};

export type ResolvedAtmo = {
  pressureHpa: number;
  pressureFactor: number;
  visKm: number;
  cloud: number;
  rh: number;
  rain: boolean;
  windMs: number;
  windFromDeg: number;
  downwindDeg: number;
  /** Fanning of the plume by wind shear, degrees; only with winds aloft. */
  shearDeg?: number;
  /** Slices of the cloud with their own mean wind; only in "strati" mode. */
  layers?: FalloutLayer[];
};
