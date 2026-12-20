/**
 * Segmented control, Matte's body: a grey well (ink at 6%) at the control's 14px corner with a 2px pad, and one white
 * paper key behind the chosen segment: the 0.5px ring and the lit top highlight (.matter-lit-soft), at a 12px corner
 * (concentric with the pad). The key glides with the layout engine. No blue: selected is paper and ink words, and
 * focus is the 2px outline. Native radios, keys and the disabled fieldset are the contract's (segmented.tsx).
 */
import { motion } from "motion/react";
import type { SegmentedBodyProps } from "@/components/segmented";

const look = { track: "h-control-md", text: "text-body", pad: "px-4" };

export function SegmentedMatteBody({ label, name, value, options, disabled, className, select, enter, groupId }: SegmentedBodyProps) {
  return (
    <fieldset data-body="matte" disabled={disabled} className={"m-0 w-fit min-w-0 max-w-full border-0 p-0 " + className}>
      <legend className="sr-only">{label}</legend>
      <div className="w-full">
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
                  "min-w-0 flex-auto " + look.pad + " " +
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
                    className={"matter-lit-soft pointer-events-none absolute inset-0 rounded-[calc(var(--radius-control)-2px)] bg-surface-1 forced-colors:hidden " + (off ? "opacity-60" : "")}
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
