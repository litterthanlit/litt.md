/**
 * Segmented control, Quiet Flat's body: a grey well (ink at 6%) at the control's 14px corner with a 2px pad, and one white
 * paper key behind the chosen segment: the 0.5px ring and the lit top highlight (.matter-lit-quiet), at a 12px corner
 * (concentric with the pad). The key glides with the layout engine. No blue: selected is paper and ink words, and
 * focus is the 2px outline. Native radios, keys and the disabled fieldset are the contract's (segmented.tsx).
 */
import { motion } from "motion/react";
import type { SegmentedBodyProps, SegmentedSize } from "@/components/segmented";

const sizes: Record<SegmentedSize, { track: string; text: string; pad: string }> = {
  sm: { track: "h-control-sm pointer-coarse:h-control-md", text: "text-small pointer-coarse:text-body", pad: "px-3" },
  md: { track: "h-control-md", text: "text-body", pad: "px-4" },
};

export function SegmentedCalmBody({ legend, showLegend, name, value, options, size, block, disabled, className, select, enter, groupId }: SegmentedBodyProps) {
  const look = sizes[size];
  return (
    <fieldset data-body="calm" disabled={disabled} className={"m-0 min-w-0 border-0 p-0 " + className}>
      <legend className={showLegend ? "mb-2 p-0 text-small font-title text-fg" : "sr-only"}>{legend}</legend>
      <div className={block ? "w-full" : "w-fit"}>
        <div className={"relative isolate flex gap-0.5 rounded-control bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] p-0.5 forced-colors:border " + look.track}>
          {options.map((o) => {
            const selected = value === o.value;
            const off = disabled || !!o.disabled;
            return (
              <label
                key={o.value}
                data-chosen={selected ? "" : undefined}
                className={
                  "matter-target relative grid h-full select-none place-items-center rounded-[calc(var(--radius-control)-2px)] font-title " +
                  "transition-[color,scale] duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent] " +
                  (block ? "min-w-0 flex-1 basis-0 px-2 " : look.pad + " ") +
                  look.text +
                  (selected ? " forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]" : "") +
                  (off
                    ? " cursor-not-allowed text-fg-disabled"
                    : " cursor-pointer active:scale-[var(--press-scale)] " + (selected ? "text-fg" : "text-[color-mix(in_oklab,var(--fg)_74%,transparent)] hover:text-fg pointer-coarse:active:text-fg"))
                }
              >
                {selected && (
                  <motion.span
                    aria-hidden="true"
                    layoutId={groupId + "-selection"}
                    transition={enter}
                    className={"matter-lit-quiet pointer-events-none absolute inset-0 rounded-[calc(var(--radius-control)-2px)] bg-surface-1 forced-colors:hidden " + (off ? "opacity-60" : "")}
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
                  className="pointer-events-none absolute inset-0 rounded-[calc(var(--radius-control)-2px)] peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-focus"
                />
              </label>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}
