/**
 * TokenInput, Plain's body (proposals/plain.md): the names are words on Input's line, each with its cross beside it.
 *
 * - No box round the field or the names. The line is 2px --focus while the text has focus and --danger when a name is
 *   wrong; disabled dashes it.
 * - The contract (the Tags, the keys, the fold, the hint line) is token-input.tsx's.
 */
import type { TokenFieldBodyProps } from "@/components/token-input";

const box =
  "relative flex min-h-control-md w-full min-w-0 cursor-text py-[7px] font-field font-normal text-body text-field-ink " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "bg-[linear-gradient(var(--rule),var(--rule))] bg-[length:100%_var(--rule-w)] bg-bottom bg-no-repeat [--rule:var(--line-control)] [--rule-w:1px] " +
  "has-[input:focus-visible]:[--rule:var(--focus)] has-[input:focus-visible]:[--rule-w:2px] " +
  "data-[invalid]:[--rule:var(--danger)] data-[invalid]:[--rule-w:2px] " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:text-fg-disabled data-[disabled]:[--rule:var(--line)] forced-colors:border-b " +
  /* The names part by space alone, and the typed text starts where they do. */
  "[&>div]:gap-x-5 [&_[data-body=plain]]:text-body [&_[data-body=plain]]:text-fg [&_[data-body=plain]_button]:opacity-100 [&_input]:pl-0";

/** Plain's token field: one line under the names. */
export function TokenFieldPlainBody(field: TokenFieldBodyProps) {
  return <div {...field} data-body="plain" className={box} />;
}
