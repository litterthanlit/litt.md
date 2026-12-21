/**
 * NumberField, the Depth body (taste/anatomies.md, "Number field"): the number is the loud thing.
 *
 * - Field's recessed field (`data-depth-part="number-field"`, the glass tube of depth-fields.css: its well, the focus
 *   outline while the text has focus, the danger edge when invalid, the frost when disabled).
 * - The number in ink at the text weight with tabular figures, sized to its digits (field-sizing, or a width in ch
 *   where the browser has none), and the unit right after it inside the field in the subtle ink.
 * - − and + show only when reached for: while the pointer is over the field or the text has focus, and always on a touch
 *   screen and in forced colors. They are quiet icon buttons at the field's end, 28px (44px on a touch screen), with a
 *   faint fill under the pointer; at a bound the one that cannot move is disabled and grey. The arrow keys always step.
 * - Motion: the steppers fade in and out on the instant tier, and reduced motion zeroes it. Nothing else moves.
 */
import type { CSSProperties } from "react";
import { MinusIcon, PlusIcon } from "@/components/icons";
import type { NumberFieldBodyProps } from "@/components/number-field";

const field =
  "group/nf relative flex w-full min-w-0 cursor-text items-center gap-1 rounded-control bg-field pr-1 pl-[14px] font-field text-field-ink " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:text-fg-disabled " +
  /* Matte borrows this body without Depth's tube: its own ring for focus, the danger ring for an error. */
  "in-[[data-material=matte]]:transition-[box-shadow] in-[[data-material=matte]]:duration-(--dur-instant) in-[[data-material=matte]]:ease-matter " +
  "in-[[data-material=matte]]:data-[invalid]:shadow-[0_0_0_2px_var(--canvas),0_0_0_4px_var(--danger)] " +
  "in-[[data-material=matte]]:has-[input:focus-visible]:shadow-(--focus-ring) in-[[data-material=matte]]:data-[disabled]:bg-surface-2 " +
  "forced-colors:border forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-solid forced-colors:has-[input:focus-visible]:outline-offset-2";

/* Shown when reached for. They stay in the layout, so nothing shifts when they appear. */
const steppers =
  "ml-auto flex shrink-0 gap-0.5 opacity-0 transition-opacity duration-(--dur-instant) ease-matter " +
  "group-hover/nf:opacity-100 group-has-[input:focus]/nf:opacity-100 pointer-coarse:opacity-100 forced-colors:opacity-100 " +
  "group-data-[disabled]/nf:opacity-0";

const stepper =
  "matter-target relative grid size-7 shrink-0 place-items-center rounded-control select-none pointer-coarse:size-11 [-webkit-tap-highlight-color:transparent] " +
  "transition-[background-color,color] duration-(--dur-instant) ease-matter " +
  "enabled:cursor-pointer enabled:text-fg-muted enabled:hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] enabled:hover:text-fg " +
  "enabled:active:bg-[color-mix(in_oklab,var(--fg)_10%,transparent)] " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled";

/** Depth: the number and its unit in the recessed field, − and + when reached for. */
export function NumberFieldFlatBody({ sz, invalid, disabled, unit, input, inputRef, minus, plus, onFieldClick }: NumberFieldBodyProps) {
  const type = sz.type + " pointer-coarse:text-(length:--control-text-lg)";
  /* Where field-sizing is missing (Firefox, older Safari) the input would keep its default width and push the unit
     away, so it is sized to its characters instead: tabular digits are 1ch each. Its 4px of padding each side, given
     back by negative margins, keep a one-digit number's box 24px wide or more, a target, without moving the unit. */
  const chars = Math.max(2, String(input.value ?? "").length || String(input.placeholder ?? "").length);
  return (
    <div
      data-body="flat"
      data-depth-part="number-field"
      data-invalid={invalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={field + " " + sz.field}
      onClick={onFieldClick}
    >
      <span className="flex min-w-0 items-baseline gap-1.5">
        <input
          ref={inputRef}
          {...input}
          style={{ ...input.style, "--nf-chars": `calc(${chars}ch + 2px + 0.5rem)` } as CSSProperties}
          className={"field-sizing-content not-supports-[field-sizing:content]:w-(--nf-chars) -mx-1 min-h-6 min-w-[calc(2ch+0.5rem)] max-w-full bg-transparent px-1 font-normal tabular-nums outline-none disabled:cursor-not-allowed " + type}
        />
        {unit && (
          <span aria-hidden="true" className={"shrink-0 " + (disabled ? "text-fg-disabled " : "text-field-ink-subtle ") + type}>
            {unit}
          </span>
        )}
      </span>
      <span className={steppers}>
        <button {...minus} className={stepper}>
          <MinusIcon />
        </button>
        <button {...plus} className={stepper}>
          <PlusIcon />
        </button>
      </span>
    </div>
  );
}
