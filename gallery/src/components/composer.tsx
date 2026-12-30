/**
 * Composer: where the person writes to an agent (skills/matter-ui/taste/anatomies.md, Composer). The loud thing is what
 * you write. FileChip is the chip on its own, for a message that was already sent.
 *
 * - Props: `onSend`, `files`, `tools`, `streaming` and `onStop`, plus the text area's own attributes (`value`, `defaultValue`,
 *   `onChange`, `placeholder`, `disabled`, `maxLength`, `aria-label`, `ref`), which go to the <textarea>. `className` goes on
 *   the composer.
 * - Depth: what you write sits on one paper with no frame inside it. Under it one quiet row: the context chips (a name; its X
 *   shows on hover or focus), the caller's `tools` (the model picker is a ghost Button), and Send, the one primary, with ⌘↵.
 *   Press, Device, Rack and Heat draw the same contract their own way (each in worlds/<world>/composer.tsx).
 * - Text: the body size (16px on coarse pointers, so iOS never zooms) in --fg, the placeholder in --fg-subtle. It starts
 *   one line tall and grows a line at a time up to eight lines, then scrolls inside. The height is set in a layout effect, so
 *   it snaps with the text and is never animated. A visually hidden label names it ("Message", or the `aria-label` you pass).
 * - Keys: in Depth, Cmd+Enter or Ctrl+Enter sends and Enter is a new line. Elsewhere Enter sends and Shift+Enter is a
 *   new line; on a touch screen Return is a new line and Send sends. Enter while an input method is composing never sends.
 *   Esc stops a streaming answer while the field has focus. While streaming, Enter sends nothing: the person can draft the next
 *   message, and Send is Stop. Up in an empty field, with no list open, brings back the last message sent from it.
 * - Files: pass `onFiles` and there is an add button; a drop on the composer and a paste arrive the same way.
 * - "@" and "/": pass `suggest` and typing either offers names above the field. Up and Down choose, Enter or Tab writes
 *   the name, Esc closes. `voice` puts a microphone in the row; the app listens and puts the words in `value`.
 * - ModelPicker is which model answers and how hard it thinks, behind one ghost button for `tools`.
 * - Send: one Button, named "Send" (an ArrowUp icon in the worlds that draw it as a key), primary: the view's one accent fill
 *   (R6). It is disabled while the trimmed text is empty or the composer is `disabled`. While `streaming` the same button
 *   becomes Stop, secondary. It is one element, so the swap is at once and focus stays on it. After a send or a stop focus goes
 *   back to the field, unless a tap asked: then it is left alone, so the keyboard does not open.
 * - Files: chips for `files`, which the caller owns. A file with `onRemove` shows a remove button; without it the chip is a plain
 *   label. A chip enters on the responsive tier and leaves on the exit token. Removing one moves focus to the next chip, or to
 *   the field.
 * - Disabled lies flat and the field is skipped by Tab. Say why next to it.
 * - Blocked (`blocked`) is for a message that cannot be sent yet, such as a model that is used up. Nothing greys out: the
 *   field keeps the words and every control works, only Send is unavailable. Under the composer a warning mark, the reason
 *   in ink and, if there is one, a button that fixes it. The reason describes the field and Send, and is said once when it
 *   appears. After the button's press focus goes to the field, or to Send after a tap.
 * - Compact screens: the toolbar's buttons grow to 44px, and a bottom safe-area inset sits under the composer. The caller keeps
 *   it above the on-screen keyboard (useVisibleScreen from @/motion sizes the chat frame).
 * - Bodies (proposals/worlds.md): this file resolves the state once into ComposerBodyProps and FileChipBodyProps and renders
 *   the body the material picks (byWorld). Press, here, is a plate with a deep well cut into it for the text and a rail of
 *   blocks under it.
 */
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement, type ReactNode,
  type Ref,
  type RefObject,
  type CSSProperties,
  type ClipboardEvent,
  type DragEvent,
  type FocusEvent,
  type HTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { ComposerPlainBody, FileChipPlainBody } from "@/worlds/plain/composer";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/button";
import { ArrowUpIcon, ChevronDownIcon, FileIcon, MicIcon, PlusIcon, StopIcon, WarningIcon, XIcon } from "@/components/icons";
import { Menu, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSub } from "@/components/menu";
import { byWorld, useDevice, useExit, useMaterial, useOverlayRoot, useTransition } from "@/motion";
import { useOverlayMotion } from "@/motion/deal";
import { ComposerFlatBody, FileChipFlatBody } from "@/worlds/flat/composer";
import { ComposerHeatBody, FileChipHeatBody, ModelPickerHeat } from "@/worlds/heat/composer";
import { ComposerDeviceBody, FileChipDeviceBody, ThinkingDeviceRow } from "@/worlds/device/composer";
import { ComposerMatteBody, FileChipMatteBody } from "@/worlds/matte/composer";
import { ComposerRackBody, FileChipRackBody } from "@/worlds/rack/composer";

/** A file shown as a chip above the text. The caller owns the list: add it when a file is picked, update its progress, and give it onRemove to make its chip removable. */
export type ComposerFile = {
  /** A stable id: the chip's key, and how a removal says which file it means. */
  id: string;
  /** The file name. A long name is cut at the end with an ellipsis. */
  name: string;
  /** The size: a number is bytes and reads "2.4 MB", a string is shown as it is. */
  size?: number | string;
  /** Upload progress from 0 to 100. While it is below 100 the chip shows the percent in place of the size. */
  progress?: number;
  /** A picture's address. Matte shows it as a small picture in place of the name. */
  preview?: string;
  /** Called when the chip's remove button is pressed. Leave it out and the chip has no button. */
  onRemove?: () => void;
};

/** One thing "@" or "/" offers. */
export type ComposerSuggestion = {
  /** What is written in the message after the "@" or "/", such as "checkout.tsx" or "review". */
  name: string;
  /** What it is, in a few grey words. */
  note?: string;
};

/** Speaking in place of typing. You own the microphone and the words: put what you hear in `value`. */
export type ComposerVoice = {
  /** True while you listen. */
  listening: boolean;
  /** How loud the voice is now, 0 to 1. Matte draws it as bars. */
  level?: number;
  /** Speak was pressed: open the microphone. */
  onStart: () => void;
  /** Keep the words. Also called when the message is sent while you listen. */
  onDone: () => void;
  /** Stop, and put back what was there before. */
  onCancel: () => void;
};

/** A name being asked for at the end of the text: its sign, then what is typed of it. */
const SIGN = /(?:^|\s)([@/])([^\s@]*)$/;
const MAX_ROWS = 8;

/** 1234567 to "1.2 MB". A string is the caller's own wording and passes through. */
function formatSize(size: number | string): string {
  if (typeof size === "string") return size;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${size < 10 * 1024 ? (size / 1024).toFixed(1) : Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

/* ------------------------------------------------------------------ FileChip */

export type FileChipProps = {
  /** The file name. A long name is cut at the end with an ellipsis. */
  name: string;
  /** The size: a number is bytes and reads "2.4 MB", a string is shown as it is. */
  size?: number | string;
  /** Upload progress from 0 to 100. While it is below 100 the chip shows the percent in place of the size. */
  progress?: number;
  /** A picture's address. Matte shows it as a small picture in place of the name. */
  preview?: string;
  /** Called when the remove button is pressed, with the click. Leave it out for a file that was already sent and the chip has no button. */
  onRemove?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Extra classes for the chip. */
  className?: string;
};

/** What a file chip body gets from the contract: the resolved wording and state. A body adds its look and its data-body. */
export type FileChipBodyProps = {
  name: string;
  /** The formatted size, or null when there is none to show. */
  sizeText: string | null;
  /** True once an upload that was followed has reached 100. A file given no progress has neither. */
  done: boolean;
  /** True while the upload is below 100. */
  uploading: boolean;
  /** The rounded percent, 0 to 100. */
  percent: number;
  preview: string | undefined;
  /** The remove handler; undefined for a file that was already sent, which has no button. */
  onRemove: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined;
  className: string;
};

const REMOVE =
  "relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-control text-fg-subtle " +
  "matter-press hover:text-fg " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
  /* An invisible 44px target around the 24px button on a finger. */
  "matter-target";

/** Press, the chip: a raised block while it can be removed, a plain label when it cannot. */
function ChipPressBody({ name, sizeText, uploading, percent, onRemove, className }: FileChipBodyProps) {
  return (
    <span
      data-body="press"
      className={[
        "inline-flex h-8 max-w-full min-w-0 items-center gap-2 rounded-control pl-2 font-normal text-fg",
        onRemove ? "bg-block pr-1 shadow-(--block-lift) forced-colors:border" : "bg-surface-1 pr-2 shadow-[inset_0_0_0_1px_var(--line),var(--highlight)]",
        className,
      ].join(" ")}
    >
      <FileIcon className="shrink-0 text-fg-muted @max-[12rem]/files:hidden" />
      <span className="min-w-0 truncate text-caption font-normal text-fg">{name}</span>
      {uploading ? (
        <>
          <span className="sr-only">, uploading {percent} percent</span>
          <span aria-hidden="true" className="min-w-[4ch] shrink-0 text-right text-caption font-normal tabular-nums text-fg-subtle">
            {percent}%
          </span>
        </>
      ) : (
        sizeText !== null && (
          <>
            <span className="sr-only">, </span>
            <span className="shrink-0 text-caption tabular-nums font-normal text-fg-subtle @max-[12rem]/files:sr-only">{sizeText}</span>
          </>
        )
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${name}`}
          className={REMOVE}
          onClick={onRemove}
        >
          <XIcon />
        </button>
      )}
    </span>
  );
}

/**
 * A file as a chip: an icon, the name, the size or the upload percent, and a remove button named
 * "Remove brief.pdf". With onRemove it is a raised block, a file you can lift out of the composer. With no
 * onRemove it lies flat, a plain label for the files of a message already sent.
 */
export function FileChip({ name, size, progress, preview, onRemove, className = "" }: FileChipProps) {
  const Body = byWorld(useMaterial(), { press: ChipPressBody, flat: FileChipFlatBody, device: FileChipDeviceBody, rack: FileChipRackBody, heat: FileChipHeatBody, matte: FileChipMatteBody, plain: FileChipPlainBody });
  const percent = Math.round(Math.min(100, Math.max(0, progress ?? 100)));
  return (
    <Body
      name={name}
      sizeText={size !== undefined ? formatSize(size) : null}
      done={progress !== undefined && progress >= 100}
      uploading={progress !== undefined && progress < 100}
      percent={percent}
      preview={preview}
      onRemove={onRemove}
      className={className}
    />
  );
}

/* ------------------------------------------------------------------ Composer */

export type ComposerProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className" | "children" | "rows"> & {
  /** Called with the trimmed text when the person presses Send or the send key. The field then clears itself; a controlled `value` is cleared by the caller in this call. Not called while streaming or when Send is disabled. */
  onSend?: (text: string) => void;
  /** The context chips, on the tools row, such as the files the ask is about. The caller owns the list; a file with `onRemove` shows a remove button. */
  files?: ComposerFile[];
  /** Called with the files a person picks with the add button, drops on the composer or pastes. Pass it and the add button is there. Put them in `files`. */
  onFiles?: (files: File[]) => void;
  /** What typing "@" (a file, a person) and "/" (a skill) offers. Choosing one writes its name in the message. */
  suggest?: { "@"?: ComposerSuggestion[]; "/"?: ComposerSuggestion[] };
  /** Pass it and there is a microphone. */
  voice?: ComposerVoice;
  /** Controls in the quiet row before Send, such as a ModelPicker, or a Select at sm. Keep them sm: Button and Select grow to 44px on a finger themselves. */
  tools?: ReactNode;
  /** True while the agent answers. Send becomes Stop, Esc stops, and the send key sends nothing. */
  streaming?: boolean;
  /** Called when Stop is pressed, or Esc is pressed in the field, while streaming. */
  onStop?: () => void;
  /** Draws Send and the other primary keys as secondary ones, for a view whose one primary is elsewhere, such as a question waiting for its answer. */
  quiet?: boolean;
  /** Why the message cannot be sent now, such as "Opus 5.6 is used up until Monday". Only Send is unavailable: the words stay and every control works. `action` is a button under the composer that removes the reason; clear `blocked` when it has. */
  blocked?: { reason: string; action?: { label: string; onPress: () => void } };
  /** Extra classes for the composer. */
  className?: string;
  /** The underlying <textarea>, for focus or a form library. */
  ref?: Ref<HTMLTextAreaElement>;
};

/** What a body gets from the contract: everything resolved, and the handlers. A body adds its look, its layout and its data-body, and nothing about what the composer does. */
export type ComposerBodyProps = {
  /** The caller's className, for the body's root. */
  className: string;
  disabled: boolean;
  /** A coarse pointer. */
  coarse: boolean;
  /** A coarse pointer or a compact screen: the toolbar's buttons grow to 44px. */
  big: boolean;
  /** The chips' motion items, for the body to set in its list. */
  chips: ReactNode;
  /** The visually hidden label's text and the field's id. */
  label: string;
  areaId: string;
  /** Everything the text area needs, ref and handlers included, but not its look. */
  area: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref: (el: HTMLTextAreaElement | null) => void };
  /** The caller's tools, after the add button and the microphone unless the body draws those itself (Matte's, Plain's, Device's). */
  tools: ReactNode;
  /** Opens the file picker; undefined when the composer takes no files. */
  add: (() => void) | undefined;
  /** The microphone, with refs that keep focus on it as the row changes; undefined when there is none. */
  voice: (ComposerVoice & { start: Ref<HTMLButtonElement>; done: Ref<HTMLButtonElement> }) | undefined;
  /** True while a file is held over the composer. */
  dropping: boolean;
  /** The drag handlers, for the box a file can be dropped on, and the ring that says so while one is over it. */
  drop: Pick<HTMLAttributes<HTMLElement>, "onDragOver" | "onDragLeave" | "onDrop"> & { className: string };
  /** The Send and Stop button: one element, so the swap is at once and focus stays on it. */
  send: {
    ref: Ref<HTMLButtonElement>;
    streaming: boolean;
    /** The view's primary is elsewhere: draw no accent fill. */
    quiet: boolean;
    disabled: boolean;
    onFocus: () => void;
    onBlur: () => void;
    onClick: (event: MouseEvent) => void;
  };
  /** The polite live region, for the body to set last. */
  status: ReactNode;
};

/* Press, the instrument: the box is a plate (--block, --plate-lift) that stands on the page, and the text field is a
   deep well cut into it: the Input's cut at its deepest, the wall shaded (--slot-shade) and its floor deeper
   (--field-shade), the lit lower wall the plate's own light. The tools are a rail of blocks on the plate under the
   well. The ring follows the text area and sits on the well. */
const PLATE =
  "group/box relative flex flex-col gap-2 rounded-surface bg-block p-2 font-field font-normal text-field-ink shadow-(--plate-lift) " +
  "data-[disabled]:bg-surface-2 data-[disabled]:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border";

const WELL =
  "matter-edge relative flex flex-col overflow-hidden rounded-[calc(var(--radius-surface)-8px)] bg-field " +
  "shadow-[var(--slot-shade),var(--field-shade)] transition-[box-shadow] duration-(--dur-instant) ease-matter " +
  "has-[textarea:focus-visible]:shadow-[var(--slot-shade),var(--field-shade),var(--focus-ring)] " +
  "group-data-[disabled]/box:bg-transparent group-data-[disabled]/box:shadow-none " +
  "forced-colors:border forced-colors:has-[textarea:focus-visible]:outline-2 forced-colors:has-[textarea:focus-visible]:outline-solid forced-colors:has-[textarea:focus-visible]:outline-offset-2";

const AREA =
  "block w-full min-w-0 resize-none overflow-y-hidden bg-transparent px-control-pad-md py-3 font-normal text-body text-field-ink " +
  "outline-none placeholder:text-field-ink-subtle pointer-coarse:text-(length:--control-text-lg) " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled";


/* The rail's two end blocks sit 8px in from the plate, so their corners are the plate's less 8px. A style, because
   the button's own rounded-control class would otherwise win. */
const END: CSSProperties = { borderRadius: "calc(var(--radius-surface) - 8px)" };

/** Press's body: a plate with a deep well cut into it, and a rail of blocks under the well. Send is the one lit block. */
function PressBody({ className, disabled, big, chips, label, areaId, area, tools, send, status, coarse, drop }: ComposerBodyProps) {
  const grow = "pointer-coarse:h-control-md max-sm:h-control-md";
  /* Plain shares this body and keeps its wrapping rail. In Press the model's name gives way, so Send holds its place. */
  const press = useMaterial() === "press";
  return (
    <div data-body="press" className={["flex min-w-0 flex-col gap-2 max-sm:pb-[env(safe-area-inset-bottom)]", className].join(" ")}>

      <div data-disabled={disabled ? "" : undefined} {...drop} className={PLATE + drop.className}>
        <div className={WELL}>
          <ul role="list" aria-label="Attached files" className={"@container/files hidden flex-wrap has-[li]:flex has-[li]:px-2 has-[li]:pt-2 " + (coarse ? "gap-3" : "gap-2")}>
            <AnimatePresence initial={false}>{chips}</AnimatePresence>
          </ul>

          <div className="relative">
            <label htmlFor={areaId} className="sr-only">
              {label}
            </label>
            <textarea id={areaId} rows={1} className={AREA} {...area} />
          </div>
        </div>

        {/* Too narrow for the whole rail, Send wraps to its own row at the right rather than running into the tools. */}
        <div className={"@container/row flex items-center gap-2 " + (press ? "" : "flex-wrap")}>
          {tools && <div className={"flex min-w-0 items-center gap-2 " + (press ? "[&>button[aria-haspopup]]:min-w-0 [&>button[aria-haspopup]]:shrink" : "")}>{tools}</div>}
          <div className="min-w-0 flex-1" />
          <Button
            ref={send.ref}
            variant={send.streaming || send.quiet ? "secondary" : "primary"}
            size={big ? "md" : "sm"}
            icon={send.streaming ? <StopIcon /> : <ArrowUpIcon />}
            aria-label={send.streaming ? "Stop" : "Send"}
            disabled={send.disabled}
            className={grow + " ml-auto"}
            style={END}
            onFocus={send.onFocus}
            onBlur={send.onBlur}
            onClick={send.onClick}
          />
        </div>
      </div>


      {status}
    </div>
  );
}

/**
 * The composer: a growing text field, context chips, a row for your tools and Send, which becomes Stop while the agent
 * answers. Call your agent in onSend. In Depth Cmd+Enter sends and Enter starts a new line; elsewhere Enter sends.
 */
export function Composer({
  onSend,
  files = [],
  onFiles,
  suggest,
  voice,
  tools,
  streaming = false,
  onStop,
  quiet: calm = false,
  blocked,
  className = "",
  ref,
  value: valueProp,
  defaultValue,
  onChange,
  onKeyDown: onKeyDownProp,
  onFocus,
  onBlur,
  onPaste,
  onSelect,
  placeholder = "Message",
  disabled = false,
  "aria-label": label = "Message",
  ...textarea
}: ComposerProps) {
  const uid = useId();
  const areaId = `${uid}-text`;

  const [inner, setInner] = useState(String(defaultValue ?? ""));
  const value = valueProp === undefined ? inner : String(valueProp);
  const [said, setSaid] = useState("");

  const { compact, coarse } = useDevice();
  const big = compact || coarse;
  const material = useMaterial();
  /* Depth is the crew's composer: Enter breaks the line and Cmd+Enter sends. */
  const enterSends = !coarse && material !== "flat";
  const om = useOverlayMotion();
  /* Rack cuts a chip in and out in place (opacity alone on the instant tier); the other worlds grow it and slide its neighbors. */
  const cuts = material === "rack" && om.switches;
  const grows = useTransition("responsive");
  const leaves = useExit("responsive");
  const enter = cuts ? om.switchIn : grows;
  const exit = cuts ? om.switchOut : leaves;

  const area = useRef<HTMLTextAreaElement | null>(null);
  const setArea = useCallback(
    (el: HTMLTextAreaElement | null) => {
      area.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    },
    [ref],
  );
  const action = useRef<HTMLButtonElement>(null);
  const actionFocused = useRef(false);
  const chips = useRef(new Map<string, HTMLLIElement>());
  const after = useRef<string | "field" | null>(null);

  /* The height follows the text a line at a time. It snaps: no transition is ever set on it. */
  const fit = useCallback(() => {
    const el = area.current;
    if (!el) return;
    const top = el.scrollTop;
    el.style.height = "auto";
    const full = el.scrollHeight;
    if (full === 0) return; // not laid out (hidden): nothing to measure
    const cs = getComputedStyle(el);
    const font = parseFloat(cs.fontSize) || 15;
    const line = parseFloat(cs.lineHeight) || font * 1.55;
    const limit = line * MAX_ROWS + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const over = full > limit + 0.5;
    el.style.height = `${over ? limit : full}px`;
    el.style.overflowY = over ? "auto" : "hidden";
    // Typing at the end keeps the last line, and the air under it, in view. Anywhere else the scroll stays where it was.
    if (over) el.scrollTop = document.activeElement === el && el.selectionStart === el.value.length ? el.scrollHeight : top;
  }, []);
  useLayoutEffect(fit, [fit, value, coarse]);
  useEffect(() => {
    const el = area.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width) return; // our own height changes land here too
      width = el.clientWidth;
      fit();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [fit]);

  /* Focus lands where a removed chip was, once the list has re-rendered. */
  useEffect(() => {
    const target = after.current;
    if (!target) return;
    after.current = null;
    if (target !== "field") {
      const next = chips.current.get(target)?.querySelector("button");
      if (next) return next.focus();
    }
    area.current?.focus();
  });

  /* The button swaps between Send and Stop in place. If the answer ends while it has focus and it turns disabled,
     focus would fall to the page, so it goes to the field instead. */
  const tapped = useRef(false); // the last press was a finger: the field is left alone, so the keyboard does not open
  useEffect(() => {
    if (!actionFocused.current) return;
    const at = document.activeElement;
    const lost = !at || at === document.body || (at === action.current && action.current?.disabled);
    if (lost && !tapped.current) area.current?.focus();
    actionFocused.current = false;
  }, [streaming]);

  /* What was added is said once. A removal is said where it happens, so a send that clears the list is not announced as one. */
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const now = new Set(files.map((f) => f.id));
    const before = seen.current;
    seen.current = now;
    if (!before) return;
    const added = files.filter((f) => !before.has(f.id)).map((f) => f.name);
    if (added.length) setSaid(`Attached ${added.join(", ")}`);
  }, [files]);

  const trimmed = value.trim();
  const canSend = !disabled && !streaming && !blocked && trimmed !== "";

  /* A reason that arrives is said once, and so is its end. One that is there at the start is read with the field. */
  const reasonId = `${uid}-reason`;
  const reason = blocked?.reason;
  const reasonWas = useRef(reason);
  /* Where focus goes once the action's own button has left with the reason. */
  const unblocked = useRef<"field" | "send" | null>(null);
  useEffect(() => {
    if (reasonWas.current === reason) return;
    reasonWas.current = reason;
    setSaid(reason ?? "Send is available again");
    const to = unblocked.current;
    unblocked.current = null;
    if (reason || !to) return;
    const button = action.current;
    if (to === "send" && button && !button.disabled) button.focus();
    else area.current?.focus();
  }, [reason]);
  /* The bodies draw Send, so its description is set here, once for all of them. Stop, on the same button, is not blocked. */
  useEffect(() => {
    const button = action.current;
    if (!button || !reason || streaming) return;
    button.setAttribute("aria-describedby", reasonId);
    return () => button.removeAttribute("aria-describedby");
  });

  /* The last message sent from here, for Up in an empty field. */
  const last = useRef("");
  function send() {
    if (!canSend) return;
    if (voice?.listening) voice.onDone();
    last.current = trimmed;
    onSend?.(trimmed);
    setInner("");
  }

  /* What "@" or "/" offers at the caret. */
  const [caret, setCaret] = useState(0);
  const [shut, setShut] = useState("");
  const [pick, setPick] = useState(0);
  const [here, setHere] = useState(false);
  const asked = here && suggest ? SIGN.exec(value.slice(0, caret)) : null;
  const sign = asked?.[1] as "@" | "/" | undefined;
  const query = asked?.[2] ?? "";
  const start = caret - query.length;
  const offers = sign && shut !== `${sign}${start}` ? (suggest?.[sign] ?? []).filter((s) => s.name.toLowerCase().includes(query.toLowerCase())).slice(0, 6) : [];
  const offering = offers.length > 0;
  const at = Math.min(pick, offers.length - 1);
  const listId = `${uid}-offers`;
  const overlay = useOverlayRoot();
  useEffect(() => setPick(0), [sign, query]);
  /* Escape closes the list for one sign. Take the sign away and the next one offers again. */
  useEffect(() => {
    if (!sign) setShut("");
  }, [sign]);

  /* Written as if typed, so a controlled value hears about it through onChange. */
  function write(el: HTMLTextAreaElement, next: string) {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(el, next);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function choose(s: ComposerSuggestion) {
    const el = area.current;
    if (!el) return;
    const rest = value.slice(caret);
    const next = `${value.slice(0, start)}${s.name}${rest.startsWith(" ") ? "" : " "}${rest}`;
    write(el, next);
    const to = start + s.name.length + 1;
    el.focus();
    window.requestAnimationFrame(() => {
      el.setSelectionRange(to, to);
      setCaret(to);
    });
  }

  /* Files: picked, dropped or pasted. */
  const picker = useRef<HTMLInputElement>(null);
  const [dropping, setDropping] = useState(false);
  const take = (list: FileList | null) => {
    if (list?.length && onFiles && !disabled) onFiles([...list]);
  };
  const holds = (e: DragEvent) => !!onFiles && !disabled && e.dataTransfer.types.includes("Files");
  const drop: ComposerBodyProps["drop"] = {
    /* A file held over the box: the ring says it can land here. Matte says so in words. */
    className: dropping ? " outline-(length:--focus-width) outline-solid outline-offset-(--focus-gap) outline-(--focus-tone)" : "",
    onDragOver: (e) => {
      if (!holds(e)) return;
      e.preventDefault();
      setDropping(true);
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false);
    },
    onDrop: (e) => {
      if (!holds(e)) return;
      e.preventDefault();
      setDropping(false);
      take(e.dataTransfer.files);
      area.current?.focus();
    },
  };
  const add = onFiles ? () => picker.current?.click() : undefined;

  /* The microphone's row takes the button that opened it away and focus falls to the page, so it goes to the one that took
     its place. */
  const startRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const listening = voice?.listening ?? false;
  const heard = useRef(listening);
  useEffect(() => {
    if (heard.current === listening) return;
    heard.current = listening;
    setSaid(listening ? "Listening" : "Stopped listening");
    const on = document.activeElement;
    if (on && on !== document.body) return; // it is somewhere of its own: leave it there
    if (listening) doneRef.current?.focus();
    else area.current?.focus();
  }, [listening]);

  /* Work that starts while the microphone is on keeps the words and closes it, so it never listens unseen. */
  useEffect(() => {
    if (streaming && listening) voice?.onDone();
  });

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    onKeyDownProp?.(e);
    if (e.defaultPrevented) return;
    // An input method confirms its text with Enter. Safari reports that Enter after compositionend, as keyCode 229.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    /* With a modifier held a key keeps its own meaning. Escape is the popover's, which hears it first. */
    if (offering && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const move = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (move) setPick((at + move + offers.length) % offers.length);
      else if (e.key === "Enter" || e.key === "Tab") choose(offers[at]!);
      if (move || e.key === "Enter" || e.key === "Tab") return e.preventDefault();
    }
    if (e.key === "ArrowUp" && !value && last.current && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      /* The names stay closed over a message that ends in one, so Enter sends it. */
      const ends = SIGN.exec(last.current);
      if (ends) setShut(`${ends[1]}${last.current.length - ends[2]!.length}`);
      write(e.currentTarget, last.current);
    } else if (e.key === "Escape" && streaming) {
      e.preventDefault();
      onStop?.();
    } else if (e.key === "Enter" && !e.shiftKey && (enterSends || e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      send();
    }
  }

  /** `how` is the press that asked: after a tap focus is left alone, so the keyboard does not open. */
  function removeFile(file: ComposerFile, how: "key" | "pointer") {
    const at = files.findIndex((f) => f.id === file.id);
    const next = files[at + 1] ?? files[at - 1];
    setSaid(`Removed ${file.name}`);
    file.onRemove?.();
    if (how === "key" || !coarse) after.current = next ? next.id : "field";
  }

  const Body = byWorld(useMaterial(), { press: PressBody, flat: ComposerFlatBody, device: ComposerDeviceBody, rack: ComposerRackBody, heat: ComposerHeatBody, matte: ComposerMatteBody, plain: ComposerPlainBody });
  const own = material === "matte" || material === "plain" || material === "device";
  const grow = big ? "md" : "sm";
  const quiet = own ? (
    tools
  ) : (
    <>
      {add && <Button size={grow} variant="ghost" type="button" icon={<PlusIcon />} aria-label="Add files" disabled={disabled} onClick={add} />}
      {voice && <Button size={grow} variant="ghost" type="button" icon={<MicIcon />} aria-label="Speak" aria-pressed={listening} disabled={disabled} onClick={listening ? voice.onDone : voice.onStart} />}
      {tools}
    </>
  );

  return (
    <PopoverPrimitive.Root open={offering}>
      {onFiles && (
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            take(e.target.files);
            e.target.value = "";
          }}
        />
      )}
      <PopoverPrimitive.Anchor virtualRef={area as RefObject<HTMLTextAreaElement>} />
      <Body
      className={className}
      disabled={disabled}
      coarse={coarse}
      big={big}
      chips={files.map((file) => (
        <motion.li
          key={file.id}
          layout={cuts ? false : "position"}
          ref={(el: HTMLLIElement | null) => {
            if (el) chips.current.set(file.id, el);
            else chips.current.delete(file.id);
          }}
          className="flex max-w-full min-w-0"
          initial={{ opacity: 0, scale: cuts ? 1 : 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, transition: exit }}
          transition={enter}
        >
          <FileChip
            name={file.name}
            size={file.size}
            progress={file.progress}
            preview={file.preview}
            onRemove={file.onRemove && !disabled ? (e) => removeFile(file, e.detail === 0 ? "key" : "pointer") : undefined}
          />
        </motion.li>
      ))}
      label={label}
      areaId={areaId}
      area={{
        ...textarea,
        "aria-describedby": [textarea["aria-describedby"], blocked && reasonId].filter(Boolean).join(" ") || undefined,
        ref: setArea,
        value,
        placeholder,
        disabled,
        enterKeyHint: enterSends ? "send" : "enter",
        ...(offering && { "aria-autocomplete": "list", "aria-controls": listId, "aria-activedescendant": `${listId}-${at}` }),
        onFocus: (e: FocusEvent<HTMLTextAreaElement>) => {
          setHere(true);
          onFocus?.(e);
        },
        onBlur: (e: FocusEvent<HTMLTextAreaElement>) => {
          setHere(false);
          onBlur?.(e);
        },
        onSelect: (e) => {
          setCaret(e.currentTarget.selectionStart);
          onSelect?.(e);
        },
        onPaste: (e: ClipboardEvent<HTMLTextAreaElement>) => {
          onPaste?.(e);
          /* A copied table or page brings a picture of itself along with its words: the words are what was meant. */
          if (onFiles && !e.defaultPrevented && e.clipboardData.files.length && !e.clipboardData.getData("text/plain")) {
            e.preventDefault();
            take(e.clipboardData.files);
          }
        },
        onChange: (e) => {
          setCaret(e.target.selectionStart);
          if (valueProp === undefined) setInner(e.target.value);
          onChange?.(e);
        },
        onKeyDown,
      } as ComposerBodyProps["area"]}
      tools={quiet}
      add={add}
      voice={voice && { ...voice, start: startRef, done: doneRef }}
      dropping={dropping}
      drop={drop}
      send={{
        ref: action,
        streaming,
        quiet: calm,
        disabled: streaming ? disabled : !canSend,
        onFocus: () => {
          tapped.current = false;
          actionFocused.current = true;
        },
        onBlur: () => {
          actionFocused.current = false;
        },
        onClick: (e) => {
          tapped.current = coarse && e.detail > 0;
          if (streaming) onStop?.();
          else send();
          if (!tapped.current) area.current?.focus();
        },
      }}
      /* Every body draws `status` last inside its root, so the reason sits under each of them. */
      status={
        <>
          {blocked && (
            <div data-part="blocked" className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-2 ps-5 pt-2.5">
              <p className="flex min-w-0 flex-[1_1_14rem] items-baseline gap-2 text-small text-fg">
                <WarningIcon size={16} aria-hidden="true" className="shrink-0 self-center text-warning-mark" />
                <span id={reasonId} className="min-w-0 [overflow-wrap:anywhere]">
                  {blocked.reason}
                </span>
              </p>
              {blocked.action && (
                <Button
                  size={big ? "md" : "sm"}
                  variant="secondary"
                  type="button"
                  className="ms-auto max-w-full"
                  onClick={(e) => {
                    unblocked.current = coarse && e.detail > 0 ? "send" : "field";
                    blocked.action?.onPress();
                  }}
                >
                  {blocked.action.label}
                </Button>
              )}
            </div>
          )}
          <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
            {said}
          </div>
        </>
      }
    />
      <PopoverPrimitive.Portal container={overlay ?? undefined}>
        <PopoverPrimitive.Content
          side="top"
          align="start"
          sideOffset={8}
          collisionPadding={12}
          role="presentation"
          onEscapeKeyDown={() => setShut(`${sign}${start}`)}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          className="matter-glass in-[[data-material=flat],[data-material=matte]]:[--glass-bg:var(--surface-1)] z-50 w-[min(20rem,var(--radix-popover-trigger-width))] rounded-surface p-1 text-fg"
        >
          <ul id={listId} role="listbox" aria-label={sign === "/" ? "Skills" : "Mention"} className="m-0 list-none p-0">
            {offers.map((s, i) => (
              <li
                key={s.name}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === at}
                onPointerMove={() => setPick(i)}
                onClick={() => choose(s)}
                className={
                  "flex min-h-control-md cursor-pointer items-center gap-3 rounded-control px-3 text-body [-webkit-tap-highlight-color:transparent] " +
                  (i === at ? "bg-[color-mix(in_oklab,var(--fg)_7%,transparent)] text-fg forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "text-fg")
                }
              >
                <span className="min-w-0 truncate">{s.name}</span>
                {s.note && <span className="ms-auto min-w-0 truncate text-small text-fg-muted">{s.note}</span>}
              </li>
            ))}
          </ul>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

/* --------------------------------------------------------------- ModelPicker */

export type ModelChoice = {
  /** Its real name, such as "Claude Opus 5.6". */
  name: string;
  /** What the button says when the logo already names the maker, such as "Opus 5.6". */
  short?: string;
  /** What it is good for, in a few grey words. */
  note?: string;
  /** Its maker's mark, from model-logos.tsx. */
  logo?: ReactNode;
  /** The thinking levels it really has, least first, such as Low to Max. Leave it out for a model that has none. */
  thinking?: string[];
};

/** What a world's body gets to set the thinking level with: the chosen model's own levels. */
export type ThinkingRowProps = { levels: string[]; value: string; onValueChange: (level: string) => void };

export type ModelPickerProps = {
  /** The models you offer, the usual one first. */
  models: ModelChoice[];
  /** The chosen model's name. */
  value: string;
  /** Called with the name of the model that was picked. */
  onValueChange: (name: string) => void;
  /** How hard it thinks: the chosen level, and what to call with a new one. It is also called when the model picked next has no such level. */
  thinking?: { value: string; onValueChange: (level: string) => void };
};

/** What a world's picker gets from the contract: the button, the choices and what picking does. */
export type ModelPickerBodyProps = {
  trigger: ReactElement<Record<string, unknown>>;
  models: ModelChoice[];
  value: string;
  onPick: (name: string) => void;
  /** The chosen model's levels, empty when it has none or no thinking was passed. */
  levels: string[];
  level: string | undefined;
  onLevel: (level: string) => void;
};

/** The thinking level as a submenu of choices. Device sets it in place instead (worlds/device/composer.tsx). */
function ThinkingSubmenu({ levels, value, onValueChange }: ThinkingRowProps) {
  return (
    <MenuSub label="Thinking" value={value}>
      <MenuRadioGroup value={value} onValueChange={onValueChange}>
        {levels.map((l) => (
          <MenuRadioItem key={l} value={l}>
            {l}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    </MenuSub>
  );
}

/** Which model answers, and how hard it thinks, behind one quiet button. Pass it in the composer's `tools`. */
export function ModelPicker({ models, value, onValueChange, thinking }: ModelPickerProps) {
  const { compact, coarse } = useDevice();
  const Body = byWorld<((props: ModelPickerBodyProps) => ReactNode) | null>(useMaterial(), { press: null, heat: ModelPickerHeat });
  const chosen = models.find((m) => m.name === value);
  const levels = (thinking && chosen?.thinking) || [];
  const level = levels.length > 0 ? thinking!.value : undefined;
  const ThinkingRow = byWorld(useMaterial(), { press: ThinkingSubmenu, device: ThinkingDeviceRow });
  const pick = (name: string) => {
    onValueChange(name);
    const next = models.find((m) => m.name === name)?.thinking ?? [];
    /* A level the next model lacks was past its last one, unless it was the first the old model had. */
    if (thinking && next.length > 0 && !next.includes(thinking.value)) thinking.onValueChange(levels.indexOf(thinking.value) === 0 ? next[0]! : next[next.length - 1]!);
  };
  const trigger = (
    <Button size={compact || coarse ? "md" : "sm"} variant="ghost" type="button" className={compact ? "px-2!" : undefined} aria-label={`Model: ${value}${level ? `, thinking ${level}` : ""}`}>
      {chosen?.logo}
      {/* Too narrow for the name, as at 200% text on a small phone: the logo stands for it, and the label still says it. */}
      <span className={"matter-trim min-w-0 overflow-x-clip text-ellipsis whitespace-nowrap" + (chosen?.logo ? " @max-[12rem]/row:hidden" : "")}>{chosen?.short ?? value}</span>
      {/* A phone keeps the row for the name, the voice and Send. The level is in the menu and in the label. */}
      {level && !compact && <span className="matter-trim text-fg-muted @max-[26rem]/composer:hidden">{level}</span>}
      <ChevronDownIcon size={12} />
    </Button>
  );
  if (Body) {
    return <Body trigger={trigger} models={models} value={value} onPick={pick} levels={levels} level={level} onLevel={(l) => thinking?.onValueChange(l)} />;
  }
  return (
    <Menu trigger={trigger}>
      <MenuRadioGroup value={value} onValueChange={pick}>
        {models.map((m) => (
          <MenuRadioItem key={m.name} value={m.name} icon={m.logo}>
            {m.name}
            {m.note && (
              <span className="ms-2 text-fg-muted">
                <span className="sr-only">, </span>
                {m.note}
              </span>
            )}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
      {thinking && level && (
        <>
          <MenuSeparator />
          <ThinkingRow levels={levels} value={level} onValueChange={thinking.onValueChange} />
        </>
      )}
    </Menu>
  );
}
