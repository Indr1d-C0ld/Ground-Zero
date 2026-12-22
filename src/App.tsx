import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { BookOpen, Check, FileText, GraduationCap, Images, Library, Link2, Map as MapIcon, Moon, ScrollText, Sun } from "lucide-react";
import { LANG, loadTexts, setLanguage } from "@/i18n";
import { PinnedEngine, SimulationProvider } from "@/hooks/useSimulation";
import { useWeather } from "@/hooks/useWeather";
import { currentScenario, encodeScenario, redo, setTheme, undo, useStore, type View } from "@/state/store";
import { Simulator } from "@/components/sim/Simulator";
import { loadPlaces } from "@/data/places";
import { showShared } from "@/state/router";
import { cx } from "@/components/ui";

// The simulator opens first; the reading sections load when they are opened.
const Encyclopedia = lazy(() => loadTexts().then(() => import("@/components/views/Encyclopedia")).then((m) => ({ default: m.Encyclopedia })));
const Archive = lazy(() => loadTexts().then(() => import("@/components/views/Archive")).then((m) => ({ default: m.Archive })));
const History = lazy(() => loadTexts().then(() => import("@/components/views/History")).then((m) => ({ default: m.History })));
const Report = lazy(() => import("@/components/views/Report").then((m) => ({ default: m.Report })));
const Gallery = lazy(() => import("@/components/views/Gallery").then((m) => ({ default: m.Gallery })));

const VIEWS: { id: View; label: string; icon: typeof MapIcon }[] = [
  { id: "enciclopedia", label: "Enciclopedia", icon: BookOpen },
  { id: "archivio", label: "Archivio armi", icon: Library },
  { id: "storia", label: "Storia e dati", icon: ScrollText },
  { id: "galleria", label: "Immagini", icon: Images },
];

export function App() {
  useWeather();
  const view = useStore((s) => s.view);
  const set = useStore((s) => s.set);
  const theme = useStore((s) => s.theme);
  const lesson = useStore((s) => s.lesson);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    // the city catalogue is large: fetch it once the first screen is up
    const t = window.setTimeout(() => void loadPlaces(), 1200);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || useStore.getState().view !== "sim") return;
      const t = e.target;
      if (t instanceof HTMLInputElement && t.type !== "range") return; // text fields keep their own undo
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) undo();
      else if (k === "y" || (k === "z" && e.shiftKey)) redo();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  return (
    <SimulationProvider>
      <PinnedEngine />
      <div className="app-shell flex h-dvh flex-col overflow-hidden bg-bg text-fg">
        <header className="no-print flex shrink-0 items-center gap-2 border-b border-line px-4 py-2 max-sm:gap-0.5 max-sm:px-2 sm:gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="max-sm:hidden">
              <Logo />
            </span>
            <div className="min-w-0 max-sm:hidden">
              <p className="font-serif text-[21px] leading-none tracking-tight">Ground Zero</p>
              <p className="hidden truncate text-[11px] text-muted md:block">Osservatorio sugli effetti delle armi nucleari · stime educative, non previsioni</p>
            </div>
          </div>
          <nav aria-label="Sezioni" className="ml-auto flex min-w-0 gap-0.5 overflow-x-auto">
            <NavBtn icon={MapIcon} label="Simulatore" on={view === "sim" && !lesson} onClick={() => (lesson && view === "sim" ? useStore.getState().closeLesson() : set({ view: "sim" }))} />
            <NavBtn icon={GraduationCap} label="Lezioni" on={view === "sim" && !!lesson} onClick={() => (lesson ? set({ view: "sim" }) : useStore.getState().startLesson(null))} />
            {VIEWS.map((v) => (
              <NavBtn key={v.id} icon={v.icon} label={v.label} on={view === v.id} onClick={() => set({ view: v.id })} />
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1">
            <IconBtn title="Rapporto: stampa, PDF, CSV" active={view === "rapporto"} onClick={() => set({ view: "rapporto" })}>
              <FileText className="size-4" />
            </IconBtn>
            <ShareButton />
            <button title={LANG === "it" ? "Read this site in English" : "Leggi il sito in italiano"} lang={LANG === "it" ? "en" : "it"} onClick={() => setLanguage(LANG === "it" ? "en" : "it")} className="num grid size-9 place-items-center rounded-lg text-[12px] text-muted hover:bg-surface-2 hover:text-fg max-sm:size-8">
              {LANG === "it" ? "EN" : "IT"}
            </button>
            <IconBtn title={theme === "dark" ? "Tema chiaro" : "Tema scuro"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </IconBtn>
          </div>
        </header>
        <main className="flex min-h-0 flex-1 flex-col">
          <div className={cx("min-h-0 flex-1 flex-col", view === "sim" ? "flex" : "hidden")}>
            <Simulator />
          </div>
          <Suspense fallback={<p className="grid flex-1 place-items-center text-[13px] text-muted">Apertura della sezione…</p>}>
            {view === "enciclopedia" && <Encyclopedia />}
            {view === "archivio" && <Archive />}
            {view === "storia" && <History />}
            {view === "galleria" && <Gallery />}
            {view === "rapporto" && <Report />}
          </Suspense>
        </main>
      </div>
    </SimulationProvider>
  );
}

function NavBtn({ icon: Icon, label, on, onClick }: { icon: typeof MapIcon; label: string; on: boolean; onClick: () => void }) {
  return (
    <button title={label} aria-current={on ? "page" : undefined} onClick={onClick} className={cx("flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] max-sm:px-1.5", on ? "bg-surface-2 text-fg ring-1 ring-line-strong" : "text-muted hover:text-fg")}>
      <Icon className={cx("size-4", on && "text-ember")} />
      <span className="max-lg:hidden">{label}</span>
    </button>
  );
}

function IconBtn({ children, title, onClick, active }: { children: ReactNode; title: string; onClick: () => void; active?: boolean }) {
  return (
    <button title={title} onClick={onClick} className={cx("grid size-9 place-items-center rounded-lg hover:bg-surface-2 hover:text-fg max-sm:size-8", active ? "text-ember" : "text-muted")}>
      {children}
    </button>
  );
}

function ShareButton() {
  const [ok, setOk] = useState(false);
  return (
    <IconBtn
      title="Copia il link dello scenario"
      onClick={() => {
        const hash = `#s=${encodeScenario(currentScenario())}`;
        showShared(hash);
        void navigator.clipboard?.writeText(location.href).catch(() => undefined);
        setOk(true);
        window.setTimeout(() => setOk(false), 1600);
      }}
    >
      {ok ? <Check className="size-4 text-ember" /> : <Link2 className="size-4" />}
    </IconBtn>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
      <circle cx="16" cy="16" r="14.5" fill="none" stroke="var(--line-strong)" />
      <circle cx="16" cy="16" r="10" fill="none" stroke="var(--ember)" strokeOpacity="0.5" />
      <circle cx="16" cy="16" r="5.5" fill="none" stroke="var(--ember)" />
      <circle cx="16" cy="16" r="2" fill="var(--ember)" />
    </svg>
  );
}
