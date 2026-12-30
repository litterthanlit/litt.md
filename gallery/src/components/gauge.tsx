/**
 * Gauge: one value against a range, on a semicircle of fine ticks, with the figure in the opening. Depth draws one big
 * number under a smooth glass arc instead (worlds/flat/gauge.tsx), with the label under the figure; what follows about
 * ticks, hue and ramp is the other worlds'. A sibling of
 * the Meter in chart.tsx for a place where the number is the point: credits left, storage used.
 *
 * - Marks: `ticks` radial ticks (48 by default) spread over 180 degrees, each 2px wide with square ends. The ticks
 *   up to the value are the hue's mark tone, or `--fg` without a hue (the quiet default); the rest are `--fg` at
 *   12%. The last filled tick marks the value: it reaches 4px further out and takes the hue's -text tone (or
 *   `--fg`), which is what a needle would have done. No needle, no glow, no gradient (R2, R7).
 * - Opening: the label above (caption size, fg-subtle, sentence case), the figure (the sans at the h2 size, fg,
 *   tabular numbers) and an optional caption below, centered at the foot of the arc. It is HTML over the SVG, so
 *   the text stays crisp whatever the SVG scales to.
 * - Size: `size` is the width in px. The SVG keeps a viewBox of that width, so ticks keep their 2px at the
 *   natural size and the whole drawing scales down to fit a narrower container. It never exceeds its container.
 *   The tick length follows the size. Under about 200px there is room for a short label and the figure, not a caption.
 * - Color: a hue is one meaning (R7): here, the quantity itself. Without one the gauge is foreground only.
 * - Ramp (`ramp`, v1.20): the lit ticks walk the world's sequential ramp along the arc, so how far round says how much
 *   twice: each tick takes its place on the arc read off the ramp's four steps, blended in OKLab between the two it
 *   falls between, the start of the arc in the first step and the end in the fourth, and the marking tick its own
 *   place's color. Matte takes Depth's ramp; in a world
 *   without one the ticks keep the hue, or the foreground, exactly as without `ramp`. The first step stands about
 *   2:1 off the ground, so the figure in the opening (and the meter's value text) says the value, not the color.
 * - Semantics: role="meter" with the label as its name, a min, a max, a now and the value text; the caption is its
 *   description. The ticks and the text over them are hidden from assistive tech, so nothing is read twice.
 * - Motion: no entrance, no hover, no focus stop. A value that changes just changes, except where a world's figure is as
 *   wide as its value : there a value that changes by itself eases to its width.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): the lit ticks sweep up to the value on arrival
 *   and to each new value, on the grow spring, so the marking tick runs a tick or two past and settles back like a
 *   needle with weight; the figure counts with the sweep and never shows more than the value. Still ticks lighting up:
 *   no needle, no glow. At rest it is the static Gauge exactly; reduced motion turns it off.
 */
import { useId, useState, type AriaAttributes, type ComponentType, type ReactNode } from "react";
import { useMotionValueEvent } from "motion/react";
import { limitOf, limitWords } from "@/components/icons";
import { byWorld, countText, useFun, useFunValue, useMaterial } from "@/motion";
import { GaugeTicksDevice } from "@/worlds/device/gauge";
import { GaugeFlatBody } from "@/worlds/flat/gauge";
import { GaugeFigureHeat, GaugeTicksHeat } from "@/worlds/heat/gauge";
import { GaugeRackBody } from "@/worlds/rack/gauge";

/** What the contract hands a world that draws its own arc. */
export type GaugeArcBodyProps = {
  label: string;
  caption: string | undefined;
  shown: string;
  /** How many characters the resting figure has, so its size holds while a figure counts. */
  chars: number;
  /** How far along the range, 0 to 1. */
  share: number;
  size: number;
  className: string;
  /** The meter's aria, from the contract. */
  meter: Record<string, string | number | undefined>;
};

/** The data hues, in their fixed order (R7): the five, then slots six to eight, Flat's own (elsewhere its teal, rose and amber). */
export type GaugeHue = "blue" | "amber" | "teal" | "violet" | "rose" | "sky" | "bubblegum" | "sun";

/** The mark tone fills the ticks up to the value. The -text tone is the stronger one that marks the value itself. */
const HUE: Record<GaugeHue, { mark: string; value: string }> = {
  blue: { mark: "stroke-data-blue", value: "stroke-data-blue-text" },
  amber: { mark: "stroke-data-amber", value: "stroke-data-amber-text" },
  teal: { mark: "stroke-data-teal", value: "stroke-data-teal-text" },
  violet: { mark: "stroke-data-violet", value: "stroke-data-violet-text" },
  rose: { mark: "stroke-data-rose", value: "stroke-data-rose-text" },
  sky: { mark: "stroke-data-sky", value: "stroke-data-sky-text" },
  bubblegum: { mark: "stroke-data-bubblegum", value: "stroke-data-bubblegum-text" },
  sun: { mark: "stroke-data-sun", value: "stroke-data-sun-text" },
};
const QUIET = { mark: "stroke-fg", value: "stroke-fg" };
const AT_LIMIT = { near: { mark: "stroke-warning-mark", value: "stroke-warning-mark" }, full: { mark: "stroke-danger-mark", value: "stroke-danger-mark" } };
/** With `ramp`, under Flat: tick `i` of `count` takes its place on the arc read off the ramp's four steps (v1.20), the
    two steps it falls between mixed in OKLab. Every other world has no ramp, so `ramp` there keeps the hue. */
type Ramp = (i: number, count: number) => string;
/* Each name whole in a string, so the registry renames it. */
const SEQ = ["var(--data-seq-1)", "var(--data-seq-2)", "var(--data-seq-3)", "var(--data-seq-4)"] as const;
const RAMP: Ramp = (i, count) => {
  const t = (i / Math.max(1, count - 1)) * 3;
  const k = Math.min(2, Math.floor(t));
  const u = Math.round((t - k) * 100);
  return `color-mix(in oklab, ${SEQ[k + 1]} ${u}%, ${SEQ[k]})`;
};
const REST = "stroke-[color-mix(in_oklab,var(--fg)_12%,transparent)]";

const TICK = 2; // tick width in px
const EDGE = 6; // room between the arc and the box: the marker reaches 4px past the arc, and a tick has half its width
const REACH = 4; // how much further out the marker tick reaches
const OPENING_GAP = 8; // air between the inner ends of the ticks and the text

export type GaugeProps = {
  /** What is measured: "Credits left". It names the meter for assistive tech and sits above the figure. */
  label: string;
  /** The value, from `min` to `max`. A value outside the range is clamped. */
  value: number;
  /** The value at the start of the arc. */
  min?: number;
  /** The value at the end of the arc. */
  max?: number;
  /** The reading in words, which the meter announces: "20,830 credits" or "42 of 100 GB". It is also the figure unless you pass one. */
  valueText: string;
  /** The big figure when it should read shorter than the value text, such as "42 GB" for "42 of 100 GB". Where the figure
      widens with its value, only a `figure` does, and room is kept for it with `min` or `max` written in place of `value`.
      A figure that rounds or abbreviates ("2.1 GB", "1.0k") can take more room as it changes, and be set smaller. */
  figure?: string;
  /** A line under the figure in fg-subtle, such as "2k a day on average". It describes the meter. Leave it out under about 200px. */
  caption?: string;
  /** Colors the ticks up to the value with one of the data hues. Leave it out for the quiet foreground default. `sky`, `bubblegum` and `sun` are Flat's slots six to eight; elsewhere its teal, rose and amber. */
  hue?: GaugeHue;
  /** The value counts toward a limit it must not reach, such as storage used (not credits left). Matte then turns the arc yellow in the last tenth and red when full, and says so under the figure. */
  limit?: boolean;
  /** Lets the lit ticks walk the world's sequential ramp along the arc, deeper toward the end, so the arc reads as a heat scale. Only Matte draws it (Depth has its own arc and ignores `hue`, `ramp` and `ticks`); elsewhere the ticks keep `hue` (or the foreground). Off by default. */
  ramp?: boolean;
  /** The width in px. The gauge scales down to fit a narrower container and never exceeds it. */
  size?: number;
  /** How many ticks make up the arc. */
  ticks?: number;
  /** Where the redline starts, in the value's units. Heat draws the stretch from there to `max` red, names it "Redline" and says so once the value is in it. Other worlds ignore it. */
  redline?: number;
  /** Extra classes for the gauge, such as a margin. */
  className?: string;
};

/** What a world's figure gets from the contract. */
export type GaugeFigureProps = {
  /** The words drawn now. */
  shown: string;
  /** The `figure` as passed, for `value`; absent when the value text is the figure. */
  figure: string | undefined;
  value: number;
  min: number;
  max: number;
  /** How far along the range the value is, 0 to 1. */
  share: number;
};

/** What a world's own gauge gets: the words, the share of the range, and the meter's semantics for its root. */
export type GaugeBodyProps = {
  label: string;
  shown: string;
  caption?: string;
  captionId: string;
  share: number;
  size: number;
  meter: AriaAttributes & { role: "meter" };
  className: string;
};

/** What a world's ticks get from the contract: the drawing's numbers, never its value rules. */
export type GaugeTicksProps = {
  count: number;
  /** How many ticks the value fills. */
  lit: number;
  /** Half the width, which is also the arc's centre line. */
  half: number;
  inner: number;
  outer: number;
  /** One tick's path, between two radii. */
  tick: (i: number, from: number, to: number) => string;
  /** The ticks from `from` up to `to`, as one path. */
  run: (from: number, to: number) => string;
  tone: { mark: string; value: string };
  steps: Ramp | null;
  /** Where the redline starts, 0 to 1 along the arc. */
  redline: number | undefined;
};

function GaugeTicksPress({ count, lit, inner, outer, tick, run, tone, steps }: GaugeTicksProps) {
  return (
    <g fill="none" strokeWidth={TICK} strokeLinecap="butt">
      <path d={run(lit, count)} className={REST} />
      {lit > 1 && !steps && <path d={run(0, lit - 1)} className={tone.mark} />}
      {lit > 1 && steps && Array.from({ length: lit - 1 }, (_, i) => <path key={i} d={tick(i, inner, outer)} style={{ stroke: steps(i, count) }} />)}
      {lit > 0 &&
        (steps ? (
          <path d={tick(lit - 1, inner, outer + REACH)} style={{ stroke: steps(lit - 1, count) }} />
        ) : (
          <path d={tick(lit - 1, inner, outer + REACH)} className={tone.value} />
        ))}
    </g>
  );
}

function GaugeFigurePress({ shown }: GaugeFigureProps) {
  return <span className="text-h2 tabular-nums text-fg in-[[data-material=device]]:text-figure">{shown}</span>;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** One semicircle of fine ticks with the figure in its opening. No entrance or sweep; only a world's widening figure eases to a new value. */
export function Gauge({ label, value, min = 0, max = 100, valueText, figure, caption, hue, limit = false, ramp = false, size = 240, ticks = 48, redline, className = "" }: GaugeProps) {
  const captionId = useId();
  const count = Math.max(2, Math.round(ticks));
  const span = max - min;
  const share = span > 0 ? Math.max(0, Math.min(1, (value - min) / span)) : 0;
  /* A value above the start always shows at least one tick; the last filled tick is the one that marks it. */
  const filled = share <= 0 ? 0 : Math.max(1, Math.round(share * count));
  const now = span > 0 ? Math.max(min, Math.min(max, value)) : min;

  /* Fun mode: the ticks drawn while the sweep moves, and the figure counting with it. Off or still, the value's own. */
  const fun = useFun();
  const sweep = useFunValue(filled, { count: value });
  /* The ticks follow the sweep through its overshoot and settle, after the figure has stopped counting. */
  const [swept, setSwept] = useState(filled);
  useMotionValueEvent(sweep.value, "change", (t) => setSwept(Math.max(0, Math.min(count, Math.round(t)))));
  const lit = fun && sweep.moving ? swept : filled;
  const shownFigure = fun ? countText(figure ?? valueText, value, sweep.shown) : (figure ?? valueText);

  const half = size / 2;
  const outer = half - EDGE;
  const length = Math.max(8, Math.round(size / 16));
  const inner = outer - length;
  const tick = (i: number, from: number, to: number) => {
    const angle = Math.PI * (1 - i / (count - 1));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return `M${round(half + from * cos)} ${round(half - from * sin)}L${round(half + to * cos)} ${round(half - to * sin)}`;
  };
  const run = (from: number, to: number) => {
    let d = "";
    for (let i = from; i < to; i++) d += tick(i, inner, outer);
    return d;
  };

  const material = useMaterial();
  /* Matte draws the ticks, with the ramp; Depth draws its own arc. */
  const warns = byWorld(material, { press: false, matte: true }) && limit;
  const near = warns ? limitOf(value - min, span) : null;
  const left = warns ? limitWords(value - min, span) : null;
  const under = [left, caption].filter(Boolean).join(", ");
  /* One series is the ink in Plain. */
  const tone = near ? AT_LIMIT[near] : hue && byWorld(material, { press: true, plain: false }) ? HUE[hue] : QUIET;
  const worldRamp = byWorld<Ramp | null>(material, { press: null, matte: RAMP });
  const Arc = byWorld<ComponentType<GaugeArcBodyProps> | false>(material, { press: false, flat: GaugeFlatBody, matte: false });
  const Figure = byWorld(material, { press: GaugeFigurePress, heat: GaugeFigureHeat });
  const steps = ramp ? worldRamp : null;
  const Ticks = byWorld(material, { press: GaugeTicksPress, device: GaugeTicksDevice, heat: GaugeTicksHeat });
  /* Only Heat has a redline, so elsewhere the prop changes nothing, the spoken value included. */
  const redShare = byWorld(material, { press: false, heat: true }) && redline !== undefined && span > 0 ? Math.max(0, Math.min(1, (redline - min) / span)) : undefined;
  const spoken = redShare !== undefined && now >= redline! ? `${valueText}, in the redline` : valueText;
  /* Device under 12rem wide: no room for a label over the figure, so it is not drawn and the figure stays on one line. */
  const narrow = byWorld(material, { press: { root: "", label: "", figure: "" }, device: { root: "@container ", label: " @max-[12rem]:hidden", figure: "whitespace-nowrap @max-[12rem]:[&>span]:text-h1!" } });
  /* A large figure with large text is taller than the arc. Only then does the text share the arc's grid cell, so the
     gauge grows with it and it stays clear of what sits above. */
  const grows = byWorld(material, { press: false, heat: figure !== undefined });
  /* The opening: the text keeps clear of the inner ends of the ticks. A share of the width, so it scales with the SVG. */
  const pad = `${round(((EDGE + length + OPENING_GAP) / size) * 100)}%`;

  const Body = byWorld<((props: GaugeBodyProps) => ReactNode) | null>(material, { press: null, rack: GaugeRackBody });
  if (Body) {
    const meter = { role: "meter" as const, "aria-label": label, "aria-valuemin": min, "aria-valuemax": max, "aria-valuenow": now, "aria-valuetext": valueText, "aria-describedby": caption ? captionId : undefined };
    return <Body label={label} shown={figure ?? valueText} caption={caption} captionId={captionId} share={share} size={size} meter={meter} className={className} />;
  }

  if (Arc)
    return (
      <Arc
        label={label}
        caption={caption}
        shown={shownFigure}
        chars={(figure ?? valueText).length}
        share={fun && sweep.moving ? lit / count : share}
        size={size}
        className={className}
        meter={{ "aria-label": label, "aria-valuemin": min, "aria-valuemax": max, "aria-valuenow": now, "aria-valuetext": valueText, "aria-describedby": caption ? captionId : undefined }}
      />
    );

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={now}
      aria-valuetext={left ? `${valueText}, ${left}` : spoken}
      aria-describedby={under ? captionId : undefined}
      data-body={byWorld(material, { press: undefined, device: "device" })}
      className={narrow.root + (grows ? "relative grid w-full grid-cols-[minmax(0,1fr)] " : "relative w-full ") + className}
      style={{ maxWidth: size }}
    >
      <svg viewBox={`0 0 ${size} ${Math.ceil(half) + 1}`} width={size} height={Math.ceil(half) + 1} aria-hidden="true" focusable="false" className={(grows ? "col-start-1 row-start-1 block h-auto w-full self-end" : "block h-auto w-full") + (redShare === undefined ? "" : " overflow-visible") + " in-[[data-material=device]]:overflow-visible"}>
        <Ticks count={count} lit={lit} half={half} inner={inner} outer={outer} tick={tick} run={run} tone={tone} steps={steps} redline={redShare} />
      </svg>
      <div aria-hidden="true" className={(grows ? "relative col-start-1 row-start-1 self-end" : "absolute inset-x-0 bottom-0") + " flex flex-col items-center gap-1 text-center in-[[data-material=device]]:pointer-events-none"} style={{ paddingInline: pad }}>
        <span className={"text-caption text-fg-subtle matter-legend" + narrow.label}>{label}</span>
        <span className={narrow.figure || "contents"}>
          <Figure shown={shownFigure} figure={figure} value={value} min={min} max={max} share={share} />
        </span>
        {under && (
          <span id={captionId} className="text-caption font-normal text-fg-subtle">
            {under}
          </span>
        )}
      </div>
    </div>
  );
}
