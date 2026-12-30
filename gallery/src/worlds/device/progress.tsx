/**
 * Progress, the Device body. By default one thin tape: a slot cut into the body, the done part in the ink, and a red
 * head standing at its leading edge. With no value yet a short run of tape travels the slot and back and the label says what
 * is happening. The label and the reading stand over it in body text.
 *
 * `large` is the two tape reels in one well (--field, --field-ink, --field-shade), for the one piece of work a screen is
 * about.
 *
 * - Anatomy: the label and the reading above, as Progress has them, then a well (200 by 110 in its own units, at
 *   most 440px wide): the supply reel on the left emptying, the take-up on the right filling, the tape between them over two
 *   guides and across a head, and a record light that is lit while the work runs (red, --signal), `data-part="light"` and
 *   `data-part="window"`.
 * - A reel's pack is a disc whose radius follows the value by area, so the tape on one is the tape gone from the other. The
 *   pace is constant, so the emptying reel speeds up and the filling one slows down, about eight turns end to end.
 * - Motion: the value is eased by a critically damped spring (stiffness 140, damping 24), so a change glides and a steady
 *   stream of small ones reads as one pace. The loop writes the reels' properties and the tape's path each frame, never
 *   React state, and stops when the spring has settled. The first render sits at the value. Reduced motion jumps.
 * - Ending: done fills the take-up, the record light goes out and the reading says Done; the contract then takes the row away
 *   as it does in every world. With no value yet the reels sit at the start, the light is out, and the label says what is
 *   happening.
 * - Accessibility: the window is the progressbar, named by the label, as Progress has it.
 */
import { useEffect, useId, useRef, type CSSProperties, type RefObject } from "react";
import { motion } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import type { ProgressBodyProps } from "@/components/progress";

/* The window's geometry, in its own units (the studies' numbers). */
const FULL = 38; // the full pack
const HUB = 15;
const SPAN = FULL * FULL - HUB * HUB; // 1219
const K = (2 * (FULL - HUB)) / (2 * Math.PI * 8); // about eight turns end to end
const SUPPLY = { x: 52, y: 46 };
const TAKE_UP = { x: 148, y: 46 };
const GUIDE_L = { x: 13, y: 96 };
const GUIDE_R = { x: 187, y: 96 };
const TAPE_Y = 91;

/* The spring that eases the value: critically damped, integrated in fixed steps. */
const STIFFNESS = 140;
const DAMPING = 24;
const STEP = 1 / 240;

const packRadius = (p: number, supply: boolean) => Math.sqrt(HUB * HUB + (supply ? 1 - p : p) * SPAN);

/** Where a line from (px, py) touches a disc: the tangent point on the outer side (side -1 left, 1 right of the pack). */
function tangent(c: { x: number; y: number }, r: number, px: number, py: number, side: 1 | -1): [number, number] {
  const dx = px - c.x;
  const dy = py - c.y;
  const a = Math.atan2(dy, dx);
  const b = Math.acos(Math.min(1, r / Math.hypot(dx, dy)));
  const t = side === 1 ? a + b : a - b;
  return [c.x + r * Math.cos(t), c.y + r * Math.sin(t)];
}

const tapePath = (p: number) => {
  const [sx, sy] = tangent(SUPPLY, packRadius(p, true), GUIDE_L.x, TAPE_Y, 1);
  const [tx, ty] = tangent(TAKE_UP, packRadius(p, false), GUIDE_R.x, TAPE_Y, -1);
  return `M${sx.toFixed(2)} ${sy.toFixed(2)}L${GUIDE_L.x} ${TAPE_Y}L${GUIDE_R.x} ${TAPE_Y}L${tx.toFixed(2)} ${ty.toFixed(2)}`;
};

const inkMix = (pct: number) => `color-mix(in oklab, var(--field-ink) ${pct}%, transparent)`;

/** The label and how far, over either tape. */
function Head({ id, label, reading }: { id: string; label: ProgressBodyProps["label"]; reading: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-body">
      <span id={id} className="min-w-0 truncate text-fg-muted">
        {label}
      </span>
      {reading && <span className="shrink-0 font-title tabular-nums text-fg">{reading}</span>}
    </div>
  );
}

/** Device's progress: the thin tape, or the reels for the large one. */
export function ProgressDeviceBody(props: ProgressBodyProps) {
  return props.large ? <Reels {...props} /> : <Tape {...props} />;
}

/** The thin tape. Only transforms change, on the instant tier. */
function Tape({ label, max, share, known, reading, done }: ProgressBodyProps) {
  const labelId = useId();
  const { reduced } = useMotionDial();
  const travel = useTransition("responsive");
  const back = { transform: `translateX(${((share - 1) * 100).toFixed(3)}%)` };
  const moves = " transition-transform duration-(--dur-instant) ease-matter";
  return (
    <div data-body="device" className="grid min-w-0 grid-cols-1 gap-3 pt-px pb-1">
      <Head id={labelId} label={label} reading={reading} />
      <div
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={known ? Math.round(share * max) : undefined}
        aria-valuetext={reading || undefined}
        className="relative h-2"
      >
        {known ? (
          <>
            <span data-part="slot" className="absolute inset-0 overflow-hidden rounded-pill bg-slot shadow-(--slot-shade) forced-colors:border">
              <span data-progress-fill="" className={"absolute inset-0 bg-fg forced-colors:bg-[CanvasText]" + moves} style={back} />
            </span>
            <span aria-hidden="true" className={"pointer-events-none absolute inset-0" + moves} style={back}>
              <span
                data-part="tape"
                className={"absolute top-1/2 -right-px h-4.5 w-0.5 -translate-y-1/2 rounded-pill forced-colors:bg-[Highlight] " + (!done ? "bg-signal" : "bg-fg-disabled")}
              />
            </span>
          </>
        ) : (
          /* No number yet: a short run of tape travels the slot and back, so the work is seen to be under way. */
          <span data-part="slot" className="absolute inset-0 overflow-hidden rounded-pill bg-slot shadow-(--slot-shade) forced-colors:border">
            <motion.span
              data-progress-fill=""
              className="absolute inset-y-0 left-0 w-1/4 rounded-pill bg-fg forced-colors:bg-[CanvasText]"
              initial={false}
              animate={reduced ? { x: "0%" } : { x: ["0%", "300%"] }}
              transition={reduced ? travel : { ...travel, repeat: Infinity, repeatType: "reverse" }} /* matter-allow: anatomies.md, Progress: with no number the bar moves while the work runs, and it ends when value arrives */
            />
          </span>
        )}
      </div>
    </div>
  );
}

function Reels({ label, max, share, known, reading, done }: ProgressBodyProps) {
  const labelId = useId();
  const { reduced } = useMotionDial();
  const recording = known && !done && share < 1;

  const supply = useRef<HTMLDivElement>(null);
  const takeUp = useRef<HTMLDivElement>(null);
  const tape = useRef<SVGPathElement>(null);
  /* The first value, for React's one write of the properties the loop owns from then on. */
  const first = useRef(share);
  const sim = useRef({ x: share, v: 0, target: share, shown: share, angS: 0, angT: 0, frame: 0, ready: false });

  /* Writes the pack radii, hub angles and the tape for the spring's value x, turning each reel by the tape it moved. */
  const paint = (x: number) => {
    const s = sim.current;
    const dp = x - s.shown;
    if (dp !== 0) {
      const mid = s.shown + dp / 2;
      const turn = (r: number) => ((SPAN / (K * r)) * dp * 180) / Math.PI;
      s.angS = (s.angS + turn(packRadius(mid, true))) % 360;
      s.angT = (s.angT + turn(packRadius(mid, false))) % 360;
      s.shown = x;
    }
    supply.current?.style.setProperty("--tape-r", packRadius(x, true).toFixed(3));
    supply.current?.style.setProperty("--tape-a", `${s.angS.toFixed(1)}deg`);
    takeUp.current?.style.setProperty("--tape-r", packRadius(x, false).toFixed(3));
    takeUp.current?.style.setProperty("--tape-a", `${s.angT.toFixed(1)}deg`);
    tape.current?.setAttribute("d", tapePath(x));
  };

  useEffect(() => {
    const s = sim.current;
    s.target = share;
    cancelAnimationFrame(s.frame);
    s.frame = 0;
    /* The first value, and any value under reduced motion, is where the reels are, not somewhere they travel to. */
    if (reduced || !s.ready) {
      s.ready = true;
      s.x = share;
      s.v = 0;
      paint(share);
      return;
    }
    let last = performance.now();
    let acc = 0;
    const frame = (now: number) => {
      acc += Math.min(0.1, (now - last) / 1000);
      last = now;
      while (acc >= STEP) {
        s.v += (STIFFNESS * (s.target - s.x) - DAMPING * s.v) * STEP;
        s.x += s.v * STEP;
        acc -= STEP;
      }
      const settled = Math.abs(s.target - s.x) < 5e-5 && Math.abs(s.v) < 1e-3;
      if (settled) {
        s.x = s.target;
        s.v = 0;
      }
      paint(s.x);
      s.frame = settled ? 0 : requestAnimationFrame(frame);
    };
    s.frame = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(s.frame);
    // paint only reads refs, so it never changes what this effect does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [share, reduced]);

  const reel = (at: { x: number; y: number }, r0: number): CSSProperties =>
    ({ left: `${(at.x / 200) * 100}%`, top: `${(at.y / 110) * 100}%`, "--tape-r": r0.toFixed(3), "--tape-a": "0deg" }) as CSSProperties;
  const hub = { background: `repeating-conic-gradient(from var(--tape-a), ${inkMix(55)} 0deg 24deg, transparent 24deg 120deg)` };

  /* A function that returns elements, not a component: a component made here would be a new type every render and remount the reels. */
  const reelOf = (at: { x: number; y: number }, supplySide: boolean, el: RefObject<HTMLDivElement | null>) => (
    <div key={at.x} ref={el} aria-hidden="true" className="absolute aspect-square w-[40%] -translate-x-1/2 -translate-y-1/2" style={reel(at, packRadius(first.current, supplySide))}>
      <span className="absolute inset-0 rounded-pill shadow-[inset_0_0_0_1px_var(--field-line)]" />
      <span
        className="absolute top-1/2 left-1/2 aspect-square w-[calc(var(--tape-r)*2.5%)] -translate-x-1/2 -translate-y-1/2 rounded-pill bg-[color-mix(in_oklab,var(--field-ink)_13%,transparent)]"
      />
      <span className="absolute top-1/2 left-1/2 aspect-square w-[37.5%] -translate-x-1/2 -translate-y-1/2 rounded-pill bg-field shadow-[inset_0_0_0_1px_var(--field-line)]" />
      <span className="absolute top-1/2 left-1/2 aspect-square w-[30%] -translate-x-1/2 -translate-y-1/2 rounded-pill" style={hub} />
    </div>
  );

  return (
    <div data-body="device" className="grid min-w-0 gap-2 pt-px pb-px">
      <Head id={labelId} label={label} reading={reading} />
      <div
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={known ? Math.round(share * max) : undefined}
        aria-valuetext={reading || undefined}
        data-part="window"
        className="relative aspect-[200/110] w-full max-w-[27.5rem] overflow-hidden rounded-control bg-field shadow-[inset_0_0_0_1px_var(--field-line),var(--field-shade)] forced-colors:border"
      >
        <svg viewBox="0 0 200 110" aria-hidden="true" className="absolute inset-0 size-full">
          <path ref={tape} d={tapePath(first.current)} fill="none" strokeWidth={1.6} className="stroke-[color-mix(in_oklab,var(--field-ink)_30%,transparent)] forced-colors:stroke-[CanvasText]" />
          {[GUIDE_L, GUIDE_R].map((g) => (
            <circle key={g.x} cx={g.x} cy={g.y} r={5} fill="none" strokeWidth={1} className="stroke-[color-mix(in_oklab,var(--field-ink)_30%,transparent)]" />
          ))}
          <rect x={91} y={TAPE_Y} width={18} height={9} className="fill-[color-mix(in_oklab,var(--field-ink)_25%,transparent)]" />
          <circle data-part="light" cx={114} cy={96} r={1.6} className={recording ? "fill-signal" : "fill-[color-mix(in_oklab,var(--field-ink)_18%,transparent)]"} />
        </svg>
        {reelOf(SUPPLY, true, supply)}
        {reelOf(TAKE_UP, false, takeUp)}
      </div>
    </div>
  );
}
