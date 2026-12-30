/**
 * Segmented control, the Device body (proposals/worlds.md, Bodies; material.md, 8): separate keys in one well, like the
 * station buttons on a car radio.
 *
 * - One well (--tray, --tray-shade) holds the keys with 4px between them, each as wide as the widest word. In a box too
 *   narrow for that a key keeps its own word whole and the shorter ones give up the room. A key is --block on --key-lift,
 *   its corners the well's less its 2px inset, with 2px of the well left under it for its skirt.
 * - The chosen key stays latched down: sunk the whole --press-depth (2px), its face a step darker (--block mixed toward
 *   --tray), with a short ink bar under its word. The others stand up in grey ink with no mark. The sink, the ink and the
 *   bar say it together, and the input says it to a screen reader.
 * - Nothing glides. Pressing a key latches it, and the last one springs up past its rest and settles (--dur-back and
 *   --ease-back, set here). Reduced motion leaves the change of face alone.
 * - Forced colors gives the well and every key real borders, and the bar is a system highlight.
 */
import type { SegmentedBodyProps } from "@/components/segmented";
import { useSound } from "@/motion/sound";

const look = {
  /* Where the words do not fit on one line (a phone), the keys wrap onto more, each on its own skirt. */
  track: "h-control-md max-sm:flex max-sm:h-auto max-sm:flex-wrap max-sm:gap-y-1",
  /* The side room is in px, so larger text gets the room and not the gaps. */
  key: "px-[16px] text-small whitespace-nowrap max-sm:px-[8px]",
  bay: "max-sm:min-h-[calc(var(--control-md)-4px)] max-sm:min-w-min max-sm:grow",
};

/* A long row (more names than one line can hold) stands in rows of four, two on a phone, so no name is ever cut into the next. */
const long = {
  track: "grid-flow-row! h-auto grid-cols-4 gap-y-1 max-sm:grid-cols-2",
  key: "px-3 text-small whitespace-nowrap",
  bay: "min-h-[calc(var(--control-md)-4px)] min-w-0",
};

/** Device, the keys: a row of keys in one well, the chosen one latched down with a bar under its word. */
export function SegmentedDeviceBody({ label, name, value, options, disabled, className, select }: SegmentedBodyProps) {
  const { play } = useSound();
  const fit = options.length > 6 ? long : look;
  return (
    <fieldset data-body="device" disabled={disabled} className={"m-0 w-fit min-w-0 max-w-full border-0 p-0 " + className}>
      <legend className="sr-only">{label}</legend>
      <div
        className={
          "relative grid-flow-col gap-1 auto-cols-[minmax(min-content,1fr)] items-stretch overflow-hidden rounded-control bg-tray p-0.5 shadow-(--tray-shade) forced-colors:border forced-colors:p-px " +
          "grid w-full " +
          fit.track
        }
      >
        {options.map((o) => {
          const selected = value === o.value;
          const off = disabled || !!o.disabled;
          return (
            <label
              key={o.value}
              className={
                "group/key matter-target relative grid select-none [-webkit-tap-highlight-color:transparent] " +
                fit.bay + " " +
                (off ? "cursor-not-allowed" : "cursor-pointer")
              }
            >
              <input
                type="radio"
                className="peer sr-only"
                name={name}
                value={o.value}
                checked={selected}
                disabled={o.disabled}
                onChange={() => {
                  play("switch");
                  select(o.value);
                }}
              />
              <span
                data-press={off ? "off" : undefined}
                className={
                  "matter-press relative mb-0.5 flex items-center justify-center motion-safe:[--dur-back:260ms] motion-safe:[--ease-back:cubic-bezier(0.3,1.6,0.5,1)] rounded-[calc(var(--radius-control)-2px)] font-title forced-colors:border " +
                  fit.key +
                  (off
                    ? " bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]"
                    : selected
                      ? " bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] text-fg shadow-(--block-press) translate-y-(--press-depth)"
                      : " bg-block text-fg-subtle shadow-(--key-lift) hover:text-fg group-active/key:text-fg group-active/key:shadow-(--block-press) group-active/key:translate-y-(--press-sink)")
                }
              >
                <span className="matter-trim">{o.label}</span>
                <span
                  aria-hidden="true"
                  className={
                    "absolute bottom-1 left-1/2 h-0.5 w-3.5 -translate-x-1/2 rounded-pill bg-fg transition-[opacity,scale] duration-(--dur-responsive) ease-responsive forced-colors:bg-[Highlight] " +
                    (selected && !off ? "" : "scale-x-0 opacity-0")
                  }
                />
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[calc(var(--radius-control)-2px)] peer-focus-visible:outline-(length:--focus-width) peer-focus-visible:-outline-offset-(--focus-width) peer-focus-visible:outline-focus"
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
