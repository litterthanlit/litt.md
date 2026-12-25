/**
 * The Slider's Flat (Depth) body, light in a tube: a deep glass tube (--flat-channel, --flat-channel-well), 28px tall,
 * with lit blue (--flat-light) filling it up to a 40px clear bead (data-lens, which slide to confirm and the Fader
 * share) that picks up the blue behind it.
 * The blue is a data mark, the part of the range that is taken: it is not the accent, so a form can hold many sliders.
 * The value is not here. It sits in the label's line (the contract's label row), in ink at weight and tabular, with
 * the label in grey; the words for the two ends sit under the track in grey, only when the caller names them.
 *
 * - The root is the bead's height, 40px, with 2px of air above and below so the row keeps the control's 44px; a touch
 *   target grows it to 44px for a finger. The travel's inset is --sl-pad, 20px, the bead's own radius, so the bead's
 *   centre runs from the end of the track to the other. The root sets it and the hand reads it back as its left padding.
 * - Only transforms move: the fill is a pill as wide as the travel plus the bead's radius, moved so its end sits at the
 *   bead, and clipped by the track; the bead rides on the same translate. Held, the bead squeezes a little under the
 *   finger (0.85) on the instant tier; a jump glides on the responsive spring; a drag follows 1:1. The ring for
 *   keyboard focus goes on the bead, since the root is invisible.
 * - In Depth the bead also stretches the way a hand moves it (Bead), and a key moves it at once. Reduced motion keeps
 *   it round, and so does Matte.
 * - It takes the contract the Slider and the RangeSlider resolve (SliderBodyProps): the props, the keys and the hand
 *   are theirs. A range fills the band between its two beads, and its label row says its span.
 */
import * as RadixSlider from "@radix-ui/react-slider";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionStyle } from "motion/react";
import { useMaterial, useMotionDial } from "@/motion";
import type { SliderBodyProps, SliderBodyCap } from "@/components/slider";

/* The root is as tall as the bead, with 2px above and below it so the row keeps the control's 44px, and a touch target
   (matter-target) that grows it to 44px for a finger. It has no face: the track is the recessed thing. */
const rootLook =
  "rtl:-scale-x-100 matter-target group relative my-0.5 block h-10 min-w-0 w-full cursor-grab touch-pan-y select-none rounded-pill " +
  "[--sl-pad:20px] pl-(--sl-pad) data-held:cursor-grabbing " +
  "data-disabled:cursor-not-allowed";
/* The track: a deep glass tube, the fill's window, clipping the blue to its round ends. */
const track =
  "pointer-events-none absolute inset-x-0 top-1/2 h-7 -translate-y-1/2 overflow-hidden rounded-pill " +
  "bg-(image:--flat-channel) shadow-(--flat-channel-well) forced-colors:border forced-colors:bg-none forced-colors:shadow-none";
const capTravel = "pointer-events-none absolute inset-y-0";
/* The fill's rail is as wide as the travel, so its right edge sits at the bead's centre; the fill reaches back to the
   track's start and ends round under the bead. */
const fillTravel = "absolute inset-y-0";
const fillLook =
  "bg-(image:--flat-light) shadow-(--flat-light-edge) " +
  "group-data-disabled:bg-none group-data-disabled:bg-[color-mix(in_oklab,var(--fg)_14%,var(--surface-1))] group-data-disabled:shadow-none " +
  "forced-colors:bg-none forced-colors:bg-[Highlight] forced-colors:shadow-none";
const glides = " transition-transform duration-(--dur-responsive) ease-responsive";
const capBox = "absolute top-0 -right-5 size-10 origin-center transition-[scale] duration-(--dur-instant) ease-matter";
const capFace = "absolute inset-0 rounded-pill";
/* The light the fill throws under the tube. */
const glow = "pointer-events-none absolute inset-x-0 top-1/2 h-7 -translate-y-1/2 origin-left rounded-pill shadow-(--flat-light-glow) group-data-disabled:hidden forced-colors:hidden";
/* One bead rings itself when the root has keyboard focus; on a range the focused bead rings itself (cap.ring). */
const ringOne = " group-has-[:focus-visible]:outline-(length:--focus-width) group-has-[:focus-visible]:outline-offset-(--focus-gap) group-has-[:focus-visible]:outline-focus";
const ringOf = " outline-2 outline-offset-2 outline-focus";
const thumbTrack = "absolute inset-y-0";
const thumbHidden = "block h-full w-2 opacity-0 focus-visible:outline-none";

/* How much longer the bead gets at the most, how much rounder than round it springs back, and how speed (the value's
   share of the travel a millisecond) becomes length. */
const LONGEST = 0.42;
const ROUNDEST = -0.12;
const PER_SPEED = 340;
/* Held, the bead is this much of its box. */
const SQUEEZED = 0.85;
/* Longer by --bead-long but never past --bead-room, and thinner as it goes. --bead-give is what a squeezed bead has
   to spare inside its own box, which never leaves the track: a throw into an end still gives that much and springs. */
const stretched =
  " [transform:scaleX(min(var(--bead-long,1),max(var(--bead-room,9),var(--bead-give,1))))_scaleY(pow(min(var(--bead-long,1),max(var(--bead-room,9),var(--bead-give,1))),-0.62))]";

/**
 * The bead lengthens along the way it is going, keeping about its area, and springs back round when it stops. Only a
 * hand stretches it: a key, or a value set from outside, moves it round. It grows about its centre, so it stays on the
 * value and under the finger, and never by more than the track leaves it at either end.
 */
function Bead({ cap, className }: { cap: SliderBodyCap; className: string }) {
  const speed = useMotionValue(0);
  const eased = useSpring(speed, { stiffness: 640, damping: 24, mass: 0.6 }); /* matter-allow: the bead's own give, as studied: it follows a hand, so no tier fits it */
  const long = useTransform(eased, (v) => 1 + Math.max(ROUNDEST, v));
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef({ p: cap.p, t: 0 });
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const held = useRef(cap.held);
  held.current = cap.held;
  useEffect(() => () => clearTimeout(rest.current), []);
  useLayoutEffect(() => {
    const el = ref.current!;
    const was = last.current;
    const now = performance.now();
    last.current = { p: cap.p, t: now };
    if (cap.p === was.p) return;
    /* The most it may be long here: half of the extra goes each way, and the track's end is p of the travel away. A
       jump glides there, so both ends of the move count. It is set in the same frame as the move, so a spring still
       settling can never carry the bead past the end. */
    const near = Math.min(cap.p, 1 - cap.p, was.p, 1 - was.p);
    el.style.setProperty("--bead-room", String(1 + (2 * near * (el.parentElement?.offsetWidth ?? 0)) / (el.offsetWidth || 24)));
    if (!held.current) return;
    /* Speed is over the whole time since the last move, so a slow drag across a coarse slider barely stretches it. */
    const dt = Math.max(8, now - was.t);
    speed.set(Math.min(LONGEST, (Math.abs(cap.p - was.p) / dt) * PER_SPEED));
    clearTimeout(rest.current);
    rest.current = setTimeout(() => speed.set(0), 60);
  }, [cap.p, speed]);
  return (
    <span ref={ref} className={capBox} style={{ scale: cap.held ? SQUEEZED : 1, "--bead-give": cap.held ? 1 / SQUEEZED : 1 } as CSSProperties}>
      <motion.span data-bead="" data-lens="" className={className + stretched} style={{ "--bead-long": long } as MotionStyle} />
    </span>
  );
}

const inset = (less = 0) => `calc(var(--sl-pad) - ${less}px)`;
const insetX = (less = 0): CSSProperties => ({ left: inset(less), right: inset(less) });

/** The Depth body: a deep glass tube with lit blue filling it up to a 40px clear bead, for one bead or two. */
export function SliderFlat({ range, caps, fill, glide: jumps, held, plateRef, root, thumbs }: SliderBodyProps) {
  /* Depth's own: the bead stretches, and a key moves it at once. Matte, which borrows this body, keeps its round bead
     and its glide. */
  const depth = useMaterial() === "flat";
  const { reduced } = useMotionDial();
  const stretches = depth && !reduced;
  const [keyed, setKeyed] = useState(false);
  const glide = jumps && !keyed;
  return (
    <RadixSlider.Root
      ref={plateRef}
      {...root}
      onKeyDown={(e) => { if (depth) setKeyed(true); root.onKeyDown?.(e); }}
      onKeyUp={() => setKeyed(false)}
      onPointerDown={(e) => { setKeyed(false); root.onPointerDown?.(e); }}
      data-body="flat"
      data-no-drag=""
      data-held={held ? "" : undefined}
      className={rootLook}
    >
      <span aria-hidden="true" className={capTravel + " inset-x-(--sl-pad)"}>
        <span className={glow + (glide ? glides : "")} style={range ? fill : { transform: `scaleX(${caps[0]!.p})` }} />
      </span>
      <span aria-hidden="true" className={track}>
        {range ? (
          /* A range: round ends that ride with each bead under the scaled band between them, so the inner seams stay hidden under the beads. */
          <>
            {caps.map((cap, i) => (
              <span key={i} className={fillTravel + (glide ? glides : "")} style={{ ...insetX(), transform: `translateX(${((cap.p - 1) * 100).toFixed(3)}%)` }}>
                <span className={"absolute inset-y-0 -right-3.5 w-7 rounded-pill " + fillLook} />
              </span>
            ))}
            <span className={fillTravel + " origin-left" + (glide ? glides : "")} style={{ ...insetX(), ...fill }}>
              <span className={"absolute inset-0 " + fillLook} />
            </span>
          </>
        ) : (
          <span className={fillTravel + (glide ? glides : "")} style={{ ...insetX(), ...fill }}>
            <span className={"absolute inset-y-0 -left-(--sl-pad) -right-3.5 rounded-pill " + fillLook} />
          </span>
        )}
      </span>
      {caps.map((cap, i) => (
        <span key={i} aria-hidden="true" className={capTravel + (glide ? glides : "")} style={{ ...insetX(), transform: `translateX(${((cap.p - 1) * 100).toFixed(3)}%)` }}>
          {stretches ? (
            <Bead cap={cap} className={capFace + (range ? (cap.ring ? ringOf : "") : ringOne)} />
          ) : (
            <span className={capBox} style={{ scale: cap.held ? SQUEEZED : 1 }}>
              <span data-bead="" data-lens="" className={capFace + (range ? (cap.ring ? ringOf : "") : ringOne)} />
            </span>
          )}
        </span>
      ))}
      <RadixSlider.Track className={thumbTrack} style={insetX(4)}>
        {thumbs.map(({ key, ...thumb }) => (
          <RadixSlider.Thumb key={key} {...thumb} className={thumbHidden} />
        ))}
      </RadixSlider.Track>
    </RadixSlider.Root>
  );
}
