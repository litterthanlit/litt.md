/**
 * Input: the text field (components.md, "Input"). Three parts, one look.
 *
 * - Input is the bare control, for inline forms where the label lives elsewhere.
 * - TextField is Input with a label above and a hint or error below, all wired up.
 * - Textarea is the same field for longer text (a spec extension: same edge, focus,
 *   error and label as Input, but taller).
 *
 * - Sizes sit on the shared control scale (R9): sm 32, md 44, lg 56, with the control
 *   radius. Text is 13, 15 and 16px, and 16px on coarse pointers so iOS never zooms.
 *   On a touch screen the sm input grows to 44px, like the small targets in Header and List.
 * - Material (R3): the cut, the shallowest sunken step, because a field is what you type into. Its floor
 *   (--cut: white in light, a step below the surfaces in dark), the control line inside it (--line-control, at
 *   3:1, so a field reads as a field) and the top wall's shade on the floor (--cut-shade). Never a grey floor,
 *   which reads as disabled. The line is its own layer, so focus and an error swap only its color: focus turns
 *   it --focus and adds --focus-ring (:focus-visible only), an error turns it --danger and keeps the ring on
 *   focus. Disabled lies flat on surface-2 with the plain --line hairline and no shade: nothing to type.
 *   Under Device (data-material="device") the field is LCD glass in the mono, through the --field tokens.
 * - Bodies (proposals/worlds.md): the contract below (the input, its label, aria-invalid, aria-describedby) resolves once
 *   into InputBodyProps, TextareaBodyProps and FieldBodyProps, and the body the material picks (byWorld) draws them.
 *   Press is the cut, here. Flat is the grey pill (worlds/flat/input.tsx). Device is LCD glass set in a bezel
 *   well, the label engraved on the body above it, the hint and the error dim LCD lines, an error with a lamp in
 *   --danger (worlds/device/input.tsx).
 * - Rack, the value box: a light box in a 1px control line, square, no shade; focus and an error change only the line
 *   (worlds/rack/input.tsx).
 * - Press, the instrument (the boards of 26 October 2026): the field is the cut above, sunk a hair into the surface it
 *   sits on, inside the 3:1 control line. Under Press the --field tokens are the cut's: --field is --cut, --field-line
 *   is --line-control and --field-shade is --cut-shade. The label sits on the surface above, the hint or error under.
 *   A host's className (a width) lands on the cut.
 * - Heat keeps the deeper cut Press had until 2026-11-16 (--slot-shade with --field-shade stacked on it), in
 *   worlds/heat/input.tsx.
 * - Flat, the page: a grey pill with nothing standing and no frame; the label in ink, the hint plain grey words, an
 *   error words in --danger with the pill's fill tinting (worlds/flat/input.tsx).
 * - Typed text at the text weight and the label at the title weight (R8). The edge fades on the
 *   instant tier, the box never moves.
 * - No hover state: the spec and the specimen have none, and a text field that shifts
 *   its fill under the cursor reads as pressed.
 */
import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type TextareaHTMLAttributes } from "react";
import { byWorld, useMaterial } from "@/motion";
import { FieldDeviceBody, InputDeviceBody, TextareaDeviceBody } from "@/worlds/device/input";
import { FieldMatteBody, InputMatteBody, TextareaMatteBody } from "@/worlds/matte/input";
import { FieldFlatBody, InputFlatBody, TextareaFlatBody } from "@/worlds/flat/input";
import { FieldPlainBody, InputPlainBody, TextareaPlainBody } from "@/worlds/plain/input";
import { FieldRackBody, InputRackBody, TextareaRackBody } from "@/worlds/rack/input";
import { InputHeatBody, TextareaHeatBody } from "@/worlds/heat/input";

export type InputSize = "sm" | "md" | "lg";

/* The cut every field shares: floor, line, shade, focus, error, disabled. */
const field =
  "w-full min-w-0 rounded-control bg-field font-normal text-field-ink placeholder:text-field-ink-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)] " +
  "transition-[box-shadow] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_1px_var(--focus),var(--field-shade),var(--focus-ring)] " +
  "aria-invalid:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)] " +
  "aria-invalid:focus-visible:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:placeholder:text-fg-disabled " +
  "disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  /* Forced colors (Windows high contrast) drops box-shadow, so the edge becomes a real border and focus gets an outline. */
  "forced-colors:border forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-offset-2";

const inputSizes: Record<InputSize, string> = {
  sm: "h-control-sm px-control-pad-sm text-small pointer-coarse:h-control-md",
  md: "h-control-md px-control-pad-md text-body",
  lg: "h-control-lg px-control-pad-lg text-(length:--control-text-lg)",
};

/* A textarea has no fixed height, so its size sets the air above and below the text instead. */
const textareaSizes: Record<InputSize, string> = {
  sm: "px-control-pad-sm py-2 text-small",
  md: "px-control-pad-md py-3 text-body",
  lg: "px-control-pad-lg py-4 text-(length:--control-text-lg)",
};

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  /** Height on the shared control scale: sm is 32, md is 44, lg is 56. Use lg next to an lg button, and sm in tables and toolbars. */
  size?: InputSize;
  /** Draws the error edge and sets aria-invalid. The bare Input shows no message, so link yours with aria-describedby. */
  invalid?: boolean;
  /** Geist Mono, for code a person types: a slug, a path, a command. A domain or a number stays in the sans. */
  mono?: boolean;
  /** The underlying <input>, for focus or a form library. */
  ref?: Ref<HTMLInputElement>;
};

/** What a body draws for the bare input: its size, its state, and every input attribute (the ref included) to put on the element. */
export type InputBodyProps = {
  size: InputSize;
  invalid: boolean;
  mono: boolean;
  className: string;
  control: Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { ref?: Ref<HTMLInputElement> };
};

/** What a body draws for the textarea: the same, with the textarea's attributes. */
export type TextareaBodyProps = {
  size: InputSize;
  invalid: boolean;
  mono: boolean;
  className: string;
  control: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> };
};

/** What a body draws around a labelled field: the label, the control (children), and the hint or the error under it. */
export type FieldBodyProps = {
  id: string;
  /** The id the label carries, so a list or a group can be named by it. */
  labelId: string;
  noteId: string;
  label: ReactNode;
  note: ReactNode;
  error: ReactNode;
  disabled: boolean | undefined;
  children: ReactNode;
};

/* Press, the cut: today's input. */
function PressInput({ size, invalid, mono, className, control }: InputBodyProps) {
  return (
    <input
      data-body="press"
      aria-invalid={invalid || undefined}
      className={[field, inputSizes[size], mono ? "font-mono" : "font-field", className].join(" ")}
      {...control}
    />
  );
}

/**
 * The bare input, with no label. Use it in an inline form, such as an email field beside its submit button, and give it
 * an aria-label, because a placeholder is not a label. Every other input attribute goes through.
 */
export function Input({ size = "md", invalid = false, mono = false, className = "", ...rest }: InputProps) {
  const Body = byWorld(useMaterial(), { press: PressInput, flat: InputFlatBody, device: InputDeviceBody, plain: InputPlainBody, rack: InputRackBody, heat: InputHeatBody, matte: InputMatteBody });
  return <Body size={size} invalid={invalid} mono={mono} className={className} control={rest} />;
}

/** The ids and text a labelled field needs: the control's id, the note under it, and what that note says. */
function useFieldParts(idProp: string | undefined, help: ReactNode, error: ReactNode, describedBy: string | undefined) {
  const auto = useId();
  const id = idProp ?? auto;
  const note = error ?? help;
  const noteId = `${id}-note`;
  return { id, note, noteId, describedBy: [describedBy, note ? noteId : undefined].filter(Boolean).join(" ") || undefined };
}

/* Press: the surface the field sits on is the plate already, so the label sits on it above the cut, the hint or the error under. */
function PressField({ id, labelId, noteId, label, note, error, disabled, children }: FieldBodyProps) {
  return (
    <div data-body="press" className="grid content-start gap-2">
      <label id={labelId} htmlFor={id} className={"text-small font-title " + (disabled ? "text-fg-disabled" : "text-fg")}>
        {label}
      </label>
      {children}
      {note && (
        <p id={noteId} className={"text-small " + (error ? "text-danger" : "text-fg-subtle")}>
          {note}
        </p>
      )}
    </div>
  );
}

/** The label above a control and the note under it, in the world's layout. TextField, Textarea and Select all use it. */
export function FieldFrame(props: FieldBodyProps) {
  const Body = byWorld(useMaterial(), { press: PressField, flat: FieldFlatBody, device: FieldDeviceBody, plain: FieldPlainBody, rack: FieldRackBody, matte: FieldMatteBody });
  return <Body {...props} />;
}

export type TextFieldProps = Omit<InputProps, "invalid"> & {
  /** The label above the field. Required, because a placeholder is not a label. Clicking it focuses the input. */
  label: ReactNode;
  /** A hint under the field. An error replaces it. */
  help?: ReactNode;
  /** Shown in danger color and linked to the input with aria-describedby. Also sets aria-invalid. Say how to fix it. */
  error?: ReactNode;
};

/** A labelled text input. The label, the hint and the error are wired to the input for you; every other input attribute goes through. */
export function TextField({
  label,
  help,
  error,
  size = "md",
  mono = false,
  id: idProp,
  "aria-describedby": describedByProp,
  className = "",
  ...rest
}: TextFieldProps) {
  const { id, note, noteId, describedBy } = useFieldParts(idProp, help, error, describedByProp);
  return (
    <FieldFrame id={id} labelId={`${id}-label`} noteId={noteId} label={label} note={note} error={error} disabled={rest.disabled}>
      <Input id={id} size={size} mono={mono} invalid={!!error} aria-describedby={describedBy} className={className} {...rest} />
    </FieldFrame>
  );
}

export type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  /** The label above the field. Required, because a placeholder is not a label. Clicking it focuses the textarea. */
  label: ReactNode;
  /** A hint under the field. An error replaces it. */
  help?: ReactNode;
  /** Shown in danger color and linked to the textarea with aria-describedby. Also sets aria-invalid. Say how to fix it. */
  error?: ReactNode;
  /** Sets the air around the text and its size, like Input: sm is 13px, md is 14px, lg is 16px. The height comes from rows. */
  size?: InputSize;
  /** Geist Mono, for code. */
  mono?: boolean;
  /** The id of the textarea, when you need your own. */
  id?: string;
  /** The underlying <textarea>, for focus or a form library. */
  ref?: Ref<HTMLTextAreaElement>;
};

/**
 * A labelled field for longer text, such as a project brief. It has the same edge, focus, error and label as TextField.
 * The height comes from rows, and people can drag it taller.
 */
export function Textarea({
  label,
  help,
  error,
  size = "md",
  mono = false,
  rows = 4,
  id: idProp,
  "aria-describedby": describedByProp,
  className = "",
  ...rest
}: TextareaProps) {
  const { id, note, noteId, describedBy } = useFieldParts(idProp, help, error, describedByProp);
  return (
    <FieldFrame id={id} labelId={`${id}-label`} noteId={noteId} label={label} note={note} error={error} disabled={rest.disabled}>
      <TextareaControl
        size={size}
        invalid={!!error}
        mono={mono}
        className={className}
        control={{ id, rows, "aria-describedby": describedBy, ...rest }}
      />
    </FieldFrame>
  );
}

/* Press, the cut: today's textarea. */
function PressTextarea({ size, invalid, mono, className, control }: TextareaBodyProps) {
  return (
    <textarea
      data-body="press"
      aria-invalid={invalid || undefined}
      className={[field, "block resize-y", textareaSizes[size], mono ? "font-mono" : "font-field", className].join(" ")}
      {...control}
    />
  );
}

function TextareaControl(props: TextareaBodyProps) {
  const Body = byWorld(useMaterial(), { press: PressTextarea, flat: TextareaFlatBody, device: TextareaDeviceBody, plain: TextareaPlainBody, rack: TextareaRackBody, heat: TextareaHeatBody, matte: TextareaMatteBody });
  return <Body {...props} />;
}
