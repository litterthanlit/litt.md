/**
 * AgentThrottle, a Heat part (taste/matter-principles.md, Heat): three settings of an agent run, changed while it works,
 * on one slab with Heat's stripe and the instruments' corners.
 *
 * - One row per setting: its name, twelve dashes and its value in a word (dashes on a line of their own when narrow). The chosen row is a lit cell in brackets with a
 *   chevron either side.
 * - The foot says in one sentence how many agents run and about how much budget is left, beside Halt. Halted is said
 *   there once, and the dashes go grey.
 * - At the redline the top three dashes turn red and the sentence says so.
 * - Keys, while focus is inside: Up and Down move between rows, Left and Right step the row, H halts or resumes. A press
 *   on the slab puts focus there.
 */
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { HEAT_BRACKETS, HeatCorners, HeatEdge } from "@/worlds/heat/dialog";

export type ThrottleState = {
  /** Reasoning effort depth from 1 to 12. */
  reasoning: number;
  /** Parallel worker lanes from 1 to 6. */
  workers: number;
  /** Guardrail aggressiveness from 1 (strict) to 12 (full send). */
  guardrail: number;
  /** Whether the agents are halted. */
  halted: boolean;
};

export type AgentThrottleProps = {
  /** The slab's name. Defaults to "Agent overdrive". */
  label?: ReactNode;
  /** Initial throttle state when uncontrolled. */
  defaultState?: Partial<ThrottleState>;
  /** Called whenever a row or the halt changes. */
  onStateChange?: (next: ThrottleState) => void;
  /** Rows can be stepped and the run halted. Defaults to true; false only reads. */
  interactive?: boolean;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_THROTTLE_STATE: ThrottleState = {
  reasoning: 7,
  workers: 3,
  guardrail: 5,
  halted: false,
};

const DASHES = 12;

type RowKey = "reasoning" | "workers" | "guardrail";

const ROWS: { key: RowKey; label: string; max: number; describe: (v: number) => string }[] = [
  { key: "reasoning", label: "Reasoning", max: 12, describe: (v) => (v <= 4 ? "Fast" : v <= 9 ? "Deep" : "Max") },
  { key: "workers", label: "Parallelism", max: 6, describe: (v) => `×${v} ${v === 1 ? "worker" : "workers"}` },
  { key: "guardrail", label: "Guardrail", max: 12, describe: (v) => (v <= 4 ? "Strict" : v <= 9 ? "Balanced" : "Full send") },
];

const clamp = (v: number, max: number) => Math.max(1, Math.min(max, Math.round(v)));

const isTyping = (t: EventTarget) => t instanceof HTMLElement && (t.isContentEditable || t.matches("input, textarea, select"));

const redline = (s: ThrottleState) => !s.halted && (s.guardrail >= 10 || (s.reasoning >= 10 && s.workers >= 5));

const AGENTS = ["One agent", "Two agents", "Three agents", "Four agents", "Five agents", "Six agents"];

/** The run in one sentence: what a person would otherwise read off three figures. */
function sentence(s: ThrottleState): string {
  if (s.halted) return "Halted. No tokens are being spent.";
  const left = Math.max(8, 100 - s.reasoning * 3 - s.workers * 5 - s.guardrail * 2);
  const budget =
    left >= 88 ? "almost all the budget" : left >= 62 ? "about three quarters of the budget" : left >= 38 ? "about half the budget" : left >= 18 ? "about a quarter of the budget" : "little budget";
  const agents = AGENTS[s.workers - 1]!;
  return `${agents}${redline(s) ? " at the redline" : ""}, ${budget} left`;
}

const CHEVRON =
  "grid h-11 w-full cursor-pointer place-items-center text-[length:1.375rem]! font-title leading-none select-none aria-disabled:cursor-default aria-disabled:text-fg-disabled pointer-fine:not-data-active:invisible";

/** Heat's agent overdrive: three 12-dash settings, the run in one sentence, and Halt. */
export function AgentThrottle({ label = "Agent overdrive", defaultState, onStateChange, interactive = true, className = "" }: AgentThrottleProps) {
  const titleId = useId();
  const [state, setState] = useState<ThrottleState>(() => ({
    reasoning: clamp(defaultState?.reasoning ?? DEFAULT_THROTTLE_STATE.reasoning, 12),
    workers: clamp(defaultState?.workers ?? DEFAULT_THROTTLE_STATE.workers, 6),
    guardrail: clamp(defaultState?.guardrail ?? DEFAULT_THROTTLE_STATE.guardrail, 12),
    halted: defaultState?.halted ?? DEFAULT_THROTTLE_STATE.halted,
  }));
  const [selected, setSelected] = useState(0);
  const [live, setLive] = useState("");
  const sliders = useRef<(HTMLDivElement | null)[]>([]);

  function commit(next: ThrottleState, note: string) {
    setState(next);
    onStateChange?.(next);
    setLive(note);
  }

  function setRow(index: number, value: number) {
    const row = ROWS[index]!;
    const next = clamp(value, row.max);
    if (next === state[row.key]) return;
    const to: ThrottleState = { ...state, [row.key]: next, halted: false };
    commit(to, `${row.label}: ${row.describe(next)}. ${sentence(to)}`);
  }

  function toggleHalt() {
    const next = { ...state, halted: !state.halted };
    commit(next, sentence(next));
  }

  function select(index: number) {
    setSelected(index);
    sliders.current[index]?.focus({ preventScroll: true });
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.nativeEvent.isComposing || isTyping(e.target)) return;
    const key = e.key.toLowerCase();
    if (key === "arrowdown") select((selected + 1) % ROWS.length);
    else if (key === "arrowup") select((selected - 1 + ROWS.length) % ROWS.length);
    else if (key === "arrowright" || key === "+" || key === "=") setRow(selected, state[ROWS[selected]!.key] + 1);
    else if (key === "arrowleft" || key === "-") setRow(selected, state[ROWS[selected]!.key] - 1);
    else if (key === "home") setRow(selected, 1);
    else if (key === "end") setRow(selected, ROWS[selected]!.max);
    else if (key === "h" && !e.repeat) toggleHalt();
    else return;
    e.preventDefault();
  }

  const hot = redline(state);

  return (
    <div
      data-body="heat"
      tabIndex={interactive ? -1 : undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
      className={"@container w-full min-w-0 p-2 text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-focus " + className}
    >
      <div role="group" aria-labelledby={titleId} className="relative border border-line-strong bg-canvas pt-2 forced-colors:border">
        <HeatEdge bordered />
        <HeatCorners />
        <p id={titleId} className="px-4 pt-4 text-small font-title">
          {label}
        </p>
        <div className="p-2 py-3">
          {ROWS.map((row, i) => {
            const value = state[row.key];
            const active = interactive && i === selected;
            const lit = Math.round((value / row.max) * DASHES);
            const step = (by: number) => {
              select(i);
              setRow(i, value + by);
            };
            const chevron = (by: number, glyph: string, name: string) =>
              interactive ? (
                <button
                  type="button"
                  tabIndex={-1}
                  data-active={active ? "" : undefined}
                  aria-label={`${name} ${row.label}`}
                  aria-disabled={by < 0 ? value <= 1 : value >= row.max}
                  onClick={() => step(by)}
                  className={CHEVRON}
                >
                  {glyph}
                </button>
              ) : (
                <span />
              );
            return (
              <div
                key={row.key}
                onClick={interactive ? () => select(i) : undefined}
                className="relative grid h-11 grid-cols-[6.5rem_1.75rem_minmax(0,1fr)_1.75rem_5.25rem] items-center pr-3 text-small @max-[23rem]:h-auto @max-[23rem]:grid-cols-[1.75rem_minmax(0,1fr)_1.75rem] @max-[23rem]:grid-rows-[1.75rem_2.75rem] @max-[23rem]:px-1"
              >
                {active && <span aria-hidden="true" className={"absolute inset-0 bg-block text-accent-text forced-colors:border " + HEAT_BRACKETS} />}
                <span aria-hidden="true" className="relative text-right font-title @max-[23rem]:col-span-2 @max-[23rem]:col-start-1 @max-[23rem]:row-start-1 @max-[23rem]:pl-1 @max-[23rem]:text-left">
                  {row.label}
                </span>
                <span className="relative @max-[23rem]:col-start-1 @max-[23rem]:row-start-2">{chevron(-1, "‹", "Lower")}</span>
                <div
                  ref={(el) => {
                    sliders.current[i] = el;
                  }}
                  role={interactive ? "slider" : "meter"}
                  tabIndex={interactive ? (active ? 0 : -1) : undefined}
                  aria-label={row.label}
                  aria-valuemin={1}
                  aria-valuemax={row.max}
                  aria-valuenow={value}
                  aria-valuetext={row.describe(value)}
                  onFocus={() => setSelected(i)}
                  onClick={(e) => {
                    if (!interactive) return;
                    const box = e.currentTarget.getBoundingClientRect();
                    setRow(i, Math.ceil(((e.clientX - box.left) / box.width) * row.max));
                  }}
                  className={
                    "relative flex h-full items-center gap-0.5 @max-[23rem]:col-start-2 @max-[23rem]:row-start-2 focus-visible:outline-(length:--focus-width) focus-visible:outline-focus " +
                    (interactive ? "cursor-pointer" : "")
                  }
                >
                  {Array.from({ length: DASHES }, (_, d) => (
                    <span
                      key={d}
                      aria-hidden="true"
                      className={
                        "h-2 flex-1 " +
                        (d >= lit
                          ? "bg-line-strong"
                          : state.halted
                            ? "bg-[color-mix(in_oklab,var(--fg)_32%,var(--canvas))] forced-colors:bg-[GrayText]"
                            : hot && d >= DASHES - 3
                              ? "bg-danger-mark forced-colors:bg-[Highlight]"
                              : "bg-accent-text forced-colors:bg-[CanvasText]")
                      }
                    />
                  ))}
                </div>
                <span className="relative @max-[23rem]:col-start-3 @max-[23rem]:row-start-2">{chevron(1, "›", "Raise")}</span>
                <span aria-hidden="true" className="relative pl-1 whitespace-nowrap tabular-nums text-fg-muted @max-[23rem]:col-span-2 @max-[23rem]:col-start-2 @max-[23rem]:row-start-1 @max-[23rem]:justify-self-end @max-[23rem]:pr-1">
                  {row.describe(value)}
                </span>
              </div>
            );
          })}
        </div>
        <div className="flex min-h-14 items-center justify-between gap-3 border-t border-line py-2.5 pr-3 pl-4">
          <p className="min-w-0 text-small">{sentence(state)}</p>
          {interactive && (
            <Button size="sm" variant="secondary" aria-keyshortcuts="H" className="shrink-0" onClick={toggleHalt}>
              {state.halted ? "Resume" : "Halt"}
            </Button>
          )}
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
