/**
 * Code input, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): a row of flat square dark cells, the
 * active cell framed by four 8px amber corner brackets.
 *
 * - 44 by 52, 8px apart. Square corners (`rounded-none`), crisp 1px border (`border-line-control`), dark `--block`
 *   fill, a large semibold cream figure.
 * - The cell awaiting the next character lights four 8px amber corner brackets (`text-accent-text`) and shows a still
 *   2px amber caret when empty. Errors switch the cell border to `--danger`.
 * - Disabled lies flat on `--surface-2` with `--line` and `--fg-disabled`. Forced colors keeps borders and Highlight.
 */
import type { CodeInputBodyProps } from "@/components/code-input";

const brackets =
  "pointer-events-none absolute inset-0 bg-no-repeat text-accent-text " +
  "[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-size:8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]";

/** Heat, the cells: flat square dark boxes with four 8px amber corner brackets on the active cell. */
export function CodeInputHeatBody({ length, code, at, focused, disabled, error, selected, verified }: CodeInputBodyProps) {
  return (
    <div aria-hidden="true" data-body="heat" className="flex w-full flex-wrap gap-2">
      {Array.from({ length }, (_, i) => {
        const char = code[i] ?? "";
        const current = focused && !disabled && i === at;
        const look = disabled
          ? "border-line bg-surface-2 text-fg-disabled"
          : error
            ? "border-danger bg-block text-fg"
            : current
              ? "border-line-strong bg-block text-accent-text"
              : "border-line-control bg-block text-fg";
        return (
          <span
            key={i}
            data-current={current || undefined}
            data-error-cell={error || undefined}
            className={
              "matter-edge relative grid h-13 min-w-7 flex-1 basis-0 place-items-center rounded-none border text-h1 font-label tabular-nums " +
              "transition-[border-color,color] duration-(--dur-instant) ease-matter forced-colors:border " +
              (current ? " outline-(length:--focus-width) outline-solid outline-offset-(--focus-gap) outline-focus forced-colors:outline-2 forced-colors:outline-offset-2 forced-colors:outline-[Highlight]" : "") +
              " " +
              look
            }
          >
            {current && <span className={brackets} />}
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
              <span className="h-6 w-0.5 bg-accent-text forced-colors:bg-[CanvasText] forced-colors:[forced-color-adjust:none]" />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}
