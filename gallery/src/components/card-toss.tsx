/**
 * CardToss, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): a small stack of photo cards you throw off
 * the top one by one, on one white paper.
 *
 * - The top card is the hand's: it follows the finger one to one and tilts as it travels. The cards under it sit a
 *   little lower and smaller, and rise toward the top as you pull it away, so the next card is already coming when you
 *   let go.
 * - On release the distance and the speed decide together: where the card would be a moment from now (its position plus
 *   a fraction of its speed) past about a third of its width throws it; less springs it back, carrying the speed it
 *   was let go at. A throw is a spring seeded with the speed too, so a flick leaves at the speed of the flick.
 * - Catch a card mid-throw or mid-return and it is in the hand again, where it is. Escape while dragging puts it back.
 * - Undo brings the last card back from where it left. When the stack is empty the card area says Shuffle again,
 *   the one accent fill, and a press deals every card back in a new order.
 * - The art is drawn inline from each card's tone (a sky, a sun and three hills as SVG, mixed from the data hues), so nothing is loaded.
 * - Accessibility: the stack is a focusable group. Left and right arrows throw the top card that way, Enter throws it
 *   right, Escape or Backspace brings the last one back, and Enter on an empty stack shuffles. Undo and Shuffle again are real
 *   buttons, and each change is announced once. Reduced motion keeps the hand one to one and lands every card at once.
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { animate, motion, motionValue, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { useTransition, useStagger } from "@/motion";
import { useHand } from "@/motion/hand";
import { UndoIcon } from "./icons";

/** One card: a title and the tone its art is drawn in. */
export type TossCardItem = {
  /** Stable id. */
  id: string;
  /** Shown under the art, and spoken. */
  title: string;
  /** The data hue the art is drawn in: a sky, a sun and three hills mixed from it, so it follows light and dark. */
  tone: "blue" | "amber" | "teal" | "rose";
  /** Your picture, in place of the drawn art: it fills the card's art, cropped to it. The title names it. */
  image?: { src: string; srcSet?: string };
};

export type CardTossProps = {
  /** The cards, first on top. Four to five read best. Defaults to five photo cards. */
  cards?: TossCardItem[];
  /** Accessible name of the stack. Defaults to "Photo stack". */
  label?: string;
  /** Called with the card and the side it left to each time one is thrown. */
  onToss?: (card: TossCardItem, side: "left" | "right") => void;
  /** Called with the card each time Undo (or Escape) brings one back. */
  onUndo?: (card: TossCardItem) => void;
  /** Extra classes on the root wrapper. */
  className?: string;
};

const DEFAULT_CARDS: TossCardItem[] = [
  { id: "dusk", title: "Dusk tide", tone: "amber" },
  { id: "water", title: "Open water", tone: "blue" },
  { id: "lanterns", title: "Paper lanterns", tone: "rose" },
  { id: "salt", title: "Salt flats", tone: "teal" },
  { id: "market", title: "Night market", tone: "amber" },
];

/** A throw needs this share of the card's width, counting where it is headed (position plus speed times LOOKAHEAD). */
const THROW_SHARE = 0.32;
/** Seconds of its speed that count toward where a released card is headed. */
const LOOKAHEAD = 0.18;
/** How far a card is pulled before the next one has risen all the way, in px. */
const RISE_DISTANCE = 140;
/** How far each card sits below the one over it, and how much smaller. */
const STEP_Y = 12;
const STEP_SCALE = 0.05;
/** Degrees of tilt at TILT_RANGE px from the middle, and the range itself. */
const TILT_MAX = 14;
const TILT_RANGE = 280;
/** The card is fully visible inside FADE_FROM px of the middle and gone by FADE_TO. */
const FADE_FROM = 230;
const FADE_TO = 440;
/** How many cards under the top one show. */
const SHOWN = 2;

const HUE = { blue: "var(--data-blue)", amber: "var(--data-amber)", teal: "var(--data-teal)", rose: "var(--data-rose)" } as const;

/** A small seeded random number generator (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A photo-like scene from one tone: a sky, a low sun and three hills, all inline SVG. */
function Art({ tone, seed }: { tone: TossCardItem["tone"]; seed: number }) {
  const id = useId();
  const scene = useMemo(() => {
    const r = rng(seed * 7919 + tone.length * 31);
    const hill = (base: number) => {
      const a = base - 8 - r() * 16;
      const b = base - 12 - r() * 22;
      const c = base - 6 - r() * 14;
      return `M0 ${base + 4} C 50 ${a}, 90 ${b}, 140 ${c} S 190 ${base - r() * 12}, 200 ${base - 6} L200 200 L0 200 Z`;
    };
    return { sunX: 40 + r() * 120, sunY: 62 + r() * 28, sunR: 12 + r() * 12, hills: [hill(118), hill(146), hill(172)] };
  }, [tone, seed]);
  /* Mixed from the data hue and white or black, so the art follows the tokens in light and dark. */
  const mix = (share: number, toward: "white" | "black") => `color-mix(in oklab, ${HUE[tone]} ${share}%, ${toward})`;
  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className="size-full">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: mix(46, "white") }} />
          <stop offset="1" style={{ stopColor: mix(14, "white") }} />
        </linearGradient>
      </defs>
      <rect width="200" height="200" style={{ fill: `url(#${id}-sky)` }} />
      <circle cx={scene.sunX} cy={scene.sunY} r={scene.sunR * 2.1} style={{ fill: mix(8, "white") }} opacity="0.4" />
      <circle cx={scene.sunX} cy={scene.sunY} r={scene.sunR} style={{ fill: mix(4, "white") }} />
      <path d={scene.hills[0]} style={{ fill: mix(58, "white") }} />
      <path d={scene.hills[1]} style={{ fill: mix(90, "white") }} />
      <path d={scene.hills[2]} style={{ fill: mix(62, "black") }} />
    </svg>
  );
}

type Rig = { x: MotionValue<number>; y: MotionValue<number>; depth: MotionValue<number>; runs: AnimationPlaybackControls[] };

/** Every card's motion values, made once and kept by id, so the stack can move them without a render. */
function useRigs(cards: TossCardItem[]) {
  const rigs = useRef(new Map<string, Rig>());
  return (id: string) => {
    let rig = rigs.current.get(id);
    if (!rig) {
      rig = { x: motionValue(0), y: motionValue(0), depth: motionValue(Math.max(0, cards.findIndex((c) => c.id === id))), runs: [] };
      rigs.current.set(id, rig);
    }
    return rig;
  };
}

/** A seeded shuffle that never hands back the order it was given. */
function shuffled(ids: string[], seed: number): string[] {
  const r = rng(seed * 104729 + 17);
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out.every((id, i) => id === ids[i]) && out.length > 1 ? [...out.slice(1), out[0]!] : out;
}

function CardFace({ card, index, total, rig, pull, z }: { card: TossCardItem; index: number; total: number; rig: Rig; pull: MotionValue<number>; z: number }) {
  const stack = useTransform([rig.depth, pull], ([d, p]: number[]) => (d! <= 0 ? 0 : Math.max(0, d! - p!)));
  const lift = useTransform(stack, (e) => e * STEP_Y);
  const shrink = useTransform(stack, (e) => 1 - e * STEP_SCALE);
  const shown = useTransform(stack, (e) => (e <= SHOWN ? 1 : Math.max(0, SHOWN + 1 - e)));
  const tilt = useTransform(rig.x, [-TILT_RANGE, TILT_RANGE], [-TILT_MAX, TILT_MAX], { clamp: true });
  const away = useTransform(rig.x, [-FADE_TO, -FADE_FROM, FADE_FROM, FADE_TO], [0, 1, 1, 0]);
  return (
    <motion.div aria-hidden="true" data-slot="card-slot" style={{ y: lift, scale: shrink, opacity: shown, zIndex: z }} className="pointer-events-none absolute inset-0 origin-bottom">
      <motion.div
        data-slot="card"
        data-card={card.id}
        style={{ x: rig.x, y: rig.y, rotate: tilt, opacity: away }}
        className="flex size-full origin-bottom flex-col overflow-hidden rounded-surface bg-block will-change-transform"
      >
        <div data-depth-art="" className="min-h-0 flex-1">
          {card.image ? (
            <img src={card.image.src} srcSet={card.image.srcSet} sizes="20rem" alt="" loading="lazy" decoding="async" draggable={false} className="size-full object-cover" />
          ) : (
            <Art tone={card.tone} seed={index + 1} />
          )}
        </div>
        <div data-depth-strip="" className="flex h-14 shrink-0 items-center justify-between gap-3 px-4">
          <span data-slot="title" className="truncate text-body font-title text-fg">
            {card.title}
          </span>
          <span data-depth-count="" className="shrink-0 text-small tabular-nums text-fg-muted">
            {index + 1} / {total}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** A stack of photo cards you throw off the top, with Undo, and Shuffle again once they are all gone. */
export function CardToss({ cards = DEFAULT_CARDS, label = "Photo stack", onToss, onUndo, className = "" }: CardTossProps) {
  const rigOf = useRigs(cards);
  const fly = useTransition("responsive");
  const stagger = useStagger();
  const hand = useHand();
  const pull = useMemo(() => motionValue(0), []);
  const pullRun = useRef<AnimationPlaybackControls | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const stackEl = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const [order, setOrder] = useState(() => cards.map((c) => c.id));
  const [gone, setGone] = useState<string[]>([]);
  const [live, setLive] = useState("");
  const [deals, setDeals] = useState(0);
  const cb = useRef({ onToss, onUndo });
  cb.current = { onToss, onUndo };
  const byId = (id: string) => cards.find((c) => c.id === id)!;
  const emptied = order.length === 0;

  useEffect(
    () => () => {
      pullRun.current?.stop();
      for (const c of cards) rigOf(c.id).runs.forEach((r) => r.stop());
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const stopCard = (id: string) => {
    const rig = rigOf(id);
    rig.runs.forEach((r) => r.stop());
    rig.runs = [];
  };
  const settlePull = (delay = 0) => {
    pullRun.current?.stop();
    pullRun.current = animate(pull, 0, { ...fly, delay });
  };
  /** How far past the middle a card must go to be clear of the paper. */
  const clearOf = () => Math.max(FADE_TO + 8, ((root.current?.clientWidth ?? 0) + (stackEl.current?.clientWidth ?? 0)) / 2 + 40);

  const toss = (id: string, side: 1 | -1, speed = 0) => {
    const rig = rigOf(id);
    stopCard(id);
    const rest = order.filter((o) => o !== id);
    /* The cards under keep exactly where they show, then rise the rest of the way: no jump at the hand-off. */
    const carried = pull.get();
    rest.forEach((o, i) => rigOf(o).depth.set(i));
    rig.depth.set(-1);
    pull.set(carried - 1);
    settlePull();
    const to = side * clearOf();
    rig.runs = [animate(rig.x, to, { ...fly, velocity: speed }), animate(rig.y, rig.y.get() * 1.4, fly)];
    setOrder(rest);
    setGone((g) => [...g, id]);
    cb.current.onToss?.(byId(id), side > 0 ? "right" : "left");
    setLive(`Tossed ${byId(id).title}. ${rest.length === 0 ? "No cards left." : `${rest.length} ${rest.length === 1 ? "card" : "cards"} left.`}`);
  };

  const undo = () => {
    const id = gone[gone.length - 1];
    if (!id) return;
    const rig = rigOf(id);
    stopCard(id);
    order.forEach((o, i) => rigOf(o).depth.set(i + 1));
    rig.depth.set(0);
    pull.set(pull.get() + 1);
    settlePull();
    rig.runs = [animate(rig.x, 0, fly), animate(rig.y, 0, fly)];
    setOrder([id, ...order]);
    setGone(gone.slice(0, -1));
    cb.current.onUndo?.(byId(id));
    setLive(`Brought back ${byId(id).title}. ${order.length + 1} ${order.length + 1 === 1 ? "card" : "cards"} in the stack.`);
  };

  const shuffle = () => {
    const next = shuffled(cards.map((c) => c.id), deals + 1);
    pullRun.current?.stop();
    pull.set(0);
    next.forEach((id, i) => {
      const rig = rigOf(id);
      stopCard(id);
      rig.depth.set(i);
      rig.runs = [animate(rig.x, 0, { ...fly, delay: (next.length - 1 - i) * stagger }), animate(rig.y, 0, fly)];
    });
    setDeals(deals + 1);
    setOrder(next);
    setGone([]);
    setLive(`Shuffled. ${next.length} cards in the stack, ${byId(next[0]!).title} on top.`);
    stackEl.current?.focus({ preventScroll: true });
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const top = order[0];
    if (!top || (e.target as HTMLElement).closest("button")) return;
    /* A finger takes focus for the keys, without the keyboard's ring (focusVisible is a hint where supported). */
    e.currentTarget.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    const rig = rigOf(top);
    rig.runs.forEach((r) => r.stop());
    rig.runs = [];
    pullRun.current?.stop();
    const x0 = rig.x.get();
    const y0 = rig.y.get();
    const width = stackEl.current?.clientWidth ?? 256;
    hand.begin(e, {
      axis: "x",
      onMove: ({ dx, dy }) => {
        rig.x.set(x0 + dx);
        rig.y.set(y0 + dy);
        pull.set(Math.min(1, Math.abs(x0 + dx) / RISE_DISTANCE));
      },
      onRelease: (r) => {
        if (!r.claimed && !r.cancelled) return;
        const x = rig.x.get();
        const headed = x + r.speed * LOOKAHEAD;
        if (!r.cancelled && Math.abs(headed) > width * THROW_SHARE) return toss(top, headed > 0 ? 1 : -1, r.speed);
        rig.runs = [animate(rig.x, 0, { ...fly, velocity: r.cancelled ? 0 : r.speed }), animate(rig.y, 0, fly)];
        settlePull();
      },
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const top = order[0];
    if (e.key === "Escape" || e.key === "Backspace") {
      if (!gone.length) return;
      e.preventDefault();
      undo();
    } else if (!top) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        shuffle();
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      toss(top, -1);
    } else if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toss(top, 1);
    }
  };

  const topCard = order[0] ? byId(order[0]) : null;

  return (
    <div
      ref={root}
      data-part="paper" data-depth-part="card-toss"
      className={"matter-paper flex w-full max-w-md min-w-0 flex-col items-center gap-4 overflow-hidden rounded-surface bg-surface-1 p-6 text-fg forced-colors:border " + className}
    >
      <div
        ref={stackEl}
        role="group"
        tabIndex={0}
        aria-roledescription="card stack"
        aria-label={`${label}, ${topCard ? `${order.length} of ${cards.length} cards left, ${topCard.title} on top` : "no cards left"}`}
        aria-describedby={hintId}
        data-slot="stack"
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        className="relative mt-1 mb-6 aspect-[4/5] w-full max-w-64 touch-pan-y cursor-grab rounded-surface select-none focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus active:cursor-grabbing [-webkit-tap-highlight-color:transparent]"
      >
        {cards.map((card, index) => (
          <CardFace key={card.id} card={card} index={index} total={cards.length} rig={rigOf(card.id)} pull={pull} z={order.includes(card.id) ? SHOWN + 8 - order.indexOf(card.id) : 20} />
        ))}
        {emptied && (
          <div className="absolute inset-0 z-30 grid place-content-center justify-items-center gap-3 text-center">
            <p className="text-body text-fg-muted">All {cards.length} tossed.</p>
            <button
              type="button"
              data-depth-shuffle=""
              onClick={shuffle}
              className="matter-target relative inline-flex h-control-md cursor-pointer items-center rounded-pill bg-accent px-5 text-small font-title text-accent-fg matter-press hover:bg-accent-hover focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]"
            >
              Shuffle again
            </button>
          </div>
        )}
      </div>

      <div className="flex w-full items-center justify-between gap-3">
        <button
          type="button"
          data-depth-undo=""
          onClick={undo}
          disabled={gone.length === 0}
          className="matter-target relative inline-flex h-control-md cursor-pointer items-center gap-2 rounded-pill bg-block px-4 text-small font-title text-fg matter-press hover:bg-(--block-hover) focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-40 forced-colors:border [-webkit-tap-highlight-color:transparent]"
        >
          <UndoIcon size={16} />
          Undo
        </button>
        <p id={hintId} className="text-right text-small text-fg-muted">
          {topCard ? `${cards.length - order.length} of ${cards.length} tossed. Drag, or press the arrow keys.` : "Nothing left to toss."}
        </p>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </div>
  );
}
