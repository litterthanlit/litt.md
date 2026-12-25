/**
 * Steps, Matte's body: a row of low separate pieces, the context meter's bar made lower (10px, 3px apart), with each
 * step's name under its piece. Done is green, now is blue and what is left is grey; the current name is in ink at the
 * title weight. In a narrow box the names give way to one line, the current name and "Step two of four". The contract
 * (the props, the hidden words, going back) is steps.tsx's.
 */
import type { StepsBodyProps } from "@/components/steps";
import { inWords, sentence } from "@/motion/words";

/* The bar's corner less 2px: at 10px high the bar's own 6px would round the ends right off. */
const PIECE = "block h-2.5 rounded-[calc(var(--radius-control)-6px)] forced-colors:border "; /* matter-allow: see above */
const FILL = {
  done: "bg-done-mark forced-colors:bg-[CanvasText]",
  current: "bg-now-mark forced-colors:bg-[Highlight]",
  todo: "bg-[color-mix(in_oklab,var(--fg)_12%,transparent)]",
};
const INK = { done: "text-fg-muted", current: "font-title text-fg", todo: "text-fg-subtle" };
const COLUMN = "grid min-w-0 flex-1 content-start gap-2 rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus ";

export function StepsMatteBody({ steps, current, label, className, stateOf, said, here, onBack }: StepsBodyProps) {
  const finished = current >= steps.length;
  const count = `Step ${inWords(current + 1)} of ${inWords(steps.length)}`;
  const all = `All ${inWords(steps.length)} steps done`;
  const now = steps[current];
  return (
    <nav data-body="matte" aria-label={label} className={"@container w-full " + className}>
      {/* The first and last names stand at the row's two ends, the others under the middle of their piece. */}
      <ol role="list" className="m-0 flex list-none gap-[3px] p-0">
        {steps.map((step, i) => {
          const state = stateOf(i);
          const side = i === 0 ? "text-left" : i === steps.length - 1 ? "text-right" : "text-center";
          const column = (
            <>
              <span aria-hidden="true" data-piece={state} className={PIECE + FILL[state]} />
              <span className={"text-small wrap-anywhere @max-[29rem]:sr-only " + side + " " + INK[state]}>
                {step.label}
                <span className="sr-only">{said[state]}</span>
              </span>
            </>
          );
          return (
            <li key={step.id} aria-current={state === "current" ? "step" : undefined} className="flex min-w-0 flex-1">
              {state === "done" && onBack ? (
                <button type="button" onClick={() => onBack(i)} className={"matter-target relative cursor-pointer [@media(hover:hover)_and_(pointer:fine)]:[&:hover>span]:text-fg " + COLUMN}>
                  {column}
                </button>
              ) : (
                <span ref={state === "current" ? here : undefined} tabIndex={state === "current" ? -1 : undefined} className={COLUMN}>
                  {column}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p className={"mt-2 text-small text-fg-muted " + (finished ? "" : "@min-[29rem]:sr-only")}>
        {finished ? (
          all
        ) : (
          <>
            {now && <span aria-hidden="true" className="me-2 text-body font-title text-fg @min-[29rem]:hidden">{now.label}</span>}
            {sentence(count)}
          </>
        )}
      </p>
    </nav>
  );
}
