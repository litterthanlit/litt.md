/**
 * Time scrubber: a point in a run's time, set by dragging a ruler under a fixed needle, such as a moment in a deploy to
 * replay its log up to there (components.md, "Time scrubber"). The ruler moves; the needle stays in the middle.
 *
 * - Anatomy: the Slider's label row (the label at the small size in --fg, the reading at its end in tabular figures, with the
 *   label of the event under the needle before it, in --fg-subtle), then a 56px track: the Pad's well, because a
 *   scrubber is a one-axis pad, a ruler you reach into (R3, material.md 6: the cut). The --cut floor inside the
 *   --line-control line, with its top wall's shade (--cut-shade), at the surface radius; the line and the shade are
 *   drawn on a layer above the ruler, so the ruler passes under the edge. On the floor a ruler: a minor tick every step
 *   (8px, --notch, the step mark), a major tick every `majorEvery` steps (14px, --fg-disabled) with its time under it
 *   at the caption size in --fg-subtle, tabular (a time the edge would cut is left out until it fits), and the events as 2px marks, 20px tall, in their status color
 *   (neutral is --fg-muted). The ticks are lighter than any mark in light mode and dimmer in dark, so a mark stands
 *   out by lightness, height and width, not by hue alone (in light mode the status colors are as dark as
 *   --fg-subtle, so --fg-subtle ticks would hide them). A warning's mark carries a 6px diamond on its top and a
 *   danger's a 6px dot, so status is never color alone (WCAG 1.4.1), and in forced colors, where every mark is
 *   CanvasText, the shapes still tell them apart. Steps sit 12px apart.
 * - The needle is the Slider's cap, fixed in the middle and riding over the ruler: 8px wide, at the control radius less
 *   2px, with a grip line down its face (--cap, --cap-lift: lit on its top edge, casting straight down, R2). It stands
 *   from 4px under the top wall to above the times, so it never cuts one, and the grip line is the exact time. An event
 *   it lands on slides under it; the label row names that event (R5). Never the accent (R6). The hand holds the ruler,
 *   not the cap, so the cap never sinks.
 * - Drag: the ruler follows the pointer one to one, as the Slider's thumb does. Let go and it settles on the nearest
 *   step, or on an event within half a step of the needle, on the responsive tier and from rest, so it never passes
 *   either end. A press without a drag goes to the time under the pointer. Under a world whose motion stops at once
 *   (Rack; useSettles in motion/deal.ts) nothing eases: the ruler is on its step or event on the frame it is let go, a
 *   key or a press moves it there at once, and fun mode's throw and rubber band are off.
 * - Keys and assistive tech: the track is the slider (role slider, named by the label), so the reading, the event and
 *   the bounds are read out. ← and → move a step, with Shift ten; Page Up and Page Down go to the next and previous
 *   event (ten steps when there are none); Home and End go to the ends. The value is the time, aria-valuetext says it
 *   in words with the event's label.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): the ruler can be thrown. Let go and it keeps the
 *   speed it had, coasts as far as that speed carries it, and lands on the event nearest there (within three steps),
 *   else on the nearest step, on fun mode's throw spring. Let go without a throw, it settles as it does without fun
 *   mode. Past either end it gives like a rubber band. It rests
 *   exactly where it does without fun mode. Reduced motion turns it off.
 * - Motion: the ruler moves by transform only. Under reduced motion it jumps to where it settles.
 * - Touch: the track owns sideways drags (data-no-drag, touch-action pan-y), so the page still scrolls up and down.
 * - Matte (worlds/matte/time-scrubber.tsx): the track is 8px taller and a failure stands as a red flag above the needle,
 *   so the needle never hides it.
 * - Device (worlds/device/time-scrubber.tsx): the passed ticks are ink, and under a hand the ones beside the needle
 *   stand up with a light under it.
 * - Flat (proposals/flat-pill.md): the track is a grey field with no outline and no shade; the ruler, the marks and the
 *   cap are as they are.
 * - Disabled: everything lies flat: the well --surface-3 with the plain --line hairline (a step below the cap, so the
 *   flat cap still shows), the cap --surface-2 with a --line edge and a --line grip. No pointer and no tab stop.
 * - Forced colors drops box-shadow and the floors, so the track gets a real border and the cap a border and the
 *   system highlight.
 * - Long runs: the minor ticks are one repeating background, and only the major ticks near the needle are drawn.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { byWorld, useFun, useMaterial, useSettles, useTransition } from "@/motion";
import { MATTE_RULER } from "@/worlds/matte/time-scrubber";
import { DEVICE_RULER, RulerDevice } from "@/worlds/device/time-scrubber";
import { useSound } from "@/motion/sound";

export type TimeScrubberTone = "neutral" | "success" | "warning" | "danger";

export type TimeScrubberMark = {
  /** When it happened, in the scrubber's units (the same as min, max and value). */
  at: number;
  /** What happened, short: "Build completed". Shown beside the reading when the needle is on it, and read out. */
  label: string;
  /** The status color of its mark. Neutral is --fg-muted. Color is never alone: a warning carries a diamond, a danger a dot, and the label says the rest. */
  tone?: TimeScrubberTone;
};

export type TimeScrubberProps = {
  /** The label above the ruler. Required: it names the slider. */
  label: ReactNode;
  /** The time under the needle, when you control it. Pair it with onValueChange. */
  value?: number;
  /** The time it starts at when you do not control it. Without one, it starts at min. */
  defaultValue?: number;
  /** Called with the new time as it moves, on the step grid or on an event. */
  onValueChange?: (value: number) => void;
  /** Called once it has settled after a drag, a press or a key. Use it to load what happened at that time. */
  onValueCommit?: (value: number) => void;
  /** The start of the run. */
  min?: number;
  /** The end of the run. Required. */
  max: number;
  /** The gap between ticks, in the same units. Keys move one step, and a drag settles on the grid. */
  step?: number;
  /** A labelled major tick every this many steps. */
  majorEvery?: number;
  /** What happened along the run. The needle settles on one it is let go near, and Page Up and Page Down go between them. */
  marks?: TimeScrubberMark[];
  /** Turns a time into words, such as 12.4 into "+12.4s". It feeds the reading, the tick labels and aria-valuetext. */
  formatValue?: (value: number) => string;
  /** Mutes it, skips it in the tab order and ignores the pointer. */
  disabled?: boolean;
  /** Extra classes for the wrapper, such as a width. */
  className?: string;
};

/** Px between two minor ticks. The ruler's tick background repeats every 12px too: change them together. */
const STEP_PX = 12;
/** Px of travel before a press is a drag. */
const SLOP = 4;
/** The release speed is read over this many ms of movement. */
const WINDOW_MS = 100;
/** Fun mode: a throw lands on an event within this many steps of where it would coast to. */
const PULL_STEPS = 3;

const TONE: Record<TimeScrubberTone, string> = {
  neutral: "bg-fg-muted",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

/** What a world may change about the ruler's room. */
export type RulerLook = {
  /** The track's height. */
  track: string;
  /** Where the ruler stands in it. */
  ruler: string;
  /** Where the needle starts. */
  cap: string;
  /** A failure's mark and its head, when it stands as a flag above the needle. */
  flag: { mark: string; head: string } | null;
};

const PRESS_RULER: RulerLook = { track: "h-control-lg", ruler: "inset-y-0", cap: "top-1", flag: null };

/** The head on a mark's top, so a warning and a danger differ from the rest by shape as well as color. */
const HEAD: Partial<Record<TimeScrubberTone, string>> = {
  warning: "rotate-45",
  danger: "rounded-pill",
};

/** Digits after the point, so 0.1 steps land on 0.3 and not 0.30000000000000004. */
const places = (n: number) => (String(n).split(".")[1] ?? "").length;

/** Px a time keeps clear of the track's edge, past its rounded corner. */
const INSET = 8;

/** A major tick and its time. The time shows only while all of it fits, so the track's edge never cuts one. */
function Major({ x, left, width, words }: { x: MotionValue<number>; left: number; width: number; words: string }) {
  const time = useRef<HTMLSpanElement>(null);
  const [half, setHalf] = useState(0);
  useLayoutEffect(() => setHalf((time.current?.offsetWidth ?? 0) / 2), [words]);
  const visibility = useTransform(x, (v) => (Math.abs(v + left) + half <= width / 2 - INSET ? "visible" : "hidden"));
  return (
    <div className="absolute top-2 flex -translate-x-1/2 flex-col items-center gap-1.5" style={{ left }}>
      <span className="h-3.5 w-px bg-fg-disabled" />
      <motion.span ref={time} style={{ visibility }} className="text-caption font-normal whitespace-nowrap text-fg-subtle tabular-nums">
        {words}
      </motion.span>
    </div>
  );
}

/** A ruler of time under a fixed needle: drag it, press it, or use the keys. Events sit on it as marks in their status color. */
export function TimeScrubber({
  label,
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max,
  step = 1,
  majorEvery = 5,
  marks = [],
  formatValue = String,
  disabled = false,
  className = "",
}: TimeScrubberProps) {
  const material = useMaterial();
  const look = byWorld(material, { press: PRESS_RULER, matte: MATTE_RULER, device: DEVICE_RULER });
  const Device = byWorld<((props: { x: MotionValue<number>; pitch: number; span: number; held: boolean; disabled: boolean }) => ReactNode) | null>(material, { press: null, device: RulerDevice });
  const { play } = useSound();
  /* A hand is on the ruler. */
  const [held, setHeld] = useState(false);
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const responsive = useTransition("responsive");
  /* A world whose language stops at once (Rack, useSettles) puts the ruler where it lands on the frame it is let go,
     and has no throw or rubber band. */
  const settles = useSettles();
  const funMode = useFun();
  const fun = settles ? funMode : null;
  const settle = fun ? fun.throw : responsive;

  const perUnit = STEP_PX / step;
  const digits = Math.max(places(step), places(min));
  const clamp = (t: number) => Math.min(max, Math.max(min, t));
  const onGrid = (t: number) => clamp(Number((Math.round((t - min) / step) * step + min).toFixed(digits)));
  const sorted = useMemo(() => [...marks].sort((a, b) => a.at - b.at), [marks]);

  /** Where a time comes to rest: the event nearest it within `pull` px, else the nearest step. */
  const restFor = (t: number, pull: number) => {
    let best: TimeScrubberMark | null = null;
    for (const m of sorted) if (Math.abs(m.at - t) * perUnit <= pull && (!best || Math.abs(m.at - t) < Math.abs(best.at - t))) best = m;
    return best ? clamp(best.at) : onGrid(t);
  };

  const [inner, setInner] = useState(() => clamp(defaultValue ?? min));
  const value = clamp(valueProp ?? inner);
  const mark = sorted.find((m) => m.at === value);
  const reading = formatValue(value);

  /* The ruler's offset: the needle sits at the track's middle, so time t is under it when x is -(t - min) per unit. */
  const toX = (t: number) => -(t - min) * perUnit;
  const toT = (x: number) => min - x / perUnit;
  const x = useMotionValue(toX(value));
  const run = useRef<AnimationPlaybackControls | null>(null);
  const said = useRef(value); // the last value told to onValueChange, so a drag reports each step once

  const report = (t: number) => {
    if (t === said.current) return;
    if (Device) play("notch", { pitch: 0.85 + ((t - min) / (max - min || 1)) * 0.4 });
    said.current = t;
    if (valueProp === undefined) setInner(t);
    onValueChange?.(t);
  };

  /** Settle on `t`, from wherever the ruler is, carrying `velocity` (px/s), then commit it. Where nothing settles, put it
      there on this frame and commit it now. */
  const settleTo = (t: number, velocity = 0) => {
    run.current?.stop();
    report(t);
    if (!settles) {
      run.current = null;
      x.set(toX(t));
      onValueCommit?.(t);
      return;
    }
    const controls = animate(x, toX(t), { ...settle, velocity });
    run.current = controls;
    void controls.then(() => {
      if (run.current !== controls) return;
      run.current = null;
      onValueCommit?.(t);
    });
  };

  /* A value from outside (a controlled change we did not make) moves the ruler there. */
  useEffect(() => {
    if (value === said.current) return;
    said.current = value;
    run.current?.stop();
    if (!settles) {
      run.current = null;
      x.set(toX(value));
      return;
    }
    run.current = animate(x, toX(value), settle);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follows the value only
  }, [value]);

  useEffect(() => () => run.current?.stop(), []);

  /* The track's width, for the major ticks near the needle and for a press. */
  const track = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* Only the major ticks within a track's width either side of the needle are drawn. The window moves in whole majors,
     so the ticks re-render only when one comes into reach, not on every frame. */
  const majorSpan = step * majorEvery;
  const reach = Math.ceil(width / (STEP_PX * majorEvery)) + 1;
  const windowAt = (t: number) => Math.round((t - min) / majorSpan);
  const [centre, setCentre] = useState(() => windowAt(value));
  useMotionValueEvent(x, "change", (v) => {
    const c = windowAt(toT(v));
    if (c !== centre) setCentre(c);
  });
  const majors: number[] = [];
  const last = Math.floor((max - min) / majorSpan + 1e-9);
  for (let k = Math.max(0, centre - reach); k <= Math.min(last, centre + reach); k++) majors.push(Number((min + k * majorSpan).toFixed(digits)));

  /* ------------------------------------------------------------------ the pointer */

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    const el = e.currentTarget;
    const pointer = e.pointerId;
    const x0 = e.clientX;
    setHeld(true);
    run.current?.stop(); // caught mid-settle: it is in the hand again, where it is
    run.current = null;
    const from = x.get();
    const lo = toX(max);
    const hi = toX(min);
    let dragging = false;
    let trail: { t: number; x: number }[] = [];

    const move = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      const dx = ev.clientX - x0;
      if (!dragging) {
        if (Math.abs(dx) < SLOP) return;
        dragging = true;
        try {
          el.setPointerCapture(pointer);
        } catch {
          /* the pointer is already gone */
        }
      }
      const want = from + dx;
      const kept = Math.min(hi, Math.max(lo, want));
      x.set(fun && want !== kept ? kept + fun.rubber(want - kept) : kept);
      report(onGrid(toT(kept)));
      trail.push({ t: ev.timeStamp, x: kept });
      trail = trail.filter((p) => ev.timeStamp - p.t <= WINDOW_MS);
    };
    const up = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      setHeld(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!dragging) {
        /* A press: the time under the pointer, settled as a release there would be. */
        if (ev.type === "pointercancel") return settleTo(onGrid(toT(from)));
        const box = el.getBoundingClientRect();
        return settleTo(restFor(toT(from) + (ev.clientX - (box.left + box.width / 2)) / perUnit, STEP_PX / 2));
      }
      const first = trail[0];
      const end = trail[trail.length - 1];
      const fresh = end && ev.timeStamp - end.t <= WINDOW_MS;
      const velocity = fresh && first && end.t > first.t ? ((end.x - first.x) / (end.t - first.t)) * 1000 : 0;
      const at = toT(Math.min(hi, Math.max(lo, x.get())));
      /* Fun mode: where the speed would carry it, and an event near there. Without it, or let go without a throw:
         where it was let go, and an event within half a step. */
      const carry = fun ? fun.coast(velocity) : 0;
      const thrown = Math.abs(carry) > STEP_PX;
      const target = restFor(toT(toX(at) + carry), thrown ? STEP_PX * PULL_STEPS : STEP_PX / 2);
      settleTo(target, fun ? velocity : 0); // without fun mode it settles from rest, so it never passes an end
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  /* ------------------------------------------------------------------ the keys */

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const steps = e.shiftKey ? 10 : 1;
    const next = sorted.find((m) => m.at > value);
    const prev = [...sorted].reverse().find((m) => m.at < value);
    let to: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") to = onGrid(value + steps * step);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") to = onGrid(value - steps * step);
    else if (e.key === "PageUp") to = sorted.length ? (next?.at ?? max) : onGrid(value + 10 * step);
    else if (e.key === "PageDown") to = sorted.length ? (prev?.at ?? min) : onGrid(value - 10 * step);
    else if (e.key === "Home") to = min;
    else if (e.key === "End") to = max;
    if (to === null) return;
    e.preventDefault();
    if (to !== value) settleTo(clamp(to));
  };

  const span = (max - min) * perUnit;
  const valueText = mark ? `${reading}, ${mark.label}` : reading;

  return (
    <div data-body={material} className={"grid gap-2 " + className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span id={labelId} className={"text-small font-title " + (disabled ? "text-fg-disabled" : "text-fg")}>
          {label}
        </span>
        <span aria-hidden="true" className="flex min-w-0 items-baseline gap-2 text-small">
          {mark && <span className="truncate text-fg-subtle">{mark.label}</span>}
          <span className={"shrink-0 tabular-nums " + (disabled ? "text-fg-subtle" : "text-fg-muted")}>{reading}</span>
        </span>
      </div>
      <div
        ref={track}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-labelledby={labelId}
        aria-describedby={hintId}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={valueText}
        aria-disabled={disabled || undefined}
        data-no-drag=""
        data-part={Device ? "well" : undefined}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        className={
          "relative " + look.track + " touch-pan-y overflow-hidden rounded-surface in-[[data-material=device]]:rounded-control select-none forced-colors:border " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
          (disabled ? "cursor-not-allowed bg-surface-3" : "cursor-grab bg-cut in-[[data-material=device]]:bg-tray active:cursor-grabbing")
        }
      >
        {/* The ruler: its start (min) sits under the needle when x is 0, and it slides left as time goes on. */}
        <motion.div aria-hidden="true" className={"absolute left-1/2 " + look.ruler} style={{ x }}>
          <div
            className="absolute top-2 left-0 h-2 bg-[repeating-linear-gradient(to_right,var(--notch)_0_1px,transparent_1px_12px)]"
            style={{ width: span + 1 }}
          />
          {majors.map((t) => (
            <Major key={t} x={x} left={(t - min) * perUnit} width={width} words={formatValue(t)} />
          ))}
          {sorted.map((m) => {
            const tone = m.tone ?? "neutral";
            const flag = tone === "danger" ? look.flag : null;
            return (
              <span
                key={`${m.at}-${m.label}`}
                data-flag={flag ? "" : undefined}
                className={"absolute w-0.5 -translate-x-1/2 rounded-pill in-[[data-material=heat]]:rounded-none forced-colors:bg-[CanvasText] " + (flag ? flag.mark : "top-2 h-5") + " " + TONE[tone]}
                style={{ left: (m.at - min) * perUnit }}
              >
                {HEAD[tone] && (
                  <span className={"absolute left-1/2 -translate-x-1/2 in-[[data-material=heat]]:rounded-none forced-colors:bg-[CanvasText] " + (flag ? flag.head : "-top-0.5 size-1.5") + " " + TONE[tone] + " " + HEAD[tone]} />
                )}
              </span>
            );
          })}
        </motion.div>
        {Device && <Device x={x} pitch={STEP_PX} span={span} held={held} disabled={disabled} />}
        {/* The well's edge and its top wall's shade, over the ruler, so it slides under them. */}
        <span
          data-hook="panel-edge"
          aria-hidden="true"
          className={
            "pointer-events-none absolute inset-0 rounded-surface in-[[data-material=device]]:rounded-control " +
            (disabled ? "shadow-[inset_0_0_0_1px_var(--line)]" : "shadow-[inset_0_0_0_1px_var(--line-control),var(--cut-shade)] in-[[data-material=device]]:shadow-(--tray-shade)") +
            " in-[[data-material=flat],[data-material=matte],[data-material=plain]]:shadow-none"
          }
        />
        {/* The cap: its grip line marks the exact time. */}
        <span
          aria-hidden="true"
          data-part={Device ? "cap" : undefined}
          className={
            "pointer-events-none absolute " + look.cap + " left-1/2 h-6 w-2 -translate-x-1/2 rounded-[calc(var(--radius-control)-2px)] " +
            "forced-colors:border forced-colors:bg-[Highlight] " +
            /* Rack: an open frame, so the mark it lands on shows through. */
            "in-[[data-material=rack]]:bg-transparent in-[[data-material=rack]]:shadow-[inset_0_0_0_1px_var(--fg)] " +
            (disabled ? "bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=flat],[data-material=matte]]:shadow-none" : "bg-cap shadow-(--cap-lift)")
          }
        >
          <span className={"absolute inset-y-2 left-1/2 w-px -translate-x-1/2 in-[[data-material=rack]]:hidden " + (disabled ? "bg-line" : "bg-cap-grip")} />
        </span>
      </div>
      <span id={hintId} className="sr-only">
        {sorted.length ? "Arrow keys move a step. Page Up and Page Down go to the next and previous event." : "Arrow keys move a step."}
      </span>
    </div>
  );
}
