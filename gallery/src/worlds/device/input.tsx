/**
 * Input, the Device body (proposals/worlds.md, Bodies; material.md, 8): LCD glass set in a bezel well.
 *
 * - The well is pressed into the plate around the glass (`data-part="well"`): --tray with --tray-shade, 4px of it
 *   between the glass and the wall, at the control height (32, 44, 56), so the field takes the room it takes in Press.
 *   Its corner is Device's well radius (--radius-well, 1.05em, R9's exception) and the glass's the well's less those
 *   4px, at the same size, so the two stay concentric. The glass (`data-part="lcd"`) is --field under the LCD's sheen
 *   (--lcd) with --field-shade, in the mono (font-field). Typed text is --field-ink, the placeholder --field-ink-subtle.
 * - Focus and an error are said on the bezel, not the glass: focus-visible draws --focus-ring around the well, an error
 *   rings it in --danger (and keeps the focus ring on focus). They switch in three steps on the instant tier, never a
 *   fade, and the box never moves. Disabled lies flat: a surface-2 well with a hairline and dimmed glass.
 * - A textarea is the same well and glass with a taller pane; its height comes from rows and it resizes vertically.
 * - The label is engraved on the body above the well (matter-legend: capitals, tracked, --engrave). The hint is a dim
 *   LCD line under it (--field, --field-ink-subtle). An error replaces it on the same glass, its words in --field-ink
 *   beside a lamp in --danger. The lamp never says the error alone: the words do, and aria-invalid and
 *   aria-describedby on the control say it to a screen reader.
 * - Forced colors drops shadows and fills, so the well and the glass get real borders, focus an outline, and the lamp
 *   is a system highlight.
 * - The contract (the real input or textarea, its label, aria-invalid, aria-describedby) is input.tsx's.
 */
import type { CSSProperties } from "react";
import type { FieldBodyProps, InputBodyProps, InputSize, TextareaBodyProps } from "@/components/input";

/* Clean recessed hairline frame around crisp cut glass; carries focus & error states via :has. */
const well =
  "min-w-0 rounded-control bg-cut shadow-[inset_0_0_0_1px_var(--line)] " +
  "hover:shadow-[inset_0_0_0_1px_var(--line-strong)] " +
  "has-focus-visible:shadow-[inset_0_0_0_1px_var(--line-strong),var(--focus-ring)] " +
  "has-[[aria-invalid=true]]:shadow-[inset_0_0_0_1px_var(--danger)] " +
  "has-[[aria-invalid=true]:focus-visible]:shadow-[inset_0_0_0_1px_var(--danger),var(--focus-ring)] " +
  "has-disabled:cursor-not-allowed has-disabled:bg-surface-2 has-disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border forced-colors:has-focus-visible:outline-2 forced-colors:has-focus-visible:outline-solid forced-colors:has-focus-visible:outline-offset-2";

const STEPS = "steps(3, end)";
const steps: CSSProperties = { transitionProperty: "box-shadow", transitionDuration: "var(--dur-instant)", transitionTimingFunction: `${STEPS}` };

const glass =
  "w-full min-w-0 rounded-control bg-transparent font-field text-fg placeholder:text-fg-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) outline-none " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";

const wellSizes: Record<InputSize, string> = {
  sm: "h-control-sm text-small pointer-coarse:h-control-md",
  md: "h-control-md text-body",
  lg: "h-control-lg text-(length:--control-text-lg)",
};
const wellText: Record<InputSize, string> = {
  sm: "text-small",
  md: "text-body",
  lg: "text-(length:--control-text-lg)",
};
const inputSizes: Record<InputSize, string> = {
  sm: "px-control-pad-sm text-small",
  md: "px-control-pad-md text-body",
  lg: "px-control-pad-lg text-(length:--control-text-lg)",
};
const textareaSizes: Record<InputSize, string> = {
  sm: "px-control-pad-sm py-1.5 text-small",
  md: "px-control-pad-md py-2.5 text-body",
  lg: "px-control-pad-lg py-3 text-(length:--control-text-lg)",
};

/** Device, the bare input: crisp surface + 1px hairline in Geist. */
export function InputDeviceBody({ size, invalid, mono, className, control }: InputBodyProps) {
  return (
    <span data-body="device" className={["flex w-full", wellSizes[size], well, className].join(" ")} style={steps}>
      <input aria-invalid={invalid || undefined} className={[glass, "h-full", inputSizes[size], mono ? "font-mono" : ""].join(" ")} {...control} />
    </span>
  );
}

/** Device, the textarea: crisp surface + 1px hairline, resizable vertically. */
export function TextareaDeviceBody({ size, invalid, mono, className, control }: TextareaBodyProps) {
  return (
    <span data-body="device" className={["block w-full", wellText[size], well, className].join(" ")} style={steps}>
      <textarea aria-invalid={invalid || undefined} className={[glass, "block resize-y", textareaSizes[size], mono ? "font-mono" : ""].join(" ")} {...control} />
    </span>
  );
}

/** Device, clean sentence-case Geist label above the field, and crisp caption hint/error below. */
export function FieldDeviceBody({ id, labelId, noteId, label, note, error, disabled, children }: FieldBodyProps) {
  return (
    <div data-body="device" className="grid gap-1.5">
      <label id={labelId} htmlFor={id} className={"text-small font-title " + (disabled ? "text-fg-disabled" : "text-fg")}>
        {label}
      </label>
      {children}
      {note && (
        <p id={noteId} className={"flex max-w-full items-center gap-1.5 text-caption font-normal " + (error ? "text-danger" : "text-fg-subtle")}>
          {error && (
            <span
              aria-hidden="true"
              data-part="light"
              className="size-1.5 shrink-0 rounded-pill bg-signal forced-colors:bg-[Highlight]"
            />
          )}
          <span>{note}</span>
        </p>
      )}
    </div>
  );
}
