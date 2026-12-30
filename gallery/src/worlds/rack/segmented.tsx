/**
 * Segmented control, the Rack body (proposals/rack.md): a row of places, and the one you chose is a bright tile. Nothing
 * glides.
 *
 * - The row is --tray with no outline and no rules, square at the control radius. The options sit side by side, each the
 *   width of the widest word.
 * - The chosen option fills with a full-strength tile, a hue for each place in the row, with its word in dark ink at the
 *   semibold weight. Yellow and red are not among them: yellow is the action, red is a failure.
 * - The others are --fg-subtle words on the box, --fg on hover, and a held finger fills them (fg 6%, colour only).
 * - The change is a cut: fill and words change on the instant tier and nothing crosses, grows or bounces.
 * - Disabled options are --fg-disabled; a disabled control lies flat on --surface-2.
 * - Forced colors: a real border on the box, and Highlight with HighlightText for the chosen option.
 */
import type { SegmentedBodyProps } from "@/components/segmented";
import { TILE_ORDER, tileFill } from "@/motion/tiles";

const look = {
  /* On a phone the keys keep one row: the padding tightens, each takes the width of its word, and if they still do not
     fit the row scrolls. Disabled keys take no focus to scroll by, so those stack instead. */
  track: "h-control-md max-sm:auto-cols-auto",
  key: "grid-cols-[minmax(0.25rem,var(--control-pad-md))_auto_minmax(0.25rem,var(--control-pad-md))] text-small *:data-words:col-start-2 max-sm:grid-cols-[0.5rem_auto_0.5rem] max-sm:min-h-control-md",
};

const PRESS = "pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] pointer-coarse:active:text-fg";

/** Rack, the chooser: one grey row, the chosen place a bright tile. */
export function SegmentedRackBody({ label, name, value, options, disabled, className, select }: SegmentedBodyProps) {
  return (
    <fieldset data-body="rack" disabled={disabled} className={"m-0 w-fit min-w-0 max-w-full border-0 p-0 " + className}>
      <legend className="sr-only">{label}</legend>
      <div
        className={
          "relative grid-flow-col auto-cols-fr items-stretch overflow-hidden rounded-control forced-colors:border " +
          (disabled ? "bg-surface-2 max-sm:h-auto max-sm:grid-flow-row " : "bg-tray max-sm:overflow-x-auto ") +
          "grid w-full " +
          look.track
        }
      >
        {options.map((o, i) => {
          const selected = value === o.value;
          const off = disabled || !!o.disabled;
          return (
            <label
              key={o.value}
              style={selected && !off ? { backgroundColor: tileFill(TILE_ORDER[i % TILE_ORDER.length]!) } : undefined}
              className={
                "matter-target relative grid select-none place-items-center font-title [-webkit-tap-highlight-color:transparent] " +
                "transition-colors duration-(--dur-instant) ease-matter " +
                look.key +
                (i > 0 ? " forced-colors:border-l forced-colors:border-l-[CanvasText]" : "") +
                (off
                  ? " cursor-not-allowed text-fg-disabled"
                  : selected
                    ? " cursor-pointer text-[var(--tile-ink)] forced-colors:bg-[Highlight]! forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]"
                    : " cursor-pointer text-fg-subtle hover:text-fg " + PRESS)
              }
            >
              <input
                type="radio"
                className="peer sr-only"
                name={name}
                value={o.value}
                checked={selected}
                disabled={o.disabled}
                onChange={() => select(o.value)}
              />
              <span data-words="" className="matter-trim relative whitespace-nowrap">{o.label}</span>
              <span
                aria-hidden="true"
                className={
                  "pointer-events-none absolute inset-0 peer-focus-visible:outline-(length:--focus-width) " +
                  /* On the tile the ring is its own dark ink, 2px inside the edge, day and night. */
                  (selected && !off
                    ? "peer-focus-visible:-outline-offset-[calc(var(--focus-width)+2px)] peer-focus-visible:outline-[var(--tile-ink)] forced-colors:peer-focus-visible:outline-[HighlightText]"
                    : "peer-focus-visible:-outline-offset-(--focus-width) peer-focus-visible:outline-focus")
                }
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
