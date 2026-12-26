/**
 * Segmented control, the Device body (proposals/worlds.md, Bodies; material.md, 8): a row of keys on one skirt.
 *
 * - One well (--tray, --tray-shade) holds the keys, side by side, each the width of the widest word. In a box too narrow for
 *   that a key keeps its own word whole and the shorter ones give up the room. A key is
 *   --block on --key-lift, its corners the well's less its 2px inset, with 2px of the well left under it for its skirt.
 * - The chosen key stays latched down: sunk the whole --press-depth (2px) onto the skirt, so its skirt is gone, its
 *   face a step darker (--block mixed 55% toward --tray) and inset-shaded with --tray-shade, the well's own cut, its lamp lit in --fg.
 *   The others stand up on --key-lift, whose skirt is the 2px of well left under each key, their lamp a dim ring. A press on a standing key sinks it too, and choosing it
 *   lets the last one up. The word stays, so a lamp never says the state alone.
 * - Nothing glides. A key takes Device's press from tokens.css: it drops a step and comes back in two. Reduced motion
 *   leaves the change of face alone.
 * - Words are in the mono at the title weight (font-field). Forced colors gives the well and every key real borders,
 *   the lit lamp is a system highlight and the dim one an outline.
 */
import type { SegmentedBodyProps } from "@/components/segmented";
import { useSound } from "@/motion/sound";

const look = {
  /* Where the words do not fit on one line (a phone), the keys wrap onto more, each on its own skirt. */
  track: "h-control-md max-sm:flex max-sm:h-auto max-sm:flex-wrap max-sm:gap-y-0.5",
  /* The side room is in px, so larger text gets the room and not the gaps. */
  key: "px-[12px] text-small whitespace-nowrap max-sm:px-[6px]",
  bay: "max-sm:min-h-[calc(var(--control-md)-4px)] max-sm:min-w-min max-sm:grow",
};

/* A long row (more names than one line can hold) stands in rows of four, two on a phone, so no name is ever cut into the next. */
const long = {
  track: "grid-flow-row! h-auto grid-cols-4 gap-y-0.5 max-sm:grid-cols-2",
  key: "px-3 text-small whitespace-nowrap",
  bay: "min-h-[calc(var(--control-md)-4px)] min-w-0",
};

/** Device, the keys: a row of keys in one well, the chosen one latched down with its lamp lit. */
export function SegmentedDeviceBody({ label, name, value, options, disabled, className, select }: SegmentedBodyProps) {
  const { play } = useSound();
  const fit = options.length > 6 ? long : look;
  return (
    <fieldset data-body="device" disabled={disabled} className={"m-0 w-fit min-w-0 max-w-full border-0 p-0 " + className}>
      <legend className="sr-only">{label}</legend>
      <div
        className={
          "relative grid-flow-col auto-cols-[minmax(min-content,1fr)] items-stretch overflow-hidden rounded-control bg-tray p-0.5 shadow-(--tray-shade) forced-colors:border forced-colors:p-px " +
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
                  "matter-press relative mb-0.5 flex items-center justify-center gap-1.5 rounded-[calc(var(--radius-control)-2px)] font-title forced-colors:border " +
                  fit.key +
                  (off
                    ? " bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]"
                    : selected
                      ? " bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] text-fg shadow-(--tray-shade) translate-y-(--press-depth)"
                      : " bg-block text-fg-subtle shadow-(--key-lift) hover:text-fg group-active/key:text-fg group-active/key:shadow-(--block-press) group-active/key:translate-y-(--press-sink)")
                }
              >
                <span
                  aria-hidden="true"
                  className={
                    "size-1.5 shrink-0 rounded-pill " +
                    (selected && !off
                      ? "bg-fg shadow-[0_0_6px_var(--fg)] forced-colors:bg-[Highlight]"
                      : "shadow-[inset_0_0_0_1px_var(--fg-disabled)] forced-colors:border")
                  }
                />
                <span className="matter-trim">{o.label}</span>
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
