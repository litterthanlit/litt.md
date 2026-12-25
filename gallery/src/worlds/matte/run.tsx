/**
 * Run, the Matte body (skills/matter-ui/taste/anatomies.md, Run): the answer in ink on paper, the steps folded into one
 * grey line above it, and Stop only while the run works.
 */
import { Button } from "@/components/button";
import { ChevronRightIcon } from "@/components/icons";
import { CrewStateIcon } from "@/worlds/matte/parallel-agents";
import type { RunBodyProps } from "@/components/run";

/** Matte: the answer in ink, and the steps folded into one grey line. */
export function RunMatteBody({ steps, answer, state, word, fold, open, toggle, listId, onStop, onKeyDown, said, rootRef, className = "" }: RunBodyProps) {
  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Run"
      data-body="matte"
      data-depth-part="run"
      data-part="paper"
      data-state={state}
      onKeyDown={onKeyDown}
      className={"matter-paper grid w-full max-w-md min-w-0 gap-2 rounded-surface bg-surface-1 p-4 text-fg sm:p-5 forced-colors:border " + className}
    >
      {(steps.length > 0 || onStop) && (
        <div className="flex min-h-8 items-center justify-between gap-3">
          {steps.length > 0 ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={listId}
              onClick={toggle}
              className="matter-target relative -ms-1 inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-control px-1 text-small tabular-nums text-fg-muted matter-press hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus "
            >
              <ChevronRightIcon size={12} aria-hidden="true" className={"shrink-0 transition-[rotate] duration-(--dur-responsive) ease-responsive " + (open ? "rotate-90" : "")} />
              {fold}
            </button>
          ) : (
            <span />
          )}
          {onStop && (
            <Button size="sm" variant="ghost" type="button" aria-keyshortcuts="Escape" onClick={onStop}>
              Stop
            </Button>
          )}
        </div>
      )}

      <div className={"grid transition-[grid-template-rows] duration-(--dur-responsive) ease-responsive " + (open ? "grid-rows-[1fr]" : "grid-rows-[0fr]") /* matter-allow: R14 0fr to 1fr disclosure */}>
        <div className="overflow-hidden">
          <ul id={listId} aria-label="Steps" inert={!open} className="m-0 grid list-none gap-1.5 p-0 pb-2 ps-5 text-small text-fg-muted">
            {steps.map((s) => (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
                <span className="min-w-0">{s.text}</span>
                {s.detail && <span className="whitespace-nowrap tabular-nums">{s.detail}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {answer ? (
        <p className="m-0 text-body text-fg">{answer}</p>
      ) : (
        <p className="m-0 flex items-center gap-2 text-body text-fg-muted">
          <span aria-hidden="true" className="grid shrink-0 place-items-center">
            <CrewStateIcon state={state} />
          </span>
          {word}
        </p>
      )}

      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
