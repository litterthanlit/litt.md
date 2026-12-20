/**
 * Run, the Depth body (skills/matter-ui/taste/anatomies.md, Run): one agent's run. The loud thing is the answer.
 *
 * - Paper on the grey ground. The answer is the one line in full ink (`text-body`). Until there is one, the state says
 *   itself once, in grey: an icon and its word ("Working", "Didn't finish").
 * - The steps fold into one grey line ("4 steps · 1m 12s") above it that opens on demand, `0fr` to `1fr` on the responsive
 *   tier, and the steps inside are inert and hidden until it opens. Each step is a grey line with its detail on the right.
 * - Stop appears only while the run works, a ghost button on that line, and Escape stops it too.
 * - Semantics: a group named by the title. The fold is a button with `aria-expanded` controlling the steps list. The state is said in a
 *   polite status when it changes.
 */
import { Button } from "@/components/button";
import { ChevronRightIcon } from "@/components/icons";
import { CrewStateIcon } from "@/worlds/flat/agent-status";
import type { RunBodyProps } from "@/components/run";

/** Depth: the answer in ink, and the steps folded into one grey line. */
export function RunFlatBody({ title, steps, answer, state, word, fold, open, toggle, listId, onStop, onKeyDown, said, className = "" }: RunBodyProps) {
  return (
    <div
      role="group"
      aria-label={title}
      data-body="flat"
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
              className="matter-target relative -ms-1 inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-control px-1 text-small tabular-nums text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:active:scale-[var(--press-scale)]"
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
