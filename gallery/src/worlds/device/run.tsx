/**
 * Run, the Device body: the steps as rows on the body, the one it is on in full ink.
 *
 * - A head with "Run", the steps' count in grey and one key: Stop while the run works (Escape presses it), Steps once
 *   there is an answer to fold them behind; open, Steps stays down over an ink bar. A hairline, then the answer and the rows.
 * - A finished step goes quiet behind a green check. The last row says where the run is: a blue half disc at work, a
 *   yellow triangle when it needs you, a red cross, a dashed or an empty ring. A state with no mark of its own to say it
 *   (needs you, didn't finish, stopped, queued) is also a word in the head.
 * - No clock: the head counts steps and never time. Still at rest (R4): nothing moves but the real state.
 */
import type { RunBodyProps } from "@/components/run";
import { Button } from "@/components/button";
import { StatusIcon, WarningIcon, type StepStatus } from "@/components/icons";

/* The ink bar under a latched key's word. */
const BAR = "pointer-events-none absolute -bottom-1.5 left-1/2 h-0.5 w-3.5 -translate-x-1/2 rounded-pill bg-fg forced-colors:bg-[Highlight]";
/* Device's latched key, on a Button: its face and words sit the whole press down, the face a step darker. */
const LATCH =
  "[--key:color-mix(in_oklab,var(--block),var(--tray)_55%)]! [--key-edge:var(--block-press),0_0_0_1px_color-mix(in_oklab,black_18%,transparent)]! " +
  "[&>[data-part=key]]:translate-y-(--press-depth)! [&>[data-part=key]+span]:translate-y-(--press-depth)!";

const LAST: Record<Exclude<RunBodyProps["state"], "waiting">, { mark: StepStatus; tone: string }> = {
  queued: { mark: "pending", tone: "text-fg-subtle" },
  working: { mark: "running", tone: "text-now-mark" },
  done: { mark: "done", tone: "text-done-mark" },
  stopped: { mark: "skipped", tone: "text-fg-subtle" },
  failed: { mark: "failed", tone: "text-danger-mark" },
};

/** Device: the run's head and its one key, then the answer and the steps on the body. */
export function RunDeviceBody({ steps, answer, state, word, open, toggle, listId, onStop, onKeyDown, said, rootRef, className = "" }: RunBodyProps) {
  const shown = open || !answer;
  const count = `${steps.length} ${steps.length === 1 ? "step" : "steps"}`;
  const quietState = state === "working" || state === "done";
  return (
    <div ref={rootRef} role="group" aria-label="Run" data-body="device" data-state={state} onKeyDown={onKeyDown} className={"grid w-full max-w-md min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-h-8 min-w-0 items-center justify-between gap-3">
        <p className="m-0 min-w-0 text-body">
          <span className="font-title">Run</span>
          {steps.length > 0 && <span className="ms-2 tabular-nums text-fg-muted">{count}</span>}
          {!quietState && <span className="ms-2 text-fg-muted">{word}</span>}
        </p>
        {steps.length > 0 && answer && (
          <Button size="sm" variant="secondary" type="button" aria-expanded={open} aria-controls={listId} onClick={toggle} className={open ? LATCH : ""}>
            {/* The word stays; open, the key stays down over its ink bar. */}
            <span className="relative">
              Steps
              {open && <span aria-hidden="true" className={BAR} />}
            </span>
          </Button>
        )}
        {onStop && (
          <Button size="sm" variant="secondary" type="button" aria-keyshortcuts="Escape" onClick={onStop}>
            Stop
          </Button>
        )}
      </div>
      <div className="grid min-w-0 gap-2 border-t border-line-strong pt-2">
        {answer ? <p className="m-0 py-1 text-body wrap-anywhere">{answer}</p> : steps.length === 0 ? <p className="m-0 py-1 text-body text-fg-muted">{word}</p> : null}
        {shown && steps.length > 0 && (
          <ol id={listId} aria-label="Steps" className="m-0 grid list-none p-0">
            {steps.map((s, i) => {
              const last = i === steps.length - 1;
              const at = last && state !== "done";
              const look = last && state !== "waiting" ? LAST[state] : LAST.done;
              return (
                <li key={s.id} aria-current={at ? "step" : undefined} className={"flex min-h-10 min-w-0 items-center gap-3 text-body " + (at ? "font-title text-fg" : "text-fg-muted")}>
                  {last && state === "waiting" ? (
                    <WarningIcon className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
                  ) : (
                    <StatusIcon status={look.mark} className={"shrink-0 forced-colors:text-[CanvasText] " + look.tone} />
                  )}
                  <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 py-1.5">
                    <span className="min-w-0 wrap-anywhere">
                      <span className="sr-only">{last && state !== "done" ? `${word}: ` : "Done: "}</span>
                      {s.text}
                    </span>
                    {s.detail && <span className="ms-auto min-w-0 font-normal tabular-nums text-fg-muted wrap-anywhere">{s.detail}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
