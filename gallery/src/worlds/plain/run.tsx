/**
 * Run, Plain's body (proposals/plain.md): a run as a document. Black words on white paper, 1px rules, link blue only
 * as underlined text links, and no motion.
 *
 * - A heading with the state in words beside it. The steps are numbered rows parted by 1px --line hairlines, each with
 *   its words and its detail at the end, hidden behind a link ("4 steps · 1m 12s") once there is an answer. The answer
 *   is a paragraph in --fg. Stop is an underlined link while the run works, and Escape presses it.
 * - No chrome, no fills, no shadows, no transitions: every change happens on the frame.
 */
import type { RunBodyProps } from "@/components/run";

const LINK =
  "matter-target relative inline-flex cursor-pointer items-center bg-transparent p-0 text-small font-normal text-accent-text underline underline-offset-2 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/** Plain: a heading, numbered hairline rows, the answer as a paragraph, and links for the folds. */
export function RunPlainBody({ steps, answer, state, word, fold, open, toggle, listId, onStop, onKeyDown, said, rootRef, className = "" }: RunBodyProps) {
  const shown = open || !answer;
  return (
    <div ref={rootRef} role="group" aria-label="Run" data-body="plain" data-state={state} onKeyDown={onKeyDown} className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-2">
        <h3 className="m-0 min-w-0 text-body font-title">Run</h3>
        <span className="text-small text-fg-muted">{word}</span>
      </div>

      {steps.length > 0 && (
        <div className="flex items-baseline gap-4">
          {answer ? (
            <button type="button" aria-expanded={open} aria-controls={listId} onClick={toggle} className={LINK}>
              {fold}
            </button>
          ) : (
            <span className="text-small tabular-nums text-fg-muted">{fold}</span>
          )}
          {onStop && (
            <button type="button" aria-keyshortcuts="Escape" onClick={onStop} className={LINK}>
              Stop
            </button>
          )}
        </div>
      )}
      {steps.length === 0 && onStop && (
        <button type="button" aria-keyshortcuts="Escape" onClick={onStop} className={LINK + " justify-self-start"}>
          Stop
        </button>
      )}

      {shown && steps.length > 0 && (
        <ol id={listId} aria-label="Steps" className="m-0 grid list-none p-0">
          {steps.map((s, i) => (
            <li key={s.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-baseline gap-2 border-b border-line py-1.5 text-small">
              <span className="tabular-nums text-fg-subtle">{i + 1}</span>
              <span className="min-w-0">{s.text}</span>
              {s.detail && <span className="whitespace-nowrap tabular-nums text-fg-muted">{s.detail}</span>}
            </li>
          ))}
        </ol>
      )}

      {answer ? <p className="m-0 text-body text-fg">{answer}</p> : null}

      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
