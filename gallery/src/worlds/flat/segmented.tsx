/**
 * Depth segmented control. A single raised face follows the checked radio.
 * Its layout belongs to the label, so font changes and narrow columns cannot
 * separate the ends of the indicator. Each group has its own motion identity.
 */
import { motion } from "motion/react";
import type { SegmentedBodyProps, SegmentedSize } from "@/components/segmented";

/* A held unselected word on a coarse pointer takes the --fg text. */
const PRESS = "pointer-coarse:active:text-fg";

/* A segment's words, and its sides: hugging its word, or (a block that fills its row) an even share of the row with a
   small side, so four words still fit at 320px. */
const sizes: Record<SegmentedSize, { track: string; text: string; pad: string }> = {
  sm: { track: "h-control-sm pointer-coarse:h-control-md", text: "text-small pointer-coarse:text-body", pad: "px-3.5" },
  md: { track: "h-control-md", text: "text-body", pad: "px-4.5" },
};

export function SegmentedFlatBody({ legend, showLegend, name, value, options, size, block, disabled, className, select, enter, groupId }: SegmentedBodyProps) {
  const look = sizes[size];
  return (
    <fieldset data-depth-part="segmented" data-body="flat" disabled={disabled} className={"m-0 min-w-0 border-0 p-0 " + className}>
      <legend className={showLegend ? "mb-2 p-0 text-small font-title text-fg" : "sr-only"}>{legend}</legend>
      <div className={block ? "w-full" : "w-fit"}>
        <div className={"relative isolate flex " + look.track}>
          {options.map((o) => {
            const selected = value === o.value;
            const off = disabled || !!o.disabled;
            return (
              <label
                key={o.value}
                data-chosen={selected ? "" : undefined}
                className={
                  "matter-target relative grid h-full select-none place-items-center rounded-control font-title " +
                  "transition-[color,scale] duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent] " +
                  (block ? "min-w-0 flex-1 basis-0 px-2 " : look.pad + " ") +
                  look.text +
                  (selected ? " forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]" : "") +
                  (off
                    ? " cursor-not-allowed text-fg-disabled"
                    : " cursor-pointer active:scale-97 " + (selected ? "text-fg" : "text-fg-muted hover:text-fg " + PRESS))
                }
              >
                {selected && (
                  <motion.span
                    aria-hidden="true"
                    layoutId={groupId + "-selection"}
                    transition={enter}
                    className={"pointer-events-none absolute inset-0 rounded-control forced-colors:hidden " +
                      (off ? "bg-surface-2" : "bg-block")}
                  />
                )}
                <input
                  type="radio"
                  className="peer sr-only"
                  name={name}
                  value={o.value}
                  checked={selected}
                  disabled={o.disabled}
                  onChange={() => {
                    select(o.value);
                  }}
                />
                <span className="matter-trim relative">{o.label}</span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-control peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-focus"
                />
              </label>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}
