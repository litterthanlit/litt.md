/**
 * Progress: how far along something is that is happening now, such as an upload, an import or a build
 * (taste/anatomies.md, "Progress"). A Meter shows a quantity against a limit and stands still; Progress moves while the
 * work goes on, then says Done and leaves.
 *
 * - Anatomy: the loud thing is how far, in words or a percent at the end of the label's line, in ink and tabular
 *   figures ("3.2 of 8 MB", or "40%"). The label that names the work is grey at the small size. Under them is one thin
 *   data mark, 6px at the control radius, in the data colour (the ink in Rack, where one series is never blue): the floor is a slot and the done part is a full-width band
 *   scaled from the left, so only a transform changes (the instant tier, which keeps up with a value that updates
 *   often). Its end is square: a radius would squash with the scale. Never the accent.
 * - Not known yet: leave `value` out and the bar moves, a short band travelling along the floor, while the label says
 *   what is happening ("Preparing export"). There is no spinner as well, and no reading until there is a number.
 *   The band goes back and forth along the floor on the responsive spring. Under reduced motion it stands still at the start.
 * - Done: when `value` reaches `max` the reading says "Done" in words, then the row goes, a moment later, by fading
 *   away. It never rests at 100%. A value that falls below `max` again brings the row back.
 * - There is no failed state here: say a failure where it happened (a Toast, or the row's own error text), because
 *   Progress is what is still going.
 * - Rest: nothing, until work starts.
 * - Forced colors drops the walls and the floor, so the slot gets a real border and the fill takes CanvasText.
 * - Device (worlds/device/progress.tsx): the same work as one thin tape with a red head, or, `large`, as tape between
 *   two reels in a window. It takes the same props and leaves the same way.
 * - Accessibility: role="progressbar", named by the label, with aria-valuenow while the value is known and the reading
 *   as aria-valuetext. The end is said once in a polite status ("Importing pages: done."), so a long wait need not be
 *   watched, and it stays mounted after the row has left.
 */
import { Children, isValidElement, useEffect, useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { byWorld, useMaterial, useMotionDial, useTransition } from "@/motion";
import { ProgressDeviceBody } from "@/worlds/device/progress";
import { progressRackRail } from "@/worlds/rack/progress";
import { ProgressHeatBody } from "@/worlds/heat/progress";

export type ProgressProps = {
  /** What is in progress, in words that say what is happening: "Uploading brief.pdf", "Preparing export". It is also the bar's name. */
  label: ReactNode;
  /** How far along it is, from 0 to max. Leave it out while that is not known yet: the bar moves and the label says what is going on. At max it says Done and the row leaves. */
  value?: number;
  /** The value that means finished. */
  max?: number;
  /** The reading at the end of the label's line, and what a screen reader hears: `(v, max) => \`${v} of ${max} MB\``. Default: the percent. */
  format?: (value: number, max: number) => string;
  /** Extra classes for the row, such as a width. */
  className?: string;
  /** For the one piece of work a screen is about: Device draws its two tape reels instead of the thin tape. Other worlds draw the same bar. */
  large?: boolean;
};

/** What a body draws: the contract resolves the value, the reading and the end once. */
export type ProgressBodyProps = {
  label: ReactNode;
  /** The bar's own range. */
  max: number;
  /** How far along, 0 to 1. */
  share: number;
  /** A number is known: aria-valuenow is set and the bar fills. Otherwise the bar moves. */
  known: boolean;
  /** The reading in words or figures: the percent, the formatted value, or "Done". Empty while unknown. */
  reading: string;
  done: boolean;
  large?: boolean;
};

/**
 * A label whose visible words are `what` and whose name also carries `name`, which is hidden from sight: a row that
 * already shows the file's name above its bar says only "Uploading", and the bar is still named "Uploading brief.pdf".
 */
export function named(what: string, name: string): ReactNode {
  return (
    <>
      {what}
      <span className="sr-only"> {name}</span>
    </>
  );
}

/** The words a label holds, so the end can be said with its name whatever the label is made of. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return Children.toArray(node).map(textOf).join("");
}

/** How long Done stays before the row goes, in ms: long enough to read, short enough not to rest. */
const DONE_MS = 1400;

/** How far along the work is: a thin bar that fills as the value grows or moves while it is not known, then Done in words and the row goes. */
export function Progress({ label, value, max = 100, format, className = "", large }: ProgressProps) {
  const Body = byWorld(useMaterial(), { press: ProgressBarBody, device: ProgressDeviceBody, heat: ProgressHeatBody });
  const exit = useTransition("responsive");
  const known = value !== undefined;
  const share = known && max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const done = known && value >= max;
  const reading = done ? "Done" : known ? (format ? format(value, max) : `${Math.round(share * 100)}%`) : "";

  /* Done is shown for a beat, then the row leaves. A value that falls back below max brings it back. */
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!done) {
      setGone(false);
      return;
    }
    const t = window.setTimeout(() => setGone(true), DONE_MS);
    return () => window.clearTimeout(t);
  }, [done]);

  return (
    <div className={"min-w-0 " + className}>
      <AnimatePresence initial={false}>
        {!gone && (
          <motion.div
            key="row"
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: exit }}
          >
            <Body label={label} max={max} share={share} known={known} reading={reading} done={done} large={large} />
          </motion.div>
        )}
      </AnimatePresence>
      {/* The end is said once, so nobody has to watch the bar. Kept mounted, so the change is announced, and after the row has left. */}
      <span role="status" className="sr-only">
        {done ? `${textOf(label) ? `${textOf(label)}: ` : ""}done.` : ""}
      </span>
    </div>
  );
}

function ProgressBarBody({ label, max, share, known, reading }: ProgressBodyProps) {
  const labelId = useId();
  const { reduced } = useMotionDial();
  const sweep = useTransition("responsive");
  const material = useMaterial();
  const isDepth = material === "flat";
  const rail = byWorld<{ track: string; fill: string } | null>(material, { press: null, rack: progressRackRail });
  const slot = isDepth ? "bg-(--flat-track)" : "bg-slot";
  /* One series is the data colour, and grey in Rack, where yellow leads and blue would read as the accent (SKILL.md, Rack yellow). */
  const fill = rail ? rail.fill : "bg-data-blue";

  return (
    <div data-body={material} className="grid min-w-0 grid-cols-1 gap-2 pt-px pb-px">
      <div className="flex items-baseline justify-between gap-4">
        <span id={labelId} className="min-w-0 truncate text-small text-fg-subtle">
          {label}
        </span>
        {reading && <span className={"shrink-0 text-small font-title tabular-nums text-fg"}>{reading}</span>}
      </div>
      <div
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={known ? Math.round(share * max) : undefined}
        aria-valuetext={reading || undefined}
        className={"relative overflow-hidden forced-colors:border " + (rail ? rail.track : "h-1.5 rounded-control " + slot)}
      >
        {known ? (
          /* A full-width band scaled from the left: only a transform changes as the value grows. */
          <div
            data-progress-fill=""
            className={"h-full w-full origin-left transition-[transform] duration-(--dur-instant) ease-matter forced-colors:bg-[CanvasText]! " + fill}
            /* Rack slides the band in, so its end line keeps its 2px. */
            style={{ transform: rail ? `translateX(${(share - 1) * 100}%)` : `scaleX(${share})` }}
          />
        ) : (
          /* Not known yet: a short band travels the floor. Standing at the start under reduced motion. */
          <motion.div
            data-progress-fill=""
            className={"h-full w-[35%] forced-colors:bg-[CanvasText]! " + fill}
            initial={false}
            animate={reduced ? { x: "0%" } : { x: ["0%", "185%"] }}
            transition={reduced ? sweep : { ...sweep, repeat: Infinity, repeatType: "reverse" }} /* matter-allow: anatomies.md, Progress: with no number the bar moves while the work runs, and it ends when value arrives */
          />
        )}
        {!isDepth && <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-control in-[[data-material=rack]]:rounded-none shadow-(--slot-shade) in-[[data-material=matte]]:shadow-none" />}
      </div>
    </div>
  );
}
