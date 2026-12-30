/**
 * Code input, Plain's body (proposals/plain.md): one pale shape per digit.
 *
 * - A typed digit stands on its shape. The one the next digit goes on is a step darker with a still caret, and takes the
 *   --focus ring from the keyboard. An error tints every shape; disabled pales the digits.
 */
import type { CodeInputBodyProps } from "@/components/code-input";

/** Plain: the shapes. */
export function CodeInputPlainBody({ length, code, at, focused, disabled, error, selected, verified }: CodeInputBodyProps) {
  return (
    <div aria-hidden="true" data-body="plain" className="flex w-full flex-wrap gap-2">
      {Array.from({ length }, (_, i) => {
        const char = code[i] ?? "";
        const current = focused && !disabled && i === at;
        const line = disabled
          ? "bg-(--shape) text-fg-disabled"
          : error
            ? "bg-(--shape-wrong) text-field-ink"
            : current
              ? "bg-(--shape-held) text-field-ink outline-(length:--focus-width) outline-offset-(--focus-gap) outline-focus"
              : "bg-(--shape) text-field-ink";
        return (
          <span key={i} data-current={current || undefined} data-error-cell={error || undefined} className={"grid h-14 min-w-9 max-w-14 flex-1 basis-0 place-items-center rounded-control forced-colors:border text-h3 font-title tabular-nums " + line}>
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
