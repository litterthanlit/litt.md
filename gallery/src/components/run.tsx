/**
 * Run: one agent's run, and what it did to get there (skills/matter-ui/taste/anatomies.md, Run). The loud thing is the
 * answer; the steps fold away behind one grey line ("4 steps · 1m 12s") once there is one.
 *
 * - The contract resolves the run once (the state's word, the steps' count, the time taken, the fold's open state, Escape
 *   to stop and the polite status) into RunBodyProps and renders the body the material picks (byWorld): Depth's paper, Press's
 *   raised card (here), Device's instrument and Plain's ledger. Rack and Heat draw Press's.
 * - Until there is an answer the state says itself once, in grey: an icon and its word ("Working", "Didn't finish").
 * - Stop appears only while the run works, and Escape stops it too.
 * - Semantics: a group named "Run". The fold is a button with `aria-expanded` controlling the steps list. The state
 *   is said in a polite status when it changes.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/button";
import { ChevronRightIcon } from "@/components/icons";
import type { CrewState } from "@/components/agent-crew";
import type { AgentId } from "@/components/agent-mark";
import { byWorld, useMaterial } from "@/motion";
import { RunFlatBody } from "@/worlds/flat/run";
import { RunMatteBody } from "@/worlds/matte/run";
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
  /** Called by Try again on a failed run. Matte shows it, beside why it failed: pass the why as `answer`. Leave it out and there is no Try again. */
  onRetry?: () => void;
  /** What the run is for, such as "Fix checkout retry". Press heads the card with it and keeps Stop on its line; without one it says "Run". */
  title?: string;
  /** Who is running it. Depth shows its own mark and name beside what it is doing; other worlds leave it out. */
  agent?: AgentId;
  className?: string;
};

/** What a world's body gets: the props, and the run read once. */
export type RunBodyProps = Required<Pick<RunProps, "steps" | "state">> &
  Pick<RunProps, "answer" | "onStop" | "onRetry" | "title" | "agent" | "className"> & {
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
    /** Put on the body's root, so focus has somewhere to go when Stop leaves. */
    rootRef: RefObject<HTMLDivElement | null>;
  };

const WORD: Record<RunState, string> = { queued: "Queued", working: "Working", waiting: "Needs you", done: "Done", stopped: "Stopped", failed: "Didn't finish" };

const took = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s` : `${Math.floor(s)}s`);

/** One agent's run: the answer, and its steps folded into one line. */
export function Run({ steps, answer, state, elapsed, onStop, onRetry, title, agent, className = "" }: RunProps) {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState("");
  const last = useRef(state);
  const listId = useId();
  const working = state === "working";
  const Body = byWorld(useMaterial(), { press: RunPressBody, flat: RunFlatBody, matte: RunMatteBody, device: RunDeviceBody, plain: RunPlainBody });

  useEffect(() => {
    if (last.current === state) return;
    last.current = state;
    setSaid(WORD[state]);
  }, [state]);

  const fold = `${steps.length} ${steps.length === 1 ? "step" : "steps"}${elapsed === undefined ? "" : ` · ${took(elapsed)}`}`;
  /* Stop leaves with the work. If it, or the run, held focus, the steps line takes it, or the run itself: never the page. */
  const rootRef = useRef<HTMLDivElement>(null);
  const stopped = useRef(false);
  const stop =
    onStop &&
    (() => {
      stopped.current = !!rootRef.current?.contains(document.activeElement);
      onStop();
    });
  /* Try again leaves the same way, once the run is no longer failed. */
  const retried = useRef(false);
  const retry =
    onRetry &&
    (() => {
      retried.current = !!rootRef.current?.contains(document.activeElement);
      onRetry();
    });
  useEffect(() => {
    const left = (stopped.current && !working) || (retried.current && state !== "failed");
    if (!left) return;
    stopped.current = retried.current = false;
    const root = rootRef.current;
    if (!root || (document.activeElement && document.activeElement !== document.body)) return;
    const fold = root.querySelector<HTMLElement>("button[aria-expanded]");
    if (!fold) root.tabIndex = -1;
    (fold ?? root).focus({ preventScroll: true });
  });
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape" || !working) return;
    e.preventDefault();
    e.stopPropagation();
    stop?.();
  };

  return (
    <Body
      agent={agent}
      steps={steps}
      answer={answer}
      state={state}
      onStop={working ? stop : undefined}
      onRetry={state === "failed" ? retry : undefined}
      title={title}
      className={className}
      word={WORD[state]}
      fold={fold}
      open={open}
      toggle={() => setOpen((o) => !o)}
      listId={listId}
      onKeyDown={onKeyDown}
      said={said}
      rootRef={rootRef}
    />
  );
}

/** Press: a raised card with its state, the steps folded under one line, and the answer. */
function RunPressBody({ steps, answer, state, title, word, fold, open, toggle, listId, onStop, onKeyDown, said, rootRef, className = "" }: RunBodyProps) {
  /* Rack, Heat and Matte share this card and keep "Run" with Stop beside the steps. */
  const press = useMaterial() === "press";
  const stopKey = onStop && (
    <Button size="sm" variant="secondary" type="button" aria-keyshortcuts="Escape" onClick={onStop}>
      Stop
    </Button>
  );
  return (
    <div ref={rootRef} role="group" aria-label="Run" data-body="press" data-state={state} onKeyDown={onKeyDown} className={"matter-raised grid w-full max-w-md min-w-0 gap-3 p-4 text-fg " + className}>
      <div className={"flex min-w-0 justify-between gap-3 " + (press ? "items-center" : "items-baseline")}>
        <p className="m-0 min-w-0 truncate text-body font-title">{(press && title) || "Run"}</p>
        <div className="flex shrink-0 items-center gap-3">
          <p className="m-0 shrink-0 text-small text-fg-muted">{word}</p>
          {press && stopKey}
        </div>
      </div>

      {(steps.length > 0 || (!press && onStop)) && (
        <div className={"flex items-center justify-between gap-3 " + (press ? "min-h-6" : "min-h-8")}>
          {steps.length > 0 ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={listId}
              onClick={toggle}
              className="matter-target relative -ms-1 inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-control px-1 text-small tabular-nums text-fg-muted matter-press hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
            >
              <ChevronRightIcon size={12} aria-hidden="true" className={"shrink-0 transition-[rotate] duration-(--dur-instant) ease-matter " + (open ? "rotate-90" : "")} />
              {fold}
            </button>
          ) : (
            <span />
          )}
          {!press && stopKey}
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
