/**
 * Token input, the Device body (proposals/worlds.md, Bodies; material.md, 8): the Input's glass, with the tokens as lit
 * cells on it.
 *
 * - The field is the Input's: a well pressed into the plate (`data-part="well"`: --tray, --tray-shade, Device's well
 *   radius, 4px of it between the glass and the wall) around a pane of LCD glass (`data-part="lcd"`: --field under the
 *   LCD's sheen, --field-shade, the mono through font-field), its corners the well's less those 4px. It grows by whole rows of cells as they
 *   wrap, never under the control height (32, 44, 56). Focus and an error ring the well, not the glass.
 * - A token is an inverted cell: the glass lit in --field-ink with its words dark on it, in the mono at the caption
 *   size. At its right end sits a small key (--block, --key-lift) that removes it. The key is a real button named
 *   "Remove @stripe.com", 20px, and a 44px target on coarse pointers through an invisible ::before. Pressed, it sinks the
 *   whole --press-depth and its cast steps down (--block-press).
 * - The "+N" stands for tokens and is not one, so it is plain lit words on the glass in --field-ink-subtle, with no cell
 *   and no key.
 * - Disabled lies flat: a --surface-2 well with a hairline, the glass dimmed, the cells plain --surface-3 with their
 *   words in --fg-subtle and the keys off.
 * - Motion: nothing glides. A token switches in and out in place in three steps on the instant tier, its neighbors do
 *   not slide, and the ring switches in steps too. Reduced motion zeroes the tier.
 * - The label is engraved on the body above the well (matter-legend). The hint is a dim LCD line under it, an error its
 *   words beside a lamp in --danger, as the Input's note.
 * - Forced colors drops shadows and fills, so the well, the glass, the cells and the keys get real borders.
 */
import type { CSSProperties } from "react";
import { useDevice } from "@/motion";
import type { TokenInputBodyProps, TokenSkin } from "@/components/token-input";

/* Switches in three steps on the instant tier, as the switch's detent does. */
const STEPS = "steps(3, end)";
const steps: CSSProperties = { transitionProperty: "box-shadow", transitionDuration: "var(--dur-instant)", transitionTimingFunction: `${STEPS}` };
const stepsKey: CSSProperties = { transitionProperty: "transform,box-shadow,color,background-color", transitionDuration: "var(--dur-instant)", transitionTimingFunction: `${STEPS}` };

/* The field shell: clean cut surface with a 1px hairline, cobalt focus ring, and danger outline on invalid. */
const FIELD =
  "relative flex w-full min-w-0 cursor-text items-center rounded-control border border-line bg-cut text-fg " +
  "has-[input:focus-visible]:border-focus has-[input:focus-visible]:shadow-(--focus-ring) " +
  "data-[invalid]:border-danger data-[invalid]:has-[input:focus-visible]:shadow-[0_0_0_1px_var(--danger),var(--focus-ring)] " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:text-fg-disabled " +
  "forced-colors:border forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-solid forced-colors:has-[input:focus-visible]:outline-offset-2";

const FIELD_SIZE = {
  sm: "min-h-control-sm px-1.5 py-0.5 text-small pointer-coarse:min-h-control-md",
  md: "min-h-control-md px-2 py-1.5 text-body",
  lg: "min-h-control-lg px-3 py-2 text-(length:--control-text-lg)",
};

const CELL_RADIUS = "rounded-control";
const KEY_RADIUS = "rounded-[max(calc(var(--radius-control)-4px),min(calc(var(--radius-control)-2px),2px))]";

const REMOVE =
  "relative grid size-5 shrink-0 cursor-pointer place-items-center select-none " + KEY_RADIUS + " bg-block text-fg shadow-(--key-lift) " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none disabled:hover:bg-surface-2 " +
  "forced-colors:border " +
  /* An invisible 44px target around the 20px key on a finger. */
  "pointer-coarse:before:absolute pointer-coarse:before:-inset-3";

/** A 16px cross, drawn inside the 20px key. */
function Cross() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" />
    </svg>
  );
}

const SKIN: TokenSkin = {
  Chip: ({ disabled, children }) => (
    <span
      className={
        "inline-flex h-6 max-w-full min-w-0 items-center gap-1 whitespace-nowrap border border-line pr-0.5 pl-2 text-caption " +
        CELL_RADIUS +
        (disabled ? " bg-surface-2 text-fg-disabled" : " bg-surface-1 text-fg") +
        " forced-colors:border"
      }
      style={stepsKey}
    >
      {children}
    </span>
  ),
  text: () => "min-w-0 truncate",
  remove: REMOVE,
  Cross,
  more: "inline-flex h-6 shrink-0 cursor-default items-center px-2 text-caption tabular-nums text-fg-subtle",
};

/** Device: a clean surface field with a 1px hairline, crisp surface token chips, and a tactile remove key on each. */
export function TokenInputDeviceBody({ size, invalid, disabled, className, label, labelId, inputId, note, noteId, field, list, input, hidden, said }: TokenInputBodyProps) {
  useDevice();
  return (
    <div data-body="device" className={"grid gap-2 " + className}>
      <label id={labelId} htmlFor={inputId} className={"text-small font-title " + (disabled ? "text-fg-disabled" : "text-fg")}>
        {label}
      </label>

      <div
        ref={field.ref}
        data-invalid={invalid ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        className={[FIELD, FIELD_SIZE[size], "pointer-coarse:text-(length:--control-text-lg)"].join(" ")}
        style={steps}
        onMouseDown={field.onMouseDown}
        onFocus={field.onFocus}
        onBlur={field.onBlur}
      >
        <div className="relative flex min-w-0 flex-1 flex-wrap items-center gap-1">
          {list(SKIN)}
          {input}
        </div>
        {hidden}
      </div>

      {note && (
        <p id={noteId} className={"flex max-w-full items-center gap-2 text-caption " + (invalid ? "text-danger" : "text-fg-subtle")}>
          {invalid && (
            <span aria-hidden="true" data-part="light" className="size-1.5 shrink-0 rounded-pill bg-signal shadow-[0_0_0.45em_var(--signal)] forced-colors:bg-[Highlight]" />
          )}
          <span>{note}</span>
        </p>
      )}

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {said}
      </div>
    </div>
  );
}
