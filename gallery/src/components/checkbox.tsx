/**
 * Checkbox and radio (taste/anatomies.md, Checkbox), plus a fieldset group for each.
 *
 * - Loud: the option's words. The box sits left of its words and the whole row is the target. Checked is an ink box
 *   with a tick; unchecked is a recessed box with no colour; some-but-not-all is a dash (`checked="mixed"`).
 * - A group has a grey legend above it and no frame around it. An error takes the group's help line, with a mark and
 *   words, as in Field; the line is a polite live region, so an error that appears is said once.
 * - Both are real <input> elements, so the role, Space, the arrow keys, form values and the mixed state come from the
 *   browser. Nothing is faked with ARIA.
 * - Props, Checkbox: `label`, `description`, `checked`, `onCheckedChange`, `disabled`, plus the input's own attributes
 *   (name, value, id, required, aria-*). An `aria-invalid` box turns its description into the error line.
 *   CheckboxGroup: `legend`, `options`, `value`, `onValueChange`, `error`, plus the fieldset's own (name, disabled,
 *   className). A group's boxes share its `name`.
 * - Press (R3, material.md 6): the drawn box and circle are the cut, what you put a mark into: --cut inside the
 *   --line-control edge with the top wall's shade (--cut-shade). On, an ink block (--fg) fills the box whole, lit only
 *   on its top edge, with the tick or dash in --canvas; a chosen radio takes a bead, a round raised block (--fg,
 *   --block-lift). A press sinks the block --press-depth. Never the accent (R6). An error swaps the edge for --danger.
 *   Disabled, it lies flat on --surface-2 with the hairline.
 * - The label sits on the right, --space-2 away, at the small size, and the whole row is clickable. The label is a
 *   real <label for>, stretched over the row, so its accessible name is only its text and the description is linked
 *   with aria-describedby.
 * - Motion: the instant tier. Fill, edge and the mark fade with color. The box never moves.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): checking a box pops it on fun mode's pop spring
 *   and the tick draws itself in. Only on a person's change, and only while it moves. Reduced motion turns it off.
 * - Touch: rows grow from 36 to 44px tall on coarse pointers.
 * - One contract, seven bodies (proposals/worlds.md, Bodies). This file is the contract: the props, the real <input>
 *   with its role, checked and mixed state, the label and description, the groups and the keys. It resolves them once
 *   into ChoiceBodyProps and renders the body the material picks (byWorld). PressBody, below, is the default.
 *   worlds/flat/checkbox.tsx is Depth's: a recessed box, the ink when on. worlds/device/checkbox.tsx is Device's: a
 *   square key in a well that latches down and lights its lamp when checked. worlds/rack/checkbox.tsx is Rack's: a
 *   small well that fills with the ink. worlds/heat/checkbox.tsx is Heat's: the ink block seated 2px in the cut.
 *   worlds/plain and worlds/matte draw their own. A frame that sets its own look draws its own body, not <html>'s.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type FieldsetHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { animate } from "motion/react";
import { ChoiceMatteBody } from "@/worlds/matte/checkbox";
import { byWorld, useFun, useMaterial } from "@/motion";
import { CheckIcon, XCircleIcon } from "@/components/icons";
import { ChoiceDeviceBody } from "@/worlds/device/checkbox";
import { ChoiceFlatBody } from "@/worlds/flat/checkbox";
import { ChoicePlainBody } from "@/worlds/plain/checkbox";
import { ChoiceRackBody } from "@/worlds/rack/checkbox";
import { ChoiceHeatBody } from "@/worlds/heat/checkbox";

/* What a group tells its items. Outside a group the defaults apply. */
type GroupState = { invalid: boolean };
const GroupContext = createContext<GroupState>({ invalid: false });

type RadioState = { name: string; value: string | undefined; select: (value: string) => void };
const RadioContext = createContext<RadioState | null>(null);

/* ------------------------------------------------------------------ the row */

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/* Press: the input is the cut, a place you put a mark into: a field's cut (--cut inside the --line-control edge, with
   --cut-shade), square for a checkbox and round for a radio. The ink is a separate block that fills it (below). The input
   sits above the label's stretched click area (z-1), so a click on the chip itself still lands on the input, as test
   tools expect. */
const cutBase =
  "peer matter-target relative z-1 col-start-1 row-start-1 m-0 size-5 shrink-0 cursor-pointer appearance-none self-start " +
  "aria-invalid:shadow-[inset_0_0_0_1px_var(--danger),var(--cut-shade)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border " + // forced colors drops box-shadow, so the edge becomes a real border
  focusRing;
const cut = cutBase + " bg-cut shadow-[inset_0_0_0_1px_var(--line-control),var(--cut-shade)]";

/* Hover and press, as a wash over the cut. It is not tied to the input's own :hover, because the row is the target. */
const wash =
  "pointer-events-none relative z-1 col-start-1 row-start-1 size-5 self-start bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] opacity-0 " +
  "transition-[opacity,background-color] duration-(--dur-instant) ease-matter " +
  "group-hover/choice:opacity-100 group-active/choice:bg-[color-mix(in_oklab,var(--fg)_10%,transparent)] group-active/choice:opacity-100 " +
  "peer-disabled:hidden";

/* Over a checked or mixed box the wash lies on the ink, where an --fg wash would not show, so there it is --canvas, as on
   the boards of 26 October. A checkbox only: a radio matches :indeterminate when nothing in its group is picked. */
const inkWash =
  " peer-checked:bg-[color-mix(in_oklab,var(--canvas)_12%,transparent)] group-active/choice:peer-checked:bg-[color-mix(in_oklab,var(--canvas)_20%,transparent)]" +
  " peer-indeterminate:bg-[color-mix(in_oklab,var(--canvas)_12%,transparent)] group-active/choice:peer-indeterminate:bg-[color-mix(in_oklab,var(--canvas)_20%,transparent)]";

/* The ink block: it fills the cut whole, at the cut's corners, so nothing of the cut shows round it and the box has one
   edge. Lit only on its top edge and casting nothing, because it is flush; an error keeps the --danger edge on it; under
   the hand it sinks --press-depth. The mark in it is --canvas. The block is shown by opacity, so it fades on the instant
   tier and never moves on its own. */
const block =
  "pointer-events-none relative z-1 col-start-1 row-start-1 grid size-5 place-items-center self-start rounded-control " +
  "bg-fg text-canvas opacity-0 shadow-[inset_0_1px_0_color-mix(in_oklab,white_20%,transparent)] " +
  "peer-aria-invalid:shadow-[inset_0_0_0_1px_var(--danger),inset_0_1px_0_color-mix(in_oklab,white_20%,transparent)] " +
  "transition-[opacity,transform] duration-(--dur-instant) ease-matter " +
  "group-active/choice:translate-y-(--press-depth) " +
  "peer-disabled:bg-surface-3 peer-disabled:text-fg-disabled peer-disabled:shadow-none forced-colors:border";

/* A chosen radio's bead: a round raised block in the cut, with the block's cast (--block-lift), 12px in a 20px circle. */
const bead =
  "pointer-events-none relative z-1 col-start-1 row-start-1 m-1 size-3 self-start rounded-pill bg-fg opacity-0 shadow-(--block-lift) " +
  "transition-[opacity,transform] duration-(--dur-instant) ease-matter peer-checked:opacity-100 " +
  "group-active/choice:translate-y-(--press-depth) group-active/choice:shadow-(--block-press) " +
  "peer-disabled:bg-fg-disabled peer-disabled:shadow-none forced-colors:bg-[CanvasText]";

/**
 * What the contract hands a body: the input resolved once. A body draws the control, the <input> (appearance: none)
 * and what sits beside it in the row's first cell; the row, the label and the description stay with the contract. A
 * body keeps the input's props whole (`input`: ref, id, type, checked, handlers, aria-*), says the state without color
 * alone, and carries data-body on the input.
 */
export type ChoiceBodyProps = {
  /** "checkbox" has a mixed state; a "radio" does not (it matches :indeterminate whenever its group is empty). */
  kind: "checkbox" | "radio";
  /** The input's props, without a className: the body draws it. */
  input: ComponentProps<"input">;
  /** The tick's ref, which fun mode draws in. A body that has no tick leaves it alone. */
  tick: Ref<HTMLSpanElement>;
};

/** Press, the default body: a cut. Checked, an ink block fills it; a chosen radio takes a raised ink bead. */
function PressBody({ kind, input, tick }: ChoiceBodyProps) {
  if (kind === "radio") {
    return (
      <>
        <input {...input} data-body="press" className={cut + " rounded-pill"} />
        <span aria-hidden="true" className={wash + " rounded-pill"} />
        <span aria-hidden="true" className={bead} />
      </>
    );
  }
  return (
    <>
      <input {...input} data-body="press" className={cut + " rounded-control"} />
      <span ref={tick} aria-hidden="true" className={block + " peer-checked:opacity-100 peer-indeterminate:opacity-0"}>
        <CheckIcon />
      </span>
      <span aria-hidden="true" className={block + " peer-indeterminate:opacity-100"}>
        <DashGlyph />
      </span>
      {/* The wash lies over the ink, so a checked box still answers the hand. */}
      <span aria-hidden="true" className={wash + " rounded-control" + inkWash} />
    </>
  );
}

/** The dash for the mixed state: 16px, 1.5px stroke, like the other icons. */
function DashGlyph() {
  return (
    <svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M4.5 8h7" />
    </svg>
  );
}

type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> & {
  kind: "checkbox" | "radio";
  label: ReactNode;
  description?: ReactNode;
  invalid?: boolean;
  indeterminate?: boolean;
  ref?: Ref<HTMLInputElement>;
};

function Choice({
  kind,
  label,
  description,
  invalid: invalidProp,
  indeterminate = false,
  id: idProp,
  "aria-describedby": describedByProp,
  className = "",
  ref,
  ...rest
}: ChoiceProps) {
  const group = useContext(GroupContext);
  const invalid = invalidProp ?? group.invalid;
  const auto = useId();
  const id = idProp ?? auto;
  const descriptionId = description ? `${id}-description` : undefined;

  /* The mixed state is a DOM property, not an attribute. Set it after every render, because a click clears it. */
  const input = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (input.current && kind === "checkbox") input.current.indeterminate = indeterminate;
  });
  const setRef = useCallback(
    (el: HTMLInputElement | null) => {
      input.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    },
    [ref],
  );

  /* Fun mode: a box a person checks pops, and its tick draws in. Inline styles only while it moves, then cleared. */
  const material = useMaterial();
  const fun = useFun();
  const tick = useRef<HTMLSpanElement>(null);
  const onChange = rest.onChange;
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange?.(e);
    const box = input.current;
    const path = tick.current?.querySelector("path");
    if (!fun || kind !== "checkbox" || !e.target.checked || !box || !path || !tick.current) return;
    const mark = tick.current;
    path.setAttribute("pathLength", "1");
    path.style.strokeDasharray = "1";
    animate(path, { strokeDashoffset: [1, 0] }, fun.tick).then(() => {
      path.removeAttribute("pathLength");
      path.style.strokeDasharray = "";
      path.style.strokeDashoffset = "";
    });
    animate([box, mark], { scale: [0.8, 1] }, fun.pop).then(() => {
      box.style.transform = "";
      mark.style.transform = "";
    });
  };

  const Body = byWorld(material, { press: PressBody, flat: ChoiceFlatBody, device: ChoiceDeviceBody, plain: ChoicePlainBody, rack: ChoiceRackBody, heat: ChoiceHeatBody, matte: ChoiceMatteBody });
  const device = material === "device";
  const inputProps: ComponentProps<"input"> = {
    ref: setRef,
    id,
    type: kind,
    "aria-invalid": invalid || undefined,
    "aria-describedby": [describedByProp, descriptionId].filter(Boolean).join(" ") || undefined,
    ...rest,
    onChange: handleChange,
  };
  /* A box of its own that is invalid says why in its description: the error line, a mark and words, as in Field. */
  const error = invalidProp && description;
  return (
    <div className={"group/choice relative grid w-fit select-none grid-cols-[auto_1fr] gap-x-2 py-2 pointer-coarse:py-3 " + className}>
      <Body kind={kind} input={inputProps} tick={tick} />
      {/* The label is stretched over the whole row, so a click anywhere in it toggles the input. */}
      <label
        htmlFor={id}
        className={
          "col-start-2 row-start-1 min-h-5 cursor-pointer text-small font-title text-fg after:absolute after:inset-0 peer-disabled:cursor-not-allowed peer-disabled:text-fg-disabled" +
          (device ? " pt-0.5" : "") // Device's key is 24px, so the first line sits 2px lower to meet its middle
        }
      >
        {label}
      </label>
      {description && (
        <p
          id={descriptionId}
          /* A disabled box keeps its description readable: it is often what says why the box is off-limits. status-ok: field error */
          className={"col-start-2 row-start-2 mt-1 text-small " + (error ? "flex items-center gap-2 text-danger" : "text-fg-subtle")}
        >
          {error && <XCircleIcon size={16} aria-hidden="true" className="shrink-0 text-danger-mark" />}
          {error ? <span>{description}</span> : description}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ checkbox */

/** On, off, or "mixed": some but not all of the boxes it stands for are on. */
export type CheckedState = boolean | "mixed";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "checked" | "onChange" | "children"> & {
  /** The option's words, on the right of the box. Required, because a box alone has no name. The whole row is the target. */
  label: ReactNode;
  /** A grey line under the words. It is linked to the input with aria-describedby. With `aria-invalid`, it is the error: a mark and words in the danger colour. */
  description?: ReactNode;
  /** On, off, or "mixed" for a select-all box while only some of its items are on (a dash). Leave it out to let the box keep its own state (`defaultChecked` sets where it starts). */
  checked?: CheckedState;
  /** Called with the new state when a person checks or unchecks the box. A "mixed" box turns on. */
  onCheckedChange?: (checked: boolean) => void;
  /** Mutes the box and its words, and skips it in the tab order. In a group, disable the fieldset instead. */
  disabled?: boolean;
  /** The underlying <input>, for focus or a form library. */
  ref?: Ref<HTMLInputElement>;
};

/** One checkbox with its words. Every other input attribute (name, value, id, required, aria-*) goes through. */
export function Checkbox({ label, description, checked, onCheckedChange, "aria-invalid": ariaInvalid, ...rest }: CheckboxProps) {
  const invalid = ariaInvalid === true || ariaInvalid === "true" ? true : undefined;
  return (
    <Choice
      kind="checkbox"
      label={label}
      description={description}
      indeterminate={checked === "mixed"}
      invalid={invalid}
      {...(checked === undefined ? {} : { checked: checked === true })}
      onChange={(e) => onCheckedChange?.(e.currentTarget.checked)}
      {...rest}
    />
  );
}

/* ---------------------------------------------------------------------- radio */

export type RadioProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "value"> & {
  /** The label, on the right of the circle. Required, because a circle alone has no name. The whole row is clickable. */
  label: ReactNode;
  /** What this radio stands for. In a RadioGroup it is what onValueChange gets, and it is the value a form sends. */
  value: string;
  /** A line of detail under the label. It is linked to the input with aria-describedby. */
  description?: ReactNode;
  /** Draws the error edge and sets aria-invalid. In a RadioGroup this follows the group's error. */
  invalid?: boolean;
  /** The underlying <input>, for focus or a form library. */
  ref?: Ref<HTMLInputElement>;
};

/** One radio with its label. Put two or more in a RadioGroup, which gives them a shared name so the arrow keys move between them. */
export function Radio({ label, value, description, invalid, onChange, ...rest }: RadioProps) {
  const group = useContext(RadioContext);
  return (
    <Choice
      kind="radio"
      label={label}
      value={value}
      description={description}
      invalid={invalid}
      {...rest}
      {...(group
        ? {
            name: group.name,
            checked: group.value === value,
            onChange: (e: ChangeEvent<HTMLInputElement>) => {
              onChange?.(e);
              group.select(value);
            },
          }
        : { onChange })}
    />
  );
}

/* --------------------------------------------------------------------- groups */

/* A fieldset with a grey legend, the options, and a help line that an error takes, with a mark and words. No frame. */
function GroupShell({
  row = false,
  legend,
  help,
  error,
  fieldset,
  children,
}: {
  legend: ReactNode;
  help: ReactNode;
  error: ReactNode;
  fieldset: FieldsetHTMLAttributes<HTMLFieldSetElement>;
  children: ReactNode;
  /** The options run in a row (Device's radio keys, side by side). */
  row?: boolean;
}) {
  const noteId = useId();
  const note = error ?? help;
  const { className = "", disabled, ...rest } = fieldset;
  return (
    <fieldset {...rest} disabled={disabled} aria-describedby={note ? noteId : undefined} className={"m-0 min-w-0 border-0 p-0 " + className}>
      <legend className={"p-0 text-small " + (disabled ? "text-fg-disabled" : "text-fg-muted")}>{legend}</legend>
      <div className={row ? "flex flex-wrap gap-x-5" : "grid justify-items-start"}>{children}</div>
      {/* Always in the document and in the accessibility tree, so an error that appears is said once, politely. With
          nothing to say it is visually hidden (never display:none, which would drop the live region) and takes no room. */}
      <p id={noteId} aria-live="polite" className={note ? "flex items-center gap-2 text-small " + (error ? "text-danger" : "text-fg-subtle") : "sr-only"}>
        {error ? <XCircleIcon size={16} aria-hidden="true" className="shrink-0 text-danger-mark" /> : null}
        {note ? <span>{note}</span> : null}
      </p>
    </fieldset>
  );
}

/** One option in a CheckboxGroup. */
export type CheckboxOption = {
  /** What the option stands for: what `value` holds when it is on, and what a form sends. */
  value: string;
  /** The option's words. */
  label: ReactNode;
  /** A grey line under the words. */
  description?: ReactNode;
  /** Mutes this one option and skips it in the tab order. */
  disabled?: boolean;
};

export type CheckboxGroupProps = Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "children" | "onChange" | "defaultValue"> & {
  /** The group's name, in grey above the boxes and read out with each one. Required. */
  legend: ReactNode;
  /** The boxes, in order. */
  options: CheckboxOption[];
  /** The values that are on, when you control the group. Leave it out and the group keeps its own, starting empty. */
  value?: string[];
  /** Called with every value that is on, in the options' order, each time a box changes. */
  onValueChange?: (value: string[]) => void;
  /** Takes the group's help line, with a mark and words in the danger colour, and marks every box invalid. It is said once, politely. Say how to fix it. */
  error?: ReactNode;
};

/** Boxes that belong together, in one fieldset with a grey legend and no frame. The fieldset's `name` goes to every box, and `disabled` mutes them all. */
export function CheckboxGroup({ legend, options, value: valueProp, onValueChange, error, name, ...fieldset }: CheckboxGroupProps) {
  const [inner, setInner] = useState<string[]>([]);
  const value = valueProp ?? inner;
  const set = (v: string, on: boolean) => {
    const next = options.map((o) => o.value).filter((x) => (x === v ? on : value.includes(x)));
    setInner(next);
    onValueChange?.(next);
  };
  return (
    <GroupContext.Provider value={{ invalid: !!error }}>
      <GroupShell legend={legend} help={undefined} error={error} fieldset={{ ...fieldset, name }}>
        {options.map((o) => (
          <Checkbox
            key={o.value}
            name={name}
            value={o.value}
            label={o.label}
            description={o.description}
            disabled={o.disabled}
            checked={value.includes(o.value)}
            onCheckedChange={(on) => set(o.value, on)}
          />
        ))}
      </GroupShell>
    </GroupContext.Provider>
  );
}

export type RadioGroupProps = {
  /** The group's name, in grey above the options and read out with each one. Required. */
  legend: ReactNode;
  /** The radios' shared name, which is what makes the arrow keys move between them and what a form sends. Made up for you when left out. */
  name?: string;
  /** The value of the selected radio, when you control it. Pair it with onValueChange. */
  value?: string;
  /** The value that starts selected when you do not control it. */
  defaultValue?: string;
  /** Called with the picked radio's value each time the selection changes, by click, tap or arrow key. */
  onValueChange?: (value: string) => void;
  /** A hint under the group. An error replaces it. */
  help?: ReactNode;
  /** Takes the help line, with a mark and words in the danger colour, said once, politely. Also marks every radio invalid. Say how to fix it. */
  error?: ReactNode;
  /** Disables every radio in the group, through the fieldset. */
  disabled?: boolean;
  /** Extra classes for the fieldset, such as a width. */
  className?: string;
  /** The Radio elements. */
  children: ReactNode;
};

/** Radios that share one choice, in one fieldset with a legend. Native radios already group by name, so the arrow keys and Tab work without code. */
export function RadioGroup({
  legend,
  name: nameProp,
  value: valueProp,
  defaultValue,
  onValueChange,
  help,
  error,
  disabled,
  className = "",
  children,
}: RadioGroupProps) {
  const auto = useId();
  const row = useMaterial() === "device";
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const select = (v: string) => {
    setInner(v);
    onValueChange?.(v);
  };
  return (
    <RadioContext.Provider value={{ name: nameProp ?? auto, value, select }}>
      <GroupContext.Provider value={{ invalid: !!error }}>
        <GroupShell row={row} legend={legend} help={help} error={error} fieldset={{ disabled, className }}>
          {children}
        </GroupShell>
      </GroupContext.Provider>
    </RadioContext.Provider>
  );
}
