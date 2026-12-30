/**
 * File drop, the Device bodies: a slot in the body, and rows on a hairline.
 *
 * - The sentence stands on the body over a slot (`data-part="slot"`: --slot, --slot-shade). No box is drawn: the whole
 *   area still takes a drop and a click. When a file is dragged near, the slot opens to twice its height and an orange
 *   light comes on along its floor (`data-part="light"`). What was taken, dropped or chosen, goes down into it as a
 *   key with its name (`data-part="key"`), and the slot closes again.
 * - The key drops to the mouth, waits a moment, then goes in.
 * - The slot only moves by transform, and reduced motion opens it at once and skips the key going in.
 * - Disabled has no slot light and its slot is a hairline. Forced colors gives the slot a border, in Highlight while a
 *   file is over it.
 * - The upload line in a row is ink: Device draws no data hues. The contract is file-drop.tsx's.
 */
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { FileDropBodyProps, FileRowBodyProps } from "@/components/file-drop";
import { useMotionDial, useTransition } from "@/motion";
import { useSound } from "@/motion/sound";

/** Device: the sentence over a slot that opens for a file and takes it in. */
export function FileDropDeviceBody({ area, dragging, disabled, taken, children }: FileDropBodyProps) {
  const { play } = useSound();
  const go = useTransition("responsive");
  const still = useMotionDial().reduced;
  /* The batch on its way in. */
  const [going, setGoing] = useState<number | null>(null);
  const [falling, setFalling] = useState(false);
  useEffect(() => {
    if (going === null) return setFalling(false);
    const beat = window.setTimeout(() => setFalling(true), 480);
    return () => window.clearTimeout(beat);
  }, [going]);
  const batch = taken?.batch;
  useEffect(() => {
    if (batch === undefined) return;
    play("switch");
    if (!still) setGoing(batch);
  }, [batch, still, play]);
  const open = dragging || going !== null;

  return (
    <div
      {...area}
      data-body="device"
      data-over={dragging || undefined}
      className={"grid min-w-0 gap-3 rounded-control px-4 pt-5 pb-3 text-center " + (disabled ? "cursor-not-allowed" : "cursor-pointer")}
    >
      {/* The mouth: the words, and the key on its way down, cut off at the slot's lip. */}
      <div className="relative -mb-3 overflow-hidden pb-3">
        <div className={"grid justify-items-center gap-1 " + (going !== null ? "opacity-0" : "opacity-100 transition-opacity duration-(--dur-responsive) ease-responsive")}>{children}</div>
        {going !== null && taken && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
            <motion.span
              key={going}
              data-part="key"
              className="max-w-full truncate rounded-[calc(var(--radius-control)-2px)] bg-block px-4 py-2 text-small font-title text-fg shadow-(--key-lift) forced-colors:border"
              initial={{ y: "-60%", opacity: 0 }}
              animate={{ y: falling ? "190%" : "0%", opacity: 1 }}
              transition={go}
              onAnimationComplete={() => falling && setGoing(null)}
            >
              {taken.count > 1 ? `${taken.count} files` : taken.name}
            </motion.span>
          </span>
        )}
      </div>
      <span
        aria-hidden="true"
        data-part="slot"
        className={
          "relative block h-4 w-full transition-transform duration-(--dur-responsive) ease-responsive " + (open ? "scale-y-100" : "scale-y-50")
        }
      >
        <span
          className={
            "absolute inset-0 rounded-pill forced-colors:border " +
            (disabled ? "shadow-[inset_0_0_0_1px_var(--line)]" : "bg-slot shadow-(--slot-shade)") +
            (dragging ? " forced-colors:border-[Highlight]" : "")
          }
        />
        {!disabled && (
          <span
            data-part="light"
            className={
              "absolute inset-x-2 bottom-1 h-1 rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.6em_var(--accent)] " +
              "transition-opacity duration-(--dur-responsive) ease-responsive forced-colors:bg-[Highlight] " +
              (open ? "opacity-100" : "opacity-0")
            }
          />
        )}
      </span>
    </div>
  );
}

/** Device: a row on a hairline, its upload line in ink. */
export function FileRowDeviceBody({ className, children }: FileRowBodyProps) {
  return (
    <li data-body="device" className={className + " border-b border-line [&_[data-line]]:bg-fg"}>
      {children}
    </li>
  );
}
