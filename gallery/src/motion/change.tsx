/**
 * Change: how a word or a number becomes the next one. Matte's parts use it for the one moment each of them has.
 *
 * - `Roll` changes words in place: the old ones leave upward and the new ones come from under the line.
 * - `RollingNumber` turns each digit on a wheel of its own, so a figure is seen going up or down to its new value.
 * - `useChange` is the transition both take: a tier's own, or none after a key, because a key's change is drawn at once.
 *
 * Reduced motion shows the new words and digits at once. A screen reader hears only the new ones, once.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { animate, AnimatePresence, motion, useIsPresent, useMotionValue, useTransform, type Transition } from "motion/react";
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

/* The 0 stands at both ends, so a wheel that passes 9 goes on to 0 with no jump. */
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const wrap = (n: number) => ((n % 10) + 10) % 10;

/** One digit's wheel. Counting up it turns forward, through 9 to 0, as a mechanical counter does, and back when it counts down. */
function Wheel({ digit, up, turn }: { digit: number; up: boolean; turn: Transition }) {
  const at = useMotionValue(digit);
  const goal = useRef(digit);
  const y = useTransform(at, (n) => `${(wrap(n) * -100) / DIGITS.length}%`);
  const settings = useRef({ up, turn });
  useLayoutEffect(() => {
    settings.current = { up, turn };
  });
  useLayoutEffect(() => {
    const now = settings.current;
    const step = wrap(digit - goal.current);
    if (step === 0) return;
    goal.current += now.up ? step : step - 10;
    const run = animate(at, goal.current, now.turn);
    return () => run.stop();
  }, [digit, at]);
  return (
    <span className="relative inline-block h-lh overflow-hidden align-bottom mask-[linear-gradient(transparent,#000_16%,#000_84%,transparent)] forced-colors:mask-none">
      <span className="invisible">0</span>
      <motion.span className="absolute inset-x-0 top-0 grid" style={{ y }}>
        {DIGITS.map((n, i) => (
          <span key={i} className="h-lh">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

const amountOf = (value: string) => Number(value.replace(/[^\d.]/g, "")) || 0;

/**
 * A number whose digits turn to their new value: "$1,284", "94%". `said` is what a screen reader hears when it is not
 * the same, such as the total while the figure is still adding up to it.
 */
export function RollingNumber({ value, said = value }: { value: string; said?: string }) {
  const turn = useChange("expressive");
  const swap = useChange("responsive");
  const chars = [...value];
  const [seen, setSeen] = useState({ value, up: true });
  if (seen.value !== value) setSeen({ value, up: amountOf(value) >= amountOf(seen.value) });
  const up = seen.value === value ? seen.up : amountOf(value) >= amountOf(seen.value);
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
                  <Wheel digit={Number(c)} up={up} turn={turn} />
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
