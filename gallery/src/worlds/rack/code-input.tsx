/**
 * Code input, the Rack body (proposals/rack.md): one square cell per digit, each a light box in the control line,
 * as an instrument's row of value boxes.
 *
 * - Each cell is a light box (--cut) in a 1px control line (--line-control), square at the control radius, with no shade
 *   and no plate under them: 44 by 52, 8px of the panel between cells. A typed digit is --field-ink, large and
 *   semibold in tabular figures.
 * - The cell the next character goes into is outlined in the ink: a 2px line in --focus, and an empty one shows a still
 *   1px caret. An error turns every cell's line to --danger (the current one keeps the focus ring as well). Lines change
 *   on the instant tier and nothing moves or blinks.
 * - Disabled lies flat: --surface-2 with the plain --line hairline and --fg-disabled digits.
 * - Forced colors drops shadows, so each cell gets a real border and the current one an outline.
 */
import type { CodeInputBodyProps } from "@/components/code-input";

/** Rack, the cells: a light box in a line each, the current one outlined in the ink. */
export function CodeInputRackBody({ length, code, at, focused, disabled, error, selected, verified }: CodeInputBodyProps) {
  return (
    <div aria-hidden="true" data-body="rack" className="flex w-full flex-wrap gap-2">
      {Array.from({ length }, (_, i) => {
        const char = code[i] ?? "";
        const current = focused && !disabled && i === at;
        const look = disabled
          ? "bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]"
          : error
            ? current
              ? "bg-cut text-field-ink shadow-[inset_0_0_0_1px_var(--danger),var(--focus-ring)]"
              : "bg-cut text-field-ink shadow-[inset_0_0_0_1px_var(--danger)]"
            : current
              ? "bg-cut text-field-ink shadow-[inset_0_0_0_2px_var(--focus)]"
              : "bg-cut text-field-ink shadow-[inset_0_0_0_1px_var(--field-line)]";
        return (
          <span
            key={i}
            data-current={current || undefined}
            data-error-cell={error || undefined}
            className={
              "matter-edge grid h-13 min-w-7 flex-1 basis-0 place-items-center rounded-control text-h1 font-label tabular-nums " +
              "transition-[box-shadow] duration-(--dur-instant) ease-matter forced-colors:border " +
              (current ? " forced-colors:outline-2 forced-colors:outline-offset-2 forced-colors:outline-[Highlight]" : "") +
              " " +
              look
            }
          >
            {char ? (
              <span
                data-selected={selected || undefined}
                className={
                  "px-1 leading-7 " +
                  /* status-ok: the field's verified state */
                  (verified ? "text-success " : "") +
                  (selected ? "bg-[color-mix(in_oklab,var(--focus-tone)_24%,transparent)] forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "")
                }
              >
                {char}
              </span>
            ) : current ? (
              <span className="h-6 w-px bg-field-ink forced-colors:bg-[CanvasText] forced-colors:[forced-color-adjust:none]" />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}
