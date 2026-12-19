/**
 * NumberField, the Device body (proposals/worlds.md, Bodies; material.md, 8): an LCD readout with keys.
 *
 * - A well pressed into the plate (`data-part="well"`: --tray, --tray-shade, Device's well radius) the field's height
 *   holds three things in a row, 4px in from its walls: a key for −, the glass, a key for +, each at the well's radius
 *   less those 4px. The keys are beside the glass, not inside it. The glass is `data-part="lcd"` under the LCD's sheen,
 *   a key `data-part="key"`.
 * - The glass (--field, --field-shade, the mono through font-field): the figure at the text size with tabular figures,
 *   right-aligned the way a readout is, its unit after it in --field-ink-subtle. It is the one spinbutton; the text
 *   takes the focus ring on the well, and an error puts the danger line on the well.
 * - A key (--block, --key-lift: its face, a dark rim and a 2px skirt), square at the field's height less 8px, with
 *   corners the well's radius less its inset so the two stay concentric. Pressed, it sinks the whole --press-depth
 *   (2px) and its cast steps down (--block-press) on the instant tier, and a held key repeats as the contract says.
 *   Fun mode's deeper sink is not used: a key travels 2px. At its bound a key lies flat: --surface-2 with a hairline
 *   and --fg-disabled glyph.
 * - Motion: nothing glides. The value changes at once, the key's sink and fill step on the instant tier, and reduced
 *   motion zeroes the tier.
 * - Forced colors drops shadows and fills, so the well, the glass and the keys get real borders.
 */
import type { NumberFieldBodyProps } from "@/components/number-field";
import { MinusIcon, PlusIcon } from "@/components/icons";

/* The track holds the minus key, clean value field, and plus key in one crisp hairline frame. */
const frame =
  "relative flex w-full min-w-0 items-center gap-1 rounded-well border bg-surface-1 p-1 " +
  "transition-[box-shadow,border-color] duration-(--dur-instant) ease-matter " +
  "has-[input:focus-visible]:border-focus has-[input:focus-visible]:shadow-(--focus-ring) " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 " +
  "forced-colors:border";

/* The clean value surface, concentric with the outer frame. */
const field =
  "flex min-w-0 flex-1 items-center self-stretch rounded-[calc(var(--radius-well)-4px)] " +
  "border border-line bg-cut text-fg " +
  "has-[input:disabled]:border-transparent has-[input:disabled]:bg-transparent has-[input:disabled]:text-fg-disabled " +
  "forced-colors:border";

/* A key on its skirt. Its sink and fill step on the instant tier. */
const key =
  "matter-target relative grid shrink-0 place-items-center rounded-[calc(var(--radius-well)-4px)] select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-[background-color,color,transform,box-shadow] duration-(--dur-instant) ease-matter " +
  "enabled:cursor-pointer enabled:bg-block enabled:text-fg enabled:shadow-(--key-lift) enabled:forced-colors:border " +
  "enabled:hover:bg-(--block-hover) " +
  "enabled:active:shadow-(--block-press) enabled:active:[transform:translateY(var(--press-depth))] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-[inset_0_0_0_1px_var(--line)] disabled:forced-colors:border";

/** Device: a clean tabular value field flanked by tactile − and + keys. */
export function NumberFieldDeviceBody({ sz, invalid, disabled, unit, input, inputRef, minus, plus, onFieldClick }: NumberFieldBodyProps) {
  return (
    <div
      data-body="device"
      data-invalid={invalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={frame + (invalid && !disabled ? " border-danger " : " border-line ") + sz.field}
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
            "h-full min-h-6 min-w-6 flex-1 bg-transparent text-right tabular-nums outline-none placeholder:text-fg-subtle disabled:cursor-not-allowed " +
            "pointer-coarse:text-(length:--control-text-lg) " +
            "pl-2 " +
            (unit ? "pr-0 " : "pr-2 ") +
            sz.type
          }
        />
        {unit && (
          <span aria-hidden="true" className={"shrink-0 pr-2 pl-1.5 pointer-coarse:text-(length:--control-text-lg) " + (disabled ? "text-fg-disabled " : "text-fg-subtle ") + sz.type}>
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
