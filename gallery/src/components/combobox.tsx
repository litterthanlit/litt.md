/**
 * Combobox: type to find one value, or several, in a long list (anatomies.md, "Combobox"): a client, a framework, a
 * teammate. Select is for a short fixed list, and Command menu is for actions.
 *
 * - Loud: what you typed, then the first match. The field is Field's recessed field (the Input's cut, 44px, 16px text
 *   on coarse pointers) with the label above it, drawn as Input draws its own. The text is the query. A 16px chevron button in
 *   --fg-subtle sits at the end and opens and closes the list; it never turns. Under Device the field is an outlined box, through
 *   the --field tokens.
 * - The list: typing filters it in the original order, ignoring case and accents, and lights the first match. Each
 *   option is grey with the letters you typed in ink at the title weight, so the eye goes from the query to the
 *   match. The lit option is a soft fill; the picked one carries a check. Group labels are grey. No match says so in
 *   one grey line ("Nothing called teel"), never an empty box.
 * - multiple: the picks sit in the field before the query as Tags, drawn by Tag in each world. Each Tag's × is Tag's
 *   own (TagRemove: the 12px cross in a 24px box under a mouse, a 44px box on a coarse pointer), shown when the pointer
 *   is over the Tag or the × has focus, and always on a coarse pointer. Past three picks they fold into words ("Four
 *   chosen"), with the names kept for screen readers. A pick clears the query and keeps the list open, and picking a
 *   picked option again removes it. Backspace in an empty query removes the last pick. ArrowLeft at the start of the query walks into the remove
 *   buttons, which are not Tab stops, so the field stays one Tab stop.
 * - The list is anchored under the field and flipped above it (and its label) when there is no room, as wide as the field: the Menu's
 *   panel (glass at the surface radius with the 4px inset, 44px rows, one gliding highlight from glide.tsx), at most
 *   eight rows, then it scrolls inside. Opened inside glass (a dialog, a sheet, the header, a popover) it is solid
 *   (bg-surface-2 + shadow-float), found from the DOM when it opens.
 * - Behavior: the combobox and listbox pattern. Focus stays in the field and aria-activedescendant names the lit
 *   option; rows never take focus (the panel prevents mousedown). With an empty query the picked option is lit.
 *   A click in the field opens the list, and going into the field selects the picked label, so typing replaces it.
 *   ArrowDown opens or moves, ArrowUp moves, both wrap and skip disabled options, and Enter picks the lit option. Esc
 *   closes the list first (the list is a Radix layer, so inside a dialog it closes only the list), then puts back the
 *   picked option's label. Leaving the field closes the list and puts the label back, so the field never holds text
 *   that is not a value; a field left empty clears the pick. Every key handler returns early while an IME composes.
 * - Positioning is Radix Popover with the field as its anchor (role, focus and the trigger are ours). After the first
 *   placement the side is pinned, so the list never jumps from side to side while typing changes its height.
 * - Motion, responsive tier, as the Menu: the list grows from the field and leaves on useExit with its rows frozen, so
 *   a pick never flashes the full list on the way out. Typing changes the list at once and its height is never
 *   animated. On a press a new Tag fades in with a 0.98 scale, its neighbours slide by transform, and a removed one
 *   fades out; a Tag a key added or removed (Enter, Backspace, Delete) appears or goes at once (lastInput, @/motion).
 * - Compact screens (useDevice().compact): the list stays anchored, never a sheet, and its height is the visible screen
 *   on its side of the field less --space-2, from the visual viewport, so no option hides behind the keyboard.
 * - Coarse pointers: a tap on the chevron opens the list without focusing the field, so the keyboard stays shut.
 * - Accessibility: a real label (or `aria-label` where the row around the field already says what it holds); aria-expanded,
 *   aria-controls and aria-autocomplete="list" on the field; a polite live region says how many options match in words
 *   a moment after typing stops ("Four options", "Nothing called teel"), and with multiple what was added or removed.
 *   A form gets one hidden field per value under `name`. An error is yours to draw: set aria-invalid for the danger
 *   edge and link your message with aria-describedby.
 */
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, type Transition, type Variants } from "motion/react";
import { AT_ONCE, byWorld, lastInput, useDevice, useExit, useMaterial, useOverlayRoot, useTransition, useTravel, useVisibleScreen } from "@/motion";
import { useOverlayMotion } from "@/motion/deal";
import { inWords, sentence } from "@/motion/words";
import { COMBOBOX_HEAT } from "@/worlds/heat/combobox";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import { Tag, TagRemove } from "@/components/tag";
import { selectOnEnter } from "@/components/input";
import { GLIDE_ROW, useGlide, type GlideSource } from "@/components/glide";

export type ComboboxOption = {
  /** What the form sends and onValueChange receives. Keep it unique, and not an empty string. */
  value: string;
  /** What people read in the list, and what the field shows once it is picked. The search matches it, ignoring case and accents. */
  label: string;
  /** Dims the option. The arrow keys skip it, and a click does nothing. */
  disabled?: boolean;
  /** Files the option under a group label, such as "Past clients". Options of one group show together, in the order the groups first appear. */
  group?: string;
};

export type ComboboxGroup = {
  /** The group label above its options, in grey. */
  label: string;
  /** The options in the group, in order. */
  options: ComboboxOption[];
};

/** One value is a string ("" while nothing is picked); with multiple it is an array of strings. */
export type ComboboxValue<Multiple extends boolean> = Multiple extends true ? string[] : string;

export type ComboboxProps<Multiple extends boolean = false> = {
  /** The label above the field. Clicking it focuses the field. Leave it out only where the row around the field says what it holds, and give `aria-label` instead. */
  label?: ReactNode;
  /** The choices: a flat list of { value, label, disabled?, group? }, or groups of { label, options }. */
  options: ComboboxOption[] | ComboboxGroup[];
  /** The picked value, when you control it: a string, or an array with multiple. Pair it with onValueChange. */
  value?: ComboboxValue<Multiple>;
  /** Called with the new value after a pick, a removal, or a field left empty: a string ("" for none), or an array with multiple. */
  onValueChange?: (value: ComboboxValue<Multiple>) => void;
  /** Pick several values. Up to three sit in the field as Tags, more fold into words ("Four chosen"), and the list stays open after each pick. */
  multiple?: Multiple;
  /** The value to start with when you do not control it. */
  defaultValue?: ComboboxValue<Multiple>;
  /** The field name a form sends the value under, through one hidden input per value. */
  name?: string;
  /** Makes the field unavailable: muted, skipped by Tab, and left out of a form, like a native field. */
  disabled?: boolean;
  /** Marks the field as required for forms and assistive tech. */
  required?: boolean;
  /** The id of the text field, for a label or an error summary link of your own. */
  id?: string;
  /** Extra classes for the whole component: the label and the field. */
  className?: string;
  /** Names the field when there is no visible `label`. */
  "aria-label"?: string;
  /** Names the field from an element of your own, in place of the label. */
  "aria-labelledby"?: string;
  /** Links help or an error you draw yourself, read after the field's name. */
  "aria-describedby"?: string;
  /** Draws the danger edge and marks the field invalid. Say what is wrong in text you link with aria-describedby. */
  "aria-invalid"?: boolean | "true" | "false";
};

type Side = "top" | "right" | "bottom" | "left";

/** An option with its place in the whole list and its label folded for matching. */
type Entry = ComboboxOption & { index: number; folded: string };
type Section = { key: string; label: string | null; options: Entry[] };

/** What the list must not be glass over: any glass surface, and any popover. */
const FLOATING = ".matter-glass, [data-popover-surface]";
/** The gap between the field and the list, in px. */
const GAP = 8;
/** Eight 44px rows and the 4px inset above and below them. */
const EIGHT_ROWS = "calc(8 * var(--control-md) + var(--space-2))";
/** How long typing must pause before the live region says how many options match, in ms. */
const SETTLE = 500;
/** Up to this many picks show as Tags; more fold into words. */
const SHOWN_TAGS = 3;

/** Lowercase, with accents taken off, so "zurich" finds "Zürich". */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * The label split around the first place the query matches, ignoring case and accents, so the matched letters can
 * be drawn in ink. Null when the query is empty or not found.
 */
function splitMatch(label: string, query: string): [string, string, string] | null {
  if (!query) return null;
  const chars = Array.from(label);
  /* Where each character starts in the folded label: folding can drop marks, so the two lengths differ. */
  const starts: number[] = [];
  let folded = "";
  for (const c of chars) {
    starts.push(folded.length);
    folded += fold(c);
  }
  const at = folded.indexOf(query);
  if (at < 0) return null;
  const from = starts.findIndex((s, i) => s <= at && (starts[i + 1] ?? folded.length) > at);
  let to = from;
  while (to < chars.length && starts[to] < at + query.length) to += 1;
  return [chars.slice(0, from).join(""), chars.slice(from, to).join(""), chars.slice(to).join("")];
}

/** Groups or a flat list, as sections in order. Flat options with a group gather under it where the group first appears. */
function sectionsOf(options: ComboboxOption[] | ComboboxGroup[]): Section[] {
  const out: Section[] = [];
  let index = 0;
  const entry = (o: ComboboxOption): Entry => ({ ...o, index: index++, folded: fold(o.label) });
  for (const item of options) {
    if ("options" in item) {
      out.push({ key: `g${out.length}`, label: item.label, options: item.options.map(entry) });
      continue;
    }
    const label = item.group ?? null;
    let section = out.find((s) => s.label === label);
    if (!section) out.push((section = { key: `g${out.length}`, label, options: [] }));
    section.options.push(entry(item));
  }
  return out;
}

const toList = (value: string | string[] | undefined): string[] | undefined =>
  value === undefined ? undefined : Array.isArray(value) ? value : value === "" ? [] : [value];

/* ---------------------------------------------------------------- the field */

/* The Input's cut (floor, line, shade) and its focus, error and disabled looks, on a wrapper that holds the text
   field (and the Tags). The ring follows the text field only: the remove buttons draw their own. The corners are the
   control radius, but never past half the one-line height, so a field that wraps to more rows of Tags keeps the
   corners it had on one line. */
const FIELD =
  "matter-field relative flex w-full min-w-0 cursor-text bg-field font-field font-normal text-body text-field-ink " +
  "rounded-[min(var(--radius-control),calc(var(--control-md)/2))] " +
  "shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)] " +
  "transition-[box-shadow] duration-(--dur-instant) ease-matter " +
  "has-[input:focus-visible]:shadow-[inset_0_0_0_1px_var(--focus),var(--field-shade),var(--focus-ring)] " +
  "data-[invalid]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)] " +
  "data-[invalid]:has-[input:focus-visible]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)] " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:shadow-[inset_0_0_0_1px_var(--line)] " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  /* Flat and Matte: a grey field with no outline; the ink ring on focus, the danger ring on an error. */
  "in-[[data-material=flat],[data-material=matte]]:shadow-none in-[[data-material=flat],[data-material=matte]]:has-[input:focus-visible]:shadow-(--focus-ring) " +
  "in-[[data-material=flat],[data-material=matte]]:data-[invalid]:shadow-[0_0_0_2px_var(--canvas),0_0_0_4px_var(--danger)] " +
  "in-[[data-material=flat],[data-material=matte]]:data-[invalid]:has-[input:focus-visible]:shadow-[0_0_0_2px_var(--canvas),0_0_0_4px_var(--danger)] " +
  "in-[[data-material=flat],[data-material=matte]]:data-[disabled]:shadow-none " +
  /* Forced colors drops box-shadow, so the edge becomes a real border and focus gets an outline. */
  "forced-colors:border forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-solid forced-colors:has-[input:focus-visible]:outline-offset-2";

/* One value: a fixed height, and the text field fills it, so a click anywhere places the caret. */
const ONE_FIELD = "h-control-md";
/* Several values: the Tags sit as far in from the side as a 24px Tag sits from the top of a 44px field (10px), so a
   Tag's corner nests in the field's at any radius, and the field grows by whole rows of Tags. The chevron cancels the
   padding to fill the field's height and keeps the control padding from the right edge. */
const MANY_FIELD = "min-h-control-md px-2.5 in-[[data-material=plain]]:px-3.5 py-2";

/* Device: the opener is a small key in the field, and it stays down with its light while the list is open. In every
   other world the span draws nothing of its own. */
const DEVICE_KEY =
  "contents in-[[data-material=device]]:relative in-[[data-material=device]]:grid in-[[data-material=device]]:size-8 in-[[data-material=device]]:place-items-center " +
  "in-[[data-material=device]]:rounded-[calc(var(--radius-control)-4px)] in-[[data-material=device]]:bg-block in-[[data-material=device]]:text-fg in-[[data-material=device]]:shadow-(--key-lift) " +
  "in-[[data-material=device]]:transition-[translate] in-[[data-material=device]]:duration-(--dur-instant) in-[[data-material=device]]:ease-matter in-[[data-material=device]]:forced-colors:border " +
  "in-[[data-material=device]]:in-aria-expanded:translate-y-(--press-depth) in-[[data-material=device]]:in-aria-expanded:shadow-(--block-press) " +
  "in-[[data-material=device]]:in-disabled:bg-surface-2 in-[[data-material=device]]:in-disabled:text-fg-disabled in-[[data-material=device]]:in-disabled:shadow-[inset_0_0_0_1px_var(--line)]";
const DEVICE_LIGHT =
  "absolute bottom-1 left-1/2 hidden h-0.75 w-3.5 -translate-x-1/2 rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] in-[[data-material=device]]:block forced-colors:bg-[Highlight]";

const CHEVRON =
  "in-[[data-material=device]]:pr-1.5 in-[[data-material=device]]:pl-1.5 " +
  "grid shrink-0 cursor-pointer place-items-center self-stretch pl-control pr-control-pad-md in-[[data-material=plain]]:pr-3.5 text-field-ink-subtle outline-none " +
  "[-webkit-tap-highlight-color:transparent] matter-press hover:text-field-ink " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:hover:text-fg-disabled " +
  /* Rack: the square key Select has, in the same place. */
  "in-[[data-material=rack]]:m-1 in-[[data-material=rack]]:size-9 in-[[data-material=rack]]:p-0 in-[[data-material=rack]]:enabled:bg-[color-mix(in_oklab,var(--block),var(--fg)_10%)]";

/* A Tag arrives with a fade and a 0.98 scale and leaves with a fade, on a press; a key's change is instant. The exit
   reads AnimatePresence's `custom`, so a Tag removed by a key goes at once even though it was drawn before the key. */
/** `custom` is the exit transition for a press, or null for a key. */
const TAG_MOTION: Variants = {
  out: (leave: Transition | null) => (leave ? { opacity: 0, scale: 0.98 } : { opacity: 1, scale: 1 }),
  in: { opacity: 1, scale: 1 },
  gone: (leave: Transition | null) => ({ opacity: 0, transition: leave ?? AT_ONCE }),
};

/* ------------------------------------------------------------------ combobox */

/**
 * A labelled field that filters a long list as you type and picks one value, or several with multiple. Give it a
 * label and options, and hold the value in state with value and onValueChange, or pass a defaultValue and a name to
 * post it with a form.
 */
export function Combobox<Multiple extends boolean = false>({
  label,
  options,
  multiple,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  disabled = false,
  id: idProp,
  className = "",
  required,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: ComboboxProps<Multiple>) {
  const many = multiple === true;
  const uid = useId();
  const inputId = idProp ?? `${uid}-input`;
  const labelId = `${uid}-label`;
  /* Each world's Input draws its label its own way, and this one matches it. */
  const material = useMaterial();
  const plain = material === "plain";
  const labelTone = byWorld(material, { press: ["font-title text-fg", "font-title text-fg-disabled"], flat: ["font-normal text-fg-muted", "text-fg-disabled"], plain: ["text-fg", "text-fg-disabled"], matte: ["font-title text-fg", "text-fg-disabled"] });
  const listId = `${uid}-list`;
  const optionId = (o: Entry) => `${uid}-option-${o.index}`;
  const invalid = ariaInvalid === true || ariaInvalid === "true";

  const { coarse } = useDevice();
  const enter = useTransition("responsive");
  const overlayRoot = useOverlayRoot();
  const exit = useExit("responsive");
  /* A Tag a key added or removed (Enter, Backspace, Delete) appears and goes at once, and its neighbours jump; only a
     press moves them. Read on each render, so it follows the hand behind the change being drawn. */
  const instant = lastInput() === "keyboard";

  const sections = useMemo(() => sectionsOf(options), [options]);
  const all = useMemo(() => sections.flatMap((s) => s.options), [sections]);
  const labelOf = (v: string) => all.find((o) => o.value === v)?.label ?? v;

  const [inner, setInner] = useState<string[]>(() => toList(defaultValue) ?? []);
  const picked = toList(valueProp) ?? inner;
  /* Past three picks the Tags fold into words. */
  const folded = many && picked.length > SHOWN_TAGS;

  /* The typed text. Null while nothing is typed: the field then shows the picked label (one value) or nothing. */
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  /* The lit option, when a key or the pointer chose it. Null means the rule: the first match, else the pick. */
  const [active, setActive] = useState<string | null>(null);
  const [source, setSource] = useState<GlideSource>("keyboard");
  const [said, setSaid] = useState("");

  const fieldRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const after = useRef<{ token: string } | "input" | null>(null);
  /* The Esc that closed the list. Radix hears it first, on the document, and React may re-render before the field's
     own handler runs, so the field checks the event itself rather than `open`. */
  const spentEscape = useRef<Event | null>(null);

  const text = query ?? (many || picked[0] === undefined ? "" : labelOf(picked[0]));
  const filter = (query ?? "").trim();
  const q = fold(filter);

  const { shown, visible } = useMemo(() => {
    const kept = sections
      .map((s) => ({ ...s, options: q ? s.options.filter((o) => o.folded.includes(q)) : s.options }))
      .filter((s) => s.options.length > 0);
    return { shown: kept, visible: kept.flatMap((s) => s.options) };
  }, [sections, q]);

  const enabled = visible.filter((o) => !o.disabled);
  const lightable = (v: string | undefined) => v !== undefined && enabled.some((o) => o.value === v);
  const fallback = filter ? (enabled[0]?.value ?? null) : !many && lightable(picked[0]) ? picked[0] : null;
  const current = active !== null && lightable(active) ? active : fallback;
  const currentIndex = current === null ? -1 : visible.findIndex((o) => o.value === current);
  const currentEntry = currentIndex >= 0 ? visible[currentIndex] : undefined;

  function setValue(next: string[]) {
    if (valueProp === undefined) setInner(next);
    onValueChange?.((many ? next : (next[0] ?? "")) as ComboboxValue<Multiple>);
  }

  function openList(how: "down" | "up" | "type" | "chevron") {
    if (disabled) return;
    setOpen(true);
    setSource(how === "chevron" ? (coarse ? "touch" : "pointer") : "keyboard");
    if ((how === "down" || how === "up") && fallback === null && enabled.length) {
      setActive(enabled[how === "down" ? 0 : enabled.length - 1].value);
    } else if (how !== "type") {
      setActive(null);
    }
  }

  function closeList() {
    setOpen(false);
    setActive(null);
  }

  /** Focus left the field: close, and put the label back. A one-value field left empty clears its pick. */
  function leave() {
    closeList();
    if (!many && query !== null && query.trim() === "" && picked.length) setValue([]);
    setQuery(null);
  }

  function pick(o: Entry) {
    if (o.disabled) return;
    if (!many) {
      if (picked[0] !== o.value) setValue([o.value]);
      setQuery(null);
      closeList();
      return;
    }
    const had = picked.includes(o.value);
    setValue(had ? picked.filter((v) => v !== o.value) : [...picked, o.value]);
    setQuery(null);
    setActive(o.value);
    setSaid(`${had ? "Removed" : "Added"} ${o.label}`);
  }

  /** Removes a pick. A key moves focus to the next Tag or the field; a press leaves focus where it was, or puts it in
      the field when the pressed button held it, so focus never falls to the page. */
  function remove(v: string, focus: "stay" | "key" | "input") {
    const at = picked.indexOf(v);
    if (at < 0 || disabled) return;
    const next = picked.filter((p) => p !== v);
    setValue(next);
    setSaid(`Removed ${labelOf(v)}`);
    if (focus === "key") after.current = next[at] !== undefined && next.length <= SHOWN_TAGS ? { token: next[at] } : "input";
    else if (focus === "input") after.current = "input";
  }

  /* Focus lands where the removed Tag was, once the Tags have re-rendered. */
  useEffect(() => {
    const target = after.current;
    if (!target) return;
    after.current = null;
    if (target !== "input") {
      const next = buttons.current.get(target.token);
      if (next) return next.focus();
    }
    inputRef.current?.focus();
  });

  /* A moment after typing stops, say how many options match, in words. */
  const matches = visible.length;
  useEffect(() => {
    if (!open || query === null) return;
    const said = matches === 0 ? (filter ? `Nothing called ${filter}` : "No options") : matches === 1 ? "One option" : `${sentence(inWords(matches))} options`;
    const timer = window.setTimeout(() => setSaid(said), SETTLE);
    return () => window.clearTimeout(timer);
  }, [open, query, matches, filter]);

  function move(dir: 1 | -1) {
    if (!enabled.length) return;
    const at = enabled.findIndex((o) => o.value === current);
    const next = at < 0 ? enabled[dir === 1 ? 0 : enabled.length - 1] : enabled[(at + dir + enabled.length) % enabled.length];
    setActive(next.value);
    setSource("keyboard");
  }

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value);
    setActive(null);
    setSource("keyboard");
    if (!open) openList("type");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (e.altKey && e.key === "ArrowUp") {
          if (open) {
            e.preventDefault();
            closeList();
          }
          return;
        }
        e.preventDefault();
        if (!open) openList(e.key === "ArrowDown" ? "down" : "up");
        else move(e.key === "ArrowDown" ? 1 : -1);
        return;
      }
      case "Enter": {
        if (!open) return; // a closed list lets Enter submit the form
        e.preventDefault();
        if (currentEntry) pick(currentEntry);
        return;
      }
      case "Escape": {
        /* An open list is a Radix layer: its document listener has already closed it with this Esc. */
        if (open || spentEscape.current === e.nativeEvent) return;
        if (query !== null) {
          e.preventDefault();
          setQuery(null);
        }
        return;
      }
      case "Backspace": {
        if (many && el.value === "" && picked.length > 0) {
          e.preventDefault();
          remove(picked[picked.length - 1], "stay");
        }
        return;
      }
      case "ArrowLeft": {
        if (many && !folded && picked.length > 0 && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && el.selectionStart === 0 && el.selectionEnd === 0) {
          e.preventDefault();
          buttons.current.get(picked[picked.length - 1])?.focus();
        }
        return;
      }
    }
  }

  function onRemoveKeyDown(e: KeyboardEvent<HTMLButtonElement>, v: string, at: number) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      buttons.current.get(picked[Math.max(0, at - 1)])?.focus();
    } else if (e.key === "ArrowRight" || e.key === "Escape") {
      e.preventDefault();
      if (e.key === "ArrowRight" && at < picked.length - 1) buttons.current.get(picked[at + 1])?.focus();
      else inputRef.current?.focus();
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      remove(v, "key");
    }
  }

  /* A press on the chevron or a remove button keeps focus in the field when it is already there, so the caret and an
     open keyboard stay put. From elsewhere the button takes focus, which lets the other field go (and its keyboard). */
  const holdFocus = (e: MouseEvent) => {
    if (fieldRef.current?.contains(document.activeElement)) e.preventDefault();
  };

  const input = (
    <input
      ref={inputRef}
      id={inputId}
      type="text"
      role="combobox"
      aria-expanded={open}
      aria-controls={open ? listId : undefined}
      aria-autocomplete="list"
      aria-activedescendant={open && currentEntry ? optionId(currentEntry) : undefined}
      aria-invalid={invalid || undefined}
      aria-describedby={ariaDescribedBy}
      aria-labelledby={ariaLabelledBy}
      aria-required={required || undefined}
      value={text}
      disabled={disabled}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="none"
      spellCheck={false}
      onChange={onChange}
      onKeyDown={onKeyDown}
      {...selectOnEnter}
      onClick={(e) => {
        selectOnEnter.onClick(e);
        if (open) return;
        /* The field kept focus after a pick, so this press is not an entry: typing must still replace the old value. */
        const el = e.currentTarget;
        if (query === null && el.selectionStart === el.selectionEnd) el.select();
        openList("chevron");
      }}
      className={
        "min-w-0 flex-1 truncate bg-transparent text-field-ink outline-none " +
        "disabled:cursor-not-allowed disabled:text-fg-disabled " +
        (many ? "box-content h-6 pl-2" : "h-full pl-control-pad-md")
      }
    />
  );

  const names = picked.map(labelOf);

  return (
    <div className={"grid grid-cols-[minmax(0,1fr)] content-start gap-2 in-[[data-material=plain]]:gap-1 " + className}>
      <label
        id={labelId}
        htmlFor={inputId}
        className={label === undefined ? "sr-only" : "text-small " + labelTone[disabled ? 1 : 0]}
      >
        {label ?? ariaLabel}
      </label>

      <PopoverPrimitive.Root
        open={open}
        onOpenChange={(next) => {
          if (!next) closeList();
        }}
      >
        <PopoverPrimitive.Anchor asChild>
          <div
            ref={fieldRef}
            data-combobox-field=""
            data-invalid={invalid ? "" : undefined}
            data-disabled={disabled ? "" : undefined}
            className={FIELD + (plain ? " matter-rule " : " matter-edge ") + (many ? MANY_FIELD : ONE_FIELD)}
            onMouseDown={(e) => {
              /* A press on the field's own air focuses the text field and keeps focus from falling off it. */
              if (disabled || (e.target as HTMLElement).closest("button, input")) return;
              e.preventDefault();
              inputRef.current?.focus();
              if (!open) openList("chevron");
            }}
            onBlur={(e) => {
              if (e.currentTarget.contains(e.relatedTarget as Node | null)) return; // moving inside the field
              if (document.activeElement === e.target) return; // the window lost focus, not the field
              leave();
            }}
          >
            {many ? (
              <div className="relative flex min-w-0 flex-1 flex-wrap items-center gap-1">
                {folded ? (
                  /* Past three, the picks are said in words; a screen reader hears their names too. */
                  <span data-combobox-count="" className={"flex h-6 shrink-0 items-center pl-2 " + (disabled ? "text-fg-subtle" : "text-field-ink")}>
                    {sentence(inWords(picked.length))} chosen
                    <span className="sr-only">: {names.join(", ")}</span>
                  </span>
                ) : (
                  <ul role="list" aria-labelledby={labelId} className="contents">
                    <AnimatePresence initial={false} mode="popLayout" custom={instant ? null : exit}>
                      {picked.map((v, at) => (
                        <motion.li
                          key={v}
                          layout="position"
                          className="group/tag flex max-w-full min-w-0 cursor-default"
                          custom={instant ? null : exit}
                          variants={TAG_MOTION}
                          initial="out"
                          animate="in"
                          exit="gone"
                          transition={instant ? AT_ONCE : enter}
                        >
                          <Tag>
                            <span className={"min-w-0 truncate " + (disabled ? "text-fg-subtle" : "")}>{labelOf(v)}</span>
                            {!disabled && (
                              <TagRemove
                                ref={(el) => {
                                  if (el) buttons.current.set(v, el);
                                  else buttons.current.delete(v);
                                }}
                                aria-label={`Remove ${labelOf(v)}`}
                                tabIndex={-1}
                                onMouseDown={holdFocus}
                                onKeyDown={(e) => onRemoveKeyDown(e, v, at)}
                                onClick={(e) => remove(v, e.detail === 0 ? "key" : document.activeElement === e.currentTarget ? "input" : "stay")}
                              />
                            )}
                          </Tag>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                )}
                {/* With picks and nothing typed, the query claims no line of its own after the Tags. */}
                <motion.div layout="position" transition={instant ? AT_ONCE : enter} className={"flex flex-1 " + (picked.length && !text ? "-ms-2 min-w-1" : "min-w-[8ch]")}>
                  {input}
                </motion.div>
              </div>
            ) : (
              input
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label="Show options"
              aria-expanded={open}
              aria-controls={open ? listId : undefined}
              disabled={disabled}
              className={CHEVRON + (many ? " -my-2 -mr-2.5 in-[[data-material=plain]]:-mr-3.5 in-[[data-material=rack]]:-my-1 in-[[data-material=rack]]:-mr-1.5" : "")}
              onMouseDown={holdFocus}
              onClick={() => {
                if (open) return closeList();
                openList("chevron");
                /* A finger browses without the keyboard; a mouse keeps typing in the field. */
                if (!coarse) inputRef.current?.focus();
              }}
            >
              <span className={DEVICE_KEY}>
                <ChevronDownIcon />
                {open && material === "device" && <span data-part="light" className={DEVICE_LIGHT} />}
              </span>
            </button>

            {name && (many ? picked : [picked[0] ?? ""]).map((v) => <input key={v} type="hidden" name={name} value={v} disabled={disabled} />)}
          </div>
        </PopoverPrimitive.Anchor>

        <PopoverPrimitive.Portal container={overlayRoot} forceMount>
          <AnimatePresence>
            {open && (
              <Panel
                key="list"
                field={fieldRef}
                input={inputRef}
                listId={listId}
                labelId={labelId}
                many={many}
                shown={shown}
                visible={visible}
                current={currentIndex}
                source={source}
                picked={picked}
                query={q}
                empty={filter ? `Nothing called ${filter}` : "No options"}
                optionId={optionId}
                onPointerRow={(index, type) => {
                  const o = visible[index];
                  if (!o) return;
                  setActive(o.value);
                  setSource(type === "touch" ? "touch" : "pointer");
                }}
                onPick={pick}
                onEscape={(e) => {
                  spentEscape.current = e;
                }}
              />
            )}
          </AnimatePresence>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {said}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- the list */

type PanelProps = {
  field: RefObject<HTMLDivElement | null>;
  input: RefObject<HTMLInputElement | null>;
  listId: string;
  labelId: string;
  many: boolean;
  shown: Section[];
  visible: Entry[];
  /** The lit option's index in `visible`, or -1. */
  current: number;
  source: GlideSource;
  picked: string[];
  /** The folded query, to draw the matched letters in ink. */
  query: string;
  empty: ReactNode;
  optionId: (o: Entry) => string;
  onPointerRow: (index: number, type: "mouse" | "touch") => void;
  onPick: (o: Entry) => void;
  /** Hears the Esc that closes the list, so the field does not act on it as well. */
  onEscape: (e: Event) => void;
};

/* Grey rows; the letters you typed are ink (MATCH), and the picked and lit rows are ink. */
const ROW =
  "relative flex h-control-md w-full cursor-pointer select-none items-center gap-3 rounded-control in-[[data-material=flat],[data-material=matte]]:rounded-[calc(var(--radius-surface)-4px)] px-3 text-small outline-none " +
  "[-webkit-tap-highlight-color:transparent] matter-press " +
  "text-fg-muted aria-selected:text-fg data-[active]:text-fg aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled " +
  "in-[[data-material=device]]:in-[.matter-glass]:data-[active]:text-select-ink in-[[data-material=device]]:in-[.matter-glass]:data-[active]:**:text-select-ink " +
  "forced-colors:data-[active]:[forced-color-adjust:none] forced-colors:data-[active]:text-[HighlightText] forced-colors:data-[active]:**:text-[HighlightText]";
/* Press: every row is ink and the names line up; the chosen row stands up as a white key with its check at the end. */
const PRESS_ROW =
  " !text-fg aria-disabled:!text-fg-disabled aria-selected:bg-block aria-selected:shadow-[var(--row-skirt),var(--block-lift)] aria-selected:mb-0.5 forced-colors:aria-selected:border forced-colors:data-[active]:!text-[HighlightText]";
const MATCH = "font-title text-fg group-aria-disabled/option:text-fg-disabled forced-colors:text-[inherit]";
/** The group label row: the Menu's. */
const LABEL_ROW = "flex h-control-sm items-center px-3 text-caption text-fg-subtle matter-legend";

/**
 * The anchored list. It mounts on open and stays through its exit, so the glide starts fresh each time. While it
 * leaves it keeps the rows it had (only the checks follow the value), so a pick never flashes the full list.
 */
function Panel(props: PanelProps) {
  const present = useIsPresent();
  const frozen = useRef(props);
  if (present) frozen.current = props;
  const { field, input, listId, labelId, many, shown, visible, current, source, query, empty, optionId, onPointerRow, onPick, onEscape } =
    frozen.current;
  const { picked } = props;

  /* The material's motion language (@/motion/deal): it grows from om.grow, and under Device it switches on and off
     in steps where it stands, with no slide. */
  const om = useOverlayMotion();
  const heat = byWorld<{ body: string; panel: string; list: string; edge: ReactNode } | null>(useMaterial(), { press: null, heat: COMBOBOX_HEAT });
  const springIn = useTransition("responsive");
  const springOut = useExit("responsive");
  const enter = om.switches ? om.switchIn : springIn;
  const exit = om.switches ? om.switchOut : springOut;
  const fullTravel = useTravel();
  const travel = om.slides ? fullTravel : 0;
  const latest = useRef(enter);
  latest.current = enter;
  const { compact } = useDevice();
  const press = useMaterial() === "press";
  const screen = useVisibleScreen(compact);
  /* Inside an OverlayRoot the visible screen is the frame, measured from its own top edge. */
  const overlayRoot = useOverlayRoot();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const el = useRef<HTMLDivElement | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  /* Null until Radix has placed the list; then the side it really opened on, pinned from there. */
  const [placed, setPlaced] = useState<Side | null>(null);
  const placedRef = useRef<Side | null>(null);
  /* Glass never sits on glass: is the field inside another floating surface? Read once, as the list opens. */
  const [flat] = useState(() => Boolean(field.current?.closest(FLOATING)));
  /* Compact: the room on screen beside the field on the list's side, from the visual viewport. */
  const [room, setRoom] = useState<number | null>(null);
  /* Above the field, the list sits above its label too: how far the label's top is over the field's. */
  const [lift, setLift] = useState(0);

  /* A quarter of the travel, starting nearer the field than the resting place. */
  const offset = (s: Side) => {
    const d = travel / 4;
    return { x: s === "left" ? d : s === "right" ? -d : 0, y: s === "top" ? d : s === "bottom" ? -d : 0 };
  };

  const onPlaced = () => {
    if (placedRef.current) return;
    const s = (el.current?.dataset.side as Side | undefined) ?? "bottom";
    placedRef.current = s;
    const label = document.getElementById(labelId);
    const box = field.current?.getBoundingClientRect();
    /* A label for screen readers only is 1px wide, and nothing to clear. */
    if (s === "top" && box && label && label.offsetWidth > 1) setLift(Math.max(0, box.top - label.getBoundingClientRect().top));
    const o = offset(s);
    x.jump(o.x);
    y.jump(o.y);
    setPlaced(s);
  };

  useEffect(() => {
    if (!placed) return;
    const runs = [animate(x, 0, latest.current), animate(y, 0, latest.current)];
    return () => runs.forEach((r) => r.stop());
  }, [placed, x, y]);

  useLayoutEffect(() => {
    if (!compact || !placed) return;
    const read = () => {
      const r = field.current?.getBoundingClientRect();
      if (!r) return;
      const origin = overlayRoot ? overlayRoot.getBoundingClientRect().top : 0;
      const top = origin + (screen ? screen.top : 0);
      const bottom = screen ? origin + screen.top + screen.height : window.innerHeight;
      setRoom(Math.max(0, Math.floor(placed === "top" ? r.top - top - GAP - lift : bottom - r.bottom - GAP)));
    };
    read();
    window.addEventListener("scroll", read, { capture: true, passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read, { capture: true });
      window.removeEventListener("resize", read);
    };
  }, [compact, placed, lift, screen, field, overlayRoot]);

  /** Scrolls the list (never the page) so a row, and its group label above it, are in view. */
  const reveal = (index: number, center = false) => {
    const box = scroller.current;
    const row = box?.querySelectorAll<HTMLElement>("[data-glide-row]")[index];
    if (!box || !row) return;
    if (center) {
      box.scrollTop = row.offsetTop - (box.clientHeight - row.offsetHeight) / 2;
      return;
    }
    const head = row.previousElementSibling as HTMLElement | null;
    const top = (head?.hasAttribute("data-group-label") ? head.offsetTop : row.offsetTop) - 4;
    const bottom = row.offsetTop + row.offsetHeight + 4;
    if (index === 0 || top < box.scrollTop) box.scrollTop = top;
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
  };

  const glide = useGlide({
    keepOnLeave: true,
    onPointerRow: (index, _row, type) => onPointerRow(index, type),
  });

  /* The glide follows the lit option. A new list snaps it; a move glides. The list scrolls to it on a key, when the
     rows change, and once when the list has been placed (its height is known only then). */
  const { setActive } = glide;
  const rowsKey = visible.map((o) => o.index).join(",");
  const prev = useRef<{ rows: string | null; placed: Side | null }>({ rows: null, placed: null });
  useLayoutEffect(() => {
    const changed = prev.current.rows !== rowsKey;
    const justPlaced = placed !== null && prev.current.placed === null;
    prev.current = { rows: rowsKey, placed };
    setActive(current >= 0 ? current : null, source, { jump: changed });
    if (current < 0) {
      if (changed && scroller.current) scroller.current.scrollTop = 0;
      return;
    }
    if (justPlaced) reveal(current, true);
    else if (changed || source === "keyboard") reveal(current);
  }, [current, source, rowsKey, placed, setActive]);

  const out = offset(placed ?? "bottom");
  const grouped = shown.some((s) => s.label !== null);

  /* Radix forwards onPlaced to its popper, but the popover types omit it. */
  const placedProp = { onPlaced } as Record<string, unknown>;

  const maxHeight = compact
    ? room !== null
      ? `min(${EIGHT_ROWS}, calc(${room}px - var(--space-2)))`
      : EIGHT_ROWS
    : `min(${EIGHT_ROWS}, var(--radix-popover-content-available-height, ${EIGHT_ROWS}))`;

  let at = -1;
  const row = (o: Entry) => {
    at += 1;
    const isPicked = picked.includes(o.value);
    const parts = splitMatch(o.label, query);
    return (
      <div
        key={o.index}
        id={optionId(o)}
        role="option"
        aria-selected={isPicked}
        aria-disabled={o.disabled || undefined}
        data-active={at === current || undefined}
        {...GLIDE_ROW}
        onClick={() => onPick(o)}
        className={"group/option " + ROW + (press ? PRESS_ROW : "") + (grouped ? " scroll-mt-9" : "")}
      >
        <span className={"grid size-4 shrink-0 place-items-center text-fg in-[[data-material=rack]]:order-last in-[[data-material=rack]]:ms-auto" + (press ? " order-last ms-auto" : "")}>{isPicked && <CheckIcon />}</span>
        <span className="min-w-0 truncate">
          {parts ? (
            <>
              {parts[0]}
              <span data-match="" className={MATCH}>
                {parts[1]}
              </span>
              {parts[2]}
            </>
          ) : (
            o.label
          )}
        </span>
      </div>
    );
  };

  return (
    <PopoverPrimitive.Content
      forceMount
      asChild
      role="presentation"
      side={placed ?? "bottom"}
      align="start"
      sideOffset={GAP + lift}
      collisionPadding={GAP}
      avoidCollisions={placed === null}
      hideWhenDetached
      onOpenAutoFocus={(e) => e.preventDefault()}
      onCloseAutoFocus={(e) => e.preventDefault()}
      onEscapeKeyDown={(e) => {
        /* Composing an IME word: Esc cancels the composition, not the list. */
        if (e.isComposing) e.preventDefault();
        else onEscape(e);
      }}
      onPointerDownOutside={(e) => {
        /* The field is outside the list, but a press on it (the text, the chevron, a token) is not a dismissal. */
        if (field.current?.contains(e.target as Node)) e.preventDefault();
      }}
      onFocusOutside={(e) => {
        if (e.target === input.current) e.preventDefault();
      }}
      {...placedProp}
    >
      <motion.div
        ref={el}
        data-depth-float="combobox"
        data-body={heat?.body}
        className={
          "relative z-50 w-(--radix-popover-trigger-width) origin-(--radix-popover-content-transform-origin) rounded-surface outline-none " +
          "data-[state=closed]:pointer-events-none " +
          (heat ? heat.panel : flat ? "bg-surface-2 shadow-float" : "matter-glass")
        }
        initial={{ opacity: 0, scale: om.grow }}
        animate={{ opacity: placed ? 1 : 0, scale: placed ? 1 : om.grow, transition: enter }}
        exit={{ opacity: 0, scale: om.grow, x: out.x, y: out.y, transition: exit }}
        style={{ x, y }}
        /* Rows never take focus: the caret stays in the field. */
        onMouseDown={(e) => e.preventDefault()}
      >
        {heat?.edge}
        {/* The glass cannot clip, its shadow lives on ::before, so this box clips and scrolls the rows. */}
        <div
          ref={(node) => {
            scroller.current = node;
            glide.ref(node);
          }}
          {...glide.props}
          className={"relative overflow-y-auto overscroll-contain rounded-surface p-1 [scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin] " + (heat?.list ?? "")}
          style={{ maxHeight }}
        >
          {glide.highlight}
          <div id={listId} role="listbox" aria-labelledby={labelId} aria-multiselectable={many || undefined}>
            {shown.map((s) =>
              s.label === null ? (
                <Fragment key={s.key}>{s.options.map(row)}</Fragment>
              ) : (
                <div key={s.key} role="group" aria-labelledby={`${listId}-${s.key}`} className="in-[[data-material=flat],[data-material=matte]]:not-first:mt-2">
                  <div id={`${listId}-${s.key}`} data-group-label="" className={LABEL_ROW}>
                    {s.label}
                  </div>
                  {s.options.map(row)}
                </div>
              ),
            )}
          </div>
          {visible.length === 0 && (
            <div data-combobox-empty="" className="flex h-control-md min-w-0 items-center px-3 text-small text-fg-muted">
              <span className="min-w-0 truncate">{empty}</span>
            </div>
          )}
        </div>
      </motion.div>
    </PopoverPrimitive.Content>
  );
}
