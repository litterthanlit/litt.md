/**
 * Input, the Device body (material.md, 8): an outlined field on the body, lighter than it by day.
 *
 * - One well at the control height (32, 44, 56), the typed text straight in it: --field, --field-shade (a 1px
 *   --field-line edge at 3:1 and the shade under its top wall). No frame or pane inside it.
 * - Hover darkens the edge. Focus draws --focus-ring round the well and an error edges it in --danger.
 * - Disabled lies flat: no fill, a hairline, dimmed words.
 * - The label sits on the body above the well, the hint or the error under it. An error has a lamp beside its words,
 *   and aria-invalid and aria-describedby on the control say it to a screen reader.
 * - Forced colors drops shadows and fills, so the well gets a real border and focus an outline.
 * - The contract (the real input or textarea, its label, aria-invalid, aria-describedby) is input.tsx's.
 */
import type { CSSProperties } from "react";
import type { FieldBodyProps, InputBodyProps, TextareaBodyProps } from "@/components/input";

/* The well carries focus and error through :has. */
const well =
  "matter-edge min-w-0 rounded-control bg-field shadow-(--field-shade) " +
  "hover:shadow-[inset_0_0_0_1px_var(--fg-muted),var(--field-shade)] " +
  "has-focus-visible:shadow-[var(--field-shade),var(--focus-ring)] " +
  "has-[[aria-invalid=true]]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)] " +
  "has-[[aria-invalid=true]:focus-visible]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)] " +
  "has-disabled:cursor-not-allowed has-disabled:bg-transparent has-disabled:shadow-[inset_0_0_0_1px_var(--line-strong)] " +
  "forced-colors:border forced-colors:has-focus-visible:outline-(length:--focus-width) forced-colors:has-focus-visible:outline-solid forced-colors:has-focus-visible:outline-offset-(--focus-gap)";

const STEPS = "steps(3, end)";
const steps: CSSProperties = { transitionProperty: "box-shadow", transitionDuration: "var(--dur-instant)", transitionTimingFunction: `${STEPS}` };

const typed =
  "w-full min-w-0 rounded-control bg-transparent font-field text-field-ink placeholder:text-field-ink-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) outline-none " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";

const wellLook = "h-control-md text-body";
const wellText = "text-body";
const inputLook = "px-control-pad-md text-body";
const textareaLook = "px-control-pad-md py-2.5 text-body";

/** Device, the bare input: a well. */
export function InputDeviceBody({ className, control }: InputBodyProps) {
  return (
    <span data-body="device" className={["flex w-full", wellLook, well, className].join(" ")} style={steps}>
      <input className={[typed, "h-full", inputLook, ""].join(" ")} {...control} />
    </span>
  );
}

/** Device, the textarea: the same well, resizable vertically. */
export function TextareaDeviceBody({ className, control }: TextareaBodyProps) {
  return (
    <span data-body="device" className={["block w-full", wellText, well, className].join(" ")} style={steps}>
      <textarea className={[typed, "block resize-y", textareaLook, ""].join(" ")} {...control} />
    </span>
  );
}

/** Device, the label above the well and the hint or error under it. */
export function FieldDeviceBody({ id, labelId, noteId, label, note, error, disabled, children }: FieldBodyProps) {
  return (
    <div data-body="device" className="grid content-start gap-1.5">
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
