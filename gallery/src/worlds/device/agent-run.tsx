/**
 * AgentRun, the Device body (the Device studies, Agent run): one assistant turn as an instrument. The steps are rows on
 * a screen with the selection bar riding the one that runs, the answer is printed on the glass under them, and an LCD
 * beside a key keeps the phase, the clock and a meter of the steps done.
 *
 * - The screen (`data-part="screen"`): your request in the lettering above it, then a row per step: a ring while it
 *   waits, a turning arc while it runs, a check once done, its label and, done, its result and time. The running row
 *   wears the selection (--select, its ink --select-ink), and the bar moves to the next row on the responsive tier.
 *   Under the steps, the answer comes in word by word. On Silver the glass sits in its black bezel (--window-rim).
 * - The LCD (`data-part="lcd"`): a chip with the phase (Think, Run, Write, Done), the clock in tenths and a segment per
 *   step, lit once the step is done. The key (`data-part="key"`) reads Run again and plays the turn.
 * - At rest it is the finished turn: every step checked, the answer printed, the clock at its total (R4). Run again or
 *   a change of `replay` plays it; under reduced motion a play finishes at once.
 * - Screen readers hear each phase once, not every word: one polite line, only for a run a hand started.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useMotionDial } from "@/motion";
import { DEFAULT_RUN_ANSWER, DEFAULT_RUN_REQUEST, DEFAULT_RUN_STEPS, type AgentRunProps, type AgentRunStep } from "@/components/agent-run";

const THINK_MS = 1400;
const WORD_MS = 45;
type Phase = "thinking" | "working" | "answering" | "done";
const CHIP: Record<Phase, string> = { thinking: "Think", working: "Run", answering: "Write", done: "Done" };

const stepMs = (step: AgentRunStep) => {
  const s = Number.parseFloat(step.duration);
  return Number.isFinite(s) ? Math.min(4000, Math.max(300, s * 1000)) : 900;
};
const clock = (ms: number) => {
  const s = ms / 1000;
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(1).padStart(4, "0")}`;
};

function Mark({ state }: { state: "wait" | "run" | "done" }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {state === "done" ? (
        <path d="M3.5 8.5l3 3 6-7" />
      ) : state === "run" ? (
        <circle cx="8" cy="8" r="5" strokeDasharray="11 21" className="origin-center animate-spin motion-reduce:animate-none" /* matter-allow: the loading spinner */ />
      ) : (
        <circle cx="8" cy="8" r="5" className="opacity-40" />
      )}
    </svg>
  );
}

const ROW = "2.25rem";

/** Device's agent turn: steps on a screen under one bar, the answer on the glass, and an LCD with the clock. */
export function AgentRunDeviceBody({
  title = "Spring issue",
  request = DEFAULT_RUN_REQUEST,
  steps = DEFAULT_RUN_STEPS,
  answer = DEFAULT_RUN_ANSWER,
  onComplete,
  replay,
  className = "",
}: AgentRunProps) {
  const { reduced } = useMotionDial();
  const words = answer.split(/(?<=\s)/);
  const total = THINK_MS + steps.reduce((sum, s) => sum + stepMs(s), 0);

  const [phase, setPhase] = useState<Phase>("done");
  const [finished, setFinished] = useState(steps.length);
  const [streamed, setStreamed] = useState(words.length);
  const [elapsed, setElapsed] = useState(total);
  const [live, setSpoken] = useState("");
  const speak = useRef(true);
  const say = useCallback((line: string) => speak.current && setSpoken(line), []);
  const timers = useRef<number[]>([]);
  const tick = useRef<number | null>(null);

  const clear = useCallback(() => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
    if (tick.current !== null) window.clearInterval(tick.current);
    tick.current = null;
  }, []);
  useEffect(() => clear, [clear]);

  const run = useCallback(
    (byHand = true) => {
      clear();
      speak.current = byHand;
      if (reduced) {
        setPhase("done");
        setFinished(steps.length);
        setStreamed(words.length);
        setElapsed(total);
        say(`Answer ready. ${answer}`);
        onComplete?.();
        return;
      }
      const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
      const started = performance.now();
      setPhase("thinking");
      setFinished(0);
      setStreamed(0);
      setElapsed(0);
      say("Thinking");
      tick.current = window.setInterval(() => setElapsed(performance.now() - started), 100);
      let t = THINK_MS;
      steps.forEach((step, i) => {
        at(t, () => {
          setPhase("working");
          say(step.label);
        });
        t += stepMs(step);
        at(t, () => setFinished(i + 1));
      });
      at(t + 250, () => {
        if (tick.current !== null) window.clearInterval(tick.current);
        tick.current = null;
        setElapsed(performance.now() - started);
        setPhase("answering");
      });
      t += 500;
      words.forEach((_, i) => at(t + i * WORD_MS, () => setStreamed(i + 1)));
      t += words.length * WORD_MS;
      at(t, () => {
        setPhase("done");
        say(`Answer ready. ${answer}`);
        onComplete?.();
      });
    },
    [answer, clear, onComplete, reduced, say, steps, total, words],
  );

  const latest = useRef(run);
  latest.current = run;
  const firstReplay = useRef(replay);
  useEffect(() => {
    if (replay === undefined || replay === firstReplay.current) return;
    latest.current(false);
  }, [replay]);

  const running = phase === "working" ? Math.min(finished, steps.length - 1) : -1;
  const busy = phase !== "done";

  return (
    <section aria-label={title} aria-busy={busy} data-body="device" className={"grid w-full max-w-120 min-w-0 gap-3 " + className}>
      {request && (
        <p className="m-0 truncate px-1 text-caption text-fg-muted [text-transform:var(--label-case)] [letter-spacing:var(--label-tracking)] [text-shadow:var(--engrave)]">
          {request}
        </p>
      )}
      <div data-part="screen" className="relative min-w-0 overflow-hidden rounded-well [background:var(--slab-glass)] p-1.5 shadow-[var(--window-rim),inset_0_0_0_1px_var(--line)]">
        <ol className="relative m-0 grid list-none p-0" style={{ gridAutoRows: ROW }}>
          {running >= 0 && (
            <li
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 rounded-control bg-select transition-transform duration-(--dur-responsive) ease-responsive motion-reduce:transition-none"
              style={{ height: ROW, transform: `translateY(calc(${running} * ${ROW}))` }}
            />
          )}
          {steps.map((s, i) => {
            const done = i < finished;
            const on = i === running;
            return (
              <li
                key={s.id}
                className={
                  "relative flex min-w-0 items-center gap-2.5 px-2.5 text-small transition-colors duration-(--dur-instant) ease-matter " +
                  (on ? "text-select-ink" : done ? "text-fg" : "text-fg-muted")
                }
              >
                <Mark state={done ? "done" : on ? "run" : "wait"} />
                <span className="min-w-0 flex-1 truncate font-title">{s.label}</span>
                <span className={"shrink-0 font-field text-caption tabular-nums " + (on ? "text-select-ink" : "text-fg-muted")}>
                  {done ? `${s.detail} · ${s.duration}` : on ? "…" : ""}
                </span>
                <span className="sr-only">{done ? "done" : on ? "running" : "waiting"}</span>
              </li>
            );
          })}
        </ol>
        <p className="m-0 min-h-11 border-t border-line px-2.5 pt-2.5 pb-1 text-small text-fg">
          {words.slice(0, streamed).join("")}
          {phase === "answering" && <span aria-hidden="true" className="ml-0.5 inline-block h-3.5 w-px translate-y-0.5 bg-fg" />}
        </p>
      </div>
      <div className="flex min-w-0 items-stretch gap-2">
        <div data-part="lcd" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-control [background:var(--lcd)] px-3 py-2 font-field text-small text-field-ink shadow-(--lcd-edge)">
          <span data-part="chip" className="shrink-0 rounded-control bg-chip px-1.5 py-0.5 font-sans text-caption font-title text-chip-ink [text-transform:var(--label-case)]">
            {CHIP[phase]}
          </span>
          <span className="tabular-nums">{clock(elapsed)}</span>
          <span aria-hidden="true" className="ml-auto flex gap-1">
            {steps.map((s, i) => (
              <span key={s.id} className={"h-1.5 w-3.5 rounded-chip transition-colors duration-(--dur-instant) ease-matter " + (i < finished ? "bg-field-ink" : "bg-field-line")} />
            ))}
          </span>
        </div>
        <button
          type="button"
          data-part="key"
          disabled={busy}
          onClick={() => run(true)}
          className="matter-target relative shrink-0 cursor-pointer rounded-control bg-block px-4 text-caption font-title text-fg shadow-(--key-lift) select-none [text-transform:var(--label-case)] [letter-spacing:var(--label-tracking)] transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] disabled:cursor-default disabled:text-fg-disabled focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus forced-colors:border"
        >
          Run again
        </button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </section>
  );
}
