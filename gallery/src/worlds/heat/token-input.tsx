/**
 * TokenInput, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): the field as Heat draws Input's, a flat
 * square box in a crisp 1px control line, with the four 6px amber corner brackets its NumberField lights on focus. The
 * Tags inside are Tag's, so they are already Heat's.
 *
 * - Hover steps the border to `--fg`; focus on the text takes the 2px `--focus` outline and lights the brackets; a wrong
 *   value takes `--danger`; disabled lies flat on `--surface-2`.
 * - The contract (the Tags, the keys, the fold, the hint line) is token-input.tsx's.
 */
import type { TokenFieldBodyProps } from "@/components/token-input";

const brackets =
  "pointer-events-none absolute inset-0 opacity-0 bg-no-repeat text-accent-text " +
  "transition-opacity duration-(--dur-instant) ease-matter " +
  "not-in-data-[hand=pointer]:group-has-[input:focus-visible]/box:opacity-100 group-data-[disabled]/box:opacity-0 " +
  "[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-size:6px_2px,2px_6px,6px_2px,2px_6px,6px_2px,2px_6px,6px_2px,2px_6px] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]";

const box =
  "matter-edge group/box relative flex min-h-control-md w-full min-w-0 cursor-text rounded-none border border-line-control bg-field px-[9px] py-[7px] font-field font-normal text-body text-field-ink " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "transition-[border-color,background-color] duration-(--dur-instant) ease-matter " +
  "not-data-[invalid]:not-data-[disabled]:hover:border-fg " +
  "has-[input:focus-visible]:outline-(length:--focus-width) has-[input:focus-visible]:outline-offset-(--focus-gap) has-[input:focus-visible]:outline-focus " +
  "data-[invalid]:border-danger " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:border-line data-[disabled]:bg-surface-2 data-[disabled]:text-fg-disabled " +
  "forced-colors:border";

/** Heat's token field: Input's flat square box, with corner brackets while the text has focus. */
export function TokenFieldHeatBody({ children, ...field }: TokenFieldBodyProps) {
  return (
    <div {...field} data-body="heat" className={box}>
      <span aria-hidden="true" className={brackets} />
      {children}
    </div>
  );
}
