/**
 * NumberField: a number someone sets, such as seats on a plan, a limit or a size (taste/anatomies.md, "Number field").
 * The loud thing is the number, in ink with tabular figures. Everything else is quiet.
 *
 * - Five props: label, value, onValueChange, range ({ min, max, step }) and unit, plus what a native input takes
 *   (defaultValue, name, required, disabled, id, className, aria-label, aria-describedby, aria-invalid). One height,
 *   44px, like every field. No format, help, error, size or hideLabel: a field with no visible label takes aria-label.
 * - The label sits above and the field is Field's (FieldFrame and the world's field). The unit sits after the number
 *   inside the field, in the subtle ink, drawn aria-hidden and said in aria-valuetext.
 * - Out of range says the limit in words on the note line under the field ("Up to 64 GB", "At least 1 seat"), with
 *   the danger mark, and keeps what you typed until you leave the field; then the number is kept between min and max.
 *   The note is also said once in a polite status. A value that a parent holds out of range says the same. While you
 *   type it waits for a pause, so "1" on the way to "12" is not told off.
 * - Typing is free: what is typed is read when the field is left or Enter is pressed, in the page's locale (group
 *   separators, a comma decimal). Then it is kept in range and put on the step. Text that is not a number goes back to
 *   the last value. Empty is allowed unless `required`, and gives null. A step with decimals shows them ("0.5" steps
 *   show one place).
 * - Keys: ↑ and ↓ always step, Shift with them or Page Up and Page Down step ten times, Home and End go to min and max.
 * - Steppers: − and +. A press steps once; held, it repeats after 400ms, every 70ms, until it lets go or reaches the
 *   bound, where its button is disabled. They are not Tab stops (the arrow keys do the same in the field), and pressing
 *   one leaves focus where it was.
 * - Motion: none of its own. The edge fades on the instant tier, as a field's does; the value changes at once.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): a step by a stepper or a key kicks the number the
 *   way it went and it lands on fun mode's pop spring. Transform only. Reduced motion turns it off.
 * - Bodies (proposals/worlds.md, Bodies): the component resolves the value, the keys and the hold into
 *   NumberFieldBodyProps and renders the body the material picks (byWorld). Depth (worlds/flat/number-field.tsx) is
 *   Field's recessed field with the number and its unit, and − and + show only when reached for: on hover or focus,
 *   always on a touch screen. Press is the cut with a rocker block beside it, below. Device is one field with a key
 *   at each end; Rack a value box with small flat keys beside it; Heat a square box with square keys. Each body
 *   carries data-body on its field and never changes a prop, a key or what a screen reader hears.
 * - Accessibility: the input is a spinbutton named by the label, with aria-valuenow, -valuemin, -valuemax and the
 *   value and unit as aria-valuetext. The steppers are named "Decrease seats" and "Increase seats". The note is linked
 *   with aria-describedby and sets aria-invalid.
 */
import { useEffect, useId, useMemo, useRef, useState, type ComponentProps,
  type CSSProperties, type KeyboardEvent, type MouseEventHandler, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { animate } from "motion/react";
import { NumberFieldMatteBody } from "@/worlds/matte/number-field";
import { NumberFieldPlainBody } from "@/worlds/plain/number-field";
import { byWorld, useFun, useMaterial } from "@/motion";
import { MinusIcon, PlusIcon, XCircleIcon } from "@/components/icons";
import { FieldErrorWords, FieldFrame, selectOnEnter } from "@/components/input";
import { NumberFieldDeviceBody } from "@/worlds/device/number-field";
import { NumberFieldFlatBody } from "@/worlds/flat/number-field";
import { NumberFieldRackBody } from "@/worlds/rack/number-field";
import { NumberFieldHeatBody } from "@/worlds/heat/number-field";

/* The Input's cut (floor, line, shade), on a wrapper that holds the text and the steppers. The ring follows the text only. */
const FIELD =
  "matter-edge relative flex w-full min-w-0 items-center rounded-control bg-field font-field font-normal text-field-ink " +
  "shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)] " +
  "transition-[box-shadow] duration-(--dur-instant) ease-matter " +
  "has-[input:focus-visible]:shadow-[inset_0_0_0_1px_var(--focus),var(--field-shade),var(--focus-ring)] " +
  "data-[invalid]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)] " +
  "data-[invalid]:has-[input:focus-visible]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)] " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:text-fg-disabled data-[disabled]:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-solid forced-colors:has-[input:focus-visible]:outline-offset-2";

/** The classes the one size gives a body: the field's height, the text's size, the air before it and the steppers' size. */
export type NumberFieldSizeClasses = { field: string; type: string; pad: string; step: string };

/* One height, 44px, as every field: the steppers are 36px blocks 4px inside it. */
const SIZE: NumberFieldSizeClasses = { field: "h-control-md", type: "text-body", pad: "pl-control-pad-md", step: "size-9" };

/**
 * What every body of the NumberField draws (proposals/worlds.md, Bodies): the field between the label and the note. It
 * is resolved once by NumberField, which owns the value, the keys, the hold and the fun mode, so a body only lays out
 * and styles. `input` is the spinbutton's props without a class; the body adds its own and attaches `inputRef`.
 * `minus` and `plus` are the stepper buttons' props without a class or children. Each body carries data-body on its
 * root, the field.
 */
export type NumberFieldBodyProps = {
  /** The size's classes. */
  sz: NumberFieldSizeClasses;
  /** Out of range, or the host says the value is invalid. */
  invalid: boolean;
  disabled: boolean;
  /** The word after the number, drawn aria-hidden. */
  unit?: string;
  /** The spinbutton's attributes and handlers. */
  input: ComponentProps<"input">;
  inputRef: RefObject<HTMLInputElement | null>;
  /** The − button's attributes and handlers. */
  minus: ComponentProps<"button">;
  /** The + button's attributes and handlers. */
  plus: ComponentProps<"button">;
  /** A press on the field's air focuses the text; a press on a stepper does not. */
  onFieldClick: MouseEventHandler<HTMLDivElement>;
};

/* The cut is the Input's field with nothing inside its end: the figure alone, on the --cut floor. */
const CUT = FIELD;

/* The rocker: one raised block beside the cut, split in two halves with a seam between. Each half is its own button on
   the block's material (--block, --block-lift) and the control radius on its outer corners; the corners at the seam are square.
   Pressed, a half sinks --press-depth and the cast tightens (--block-press) while
   its partner lifts a touch (the rocker tips toward the side pressed). The sink is transitioned as `translate`, which
   Tailwind's translate-y-* sets; the cast swaps at once (R2). At its bound a half lies flat (no lift, no fill,
   --fg-disabled) in the socket the block leaves, so the end that cannot move reads as such. */
const HALF =
  "matter-target relative grid h-full aspect-square shrink-0 place-items-center select-none [-webkit-tap-highlight-color:transparent] " +
  "matter-press " +
  "enabled:cursor-pointer enabled:bg-block enabled:text-fg enabled:shadow-(--block-lift) enabled:forced-colors:border " +
  "enabled:hover:bg-(--block-hover) " +
  "enabled:active:shadow-(--block-press) enabled:active:translate-y-(--press-sink) " +
  "disabled:cursor-not-allowed disabled:bg-slot disabled:text-fg-disabled disabled:shadow-(--tray-shade) forced-colors:border";
const HALF_MINUS = " rounded-l-control rounded-r-none group-has-[[data-dir=plus]:enabled:active]/rocker:enabled:-translate-y-px";
const HALF_PLUS = " rounded-r-control rounded-l-none group-has-[[data-dir=minus]:enabled:active]/rocker:enabled:-translate-y-px";

/** Press, the cut for the figure and a rocker block beside it, − and + its two halves. */
function PressBody({ sz, invalid, disabled, unit, input, inputRef, minus, plus, onFieldClick }: NumberFieldBodyProps) {
  return (
    <div data-body="press" className={"flex min-w-0 items-stretch gap-2 " + sz.field} onClick={onFieldClick}>
      <div data-invalid={invalid ? "" : undefined} data-disabled={disabled ? "" : undefined} className={CUT + " flex-1 pr-1"}>
        <input
          ref={inputRef}
          {...input}
          className={
            "h-full min-h-6 min-w-[calc(2ch+var(--control-pad-md))] max-w-full field-sizing-content not-supports-[field-sizing:content]:w-(--nf-w) bg-transparent tabular-nums outline-none placeholder:text-field-ink-subtle disabled:cursor-not-allowed " +
            "pointer-coarse:text-(length:--control-text-lg) " +
            sz.pad +
            " " +
            sz.type
          }
        />
        {unit && (
          <span aria-hidden="true" className={"shrink-0 pr-2 pl-1 pointer-coarse:text-(length:--control-text-lg) " + (disabled ? "text-fg-disabled " : "text-field-ink-subtle ") + sz.type}>
            {unit}
          </span>
        )}
      </div>
      <div className="group/rocker flex shrink-0 gap-px">
        <button {...minus} data-dir="minus" className={HALF + HALF_MINUS}>
          <MinusIcon />
        </button>
        <button {...plus} data-dir="plus" className={HALF + HALF_PLUS}>
          <PlusIcon />
        </button>
      </div>
    </div>
  );
}

const HOLD_DELAY = 400; // ms before a held stepper starts repeating
const HOLD_EVERY = 70; // ms between repeats
const PAUSE = 900; // ms without a keystroke before a typed number hears its limit
const KICK = 4; // fun mode: px a step starts the number from, the way it went

/** The decimals a step has, so 0.1 + 0.2 lands on 0.3 and not 0.30000000000000004. */
const decimalsOf = (n: number) => {
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return s.includes(".") ? s.split(".")[1]!.length : 0;
};

/** The numbers a field takes. Every field is optional: no bounds, in steps of 1. */
export type NumberFieldRange = {
  /** The lowest value. − is disabled at it, Home goes to it, and below it the note says "At least …". */
  min?: number;
  /** The highest value. + is disabled at it, End goes to it, and above it the note says "Up to …". */
  max?: number;
  /** How much one step moves, and the grid a typed value is put on (from min, or from 0). Its decimals are shown. */
  step?: number;
};

export type NumberFieldProps = {
  /** The label above the field. It names the field and its steppers ("Increase seats"). Leave it out only where the row already says what the number is, such as a cart line's quantity, and pass aria-label. */
  label?: ReactNode;
  /** The value, or null when the field is empty. Pair it with onValueChange. Leave it out and the field keeps its own. */
  value?: number | null;
  /** Called with the new value after a step, a key or a typed number is read. */
  onValueChange?: (value: number | null) => void;
  /** The bounds and the step: { min, max, step }. */
  range?: NumberFieldRange;
  /** A word after the number, in grey: "seats", "GB", "%". */
  unit?: string;
  /** The value to start with when you do not control it. */
  defaultValue?: number | null;
  /** Empty is not allowed: leaving the field empty goes back to the last value. */
  required?: boolean;
  disabled?: boolean;
  /** The field name a form sends the value under, as a plain number. */
  name?: string;
  /** The id of the input, when you need your own. */
  id?: string;
  /** Extra classes for the whole component, such as a max width. */
  className?: string;
  /** Names the field when there is no visible label. */
  "aria-label"?: string;
  /** Your own note under the field (an error you draw), linked beside the field's own. */
  "aria-describedby"?: string;
  /** Marks the field invalid from outside, with your own words linked by aria-describedby. */
  "aria-invalid"?: boolean;
};

/** A labelled number: steps by key, by press or by hold, says out of range in words, and reads what is typed in the page's locale. */
export function NumberField({
  label,
  value: valueProp,
  onValueChange,
  range = {},
  unit,
  defaultValue = null,
  required = false,
  disabled = false,
  name,
  id: idProp,
  className = "",
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
}: NumberFieldProps) {
  const { min, max, step = 1 } = range;
  const auto = useId();
  const id = idProp ?? auto;
  const noteId = `${id}-note`;
  const [inner, setInner] = useState<number | null>(defaultValue);
  const value = valueProp !== undefined ? valueProp : inner;
  const input = useRef<HTMLInputElement>(null);

  const places = decimalsOf(step);
  const formatter = useMemo(() => new Intl.NumberFormat(undefined, { minimumFractionDigits: places, maximumFractionDigits: Math.max(places, 3) }), [places]);
  /* The page locale's own marks, so "1.234,5" reads as 1234.5 in German and "1,234.5" in English. */
  const marks = useMemo(() => {
    const parts = new Intl.NumberFormat(undefined).formatToParts(-12345.6);
    const of = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    return { group: of("group"), decimal: of("decimal") || "." };
  }, []);
  const show = (n: number | null) => (n === null ? "" : formatter.format(n));

  /* While someone types, the field holds their text; otherwise it shows the value, formatted. */
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? show(value);

  const fit = (n: number) => {
    const base = min ?? 0;
    const dp = Math.max(places, decimalsOf(base));
    let v = Math.round((n - base) / step) * step + base;
    v = Number(v.toFixed(dp));
    if (min !== undefined) v = Math.max(min, v);
    if (max !== undefined) v = Math.min(max, v);
    return v;
  };

  const set = (next: number | null) => {
    if (valueProp === undefined) setInner(next);
    if (next !== value) onValueChange?.(next);
  };

  const parse = (raw: string): number | null | undefined => {
    let s = raw.trim();
    if (!s) return null;
    if (marks.group) s = s.split(marks.group).join("");
    s = s.replace(/[\s  ]/g, "").split(marks.decimal).join(".");
    s = s.replace(/[−‒–]/g, "-").replace(/[^\d.-]/g, "");
    if (!s || s === "-" || s === ".") return undefined;
    const n = Number(s);
    return Number.isFinite(n) ? n : undefined;
  };

  const commit = () => {
    if (draft === null) return;
    const n = parse(draft);
    setDraft(null);
    if (n === undefined || (n === null && required)) return; // not a number: back to the last value
    set(n === null ? null : fit(n));
  };

  /* Out of range, said in words: what is being typed, else the value a parent holds. */
  const typed = draft !== null ? parse(draft) : value;
  const unitText = unit ? ` ${unit}` : "";
  const limit =
    typeof typed === "number" && max !== undefined && typed > max
      ? `Up to ${show(max)}${unitText}`
      : typeof typed === "number" && min !== undefined && typed < min
        ? `At least ${show(min)}${unitText}`
        : null;

  /* Only its first showing waits: once up, it follows the typing. */
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (draft === null || !limit) return setPaused(false);
    if (paused) return;
    const wait = window.setTimeout(() => setPaused(true), PAUSE);
    return () => window.clearTimeout(wait);
  }, [draft, limit, paused]);
  const note = draft === null || paused ? limit : null;

  /* Fun mode: the number lands from the way it went. */
  const fun = useFun();
  const kick = (dir: number) => {
    if (fun && input.current && dir) void animate(input.current, { y: [dir > 0 ? KICK : -KICK, 0] }, fun.pop);
  };

  const stepBy = (times: number) => {
    const from = value ?? (times > 0 ? (min ?? 0) - step : (max ?? 0) + step);
    setDraft(null);
    const next = fit(from + times * step);
    set(next);
    if (fun) kick(Math.sign(next - (value ?? next - times)));
  };

  const atMin = min !== undefined && value !== null && value <= min;
  const atMax = max !== undefined && value !== null && value >= max;

  const jumpTo = (bound: number) => {
    setDraft(null);
    set(bound);
    if (fun) kick(Math.sign(bound - (value ?? bound)));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const times = e.shiftKey ? 10 : 1;
    switch (e.key) {
      case "ArrowUp":
        stepBy(times);
        break;
      case "ArrowDown":
        stepBy(-times);
        break;
      case "PageUp":
        stepBy(10);
        break;
      case "PageDown":
        stepBy(-10);
        break;
      case "Home":
        if (min === undefined) return;
        jumpTo(min);
        break;
      case "End":
        if (max === undefined) return;
        jumpTo(max);
        break;
      case "Enter":
        commit();
        return;
      default:
        return;
    }
    e.preventDefault();
  };

  /* Held steppers repeat. The latest stepBy is read through a ref, so a repeat sees the value the last one set. */
  const latest = useRef(stepBy);
  latest.current = stepBy;
  const timers = useRef<{ delay?: number; every?: number }>({});
  const stop = () => {
    window.clearTimeout(timers.current.delay);
    window.clearInterval(timers.current.every);
    timers.current = {};
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (atMin || atMax) stop(); // the bound ends a hold
  }, [atMin, atMax]);
  /* A press with a pointer steps on pointerdown; the click that follows must not step again. */
  const pointerStep = useRef(false);

  const named = typeof label === "string" ? label : ariaLabel;
  const stepperProps = (dir: 1 | -1): ComponentProps<"button"> => {
    const bound = dir < 0 ? atMin : atMax;
    const word = dir < 0 ? "Decrease" : "Increase";
    return {
      type: "button",
      tabIndex: -1,
      "aria-label": named ? `${word} ${named.toLowerCase()}` : word,
      "aria-controls": id,
      disabled: disabled || bound,
      onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return;
        e.preventDefault(); // focus stays where it was
        pointerStep.current = true;
        latest.current(dir);
        timers.current.delay = window.setTimeout(() => {
          timers.current.every = window.setInterval(() => latest.current(dir), HOLD_EVERY);
        }, HOLD_DELAY);
      },
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      onClick: () => {
        /* A screen reader or a keyboard activates without a pointer. */
        if (pointerStep.current) pointerStep.current = false;
        else stepBy(dir);
      },
    };
  };

  const material = useMaterial();
  const Body = byWorld(material, { press: PressBody, flat: NumberFieldFlatBody, device: NumberFieldDeviceBody, rack: NumberFieldRackBody, heat: NumberFieldHeatBody, plain: NumberFieldPlainBody, matte: NumberFieldMatteBody });
  const valueText = value === null ? undefined : `${show(value)}${unitText}`;
  const invalid = !!note || !!ariaInvalid;

  const field = (
    <Body
      sz={SIZE}
      invalid={invalid}
      disabled={disabled}
      unit={unit}
      inputRef={input}
      input={{
        id,
        type: "text",
        inputMode: places > 0 ? "decimal" : "numeric",
        role: "spinbutton",
        autoComplete: "off",
        spellCheck: false,
        "aria-label": label ? undefined : ariaLabel,
        "aria-valuenow": value ?? undefined,
        "aria-valuemin": min,
        "aria-valuemax": max,
        "aria-valuetext": valueText,
        "aria-invalid": invalid || undefined,
        "aria-describedby": [describedBy, note ? noteId : undefined].filter(Boolean).join(" ") || undefined,
        "aria-required": required || undefined,
        /* The width for a body whose unit follows the number, where field-sizing is missing: tabular digits are 1ch. */
        style: { "--nf-w": `calc(${Math.max(2, text.length)}ch + 2px + var(--control-pad-md))` } as CSSProperties,
        disabled,
        value: text,
        onChange: (e) => setDraft(e.target.value),
        ...selectOnEnter,
        onBlur: (e) => {
          selectOnEnter.onBlur(e);
          commit();
        },
        onKeyDown,
      }}
      minus={stepperProps(-1)}
      plus={stepperProps(1)}
      onFieldClick={(e) => {
        /* A press on the field's air focuses the text; a press on a stepper leaves focus where it was, so a phone's
           keyboard does not open under a thumb that is only stepping. */
        if (!(e.target as Element).closest("button")) input.current?.focus();
      }}
    />
  );

  return (
    <div className={"min-w-0 " + className}>
      {label ? (
        <FieldFrame id={id} labelId={`${id}-label`} noteId={noteId} label={label} note={note} error={note} disabled={disabled}>
          {field}
        </FieldFrame>
      ) : (
        <div className="grid gap-2">
          {field}
          {note && (
            <p id={noteId} className={material === "press" ? "flex gap-2 text-small text-danger" : "text-small text-danger"}>
              {material === "press" && (
                <span aria-hidden="true" className="flex h-[1lh] shrink-0 items-center text-danger-mark">
                  <XCircleIcon size={16} />
                </span>
              )}
              <FieldErrorWords>{note}</FieldErrorWords>
            </p>
          )}
        </div>
      )}
      {/* The limit, said once when it appears. */}
      <span role="status" className="sr-only">
        {note}
      </span>
      {name && <input type="hidden" name={name} value={value ?? ""} />}
    </div>
  );
}
