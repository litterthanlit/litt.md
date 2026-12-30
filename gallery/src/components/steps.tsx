/**
 * Steps: where someone is in a flow of a few steps, such as checking out or setting up a studio
 * (anatomies.md, "Steps").
 *
 * - Loud: the current step's name, in ink at the title weight.
 * - Wide: a grey line, "Step two of four", over one row of words with a hairline between. A done step is grey with a
 *   tick, later ones are grey. No circles, discs, beads or numbers.
 * - Narrow: when its own box is under 29rem, the row becomes one sentence, "Step two of four · Shipping". The box
 *   decides, not the screen, so it also fits a side panel. 29rem holds four ordinary words with their ticks and
 *   hairlines, and it grows with the reader's text size; a longer row wraps rather than clips.
 * - Finished (current is steps.length or more): "All four steps done", every step grey with its tick.
 * - Going back: with onStepSelect, done steps are buttons. The current step and what is left never are, because a flow
 *   moves forward by its own Continue. A step chosen this way keeps focus once it is the current one. In the narrow
 *   form there is nothing to press, so keep a Back button beside it.
 * - Accessibility: an ordered list inside a nav named by label. The current step has aria-current="step", and done
 *   and not started are said in hidden text. The narrow form keeps the whole list for a screen reader.
 * - Bodies: this file holds the states, the words said for them and going back. PressBody is every world's but Matte's
 *   (worlds/matte/steps.tsx: a row of low pieces in colour with the names under them; there the done pieces are buttons
 *   at every width).
 * - Nothing animates.
 */
import { useEffect, useRef, type Ref } from "react";
import { CheckIcon } from "@/components/icons";
import { byWorld, useMaterial } from "@/motion";
import { inWords } from "@/motion/words";
import { StepsDeviceBody } from "@/worlds/device/steps";
import { StepsMatteBody } from "@/worlds/matte/steps";
import { StepsRackBody } from "@/worlds/rack/steps";

export type Step = {
  /** Unique, and the React key. */
  id: string;
  /** One or two words: "Cart", "Shipping", "Payment". */
  label: string;
};

export type StepsProps = {
  /** The steps, in the order someone takes them. */
  steps: Step[];
  /** The index of the step someone is on. Steps before it are done. Set it to steps.length once the flow is finished. */
  current: number;
  /** Makes done steps buttons that go back to that step. */
  onStepSelect?: (index: number) => void;
  /** What the flow is, as the name of its navigation: "Checkout". */
  label: string;
  /** Extra classes, such as a width. */
  className?: string;
};

type State = "done" | "current" | "todo";
const SAID: Record<State, string> = { done: ", done", current: "", todo: ", not started" };
const INK: Record<State, string> = { done: "text-fg-muted", current: "font-title text-fg", todo: "text-fg-subtle" };

const word = "inline-flex min-h-6 items-center gap-1.5 rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

function PressBody({ steps, current, label, className, stateOf, said, here, onBack }: StepsBodyProps) {
  const finished = current >= steps.length;
  const now = steps[current];
  return (
    <nav data-body="press" aria-label={label} className={"@container w-full " + className}>
      <p className="text-body text-fg @min-[29rem]:mb-2 @min-[29rem]:text-small @min-[29rem]:text-fg-muted">
        {finished ? (
          `All ${inWords(steps.length)} steps done`
        ) : (
          <>
            Step {inWords(current + 1)} of {inWords(steps.length)}
            {now && (
              <span className="@min-[29rem]:hidden">
                {" · "}
                <span className="font-title">{now.label}</span>
              </span>
            )}
          </>
        )}
      </p>

      <ol role="list" className="m-0 hidden list-none flex-wrap items-center gap-x-2.5 gap-y-1 p-0 @min-[29rem]:flex">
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
            <li key={step.id} aria-current={state === "current" ? "step" : undefined} className="flex flex-1 items-center gap-2.5 whitespace-nowrap text-body last:flex-none">
              {state === "done" && onBack ? (
                <button
                  type="button"
                  onClick={() => onBack(i)}
                  className={"matter-target relative cursor-pointer hover:text-fg " + word + " " + INK.done}
                >
                  {words}
                </button>
              ) : (
                <span ref={state === "current" ? here : undefined} tabIndex={state === "current" ? -1 : undefined} className={word + " " + INK[state]}>
                  {words}
                </span>
              )}
              {i < steps.length - 1 && <span aria-hidden="true" className="h-px min-w-3 flex-1 bg-line" />}
            </li>
          );
        })}
      </ol>

      {/* Narrow: the sentence is all that shows, and a screen reader still hears every step. */}
      <ol role="list" className="sr-only @min-[29rem]:hidden">
        {steps.map((step, i) => (
          <li key={step.id} aria-current={i === current ? "step" : undefined}>
            {step.label}
            {said[stateOf(i)]}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** What a body draws the flow from. */
export type StepsBodyProps = {
  steps: Step[];
  current: number;
  label: string;
  className: string;
  stateOf: (index: number) => State;
  /** The hidden words after each name, by state. */
  said: Record<State, string>;
  /** The current step's element, which takes focus when a done step was chosen and became it. */
  here: Ref<HTMLSpanElement>;
  /** Goes back to a done step, when the flow allows it. */
  onBack: ((index: number) => void) | undefined;
};

/** Where someone is in a flow of a few steps: said in words, then the steps in a row. */
export function Steps({ steps, current, onStepSelect, label, className = "" }: StepsProps) {
  const stateOf = (i: number): State => (i < current ? "done" : i === current ? "current" : "todo");

  /* The button that was pressed becomes plain words, which would drop focus to the page. */
  const chosen = useRef<number | null>(null);
  const here = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (chosen.current === current) here.current?.focus();
    chosen.current = null;
  }, [current]);

  const onBack = onStepSelect
    ? (index: number) => {
        chosen.current = index;
        onStepSelect(index);
      }
    : undefined;

  const Body = byWorld(useMaterial(), { press: PressBody, device: StepsDeviceBody, matte: StepsMatteBody, rack: StepsRackBody });
  return <Body steps={steps} current={current} label={label} className={className} stateOf={stateOf} said={SAID} here={here} onBack={onBack} />;
}
