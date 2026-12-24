/**
 * Depth segmented control. A single raised face follows the checked radio.
 * Its layout belongs to the label, so font changes and narrow columns cannot
 * separate the ends of the indicator. Each group has its own motion identity.
 */
import { motion } from "motion/react";
import type { SegmentedBodyProps } from "@/components/segmented";

/* A held unselected word on a coarse pointer takes the --fg text. */
const PRESS = "pointer-coarse:active:text-fg";

/* A segment's words and its sides. A segment grows with the track when the caller widens it, and its sides stay small so four words still fit at 320px. */
const look = {
  track: "min-h-control-md",
  text: "text-body",
  pad: "min-h-control-md grid-cols-[minmax(0.25rem,0.75rem)_auto_minmax(0.25rem,0.75rem)] sm:grid-cols-[minmax(0.25rem,1.125rem)_auto_minmax(0.25rem,1.125rem)] *:data-words:col-start-2",
};

export function SegmentedFlatBody({ label, name, value, options, disabled, className, select, enter, groupId }: SegmentedBodyProps) {
  return (
    <fieldset data-depth-part="segmented" data-body="flat" disabled={disabled} className={"m-0 w-fit min-w-0 max-w-full border-0 p-0 " + className}>
      <legend className="sr-only">{label}</legend>
      <div className="w-full">
        <div className={"relative isolate flex flex-wrap " + look.track}>
          {options.map((o) => {
            const selected = value === o.value;
            const off = disabled || !!o.disabled;
            return (
              <label
                key={o.value}
                data-chosen={selected ? "" : undefined}
                data-press={off ? "off" : undefined}
                className={
                  /* A long row can wrap and leave one segment as wide as the column, which then gives a quarter as much. */
                  (options.length > 3 ? "matter-press-wide " : "") +
                  "matter-press matter-target relative grid select-none place-items-center before:z-[1] first:before:z-[2] rounded-control font-title " +
                  "[-webkit-tap-highlight-color:transparent] " +
                  "min-w-min flex-auto " + look.pad + " " +
                  look.text +
                  (selected ? " forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]" : "") +
                  (off
                    ? " cursor-not-allowed text-fg-disabled"
                    : " cursor-pointer " + (selected ? "text-fg" : "text-fg-muted hover:text-fg " + PRESS))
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
                <span data-words="" className="matter-trim relative whitespace-nowrap">{o.label}</span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-control peer-focus-visible:outline-(length:--focus-width) peer-focus-visible:-outline-offset-(--focus-width) peer-focus-visible:outline-focus"
                />
              </label>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}
