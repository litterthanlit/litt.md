/**
 * NumberField, the Device body (material.md, 8): one well holding a key for −, the figure and a key for +.
 *
 * - The well (`data-part="well"`: --field, --field-shade, Device's well radius) is the field's height. The keys sit 4px
 *   in from its walls, at the well's radius less those 4px so the two stay concentric. The figure is plain text in the
 *   well between them, right-aligned as a readout is, its unit after it in grey. It is the one spinbutton.
 * - A key (--block, --key-lift, `data-part="key"`): pressed, it sinks the whole --press-depth (2px) and its cast steps
 *   down, and a held key repeats as the contract says. At its bound a key lies flat.
 * - The text's focus rings the well, and an error edges it in --danger. Nothing glides.
 * - Forced colors drops shadows and fills, so the well and the keys get real borders.
 */
import type { NumberFieldBodyProps } from "@/components/number-field";
import { MinusIcon, PlusIcon } from "@/components/icons";

/* The one well: the keys and the figure sit in it. */
const frame =
  "matter-edge relative flex w-full min-w-0 items-center gap-1 rounded-well bg-field p-1 text-field-ink shadow-(--field-shade) " +
  "transition-[box-shadow] duration-(--dur-instant) ease-matter " +
  "has-[input:focus-visible]:shadow-[var(--field-shade),var(--focus-ring)] " +
  "data-[invalid]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)] " +
  "data-[invalid]:has-[input:focus-visible]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)] " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:bg-transparent data-[disabled]:shadow-[inset_0_0_0_1px_var(--line-strong)] " +
  "forced-colors:border forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-solid";

/* The figure: words in the well, no surface of its own. */
const field =
  "flex min-w-0 flex-1 items-center self-stretch has-[input:disabled]:text-fg-disabled";

/* A key on its skirt. Its sink and fill step on the instant tier. */
const key =
  "matter-target relative grid shrink-0 place-items-center rounded-[calc(var(--radius-well)-4px)] select-none [-webkit-tap-highlight-color:transparent] " +
  "matter-press " +
  "enabled:cursor-pointer enabled:bg-block enabled:text-fg enabled:shadow-(--key-lift) enabled:forced-colors:border " +
  "enabled:hover:bg-(--block-hover) " +
  "enabled:active:shadow-(--block-press) enabled:active:translate-y-(--press-sink) " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-[inset_0_0_0_1px_var(--line)] disabled:forced-colors:border";

/** Device: the figure in a well between its − and + keys. */
export function NumberFieldDeviceBody({ sz, invalid, disabled, unit, input, inputRef, minus, plus, onFieldClick }: NumberFieldBodyProps) {
  return (
    <div
      data-body="device"
      data-invalid={invalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={frame + " " + sz.field}
      onClick={onFieldClick}
    >
      <button {...minus} data-part="key" className={key + " " + sz.step}>
        <MinusIcon />
      </button>
      <span className={field}>
        <input
          ref={inputRef}
          {...input}
          className={
            "h-full min-h-6 min-w-6 flex-1 bg-transparent text-right tabular-nums outline-none placeholder:text-field-ink-subtle disabled:cursor-not-allowed " +
            "pointer-coarse:text-(length:--control-text-lg) " +
            "pl-2 " +
            (unit ? "pr-0 " : "pr-2 ") +
            sz.type
          }
        />
        {unit && (
          <span aria-hidden="true" className={"shrink-0 pr-2 pl-1.5 pointer-coarse:text-(length:--control-text-lg) " + (disabled ? "text-fg-disabled " : "text-field-ink-subtle ") + sz.type}>
            {unit}
          </span>
        )}
      </span>
      <button {...plus} data-part="key" className={key + " " + sz.step}>
        <PlusIcon />
      </button>
    </div>
  );
}
