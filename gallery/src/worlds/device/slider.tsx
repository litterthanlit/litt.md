/**
 * The Slider's Device body (proposals/worlds.md, Bodies; proposals/device.md): a fader. The body is the aluminium, so
 * there is no plate. A well is cut into it (--slot, --slot-shade; `data-part="slot"`), its pulled-out part lit, the way
 * a meter lights: in the ink, --lamp-on (Device's color rule, plans/024: a level is the ink; orange is a hand on it).
 * The cap is `data-part="cap"`. Under the well, small engraved ticks (--notch,
 * --engrave), forty-one of them, every tenth one longer. The ruler answers the hand: the ticks inside the value are ink,
 * and while a cap is held the ones beside it stand up. The cap is a key (--key-lift) with a line across its face,
 * standing proud of the groove. Held, it sinks the whole --press-depth, 2px, onto its skirt, the key's shade steps down
 * (--block-press) and the line lights orange: a hand is on it. The value is not here: the Slider's
 * label row says it, plain words beside the control.
 *
 * It takes the contract the Slider and the RangeSlider resolve (SliderBodyProps): the props, the keys and the hand are
 * theirs. A mechanism does not lean, so the lean is ignored. The cap glides on the responsive tier and, under reduced
 * motion, jumps. The travel's inset is --sl-pad: the cap's half width, 9px, so at either end the cap, the groove
 * and the label above it share one edge.
 */
import * as RadixSlider from "@radix-ui/react-slider";
import { useEffect, useRef, type CSSProperties } from "react";
import type { SliderBodyProps } from "@/components/slider";
import { useSound } from "@/motion/sound";

const rootLook =
  "rtl:-scale-x-100 group relative block h-13 w-full cursor-grab touch-pan-y select-none " +
  "[--sl-pad:9px] pl-(--sl-pad) data-held:cursor-grabbing data-disabled:cursor-not-allowed forced-colors:border";
/* The groove: 8px tall, 16px down, past the cap's travel by its half width. */
export const DEVICE_WELL =
  "pointer-events-none absolute top-4 h-2 overflow-hidden rounded-pill bg-slot shadow-(--slot-shade) " +
  "group-data-disabled:bg-surface-3 group-data-disabled:shadow-none forced-colors:border";
const capTravel = "pointer-events-none absolute inset-y-0";
export const DEVICE_FILL_TRAVEL = "absolute inset-y-0 left-2.25 right-2.25";
/* Lit like a meter: the ink. Disabled, it goes dark. */
export const DEVICE_FILL =
  "bg-lamp-on shadow-(--slot-fill-shade) " +
  "group-data-disabled:bg-[color-mix(in_oklab,var(--fg)_12%,transparent)] group-data-disabled:shadow-none forced-colors:bg-[Highlight]";
const glides = " transition-transform duration-(--dur-responsive) ease-responsive";
/* The cap: a key 18px wide and 28px tall, 6px from the top, centered on its rail's right edge. It sinks while held. */
export const DEVICE_CAP = "absolute top-1.5 -right-2.25 h-7 w-4.5 transition-transform duration-(--dur-responsive) ease-responsive";
export const DEVICE_CAP_FACE = (held: boolean) =>
  "absolute inset-0 rounded-[calc(var(--radius-control)-4px)] forced-colors:border forced-colors:bg-[Highlight] " +
  (held ? "bg-cap-held shadow-(--block-press) " : "bg-cap shadow-(--key-lift) ") +
  "group-data-disabled:bg-surface-2 group-data-disabled:shadow-[inset_0_0_0_1px_var(--line)]";
export const DEVICE_CAP_LINE = "absolute inset-y-1.5 left-1/2 w-0.5 -translate-x-1/2 rounded-pill bg-cap-grip transition-colors duration-(--dur-instant) ease-matter group-data-disabled:bg-line forced-colors:bg-[CanvasText]";
/* The line on a held cap: a hand is on it, so it is lit. */
const HELD = " bg-accent! shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)]";
const ringOne = " group-has-[:focus-visible]:outline-(length:--focus-width) group-has-[:focus-visible]:outline-offset-(--focus-gap) group-has-[:focus-visible]:outline-focus";
const ringOf = " outline-2 outline-offset-2 outline-focus";
const thumbTrack = "absolute inset-y-0";
const thumbHidden = "block h-full w-4.5 opacity-0 focus-visible:outline-none";

const inset = (less = 0) => `calc(var(--sl-pad) - ${less}px)`;
const insetX = (less = 0): CSSProperties => ({ left: inset(less), right: inset(less) });

/** The ruler: forty-one ticks, every tenth one longer. A notch sounds at each tenth of the track. */
const TICKS = Array.from({ length: 41 }, (_, i) => ({ p: i / 40, long: i % 10 === 0 }));
const NOTCHES = TICKS.filter((_, i) => i % 4 === 0);
/** How far a tick stands up beside a held cap: all the way at the cap, none a tenth of the track away. */
const rise = (p: number, caps: SliderBodyProps["caps"]) => Math.max(0, ...caps.map((c) => (c.held ? Math.exp(-(((c.p - p) / 0.06) ** 2)) : 0)));

/** A tick's height: a long one 8px and a short one 5px at rest, and up to 16px beside a held cap. */
const stand = (t: (typeof TICKS)[number], caps: SliderBodyProps["caps"]) => {
  const rest = t.long ? 0.5 : 0.3;
  return (rest + (1 - rest) * rise(t.p, caps)).toFixed(3);
};

/** The Device body: a fader in a well on a notched rail, for one cap or two. */
export function SliderDevice({ range, caps, fill, glide, held, plateRef, root, thumbs }: SliderBodyProps) {
  const { play } = useSound();
  const [low, high] = [range ? caps[0]!.p : 0, caps[caps.length - 1]!.p];
  const buckets = caps.map((c) => NOTCHES.filter((t) => t.p <= c.p + 1e-6).length);
  const bucketKey = buckets.join(",");
  const prev = useRef(buckets);
  const latest = useRef({ buckets, caps });
  latest.current = { buckets, caps };
  useEffect(() => {
    const { buckets: now, caps: cur } = latest.current;
    if (prev.current.length === now.length) {
      for (let i = 0; i < now.length; i++) {
        if (now[i] !== prev.current[i]) {
          play("notch", { pitch: 0.9 + cur[i]!.p * 0.2 });
          break;
        }
      }
    }
    prev.current = now;
  }, [bucketKey, play]);

  return (
    <RadixSlider.Root ref={plateRef} {...root} data-body="device" data-no-drag="" data-held={held ? "" : undefined} className={rootLook}>
      <span aria-hidden="true" data-part="slot" className={DEVICE_WELL} style={insetX(9)}>
        <span className={DEVICE_FILL_TRAVEL + (range ? " origin-left" : "") + (glide ? glides : "")} style={fill}>
          <span className={(range ? "absolute inset-0 " : "absolute inset-y-0 right-0 w-[calc(100%+0.5625rem)] ") + DEVICE_FILL} />
        </span>
      </span>
      {TICKS.map((n) => (
        <span
          key={n.p}
          aria-hidden="true"
          className={
            "pointer-events-none absolute top-9 h-4 w-px origin-top -translate-x-1/2 transition-[scale,background-color] duration-(--dur-instant) ease-matter group-data-disabled:hidden forced-colors:bg-[CanvasText] " +
            (n.p >= low - 1e-6 && n.p <= high + 1e-6 ? "bg-fg" : "bg-[color-mix(in_oklab,var(--fg)_34%,transparent)]")
          }
          style={{ left: `calc(${inset()} + (100% - 2 * ${inset()}) * ${n.p.toFixed(4)})`, scale: `1 ${stand(n, caps)}` }}
        />
      ))}
      {caps.map((cap, i) => (
        <span key={i} aria-hidden="true" className={capTravel + (glide ? glides : "")} style={{ ...insetX(), transform: `translateX(${((cap.p - 1) * 100).toFixed(3)}%)` }}>
          <span className={DEVICE_CAP} style={{ transform: `translateY(${cap.held ? "var(--press-depth)" : "0px"})` }}>
            <span data-part="cap" className={DEVICE_CAP_FACE(cap.held) + (range ? (cap.ring ? ringOf : "") : ringOne)} />
            <span data-part={cap.held ? "light" : undefined} className={DEVICE_CAP_LINE + (cap.held ? HELD : "")} />
          </span>
        </span>
      ))}
      <RadixSlider.Track className={thumbTrack} style={insetX(9)}>
        {thumbs.map(({ key, ...thumb }) => (
          <RadixSlider.Thumb key={key} {...thumb} className={thumbHidden} />
        ))}
      </RadixSlider.Track>
    </RadixSlider.Root>
  );
}
