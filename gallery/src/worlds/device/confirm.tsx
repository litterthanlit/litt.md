/**
 * Slide to confirm, the Device body (proposals/worlds.md, Bodies; material.md, 8): a latch key pushed along a well to an
 * end stop, uncovering a light as it goes.
 *
 * - A key (--block, --key-lift: its face, a dark rim and a 2px skirt) in a well (--tray, --tray-shade), the key as tall
 *   as the well less its 2px lip, so its corners are the well's less those 2px and the two stay concentric. The
 *   chevron, or the check once it has latched, is on its face.
 * - The light: an orange line runs along the floor of the well from the start to the middle of the key (`data-part="light"`),
 *   so the key leaves it behind as it is pushed, as the Switch's key does. The words in the well fade before the line
 *   reaches them. Confirmed, the line goes out, and a green lamp stands beside the confirmed words, which say it too.
 * - The hand: press and the key sinks the whole --press-depth (2px) onto its skirt; it keeps that sink while it is
 *   dragged, and follows the finger 1:1 along the well. Confirmed, it stays latched down at the stop, sunk. A disabled
 *   key lies flat with a hairline, and the words stay.
 * - Let go short and the key goes home on the responsive spring (the contract's drive) and takes its line with it.
 *   Reduced motion puts it home at once. Fun mode's throw and pop come through the contract and leave the rest as it is.
 * - Forced colors drops shadows and fills, so the well and the key get real borders and the light is a system highlight.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useTransform } from "motion/react";
import type { ConfirmBodyProps } from "@/components/confirm";
import { StatusIcon } from "@/components/icons";
import { useSound } from "@/motion/sound";

const ring = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/* The key sinks and its shade changes on the instant tier. Its place along the well is the contract's. */
const sink: CSSProperties = {
  transitionProperty: "translate, background-color, box-shadow",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: "var(--ease-out)",
};

const keyBase =
  "relative grid aspect-square h-full shrink-0 touch-none place-items-center rounded-[calc(var(--radius-control)-2px)] [-webkit-tap-highlight-color:transparent] " +
  ring +
  " forced-colors:border";
const keyUp = "cursor-grab bg-block text-fg shadow-(--key-lift) active:translate-y-(--press-sink) active:cursor-grabbing active:shadow-(--block-press)";
const keyLatched = "cursor-default translate-y-(--press-depth) bg-block text-fg shadow-(--block-press)";
const keyDisabled = "cursor-not-allowed bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]";

/* The words run between the key's two ends: the key (the well's height less its 4px lip) and a 2px gap. */
const wordsSize = { md: "inset-x-11.5 pointer-coarse:inset-x-14", lg: "inset-x-14" };

/** Device, the latch key: a key pushed along a well to a stop, leaving its light behind it. */
export function ConfirmDeviceBody({ label, confirmedLabel, done, disabled, size, track, box, progress, glyph, thumb, tail }: ConfirmBodyProps) {
  /* The words are gone before the light reaches them. */
  const words = useTransform(progress, (p) => Math.max(0, 1 - p * 3.2));
  return (
    <div
      ref={box}
      data-body="device"
      data-no-drag=""
      className={"relative isolate flex w-full items-center overflow-hidden rounded-control bg-tray p-0.5 shadow-(--tray-shade) select-none forced-colors:border " + track}
    >
      {/* The light: from the middle of the key at the start to its middle at the stop, so only a scale changes. */}
      <motion.span
        aria-hidden="true"
        data-part="light"
        className={
          "pointer-events-none absolute top-1/2 -z-1 h-1 -translate-y-1/2 origin-left rtl:origin-right rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] transition-opacity duration-(--dur-instant) ease-matter forced-colors:bg-[Highlight] " +
          (size === "lg" ? "inset-x-6.5 " : "inset-x-5.5 pointer-coarse:inset-x-6.5 ") +
          (done || disabled ? "opacity-0" : "")
        }
        style={{ scaleX: progress }}
      />
      <span
        aria-hidden="true"
        className={
          "pointer-events-none absolute inset-y-1.5 flex items-center justify-center px-5 text-caption font-title " +
          wordsSize[size]
        }
      >
        <motion.span className={"flex min-w-0 items-center gap-2 " + (done ? "text-fg" : "text-fg-muted")} style={{ opacity: done ? 1 : words }}>
          {done && <span data-part="light" className="size-1.5 shrink-0 rounded-pill bg-done-mark forced-colors:bg-[Highlight]" />}
          <span className="truncate">{done ? confirmedLabel : label}</span>
        </motion.span>
      </span>
      <motion.button
        {...thumb}
        style={{ ...thumb.style, ...sink }}
        className={keyBase + " " + (disabled ? keyDisabled : done ? keyLatched : keyUp)}
      >
        {glyph}
      </motion.button>
      {tail}
    </div>
  );
}

/** How long the cover stands open when nothing is pressed. */
const OPEN_MS = 4000;
/** A second press sooner than this is the end of a double click, not a yes. */
const GUARD_MS = 350;

/**
 * Two presses, for something that cannot be brought back (`method="cover"`): a red key under a clear cover. The first
 * press lifts the cover and says what the next one does, the second one does it. The cover falls shut by itself, on
 * Escape, and when focus leaves. The key's name says which press this is, so it reads the same without sight.
 */
export function CoverDeviceBody({ label, happened = "Done", onConfirm, disabled = false, className = "" }: { label: string; happened?: string; onConfirm?: () => void; disabled?: boolean; className?: string }) {
  const [is, set] = useState<"shut" | "open" | "done">("shut");
  const since = useRef(0);
  const { play } = useSound();
  useEffect(() => {
    if (is !== "open") return;
    const timer = setTimeout(() => set("shut"), OPEN_MS);
    return () => clearTimeout(timer);
  }, [is]);
  const press = () => {
    if (is === "shut") {
      play("notch");
      since.current = performance.now();
      set("open");
    } else if (is === "open" && performance.now() - since.current > GUARD_MS) {
      play("key-down");
      set("done");
      onConfirm?.();
    }
  };
  const open = is === "open";
  return (
    <div className={"w-full " + className}>
      <button
        type="button"
        data-body="device"
        data-part="well"
        disabled={disabled}
        aria-disabled={is === "done" || undefined}
        aria-label={open ? `${label}, press again to confirm` : is === "done" ? happened : label}
        onClick={press}
        onBlur={() => open && set("shut")}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !open) return;
          e.preventDefault();
          e.stopPropagation();
          set("shut");
        }}
        className={
          "group relative isolate block h-13 w-full rounded-control bg-tray shadow-(--tray-shade) [perspective:22rem] select-none [-webkit-tap-highlight-color:transparent] pointer-coarse:h-14 " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
          (disabled ? "cursor-not-allowed" : is === "done" ? "cursor-default" : "cursor-pointer")
        }
      >
        <span
          data-part="key"
          className={
            "absolute inset-x-1 top-1 bottom-1.5 grid place-items-center rounded-[calc(var(--radius-control)-4px)] px-4 text-body font-title " +
            (disabled
              ? "bg-surface-2 text-fg-subtle"
              : is === "done"
                ? "translate-y-(--press-depth) bg-tray text-fg shadow-(--block-press)"
                : "bg-danger text-danger-fg shadow-(--key-lift) " + (open ? "group-active:translate-y-(--press-depth) group-active:shadow-(--block-press)" : ""))
          }
        >
          <span className="flex min-w-0 items-center gap-2">
            {is === "done" && <StatusIcon status="done" className="shrink-0 text-done-mark" />}
            <span className="truncate">{is === "done" ? happened : open ? "Press again" : label}</span>
          </span>
        </span>
        {is !== "done" && !disabled && (
          <span
            aria-hidden="true"
            className={
              "absolute inset-px origin-top rounded-control border border-[color-mix(in_oklab,white_50%,transparent)] bg-linear-to-b from-[color-mix(in_oklab,white_42%,transparent)] to-[color-mix(in_oklab,white_12%,transparent)] shadow-(--key-lift) " +
              "transition-transform duration-(--dur-responsive) ease-responsive motion-reduce:transition-none forced-colors:hidden " +
              (open ? "[transform:rotateX(112deg)]" : "group-active:[transform:rotateX(14deg)]")
            }
          >
            <span className="absolute bottom-1 left-1/2 h-0.75 w-7 -translate-x-1/2 rounded-pill bg-[color-mix(in_oklab,black_35%,transparent)]" />
          </span>
        )}
      </button>
      <span role="status" className="sr-only">{open ? "Press again to confirm. It closes by itself." : is === "done" ? happened : ""}</span>
    </div>
  );
}
