/**
 * TokenInput, Plain's body (proposals/plain.md): the names are words on Input's pale shape, each with its cross beside it.
 *
 * - No box round the names. The shape is a step darker under the hand and tinted when a name is wrong.
 * - The contract (the Tags, the keys, the fold, the hint line) is token-input.tsx's.
 */
import type { TokenFieldBodyProps } from "@/components/token-input";

const box =
  "matter-edge relative flex min-h-control-md w-full min-w-0 cursor-text px-3.5 py-[7px] rounded-control bg-(--shape) font-field font-normal text-body text-field-ink pointer-coarse:text-(length:--control-text-lg) " +
  "hover:bg-(--shape-held) focus-within:bg-(--shape-held) " +
  "has-[input:focus-visible]:outline-(length:--focus-width) has-[input:focus-visible]:outline-offset-(--focus-gap) has-[input:focus-visible]:outline-focus " +
  "data-[invalid]:bg-(--shape-wrong)! data-[disabled]:cursor-not-allowed data-[disabled]:bg-(--shape)! data-[disabled]:text-fg-disabled forced-colors:border " +
  /* The names part by space alone, and the typed text starts where they do. */
  "[&>div]:gap-x-4 [&_[data-body=plain]]:text-body [&_[data-body=plain]]:text-fg [&_[data-body=plain]_button]:opacity-100 [&_input]:pl-0 [&_input]:min-w-16";

/** Plain's token field: one pale shape under the names. */
export function TokenFieldPlainBody(field: TokenFieldBodyProps) {
  return <div {...field} data-body="plain" className={box} />;
}
