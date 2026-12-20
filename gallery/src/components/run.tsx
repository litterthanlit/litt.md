/**
 * Run: one agent's run, and what it did to get there (skills/matter-ui/taste/anatomies.md, Run). The loud thing is the
 * answer; the steps fold away behind one grey line ("4 steps · 1m 12s") once there is one.
 *
 * - The contract resolves the run once (the state's word, the steps' count, the time taken, the fold's open state, Escape
 *   to stop and the polite status) into RunBodyProps and renders the body the material picks (byWorld): Depth's paper, Press's
 *   raised card (here), Device's instrument and Plain's ledger. Rack and Heat draw Press's.
 * - Until there is an answer the state says itself once, in grey: an icon and its word ("Working", "Didn't finish").
 * - Stop appears only while the run works, and Escape stops it too.
 * - Semantics: a group named by `title`. The fold is a button with `aria-expanded` controlling the steps list. The state
 *   is said in a polite status when it changes.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { ChevronRightIcon } from "@/components/icons";
import type { CrewState } from "@/components/agent-crew";
import { byWorld, useMaterial } from "@/motion";
import { RunFlatBody } from "@/worlds/flat/run";
import { RunDeviceBody } from "@/worlds/device/run";
import { RunPlainBody } from "@/worlds/plain/run";

/** Where a run is: queued, working, waiting on a person, done, stopped or failed. */
export type RunState = CrewState;

export type RunStep = {
  /** A stable key for the step. */
  id: string;
  /** What it did, in words: "Read checkout/pay.tsx". */
  text: ReactNode;
  /** The detail beside it, in grey: "212 lines". */
  detail?: ReactNode;
};

export type RunProps = {
  /** Names the run: "Fix the checkout retry". Heads it in the worlds that have a header, and names the group. Defaults to "Run". */
  title?: string;
  /** What it did, oldest first. They fold into one line. */
  steps: RunStep[];
  /** The answer, in full ink. Leave it out until there is one. */
  answer?: ReactNode;
  /** Where the run is. Only working shows Stop. */
  state: RunState;
  /** Seconds the run took or has taken. Left out, the fold says only how many steps. */
  elapsed?: number;
  /** Called by Stop and by Escape while it works. Leave it out and there is no Stop. */
  onStop?: () => void;
  className?: string;
};

/** What a world's body gets: the props, and the run read once. */
export type RunBodyProps = Required<Pick<RunProps, "title" | "steps" | "state">> &
  Pick<RunProps, "answer" | "onStop" | "className"> & {
    /** The state in a word: "Working", "Didn't finish". */
    word: string;
    /** "4 steps · 1m 12s". */
    fold: string;
    /** Whether the steps are open. */
    open: boolean;
    /** Opens or closes the steps. */
    toggle: () => void;
    /** The id the fold's button controls. */
    listId: string;
    /** Put on the body's root: Escape stops a working run. */
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
    /** The polite status: what the state became. */
    said: string;
  };

const WORD: Record<RunState, string> = { queued: "Queued", working: "Working", waiting: "Needs you", done: "Done", stopped: "Stopped", failed: "Didn't finish" };

const took = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s` : `${Math.floor(s)}s`);

/** One agent's run: the answer, and its steps folded into one line. */
export function Run({ title = "Run", steps, answer, state, elapsed, onStop, className = "" }: RunProps) {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState("");
  const last = useRef(state);
  const listId = useId();
  const working = state === "working";
  const Body = byWorld(useMaterial(), { press: RunPressBody, flat: RunFlatBody, device: RunDeviceBody, plain: RunPlainBody });

  useEffect(() => {
    if (last.current === state) return;
    last.current = state;
    setSaid(WORD[state]);
  }, [state]);

  const fold = `${steps.length} ${steps.length === 1 ? "step" : "steps"}${elapsed === undefined ? "" : ` · ${took(elapsed)}`}`;
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape" || !working) return;
    e.preventDefault();
    e.stopPropagation();
    onStop?.();
  };

  return (
    <Body
      title={title}
      steps={steps}
      answer={answer}
      state={state}
      onStop={working ? onStop : undefined}
      className={className}
      word={WORD[state]}
      fold={fold}
      open={open}
      toggle={() => setOpen((o) => !o)}
      listId={listId}
      onKeyDown={onKeyDown}
      said={said}
    />
  );
}

/** Press: a raised card with the run's title and state, the steps folded under one line, and the answer. */
function RunPressBody({ title, steps, answer, state, word, fold, open, toggle, listId, onStop, onKeyDown, said, className = "" }: RunBodyProps) {
  return (
    <div role="group" aria-label={title} data-body="press" data-state={state} onKeyDown={onKeyDown} className={"matter-raised grid w-full max-w-md min-w-0 gap-3 p-4 text-fg " + className}>
      <div className="flex min-w-0 items-baseline justify-between gap-3">
        <p className="m-0 min-w-0 truncate text-body font-title">{title}</p>
        <p className="m-0 shrink-0 text-small text-fg-muted">{word}</p>
      </div>

      {(steps.length > 0 || onStop) && (
        <div className="flex min-h-8 items-center justify-between gap-3">
          {steps.length > 0 ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={listId}
              onClick={toggle}
              className="matter-target relative -ms-1 inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-control px-1 text-small tabular-nums text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <ChevronRightIcon size={12} aria-hidden="true" className={"shrink-0 transition-[rotate] duration-(--dur-instant) ease-matter " + (open ? "rotate-90" : "")} />
              {fold}
            </button>
          ) : (
            <span />
          )}
          {onStop && (
            <Button size="sm" variant="secondary" type="button" aria-keyshortcuts="Escape" onClick={onStop}>
              Stop
            </Button>
          )}
        </div>
      )}

      {open && (
        <ul id={listId} aria-label="Steps" className="m-0 grid list-none gap-1.5 p-0 ps-5 text-small text-fg-muted">
          {steps.map((s) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
              <span className="min-w-0">{s.text}</span>
              {s.detail && <span className="whitespace-nowrap tabular-nums">{s.detail}</span>}
            </li>
          ))}
        </ul>
      )}

      {answer ? <p className="m-0 text-body text-fg">{answer}</p> : null}

      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
