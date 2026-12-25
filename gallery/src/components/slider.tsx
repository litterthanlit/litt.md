/**
 * Slider (components.md, "Slider"): one value on a continuous range, such as the default
 * animation speed. Built on Radix Slider (one thumb), which gives the role, the keys and the
 * form value. matter owns the look, the hand, the label row and the end words. RangeSlider, in the
 * same file, is the same control with two caps for a span (see "Range" below).
 *
 * - The post (material.md, 6; Nick's frames 119 and 121, made physical on the controls canvas, v1.0): a raised plate
 *   the control's height (44, md) at the control radius (--block, --plate-lift); a slot cut into it (--slot,
 *   --slot-shade: its top wall shades the floor and its lower wall catches the light); the part of the slot the cap has
 *   pulled out, a step darker (--slot-fill); and a cap riding in the slot, 8px wide, standing taller than the plate
 *   (--cap, --cap-lift), with a grip line down its face. Only raised things cast, straight down (R3). Never the
 *   accent (R6): a form can hold many sliders.
 * - Five props: label, value, onValueChange, range ({ min, max, step, minLabel, maxLabel }) and format, plus what a
 *   native range takes (defaultValue, name, disabled, id, className, ref). No notches, no home, no help line.
 * - Says its value (R5): always, at the end of the label row, at the small size in tabular figures, --fg-muted, and
 *   --fg while the cap is held (under Depth it is the loud thing of the row: ink at weight, with the label in grey).
 *   Words for the two ends sit under the plate ("Slower", "Faster"), only when range names them.
 * - The label names the thumb (aria-labelledby), and format feeds both the shown value and aria-valuetext. The thumb Radix keeps is invisible; the cap you see is this file's, so it can glide.
 * - Hand (R4): press on the cap and it is held where it was taken, so it moves with the finger 1:1, with no easing;
 *   press on the slot and the cap goes there on the responsive spring, then follows. While held it sinks
 *   --press-depth and its cast tightens (--cap-press), at once. Pushed fast it leans into the move, at most 4°, and
 *   rights itself on the spring when the hand slows. The hand is this file's, not Radix's (Radix maps the pointer
 *   across the whole width, which would jump the cap under the finger).
 * - Keys: arrows step, Home and End go to the ends, Page Up and Page Down move about a tenth of the range (whole
 *   steps, never fewer than one); the cap glides there on the responsive spring. The focus ring is on the plate, for
 *   :focus-visible only.
 * - Motion moves only transforms: the cap and the fill slide by translate (the fill's rail is as wide as the cap's
 *   travel), and the lean and the sink are the cap's own transform. Reduced motion stills the glide and the lean.
 * - Touch: the plate is 44px tall. The slider owns horizontal drags: it is marked data-no-drag, so a sheet never moves
 *   under it, and its touch-action leaves vertical scrolling to the page.
 * - Disabled: everything lies flat (nothing to push): the plate --surface-2 with a hairline, the slot --surface-3,
 *   the cap --surface-2 with a hairline. The label dims to --fg-disabled; the value and the end words stay at
 *   --fg-subtle, because they are still read.
 * - Bodies (proposals/worlds.md, Bodies): this file is the contract (the props, the Radix root and thumbs, the label and
 *   value words, the hand, the keys, the range form) and the Press body, which is the default: a deep slot, and the value on a raised face that rides over the cap (a single slider with a value stands 68px tall for it). Flat
 *   (Depth: a glass tube, blue light in it, a clear bead, the value loud at the end of the label row) lives in worlds/flat/slider.tsx and Device (a
 *   fader: a well, engraved ticks, a key for a cap, the value in words at the end of the label row) in worlds/device/slider.tsx, and Rack (a value bar in a box, a 2px ink line at the value) in worlds/rack/slider.tsx. Each takes
 *   SliderBodyProps and carries data-body on its root. Matte (worlds/matte/slider.tsx) is a white slab in a tray, the handle and the reading in one:
 *   no bead, line or end words (a screen reader still hears them), and the value at the end of the label row. The travel's inset is --sl-pad: the body's root sets it, and
 *   padOf reads it back as the root's left padding.
 * - Forced colors drops box-shadow and background colors, so the plate, the slot and the cap get real borders and
 *   the cap takes the system highlight.
 *
 * Range (components.md, "Slider", the Range bullet): RangeSlider is two caps in one slot with the fill between them,
 * such as builds that took between 20s and 80s in a table filter. The span shows at the end of the label row ("20s
 * to 80s"). It reuses the plate, the label row, the end words and the disabled look above. The two caps stay one step
 * apart.
 * - Names: each thumb is named by the label and its end ("Build time, from", "Build time, to"), and gets its own
 *   aria-valuetext from format. The shown value reads "20s to 80s": words, never a dash. The two thumbs sit in a
 *   group named by the label (and marked aria-disabled when it is), so a screen reader says they belong together,
 *   and the dimmed label of a disabled range is known to be inactive.
 * - Hand: a press takes the nearer cap, held where it was taken when the press is on it, or sent to the finger when
 *   it is not. The focused cap draws the focus ring around itself, so you can tell which one the keys move.
 * - The caps never cross and stay one step apart. Radix would swap them (or mis-round a decimal
 *   step), so Radix keeps their order (preserveThumbOrder) and this file holds the gap.
 * - Keys act on the focused thumb. The arrows are Radix's. Home, End, Page Up and Page Down are handled here,
 *   because Radix sends Home to the first thumb and End to the last, whichever has focus.
 * - A form sends both values under name (FormData.getAll(name) is [from, to]), not under name[].
 */
import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref, type RefObject } from "react";
import { SliderPlain } from "@/worlds/plain/slider";
import * as RadixSlider from "@radix-ui/react-slider";
import { byWorld, useMaterial } from "@/motion";
import { SliderDevice } from "@/worlds/device/slider";
import { SliderRack } from "@/worlds/rack/slider";
import { SliderFlat } from "@/worlds/flat/slider";
import { SliderHeat } from "@/worlds/heat/slider";
import { SliderMatte } from "@/worlds/matte/slider";

/** The numbers a slider runs over, and the words for its two ends. Every field is optional: it runs 0 to 100 in steps of 1. */
export type SliderRange = {
  /** The lowest value, with the cap at the start of the slot. */
  min?: number;
  /** The highest value, with the cap at the end of the slot. */
  max?: number;
  /** The gap between values. The cap snaps to it, and an arrow key moves one step. */
  step?: number;
  /** A word under the start of the track, such as "Precise". Say it only when the end means something. Matte draws no end words: its slab fills the tray, and a screen reader still hears them as the thumb's description. */
  minLabel?: ReactNode;
  /** A word under the end of the track, such as "Creative". Matte keeps it for screen readers only. */
  maxLabel?: ReactNode;
};

export type SliderProps = {
  /** The label above the slider, in grey, with the value at the other end of its line. Required, because it names the thumb for screen readers. */
  label: ReactNode;
  /** The value, when you control it. Pair it with onValueChange. */
  value?: number;
  /** The value it starts at when you do not control it, as on a native range. Without one, it starts at the lowest value. */
  defaultValue?: number;
  /** Called with the new value on every move of the cap, by pointer or key. */
  onValueChange?: (value: number) => void;
  /** The numbers it runs over and the words for its ends. */
  range?: SliderRange;
  /** Turns a value into text, such as 1 into "1.0x". It feeds the shown value and aria-valuetext. Without it, the number is shown as it is. */
  format?: (value: number) => string;
  /** Makes the slider unavailable: muted, skipped by Tab, and left out of a form, like a native field. */
  disabled?: boolean;
  /** The field name a form sends the value under. */
  name?: string;
  /** The id of the thumb, when you need your own. The label derives its id from it. */
  id?: string;
  /** Extra classes for the wrapper, such as a width. */
  className?: string;
  /** The thumb, for focus or a form library. */
  ref?: Ref<HTMLSpanElement>;
};

export type RangeSliderProps = {
  /** The label above the slider, with the span at the other end of its line ("20s to 80s"). Required: each thumb is named by it and its end, such as "Build time, from". */
  label: ReactNode;
  /** The two values, [from, to], when you control them. Pair it with onValueChange. */
  value?: [number, number];
  /** The values it starts at when you do not control them. Without them, it starts open, at [min, max]. */
  defaultValue?: [number, number];
  /** Called with [from, to] on every move of either end, by pointer or key. */
  onValueChange?: (value: [number, number]) => void;
  /** The numbers it runs over and the words for its ends. The two ends stay one step apart. */
  range?: SliderRange;
  /** Turns one value into text, such as 20 into "20s". It feeds the shown span ("20s to 80s") and each thumb's aria-valuetext. Without it, the number is shown as it is. */
  format?: (value: number) => string;
  /** Makes the slider unavailable: muted, skipped by Tab, and left out of a form, like a native field. */
  disabled?: boolean;
  /** The field name a form sends both values under: FormData.getAll(name) is [from, to]. */
  name?: string;
  /** The id of the from thumb, when you need your own. The label and the to thumb ("<id>-to") derive their ids from it. */
  id?: string;
  /** Extra classes for the wrapper, such as a width. */
  className?: string;
  /** The from thumb, for focus or a form library. */
  ref?: Ref<HTMLSpanElement>;
};

/* The plate: raised, at the control radius (R3: --block, --plate-lift). It is the hit area and, for a single slider,
   carries the focus ring. Disabled, it lies flat. With a value to carry it is 68px tall, so the face that says the
   value rides above the cap (tall); without, it is the control's height (44, md). Its --sl-pad is the cap's inset. */
const plateBase =
  "group relative block w-full cursor-grab rtl:-scale-x-100 touch-pan-y select-none rounded-control bg-block shadow-(--plate-lift) " +
  "pl-(--sl-pad) data-held:cursor-grabbing " +
  "data-disabled:cursor-not-allowed data-disabled:bg-surface-2 data-disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border";
const plateShort = " h-control-md [--sl-pad:max(14px,min(var(--radius-control),calc(var(--control-md)/2)))]";
const plateTall = " h-17 [--sl-pad:max(14px,min(var(--radius-control),34px))]";
const plateRing = "has-[:focus-visible]:outline-(length:--focus-width) has-[:focus-visible]:outline-offset-(--focus-gap) has-[:focus-visible]:outline-focus";

/* The slot: cut deep, 16px tall and 8px outside the cap's travel at each end, its corners the control radius less 2px.
   Its top wall shades the floor and its lower wall catches the light (--slot-shade). It clips the fill. Disabled, it is
   a flat --surface-3. */
const slot =
  "pointer-events-none absolute h-4 overflow-hidden rounded-[calc(var(--radius-control)-2px)] bg-slot shadow-(--slot-shade) " +
  "group-data-disabled:bg-surface-3 group-data-disabled:shadow-none forced-colors:border";
const slotShort = " top-3.5";
const slotTall = " top-10";

/* The cap's travel: inset (see inset) from each end of the plate, which is 8px in from the slot's ends. A rail as wide
   as the travel moves by translate, with the cap on its right edge, so the cap and the fill move by transform only. */
const capTravel = "pointer-events-none absolute inset-y-0";
const fillTravel = "absolute inset-y-0 left-2 right-2";
const fillLook =
  "bg-slot-fill shadow-(--slot-fill-shade) " +
  "group-data-disabled:bg-[color-mix(in_oklab,var(--fg)_12%,transparent)] group-data-disabled:shadow-none forced-colors:bg-[Highlight]";
/* The glide: a jump of the cap (a key, or a press on the slot) settles on the responsive spring. A drag follows 1:1. */
const glides = " transition-transform duration-(--dur-responsive) ease-responsive";

/* The cap: 8px wide, standing proud of the slot (36px tall, 4px from the plate's top, or 28px tall in the tall plate),
   centered on its rail's right edge. It leans from its foot and sinks while held, on the responsive spring. */
const capBoxBase = "absolute -right-1 w-2 origin-bottom transition-transform duration-(--dur-responsive) ease-responsive";
const capBox = capBoxBase + " top-1 h-9";
const capBoxTall = capBoxBase + " top-8.5 h-7";
const capFace = (held: boolean) =>
  "absolute inset-0 rounded-[calc(var(--radius-control)-2px)] forced-colors:border forced-colors:bg-[Highlight] " +
  (held ? "bg-cap-held shadow-(--cap-press) " : "bg-cap shadow-(--cap-lift) ") +
  "group-data-disabled:bg-surface-2 group-data-disabled:shadow-[inset_0_0_0_1px_var(--line)]";
const capGrip = "absolute inset-y-3 left-1/2 w-px -translate-x-1/2 bg-cap-grip group-data-disabled:bg-line";

/* The value's face: a small block raised on the plate above the cap (--block, --block-lift) that rides with it. Its
   edge over the cap's center slides from its left (value at the start) to its right (value at the end), so it stays
   over the cap and clear of the plate's ends. Held, it sinks with the cap. Disabled, it lies flat. */
const faceBox =
  "absolute top-2.5 right-0 flex h-5.5 min-w-11 items-center justify-center rounded-[calc(var(--radius-control)-2px)] px-2 " +
  "text-small tabular-nums transition-colors duration-(--dur-instant) ease-matter forced-colors:border " +
  "group-data-disabled:bg-surface-2 group-data-disabled:text-fg-subtle group-data-disabled:shadow-[inset_0_0_0_1px_var(--line)]";
const faceLook = (held: boolean) => (held ? "bg-block text-fg shadow-(--block-press) " : "bg-block text-fg-muted shadow-(--block-lift) ");

/* Radix's thumb holds the role, the keys and the value. The cap you see is drawn above it, so the thumb is invisible
   and as wide as the cap, which keeps it on the same travel. */
const thumbTrack = "absolute inset-y-0";
const thumbHidden = "block h-full w-2 opacity-0 focus-visible:outline-none";

/** How many digits a number needs after the point, so snapping to a step of 0.1 never leaves 0.30000000000000004. */
function places(n: number) {
  return (String(n).split(".")[1] ?? "").length;
}

/** The nearest value on the step grid, kept on the rail. */
function snapToStep(raw: number, min: number, max: number, step: number) {
  const snapped = Math.round((raw - min) / step) * step + min;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(Math.max(places(step), places(min))))));
}

/** What Page Up and Page Down move: about a tenth of the range, in whole steps, never fewer than one. Radix moves ten steps. */
function pageSteps(min: number, max: number, step: number) {
  return Math.max(1, Math.round((max - min) / step / 10));
}

/** Hands an element to a ref the caller passed, of either kind. */
function setRef<T>(ref: Ref<T> | undefined, el: T | null) {
  if (typeof ref === "function") ref(el);
  else if (ref) (ref as RefObject<T | null>).current = el;
}

/* How far in from each end of the plate the cap's center can go: 14px, or the plate's corner radius when that is
   larger (the plate draws it at most half its height). On a pill the cap then stands at the center of each end's
   half-circle, as clear of the curve as it is of the top and bottom, instead of rubbing it. The travel is the plate
   less twice this. --sl-pad (plateBase) is the CSS rule, and padOf reads it back as the plate's left padding; the 14 in both is PAD. */
const PAD = 14;
const inset = (less = 0) => `calc(var(--sl-pad) - ${less}px)`;
const insetX = (less = 0): CSSProperties => ({ left: inset(less), right: inset(less) });
function padOf(plate: HTMLElement) {
  return parseFloat(getComputedStyle(plate).paddingLeft) || PAD;
}

/** The pointer on the plate, undoing any scale above it: its x, the plate's width and the travel's inset, in the plate's own px. */
function measure(plate: HTMLElement, clientX: number) {
  const r = plate.getBoundingClientRect();
  const w = plate.offsetWidth || r.width;
  const scale = r.width / w || 1;
  return { x: (mirrored(plate) ? r.right - clientX : clientX - r.left) / scale, w, pad: padOf(plate) };
}
type Measure = ReturnType<typeof measure>;

/* Every body mirrors its root right to left (rtl:-scale-x-100), so the hand and the arrow keys read it from there. */
const mirrored = (plate: Element) => getComputedStyle(plate).scale.startsWith("-");

/* Radix is held left to right, so on a mirrored slider ← and → are answered here. Returns 1 to go up, -1 down, 0 for other keys. */
function mirroredArrow(event: KeyboardEvent<Element>) {
  const way = event.key === "ArrowLeft" ? 1 : event.key === "ArrowRight" ? -1 : 0;
  const plate = event.currentTarget.closest("[data-no-drag]");
  return plate && mirrored(plate) ? way * (event.shiftKey ? 10 : 1) : 0;
}

/** Where the cap's center is on the plate when it is p of the way along. */
const capAt = (p: number, m: Measure) => m.pad + p * (m.w - 2 * m.pad);

/** Where x is along the travel, from 0 to 1. */
const along = (x: number, m: Measure) => Math.min(1, Math.max(0, (x - m.pad) / (m.w - 2 * m.pad || 1)));

/** A rail as wide as the travel, moved so its right edge sits p of the way along. */
const railAt = (p: number): CSSProperties => ({ transform: `translateX(${((p - 1) * 100).toFixed(3)}%)` });

/** The value under the hand, on the step grid. */
function valueAt(at: number, min: number, max: number, step: number) {
  return snapToStep(min + at * (max - min), min, max, step);
}

/** The lean (R4): a cap pushed fast tips into the move, at most 4°, eased toward the hand's speed, and rights itself
    when the hand slows or lets go. Reduced motion keeps it upright. */
function useLean() {
  const [lean, setLean] = useState(0);
  const last = useRef<{ x: number; t: number; still: boolean } | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);
  return {
    lean,
    start(x: number, t: number) {
      last.current = { x, t, still: window.matchMedia("(prefers-reduced-motion: reduce)").matches };
    },
    move(x: number, t: number) {
      const l = last.current;
      if (!l) return;
      last.current = { x, t, still: l.still };
      if (l.still) return;
      const target = Math.max(-4, Math.min(4, ((x - l.x) / Math.max(1, t - l.t)) * 5));
      setLean((now) => Math.round((now * 0.5 + target * 0.5) * 100) / 100);
      clearTimeout(settle.current);
      settle.current = setTimeout(() => setLean(0), 90);
    },
    end() {
      last.current = null;
      clearTimeout(settle.current);
      setLean(0);
    },
  };
}

/** One cap on its rail: the face, the grip line, the sink while held and the lean. The ring is drawn when `ring` is on. In the tall plate it carries the value's face, which rides with it. */
function Cap({ p, held, lean, glide, ring = false, shown }: { p: number; held: boolean; lean: number; glide: boolean; ring?: boolean; shown?: string }) {
  const sink = held ? "var(--press-depth)" : "0px";
  return (
    <span aria-hidden="true" className={capTravel + (glide ? glides : "")} style={{ ...insetX(), ...railAt(p) }}>
      {shown !== undefined && (
        <span
          className={faceBox + " " + faceLook(held) + (glide ? glides : "")}
          style={{ transform: `translate(${((1 - p) * 100).toFixed(3)}%, ${sink})` }}
        >
          <span className="rtl:-scale-x-100">{shown}</span>
        </span>
      )}
      <span className={shown !== undefined ? capBoxTall : capBox} style={{ transform: `translateY(${sink}) rotate(${lean}deg)` }}>
        <span className={capFace(held) + (ring ? " outline-2 outline-offset-2 outline-focus" : "")} />
        <span className={capGrip} />
      </span>
    </span>
  );
}

/** One cap as a body draws it: where it is along the travel (0 to 1), whether a hand holds it, its lean in degrees, and whether it rings itself for keyboard focus (a range only). */
export type SliderBodyCap = { p: number; held: boolean; lean: number; ring: boolean };

/**
 * What the Slider and the RangeSlider resolve for a body (proposals/worlds.md, Bodies): the values as fractions, the
 * Radix root and thumb props and the ref the hand measures. A body draws the root, the track and the cap
 * or caps, and carries data-body on its root; it never changes a prop, a key or the hand.
 */
export type SliderBodyProps = {
  /** Two caps with the fill between them, or one. */
  range: boolean;
  /** The caps, one or two, left to right. */
  caps: SliderBodyCap[];
  /** The pulled-out part's transform on its rail as wide as the travel: its right edge at the cap, or the band between the two caps. */
  fill: CSSProperties;
  /** A jump of the cap settles on the responsive spring; a drag follows 1:1. */
  glide: boolean;
  /** A hand holds a cap. */
  held: boolean;
  disabled: boolean;
  /** The value as words, for a body that carries it itself (Press on a face that rides with the cap, Rack and Heat at the end of the track). Left out for a range, and for Depth and Device, whose label row says it. */
  shown?: string;
  /** The root's ref, which the hand measures. Its left padding is the travel's inset. */
  plateRef: Ref<HTMLSpanElement>;
  /** The Radix root's props: the values, the range, the form name and the hand's handlers. */
  root: Omit<ComponentProps<typeof RadixSlider.Root>, "ref" | "className" | "children" | "data-held" | "data-no-drag">;
  /** The Radix thumbs' props (the role, the names, the keys), left to right, each with its key. */
  thumbs: (Omit<ComponentProps<typeof RadixSlider.Thumb>, "className"> & { key: string })[];
};

type FieldProps = {
  labelId: string;
  label: ReactNode;
  /** The value as it is shown at the end of the label row. Leave it out to show none. */
  shown?: string;
  /** Whether a hand holds a cap: the shown value steps up to --fg. */
  held?: boolean;
  minLabel?: ReactNode;
  maxLabel?: ReactNode;
  disabled: boolean;
  className: string;
  /** Marks the field as a group named by its label, for a control with more than one thumb. */
  group?: boolean;
  /** The value is the loud thing of the row: ink at weight, with the label in grey (the Depth body). */
  loud?: boolean;
  /** Keeps the end words for screen readers only, under this id (the Matte body). */
  quietId?: string;
  /** The plate, and anything that must sit inside the field. */
  children: ReactNode;
};

/* A finger on the slot may be starting to scroll the page, which the slot lets through (pan-y). So a touch changes
   nothing until it has gone sideways, or lifts without having moved. */
const TOUCH_SLOP = 6;
type Hand = { id: number; offset: number; from: { x: number; y: number }; waits: boolean };
const stillWaits = (h: Hand, e: PointerEvent) => {
  const dx = Math.abs(e.clientX - h.from.x);
  if (h.waits && dx >= TOUCH_SLOP && dx > Math.abs(e.clientY - h.from.y)) h.waits = false;
  return h.waits;
};

/* A hand shows no focus ring, which would sit over what the hand is doing: the pointer puts focus on the thumb, and a
   browser may draw that as it draws a key's. So the field marks itself from a press until a key moves the slider or
   focus leaves it, and takes every outline off while marked. */
function useByHand() {
  const [byHand, setByHand] = useState(false);
  return {
    "data-by-hand": byHand ? "" : undefined,
    onPointerDownCapture: () => setByHand(true),
    onKeyDownCapture: (e: KeyboardEvent) => {
      if (SLIDER_KEYS.test(e.key)) setByHand(false);
    },
    /* A window losing focus leaves the thumb focused, and the mark with it. */
    onBlur: (e: FocusEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget) && !e.currentTarget.contains(document.activeElement)) setByHand(false);
    },
  };
}
const SLIDER_KEYS = /^(Arrow|Home|End|Page)/;

/** What the Slider and the RangeSlider share around the plate: the label row (the label and the value) and the end words. */
function Field({ labelId, label, shown, held = false, minLabel, maxLabel, disabled, className, group = false, loud = false, quietId, children }: FieldProps) {
  return (
    <div
      role={group ? "group" : undefined}
      aria-labelledby={group ? labelId : undefined}
      aria-disabled={group && disabled ? true : undefined}
      {...useByHand()}
      className={["grid gap-2 data-by-hand:**:outline-none!", className].join(" ")}
    >
      <div className="flex items-baseline justify-between gap-4">
        <span id={labelId} className={"text-small " + (loud ? "font-normal " : "font-title ") + (disabled ? "text-fg-disabled" : loud ? "text-fg-muted" : "text-fg")}>
          {label}
        </span>
        {shown !== undefined && (
          /* Disabled, the value steps down to --fg-subtle, not --fg-disabled: it is still information, and it must stay readable. */
          <span
            aria-hidden="true"
            className={
              "text-small tabular-nums transition-colors duration-(--dur-instant) ease-matter " +
              (loud ? "font-title " + (disabled ? "text-fg-subtle" : "text-fg")
                : disabled ? "text-fg-subtle" : held ? "text-fg" : "text-fg-muted in-[[data-material=plain]]:text-fg")
            }
          >
            {shown}
          </span>
        )}
      </div>
      <div className="grid gap-1">
        {children}
        {(minLabel || maxLabel) &&
          (quietId ? (
            <span id={quietId} className="sr-only">
              {minLabel && maxLabel ? <>From {minLabel} to {maxLabel}</> : (minLabel ?? maxLabel)}
            </span>
          ) : (
            <div className="flex justify-between gap-4 text-caption text-fg-subtle">
              <span>{minLabel}</span>
              <span className="text-right">{maxLabel}</span>
            </div>
          ))}
      </div>
    </div>
  );
}

/** The Press body: a raised plate, a deep slot cut into it, a cap riding in the slot that casts, and the value on a small raised face that rides over the cap. */
function SliderPress({ range, caps, fill, glide, held, shown, plateRef, root, thumbs }: SliderBodyProps) {
  const tall = shown !== undefined;
  return (
    <RadixSlider.Root
      ref={plateRef}
      {...root}
      data-body="press"
      data-no-drag=""
      data-held={held ? "" : undefined}
      className={plateBase + (tall ? plateTall : plateShort) + (range ? "" : " " + plateRing)}
    >
      <span aria-hidden="true" className={slot + (tall ? slotTall : slotShort)} style={insetX(8)}>
        <span className={fillTravel + (range ? " origin-left" : "") + (glide ? glides : "")} style={fill}>
          <span className={(range ? "absolute inset-0 " : "absolute inset-y-0 right-0 w-[calc(100%+0.5rem)] ") + fillLook} />
        </span>
      </span>
      {caps.map((cap, i) => (
        <Cap key={i} p={cap.p} held={cap.held} lean={cap.lean} glide={glide} ring={cap.ring} shown={shown} />
      ))}
      <RadixSlider.Track className={thumbTrack} style={insetX(4)}>
        {thumbs.map(({ key, ...thumb }) => (
          <RadixSlider.Thumb key={key} {...thumb} className={thumbHidden} />
        ))}
      </RadixSlider.Track>
    </RadixSlider.Root>
  );
}

/** The body for the material the slider stands in: the nearest MaterialProvider's, else <html>'s. */
function useBody() {
  const material = useMaterial();
  return { Body: byWorld(material, { press: SliderPress, flat: SliderFlat, device: SliderDevice, rack: SliderRack, heat: SliderHeat, matte: SliderMatte, plain: SliderPlain }), material };
}

/** One slider: a label above that says the value, a cap riding in a slot on a raised plate, and optional words under its ends. Every value is a number, and a form sends it under name. */
export function Slider({
  label,
  value: valueProp,
  defaultValue,
  onValueChange,
  range: rangeProp,
  format: formatValue,
  disabled = false,
  name,
  id: idProp,
  className = "",
  ref,
}: SliderProps) {
  const { min = 0, max = 100, step = 1, minLabel, maxLabel } = rangeProp ?? {};
  const auto = useId();
  const id = idProp ?? auto;
  const labelId = `${id}-label`;

  /* The slider keeps its own value when you do not control it, because Page Up and the hand need to read it. */
  const [inner, setInner] = useState(defaultValue ?? min);
  const value = valueProp ?? inner;
  const fmt = (v: number) => (formatValue ? formatValue(v) : String(v));
  const text = fmt(value);
  const span = max - min || 1;
  const p = (value - min) / span;

  const latest = useRef(value);
  latest.current = value;
  const change = (next: number | undefined) => {
    if (next === undefined || next === latest.current) return;
    latest.current = next;
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  };

  /* Radix moves ten steps on Page Up and Page Down. The spec says about a tenth of the range, in whole steps. */
  const pageKeys = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (disabled) return;
    const steps = event.key === "PageUp" ? pageSteps(min, max, step) : event.key === "PageDown" ? -pageSteps(min, max, step) : mirroredArrow(event);
    if (!steps) return;
    event.preventDefault();
    const raw = value + steps * step;
    const next = snapToStep(raw, min, max, step);
    if (next === value) return;
    change(next);
  };

  /* The hand. A press on the cap holds it where it was taken (offset); a press on the slot sends the cap there on the
     spring, then it follows. Each handler calls preventDefault, so Radix's own pointer handling stays out. */
  const plateRef = useRef<HTMLSpanElement>(null);
  const thumbRef = useRef<HTMLSpanElement | null>(null);
  const hand = useRef<Hand | null>(null);
  const [held, setHeld] = useState(false);
  const [glide, setGlide] = useState(true);
  const lean = useLean();
  const to = (x: number, m: Measure) => change(valueAt(along(x, m), min, max, step));
  const onPointerDown = (e: PointerEvent<HTMLSpanElement>) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0) || !plateRef.current) return;
    e.preventDefault();
    const m = measure(plateRef.current, e.clientX);
    const cap = capAt(p, m);
    const onCap = Math.abs(m.x - cap) <= 10;
    const waits = e.pointerType === "touch";
    hand.current = { id: e.pointerId, offset: onCap ? cap - m.x : 0, from: { x: e.clientX, y: e.clientY }, waits };
    e.currentTarget.setPointerCapture(e.pointerId);
    thumbRef.current?.focus({ preventScroll: true });
    setHeld(true);
    setGlide(!onCap);
    lean.start(m.x, e.timeStamp);
    if (!onCap && !waits) to(m.x, m);
  };
  const onPointerMove = (e: PointerEvent<HTMLSpanElement>) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId || !plateRef.current) return;
    e.preventDefault();
    if (stillWaits(h, e)) return;
    const m = measure(plateRef.current, e.clientX);
    setGlide(false);
    lean.move(m.x, e.timeStamp);
    to(m.x + h.offset, m);
  };
  const onPointerEnd = (e: PointerEvent<HTMLSpanElement>) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    e.preventDefault();
    if (h.waits && e.type === "pointerup" && plateRef.current) {
      const m = measure(plateRef.current, e.clientX);
      to(m.x + h.offset, m);
    }
    hand.current = null;
    setHeld(false);
    setGlide(true);
    lean.end();
  };

  const { Body, material } = useBody();
  /* Press, Rack and Heat carry the value in the body (a face, or the end of the track or the box). Depth, Matte and Device say it at the end of the label row. */
  const inBody = material !== "device" && material !== "flat" && material !== "matte" && material !== "plain";

  return (
    <Field
      loud={material === "flat"}
      labelId={labelId}
      label={label}
      shown={inBody ? undefined : text}
      held={held}
      minLabel={minLabel}
      maxLabel={maxLabel}
      quietId={material === "matte" ? `${id}-ends` : undefined}
      disabled={disabled}
      className={className}
    >
      <Body
        plateRef={plateRef}
        range={false}
        caps={[{ p, held, lean: lean.lean, ring: false }]}
        fill={railAt(p)}
        glide={glide}
        held={held}
        disabled={disabled}
        shown={inBody ? text : undefined}
        root={{
          /* The cap runs from the left and the hand is measured from the left, so Radix places the thumb from the left too, under any DirectionProvider. */
          dir: "ltr",
          name: disabled ? undefined : name,
          min,
          max,
          step,
          disabled,
          value: [value],
          onValueChange: (v) => change(v[0]),
          onKeyDown: pageKeys,
          onPointerDown,
          onPointerMove,
          onPointerUp: onPointerEnd,
          onPointerCancel: onPointerEnd,
        }}
        thumbs={[
          {
            key: "thumb",
            ref: (el: HTMLSpanElement | null) => {
              thumbRef.current = el;
              setRef(ref, el);
            },
            id,
            "aria-labelledby": labelId,
            "aria-valuetext": formatValue ? text : undefined,
            "aria-describedby": material === "matte" && (minLabel || maxLabel) ? `${id}-ends` : undefined,
          },
        ]}
      />
    </Field>
  );
}

/** Two values in one slot, [from, to]: two caps with the fill between them. The caps never cross, each is named by the label and its end, and a form sends both under name. */
export function RangeSlider({
  label,
  value: valueProp,
  defaultValue,
  onValueChange,
  range: rangeProp,
  format: formatValue,
  disabled = false,
  name,
  id: idProp,
  className = "",
  ref,
}: RangeSliderProps) {
  const { min = 0, max = 100, step = 1, minLabel, maxLabel } = rangeProp ?? {};
  const thumbLabels = ["from", "to"] as const;
  const auto = useId();
  const id = idProp ?? auto;
  const labelId = `${id}-label`;
  const thumbId = (i: 0 | 1) => (i === 0 ? id : `${id}-to`);
  const nameId = (i: 0 | 1) => `${id}-${i === 0 ? "from" : "to"}-name`;

  /* The slider keeps its own values when you do not control them, because Page Up and the hand need to read them. They
     are sorted and kept in the slot, so a stray default can never draw the caps outside it or crossed. */
  const [inner, setInner] = useState<[number, number]>(defaultValue ?? [min, max]);
  const given = valueProp ?? inner;
  const from = Math.min(max, Math.max(min, Math.min(given[0], given[1])));
  const to = Math.min(max, Math.max(min, Math.max(given[0], given[1])));
  const values: [number, number] = [from, to];
  const fmt = (v: number) => (formatValue ? formatValue(v) : String(v));
  const text = `${fmt(from)} to ${fmt(to)}`;
  const span = max - min || 1;
  const pf = (from - min) / span;
  const pt = (to - min) / span;

  /* Radix keeps the thumbs in order (preserveThumbOrder) and could hold the gap too, but it rounds a decimal step badly
     (0.2 plus 0.1 is 0.30000000000000004). So Radix gets no gap, and the thumb that moved is held here, on the step grid.
     A thumb is never pushed back past where it already was. */
  const digits = Math.max(places(step), places(min));
  const gap = step;
  const down = (n: number) => Number((Math.floor((n - min) / step + 1e-9) * step + min).toFixed(digits));
  const up = (n: number) => Number((Math.ceil((n - min) / step - 1e-9) * step + min).toFixed(digits));
  const hold = (next: number[]): [number, number] => {
    let [a = from, b = to] = next;
    if (a !== from) a = Math.min(a, Math.max(from, down(to - gap)));
    else if (b !== to) b = Math.max(b, Math.min(to, up(from + gap)));
    return [a, b];
  };
  const same = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1];

  const latest = useRef(values);
  latest.current = values;
  const change = (next: number[]) => {
    const held = hold(next);
    if (same(held, latest.current)) return;
    latest.current = held;
    if (valueProp === undefined) setInner(held);
    onValueChange?.(held);
  };

  /* The keys act on the focused thumb. Radix sends Home to the first thumb and End to the last, whichever has focus, and
     moves ten steps on Page Up and Page Down. The spec says Home and End go to the end of the slot (the other thumb stops
     them) and the pages are about a tenth of the range, in whole steps. */
  const thumbKeys = (i: 0 | 1) => (event: KeyboardEvent<HTMLSpanElement>) => {
    if (disabled) return;
    /* A thumb a hand focused has not ringed itself; a key says which one it moves. */
    if (SLIDER_KEYS.test(event.key)) setRinged(i);
    const at = values[i];
    let target: number;
    if (event.key === "Home") target = min;
    else if (event.key === "End") target = max;
    else if (event.key === "PageUp") target = at + pageSteps(min, max, step) * step;
    else if (event.key === "PageDown") target = at - pageSteps(min, max, step) * step;
    else {
      const steps = mirroredArrow(event);
      if (!steps) return;
      target = at + steps * step;
    }
    event.preventDefault();
    const snapped = snapToStep(target, min, max, step);
    const held = hold(i === 0 ? [snapped, to] : [from, snapped]);
    if (same(held, values)) return;
    change(held);
  };

  /* The hand: a press takes the nearer cap, held where it was taken when the press is on it, or sent to the finger on
     the spring when it is not. Each handler calls preventDefault, so Radix's pointer handling stays out. */
  const plateRef = useRef<HTMLSpanElement>(null);
  const thumbs = useRef<(HTMLSpanElement | null)[]>([]);
  const hand = useRef<(Hand & { end: 0 | 1 }) | null>(null);
  const [held, setHeld] = useState<0 | 1 | null>(null);
  const [glide, setGlide] = useState(true);
  const [ringed, setRinged] = useState<0 | 1 | null>(null);
  const lean = useLean();
  const { Body, material } = useBody();
  const moveEnd = (end: 0 | 1, x: number, m: Measure) => {
    const v = valueAt(along(x, m), min, max, step);
    const [a, b] = latest.current;
    change(end === 0 ? [v, b] : [a, v]);
  };
  const onPointerDown = (e: PointerEvent<HTMLSpanElement>) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0) || !plateRef.current) return;
    e.preventDefault();
    const m = measure(plateRef.current, e.clientX);
    const caps = [capAt(pf, m), capAt(pt, m)] as const;
    const end: 0 | 1 = caps[0] === caps[1] ? (m.x < caps[0] ? 0 : 1) : m.x < (caps[0] + caps[1]) / 2 ? 0 : 1;
    const onCap = Math.abs(m.x - caps[end]) <= 10;
    const waits = e.pointerType === "touch";
    hand.current = { id: e.pointerId, end, offset: onCap ? caps[end] - m.x : 0, from: { x: e.clientX, y: e.clientY }, waits };
    e.currentTarget.setPointerCapture(e.pointerId);
    thumbs.current[end]?.focus({ preventScroll: true });
    setHeld(end);
    setGlide(!onCap);
    lean.start(m.x, e.timeStamp);
    if (!onCap && !waits) moveEnd(end, m.x, m);
  };
  const onPointerMove = (e: PointerEvent<HTMLSpanElement>) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId || !plateRef.current) return;
    e.preventDefault();
    if (stillWaits(h, e)) return;
    const m = measure(plateRef.current, e.clientX);
    setGlide(false);
    lean.move(m.x, e.timeStamp);
    moveEnd(h.end, m.x + h.offset, m);
  };
  const onPointerEnd = (e: PointerEvent<HTMLSpanElement>) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    e.preventDefault();
    if (h.waits && e.type === "pointerup" && plateRef.current) {
      const m = measure(plateRef.current, e.clientX);
      moveEnd(h.end, m.x + h.offset, m);
    }
    hand.current = null;
    setHeld(null);
    setGlide(true);
    lean.end();
  };

  return (
    <Field
      loud={material === "flat"}
      labelId={labelId}
      label={label}
      shown={text}
      held={held !== null}
      minLabel={minLabel}
      maxLabel={maxLabel}
      quietId={material === "matte" ? `${id}-ends` : undefined}
      disabled={disabled}
      className={className}
      group
    >
      <Body
        plateRef={plateRef}
        range
        caps={([0, 1] as const).map((i) => ({ p: i === 0 ? pf : pt, held: held === i, lean: held === i ? lean.lean : 0, ring: ringed === i }))}
        /* The fill between the caps: a rail-wide band moved to the first cap and scaled to the second, transform only. */
        fill={{ transform: `translateX(${(pf * 100).toFixed(3)}%) scaleX(${Math.max(0, pt - pf).toFixed(4)})` }}
        glide={glide}
        held={held !== null}
        disabled={disabled}
        root={{
          dir: "ltr", // as the Slider's: the caps and the hand run from the left
          min,
          max,
          step,
          disabled,
          value: values,
          preserveThumbOrder: true,
          onValueChange: change,
          onPointerDown,
          onPointerMove,
          onPointerUp: onPointerEnd,
          onPointerCancel: onPointerEnd,
        }}
        thumbs={([0, 1] as const).map((i) => ({
          key: `thumb-${i}`,
          ref: (el: HTMLSpanElement | null) => {
            thumbs.current[i] = el;
            if (i === 0) setRef(ref, el);
          },
          id: thumbId(i),
          /* A form sends both values under the same name (Radix would add [] to it). */
          name: disabled ? undefined : name,
          "aria-labelledby": nameId(i),
          "aria-valuetext": formatValue ? fmt(values[i]) : undefined,
          "aria-describedby": material === "matte" && (minLabel || maxLabel) ? `${id}-ends` : undefined,
          onKeyDown: thumbKeys(i),
          /* The focused cap rings itself, for keyboard focus only, so you can tell which one the keys move. */
          onFocus: (e) => setRinged(e.currentTarget.matches(":focus-visible") ? i : null),
          onBlur: () => setRinged(null),
        }))}
      />
      {/* The names: the label and the end, as one string, so a screen reader says "Build time, from". Hidden text still names a thumb. */}
      {([0, 1] as const).map((i) => (
        <span key={i} id={nameId(i)} hidden>
          {label}, {thumbLabels[i]}
        </span>
      ))}
    </Field>
  );
}
