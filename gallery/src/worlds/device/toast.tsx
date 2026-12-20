/**
 * Toast, Device's body: one strip of smoked glass, the way a recorder's screen says what just happened. The words sit on
 * the LCD in the field's ink at the reading size, one line, with the description beside them in the dim ink. A status is a
 * word on a chip ("Done", "Failed"), never a colour. One key at the right runs the action and one dismisses, both
 * keys that go down 1px as every Device key does. The stack, the clock, the drag and the announcing are toast.tsx's: under
 * a Toaster with `line` this strip is all that shows, and the older toasts wait behind it.
 */
import { motion } from "motion/react";
import { XIcon } from "@/components/icons";
import type { ToastBodyProps, ToastTone } from "@/components/toast";

const WORD: Record<Exclude<ToastTone, "neutral">, string> = { success: "Done", error: "Failed" };

const KEY =
  "matter-target relative grid shrink-0 cursor-pointer place-items-center rounded-control bg-block text-small font-title text-fg shadow-(--key-lift) select-none " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter hover:bg-(--block-hover) " +
  "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus forced-colors:border ";
const WORDS_KEY = KEY + "min-h-9 px-3 pointer-coarse:min-h-control-md";
const ICON_KEY = KEY + "size-9 pointer-coarse:size-control-md";

/** Device's toast: an LCD strip with one line of words, an action key and a dismiss key. */
export function ToastDeviceBody({ rootProps, place, fit, contentRef, wordsRef, showContent, move, tone, title, description, action, onAction, onDismiss }: ToastBodyProps) {
  const { style, ...root } = rootProps;
  return (
    <motion.div
      {...root}
      data-body="device"
      data-depth-part="toast"
      data-tone={tone}
      className={"matter-glass absolute inset-x-0 rounded-surface p-1.5 forced-colors:border " + place}
      style={fit ? { ...style, height: fit } : style}
    >
      <div className={"h-full " + (fit ? "overflow-hidden" : "")}>
        <motion.div ref={contentRef} className="flex min-h-12 items-center gap-2" initial={false} animate={{ opacity: showContent ? 1 : 0, transition: move }}>
          <div data-part="lcd" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-control [background:var(--lcd)] px-3 py-1.5 text-field-ink shadow-(--lcd-edge)">
            {tone !== "neutral" && (
              <span data-part="chip" className="shrink-0 rounded-control bg-chip px-1.5 py-0.5 text-caption font-title text-chip-ink [text-transform:var(--label-case)]">
                {WORD[tone]}
              </span>
            )}
            <div ref={wordsRef} className="min-w-0 flex-1">
              <p className="line-clamp-2 text-small font-title text-field-ink">{title}</p>
              {description && <p className="line-clamp-4 text-caption font-normal text-field-ink-subtle">{description}</p>}
            </div>
          </div>
          {action && (
            <button type="button" data-part="key" onClick={onAction} className={WORDS_KEY}>
              {action.label}
            </button>
          )}
          <button type="button" data-part="key" aria-label="Dismiss notification" onClick={onDismiss} className={ICON_KEY}>
            <XIcon size={14} />
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
