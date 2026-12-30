/**
 * NumberField, Matte's body: the number and its unit in Matte's field, and − and + always in sight at its end, quiet
 * until you reach for one.
 *
 * - The one moment: a step settles the number into place, from below when it grew and from above when it shrank, as every
 *   number that answers a hand does in Matte (motion/change.tsx). Held down, it only changes. A key draws it at once.
 * - At a bound the one that cannot go on is grey. The contract (keys, hold to repeat, limits, the words) is number-field.tsx's.
 */
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { MinusIcon, PlusIcon } from "@/components/icons";
import type { NumberFieldBodyProps } from "@/components/number-field";
import { settle } from "@/motion/change";

const field =
  "matter-field matter-edge relative flex w-full min-w-0 cursor-text items-center gap-1 rounded-control bg-surface-2 pr-1 pl-3.5 font-field text-fg " +
  "transition-[box-shadow] duration-(--dur-instant) ease-matter data-[disabled]:cursor-not-allowed data-[disabled]:text-fg-disabled " +
  "forced-colors:border forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-solid forced-colors:has-[input:focus-visible]:outline-offset-2";

const stepper =
  "matter-target relative grid size-8 shrink-0 place-items-center rounded-control select-none pointer-coarse:size-11 [-webkit-tap-highlight-color:transparent] matter-press " +
  "enabled:cursor-pointer enabled:text-fg-subtle enabled:hover:bg-surface-3 enabled:hover:text-fg enabled:active:text-fg disabled:cursor-not-allowed disabled:text-fg-disabled";

export function NumberFieldMatteBody({ sz, invalid, disabled, unit, input, inputRef, minus, plus, onFieldClick }: NumberFieldBodyProps) {
  const type = sz.type + " pointer-coarse:text-(length:--control-text-lg)";
  const text = String(input.value ?? "");
  const was = useRef(text);
  const at = useRef(0);
  useLayoutEffect(() => {
    const [from, last] = [was.current, at.current];
    was.current = text;
    at.current = performance.now();
    if (from !== text && inputRef.current) settle(inputRef.current, from, text, last);
  }, [text, inputRef]);
  /* Where field-sizing is missing the input is sized to its characters: tabular digits are 1ch each. */
  const chars = Math.max(2, text.length || String(input.placeholder ?? "").length);
  return (
    <div data-body="matte" data-invalid={invalid ? "" : undefined} data-disabled={disabled ? "" : undefined} className={field + " " + sz.field} onClick={onFieldClick}>
      <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
        <input
          ref={inputRef}
          {...input}
          style={{ ...input.style, "--nf-chars": `calc(${chars}ch + 2px + 0.5rem)` } as CSSProperties}
          className={"field-sizing-content in-data-[hook=rule-row]:min-w-6 not-supports-[field-sizing:content]:w-(--nf-chars) -mx-1 min-h-6 min-w-[calc(1ch+0.5rem)] max-w-[calc(100%+0.5rem)] bg-transparent px-1 font-normal tabular-nums outline-none disabled:cursor-not-allowed " + type}
        />
        {unit && (
          <span aria-hidden="true" className={"shrink-0 " + (disabled ? "text-fg-disabled " : "text-fg-subtle ") + type}>
            {unit}
          </span>
        )}
      </span>
      {/* A rule's value is too narrow for keys beside it: there it is typed, or stepped with the arrow keys. */}
      <span className="flex shrink-0 in-data-[hook=rule-row]:hidden">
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
