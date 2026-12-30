/**
 * NumberField, Plain's body : one pale shape holds the number, its unit, and minus and plus at the end.
 *
 * - The shape is Input's: a step darker under the hand, tinted on an error.
 * - − and + are bare signs, 32px wide (44 on a finger), each as tall as the field. At a bound the sign is pale
 *   and keeps its place.
 */
import { MinusIcon, PlusIcon } from "@/components/icons";
import type { NumberFieldBodyProps } from "@/components/number-field";

const box =
  "matter-edge flex min-w-0 flex-wrap items-center ps-3.5 pe-1.5 rounded-control bg-(--shape) font-field font-normal text-field-ink " +
  "hover:bg-(--shape-held) focus-within:bg-(--shape-held) " +
  "has-[input:focus-visible]:outline-(length:--focus-width) has-[input:focus-visible]:outline-offset-(--focus-gap) has-[input:focus-visible]:outline-focus " +
  "data-[invalid]:bg-(--shape-wrong)! data-[disabled]:cursor-not-allowed data-[disabled]:bg-(--shape)! data-[disabled]:text-fg-disabled forced-colors:border";
const key =
  "matter-target relative grid h-full w-8 shrink-0 cursor-pointer select-none place-items-center bg-transparent text-fg pointer-coarse:w-11 " +
  "matter-press [-webkit-tap-highlight-color:transparent] disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-2 focus-visible:outline-focus";

/** Plain: the number and its unit on the shape, the two signs at its end. */
export function NumberFieldPlainBody({ sz, invalid, disabled, unit, input, inputRef, minus, plus, onFieldClick }: NumberFieldBodyProps) {
  return (
    <div data-body="plain" data-invalid={invalid ? "" : undefined} data-disabled={disabled ? "" : undefined} className={box + " " + sz.field} onClick={onFieldClick}>
      <input
        ref={inputRef}
        {...input}
        className={
          /* With no unit after it, a one-digit number is still a 24px thing to press. */
          (unit ? "min-w-[1ch] " : "min-w-6 text-start ") +
          "h-full min-h-6 max-w-full field-sizing-content not-supports-[field-sizing:content]:w-(--nf-w) bg-transparent px-0 tabular-nums outline-none placeholder:text-field-ink-subtle disabled:cursor-not-allowed " +
          "pointer-coarse:text-(length:--control-text-lg) " +
          sz.type
        }
      />
      {unit && (
        <span aria-hidden="true" className={"shrink-0 pl-1.5 pointer-coarse:text-(length:--control-text-lg) " + (disabled ? "text-fg-disabled " : "text-fg-muted ") + sz.type}>
          {unit}
        </span>
      )}
      <span className="min-w-4 flex-1" />
      <button {...minus} data-dir="minus" className={key}>
        <MinusIcon />
      </button>
      <button {...plus} data-dir="plus" className={key}>
        <PlusIcon />
      </button>
    </div>
  );
}
