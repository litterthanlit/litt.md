/**
 * Run, the Device body: one agent's run as an instrument. The steps are rows on the body, the answer is printed under
 * them, and one line beside a key keeps the state, the steps' count and Stop.
 *
 * - A row per step with its check, its words and, quiet, its detail, which drops under the words when they need the line. While the run works the last row wears the selection
 *   (--select, its ink --select-ink). Once there is an answer the rows fold away behind the key that says how many steps
 *   there were.
 * - The state is a chip (`data-part="chip"`) with the fold's words beside it. The key (`data-part="key"`) reads Stop while
 *   the run works, and Escape presses it.
 * - Still at rest (R4): nothing moves but the real state.
 */
import type { RunBodyProps } from "@/components/run";

const KEY =
  "matter-target relative shrink-0 cursor-pointer rounded-control bg-block px-4 py-2 text-caption font-title text-fg shadow-(--key-lift) select-none [text-transform:var(--label-case)] [letter-spacing:var(--label-tracking)] matter-press hover:bg-(--block-hover) active:shadow-(--block-press) active:translate-y-(--press-sink) disabled:cursor-default disabled:text-fg-disabled focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus forced-colors:border";

function Check() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

/** Device: steps and the answer on the body, then the state and a Stop key. */
export function RunDeviceBody({ steps, answer, state, word, fold, open, toggle, listId, onStop, onKeyDown, said, className = "" }: RunBodyProps) {
  const working = state === "working";
  const shown = open || !answer;
  return (
    <div role="group" aria-label="Run" data-body="device" data-state={state} onKeyDown={onKeyDown} className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      <p className="m-0 text-small font-title text-fg [text-transform:var(--label-case)] [letter-spacing:var(--label-tracking)]">Run</p>
      <div className="relative min-w-0">
        {shown && steps.length > 0 && (
          <ol id={listId} aria-label="Steps" className="m-0 grid list-none p-0">
            {steps.map((s, i) => {
              const running = working && i === steps.length - 1;
              return (
                <li
                  key={s.id}
                  className={"flex min-h-9 min-w-0 items-center gap-2.5 rounded-control px-2.5 text-small " + (running ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]" : "text-fg")}
                >
                  <Check />
                  <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 py-1.5">
                    <span className="min-w-0 grow wrap-anywhere">{s.text}</span>
                    {s.detail && <span className={"min-w-0 font-mono text-caption tabular-nums wrap-anywhere " + (running ? "text-select-ink" : "text-fg-subtle")}>{s.detail}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        {answer ? <p className="m-0 px-2.5 py-2 font-mono text-small text-fg">{answer}</p> : steps.length === 0 ? <p className="m-0 px-2.5 py-2 text-small text-fg-muted">{word}</p> : null}
      </div>
      <div className="flex min-w-0 flex-wrap items-stretch justify-end gap-2">
        <div className="flex min-w-0 flex-auto items-center gap-2.5 px-2.5 py-2 text-small text-fg">
          <span data-part="chip" className="shrink-0 rounded-control bg-chip px-1.5 py-0.5 font-sans text-caption font-title text-chip-ink [text-transform:var(--label-case)]">
            {word}
          </span>
          <span className="min-w-0 truncate tabular-nums">{fold}</span>
        </div>
        {steps.length > 0 && answer && (
          <button type="button" data-part="key" aria-expanded={open} aria-controls={listId} onClick={toggle} className={KEY}>
            {open ? "Hide steps" : "Steps"}
          </button>
        )}
        {onStop && (
          <button type="button" data-part="key" aria-keyshortcuts="Escape" onClick={onStop} className={KEY}>
            Stop
          </button>
        )}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
