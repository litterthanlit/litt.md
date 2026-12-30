/**
 * Steps, the Rack body: the flow is one flight of blocks. A finished step is green and closes up against the one before it,
 * the step you are on is tall and in ink, and the ones to come are low and grey.
 *
 * In a narrow box only the block you are on keeps its name, and the sentence over it says where you are.
 */
import type { StepsBodyProps } from "@/components/steps";
import { ON_TILE } from "@/motion/tiles";
import { inWords } from "@/motion/words";

const FOCUS = "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";
const WORDS = "flex w-full min-w-0 items-end p-3 text-start text-small";
const NAME = "truncate @max-[29rem]:sr-only";

export function StepsRackBody({ steps, current, label, className, stateOf, said, here, onBack }: StepsBodyProps) {
  const finished = current >= steps.length;
  const now = steps[current];
  return (
    <nav data-body="rack" aria-label={label} className={"@container w-full " + className}>
      <p className="mb-3 text-small text-fg-muted">
        {finished ? `All ${inWords(steps.length)} steps done` : `Step ${inWords(current + 1)} of ${inWords(steps.length)}`}
        {now && <span className="text-fg @min-[29rem]:hidden"> · {now.label}</span>}
      </p>
      <ol role="list" className="m-0 flex h-22 list-none items-end p-0">
        {steps.map((step, i) => {
          const state = stateOf(i);
          const words = (
            <span className={NAME}>
              {step.label}
              <span className="sr-only">{said[state]}</span>
            </span>
          );
          return (
            <li
              key={step.id}
              data-step={state}
              aria-current={state === "current" ? "step" : undefined}
              style={state === "done" ? ON_TILE : undefined}
              className={
                "flex min-w-0 basis-0 transition-[flex-grow,height] duration-150 ease-[steps(3,end)] motion-reduce:transition-none forced-colors:border " +
                (state === "current" ? "h-full grow-[1.8] bg-fg font-title text-canvas" : state === "done" ? "grow bg-[var(--tile-green-1)] text-fg " + (finished ? "h-full" : "h-16") : "ms-0.5 h-10 grow bg-slot text-fg")
              }
            >
              {state === "done" && onBack ? (
                <button type="button" onClick={() => onBack(i)} className={WORDS + " cursor-pointer hover:underline hover:underline-offset-4 " + FOCUS}>
                  {words}
                </button>
              ) : (
                <span ref={state === "current" ? here : undefined} tabIndex={state === "current" ? -1 : undefined} className={WORDS + " " + FOCUS}>
                  {words}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
