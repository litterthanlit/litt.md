/**
 * Change: how a word or a number becomes the next one. Matte's parts use it for the one moment each of them has.
 *
 * - `Roll` changes words in place: the old ones leave upward and the new ones come from under the line.
 * - `Swap` changes a mark or a short word where it stands: the old one goes soft as the new one sharpens.
 * - `QuietNumber` does the same to only the digits that differ.
 * - `useChange` is the transition both take: a tier's own, or none after a key, because a key's change is drawn at once.
 *
 * Reduced motion shows the new words and digits at once. A screen reader hears only the new ones, once.
 */
import type { ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, type Transition } from "motion/react";
import { useMatteMotion } from "./deal";
import { AT_ONCE, lastInput, useExit, useTransition, type Tier } from "./index";

/** A tier's transition, or none when the last thing the person did was press a key. */
export function useChange(tier: Tier): Transition {
  const transition = useTransition(tier);
  return lastInput() === "keyboard" ? AT_ONCE : transition;
}

/** What is on its way out is already gone for a screen reader. */
function Words({ children }: { children: ReactNode }) {
  const here = useIsPresent();
  return <span aria-hidden={here ? undefined : true}>{children}</span>;
}

/** Words that change in place. A new `id` (the words themselves, when they are text) brings the next ones. */
export function Roll({ id, children, className = "" }: { id?: string | number; children: ReactNode; className?: string }) {
  const enter = useChange("responsive");
  const exit = useExit("responsive");
  return (
    <span className={"relative inline-grid max-w-full overflow-clip align-bottom [overflow-clip-margin:2px] " + className}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={id ?? String(children)}
          className="col-start-1 row-start-1 min-w-0"
          initial={{ y: "90%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-90%", opacity: 0, transition: enter === AT_ONCE ? AT_ONCE : exit }}
          transition={enter}
        >
          <Words>{children}</Words>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const SOFT = "blur(4px)";
const SHARP = "blur(0px)";

/** What Swap and QuietNumber take: soft, then sharp, or at once after a key. */
function useSoft() {
  const { swapIn, swapOut } = useMatteMotion();
  const byKey = lastInput() === "keyboard";
  const enter = byKey ? AT_ONCE : swapIn;
  const exit = byKey ? AT_ONCE : swapOut;
  return {
    initial: { opacity: 0, filter: SOFT },
    animate: { opacity: 1, filter: SHARP, transition: enter },
    exit: { opacity: 0, filter: SOFT, transition: exit },
  };
}

/** A mark or a short word that becomes another where it stands. A new `id` (the word itself, when it is text) brings the next one. */
export function Swap({ id, children, className = "" }: { id?: string | number; children: ReactNode; className?: string }) {
  const soft = useSoft();
  return (
    <span className={"inline-grid " + className}>
      <AnimatePresence initial={false}>
        <motion.span key={id ?? String(children)} className="col-start-1 row-start-1" {...soft}>
          <Words>{children}</Words>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * A number whose changed digits go soft and come back sharp where they stand: "$1,284", "94%". The digits that are the same
 * hold still, and nothing travels, so it can change often. `said` is what a screen reader hears when it is not the same.
 */
export function QuietNumber({ value, said = value }: { value: string; said?: string }) {
  const soft = useSoft();
  const chars = [...value];
  return (
    <>
      <span className="sr-only">{said}</span>
      <span aria-hidden="true" className="inline-flex max-w-full flex-wrap whitespace-pre tabular-nums">
        {chars.map((c, i) => (
          /* Places count from the end, so the ones keep theirs when a thousand arrives. */
          <span key={chars.length - i} className="inline-grid">
            <AnimatePresence initial={false}>
              <motion.span key={c} className="col-start-1 row-start-1" {...soft}>
                {c}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
    </>
  );
}
