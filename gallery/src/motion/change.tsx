/**
 * Change: how a word or a number becomes the next one. Matte's parts use it for the one moment each of them has.
 *
 * - `Roll` changes words in place: the old ones leave upward and the new ones come from under the line.
 * - `RollingNumber` turns each digit on a wheel of its own, so a figure is seen going up or down to its new value.
 * - `useChange` is the transition both take: a tier's own, or none after a key, because a key's change is drawn at once.
 *
 * Reduced motion shows the new words and digits at once. A screen reader hears only the new ones, once.
 */
import type { ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, type Transition } from "motion/react";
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

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * A number whose digits turn to their new value: "$1,284", "94%". `said` is what a screen reader hears when it is not
 * the same, such as the total while the figure is still adding up to it.
 */
export function RollingNumber({ value, said = value }: { value: string; said?: string }) {
  const turn = useChange("expressive");
  const swap = useChange("responsive");
  const chars = [...value];
  return (
    <>
      <span className="sr-only">{said}</span>
      <span aria-hidden="true" className="inline-flex max-w-full flex-wrap whitespace-pre tabular-nums">
        <AnimatePresence initial={false} mode="popLayout">
          {chars.map((c, i) => {
            /* Places count from the end, so the ones keep their wheel when a thousand arrives. */
            const place = chars.length - i;
            const digit = c >= "0" && c <= "9";
            /* Every other sign is itself wherever it stands, so the dollar never leaves while the digits grow. */
            const sign = c + chars.slice(i + 1).filter((x) => x === c).length;
            return (
              <motion.span key={digit ? place : sign} layout={swap === AT_ONCE ? false : "position"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: AT_ONCE }} transition={swap} className="inline-block">
                {digit ? (
                  <span className="relative inline-block h-lh overflow-hidden align-bottom mask-[linear-gradient(transparent,#000_16%,#000_84%,transparent)] forced-colors:mask-none">
                    <span className="invisible">0</span>
                    <motion.span className="absolute inset-x-0 top-0 grid" initial={false} animate={{ y: `${Number(c) * -10}%` }} transition={turn}>
                      {DIGITS.map((n) => (
                        <span key={n} className="h-lh">
                          {n}
                        </span>
                      ))}
                    </motion.span>
                  </span>
                ) : (
                  c
                )}
              </motion.span>
            );
          })}
        </AnimatePresence>
      </span>
    </>
  );
}
