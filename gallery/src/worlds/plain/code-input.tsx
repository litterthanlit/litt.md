/**
 * Code input, Plain's body (proposals/plain.md): one short line per digit.
 *
 * - No boxes. A typed digit stands on its line. The line the next digit goes on is 2px --focus, with a still caret on an
 *   empty one. An error turns every line to --danger; disabled dashes them.
 */
import type { CodeInputBodyProps } from "@/components/code-input";

/** Plain: the lines. */
export function CodeInputPlainBody({ length, code, at, focused, disabled, error, selected, verified }: CodeInputBodyProps) {
  return (
    <div aria-hidden="true" data-body="plain" className="flex w-full flex-wrap gap-2">
      {Array.from({ length }, (_, i) => {
        const char = code[i] ?? "";
        const current = focused && !disabled && i === at;
        const line = disabled
          ? "border-b border-dashed border-line-control text-fg-disabled"
          : error
            ? "border-b-2 border-danger text-field-ink"
            : current
              ? "border-b-2 border-focus text-field-ink"
              : "border-b border-line-control text-field-ink";
        return (
          <span key={i} data-current={current || undefined} data-error-cell={error || undefined} className={"matter-rule grid h-8 min-w-7 flex-1 basis-0 place-items-center pointer-coarse:h-control-md text-h3 font-title tabular-nums " + line}>
            {char ? (
              <span
                data-selected={selected || undefined}
                className={
                  "px-1 leading-7 " +
                  /* status-ok: the field's verified state */
                  (verified ? "text-success " : "") +
                  (selected ? "bg-[color-mix(in_oklab,var(--focus-tone)_20%,transparent)] forced-colors:[forced-color-adjust:none] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "")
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
