/**
 * FlingRuler, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): a horizontal ruler you drag and fling to
 * pick a whole number, with one large light figure above it, on one white paper.
 *
 * - The figure is the one anchor (R11): the whole number in ink at text-figure-lg, its unit muted beside it.
 * - The ruler is a strip of ticks and numbers under a fixed centre needle. A press takes hold of it one to one, with
 *   no easing, and a tap on a tick brings that tick to the needle.
 * - Let go and it keeps the speed it was let go at: it coasts and slows (an exponential decay, so a harder fling carries
 *   further) and comes to rest on the nearest whole unit, never between two. Catch it mid-coast and it is in the hand again
 *   where it is. Past the first or last tick it gives like a rubber band (the further you pull, the less it moves) and
 *   comes back on a spring seeded with a little of the speed you let go at.
 * - Escape while holding puts the ruler back where the press found it. Under reduced motion there is no coast and no
 *   spring: the ruler still follows the hand, then lands on the nearest unit at once.
 * - Accessibility: role="slider" with a value and a spoken unit, arrows, Page Up/Down, Home and End, and Enter
 *   announces the value once. A ruler draws one element per tick, so keep the range to a few hundred units.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import { useHand, useSettle } from "@/motion/hand";

export type FlingRulerProps = {
  /** Accessible name of what is measured, such as "Weight". It is also what Enter announces. */
  label: string;
  /** The unit shown beside the figure and spoken after the value, such as "kg". */
  unit?: string;
  /** The unit as it is spoken after the value, such as "kilograms". Defaults to `unit`. */
  unitSpoken?: string;
  /** The lowest value the ruler rests on. Defaults to 40. */
  min?: number;
  /** The highest value the ruler rests on. Defaults to 140. */
  max?: number;
  /** Controlled whole-number value (min to max). Pair with `onChange`. */
  value?: number;
  /** Starting value when uncontrolled. Defaults to the middle of the range. */
  defaultValue?: number;
  /** Called with the whole number under the needle each time it changes, while the ruler is held, coasting or keyed. */
  onChange?: (value: number) => void;
  /** Called once with the value the ruler comes to rest on: after a drag and coast, a tap or a key. */
  onCommit?: (value: number) => void;
  /** Extra classes on the root wrapper. */
  className?: string;
};

/** px between two ticks. */
const GAP = 12;
/** The strip is this tall, in px. */
const HEIGHT = 80;
/** How far a fling carries: projected distance is the release speed times this (seconds). Smaller is a shorter fling. */
const FLING_POWER = 0.32;
/** How quickly a fling slows, in ms: the time for the speed to fall by about a third. */
const FLING_SLOWING = 380;
/** The most of a fling's speed, in px/s, that carries into an end before the spring brings the strip back. */
const WALL_SPEED = 700;
/** The most the strip can be pulled past an end, in px, however far the hand goes. */
const GIVE = 56;
/** How stiffly the strip resists at first (1 is one to one). */
const RESIST = 0.55;
/** Numbers sit under every ten-th tick; a longer tick marks every fifth. */
const MAJOR = 10;
const MID = 5;

/** What the strip shows for a hand that wants it `over` px past an end: it gives, but less and less. */
const rubber = (over: number) => GIVE * (1 - 1 / ((over * RESIST) / GIVE + 1));
/** The hand's `over` for a strip showing `shown` px past an end (the inverse of rubber). */
const unrubber = (shown: number) => (GIVE / RESIST) * (1 / (1 - Math.min(shown, GIVE - 0.01) / GIVE) - 1);

const clampInt = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));

/** A ruler you fling: a fixed needle reads the whole number under it as one large light figure. */
export function FlingRuler({
  label,
  unit,
  unitSpoken,
  min = 40,
  max = 140,
  value,
  defaultValue,
  onChange,
  onCommit,
  className = "",
}: FlingRulerProps) {
  const lo = Math.round(Math.min(min, max));
  const hi = Math.round(Math.max(min, max));
  const span = hi - lo;
  const start = clampInt(value ?? defaultValue ?? (lo + hi) / 2, lo, hi);
  const { reduced } = useMotionDial();
  const hand = useHand();

  /* x is the strip's offset: 0 puts `lo` under the needle, -span * GAP puts `hi` there. */
  const posOf = (v: number) => -(v - lo) * GAP;
  const valueAt = (px: number) => clampInt(lo - px / GAP, lo, hi);
  const snapPx = (px: number) => posOf(valueAt(px));
  const maxX = 0;
  const minX = posOf(hi);

  const x = useMotionValue(posOf(start));
  const settle = useSettle([x]);
  const coast = useRef<{ stop: () => void } | null>(null);
  const back = useTransition("responsive");
  const held = useRef(false);
  const shown = useRef(start);
  const [now, setNow] = useState(start);
  const [grabbed, setGrabbed] = useState(false);
  const [live, setLive] = useState("");
  const cb = useRef({ onChange, onCommit });
  cb.current = { onChange, onCommit };

  const stop = () => {
    coast.current?.stop();
    coast.current = null;
    settle.hold();
  };

  useMotionValueEvent(x, "change", (px) => {
    const v = valueAt(px);
    if (v === shown.current) return;
    shown.current = v;
    setNow(v);
    cb.current.onChange?.(v);
  });

  const commit = () => cb.current.onCommit?.(shown.current);

  /* A controlled value that is not what the needle reads moves the strip there, unless a hand has it. */
  useEffect(() => {
    if (value === undefined || held.current || coast.current) return;
    const v = clampInt(value, lo, hi);
    if (v !== shown.current) {
      stop();
      settle.to([posOf(v)]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, lo, hi]);

  useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (v: number, instant: boolean) => {
    stop();
    const target = posOf(clampInt(v, lo, hi));
    if (instant) {
      x.set(target);
      commit();
    } else settle.to([target], { commit });
  };

  /** Lets go of the strip at `speed` px/s: it coasts on an exponential slowing to the nearest unit, and gives and returns at an end. */
  const fling = (speed: number) => {
    const p0 = x.get();
    const landed = () => {
      coast.current = null;
      x.set(snapPx(x.get()));
      commit();
    };
    /* Let go while pulled past an end (or flung into one): a spring brings it back, seeded with a little of the speed. */
    const rebound = (from: number, speedAt: number) => {
      const end = from > maxX ? maxX : minX;
      const carried = Math.sign(speedAt) * Math.min(Math.abs(speedAt), WALL_SPEED);
      const run = animate(x, end, { ...back, velocity: carried });
      coast.current = run;
      void run.then(() => {
        if (coast.current === run) landed();
      });
    };
    if (p0 > maxX || p0 < minX) return rebound(p0, speed);
    const ideal = p0 + speed * FLING_POWER;
    const asymptote = ideal > maxX || ideal < minX ? ideal : snapPx(ideal);
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.exp(-(now - t0) / FLING_SLOWING);
      const p = asymptote - (asymptote - p0) * k;
      if (p > maxX || p < minX) {
        x.set(p);
        return rebound(p, (asymptote - p) / FLING_SLOWING * 1000);
      }
      x.set(p);
      if (Math.abs(asymptote - p) < 0.4) return landed();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    coast.current = { stop: () => cancelAnimationFrame(raf) };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.focus({ preventScroll: true });
    stop();
    /* Caught while pulled past an end: the hand's own want is further out than the strip shows. */
    const shownPx = x.get();
    const want0 = shownPx > maxX ? maxX + unrubber(shownPx - maxX) : shownPx < minX ? minX - unrubber(minX - shownPx) : shownPx;
    const rect = e.currentTarget.getBoundingClientRect();
    const centre = rect.left + rect.width / 2;
    held.current = true;
    hand.begin(e, {
      axis: "x",
      onClaim: () => setGrabbed(true),
      onMove: ({ along }) => {
        const want = want0 + along;
        x.set(want > maxX ? maxX + rubber(want - maxX) : want < minX ? minX - rubber(minX - want) : want);
      },
      onRelease: (r) => {
        held.current = false;
        setGrabbed(false);
        if (r.cancelled) return goTo(valueAt(want0), false);
        if (!r.claimed) {
          /* A tap on a tick brings it to the needle. */
          return goTo(valueAt(x.get() - (r.x - centre)), false);
        }
        if (reduced) return goTo(valueAt(x.get()), true);
        fling(r.speed);
      },
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const big = e.shiftKey ? 10 : 1;
    const to = (v: number) => {
      e.preventDefault();
      goTo(v, true);
    };
    if (e.key === "ArrowRight" || e.key === "ArrowUp") to(shown.current + big);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") to(shown.current - big);
    else if (e.key === "PageUp") to(shown.current + 10);
    else if (e.key === "PageDown") to(shown.current - 10);
    else if (e.key === "Home") to(lo);
    else if (e.key === "End") to(hi);
    else if (e.key === "Enter") {
      e.preventDefault();
      setLive(`${label} set to ${shown.current} ${unitSpoken ?? unit ?? ""}`.trim());
      commit();
    }
  };

  const ticks = useMemo(() => Array.from({ length: span + 1 }, (_, i) => lo + i), [lo, span]);
  const spoken = `${now} ${unitSpoken ?? unit ?? ""}`.trim();

  return (
    <div
      data-part="paper" data-depth-part="fling-ruler"
      className={"matter-paper flex w-full max-w-md min-w-0 flex-col items-center gap-4 rounded-surface bg-surface-1 p-6 text-fg forced-colors:border " + className}
    >
      <p aria-hidden="true" data-part="figure" className="flex items-baseline gap-2 text-figure-lg tabular-nums">
        <span>{now}</span>
        {unit && <span className="text-body text-fg-muted">{unit}</span>}
      </p>

      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={lo}
        aria-valuemax={hi}
        aria-valuenow={now}
        aria-valuetext={spoken}
        data-slot="ruler"
        data-grabbed={grabbed || undefined}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        style={{
          height: HEIGHT,
          maskImage: "linear-gradient(to right, transparent, black 18%, black 82%, transparent)",
          WebkitMaskImage: "linear-gradient(to right, transparent, black 18%, black 82%, transparent)",
        }}
        className="relative w-full touch-pan-y cursor-grab overflow-hidden rounded-control select-none focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus data-[grabbed]:cursor-grabbing [-webkit-tap-highlight-color:transparent]"
      >
        <motion.div style={{ x }} className="absolute top-0 left-1/2 h-full will-change-transform">
          {ticks.map((t, i) => {
            const major = t % MAJOR === 0;
            const mid = !major && t % MID === 0;
            return (
              <span key={t} aria-hidden="true" className="absolute top-0 -translate-x-1/2" style={{ left: i * GAP }}>
                <span
                  className={
                    "mx-auto block w-px rounded-pill " +
                    (major ? "h-8 bg-fg" : mid ? "h-6 bg-fg-muted" : "h-4 bg-fg-muted")
                  }
                />
                {major && <span className="absolute top-10 left-1/2 -translate-x-1/2 text-small tabular-nums text-fg-muted">{t}</span>}
              </span>
            );
          })}
        </motion.div>
        {/* The needle never moves. */}
        <span aria-hidden="true" data-slot="needle" className="pointer-events-none absolute top-0 left-1/2 h-12 w-0.5 -translate-x-1/2 rounded-pill bg-accent" />
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
