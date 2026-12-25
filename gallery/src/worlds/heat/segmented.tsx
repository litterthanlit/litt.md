/**
 * Segmented control, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): a flat row of square cells in a
 * 1px outline, the chosen cell lit in `--block` with four 8px amber corner brackets and `‹ label ›` chevrons.
 *
 * - Square corners (`rounded-none`), zero cast, zero sink, instant cut.
 * - Unselected cells sit flat on `--canvas` with quiet ink; the chosen cell takes `--block`, `--accent-text` and four
 *   8px corner brackets (never an accent background fill, R6).
 * - Forced colors gives the strip and each cell real borders, and Highlight with HighlightText on the chosen cell.
 * - The contract (props, the radios, the arrow keys) is segmented.tsx's.
 */
import type { SegmentedBodyProps } from "@/components/segmented";

const look = {
  /* Where the words do not fit on one line (a phone), the cells wrap, each row under its own rule. */
  /* Equal cells, except where the chosen one's chevrons need more than its share: a cell is never cut. */
  track: "h-control-md auto-cols-[minmax(max-content,1fr)] max-sm:flex max-sm:h-auto max-sm:flex-wrap",
  cell: "px-control-pad-md text-small max-sm:px-1.5",
  bay: "max-sm:-mt-px max-sm:min-h-control-md max-sm:min-w-min max-sm:grow max-sm:border-t",
};

/* Four 8px corner marks on the chosen cell, in amber (--accent-text). */
const brackets =
  "pointer-events-none absolute inset-0 bg-no-repeat text-accent-text " +
  "[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-size:8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]";

/** Heat's body: flat square cells divided by 1px rules, the chosen cell framed in amber corner brackets. */
export function SegmentedHeatBody({ label, name, value, options, disabled, className, select }: SegmentedBodyProps) {
  return (
    <fieldset data-body="heat" disabled={disabled} className={"m-0 w-fit min-w-0 max-w-full border-0 p-0 " + className}>
      <legend className="sr-only">{label}</legend>
      <div
        className={
          "relative grid-flow-col items-stretch rounded-none border border-line bg-canvas forced-colors:border " +
          "grid w-full " +
          look.track
        }
      >
        {options.map((o) => {
          const selected = value === o.value;
          const off = disabled || !!o.disabled;
          return (
            <label
              key={o.value}
              data-chosen={selected ? "" : undefined}
              className={
                "matter-target relative grid select-none border-l border-line first:border-l-0 [-webkit-tap-highlight-color:transparent] " +
                look.bay + " " +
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
                onChange={() => select(o.value)}
              />
              <span
                className={
                  "relative flex items-center justify-center gap-1.5 font-title whitespace-nowrap " +
                  "transition-colors duration-(--dur-instant) ease-matter " +
                  look.cell +
                  (off
                    ? " bg-surface-2 text-fg-disabled"
                    : selected
                      ? " bg-block text-accent-text forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]"
                      : " bg-canvas text-fg-muted hover:bg-surface-1 hover:text-fg")
                }
              >
                {selected && !off && <span aria-hidden="true" className={brackets} />}
                {selected && !off && <span aria-hidden="true">‹</span>}
                <span className="matter-trim">{o.label}</span>
                {selected && !off && <span aria-hidden="true">›</span>}
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 peer-focus-visible:outline-(length:--focus-width) peer-focus-visible:-outline-offset-(--focus-width) peer-focus-visible:outline-focus"
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
