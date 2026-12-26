/**
 * Run, the Depth body (skills/matter-ui/taste/anatomies.md, Run): one agent's run. The loud thing is the answer, and
 * while there is none, who is working and on what.
 *
 * - Paper on the grey ground. With an `agent`, its own mark leads and moves while it works, beside its name. One grey line
 *   says what it is doing (the latest step) or where it ended ("Didn't finish"), and the steps fold behind their count at
 *   the end of that line, opening `0fr` to `1fr` on the responsive tier; inside they are inert and hidden until then.
 * - The answer is in full ink (`text-body`) under it.
 * - Stop appears only while the run works, the glass button at the end of the row, and Escape stops it too.
 * - Semantics: a group named "Run". The fold is a button with `aria-expanded` controlling the steps list. The state is said in a
 *   polite status when it changes.
 */
import { Button } from "@/components/button";
import { ChevronRightIcon } from "@/components/icons";
import { AGENTS } from "@/components/agent-mark";
import { CrewFace } from "@/worlds/flat/parallel-agents";
import type { RunBodyProps } from "@/components/run";

/** Depth: the agent's mark, what it is doing, and the answer in ink. */
export function RunFlatBody({ agent, steps, answer, state, word, fold, open, toggle, listId, onStop, onKeyDown, said, rootRef, className = "" }: RunBodyProps) {
  const who = agent && AGENTS.find((a) => a.id === agent);
  const now = state === "working" ? (steps.at(-1)?.text ?? word) : answer ? null : word;
  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Run"
      data-body="flat"
      data-depth-part="run"
      data-part="paper"
      data-state={state}
      onKeyDown={onKeyDown}
      className={"matter-paper grid w-full max-w-md min-w-0 gap-3 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border " + className}
    >
      <div>
        <div className="flex min-h-9.5 min-w-0 items-center gap-3">
          {who && <CrewFace agent={who.id} state={state} />}
          <div className="min-w-0 flex-1">
            {who && <p className="m-0 text-body font-title">{who.name}</p>}
            <p className="m-0 flex min-w-0 flex-wrap items-center gap-x-1.5 text-small text-fg-muted">
              {now && <span className="min-w-0 wrap-anywhere">{now}</span>}
              {now && steps.length > 0 && <span aria-hidden="true">·</span>}
              {steps.length > 0 && (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={listId}
                  onClick={toggle}
                  className="matter-target relative inline-flex cursor-pointer items-center gap-1 rounded-control whitespace-nowrap text-small tabular-nums matter-press hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                >
                  {fold}
                  <ChevronRightIcon size={12} aria-hidden="true" className={"shrink-0 transition-[rotate] duration-(--dur-responsive) ease-responsive " + (open ? "rotate-90" : "")} />
                </button>
              )}
            </p>
          </div>
          {onStop && (
            <Button size="sm" variant="secondary" type="button" aria-keyshortcuts="Escape" onClick={onStop}>
              Stop
            </Button>
          )}
        </div>

        {steps.length > 0 && (
          <div className={"grid transition-[grid-template-rows] duration-(--dur-responsive) ease-responsive " + (open ? "grid-rows-[1fr]" : "grid-rows-[0fr]") /* matter-allow: R14 0fr to 1fr disclosure */}>
            <div className="overflow-hidden">
              <ul id={listId} aria-label="Steps" inert={!open} className={"m-0 grid list-none gap-1.5 p-0 pt-3 text-small text-fg-muted " + (who ? "ps-12.5" : "")}>
                {steps.map((s) => (
                  <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
                    <span className="min-w-0">{s.text}</span>
                    {s.detail && <span className="whitespace-nowrap tabular-nums">{s.detail}</span>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {answer && <p className="m-0 text-body text-fg">{answer}</p>}

      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
