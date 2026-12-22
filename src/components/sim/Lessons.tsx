import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Clock, GraduationCap, RotateCcw, X } from "lucide-react";
import { LESSONS, type LessonStep } from "@/data/lessons";
import { useStore } from "@/state/store";
import { Button, ChapterLink, cx } from "@/components/ui";
import { WindProfile } from "@/components/sim/Controls";

/** Guided paths: each step sets up the simulator and says what to look at. */
export function Lessons({ tool }: { tool?: ReactNode }) {
  const lesson = useStore((s) => s.lesson)!;
  const start = useStore((s) => s.startLesson);
  const go = useStore((s) => s.goToStep);
  const close = useStore((s) => s.closeLesson);
  const cur = LESSONS.find((l) => l.id === lesson.id);
  const step = cur?.steps[lesson.step];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-line p-2.5">
        {cur ? (
          <button onClick={() => start(null)} className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 text-left text-[12.5px] text-muted hover:text-fg">
            <ArrowLeft className="size-4 shrink-0" /> <span className="truncate">Tutte le lezioni</span>
          </button>
        ) : (
          <p className="flex min-h-9 flex-1 items-center gap-2 px-1.5 text-[13px] font-medium">
            <GraduationCap className="size-4 text-ember" /> Lezioni guidate
          </p>
        )}
        <button title="Esci e torna al tuo scenario" onClick={close} className="stage-btn shrink-0">
          <X className="size-4" />
        </button>
        {tool}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {!cur || !step ? (
          <>
            <p className="mb-3 text-[13px] leading-relaxed text-muted">Percorsi brevi: ogni passo prepara il simulatore e dice che cosa guardare. Quando esci ritrovi lo scenario che avevi lasciato.</p>
            <ul className="space-y-2">
              {LESSONS.map((l) => (
                <li key={l.id}>
                  <button onClick={() => start(l.id)} className="group w-full rounded-xl border border-line bg-surface-2/50 p-3 text-left transition-colors hover:border-ember/60 hover:bg-ember-soft">
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-serif text-[18px] leading-tight">{l.title}</span>
                      <ArrowRight className="mt-1 size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ember" />
                    </span>
                    <span className="mt-0.5 block text-[12.5px] text-muted">{l.subtitle}</span>
                    <span className="mt-1.5 flex items-center gap-1 text-[11px] text-faint">
                      <Clock className="size-3" /> {l.minutes} min · {l.steps.length} passi
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <article key={`${cur.id}${lesson.step}`} className="fade-in">
            <p className="kicker">{cur.title}</p>
            <div className="my-2.5 flex gap-1">
              {cur.steps.map((s, i) => (
                <button key={s.title} title={s.title} aria-current={i === lesson.step} onClick={() => go(i)} className="group flex-1 py-1.5">
                  <span className={cx("block h-1 rounded-full", i <= lesson.step ? "bg-ember" : "bg-surface-3 group-hover:bg-line-strong")} />
                </button>
              ))}
            </div>
            <h2 className="font-serif text-[23px] leading-tight">{step.title}</h2>
            {step.text.map((p) => (
              <p key={p} className="mt-2.5 text-[13.5px] leading-relaxed">
                {p}
              </p>
            ))}
            {step.winds && step.a.aloft && (
              <div className="mt-4">
                <WindProfile levels={step.a.aloft} yieldKt={step.a.det?.yieldKt ?? 100} layered />
              </div>
            )}
            {step.quiz && <Quiz quiz={step.quiz} />}
            <div className="mt-5 flex items-center justify-between gap-2">
              <Button disabled={lesson.step === 0} onClick={() => go(lesson.step - 1)}>
                <ArrowLeft className="size-3.5" /> Indietro
              </Button>
              <button title="Rimetti lo scenario come lo vuole questo passo" onClick={() => go(lesson.step)} className="stage-btn">
                <RotateCcw className="size-3.5" />
              </button>
              {lesson.step < cur.steps.length - 1 ? (
                <Button variant="solid" onClick={() => go(lesson.step + 1)}>
                  Avanti <ArrowRight className="size-3.5" />
                </Button>
              ) : (
                <Button variant="solid" onClick={() => start(null)}>
                  <Check className="size-3.5" /> Fine
                </Button>
              )}
            </div>
            <p className="mt-4 border-t border-line pt-3">
              <ChapterLink id={cur.chapter} label="Approfondisci nell'enciclopedia" />
            </p>
          </article>
        )}
      </div>
    </div>
  );
}

function Quiz({ quiz }: { quiz: NonNullable<LessonStep["quiz"]> }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="hero mt-4">
      <p className="text-[13.5px] font-medium">{quiz.q}</p>
      <div className="mt-2.5 space-y-1.5">
        {quiz.options.map((o, i) => {
          const shown = pick != null && (i === quiz.right || i === pick);
          return (
            <button
              key={o}
              disabled={pick != null}
              onClick={() => setPick(i)}
              className={cx(
                "flex min-h-9 w-full items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-[13px] pointer-coarse:min-h-11",
                !shown && "border-line-strong hover:border-ember disabled:opacity-60 disabled:hover:border-line-strong",
                shown && i === quiz.right && "border-rad text-rad",
                shown && i !== quiz.right && "border-blast text-blast",
              )}
            >
              {shown && (i === quiz.right ? <Check className="size-4 shrink-0" /> : <X className="size-4 shrink-0" />)}
              {o}
            </button>
          );
        })}
      </div>
      {pick != null && (
        <p className="fade-in mt-2.5 text-[13px] leading-relaxed" role="status">
          <span className="font-medium">{pick === quiz.right ? "Esatto. " : "Non proprio. "}</span>
          {quiz.why}
        </p>
      )}
    </div>
  );
}
