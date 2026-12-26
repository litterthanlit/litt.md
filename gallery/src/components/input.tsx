/**
 * Input: the text field (components.md, "Input"). Three parts, one look.
 *
 * - Input is the bare control, for inline forms where the label lives elsewhere.
 * - TextField is Input with a label above and a hint or error below, all wired up.
 * - Textarea is the same field for longer text (a spec extension: same edge, focus,
 *   error and label as Input, but taller).
 *
 * - One size, md: 44px on the shared control scale (R9), with the control radius. Text is 15px, and 16px on
 *   coarse pointers so iOS never zooms.
 * - The props are the anatomy's: label, hint, error, value, onValueChange, and what a native input takes. An error
 *   sets aria-invalid; the bare Input takes aria-invalid itself.
 * - Material (R3): the cut, the shallowest sunken step, because a field is what you type into. Its floor
 *   (--cut: white in light, a step below the surfaces in dark), the control line inside it (--line-control, at
 *   3:1, so a field reads as a field) and the top wall's shade on the floor (--cut-shade). Never a grey floor,
 *   which reads as disabled. The line is its own layer, so focus and an error swap only its color: focus turns
 *   it --focus and adds --focus-ring (:focus-visible only), an error turns it --danger and keeps the ring on
 *   focus. Disabled lies flat on surface-2 with the plain --line hairline and no shade: nothing to type.
 *   Under Device (data-material="device") the field is an outlined box, lighter than the body by day, through the
 *   --field tokens.
 * - Bodies (proposals/worlds.md): the contract below (the input, its label, aria-invalid, aria-describedby) resolves once
 *   into InputBodyProps, TextareaBodyProps and FieldBodyProps, and the body the material picks (byWorld) draws them.
 *   Press is the cut, here. Flat is the grey pill (worlds/flat/input.tsx). Device is an outlined box on the body, the label
 *   above it, the hint and the error under it, an error with a lamp beside its words (worlds/device/input.tsx).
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
import { useId, type FocusEvent, type InputHTMLAttributes, type MouseEvent, type ReactNode, type Ref, type TextareaHTMLAttributes } from "react";
import { XCircleIcon } from "@/components/icons";
import { byWorld, useMaterial } from "@/motion";
import { FieldDeviceBody, InputDeviceBody, TextareaDeviceBody } from "@/worlds/device/input";
import { FieldErrorMatteBody, FieldMatteBody, InputMatteBody, TextareaMatteBody } from "@/worlds/matte/input";
import { FieldFlatBody, InputFlatBody, TextareaFlatBody } from "@/worlds/flat/input";
import { FieldPlainBody, InputPlainBody, TextareaPlainBody } from "@/worlds/plain/input";
import { FieldRackBody, InputRackBody, TextareaRackBody } from "@/worlds/rack/input";
import { InputHeatBody, TextareaHeatBody } from "@/worlds/heat/input";

/* The cut every field shares: floor, line, shade, focus, error, disabled. */
const field =
  "matter-edge w-full min-w-0 rounded-control bg-field font-normal text-field-ink placeholder:text-field-ink-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)] " +
  "transition-[box-shadow] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_1px_var(--focus),var(--field-shade),var(--focus-ring)] " +
  "aria-invalid:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)] " +
  "aria-invalid:focus-visible:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:placeholder:text-fg-disabled " +
  "disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  /* Forced colors (Windows high contrast) drops box-shadow, so the edge becomes a real border and focus gets an outline. */
  "forced-colors:border forced-colors:focus-visible:outline-(length:--focus-width) forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-offset-(--focus-gap)";

const inputLook = "h-control-md px-control-pad-md text-body";

/* A textarea has no fixed height, so this sets the air above and below the text instead. */
const textareaLook = "px-control-pad-md py-3 text-body";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  /** Called with the text each time it changes. onChange still works beside it. */
  onValueChange?: (value: string) => void;
  /** The underlying <input>, for focus or a form library. */
  ref?: Ref<HTMLInputElement>;
};

/** What a body draws for the bare input: every input attribute (the ref included) to put on the element. */
export type InputBodyProps = {
  className: string;
  control: Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { ref?: Ref<HTMLInputElement> };
};

/** What a body draws for the textarea: the same, with the textarea's attributes. */
export type TextareaBodyProps = {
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

/* Where the pointer went down on a field that did not have focus yet, and the fields that kept focus while the
   window was away. */
const entering = new WeakMap<HTMLInputElement, number>();
const away = new WeakSet<HTMLInputElement>();

/**
 * For a field that already holds a value: going into it takes the whole value, so typing replaces it. A second press
 * places the caret, and a drag keeps what it selected. Put these on the input; call them first from handlers of your own.
 */
export const selectOnEnter = {
  onMouseDown: (e: MouseEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    if (e.button === 0 && el.ownerDocument.activeElement !== el) entering.set(el, e.clientX);
    else entering.delete(el);
  },
  /* A press selects a frame after its click. Going back into a field that still holds its last selection, the browser
     places its caret late, and a select() made during the click changes nothing and is then collapsed. */
  onFocus: (e: FocusEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    if (!away.delete(el) && !entering.has(el)) el.select();
  },
  onClick: (e: MouseEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const from = entering.get(el);
    entering.delete(el);
    if (from !== undefined && Math.abs(e.clientX - from) < 4)
      requestAnimationFrame(() => {
        if (el.ownerDocument.activeElement === el) el.select();
      });
  },
  onBlur: (e: FocusEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    entering.delete(el);
    /* Still the active element: the window lost focus, not the field. */
    if (el.ownerDocument.activeElement === el) away.add(el);
  },
};

/* Press, the cut: today's input. */
function PressInput({ className, control }: InputBodyProps) {
  return (
    <input
      data-body="press"
      className={[field, inputLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}

/**
 * The bare input, with no label. Use it in an inline form, such as an email field beside its submit button, and give it
 * an aria-label, because a placeholder is not a label. Every other input attribute goes through.
 */
export function Input({ onValueChange, onChange, className = "", ...rest }: InputProps) {
  const Body = byWorld(useMaterial(), { press: PressInput, flat: InputFlatBody, device: InputDeviceBody, plain: InputPlainBody, rack: InputRackBody, heat: InputHeatBody, matte: InputMatteBody });
  return <Body className={className} control={{ ...rest, onChange: onValueChange || onChange ? (e) => { onChange?.(e); onValueChange?.(e.currentTarget.value); } : undefined }} />;
}

/** The ids and text a labelled field needs: the control's id, the note under it, and what that note says. */
function useFieldParts(idProp: string | undefined, hint: ReactNode, error: ReactNode, describedBy: string | undefined) {
  const auto = useId();
  const id = idProp ?? auto;
  const note = error ?? hint;
  const noteId = `${id}-note`;
  return { id, note, noteId, describedBy: [describedBy, note ? noteId : undefined].filter(Boolean).join(" ") || undefined };
}

/* Press: the surface the field sits on is the plate already, so the label sits on it above the cut, the hint or the error under. */
function PressField({ id, labelId, noteId, label, note, error, disabled, children }: FieldBodyProps) {
  /* Press marks an error as its other fields do. Heat shares this frame and keeps its own words. */
  const marked = useMaterial() === "press";
  return (
    <div data-body="press" className="grid content-start gap-2">
      <label id={labelId} htmlFor={id} className={"text-small font-title " + (disabled ? "text-fg-disabled" : "text-fg")}>
        {label}
      </label>
      {children}
      {note && (
        <p id={noteId} className={"text-small " + (error ? (marked ? "flex gap-2 text-danger" : "text-danger") : "text-fg-subtle")}>
          {error && marked && (
            <span aria-hidden="true" className="flex h-[1lh] shrink-0 items-center text-danger-mark">
              <XCircleIcon size={16} />
            </span>
          )}
          {note}
        </p>
      )}
    </div>
  );
}

type ErrorWordsProps = {
  /** What is wrong and how to fix it. */
  children: ReactNode;
  /** The mark the line has always drawn before its words outside Matte: `true` for the 16px cross, or your own. Matte draws its cross either way. */
  mark?: boolean | ReactNode;
};

/* The words as given, after the cross where the line has one. */
function PressErrorWords({ children, mark }: ErrorWordsProps) {
  if (!mark) return children;
  return (
    <>
      {mark === true ? <XCircleIcon size={16} aria-hidden="true" className="shrink-0 text-danger-mark" /> : mark}
      <span className="min-w-0">{children}</span>
    </>
  );
}

/**
 * What goes inside a field's error line. The line itself (its id, its live role, its danger colour) is the caller's, so
 * it stays tied to the field. Matte draws its one look, a small cross and the words; elsewhere the words are as given.
 */
export function FieldErrorWords(props: ErrorWordsProps) {
  const Body = byWorld(useMaterial(), { press: PressErrorWords, matte: FieldErrorMatteBody });
  return <Body {...props} />;
}

/** The label above a control and the note under it, in the world's layout. TextField, Textarea and Select all use it. */
export function FieldFrame(props: FieldBodyProps) {
  const Body = byWorld(useMaterial(), { press: PressField, flat: FieldFlatBody, device: FieldDeviceBody, plain: FieldPlainBody, rack: FieldRackBody, matte: FieldMatteBody });
  return <Body {...props} />;
}

export type TextFieldProps = InputProps & {
  /** The label above the field. Required, because a placeholder is not a label. Clicking it focuses the input. */
  label: ReactNode;
  /** A hint for the field. Depth shows it while the field has focus; every world links it with aria-describedby. An error replaces it. */
  hint?: ReactNode;
  /** Shown as a mark and words in the danger color, and linked to the input with aria-describedby. Also sets aria-invalid. Say how to fix it. */
  error?: ReactNode;
};

/** A labelled text input. The label, the hint and the error are wired to the input for you; every other input attribute goes through. */
export function TextField({
  label,
  hint,
  error,
  id: idProp,
  "aria-describedby": describedByProp,
  className = "",
  ...rest
}: TextFieldProps) {
  const { id, note, noteId, describedBy } = useFieldParts(idProp, hint, error, describedByProp);
  return (
    <FieldFrame id={id} labelId={`${id}-label`} noteId={noteId} label={label} note={note} error={error} disabled={rest.disabled}>
      <Input id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={className} {...rest} />
    </FieldFrame>
  );
}

export type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  /** Called with the text each time it changes. onChange still works beside it. */
  onValueChange?: (value: string) => void;
  /** The label above the field. Required, because a placeholder is not a label. Clicking it focuses the textarea. */
  label: ReactNode;
  /** A hint for the field. Depth shows it while the field has focus; every world links it with aria-describedby. An error replaces it. */
  hint?: ReactNode;
  /** Shown as a mark and words in the danger color, and linked to the textarea with aria-describedby. Also sets aria-invalid. Say how to fix it. */
  error?: ReactNode;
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
  hint,
  error,
  onValueChange,
  onChange,
  rows = 4,
  id: idProp,
  "aria-describedby": describedByProp,
  className = "",
  ...rest
}: TextareaProps) {
  const { id, note, noteId, describedBy } = useFieldParts(idProp, hint, error, describedByProp);
  return (
    <FieldFrame id={id} labelId={`${id}-label`} noteId={noteId} label={label} note={note} error={error} disabled={rest.disabled}>
      <TextareaControl
        className={className}
        control={{
          id,
          rows,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy,
          ...rest,
          onChange: onValueChange || onChange ? (e) => { onChange?.(e); onValueChange?.(e.currentTarget.value); } : undefined,
        }}
      />
    </FieldFrame>
  );
}

/* Press, the cut: today's textarea. */
function PressTextarea({ className, control }: TextareaBodyProps) {
  return (
    <textarea
      data-body="press"
      className={[field, "block resize-y", textareaLook, "font-field", className].join(" ")}
      {...control}
    />
  );
}

function TextareaControl(props: TextareaBodyProps) {
  const Body = byWorld(useMaterial(), { press: PressTextarea, flat: TextareaFlatBody, device: TextareaDeviceBody, plain: TextareaPlainBody, rack: TextareaRackBody, heat: TextareaHeatBody, matte: TextareaMatteBody });
  return <Body {...props} />;
}
