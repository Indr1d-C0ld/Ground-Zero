import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Map as MapIcon, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, SlidersHorizontal, SquareChartGantt } from "lucide-react";
import { MapView, PinnedMap } from "@/components/sim/MapView";
import { Controls } from "@/components/sim/Controls";
import { Lessons } from "@/components/sim/Lessons";
import { Results } from "@/components/sim/Results";
import { Legend, MapToolbar, StageCorner, StageSwitch, TimelineBar } from "@/components/sim/MapChrome";
import { usePinnedSim, useSim } from "@/hooks/useSimulation";
import { GAP, PANEL_L, PANEL_R, useInsets } from "@/hooks/useInsets";
import { useStore } from "@/state/store";
import { formatPeople } from "@/lib/format";
import { cx } from "@/components/ui";

const Scene3d = lazy(() => import("@/components/sim3d/Scene3d").then((m) => ({ default: m.Scene3d })));

const LeftPanel = ({ tool }: { tool?: ReactNode }) => (useStore((s) => s.lesson) ? <Lessons tool={tool} /> : <Controls tool={tool} />);

type Pane = "map" | "controls" | "results";

export function Simulator() {
  const [pane, setPane] = useState<Pane>("map");
  const { harm } = useSim();
  const mapMode = useStore((s) => s.mapMode);
  const stage = useStore((s) => s.stage);
  const pinned = useStore((s) => s.pinned);
  const split = useStore((s) => s.split) && !!pinned && stage === "2d";
  const panelL = useStore((s) => s.panelL);
  const panelR = useStore((s) => s.panelR);
  const set = useStore((s) => s.set);
  const { left, right, wide } = useInsets();
  const lessonId = useStore((s) => s.lesson?.id);
  const inLesson = useStore((s) => !!s.lesson);
  useEffect(() => {
    if (inLesson) setPane("controls"); // on a phone the lesson is a page of its own
  }, [inLesson, lessonId]);
  const lastPin = useRef(pinned);
  useEffect(() => {
    if (pinned && pinned !== lastPin.current && !inLesson) setPane("results"); // on a phone the comparison is there
    lastPin.current = pinned;
  }, [pinned, inLesson]);
  const free = { left: left ? left + GAP : 0, right: right ? right + GAP : 0 };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div className={cx("absolute inset-0", split && "flex flex-col gap-px bg-line-strong 2xl:flex-row")} style={split ? { left, right } : undefined}>
          {stage === "3d" ? (
            <Suspense fallback={<p className="absolute inset-0 grid place-items-center text-[13px] text-muted">Preparo il terreno…</p>}>
              <Scene3d left={left} right={right} />
            </Suspense>
          ) : split ? (
            <>
              <div className="relative min-h-0 min-w-0 flex-1">
                <MapView />
                <SplitTag letter="A" pinned={false} />
              </div>
              <div className="relative min-h-0 min-w-0 flex-1">
                <PinnedMap />
                <SplitTag letter="B" pinned />
              </div>
            </>
          ) : (
            <MapView left={left} right={right} />
          )}
          {!split && <div className="stage-shade pointer-events-none absolute inset-0 z-[425]" />}
        </div>

        {/* what floats between the two panels */}
        <div className="pointer-events-none absolute inset-y-0 z-[450]" style={{ left: free.left || 12, right: free.right || 12 }}>
          <div className="absolute inset-x-0 top-3 flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-start gap-2">
              {wide && !panelL && <PanelToggle side="left" onClick={() => set({ panelL: true })} />}
              <MapToolbar />
            </div>
            <div className="flex items-start gap-2">
              <StageSwitch />
              {wide && !panelR && <PanelToggle side="right" onClick={() => set({ panelR: true })} />}
            </div>
          </div>
          {mapMode !== "pan" && (
            <p className="absolute inset-x-0 top-28 mx-auto w-fit rounded-full bg-ember px-3 py-1 text-[12px] text-on-ember shadow-lg">
              {mapMode === "add" ? "Clicca per aggiungere una detonazione" : mapMode === "move" ? "Clicca dove spostare lo scoppio" : "Clicca per posizionare la sonda"}
            </p>
          )}
          <div className="absolute inset-x-0 bottom-7 flex flex-col gap-2">
            <div className="flex items-end justify-between gap-2">
              <div className="max-lg:hidden">{!split && <Legend />}</div>
              {harm && (
                <button onClick={() => setPane("results")} className="stage-panel pointer-events-auto px-3 py-2 text-left lg:hidden">
                  <span className="num block text-[18px] leading-none text-ember">{formatPeople(harm.deaths + harm.falloutDeaths)}</span>
                  <span className="text-[11px] text-muted">morti stimati, ordine di grandezza</span>
                </button>
              )}
              <StageCorner />
            </div>
            <TimelineBar />
          </div>
        </div>

        <aside
          aria-label="Parametri"
          style={wide ? { width: PANEL_L } : undefined}
          className={cx("dock overflow-hidden lg:absolute lg:inset-y-3 lg:left-3 lg:z-[460]", wide && !panelL && "lg:-translate-x-[calc(100%+2rem)]", pane === "controls" ? "max-lg:absolute max-lg:inset-0 max-lg:z-[500]" : "max-lg:hidden")}
          inert={wide && !panelL}
        >
          <LeftPanel
            tool={
              wide && (
                <button title="Nascondi i parametri" onClick={() => set({ panelL: false })} className="stage-btn shrink-0">
                  <PanelLeftClose className="size-4" />
                </button>
              )
            }
          />
        </aside>
        <aside
          aria-label="Risultati"
          style={wide ? { width: PANEL_R } : undefined}
          className={cx("dock overflow-hidden lg:absolute lg:inset-y-3 lg:right-3 lg:z-[460]", wide && !panelR && "lg:translate-x-[calc(100%+2rem)]", pane === "results" ? "max-lg:absolute max-lg:inset-0 max-lg:z-[500]" : "max-lg:hidden")}
          inert={wide && !panelR}
        >
          <Results
            tool={
              wide && (
                <button title="Nascondi i risultati" onClick={() => set({ panelR: false })} className="stage-btn shrink-0">
                  <PanelRightClose className="size-4" />
                </button>
              )
            }
          />
        </aside>
      </div>
      <nav aria-label="Pannelli del simulatore" className="no-print grid shrink-0 grid-cols-3 border-t border-line bg-bg lg:hidden">
        {(
          [
            ["map", "Mappa", MapIcon],
            ["controls", "Parametri", SlidersHorizontal],
            ["results", "Esiti", SquareChartGantt],
          ] as const
        ).map(([id, l, Icon]) => (
          <button key={id} onClick={() => setPane(id)} className={cx("flex min-h-12 flex-col items-center justify-center gap-0.5 text-[11px]", pane === id ? "text-ember" : "text-muted")}>
            <Icon className="size-4" />
            {l}
          </button>
        ))}
      </nav>
    </div>
  );
}

function PanelToggle({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <div className="stage-panel pointer-events-auto p-1">
      <button title={side === "left" ? "Mostra i parametri" : "Mostra i risultati"} onClick={onClick} className="stage-btn">
        {side === "left" ? <PanelLeftOpen className="size-4" /> : <PanelRightOpen className="size-4" />}
      </button>
    </div>
  );
}

function SplitTag({ letter, pinned }: { letter: string; pinned: boolean }) {
  const label = useStore((s) => s.pinned?.label);
  const here = useSim().harm;
  const there = usePinnedSim((s) => s.sim?.harm);
  const harm = pinned ? there : here;
  return (
    <div className="stage-panel pointer-events-none absolute top-16 left-3 z-[445] flex items-center gap-2.5 px-3 py-2">
      <span className={cx("grid size-6 place-items-center rounded-full font-medium", pinned ? "bg-emp text-bg" : "bg-ember text-on-ember")}>{letter}</span>
      <span>
        <span className="block text-[12px]">{pinned ? label : "Scenario attuale"}</span>
        <span className="num block text-[11px] text-muted">{harm ? `${formatPeople(harm.deaths + harm.falloutDeaths)} morti` : "…"}</span>
      </span>
    </div>
  );
}
