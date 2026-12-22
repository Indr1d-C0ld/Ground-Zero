/**
 * Language of the interface. The source is Italian; tools/i18n.mjs wraps every translated sentence in __t / __f
 * while the app is built, so nothing has to be marked by hand. The language is fixed while the page is open:
 * changing it reloads the page. The English version has an address of its own, /en/, so that a link to it is
 * introduced in English by whoever shows a preview (tools/pagina-inglese.mjs).
 */
import type { Chapter } from "@/data/encyclopedia";

export type Lang = "it" | "en";
const KEY = "groundzero:lang";
const inEnglishPage = () => location.pathname.startsWith(`${import.meta.env.BASE_URL}en/`);

function detect(): Lang {
  if (typeof document === "undefined") return "it"; // worker and tests
  const asked = new URLSearchParams(location.search).get("lang");
  if (asked === "it" || asked === "en") return asked;
  if (inEnglishPage()) return "en";
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "it" || saved === "en") return saved;
  } catch {
    /* storage blocked */
  }
  return navigator.languages.some((l) => l.toLowerCase().startsWith("it")) ? "it" : "en";
}

export const LANG: Lang = detect();
/** For numbers and dates. */
export const LOCALE = LANG === "en" ? "en-GB" : "it-IT";

/** The current address in the given language. */
function addressIn(l: Lang) {
  const u = new URL(location.href);
  u.pathname = `${import.meta.env.BASE_URL}${l === "en" ? "en/" : ""}`;
  if (l === "en") u.searchParams.delete("lang");
  else u.searchParams.set("lang", l);
  return u;
}

type Texts = {
  weapons: Record<string, { delivery: string; summary: string; history: string }>;
  bibliography: { title: string; note: string }[];
  images: { gallery: Record<string, { title: string; caption: string }>; photos: Record<string, { caption: string; credit: string }> };
  dossiers: Record<string, { facts: [string, string][]; more: string[] }>;
  chapters: Chapter[];
  reference: typeof import("@/data/en/reference");
};
/** English texts of the data files, filled before the modules that use them are read. */
export const EN: Partial<Texts> = {};

let dict: Record<string, string> | null = null;

/** Before anything else is imported. */
export async function loadLanguage() {
  document.documentElement.lang = LANG;
  // what is copied from the address bar must lead to the language one is reading
  if ((LANG === "en") !== inEnglishPage()) history.replaceState(history.state, "", addressIn(LANG));
  if (LANG === "it") return;
  const [ui, weapons, images] = await Promise.all([import("@/data/en/ui.json"), import("@/data/en/weapons.json"), import("@/data/en/images.json")]);
  dict = ui.default as Record<string, string>;
  EN.weapons = weapons.default as unknown as Texts["weapons"];
  EN.bibliography = weapons.default.$bibliography;
  EN.images = images.default;
}

/** Long texts of the reading sections, only when one of them is opened. */
export async function loadTexts() {
  if (LANG === "it" || EN.chapters) return;
  const [a, b, reference, dossiers] = await Promise.all([import("@/data/en/chapters-1"), import("@/data/en/chapters-2"), import("@/data/en/reference"), import("@/data/en/dossiers.json")]);
  EN.reference = reference;
  EN.dossiers = dossiers.default as unknown as Texts["dossiers"];
  EN.chapters = [...a.CHAPTERS_1, ...b.CHAPTERS_2];
}

export function setLanguage(l: Lang) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* storage blocked: the address carries it */
  }
  location.replace(addressIn(l));
}

/** Translation of a value known only at run time; written by hand where one is shown. */
export const t = (s: string) => dict?.[`@${s}`] ?? dict?.[s] ?? s;
export const __t = (s: string) => dict?.[s] ?? s;

/** Sentence with values: "{0}" is the first. Spaces around the sentence are kept. */
export function __f(s: string, ...v: unknown[]) {
  let text = s;
  if (dict) {
    const key = s.trim();
    const at = s.indexOf(key);
    text = s.slice(0, at) + (dict[key] ?? key) + s.slice(at + key.length);
  }
  return text.replace(/\{(\d+)\}/g, (_, i) => String(v[Number(i)]));
}
