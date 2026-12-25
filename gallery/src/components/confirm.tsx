/**
 * Confirm: a deliberate yes to a weighty action, such as publishing, sending, accepting, cancelling a plan or updating
 * firmware, made by sliding a thumb to the end of its track or by holding a button until it fills (taste/anatomies.md,
 * "Confirm"). It asks for more than a tap, so a stray press on a phone does nothing. It is never for deleting: a
 * deletion that cannot be undone asks you to type the thing's name in a Dialog, and a small one that can be undone just
 * happens, with Undo in a toast.
 *
 * - Anatomy: the loud thing is the track's words, which name the thing ("Slide to publish Atelier Nord"). At rest it is
 *   the track and its words, nothing else. Let go before the end and the thumb slides back to the start on the responsive
 *   tier (bounce 0). Reach the end and it confirms: the thumb stays there with a check, the track says Done, and
 *   onConfirm runs once.
 * - Direction: the thumb starts at the start edge and travels to the end one, so right to left in a right-to-left page.
 * - Keyboard and assistive tech: the thumb is a real button named by the label. → (← right to left) or End takes it to
 *   the end and confirms, and Enter, Space or a screen reader's activate does too, because a key press is already deliberate; a
 *   mouse click on the thumb does not, or the slide would be pointless. Esc while dragging sends it back. Focus is the
 *   2px ring on the thumb.
 * - No drag (WCAG 2.5.7): press the thumb and hold it without moving for HOLD_MS, the time the hold method takes, and it
 *   travels to the end at one speed and confirms; let go early and it slides home; moving more than SLOP px turns the
 *   press into a drag. Under reduced motion the thumb waits and then confirms at once, with no travel.
 * - Hold (`method="hold"`): a button the width of the track whose words are the label. It fills while it is pressed
 *   (1.2 s, one speed) and runs back if let go early, then confirms once when full. A held Enter or Space does the same,
 *   so a mouse, a pen or a keyboard has a way that needs no drag. Under reduced motion one press confirms.
 * - After it confirms, the thumb is aria-disabled, not disabled, so focus stays on it, and a polite status says Done.
 *   Remount it (a new key) to ask again.
 * - Sizes: the track is 44 tall, and 56 on a coarse pointer, because a finger does the sliding.
 * - Drag: the thumb follows the pointer one to one, with no easing, as the Slider's does. The words fade as it goes,
 *   by its position, not by a timer. Only transform and opacity change: the passed part is a full-width band scaled
 *   from the start edge. Under reduced motion it snaps back.
 * - Disabled: the track at fg 3%, the thumb --surface-2 with a --line edge, no pointer, no tab stop. The words stay
 *   --fg-subtle, because they still say what it would do.
 * - One contract, several bodies (proposals/worlds.md, Bodies). This file is the contract: the props, the drag and its
 *   thresholds, the keyboard confirm, the confirmed state and the reset. It resolves them once into ConfirmBodyProps
 *   and renders the body the material picks (byWorld). PressBody, below, is the default (a block with a slot that gets deeper and a small key);
 *   worlds/plain/confirm.tsx is the plate and slot,
 *   worlds/flat/confirm.tsx is the pill, worlds/matte/confirm.tsx the Slider's slab in its tray (no red: the check and
 *   Done say it), worlds/device/confirm.tsx a latch key in a well, worlds/rack/confirm.tsx a
 *   track box with a flat key, worlds/heat/confirm.tsx a square track.
 * - Touch: the thumb owns the drag (touch-action none, data-no-drag), so a sheet never moves under it.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): the thumb can be thrown. Let go and it keeps
 *   the speed it had: if that would carry it to the end, it coasts there and confirms when it lands; if not, it
 *   springs back with it. Both landings use fun mode's throw spring, and the ends of the track are walls. Still only
 *   transform and opacity. A key or a screen reader still confirms at once. Reduced motion turns it off.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { byWorld, useFun, useMaterial, useMotionDial, useTransition } from "@/motion";
import { CheckIcon, ChevronRightIcon, StatusIcon } from "@/components/icons";
import { ConfirmDeviceBody } from "@/worlds/device/confirm";
import { ConfirmFlatBody } from "@/worlds/flat/confirm";
import { ConfirmRackBody } from "@/worlds/rack/confirm";
import { ConfirmHeatBody } from "@/worlds/heat/confirm";
import { ConfirmMatteBody } from "@/worlds/matte/confirm";

type ConfirmSize = "md" | "lg";

export type ConfirmProps = {
  /** What the gesture does, naming the thing: in the track and as the slide button's name ("Slide to publish Atelier Nord"), or on the held button ("Hold to cancel the Studio plan"). Give two to say what happened once it confirms too: ["Slide to publish Atelier Nord", "Atelier Nord is live"]. Press says the second in place of "Done"; the other materials keep "Done". */
  label: string | readonly [ask: string, happened: string];
  /** Runs once, when the slide reaches the end, the button fills, or a key or a screen reader's activate confirms. */
  onConfirm?: () => void;
  /**
   * The gesture. `slide` (the default) slides along a track, for a finger on a phone. `hold` fills a button
   * while it is pressed and let go early runs it back, for a mouse or a desktop. Both confirm once, and a key press
   * (slide) or a held key (hold) confirms too.
   */
  method?: "slide" | "hold";
  /** Makes it unavailable: muted, skipped by Tab, and ignoring the pointer. */
  disabled?: boolean;
  /** Extra classes for the track, such as a width. It fills its container by default. */
  className?: string;
};

/** What a gesture gets: the label's two halves apart. */
type GestureProps = Omit<ConfirmProps, "method" | "label"> & { label: string; happened?: string };

/** The words once it has confirmed. */
const DONE = "Done";

/**
 * What a body draws: the contract (confirm.tsx) resolves the drag, the keys and the state once, and a body only
 * draws them with its own markup. A body keeps the root's `data-no-drag` and its three children in order (the passed
 * part or the slot that holds it, the words, the thumb), then `tail`; carries data-body on its root; and never changes a prop, a key or a threshold.
 */
export type ConfirmBodyProps = {
  /** What sliding does: the words in the track before it confirms. */
  label: string;
  /** The words once it has confirmed. */
  confirmedLabel: string;
  /** Confirmed: the thumb is at the end, aria-disabled, and the words are the confirmed label. */
  done: boolean;
  disabled: boolean;
  /** The size, so a body can place what sits beside the thumb. */
  size: ConfirmSize;
  /** The track's height on the control scale, plus any width class the caller gave it. */
  track: string;
  /** The tray, measured for the end of the travel. */
  box: Ref<HTMLDivElement>;
  /** The passed part as a scale from the start edge, 0 to 1. */
  band: MotionValue<number>;
  /** The words' opacity, by the thumb's position. */
  words: MotionValue<number>;
  /** The thumb's place between the start, 0, and the end, 1. */
  progress: MotionValue<number>;
  /** The caller's own classes, for a body that sets its own height in place of `track`. */
  className: string;
  /** The thumb's chevron, or the check once confirmed (fun mode pops it in). */
  glyph: ReactNode;
  /** The thumb button's props: its ref, name, handlers, position and aria. A body adds only its look. */
  thumb: ComponentProps<typeof motion.button>;
  /** The hint and the polite status, screen reader only. Rendered last inside the tray. */
  tail: ReactNode;
};

const trackSizes: Record<ConfirmSize, string> = {
  md: "h-control-md pointer-coarse:h-control-lg",
  lg: "h-control-lg",
};

/* How far the key's face stands over the slot's floor at the start, in px; it comes down to the floor at the end. */
const LIFT = 5;
/* The floor: the top of the key's face, from the top of the block, when it is all the way down. */
const FLOOR = 9;
const SKIRT = "bg-[color-mix(in_oklab,var(--slot-fill)_82%,var(--block))]";

/** The plate with a slot cut into it: what Plain draws, as it did when it was also Press's. The words sit in the slot's floor. */
function PlateBody({ label, confirmedLabel, done, disabled, track, box, band, words, glyph, thumb, tail }: ConfirmBodyProps) {
  /* The words sit in the slot's floor, a step darker than the plate, so they take the full ink to keep 4.5:1 there;
     disabled, the slot is surface-3 and the words stay fg-subtle, as a disabled Slider's end words do. */
  const ink = disabled && !done ? "text-fg-subtle" : "text-fg";
  const grip = "w-px " + (disabled ? "bg-line" : "bg-cap-grip");
  return (
    <div
      ref={box}
      data-body="press"
      data-no-drag=""
      className={
        "relative isolate flex w-full items-center rounded-control px-4 py-1 select-none forced-colors:border " +
        (disabled ? "bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)] " : "bg-block shadow-(--plate-lift) ") +
        track
      }
    >
      {/* The slot, cut into the plate. Its floor holds the part the cap has passed: a full-width band scaled from the start edge, so only a transform changes. */}
      <span
        aria-hidden="true"
        className={
          "pointer-events-none absolute inset-2 overflow-hidden rounded-[calc(var(--radius-control)-8px)] forced-colors:border " +
          (disabled ? "bg-surface-3" : "bg-slot shadow-(--slot-shade)")
        }
      >
        <motion.span
          className={"absolute inset-y-0 left-2 w-[calc(100%-1rem)] origin-left rtl:origin-right " + (disabled ? "bg-[color-mix(in_oklab,var(--fg)_12%,transparent)]" : "bg-slot-fill shadow-(--slot-fill-shade) forced-colors:bg-[Highlight]")}
          style={{ scaleX: band }}
        />
        {/* The end stop: a small raised block the cap comes to rest against. */}
        <span className={"absolute inset-y-1 end-0.5 w-1 rounded-pill " + (disabled ? "bg-surface-2" : "bg-block shadow-(--block-lift)")} />
      </span>
      <motion.span
        aria-hidden="true"
        className={"pointer-events-none absolute inset-2 grid place-items-center ps-16 pe-10 text-center text-small " + ink}
        style={{ opacity: done ? 1 : words }}
      >
        <span className="max-w-full min-w-0 truncate">{done ? confirmedLabel : label}</span>
      </motion.span>
      <motion.button
        {...thumb}
        className={
          "relative grid h-full w-12 shrink-0 touch-none place-items-center rounded-[calc(var(--radius-control)-4px)] [-webkit-tap-highlight-color:transparent] " +
          "transition-[translate,background-color] duration-(--dur-instant) ease-matter " +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
          (disabled
            ? "cursor-not-allowed bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]"
            : "bg-cap text-fg shadow-(--cap-lift) " + (done ? "cursor-default" : "cursor-grab active:translate-y-(--press-sink) active:cursor-grabbing active:bg-cap-held active:shadow-(--cap-press)"))
        }
      >
        {done ? (
          glyph
        ) : (
          <span aria-hidden="true" className="flex h-4 items-stretch gap-1">
            <span className={grip} />
            <span className={grip} />
            <span className={grip} />
          </span>
        )}
      </motion.button>
      {tail}
    </div>
  );
}

/**
 * Press, the instrument: a white block on a blue-grey skirt. A slot in its face gets deeper from the start to the end,
 * where a small raised mark waits, and the words sit under the slot, where the key never covers them. The key stands
 * LIFT px over the slot's floor and comes down as it goes, by its position; under reduced motion it keeps one height.
 * Confirmed, the whole block is one key down, edged in the accent, with a green check and what happened.
 */
function PressBody({ label, confirmedLabel, done, disabled, className, box, progress, thumb, tail }: ConfirmBodyProps) {
  const { reduced } = useMotionDial();
  const lift = useTransform(progress, (p) => (disabled ? 0 : LIFT * (reduced ? 1 : 1 - p)));
  const top = useTransform(lift, (up) => FLOOR - up);
  const height = useTransform(lift, (up) => 24 + up);
  return (
    <div
      ref={box}
      data-body="press"
      data-no-drag=""
      className={"relative isolate w-full px-2.5 pb-[3px] select-none " + className}
    >
      <span
        aria-hidden="true"
        className={
          "pointer-events-none absolute inset-x-0 top-0 bottom-0 rounded-surface " +
          (done
            ? "translate-y-[3px] bg-accent forced-colors:bg-[Highlight]"
            : disabled
              ? "bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)] forced-colors:border"
              : SKIRT + " shadow-(--block-lift)")
        }
      >
        {done ? (
          <span className="absolute inset-[3px] rounded-control bg-block shadow-(--cut-shade) forced-colors:border" />
        ) : (
          !disabled && <span className="absolute inset-x-0 top-0 bottom-[3px] rounded-surface bg-block shadow-[var(--highlight)] forced-colors:border" />
        )}
        {!done && (
          <span
            className={
              "absolute inset-x-2 top-[7px] h-7 rounded-control forced-colors:border " +
              (disabled
                ? "bg-surface-3"
                : "bg-linear-to-r from-[light-dark(var(--tray),color-mix(in_oklab,var(--block)_45%,var(--slot)))] to-[light-dark(color-mix(in_oklab,var(--slot-fill),var(--slot)_8%),var(--slot))] rtl:bg-linear-to-l shadow-(--slot-shade)")
            }
          >
            <span className="absolute end-[5px] top-[5px] h-[18px] w-[3px] rounded-pill bg-block forced-colors:bg-[CanvasText]" />
          </span>
        )}
      </span>
      {/* The words are in the flow, under the slot, so a long name wraps and the block grows around it. */}
      <span
        aria-hidden="true"
        className={
          "pointer-events-none relative flex min-h-[3.875rem] min-w-0 items-center justify-center gap-2 px-1 text-center text-small font-title wrap-anywhere " +
          (done ? "translate-y-[3px] py-2 " : "pt-9 pb-1 ") +
          (disabled && !done ? "text-fg-subtle" : "text-fg")
        }
      >
        {done && <StatusIcon status="done" size={16} className="shrink-0 text-done-mark forced-colors:text-[CanvasText]" />}
        <span className="min-w-0">{done ? confirmedLabel : label}</span>
      </span>
      {/* The hit area is the block's whole height and the key's width; the key is drawn inside it. */}
      <motion.button
        {...thumb}
        className={
          "group/key absolute start-2.5 top-0 h-full min-h-11 w-14 touch-none outline-none [-webkit-tap-highlight-color:transparent] " +
          (disabled ? "cursor-not-allowed" : done ? "cursor-default" : "cursor-grab active:cursor-grabbing")
        }
      >
        {!done && (
          <span aria-hidden="true" className="absolute inset-0 transition-[translate] duration-(--dur-instant) ease-matter group-active/key:translate-y-0.5 group-disabled/key:translate-y-0">
            <motion.span
              className={"absolute inset-x-0 rounded-control " + (disabled ? "" : SKIRT + " shadow-(--block-lift)")}
              style={{ top, height }}
            />
            <motion.span
              className={
                "absolute inset-x-0 flex h-6 items-center justify-center gap-1 rounded-control group-focus-visible/key:outline-(length:--focus-width) group-focus-visible/key:outline-offset-(--focus-gap) group-focus-visible/key:outline-focus forced-colors:border " +
                (disabled ? "bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)]" : "bg-block shadow-[var(--highlight),0_0_0_0.5px_rgba(13,16,20,0.14)]")
              }
              style={{ top }}
            >
              {[0, 1, 2].map((i) => (
                <span key={i} className={"h-3.5 w-px forced-colors:bg-[CanvasText] " + (disabled ? "bg-line" : "bg-[color-mix(in_oklab,var(--fg)_35%,transparent)]")} />
              ))}
            </motion.span>
          </span>
        )}
      </motion.button>
      {/* Once it is one key, focus is the ring on the whole of it. */}
      {done && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[3px] bottom-0 hidden rounded-surface outline-(length:--focus-width) outline-offset-(--focus-gap) outline-focus [button:focus-visible~&]:block [button:focus-visible~&]:outline" />}
      {tail}
    </div>
  );
}

/** How close to the end counts as the end, in px, so a finger need not land on the last pixel. */
const SLACK = 4;
/** How far a press may wander, in px, and still count as a hold rather than the start of a drag. */
const SLOP = 6;

/** A track with a thumb to slide to the end. The thumb is also a button: Enter, Space or a screen reader confirms. */
function SlideConfirm({ label, onConfirm, disabled = false, className = "", happened }: GestureProps) {
  const size: ConfirmSize = "md";
  const material = useMaterial();
  const confirmedLabel = (material === "press" && happened) || DONE;
  const Body = byWorld(material, { press: PressBody, flat: ConfirmFlatBody, device: ConfirmDeviceBody, rack: ConfirmRackBody, plain: PlateBody, heat: ConfirmHeatBody, matte: ConfirmMatteBody });
  const springHome = useTransition("responsive");
  /* Device's key goes home in three steps on the instant tier, as the Switch's detent does: no spring. */
  const instant = useTransition("instant");
  const back = material === "device" ? { ...instant, ease: (t: number) => (t >= 1 ? 1 : Math.floor(t * 3) / 3) } : springHome;
  const hintId = useId();
  const box = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLButtonElement>(null);
  /* The thumb's travel from the start edge, 0 to max. `way` turns it into screen pixels: 1, or -1 right to left. */
  const x = useMotionValue(0);
  const way = useRef(1);
  const [rtl, setRtl] = useState(false);
  const face = () => {
    const back = !!box.current && getComputedStyle(box.current).direction === "rtl";
    way.current = back ? -1 : 1;
    return back;
  };
  const [max, setMax] = useState(0); // how far the thumb can travel
  const [inner, setInner] = useState(0); // the track's width inside its padding
  const [done, setDone] = useState(false);
  const drag = useRef<{ from: number; id: number; at: number } | null>(null);
  /* The press-and-hold path: the thumb's travel (or, under reduced motion, a timer) and where the press began. */
  const { reduced } = useMotionDial();
  const hold = useRef<{ run?: AnimationPlaybackControls; timer?: ReturnType<typeof setTimeout> } | null>(null);
  const stopHold = () => {
    hold.current?.run?.stop();
    clearTimeout(hold.current?.timer);
    hold.current = null;
  };
  /* Fun mode: the throw. The last moves, to read the speed the thumb is let go at, and the flight it is on. */
  const fun = useFun();
  const trail = useRef<{ t: number; x: number }[]>([]);
  const flight = useRef<AnimationPlaybackControls | null>(null);
  /* A thumb still in the air when the track goes away never lands, so it never confirms. */
  useEffect(
    () => () => {
      stopHold();
      flight.current?.stop();
      flight.current = null;
    },
    [],
  );

  /* Measured before paint and kept current, so the end is always the end (and again if the material swaps the body). */
  useLayoutEffect(() => {
    const el = box.current;
    const t = thumb.current;
    if (!el || !t) return;
    const read = () => {
      const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
      const w = el.clientWidth - 2 * pad;
      setInner(w);
      setMax(Math.max(0, w - t.offsetWidth));
      setRtl(face());
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [Body]); // a new body is new elements, so it is measured again

  /* A confirmed thumb stays at the end, also when the track is resized. */
  useEffect(() => {
    if (done) x.set(max);
  }, [done, max, x]);

  /* The transforms read the sizes from a ref, so a resize never leaves them holding an old width. */
  const span = useRef({ max: 0, inner: 0 });
  span.current = { max, inner };
  const words = useTransform(x, (v) => Math.max(0, 1 - v / Math.max(1, span.current.max * 0.6)));
  const band = useTransform(x, (v) => (span.current.inner > 0 && thumb.current ? (v + thumb.current.offsetWidth) / span.current.inner : 0));
  const progress = useTransform(x, (v) => (span.current.max > 0 ? Math.min(1, Math.max(0, v / span.current.max)) : 0));
  /* Fun mode's walls: a throw's spring may carry x past an end, but the thumb stops there and squashes by how far it
     went, against the wall it hit, then springs back to its shape as x comes back. */
  const slid = useTransform(x, (v) => v * way.current);
  const walled = useTransform(x, (v) => Math.min(span.current.max, Math.max(0, v)) * way.current);
  const squash = useTransform(x, (v) => {
    const over = v > span.current.max ? v - span.current.max : v < 0 ? -v : 0;
    const size = thumb.current?.offsetWidth || 1;
    return 1 - Math.min(0.5, over / size);
  });
  const wall = useTransform(x, (v) => (v < 0 === way.current > 0 ? 0 : 1));

  const confirm = () => {
    if (done || disabled) return;
    stopHold();
    drag.current = null;
    face();
    x.set(max);
    setDone(true);
    onConfirm?.();
  };
  const goBack = () => {
    stopHold();
    drag.current = null;
    if (fun) return fly(0, 0);
    void animate(x, 0, back);
  };

  /* Fun mode: a throw to `to`, carrying `velocity` (px/s). Landing at the end confirms, as reaching it by hand does. */
  const fly = (to: number, velocity: number) => {
    if (!fun) return;
    flight.current?.stop();
    const run = animate(x, to, { ...fun.throw, velocity });
    flight.current = run;
    void run.then(() => {
      if (flight.current !== run) return;
      flight.current = null;
      if (to === max) confirm();
    });
  };
  /* The speed over the last 100ms of moves, in px/s: zero if the finger rested before letting go. */
  const releaseSpeed = () => {
    const now = performance.now();
    const recent = trail.current.filter((p) => now - p.t <= 100);
    const first = recent[0];
    const last = recent[recent.length - 1];
    return first && last && last.t > first.t ? ((last.x - first.x) / (last.t - first.t)) * 1000 : 0;
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (done || disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (fun) {
      flight.current?.stop(); // caught mid-flight: it is in the hand again, wherever it was
      flight.current = null;
      x.set(Math.min(max, Math.max(0, x.get())));
      trail.current = [];
    }
    face();
    drag.current = { from: e.clientX * way.current - x.get(), id: e.pointerId, at: e.clientX };
    /* Held without moving, it carries itself to the end: the same HOLD_MS as the hold method, at one speed. */
    stopHold();
    if (max <= 0) return;
    if (reduced) {
      hold.current = { timer: setTimeout(confirm, HOLD_MS) };
    } else {
      const left = (max - x.get()) / max;
      hold.current = { run: animate(x, max, { duration: (left * HOLD_MS) / 1000, ease: straight, onComplete: confirm }) };
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    if (hold.current) {
      if (Math.abs(e.clientX - drag.current.at) < SLOP) return; // a steady press is still a hold
      stopHold();
      drag.current.from = e.clientX * way.current - x.get(); // the hand takes over from where the thumb is
    }
    x.set(Math.min(max, Math.max(0, e.clientX * way.current - drag.current.from)));
    if (fun) trail.current.push({ t: performance.now(), x: x.get() });
  };
  const onPointerUp = () => {
    stopHold();
    if (!drag.current) return;
    if (fun) {
      drag.current = null;
      const velocity = releaseSpeed();
      const at = x.get();
      return fly(at + fun.coast(velocity) >= max - SLACK ? max : 0, velocity);
    }
    if (x.get() >= max - SLACK) confirm();
    else goBack();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Escape" && drag.current) {
      e.preventDefault();
      goBack();
    } else if (e.key === (face() ? "ArrowLeft" : "ArrowRight") || e.key === "End") {
      /* The keyboard's way to the end: a key press is already deliberate. */
      e.preventDefault();
      confirm();
    }
  };

  const glyph = fun ? (
    /* Fun mode: the check pops in where the chevron was. */
    <motion.span key={done ? "done" : "slide"} className="grid place-items-center" initial={done ? { scale: 0.4, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={fun.pop}>
      {done ? <CheckIcon /> : <ChevronRightIcon className="rtl:-scale-x-100" />}
    </motion.span>
  ) : done ? (
    <CheckIcon />
  ) : (
    <ChevronRightIcon className="rtl:-scale-x-100" />
  );

  return (
    <Body
      label={label}
      confirmedLabel={confirmedLabel}
      done={done}
      disabled={disabled}
      size={size}
      track={trackSizes[size] + " " + className}
      box={box}
      band={band}
      progress={progress}
      className={className}
      words={words}
      glyph={glyph}
      thumb={{
        ref: thumb,
        type: "button",
        disabled,
        "aria-disabled": done || undefined,
        "aria-label": label,
        "aria-describedby": hintId,
        style: fun ? { x: walled, scaleX: squash, originX: wall } : { x: slid },
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel: goBack,
        onKeyDown,
        /* detail is 0 for a click made by a key or by assistive tech, and 1 or more for a real press. */
        onClick: (e) => e.detail === 0 && confirm(),
      }}
      tail={
        <>
          <span id={hintId} className="sr-only">
            Drag the {material === "matte" ? "slab" : "thumb"} to the end, press and hold it, or press the {rtl ? "left" : "right"} arrow, End or Enter.
          </span>
          <span role="status" className="sr-only">
            {done ? confirmedLabel : ""}
          </span>
        </>
      }
    />
  );
}

/** How long the button is held, and how fast it runs back when let go early. The hand's timing, not an animation's. */
const HOLD_MS = 1200;
const REWIND_MS = 220;
/** The hold is as long as the hand holds: the ink moves at one speed, neither easing in nor out. */
const straight = (t: number) => t;

/** A button that fills while it is held. Let go early and it runs back; full, it confirms once. */
function HoldConfirm({ label, onConfirm, disabled = false, className = "", happened }: GestureProps) {
  const material = useMaterial();
  const confirmedLabel = (material === "press" && happened) || DONE;
  /* These parts are named in Depth's materials, so only Depth names them. */
  const depth = material === "flat";
  const { reduced } = useMotionDial();
  const hintId = useId();
  const fill = useMotionValue(0);
  const outer = useTransform(fill, (v) => `${(v - 1) * 100}%`);
  const inner = useTransform(fill, (v) => `${(1 - v) * 100}%`);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const holding = useRef(false);
  const [done, setDone] = useState(false);
  const [said, setSaid] = useState("");
  useEffect(() => () => run.current?.stop(), []);

  const finish = () => {
    holding.current = false;
    run.current?.stop();
    fill.set(1);
    setDone(true);
    setSaid(confirmedLabel);
    onConfirm?.();
  };
  const start = () => {
    if (done || disabled || holding.current) return;
    if (reduced) return finish();
    holding.current = true;
    run.current?.stop();
    run.current = animate(fill, 1, { duration: ((1 - fill.get()) * HOLD_MS) / 1000, ease: straight, onComplete: finish });
  };
  const end = () => {
    if (!holding.current) return;
    holding.current = false;
    run.current?.stop();
    run.current = animate(fill, 0, { duration: (fill.get() * REWIND_MS) / 1000, ease: straight });
    setSaid("Let go early. Nothing changed.");
  };

  return (
    <div data-depth-part="confirm" className={"w-full " + className}>
      <button
        type="button"
        data-part={depth ? "hold" : undefined}
        aria-describedby={hintId}
        aria-disabled={done || undefined}
        disabled={disabled}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          start();
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.repeat || (e.key !== " " && e.key !== "Enter")) return;
          e.preventDefault();
          start();
        }}
        onKeyUp={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault();
          end();
        }}
        onBlur={end}
        className={
          "matter-target relative isolate grid h-control-md w-full touch-none place-items-center overflow-hidden rounded-control px-4 text-body font-title select-none pointer-coarse:h-control-lg " +
          "[-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
          (disabled ? "cursor-not-allowed bg-surface-2 text-fg-subtle" : "bg-block text-fg " + (done ? "cursor-default" : "cursor-pointer"))
        }
      >
        <span className="truncate">{done ? confirmedLabel : label}</span>
        {/* The fill: an ink band slid in from the left under the button's own clip, its words held still, so only a transform changes. */}
        <motion.span
          aria-hidden="true"
          data-part={depth ? "mark" : undefined}
          className="absolute inset-0 overflow-hidden bg-fg text-canvas forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]"
          style={{ x: outer }}
        >
          <motion.span className="absolute inset-0 grid place-items-center px-4" style={{ x: inner }}>
            <span className="truncate">{done ? confirmedLabel : label}</span>
          </motion.span>
        </motion.span>
      </button>
      <span id={hintId} className="sr-only">
        {reduced ? "Press to confirm." : "Press and hold to confirm. Let go early to cancel."}
      </span>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

/**
 * A deliberate yes to a weighty action, never a deletion. `method` picks the gesture: slide to the end of a
 * track, or hold a button until it fills.
 */
export function Confirm({ method = "slide", label, ...rest }: ConfirmProps) {
  const [ask, happened] = typeof label === "string" ? [label] : label;
  const Gesture = method === "hold" ? HoldConfirm : SlideConfirm;
  return <Gesture {...rest} label={ask} happened={happened} />;
}
