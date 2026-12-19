/**
 * Confirm: a deliberate yes to something that cannot be undone, such as deleting a project, made by
 * sliding a thumb to the end of its track (components.md, "Slide to confirm"). It asks for more than a tap, so a
 * stray press on a phone does nothing.
 *
 * - Anatomy (Press, the instrument): a plate (--block, --plate-lift) with a slot cut into it (--slot, --slot-shade) and
 *   a gripped cap riding in the slot (--cap, --cap-lift, grip lines in --cap-grip, 48px wide, 4px proud of the slot) to a
 *   raised end stop. The words ("Slide to delete Atelier Nord") are in the slot's floor at the small size in
 *   --fg-subtle, and the part the cap has pulled out is a step darker (--slot-fill). Held, the cap sinks --press-depth
 *   with --cap-press. A disabled plate lies flat (surface-2 and a hairline): nothing to push.
 * - Flat (the page): a grey --surface-3 pill and a plain ink circle, no chevron, the words in ink; once confirmed the
 *   whole pill is ink with --canvas words. A disabled thumb is a flat --surface-3 on --surface-2.
 * - Sizes: md is 44 tall, lg 56; on a coarse pointer md grows to 56, because a finger does the sliding.
 * - Drag: the thumb follows the pointer one to one, with no easing, as the Slider's does. The words fade as it
 *   goes, by its position, not by a timer. Let go before the end and it springs back to the start on the
 *   responsive tier (bounce 0). Reach the end and it confirms: the thumb stays there with a check, the words
 *   become the confirmed label, and onConfirm runs once. Esc while dragging sends it back.
 * - Keyboard and assistive tech: the thumb is a real button named by the label. Enter, Space or a screen reader's
 *   activate confirms, because a key press is already deliberate; a mouse click on the thumb does not, or the slide
 *   would be pointless. Focus is the 2px ring on the thumb.
 * - Typing (confirmText): for a mouse or a pen that cannot drag (WCAG 2.5.7), a quiet "Or type to confirm" under the
 *   track opens a field labelled with the words to type and a danger button that says the label's verb ("Delete
 *   Atelier Nord"). The button waits until the field holds exactly those words (trimmed, case kept, pasting is fine);
 *   it or Enter confirms by the same path as the slide. Esc in the field closes it and puts focus back on the link.
 *   It shows at once, with nothing animating. Without confirmText nothing is added.
 * - After it confirms, the thumb is aria-disabled, not disabled, so focus stays on it (a typed confirm moves focus
 *   there too), and a polite status says the confirmed label. Remount it (a new key) to ask again.
 * - One contract, three bodies (proposals/worlds.md, Bodies). This file is the contract: the props, the drag and its
 *   thresholds, the keyboard confirm, the typing path, the confirmed state and the reset. It resolves them once into
 *   ConfirmBodyProps and renders the body the material picks (byWorld). PressBody, below, is the default (the plate,
 *   slot and cap above). worlds/flat/confirm.tsx is the grey pill with an ink circle. worlds/device/confirm.tsx
 *   is a latch key pushed along a well to an end stop: the words sit on an LCD strip in the well, a lamp at the stop
 *   lights once confirmed, and a key let go short goes home in three steps on the instant tier, not on a spring.
 *   worlds/rack/confirm.tsx is a track box with a flat key in a 1px outline: the part the key has passed fills as the slot's own fill, the key darkens its outline while held, and a confirmed track lights in the ink.
 * - Touch: the thumb owns the drag (touch-action none, data-no-drag), so a sheet never moves under it.
 * - Disabled: the track at fg 3%, the thumb --surface-2 with a --line edge, no pointer, no tab stop. The words stay
 *   --fg-subtle, because they still say what it would do, as a disabled Slider's end words do.
 * - Motion: position follows the pointer and never animates, except the spring back. Only transform and opacity
 *   change: the passed part is a full-width band scaled from the left. Under reduced motion it snaps back.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): the thumb can be thrown. Let go and it keeps
 *   the speed it had: if that would carry it to the end, it coasts there and confirms when it lands; if not, it
 *   springs back with it. Both landings use fun mode's throw spring, and the ends of the track are walls: a thumb
 *   that arrives with speed squashes against one and springs back to its shape, instead of passing it. The check
 *   pops in. Still only transform and opacity, and the thumb rests exactly where it does without fun mode. A key
 *   or a screen reader still confirms at once. Reduced motion turns it off.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { byWorld, useFun, useMaterial, useMotionDial, useTransition } from "@/motion";
import { CheckIcon, ChevronRightIcon } from "@/components/icons";
import { TextField } from "@/components/input";
import { Button } from "@/components/button";
import { ConfirmDeviceBody } from "@/worlds/device/confirm";
import { ConfirmFlatBody } from "@/worlds/flat/confirm";
import { ConfirmRackBody } from "@/worlds/rack/confirm";
import { ConfirmHeatBody } from "@/worlds/heat/confirm";

type ConfirmSize = "md" | "lg";

export type ConfirmProps = {
  /** What the gesture does: in the track and as the thumb's name ("Slide to delete Atelier Nord"), or on the held button ("Hold to delete Atelier Nord"). */
  label: string;
  /** What the track says once it has confirmed: "Deleting Atelier Nord". It is also announced. */
  confirmedLabel?: string;
  /** Runs once, when the thumb reaches the end or the thumb is activated by a key or a screen reader. */
  onConfirm?: () => void;
  /**
   * The gesture. `slide` (the default) drags a thumb along a track, for a finger on a phone. `hold` fills a button
   * while it is pressed and let go early runs it back, for a mouse or a desktop. Both confirm once, and a key press,
   * a screen reader's activate (slide) or a held key (hold) confirms too.
   */
  method?: "slide" | "hold";
  /** Makes it unavailable: muted, skipped by Tab, and ignoring the pointer. */
  disabled?: boolean;
  /**
   * The words to type instead of sliding, such as the project's name: "Atelier Nord". Adds "Or type to confirm" under
   * the track, for anyone who cannot drag (slide only). The match is exact after trimming, case included. The confirm button says
   * the label without its "Slide to".
   */
  confirmText?: string;
  /** Extra classes for the track (with confirmText, the track and its typing panel), such as a width. It fills its container by default. */
  className?: string;
};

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
  /** The passed part as a scale from the left, 0 to 1. */
  band: MotionValue<number>;
  /** The words' opacity, by the thumb's position. */
  words: MotionValue<number>;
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

/**
 * Press, the instrument: a plate that stands on the page (--block, --plate-lift) with a slot cut into it (--slot,
 * --slot-shade, 8px in from the plate's edge). The words are in the slot's floor, the part the cap has pulled out is a
 * step darker (--slot-fill, --slot-fill-shade), and a small raised stop (--block, --block-lift) at the slot's end is
 * what the cap comes to rest against. The cap (--cap, --cap-lift) is 48px wide, stands 4px proud of the slot with
 * grip lines on its face (--cap-grip), and sinks --press-depth with --cap-press while it is held.
 */
function PressBody({ label, confirmedLabel, done, disabled, track, box, band, words, glyph, thumb, tail }: ConfirmBodyProps) {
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
      {/* The slot, cut into the plate. Its floor holds the part the cap has passed: a full-width band scaled from the left, so only a transform changes. */}
      <span
        aria-hidden="true"
        className={
          "pointer-events-none absolute inset-2 overflow-hidden rounded-[calc(var(--radius-control)-8px)] forced-colors:border " +
          (disabled ? "bg-surface-3" : "bg-slot shadow-(--slot-shade)")
        }
      >
        <motion.span
          className={"absolute inset-y-0 left-2 w-[calc(100%-1rem)] origin-left " + (disabled ? "bg-[color-mix(in_oklab,var(--fg)_12%,transparent)]" : "bg-slot-fill shadow-(--slot-fill-shade) forced-colors:bg-[Highlight]")}
          style={{ scaleX: band }}
        />
        {/* The end stop: a small raised block the cap comes to rest against. */}
        <span className={"absolute inset-y-1 right-0.5 w-1 rounded-pill " + (disabled ? "bg-surface-2" : "bg-block shadow-(--block-lift)")} />
      </span>
      <motion.span
        aria-hidden="true"
        className={"pointer-events-none absolute inset-2 grid place-items-center pl-16 pr-10 text-center text-small " + ink}
        style={{ opacity: done ? 1 : words }}
      >
        <span className="max-w-full min-w-0 truncate">{done ? confirmedLabel : label}</span>
      </motion.span>
      <motion.button
        {...thumb}
        className={
          "relative grid h-full w-12 shrink-0 touch-none place-items-center rounded-[calc(var(--radius-control)-4px)] [-webkit-tap-highlight-color:transparent] " +
          "transition-[translate,background-color] duration-(--dur-instant) ease-matter " +
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
          (disabled
            ? "cursor-not-allowed bg-surface-2 text-fg-disabled shadow-[inset_0_0_0_1px_var(--line)]"
            : "bg-cap text-fg shadow-(--cap-lift) " + (done ? "cursor-default" : "cursor-grab active:translate-y-(--press-depth) active:cursor-grabbing active:bg-cap-held active:shadow-(--cap-press)"))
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

/** How close to the end counts as the end, in px, so a finger need not land on the last pixel. */
const SLACK = 4;

/** A track with a thumb to slide to the end. The thumb is also a button: Enter, Space or a screen reader confirms. */
function SlideConfirm({ label, confirmedLabel = "Done", onConfirm, confirmText, disabled = false, className = "" }: Omit<ConfirmProps, "method">) {
  const size: ConfirmSize = "md";
  const material = useMaterial();
  const Body = byWorld(material, { press: PressBody, flat: ConfirmFlatBody, device: ConfirmDeviceBody, rack: ConfirmRackBody, heat: ConfirmHeatBody });
  const springHome = useTransition("responsive");
  /* Device's key goes home in three steps on the instant tier, as the Switch's detent does: no spring. */
  const instant = useTransition("instant");
  const back = material === "device" ? { ...instant, ease: (t: number) => (t >= 1 ? 1 : Math.floor(t * 3) / 3) } : springHome;
  const hintId = useId();
  const box = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const [max, setMax] = useState(0); // how far the thumb can travel
  const [inner, setInner] = useState(0); // the track's width inside its padding
  const [done, setDone] = useState(false);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const panelId = useId();
  const opener = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const drag = useRef<{ from: number; id: number } | null>(null);
  /* Fun mode: the throw. The last moves, to read the speed the thumb is let go at, and the flight it is on. */
  const fun = useFun();
  const trail = useRef<{ t: number; x: number }[]>([]);
  const flight = useRef<AnimationPlaybackControls | null>(null);
  /* A thumb still in the air when the track goes away never lands, so it never confirms. */
  useEffect(
    () => () => {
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
  /* Fun mode's walls: a throw's spring may carry x past an end, but the thumb stops there and squashes by how far it
     went, against the wall it hit, then springs back to its shape as x comes back. */
  const walled = useTransform(x, (v) => Math.min(span.current.max, Math.max(0, v)));
  const squash = useTransform(x, (v) => {
    const over = v > span.current.max ? v - span.current.max : v < 0 ? -v : 0;
    const size = thumb.current?.offsetWidth || 1;
    return 1 - Math.min(0.5, over / size);
  });
  const wall = useTransform(x, (v) => (v < 0 ? 0 : 1));

  const confirm = () => {
    if (done || disabled) return;
    drag.current = null;
    x.set(max);
    setDone(true);
    onConfirm?.();
  };
  const matches = confirmText !== undefined && typed.trim() === confirmText;
  const typeConfirm = () => {
    if (!matches || done || disabled) return;
    /* Focus moves before the commit that disables the field and the button, so it never falls to the page. */
    thumb.current?.focus();
    confirm();
  };
  useEffect(() => {
    if (typing) field.current?.focus();
  }, [typing]);
  const onFieldKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      typeConfirm();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setTyping(false);
      opener.current?.focus();
    }
  };
  const verb = label.replace(/^slide to /i, "").replace(/^./, (c) => c.toUpperCase());
  const goBack = () => {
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
    drag.current = { from: e.clientX - x.get(), id: e.pointerId };
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    x.set(Math.min(max, Math.max(0, e.clientX - drag.current.from)));
    if (fun) trail.current.push({ t: performance.now(), x: x.get() });
  };
  const onPointerUp = () => {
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
    }
  };

  const glyph = fun ? (
    /* Fun mode: the check pops in where the chevron was. */
    <motion.span key={done ? "done" : "slide"} className="grid place-items-center" initial={done ? { scale: 0.4, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={fun.pop}>
      {done ? <CheckIcon /> : <ChevronRightIcon />}
    </motion.span>
  ) : done ? (
    <CheckIcon />
  ) : (
    <ChevronRightIcon />
  );

  const slider = (
    <Body
      label={label}
      confirmedLabel={confirmedLabel}
      done={done}
      disabled={disabled}
      size={size}
      track={trackSizes[size] + " " + (confirmText === undefined ? className : "")}
      box={box}
      band={band}
      words={words}
      glyph={glyph}
      thumb={{
        ref: thumb,
        type: "button",
        disabled,
        "aria-disabled": done || undefined,
        "aria-label": label,
        "aria-describedby": hintId,
        style: fun ? { x: walled, scaleX: squash, originX: wall } : { x },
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
            Drag the thumb to the end, or press Enter.
          </span>
          <span role="status" className="sr-only">
            {done ? confirmedLabel : ""}
          </span>
        </>
      }
    />
  );
  if (confirmText === undefined) return slider;
  return (
    <div className={"grid w-full gap-2 " + className}>
      {slider}
      <Button
        ref={opener}
        variant="ghost"
        size="sm"
        disabled={disabled || done}
        aria-expanded={typing}
        aria-controls={typing ? panelId : undefined}
        onClick={() => setTyping((t) => !t)}
        className="justify-self-start pointer-coarse:h-control-md"
      >
        Or type to confirm
      </Button>
      {typing && (
        <div id={panelId} className="grid gap-3">
          <TextField
            ref={field}
            label={`Type "${confirmText}" to confirm`}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={onFieldKeyDown}
            disabled={disabled || done}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <Button variant="danger" disabled={!matches || disabled || done} onClick={typeConfirm} className="justify-self-start">
            {verb}
          </Button>
        </div>
      )}
    </div>
  );
}

/** How long the button is held, and how fast it runs back when let go early. The hand's timing, not an animation's. */
const HOLD_MS = 1200;
const REWIND_MS = 220;
/** The hold is as long as the hand holds: the ink moves at one speed, neither easing in nor out. */
const straight = (t: number) => t;

/** A button that fills while it is held. Let go early and it runs back; full, it confirms once. */
function HoldConfirm({ label, confirmedLabel = "Done", onConfirm, disabled = false, className = "" }: Omit<ConfirmProps, "method" | "confirmText">) {
  /* These parts are named in Depth's materials, so only Depth names them. */
  const depth = useMaterial() === "flat";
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
          "[-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
          (disabled ? "cursor-not-allowed bg-surface-2 text-fg-subtle" : "bg-block text-fg " + (done ? "cursor-default" : "cursor-pointer"))
        }
      >
        <span className="truncate">{done ? confirmedLabel : label}</span>
        {/* The fill: an ink band slid in from the left under the button's own clip, its words held still, so only a transform changes. */}
        <motion.span
          aria-hidden="true"
          data-part={depth ? "mark" : undefined}
          className="absolute inset-0 overflow-hidden bg-fg text-canvas forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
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
 * A deliberate yes to something that cannot be undone. `method` picks the gesture: slide a thumb to the end of a
 * track, or hold a button until it fills.
 */
export function Confirm({ method = "slide", ...rest }: ConfirmProps) {
  return method === "hold" ? <HoldConfirm {...rest} /> : <SlideConfirm {...rest} />;
}
