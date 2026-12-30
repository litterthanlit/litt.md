/**
 * Steps, the Device body: the names over one groove, and a small key riding it to where you are.
 *
 * - The groove (`data-part="slot"`: --tray, --tray-shade) runs under the names with a dot per step. An ink line fills it
 *   up to where you are, and the dots it has passed turn to the canvas over it.
 * - The key (`data-part="cap"`: --cap, --key-lift) sits under the current name with its light on
 *   (`data-part="light"`). It slides along the groove on the responsive tier when the step changes; reduced motion puts
 *   it there at once. A finished flow fills the groove and the key is gone.
 * - The current name is ink at the title weight, done ones are grey with a tick and are buttons when the flow lets
 *   someone go back, and later ones are grey.
 * - Under 29rem the names give way to one sentence, and the groove stays under it.
 * - Forced colors gives the groove and the key borders, and the fill and light the system highlight.
 */
import type { StepsBodyProps } from "@/components/steps";
import { CheckIcon } from "@/components/icons";
import { inWords } from "@/motion/words";
import { useSound } from "@/motion/sound";

const word =
  "inline-flex min-h-6 items-center justify-center gap-1.5 rounded-control text-body focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";
const slide = "transition-transform duration-(--dur-responsive) ease-responsive";

export function StepsDeviceBody({ steps, current, label, className, stateOf, said, here, onBack }: StepsBodyProps) {
  const { play } = useSound();
  const n = steps.length;
  const finished = current >= n;
  const now = steps[current];
  const at = Math.min(current, n - 1);
  const edge = 50 / n;

  return (
    <nav data-body="device" aria-label={label} className={"@container grid w-full gap-2 " + className}>
      <p className="text-body text-fg @min-[29rem]:text-small @min-[29rem]:text-fg-muted">
        {finished ? (
          `All ${inWords(n)} steps done`
        ) : (
          <>
            Step {inWords(current + 1)} of {inWords(n)}
            {now && (
              <span className="@min-[29rem]:hidden">
                {" · "}
                <span className="font-title">{now.label}</span>
              </span>
            )}
          </>
        )}
      </p>

      <ol role="list" className="m-0 hidden list-none auto-cols-fr grid-flow-col gap-x-2 p-0 @min-[29rem]:grid">
        {steps.map((step, i) => {
          const state = stateOf(i);
          const words = (
            <>
              {state === "done" && <CheckIcon size={13} aria-hidden="true" className="shrink-0" />}
              <span>
                {step.label}
                <span className="sr-only">{said[state]}</span>
              </span>
            </>
          );
          return (
            <li key={step.id} aria-current={state === "current" ? "step" : undefined} className="flex min-w-0 justify-center text-center">
              {state === "done" && onBack ? (
                <button
                  type="button"
                  onClick={() => {
                    play("switch");
                    onBack(i);
                  }}
                  className={"matter-target relative cursor-pointer text-fg-muted hover:text-fg " + word}
                >
                  {words}
                </button>
              ) : (
                <span ref={state === "current" ? here : undefined} tabIndex={state === "current" ? -1 : undefined} className={word + (state === "current" ? " font-title text-fg" : state === "done" ? " text-fg-muted" : " text-fg-subtle")}>
                  {words}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <ol role="list" className="sr-only @min-[29rem]:hidden">
        {steps.map((step, i) => (
          <li key={step.id} aria-current={i === current ? "step" : undefined}>
            {step.label}
            {said[stateOf(i)]}
          </li>
        ))}
      </ol>

      {/* The dots stand where the names' middles do: the row's gap is taken off the groove's room too. */}
      <div aria-hidden="true" data-part="slot" className="relative h-5 overflow-hidden rounded-pill bg-tray shadow-(--tray-shade) forced-colors:border">
        <span
          className={"absolute top-1/2 h-1 -translate-y-1/2 origin-left rounded-pill bg-fg forced-colors:bg-[Highlight] " + slide}
          style={{ left: `${edge}%`, right: `${edge}%`, scale: `${finished || n < 2 ? 1 : current / (n - 1)} 1` }}
        />
        {steps.map((step, i) => (
          <span
            key={step.id}
            className={"absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-pill forced-colors:bg-[CanvasText] " + (i <= current ? "bg-fg" : "bg-fg-disabled")}
            style={{ left: `${(100 / n) * (i + 0.5)}%` }}
          />
        ))}
        {!finished && (
          <span className={"absolute inset-y-0 left-0 flex items-center justify-center " + slide} style={{ width: `${100 / n}%`, translate: `${at * 100}% 0` }}>
            <span data-part="cap" className="grid h-4 w-9 place-items-center rounded-pill bg-cap shadow-(--key-lift) forced-colors:border">
              <span data-part="light" className="h-1 w-3.5 rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] forced-colors:bg-[Highlight]" />
            </span>
          </span>
        )}
      </div>
    </nav>
  );
}
