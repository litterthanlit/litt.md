/**
 * Time scrubber, the Device pieces: a ruler cut into the body.
 *
 * - The well (`data-part="well"`) is a groove at the control corner. Ticks the needle has passed are ink, the ones still
 *   to come are grey.
 * - While a hand holds the ruler, the ticks beside the needle stand up, taller the nearer they are, and an orange light
 *   comes on in the floor under the needle (`data-part="light"`). Let go and they lie down.
 * - The ticks and the light change by transform and opacity on the responsive tier; reduced motion does it at once.
 * - The hand, the keys and the ruler's travel are time-scrubber.tsx's.
 */
import { motion, useTransform, type MotionValue } from "motion/react";
import type { RulerLook } from "@/components/time-scrubber";

export const DEVICE_RULER: RulerLook = { track: "h-control-lg", ruler: "inset-y-0", cap: "top-1", flag: null };

/* The ink over the grey ticks, on the part of the ruler that is behind the needle. */
const PASSED = "bg-[repeating-linear-gradient(to_right,var(--fg)_0_1px,transparent_1px_12px)]";

/** One of the ticks beside the needle: it follows the ruler under it and stands by how near the middle it is. */
function Near({ x, k, pitch, held }: { x: MotionValue<number>; k: number; pitch: number; held: boolean }) {
  /* Where the k-th tick from the needle is, in px from the middle. */
  const off = useTransform(x, (v) => (((v % pitch) + pitch) % pitch) + k * pitch);
  const stand = useTransform(off, (d) => 1 + 1.5 * Math.exp(-((d / 30) ** 2)));
  const color = useTransform(off, (d) => (d <= 0.5 ? "var(--fg)" : "var(--notch)"));
  return (
    <motion.span className="absolute top-2 left-0 h-2 w-0.5 -ml-px" style={{ x: off }}>
      <span className={"block size-full origin-top transition-opacity duration-(--dur-responsive) ease-responsive " + (held ? "opacity-100" : "opacity-0")}>
        <motion.span className="block size-full origin-top" style={{ scaleY: stand, backgroundColor: color }} />
      </span>
    </motion.span>
  );
}

/** The passed ticks, the standing ones and the light under the needle. */
export function RulerDevice({ x, pitch, span, held, disabled }: { x: MotionValue<number>; pitch: number; span: number; held: boolean; disabled: boolean }) {
  /* The ink strip is clipped at the needle: it moves with the ruler inside a box that ends in the middle. */
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {!disabled && (
        <>
          <span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden">
            <motion.span className="absolute top-2 left-full h-2" style={{ x }}>
              <span className={"block h-full " + PASSED} style={{ width: span + 1 }} />
            </motion.span>
          </span>
          <span className="absolute inset-y-0 left-1/2">
            {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((k) => (
              <Near key={k} x={x} k={k} pitch={pitch} held={held} />
            ))}
          </span>
          <span
            data-part="light"
            className={
              "absolute bottom-1 left-1/2 h-0.75 w-3.5 -translate-x-1/2 rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] " +
              "transition-opacity duration-(--dur-responsive) ease-responsive forced-colors:bg-[Highlight] " +
              (held ? "opacity-100" : "opacity-0")
            }
          />
        </>
      )}
    </div>
  );
}
