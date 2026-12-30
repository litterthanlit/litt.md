/**
 * Code input, the Rack body (proposals/rack.md): one square place per digit, and each digit lands as a bright tile.
 *
 * - A place is a square of --slot. A typed digit fills it with a full-strength tile, a hue for each place, with the digit
 *   in dark ink, large and semibold in tabular figures.
 * - The place the next character goes into has a bold ink line inside it, and an empty one shows a still caret.
 * - A code that isn't right turns every tile red; one that is turns them green and closes them up into one block. The
 *   words under the field say both.
 * - Disabled lies flat: --surface-2 with --fg-disabled digits.
 * - Forced colors gives each place a real border and the current one an outline.
 */
import type { CodeInputBodyProps } from "@/components/code-input";
import { TILE_ORDER, tileFill } from "@/motion/tiles";

/** Rack: a square for each digit, a bright tile once it is typed. */
export function CodeInputRackBody({ length, code, at, focused, disabled, error, selected, verified }: CodeInputBodyProps) {
  return (
    <div
      aria-hidden="true"
      data-body="rack"
      className={"flex w-full flex-wrap transition-[gap] duration-200 ease-[steps(4,end)] motion-reduce:transition-none " + (verified ? "gap-0" : "gap-1")}
    >
      {Array.from({ length }, (_, i) => {
        const char = code[i] ?? "";
        const current = focused && !disabled && i === at;
        const tile = char && !disabled ? tileFill(error ? "red" : verified ? "green" : TILE_ORDER[i % TILE_ORDER.length]!) : undefined;
        return (
          <span
            key={i}
            data-current={current || undefined}
            data-error-cell={error || undefined}
            style={{ backgroundColor: tile }}
            className={
              "grid aspect-square max-h-16 min-w-7 flex-1 basis-0 place-items-center text-h1 font-title tabular-nums forced-colors:border " +
              (disabled ? "bg-surface-2 text-fg-disabled" : "bg-slot text-[var(--tile-ink)]") +
              (current ? " shadow-[inset_0_0_0_3px_var(--focus)] forced-colors:outline-2 forced-colors:outline-offset-2 forced-colors:outline-[Highlight]" : error && !char ? " shadow-[inset_0_0_0_2px_var(--danger)]" : "")
            }
          >
            {char ? (
              <span
                data-selected={selected || undefined}
                className={
                  "px-1 leading-7 " +
                  (selected ? "bg-[var(--tile-ink)] text-[var(--tile-pale)] forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "")
                }
              >
                {char}
              </span>
            ) : current ? (
              <span className="h-6 w-0.5 bg-fg forced-colors:bg-[CanvasText] forced-colors:[forced-color-adjust:none]" />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}
