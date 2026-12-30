/**
 * Color picker (taste/anatomies.md, Color picker): one colour, picked by eye or typed as hex. ColorPanel is the picker
 * on its own; ColorPicker is a field that opens it in a Popover.
 *
 * - Loud: the colour itself. Top to bottom: a 150px shade square, a thin hue line, one row with a 40px swatch of the
 *   colour and the hex field, then the swatches when given. There is no alpha.
 * - The colour is the only colour. The handles are white rings filled with it, and the one edge drawn round the user's
 *   colours is a hairline, which keeps white and black visible. No colour is written in this file: white, black and
 *   the gradient stops are computed. Forced colors leaves these surfaces alone, because their colour is the content.
 * - Rack, Heat and Plain draw the handles and swatches square. Everything else is one body for every world: the hex
 *   field and the trigger take each world's field.
 * - Values are six-digit lowercase hex strings with the hash. The panel keeps its own hue, saturation and brightness,
 *   so black and grey never lose the hue.
 * - Keyboard (the React Aria ColorArea pattern): two visually hidden range inputs for the square, Saturation in the tab
 *   order and Brightness at tabindex -1. Arrows move the handle by 1%, Shift by 10%, Page Up and Page Down move
 *   brightness by 10, Home and End take saturation to its ends. The hue is a native range input. Each input's
 *   aria-valuetext says the colour in words.
 * - Pointer: pressing moves the handle there and starts a drag that follows 1:1 and changes the value live.
 * - Hex: a partly typed hex changes nothing; six digits apply at once; three apply on Enter or on leaving the field;
 *   leaving it with anything else puts the last colour back.
 * - ColorPicker is Field's recessed field: a chip of the colour and the hex in ink, or "No colour" in grey. The panel
 *   opens in a Popover, a bottom sheet on a phone. A form gets the value through a hidden field named `name`.
 * - Motion: none while a hand moves a handle, because an eased colour would lag it. In Matte a pressed swatch is different:
 *   the ring goes to it, and both handles travel to where that colour is.
 * - Matte: the hex field carries the chip, so the colour is not shown a second time beside it, and the hue line is thicker.
 */
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type AriaAttributes,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import { AT_ONCE, lastInput, useMaterial, useTransition } from "@/motion";
import { FieldFrame, Input, selectOnEnter } from "@/components/input";
import { Popover } from "@/components/popover";

/* ----------------------------------------------------------------- color math */

/** Hue in degrees (0 to 360), saturation and brightness from 0 to 1. */
type Hsv = { h: number; s: number; v: number };

/** One of the swatches. */
export type ColorSwatch = {
  /** The color, as hex. */
  value: string;
  /** Its name, such as "Atelier blue". It names the swatch for screen readers and shows as its tooltip. */
  label: string;
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const HEX_DIGITS = /^[0-9a-f]{6}$/;
const SHORT_DIGITS = /^[0-9a-f]{3}$/;

/** Reads "#2f6fe4", "2F6FE4", "#26e" or "26e" as a six-digit lowercase hex with the hash. Anything else is null. */
function parseHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, "").toLowerCase();
  if (HEX_DIGITS.test(raw)) return "#" + raw;
  if (SHORT_DIGITS.test(raw)) return "#" + raw.split("").map((c) => c + c).join("");
  return null;
}

const toRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const byte = (n: number) => Math.round(clamp(n, 0, 1) * 255).toString(16).padStart(2, "0");

/** Hue, saturation and brightness to hex. */
function hsvToHex({ h, s, v }: Hsv): string {
  const f = (k: number) => {
    const t = (k + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(t, 4 - t, 1));
  };
  return "#" + byte(f(5)) + byte(f(3)) + byte(f(1));
}

/** Hex to hue, saturation and brightness. A grey has hue 0; the panel keeps its own hue, so it never jumps to red. */
function hexToHsv(hex: string): Hsv {
  const [r, g, b] = toRgb(hex).map((c) => c / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

const WHITE = hsvToHex({ h: 0, s: 0, v: 1 });
const BLACK = hsvToHex({ h: 0, s: 0, v: 0 });

/** APCA's screen luminance (0.0.98G): sRGB to the 2.4 power, without the WCAG 2 linear toe. */
function screenY(hex: string) {
  const [r, g, b] = toRgb(hex).map((c) => (c / 255) ** 2.4) as [number, number, number];
  return 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
}

/** APCA lightness contrast (Lc) of text on a background, as a magnitude: 75 suits body text, 60 content, 45 large text. */
function apca(text: string, bg: string) {
  const soft = (y: number) => (y > 0.022 ? y : y + (0.022 - y) ** 1.414);
  const t = soft(screenY(text));
  const b = soft(screenY(bg));
  const s = b > t ? (b ** 0.56 - t ** 0.57) * 1.14 : (t ** 0.62 - b ** 0.65) * 1.14;
  return s < 0.1 ? 0 : (s - 0.027) * 100;
}

/**
 * Black or white as hex, whichever reads better on this color: for text or a mark drawn on the user's color, where no
 * token is sure to read. Chosen by APCA, not the WCAG 2 ratio: on mid tones such as a rust (#b3613c) the WCAG 2 ratio
 * calls black and white even (4.7 and 4.5) and picks black, where white reads twice as well (Lc 76 against 33).
 */
export const getContrastInk = (hex: string) => (apca(WHITE, hex) >= apca(BLACK, hex) ? WHITE : BLACK);

const HUES: [number, string][] = [
  [15, "red"],
  [40, "orange"],
  [65, "yellow"],
  [160, "green"],
  [195, "teal"],
  [255, "blue"],
  [290, "violet"],
  [340, "pink"],
  [360, "red"],
];

/** A color in words, such as "Dark blue" or "Light grey", for screen readers and for the field's name. */
export function describeColor(hex: string): string {
  const { h, s, v } = hexToHsv(hex);
  const l = v * (1 - s / 2); // the lightness of the same color in HSL
  const chroma = v * s;
  if (chroma < 0.08) {
    if (l > 0.95) return "White";
    if (l < 0.06) return "Black";
    return l > 0.7 ? "Light grey" : l < 0.3 ? "Dark grey" : "Grey";
  }
  const name = HUES.find(([end]) => h < end)?.[1] ?? "red";
  const tone = l < 0.3 ? "Dark " : l > 0.7 ? "Light " : "";
  return tone ? tone + name : name[0]!.toUpperCase() + name.slice(1);
}

const say = (hex: string) => `${describeColor(hex)}, ${hex}`;

/* ----------------------------------------------------------------- styles */

/* Round, except where the world is square. */
const ROUND =
  "rounded-pill in-[[data-material=rack]]:rounded-control in-[[data-material=heat]]:rounded-none in-[[data-material=plain]]:rounded-none";

/* A handle: a white ring filled with the colour, with a hairline outside so it holds on a white corner. */
const HANDLE =
  "pointer-events-none absolute block size-5 -translate-x-1/2 -translate-y-1/2 border-[3px] forced-color-adjust-none " +
  "shadow-[0_0_0_1px_color-mix(in_oklab,black_25%,transparent)] " +
  ROUND +
  " ";
const HANDLE_FOCUS = "outline-2 outline-solid outline-focus";

/* Device: the hue runs in a groove cut for it and its handle is a small cap with a grip line; a swatch is a small key,
   and the chosen one stays down with an ink bar under it. */
const DEVICE_SLOT =
  "absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 rounded-pill bg-tray shadow-(--tray-shade) forced-colors:border";
const DEVICE_STRIP = " in-[[data-material=device]]:inset-x-1 in-[[data-material=device]]:h-2 in-[[data-material=device]]:rounded-pill";
const HUE_CAP =
  "in-[[data-material=device]]:h-6 in-[[data-material=device]]:w-3.5 in-[[data-material=device]]:rounded-[calc(var(--radius-control)-4px)] in-[[data-material=device]]:border-0 " +
  "in-[[data-material=device]]:bg-cap! in-[[data-material=device]]:shadow-(--key-lift) in-[[data-material=device]]:after:absolute in-[[data-material=device]]:after:inset-y-1.5 " +
  "in-[[data-material=device]]:after:left-1/2 in-[[data-material=device]]:after:w-px in-[[data-material=device]]:after:bg-[color-mix(in_oklab,var(--fg)_35%,transparent)] forced-colors:in-[[data-material=device]]:border ";
const DEVICE_SWATCH =
  " in-[[data-material=device]]:size-7 in-[[data-material=device]]:rounded-[calc(var(--radius-control)-4px)] in-[[data-material=device]]:shadow-(--key-lift) " +
  "in-[[data-material=device]]:transition-[translate] in-[[data-material=device]]:duration-(--dur-instant) in-[[data-material=device]]:ease-matter " +
  "in-[[data-material=device]]:peer-checked:translate-y-(--press-depth) in-[[data-material=device]]:peer-checked:shadow-(--block-press) in-[[data-material=device]]:peer-checked:outline-0";
const DEVICE_BAR =
  "pointer-events-none absolute -bottom-2 left-1/2 hidden h-0.5 w-3.5 -translate-x-1/2 rounded-pill bg-fg in-[[data-material=device]]:peer-checked:block forced-colors:bg-[Highlight]";

/* A hairline over the user's colour, so white still has an edge on a light surface and black on a dark one. It takes
   the corner of what it lies on. */
const HAIRLINE = "pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--fg)_14%,transparent)] ";

/* The shade square's corner; Depth and Matte round it with their panel. */
const SQUARE = "rounded-control in-[[data-material=flat],[data-material=matte]]:rounded-[calc(var(--radius-surface)-4px)]";
const SWATCH = "rounded-[min(var(--radius-control),calc(var(--control-sm)/2))]";

/* Field's recessed look on a button (input.tsx), with each world's own field. */
const FIELD =
  "matter-field flex h-control-md w-full min-w-0 cursor-pointer items-center gap-2 rounded-control bg-field px-control-pad-md text-left font-field text-body font-normal text-field-ink " +
  "pointer-coarse:text-(length:--control-text-lg) [-webkit-tap-highlight-color:transparent] " +
  "shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)] " +
  "matter-press " +
  "focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_1px_var(--focus),var(--field-shade),var(--focus-ring)] " +
  "aria-invalid:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)] " +
  "aria-invalid:focus-visible:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade),var(--focus-ring)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  "in-[[data-material=flat],[data-material=matte]]:shadow-none in-[[data-material=flat],[data-material=matte]]:focus-visible:shadow-(--focus-ring) " +
  "in-[[data-material=flat],[data-material=matte]]:aria-invalid:shadow-[0_0_0_2px_var(--canvas),0_0_0_4px_var(--danger)] " +
  /* Plain's text field is not drawn from the field tokens, so the trigger follows it by name. */
  "in-[[data-material=plain]]:border-b in-[[data-material=plain]]:border-line-control in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:px-0 in-[[data-material=plain]]:shadow-none " +
  "in-[[data-material=plain]]:focus-visible:border-b-2 in-[[data-material=plain]]:focus-visible:border-focus in-[[data-material=plain]]:focus-visible:shadow-none " +
  "in-[[data-material=plain]]:aria-invalid:border-b-2 in-[[data-material=plain]]:aria-invalid:border-danger in-[[data-material=plain]]:aria-invalid:shadow-none " +
  "in-[[data-material=plain]]:disabled:border-b in-[[data-material=plain]]:disabled:border-line in-[[data-material=plain]]:disabled:bg-transparent in-[[data-material=plain]]:disabled:shadow-none " +
  "forced-colors:border forced-colors:focus-visible:outline-(length:--focus-width) forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-offset-(--focus-gap)";

/* ----------------------------------------------------------------- the panel */

export type ColorPanelProps = {
  /** Names the panel for screen readers, such as "Cover colour". It is not shown: put a visible label beside the panel, or use ColorPicker. */
  label: string;
  /** The colour as hex, when you control it. Pair it with onValueChange. */
  value?: string;
  /** The colour it starts at when you do not control it. Defaults to a mid blue. */
  defaultValue?: string;
  /** Called with the new hex on every change: a drag as it moves, a key, the hex field or a swatch. */
  onValueChange?: (value: string) => void;
  /** Colours to pick in one press, such as a brand's palette. */
  swatches?: ColorSwatch[];
  /** Extra classes for the wrapper, such as a width. */
  className?: string;
};

const START = hsvToHex({ h: 220, s: 0.8, v: 0.85 });

/** The picker on its own: a shade square, a hue line, the colour with its hex, and optional swatches. */
export function ColorPanel({ label, value: valueProp, defaultValue, onValueChange, swatches, className }: ColorPanelProps) {
  const [inner, setInner] = useState(() => parseHex(defaultValue ?? "") ?? START);
  const value = parseHex(valueProp ?? "") ?? inner;
  return (
    <Panel
      label={label}
      value={value}
      swatches={swatches}
      className={className}
      onPick={(hex) => {
        if (valueProp === undefined) setInner(hex);
        onValueChange?.(hex);
      }}
    />
  );
}

type PanelProps = {
  label: string;
  /** Null when nothing is chosen yet: the handles start at the default, and any pick counts. */
  value: string | null;
  onPick: (hex: string) => void;
  swatches?: ColorSwatch[];
  className?: string;
};

function Panel({ label, value: chosen, onPick, swatches, className = "" }: PanelProps) {
  const device = useMaterial() === "device";
  const id = useId().replace(/[^\w-]/g, "");
  const value = chosen ?? START;

  /* Hue, saturation and brightness are kept here. A new colour from outside replaces them, but black and grey have no
     hue of their own, so the panel's stays. */
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  let shown = hsv;
  if (hsvToHex(hsv) !== value) {
    const next = hexToHsv(value);
    shown = next.s === 0 || next.v === 0 ? { ...next, h: hsv.h } : next;
  }
  if (shown !== hsv) setHsv(shown);

  const [draft, setDraft] = useState<string | null>(null); // the hex while it is being typed
  const matte = useMaterial() === "matte";
  const travel = useTransition("expressive");
  /* Matte: the handles travel only after a swatch is pressed. A hand or a key moves them at once. */
  const glides = useRef(false);
  const areaHandle = useRef<HTMLSpanElement>(null);
  const hueHandle = useRef<HTMLSpanElement>(null);
  const stood = useRef(hsv);
  useLayoutEffect(() => {
    const old = stood.current;
    stood.current = hsv;
    if (!glides.current) return;
    glides.current = false;
    if (!travel.duration) return;
    const ease = Array.isArray(travel.ease) ? `cubic-bezier(${travel.ease.join(", ")})` : "ease";
    const from = (el: HTMLElement | null, x: number, y: number) => {
      const track = el?.parentElement;
      if (track) el.animate([{ transform: `translate(${x * track.offsetWidth}px, ${y * track.offsetHeight}px)` }, { transform: "none" }], { duration: Number(travel.duration) * 1000, easing: ease });
    };
    from(areaHandle.current, old.s - hsv.s, hsv.v - old.v);
    from(hueHandle.current, (old.h - hsv.h) / 360, 0);
  }, [hsv, travel]);
  const sInput = useRef<HTMLInputElement>(null);
  const dragging = useRef<"area" | "hue" | null>(null);
  const [ring, setRing] = useState<"area" | "hue" | null>(null); // which handle has keyboard focus, so its ring shows

  const apply = (next: Hsv) => {
    const n = { h: clamp(next.h, 0, 360), s: clamp(next.s, 0, 1), v: clamp(next.v, 0, 1) };
    setHsv(n);
    const hex = hsvToHex(n);
    if (hex !== chosen) onPick(hex);
  };
  /* A change from anywhere but the hex field replaces what was being typed there. */
  const set = (next: Hsv) => {
    setDraft(null);
    apply(next);
  };
  const applyHex = (hex: string) => {
    const n = hexToHsv(hex);
    apply(n.s === 0 || n.v === 0 ? { ...n, h: hsv.h } : n);
  };

  /* ---- pointer */

  const fromArea = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    set({ h: hsv.h, s: (e.clientX - box.left) / Math.max(1, box.width), v: (box.bottom - e.clientY) / Math.max(1, box.height) });
  };
  const fromHue = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    set({ ...hsv, h: ((e.clientX - box.left) / Math.max(1, box.width)) * 360 });
  };
  const press = (kind: "area" | "hue", e: PointerEvent<HTMLDivElement>, focus: () => void) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = kind;
    setRing(null);
    (kind === "area" ? fromArea : fromHue)(e);
    focus();
  };
  const release = () => {
    dragging.current = null;
  };

  /* ---- keyboard */

  const onAreaKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const n = (e.shiftKey ? 10 : 1) / 100;
    const moves: Record<string, Partial<Hsv>> = {
      ArrowLeft: { s: hsv.s - n },
      ArrowRight: { s: hsv.s + n },
      ArrowDown: { v: hsv.v - n },
      ArrowUp: { v: hsv.v + n },
      PageDown: { v: hsv.v - 0.1 },
      PageUp: { v: hsv.v + 0.1 },
      Home: { s: 0 },
      End: { s: 1 },
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    setRing("area");
    set({ ...hsv, ...move });
  };

  /* The hue input is native, so its own keys work; Shift adds ten-degree steps, as on the square. */
  const onHueKey = (e: KeyboardEvent<HTMLInputElement>) => {
    setRing("hue");
    if (!e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    set({ ...hsv, h: hsv.h + (e.key === "ArrowLeft" || e.key === "ArrowDown" ? -10 : 10) });
  };

  /* A press focuses the input for the keys that follow, and that is not keyboard focus, so only Tab shows the ring. */
  const focusProps = (kind: "area" | "hue") => ({
    onFocus: (e: { currentTarget: HTMLInputElement }) => {
      if (!dragging.current && e.currentTarget.matches(":focus-visible")) setRing(kind);
    },
    onBlur: () => setRing(null),
  });

  /* ---- hex */

  const type = (text: string) => {
    const digits = text.replace(/^\s*#?/, "");
    setDraft(digits);
    if (HEX_DIGITS.test(digits.toLowerCase())) applyHex("#" + digits.toLowerCase());
  };
  /* Leaving the field: three digits become a colour; anything else unfinished is dropped. */
  const commitDraft = () => {
    if (draft !== null && SHORT_DIGITS.test(draft.toLowerCase())) applyHex(parseHex(draft)!);
    setDraft(null);
  };

  /* ---- what is drawn */

  const words = say(value);
  const pure = hsvToHex({ h: hsv.h, s: 1, v: 1 });
  const hueStops = [0, 60, 120, 180, 240, 300, 360].map((h) => hsvToHex({ h, s: 1, v: 1 })).join(", ");
  const areaInput = (axis: "s" | "v") => ({
    type: "range" as const,
    min: 0,
    max: 100,
    step: 1,
    value: Math.round(hsv[axis] * 100),
    "aria-label": axis === "s" ? "Saturation" : "Brightness",
    "aria-valuetext": `${axis === "s" ? "Saturation" : "Brightness"} ${Math.round(hsv[axis] * 100)}%, ${words}`,
    "aria-describedby": `${id}-area`,
    onKeyDown: onAreaKey,
    ...focusProps("area"),
    onChange: (e: ChangeEvent<HTMLInputElement>) => set({ ...hsv, [axis]: Number(e.target.value) / 100 }),
  });

  return (
    <div role="group" aria-label={label} className={"grid grid-cols-[minmax(0,1fr)] " + className}>
      <span id={`${id}-area`} className="sr-only">
        {label}. Saturation left to right, brightness bottom to top.
      </span>

      {/* Saturation and brightness. */}
      <div
        data-no-drag=""
        className="relative h-37.5 w-full cursor-crosshair touch-none select-none"
        onMouseDown={(e) => e.preventDefault() /* the press would blur the input it is about to focus */}
        onPointerDown={(e) => press("area", e, () => sInput.current?.focus({ preventScroll: true }))}
        onPointerMove={(e) => dragging.current === "area" && fromArea(e)}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <span
          aria-hidden="true"
          className={"absolute inset-0 forced-color-adjust-none " + SQUARE}
          style={{ backgroundColor: pure, backgroundImage: `linear-gradient(to top, ${BLACK}, transparent), linear-gradient(to right, ${WHITE}, transparent)` }}
        >
          <span className={HAIRLINE + SQUARE} />
        </span>
        <input ref={sInput} className="sr-only" {...areaInput("s")} />
        <input className="sr-only" tabIndex={-1} aria-orientation="vertical" {...areaInput("v")} />
        <span
          ref={areaHandle}
          aria-hidden="true"
          className={HANDLE + (ring === "area" ? HANDLE_FOCUS : "")}
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, backgroundColor: value, borderColor: WHITE }}
        />
      </div>

      {/* Hue: a 6px line in a 20px row. */}
      <div
        data-no-drag=""
        className="relative mt-0.5 h-5 w-full cursor-pointer touch-none select-none pointer-coarse:my-3"
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => press("hue", e, () => e.currentTarget.querySelector("input")?.focus({ preventScroll: true }))}
        onPointerMove={(e) => dragging.current === "hue" && fromHue(e)}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        {device && <span aria-hidden="true" data-part="slot" className={DEVICE_SLOT} />}
        <span
          aria-hidden="true"
          className={"absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-control in-[[data-material=matte]]:h-3 in-[[data-material=matte]]:rounded-pill forced-color-adjust-none" + DEVICE_STRIP}
          style={{ backgroundImage: `linear-gradient(to right, ${hueStops})` }}
        />
        {/* A 24px target under a mouse and 44px for a finger. */}
        <span aria-hidden="true" className="absolute inset-x-0 -inset-y-0.5 pointer-coarse:-inset-y-3" />
        <input
          type="range"
          className="sr-only"
          min={0}
          max={360}
          step={1}
          value={Math.round(hsv.h)}
          aria-label="Hue"
          aria-valuetext={`Hue ${Math.round(hsv.h)} degrees, ${words}`}
          onKeyDown={onHueKey}
          {...focusProps("hue")}
          onChange={(e) => set({ ...hsv, h: Number(e.target.value) })}
        />
        <span
          ref={hueHandle}
          aria-hidden="true"
          data-part={device ? "cap" : undefined}
          className={HANDLE + HUE_CAP + "top-1/2 " + (ring === "hue" ? HANDLE_FOCUS : "")}
          style={{ left: `${(hsv.h / 360) * 100}%`, backgroundColor: pure, borderColor: WHITE }}
        />
      </div>

      {/* The colour and its hex. */}
      <div className="mt-3 flex items-center gap-2.5">
        {!matte && (
          <span aria-hidden="true" className={"relative size-10 shrink-0 forced-color-adjust-none " + SWATCH} style={{ backgroundColor: value }}>
            <span className={HAIRLINE + SWATCH} />
          </span>
        )}
        <div className="relative min-w-0 flex-1 [&_input]:pl-7! [&_input]:font-mono [&_input]:uppercase in-[[data-material=plain]]:[&_input]:pl-4! in-[[data-material=matte]]:[&_input]:pl-14!">
          <Input
            aria-label="Hex"
            aria-invalid={draft !== null && !/^[0-9a-f]{0,6}$/i.test(draft)}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            maxLength={7}
            value={draft ?? value.slice(1).toUpperCase()}
            onValueChange={type}
            {...selectOnEnter}
            onBlur={(e) => {
              selectOnEnter.onBlur(e);
              commitDraft();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitDraft();
              }
            }}
          />
          {matte && (
            <span aria-hidden="true" className={"pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 forced-color-adjust-none " + ROUND} style={{ backgroundColor: value }}>
              <span className={HAIRLINE + ROUND} />
            </span>
          )}
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-body text-field-ink-subtle in-[[data-material=plain]]:left-0 in-[[data-material=matte]]:left-10">
            #
          </span>
        </div>
      </div>

      {swatches && swatches.length > 0 && (
        <fieldset className="m-0 mt-3 min-w-0 border-0 p-0">
          <legend className="sr-only">Swatches</legend>
          {/* A finger's 44px targets must not overlap, so the rounds stand further apart under one. */}
          <div className="flex flex-wrap gap-2 p-0.5 pointer-coarse:gap-5 pointer-coarse:py-2.5 in-[[data-material=device]]:pb-2.5">
            {swatches.map((sw) => {
              const hex = parseHex(sw.value);
              if (!hex) return null;
              return (
                <label key={sw.value + sw.label} title={sw.label} className="matter-target relative block cursor-pointer [-webkit-tap-highlight-color:transparent]">
                  <input
                    type="radio"
                    name={`${id}-swatch`}
                    className="peer sr-only"
                    checked={hex === chosen}
                    aria-label={`${sw.label}, ${hex}`}
                    onChange={() => {
                      setDraft(null);
                      glides.current = matte && lastInput() !== "keyboard";
                      applyHex(hex);
                    }}
                  />
                  {matte && hex === chosen && (
                    <motion.span aria-hidden="true" layoutId={`${id}-ring`} transition={lastInput() === "keyboard" ? AT_ONCE : travel} className="pointer-events-none absolute -inset-1 rounded-pill border-2 border-fg forced-colors:border-[Highlight]" />
                  )}
                  <span
                    aria-hidden="true"
                    className={
                      "relative block size-6 forced-color-adjust-none " +
                      ROUND +
                      DEVICE_SWATCH +
                      (matte ? " " : " peer-checked:outline-2 peer-checked:outline-offset-2 peer-checked:outline-solid peer-checked:outline-fg ") +
                      "peer-focus-visible:outline-(length:--focus-width) peer-focus-visible:outline-offset-(--focus-gap) peer-focus-visible:outline-solid peer-focus-visible:outline-focus!"
                    }
                    style={{ backgroundColor: hex }}
                  >
                    <span className={HAIRLINE + ROUND + " in-[[data-material=device]]:rounded-[calc(var(--radius-control)-4px)]"} />
                  </span>
                  <span aria-hidden="true" className={DEVICE_BAR} />
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- ColorPicker */

export type ColorPickerProps = {
  /** The label above the field. It also names the popover, and the sheet's heading on a phone, so keep it short. */
  label: string;
  /** The colour as hex, or null for none, when you control it. Pair it with onValueChange. */
  value?: string | null;
  /** The colour it starts at when you do not control it. */
  defaultValue?: string | null;
  /** Called with the new hex on every change while the panel is open. */
  onValueChange?: (value: string) => void;
  /** Colours to pick in one press, shown in the panel. */
  swatches?: ColorSwatch[];
  /** The name a form sends the hex under, through a hidden field. */
  name?: string;
  /** Makes the field unavailable. */
  disabled?: boolean;
  /** The field's id. One is made if you leave it out. */
  id?: string;
  /** Links help or an error you draw yourself, read after the field's name. */
  "aria-describedby"?: string;
  /** Draws the danger edge and marks the field invalid. Say what is wrong in text you link with aria-describedby. */
  "aria-invalid"?: AriaAttributes["aria-invalid"];
  /** Extra classes for the wrapper, such as a width. */
  className?: string;
};

/** A form field that opens a ColorPanel: Field's recessed field with a chip of the colour and its hex. */
export function ColorPicker({
  label,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  swatches,
  name,
  disabled = false,
  id: idProp,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  className = "",
}: ColorPickerProps) {
  const plain = useMaterial() === "plain";
  const [inner, setInner] = useState<string | null>(() => (defaultValue ? parseHex(defaultValue) : null));
  const value = valueProp === undefined ? inner : valueProp ? parseHex(valueProp) : null;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);

  const auto = useId();
  const id = idProp ?? auto;
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;

  return (
    /* The label points at the field, but a click only moves focus: a label click would otherwise open the panel. */
    <div
      className={className}
      onClick={(e) => {
        const at = (e.target as HTMLElement).closest("label");
        if (at?.id !== labelId) return;
        e.preventDefault();
        trigger.current?.focus();
      }}
    >
      <FieldFrame id={id} labelId={labelId} noteId="" label={label} note={undefined} error={undefined} disabled={disabled}>
        <Popover
          open={open}
          onOpenChange={setOpen}
          trigger={
            <button
              ref={trigger}
              id={id}
              type="button"
              disabled={disabled}
              aria-labelledby={`${labelId} ${valueId}`}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={FIELD + (plain ? " matter-rule" : " matter-edge")}
            >
              {value ? (
                <>
                  <span aria-hidden="true" className={"relative size-5 shrink-0 forced-color-adjust-none " + ROUND} style={{ backgroundColor: value }}>
                    <span className={HAIRLINE + ROUND} />
                  </span>
                  <span aria-hidden="true" className="min-w-0 flex-1 truncate font-mono tabular-nums">
                    {value.toUpperCase()}
                  </span>
                  <span id={valueId} className="sr-only">
                    {describeColor(value)}, {value.toUpperCase()}
                  </span>
                </>
              ) : (
                <span id={valueId} className={"min-w-0 flex-1 truncate " + (disabled ? "" : "text-field-ink-subtle")}>
                  No colour
                </span>
              )}
            </button>
          }
        >
          <ColorFloat>
            <Panel
              label={label}
              value={value}
              swatches={swatches}
              onPick={(hex) => {
                if (valueProp === undefined) setInner(hex);
                onValueChange?.(hex);
              }}
            />
          </ColorFloat>
        </Popover>
        {name && <input type="hidden" name={name} value={value ?? ""} />}
      </FieldFrame>
    </div>
  );
}

/** Stamps data-depth-float="color-picker" on the enclosing popover surface for Depth's floating glass guard. */
function ColorFloat({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const surface = ref.current?.closest<HTMLElement>("[data-popover-surface]");
    if (surface) surface.dataset.depthFloat = "color-picker";
  }, []);
  return <div ref={ref}>{children}</div>;
}
