/**
 * Segmented control, Matte's body: a grey well (ink at 6%) at the control's 14px corner with a 2px pad, and one white
 * paper key behind the chosen segment: the 0.5px ring and the lit top highlight (.matter-lit-soft), at a 12px corner
 * (concentric with the pad). By night the key is one flat lighter grey (--matte-chosen-a, -b), since the white key's
 * dark gradient sinks into the track. The key glides with the layout engine. No blue: selected is paper and ink words, and
 * focus is the 2px outline. In a narrow column the space beside the words gives way first; where
 * they still do not fit on one line (large text on a phone) the options wrap onto more, so no word is cut or laid over
 * its neighbour. Native radios, keys and the disabled fieldset are the contract's (segmented.tsx).
 */
import { motion } from "motion/react";
import type { SegmentedBodyProps } from "@/components/segmented";

/* The segment is the control's height less the well's 2px pad, on every line the options wrap onto. */
const look = { track: "min-h-control-md", segment: "min-h-[calc(var(--control-md)-4px)]", text: "text-body", pad: "grid-cols-[minmax(0.25rem,1rem)_auto_minmax(0.25rem,1rem)]" };

export function SegmentedMatteBody({ label, name, value, options, disabled, className, select, enter, groupId }: SegmentedBodyProps) {
  return (
    <fieldset data-body="matte" disabled={disabled} className={"m-0 w-fit min-w-0 max-w-full border-0 p-0 " + className}>
      <legend className="sr-only">{label}</legend>
      <div className="w-full">
        <div className={"relative isolate flex flex-wrap gap-0.5 rounded-control bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] p-0.5 forced-colors:border " + look.track}>
          {options.map((o) => {
            const selected = value === o.value;
            const off = disabled || !!o.disabled;
            return (
              <label
                key={o.value}
                data-chosen={selected ? "" : undefined}
                data-press={off ? "off" : undefined}
                className={
                  "matter-press matter-target relative grid select-none place-items-center before:z-[1] first:before:z-[2] *:data-words:col-start-2 rounded-[calc(var(--radius-control)-2px)] font-title " +
                  "[-webkit-tap-highlight-color:transparent] " +
                  "min-w-min grow basis-[min-content] " + look.segment + " " + look.pad + " " +
                  look.text +
                  (selected ? " forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]" : "") +
                  (off
                    ? " cursor-not-allowed text-fg-disabled"
                    : " cursor-pointer " + (selected ? "text-fg" : "text-[color-mix(in_oklab,var(--fg)_74%,transparent)] hover:text-fg pointer-coarse:active:text-fg"))
                }
              >
                {selected && (
                  <motion.span
                    aria-hidden="true"
                    layoutId={groupId + "-selection"}
                    transition={enter}
                    className={"matter-lit-soft [--matte-key-white-a:var(--matte-chosen-a)] [--matte-key-white-b:var(--matte-chosen-b)] pointer-events-none absolute inset-0 rounded-[calc(var(--radius-control)-2px)] bg-surface-1 forced-colors:hidden " + (off ? "opacity-60" : "")}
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
                  className="pointer-events-none absolute inset-0 rounded-[calc(var(--radius-control)-2px)] peer-focus-visible:outline-(length:--focus-width) peer-focus-visible:-outline-offset-(--focus-width) peer-focus-visible:outline-focus"
                />
              </label>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}
