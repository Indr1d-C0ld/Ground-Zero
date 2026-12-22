/**
 * Addresses for every section, in the fragment so that a static server needs no rules:
 *   #/simulatore/bravo  #/enciclopedia/fallout  #/archivio/tsar  #/storia/arsenali  #/immagini/nube
 * plus #s=… for a shared scenario. The Back button walks through sections.
 */
import { LESSONS } from "@/data/lessons";
import { PRESETS } from "@/data/presets";
import { decodeScenario, useStore, type HistoryTab, type View } from "@/state/store";

const SLUG: Record<View, string> = { sim: "simulatore", enciclopedia: "enciclopedia", archivio: "archivio", storia: "storia", galleria: "immagini", rapporto: "rapporto" };
const TABS: HistoryTab[] = ["cronologia", "arsenali", "test"];

type S = ReturnType<typeof useStore.getState>;
export type Route = Partial<Pick<S, "view" | "encyclopediaChapter" | "archiveWeapon" | "historyTab" | "galleryTopic" | "presetId" | "stage" | "lesson">>;

export function parseRoute(hash: string): Route | null {
  const [slug, ...rest] = decodeURIComponent(hash.replace(/^#\/?/, "")).split("/");
  const arg = rest.join("/") || null;
  const view = (Object.keys(SLUG) as View[]).find((v) => SLUG[v] === slug);
  if (slug === "lezioni") return { view: "sim", lesson: { id: LESSONS.some((l) => l.id === arg) ? arg : null, step: 0 } };
  switch (view) {
    case "rapporto":
      return { view };
    case "sim":
      return { view, stage: rest.at(-1) === "3d" ? "3d" : "2d", ...(PRESETS.some((p) => p.id === rest[0]) ? { presetId: rest[0] } : {}) };
    case "enciclopedia":
      return { view, encyclopediaChapter: arg };
    case "archivio":
      return { view, archiveWeapon: arg };
    case "storia":
      return { view, historyTab: TABS.find((t) => t === arg) ?? "cronologia" };
    case "galleria":
      return { view, galleryTopic: arg ?? "" };
    default:
      return null;
  }
}

export function formatRoute(s: Pick<S, "view" | "encyclopediaChapter" | "archiveWeapon" | "historyTab" | "galleryTopic" | "presetId" | "stage" | "lesson">): string {
  if (s.view === "rapporto") return "#/rapporto";
  if (s.view === "sim" && s.lesson) return `#/lezioni${s.lesson.id ? `/${s.lesson.id}` : ""}`;
  const arg =
    s.view === "sim" ? [s.presetId, s.stage === "3d" ? "3d" : null].filter(Boolean).join("/") : s.view === "enciclopedia" ? s.encyclopediaChapter : s.view === "archivio" ? s.archiveWeapon : s.view === "storia" ? (s.historyTab === "cronologia" ? null : s.historyTab) : s.galleryTopic;
  return `#/${SLUG[s.view]}${arg ? `/${arg.split("/").map(encodeURIComponent).join("/")}` : ""}`;
}

let shared = "";

function apply(hash: string) {
  if (hash.startsWith("#s=")) {
    if (hash !== shared) {
      const sc = decodeScenario(hash.slice(3));
      if (sc) useStore.getState().loadScenario(sc);
      shared = hash;
    } else useStore.setState({ view: "sim" });
    return;
  }
  const r = parseRoute(hash) ?? { view: "sim" as const };
  const { presetId, lesson, ...rest } = r;
  const now = useStore.getState();
  if (lesson) {
    if (!now.lesson || now.lesson.id !== lesson.id) now.startLesson(lesson.id);
    return;
  }
  if (now.lesson && r.view === "sim") now.closeLesson();
  if (presetId && presetId !== useStore.getState().presetId) useStore.getState().applyPreset(presetId);
  useStore.setState(rest);
}

/** Call once, before the first render. */
export function startRouter() {
  if (location.hash.startsWith("#s=")) shared = location.hash;
  else if (location.hash.length > 2) apply(location.hash);

  window.addEventListener("popstate", () => apply(location.hash));

  useStore.subscribe((s, prev) => {
    const edited = s.dets !== prev.dets || s.env !== prev.env || s.pop !== prev.pop || s.thr !== prev.thr;
    const to = formatRoute(s);
    const from = formatRoute(prev);
    if (to === from && !(edited && location.hash.startsWith("#s="))) return;
    if (to === location.hash) return;
    // inside the simulator the address follows the case without filling the history
    if (s.view === "sim" && prev.view === "sim") history.replaceState(null, "", to);
    else history.pushState(null, "", to);
  });
}

/** Called after "copy link": the address now holds the scenario itself. */
export function showShared(hash: string) {
  shared = hash;
  history.replaceState(null, "", hash);
}
