/**
 * Chart: the line chart, plus BarChart, StackedBarChart and Meter, in plain SVG. No chart library
 * (taste/anatomies.md, "Chart"). A chart is quiet on purpose (R6: the accent belongs to the one primary action).
 *
 * - Anatomy: the loud thing is the latest value, written large above the line ("7"), with the category it belongs to in
 *   grey beside it, and the chart's name in grey above. The line ends in a dot at that value. There are no gridlines,
 *   no frame of the chart's own and no value axis, in every world: only the baseline, and the axis names its two ends
 *   (the first and the last label, at the baseline's two ends). Rack, Press and Device still seat the chart in a well
 *   or glass of their material; a well stays where a world wants one. Hover or focus moves the large value to the category under the pointer; it is
 *   never the only place a value is written, because the hidden table lists every one.
 * - Color (R7): a data mark is never the accent. One series is the data colour; a second is grey. Under Rack a single
 *   series is the ink, because its data colour would read as the accent there. A series may pin a data hue with `hue`,
 *   for a Legend that toggles series and must keep each one's colour; in Matte and Plain a single series is the ink too (worlds/matte/chart.tsx, worlds/plain/chart.tsx); a chart whose series are pinned is named by that
 *   Legend, so it draws none of its own. StackedBarChart gives each part a data hue in the fixed order, since the parts
 *   are the point, up to five (eight under Flat).
 * - Baseline: `baseline` is the value the baseline sits at, zero by default. Give a line its own when it lives far from
 *   zero (an uptime of 99.2 to 100): values below it sit on it. Bars always stand on zero.
 * - Bodies (proposals/worlds.md): for BarChart this file resolves every bar once (barMarks) and renders the body the
 *   material picks (byWorld). Press, here, draws the marks with no well or frame around them; Flat is the chart
 *   with no ground at all, and capsule bars; Device (worlds/device/chart.tsx) is a dot-matrix screen with the emphasised
 *   value in seven segments above it; Rack (worlds/rack/chart.tsx) is a dark well with the data as clips; Heat
 *   (worlds/heat/chart.tsx) is square telemetry marks with an amber crosshair on the reading. Meter has no bodies yet.
 * - Drawn at the container's width, measured with a ResizeObserver, so text and hairlines stay crisp (nothing is
 *   scaled). Its height is fixed (200px). Before the first measure (and on the server) only the hidden table renders, in
 *   a box of the final height.
 * - Marks: the pointer is one layer over the plot, so the target is the whole plot and the mark nearest the pointer
 *   is the active one (on a phone a column is narrower than a finger, so a touch scrubs). For the keyboard and
 *   screen readers there is one visually hidden button per category: one tab stop (roving tabindex), and the
 *   arrow keys move along them. Hover is a color change on the instant tier. A keyboard-focused mark gets a 2px
 *   focus ring drawn around it in the SVG, only when :focus-visible matches.
 * - Tooltip: the Tooltip's look (solid surface-3, shadow-tooltip) positioned above the mark, kept inside the
 *   chart, following the pointer from mark to mark with no re-entry. Esc hides it without moving focus. A touch
 *   pins it where the finger is, and it stays until the next touch elsewhere. It repeats the mark's label, so it is
 *   hidden from screen readers.
 * - Motion: none on mount or when the data refreshes (SKILL.md: never animate mount or refresh). Marks are drawn where
 *   they stand, and height, width and path data never animate: new data redraws at once. Hover and focus add no
 *   motion beyond a color change.
 * - Accessibility: the SVG is role="img" with a summary label, and a visually hidden table lists every value.
 *   The category buttons are in a labelled group outside the image (children of an image are presentational).
 * - Stacked (StackedBarChart): the parts of each category as one stacked rail, a hue per series. A column is at most
 *   8px wide, each segment has the control radius, and segments sit 2px apart: a hue is a thread, never a block. The
 *   tallest stack sets the scale. The large value is the active (or the last) column's total; the tooltip lists each
 *   part and the total; the hidden table adds a Total column.
 * - Meter: a horizontal progress bar, a 4px rail at the control radius in fg 12% filled with fg, or a data hue. A target is
 *   a 2px tick in fg-subtle taller than the rail; steps split the rail into equal segments 2px apart. Static, unless fun
 *   mode (motion/fun.tsx, a trial) is on: then the fill grows in and springs to each new value, the reading counts with
 *   it, the target tick pops as the fill passes it and steps light in turn. At rest it is the static Meter exactly.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { animate, AnimatePresence, motion, useMotionValueEvent, useTransform } from "motion/react";
import { byWorld, countText, useExit, useFun, useFunValue, useMaterial, useTransition, useTravel } from "@/motion";
import { LIMIT_FILL, limitOf, limitWords } from "@/components/icons";
import { ChartDeviceBody, ChartDeviceFigure } from "@/worlds/device/chart";
import { ChartFlatBody } from "@/worlds/flat/chart";
import { ChartHeatBody } from "@/worlds/heat/chart";
import { ChartPlainBody } from "@/worlds/plain/chart";
import { ChartMatteBody } from "@/worlds/matte/chart";
import { ChartRackBody, meterRackRail } from "@/worlds/rack/chart";
import { CHIP } from "@/worlds/matte/tooltip";

/* ----------------------------------------------------------------- types */

/** The data hues, in their fixed order (R7): the five, then slots six to eight, Flat's own (elsewhere its teal, rose and amber). */
export type ChartHue = "blue" | "amber" | "teal" | "violet" | "rose" | "sky" | "bubblegum" | "sun";

/** One named run of values, one per category. Values are zero or more. */
export type ChartSeries = {
  /** What the series is: "Deploys", "Failed". It names the legend, the tooltip and the table column. */
  name: string;
  /** One value per label, in the same order as `labels`. */
  values: number[];
  /** Draws this series in one of the data hues instead of the foreground. Keep a series' hue the same wherever it appears. `sky`, `bubblegum` and `sun` are Flat's slots six to eight; in every other world they are its teal, rose and amber. */
  hue?: ChartHue;
};

type ChartBaseProps = {
  /** The chart's name and what it shows, in a few words: "Deploys per day, last 14 days". It sits in grey above the large value and labels the image, the value group and the table. */
  label: string;
  /** One label per category, oldest first, kept short: "3 Oct". The first and the last name the two ends of the baseline. */
  labels: string[];
  /** One or two series: the first is the data colour, the second grey, and a legend names them. A series with a `hue` is named by the Legend that pinned it instead. */
  series: ChartSeries[];
  /** Turns a value into text for the large value, the tooltip and the table: `(v) => \`${v} s\``. The default groups thousands. */
  format?: (value: number) => string;
  /** Extra classes for the chart's box, such as a top margin. */
  className?: string;
};

export type ChartProps = ChartBaseProps & {
  /** The value the baseline sits at, zero by default. Give it for a line that lives far from zero, such as an uptime between 99 and 100; values below it sit on it. */
  baseline?: number;
};
export type BarChartProps = ChartBaseProps;
export type StackedBarChartProps = ChartBaseProps;

/* ----------------------------------------------------------------- helpers */

const TOP = 8; // room above the plot
const AXIS = 28; // room under the plot for the two end labels
const MAX_BAR = 32;
const HEIGHT = 200; // the chart's height in px, end labels included
const INSET = 4; // a line starts and ends this far in, so its end dot is not clipped
type World = "press" | "flat" | "device" | "rack" | "heat" | "plain" | "matte";
/** The room a body keeps above the plot. */
type Frame = { air?: number; top: number };
const FRAME: Record<World, Frame> = {
  press: { top: TOP },
  flat: { top: TOP },
  device: { top: 44 }, // the figure stands well clear of the dots
  rack: { top: TOP, air: 0.1 }, // the panel is framed, so a line stops short of the frame
  heat: { top: TOP },
  plain: { top: TOP },
  matte: { top: TOP },
};
const MAX_RAIL = 8; // a stacked column: a rail, not a block
const RAIL_GAP = 2; // air between the segments of a stacked column, the Breakdown's

const mix = (percent: number) => `color-mix(in oklab, var(--fg) ${percent}%, transparent)`;
/** Fill of each series, as a class: 100%, 55%, 30% of the foreground. */
const FILL = ["fill-fg", "fill-[color-mix(in_oklab,var(--fg)_55%,transparent)]", "fill-[color-mix(in_oklab,var(--fg)_30%,transparent)]"];
const STROKE = ["var(--fg)", mix(55), mix(30)];
const EDGE = "stroke-[color-mix(in_oklab,var(--fg)_55%,transparent)]";
/** A line's dash (round caps add 1px to each end of a dash, so 0.5 draws a dot), and the same at the legend swatch's 16px, whose caps are square. */
type Dash = { line: string; swatch: string };
const DASHED: Dash = { line: "6 4", swatch: "4 3" };
const HUE_DASH: Partial<Record<ChartHue, Dash>> = {
  teal: DASHED,
  violet: { line: "0.5 5", swatch: "2 2" },
  rose: { line: "8 4 0.5 4", swatch: "6 2 2 2" },
  sky: { line: "14 4", swatch: "7 2" },
  bubblegum: { line: "8 4 0.5 4 0.5 4", swatch: "5 1 1 1 1 1" },
  sun: { line: "2 5", swatch: "1 1" },
};

const HUE_ORDER: ChartHue[] = ["blue", "amber", "teal", "violet", "rose", "sky", "bubblegum", "sun"];
/* Literal names, so Tailwind sees the classes and the registry can rename the variables: the mark tone at rest, the
   text tone for the emphasised mark, then the same two as colors for a line and its marker. */
const HUE_PAINT: Record<ChartHue, [rest: string, strong: string, stroke: string, marker: string]> = {
  blue: ["fill-data-blue", "fill-data-blue-text", "var(--data-blue)", "var(--data-blue-text)"],
  amber: ["fill-data-amber", "fill-data-amber-text", "var(--data-amber)", "var(--data-amber-text)"],
  teal: ["fill-data-teal", "fill-data-teal-text", "var(--data-teal)", "var(--data-teal-text)"],
  violet: ["fill-data-violet", "fill-data-violet-text", "var(--data-violet)", "var(--data-violet-text)"],
  rose: ["fill-data-rose", "fill-data-rose-text", "var(--data-rose)", "var(--data-rose-text)"],
  sky: ["fill-data-sky", "fill-data-sky-text", "var(--data-sky)", "var(--data-sky-text)"],
  bubblegum: ["fill-data-bubblegum", "fill-data-bubblegum-text", "var(--data-bubblegum)", "var(--data-bubblegum-text)"],
  sun: ["fill-data-sun", "fill-data-sun-text", "var(--data-sun)", "var(--data-sun-text)"],
};

/** How one series is painted: its bar fills at rest and emphasised, its line and marker colors, and the cues past color. */
type Paint = { rest: string; strong: string; stroke: string; marker: string; edge: boolean; dash?: Dash };

/** The ink: a single series in Rack, where the data colour would be taken for the accent. At 55% at rest and full when emphasised. */
const INK: Paint = { rest: FILL[1]!, strong: FILL[0]!, stroke: STROKE[0]!, marker: STROKE[0]!, edge: false };
/** The same ink beside a second series: full strength, as a line already is, so the two bars are not two greys. */
const INK_FIRST: Paint = { ...INK, rest: FILL[0]! };
/** The grey of a second series: the foreground at 40%, a mark that reaches 3:1 on every surface. */
const GREY: Paint = { rest: "fill-[color-mix(in_oklab,var(--fg)_40%,transparent)]", strong: "fill-[color-mix(in_oklab,var(--fg)_55%,transparent)]", stroke: mix(40), marker: mix(55), edge: false };

/**
 * One paint per series. A pinned `hue` keeps its hue (and its dash, so color is never the only signal). Otherwise the
 * first series is the data colour (the ink in Rack, Plain and Matte) and every other one is grey. `ordered` (a stack) hands unpinned
 * series the next hue in the fixed order instead. `strengths` is Plain: its hues are strengths of ink, so an emphasised
 * mark keeps its own (the -text tones are nearly one grey). The first is the ink itself, as a single series is, and rose,
 * the fifth, takes the strength blue leaves free.
 */
function paints(series: ChartSeries[], inked: boolean, ordered: boolean, slots: number, strengths: boolean): Paint[] {
  let next = 0;
  return series.map((s, j) => {
    const hue = s.hue ?? (ordered ? HUE_ORDER[next++ % slots] : j === 0 && !inked ? "blue" : undefined);
    if (hue) {
      const dash = s.hue ? HUE_DASH[hue] : undefined;
      if (strengths && hue === "blue") return { ...INK_FIRST, dash };
      const [rest, strong, stroke, marker] = HUE_PAINT[strengths && hue === "rose" ? "blue" : hue];
      if (strengths) return { rest, strong: rest, stroke, marker: stroke, edge: false, dash };
      return { rest, strong, stroke, marker, edge: false, dash };
    }
    return j > 0 ? GREY : series.length > 1 ? INK_FIRST : INK;
  });
}

const groupDigits = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 2 });

/** The top of a bar chart's scale: the value rounded up to 1, 2 or 5 times a power of ten, so the tallest bar leaves air above it. */
function niceMax(max: number): number {
  if (!(max > 0)) return 1;
  const exp = Math.floor(Math.log10(max));
  for (let pow = exp - 1; pow <= exp + 1; pow++) {
    for (const m of [1, 2, 5]) {
      const top = Number((m * 10 ** pow).toPrecision(12));
      if (top >= max - 1e-9) return top;
    }
  }
  return max;
}

type Geometry = {
  width: number;
  height: number;
  left: number;
  plotW: number;
  plotH: number;
  /** The distance between two categories' centres. */
  slotW: number;
  /** The value at the baseline, and the value at the top of the plot. */
  lo: number;
  hi: number;
  top: number; // y of the top of the plot
  base: number; // y of the baseline
  y: (value: number) => number;
  cx: (index: number) => number; // x of a category's centre
  /** The category nearest an x inside the chart, or null outside the plot. */
  indexAt: (x: number) => number | null;
};
export type ChartGeometry = Geometry;

/** A category's stacked total: the sum of its non-negative values. */
const stackTotal = (series: ChartSeries[], i: number) => series.reduce((sum, s) => sum + Math.max(0, s.values[i] ?? 0), 0);

function layout(width: number, height: number, labels: string[], series: ChartSeries[], stacked: boolean, line: boolean, baseline: number, frame: Frame): Geometry {
  const n = labels.length;
  const peak = stacked ? Math.max(0, ...labels.map((_, i) => stackTotal(series, i))) : Math.max(0, ...series.flatMap((s) => s.values.slice(0, n)));
  const lo = line ? baseline : 0;
  /* A line's top is its peak, so it fills the plot; bars keep air above the tallest one. */
  const hi = line ? Math.max(peak + (peak - lo) * (frame.air ?? 0), lo + 1e-9) : niceMax(peak);
  const span = hi - lo;
  const plotW = width;
  const plotH = Math.max(0, height - frame.top - AXIS);
  const base = frame.top + plotH;
  /* A line runs from one inset to the other, so its two ends sit above the two end labels; bars stand in n equal slots. */
  const slotW = n > 0 ? (line ? (n > 1 ? (plotW - 2 * INSET) / (n - 1) : 0) : plotW / n) : 0;
  const cx = (i: number) => (line ? (n > 1 ? INSET + i * slotW : plotW / 2) : (i + 0.5) * slotW);
  const indexAt = (x: number) => {
    if (n === 0 || x < 0 || x > plotW) return null;
    const i = line ? (n > 1 ? Math.round((x - INSET) / slotW) : 0) : Math.floor(x / slotW);
    return Math.max(0, Math.min(n - 1, i));
  };
  return {
    width,
    height,
    left: 0,
    plotW,
    plotH,
    slotW,
    lo,
    hi,
    top: frame.top,
    base,
    y: (v) => base - ((Math.min(hi, Math.max(lo, v)) - lo) / span) * plotH,
    cx,
    indexAt,
  };
}

/** The large value over the plot. `pointed`: it is the category under the pointer or the keys, not the latest. `several`: the first of several series, not all there is. */
export type ChartFigureProps = { value: string; /** The first series' name, when there are several. */ of?: string; at: string; pointed: boolean; several: boolean };

function PressFigure({ value, of, at }: ChartFigureProps) {
  return (
    <p aria-hidden="true" className="flex flex-wrap items-baseline gap-x-2 in-[[data-material=matte]]:@container">
      <span className="text-figure-lg in-[[data-material=matte]]:text-[length:var(--matte-figure-size)]! in-[[data-material=matte]]:leading-[1.1]! tabular-nums text-fg">{value}</span>
      <span className="text-small text-fg-subtle">
        {of && <span className="hidden in-[[data-material=matte]]:inline">{of}, </span>}
        {at}
      </span>
    </p>
  );
}

/** The container's width, measured before paint and kept current. 0 until the first measure. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    /* The laid-out width: inside a scaled preview or a dialog growing in, the box on screen is another size. */
    const read = () => setWidth(Math.floor(parseFloat(getComputedStyle(el).width) || 0));
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/* ----------------------------------------------------------------- the shared chart */

type Kind = "bar" | "line" | "stack";

function ChartCore({
  kind,
  label,
  labels,
  series,
  format,
  baseline = 0,
  className = "",
}: ChartBaseProps & { kind: Kind; baseline?: number }) {
  const fmt = format ?? groupDigits;
  const n = labels.length;
  const stacked = kind === "stack";
  const many = series.length > 1;
  const height = HEIGHT;
  const material = useMaterial();
  /* How many hues a stack hands out: five, and Flat's eight (v1.18). */
  const slots = byWorld(material, { press: 5, flat: 8, matte: 5 });
  const paint = useMemo(() => paints(series, material === "rack" || material === "plain" || material === "matte", stacked, slots, material === "plain"), [series, material, stacked, slots]);
  /* Series pinned to a hue are named by the Legend that pinned them, so the chart draws no legend of its own. */
  const named = series.some((s) => s.hue);
  const body: World = byWorld<World>(material, { press: "press", flat: "flat", device: "device", rack: "rack", heat: "heat", plain: "plain", matte: "matte" });
  const [boxRef, width] = useWidth();
  const g = useMemo(() => layout(width, height, labels, series, stacked, kind === "line", baseline, FRAME[body]), [width, height, labels, series, stacked, kind, baseline, body]);
  const value = (s: ChartSeries, i: number) => s.values[i] ?? 0;

  /* Which category is active: a hovered one, else a focused one, else a pinned one (a tap). */
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [ring, setRing] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const active = dismissed ? null : (hover ?? focus ?? pinned);
  useEffect(() => setDismissed(false), [hover, focus, pinned]);

  /* The latest category is the current one: the dot a line ends in, and the full bar of a single series. */
  const current = kind === "line" ? n - 1 : many || stacked ? null : n - 1;
  const emphasis = active ?? current;

  const [tabStop, setTabStop] = useState<number | null>(null);
  const stop = Math.min(tabStop ?? (current ?? n - 1), n - 1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const plotGroup = useRef<HTMLDivElement>(null);

  /* A tap pins the tooltip; the next touch anywhere else clears it. */
  useEffect(() => {
    if (pinned === null) return;
    const away = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setPinned(null);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [pinned]);

  /* The category under a pointer, or null outside the plot. */
  const indexAt = (clientX: number) => {
    const box = boxRef.current?.getBoundingClientRect();
    return box ? g.indexAt(clientX - box.left) : null;
  };

  const move = (i: number) => {
    const next = Math.max(0, Math.min(n - 1, i));
    buttons.current[next]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = buttons.current.findIndex((b) => b === document.activeElement);
    if (i < 0) return;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to !== null) {
      e.preventDefault();
      move(to);
    } else if (e.key === "Escape" && active !== null) {
      setDismissed(true);
    }
  };

  const itemLabel = (i: number) =>
    `${labels[i]}: ` +
    (many ? series.map((s) => `${s.name} ${fmt(value(s, i))}`).join(", ") : fmt(value(series[0]!, i))) +
    (stacked && many ? `, total ${fmt(stackTotal(series, i))}` : "");

  const text = useMemo(() => {
    const part = (s: ChartSeries) => {
      const v = s.values.slice(0, n);
      return `from ${fmt(v[0] ?? 0)} to ${fmt(v[n - 1] ?? 0)}, peak ${fmt(Math.max(0, ...v))}`;
    };
    if (stacked) {
      const totals = labels.map((_, i) => stackTotal(series, i));
      return `${label}: total from ${fmt(totals[0] ?? 0)} to ${fmt(totals[n - 1] ?? 0)}, peak ${fmt(Math.max(0, ...totals))}; ${series.map((s) => s.name).join(", ")}`;
    }
    return `${label}: ` + (many ? series.map((s) => `${s.name} ${part(s)}`).join("; ") : part(series[0]!));
  }, [label, labels, series, n, many, fmt, stacked]);

  /* The tooltip sits above the tallest mark of the active column. */
  const tipTop = active === null ? 0 : stacked ? g.y(stackTotal(series, active)) : Math.min(...series.map((s) => g.y(value(s, active))));
  const tipCx = active === null ? 0 : g.cx(active);

  const enter = useTransition("responsive");
  /* In Matte the large value already answers for one series, so only several get a label, the shared one. */
  const tip = byWorld(body, { press: { one: true, look: TIP }, matte: { one: false, look: CHIP } });
  const empty = n === 0 || series.length === 0;
  const bars = kind === "bar" ? barMarks(g, series, paint, n, emphasis) : null;
  const Body = byWorld(body, { press: PressBody, flat: ChartFlatBody, device: ChartDeviceBody, rack: ChartRackBody, heat: ChartHeatBody, plain: ChartPlainBody, matte: ChartMatteBody });
  const Figure = byWorld(body, { press: PressFigure, device: ChartDeviceFigure });
  const marks = bars ? (
    <BarRects bars={bars.bars} ring={ring !== null ? bars.ringOf(ring) : null} enter={enter} />
  ) : kind === "stack" ? (
    <Rails g={g} series={series} paint={paint} n={n} emphasis={emphasis} ring={ring} enter={enter} />
  ) : (
    <Lines g={g} series={series} paint={paint} n={n} emphasis={emphasis} ring={ring} enter={enter} />
  );

  /* The large value: the latest, or the one under the pointer or focus, with its category in grey beside it. */
  const shown = n > 0 ? (active ?? n - 1) : null;
  const large = shown === null || series.length === 0 ? null : stacked ? stackTotal(series, shown) : value(series[0]!, shown);

  return (
    <div data-chart={kind} data-body={body} className={"w-full min-w-0 " + className}>
      <div className={"grid gap-1 " + (body === "device" && !many ? "-mb-2" : "mb-4")}>
        <span className={body === "device" ? "text-body text-fg-muted" : "text-small text-fg-subtle"}>{label}</span>
        {large !== null && <Figure value={fmt(large)} at={labels[shown!]!} of={many && !stacked ? series[0]!.name : undefined} pointed={active !== null} several={many && !stacked} />}
      </div>
      {many && !named && <Legend series={series} kind={kind} paint={paint} />}
      <div ref={boxRef} className="relative isolate w-full" style={{ height }}>
        {width > 0 && !empty && (
          <>
            <Body
              kind={kind}
              width={width}
              height={height}
              text={text}
              g={g}
              labels={labels}
              fmt={fmt}
              marks={marks}
              bars={bars ? bars.bars : []}
              traces={kind === "line" ? lineTraces(g, series, paint, n) : []}
              columns={kind === "stack" ? stackColumns(g, series, paint, n) : []}
              ring={ring === null ? null : bars ? bars.ringOf(ring) : focusBox(kind === "stack" ? "stack" : "line", g, series, ring)}
              band={kind !== "line" && many && active !== null ? { x: g.left + active * g.slotW, y: g.top, width: g.slotW, height: g.plotH } : null}
              reading={
                kind === "stack"
                  ? active !== null
                    ? fmt(stackTotal(series, active))
                    : null
                  : !many && emphasis !== null
                    ? fmt(value(series[0]!, emphasis))
                    : null
              }
              emphasis={emphasis}
              active={active}
             
              enter={enter}
            />

            {/* One layer takes the pointer, so the target is the whole plot and not a 20px column. Columns on a phone
                are narrower than a finger, so a touch scrubs: the mark under the finger is the pinned one. */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 touch-pan-y select-none in-[[data-material=device]]:cursor-crosshair"
              style={{ left: g.left }}
              onPointerMove={(e) => {
                const i = indexAt(e.clientX);
                if (e.pointerType === "touch") {
                  if (e.buttons) setPinned(i);
                } else setHover(i);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== "touch") setHover(null);
              }}
              onPointerDown={(e) => {
                if (e.pointerType !== "touch") return;
                const i = indexAt(e.clientX);
                setPinned((p) => (p === i ? null : i));
              }}
            />

            {/* Keyboard and screen readers get one hidden button per category: a stop for the arrow keys, named by its values. */}
            <div ref={plotGroup} role="group" aria-label={`${label}, values`} onKeyDown={onKeyDown}>
              {labels.map((_, i) => (
                <button
                  key={i}
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  type="button"
                  tabIndex={i === stop ? 0 : -1}
                  aria-label={itemLabel(i)}
                  className="sr-only"
                  onFocus={(e) => {
                    setFocus(i);
                    setTabStop(i);
                    setRing(e.currentTarget.matches(":focus-visible") ? i : null);
                  }}
                  onBlur={() => {
                    setFocus((f) => (f === i ? null : f));
                    setRing((r) => (r === i ? null : r));
                  }}
                />
              ))}
            </div>

            <AnimatePresence>
              {/* The one line or row of bars of Press and Device answers in the large value above, so it says nothing twice. */}
              {active !== null && ((tip.one && body !== "press" && body !== "device") || many) && (
                <Tip look={tip.look} key="tip" cx={tipCx} markTop={tipTop} height={height} width={width}>
                  <TipContent
                    label={labels[active]!}
                    series={series}
                    many={many}
                    value={(s) => fmt(value(s, active))}
                    total={stacked && many ? fmt(stackTotal(series, active)) : undefined}
                  />
                </Tip>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {/* A table will not shrink to sr-only's 1px, so a wrapper clips it; otherwise a long one widens a phone's page. */}
      <div className="sr-only">
        <table className="[&_th]:font-normal">
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Label</th>
              {series.map((s) => (
                <th key={s.name} scope="col">
                  {s.name}
                </th>
              ))}
              {stacked && many && <th scope="col">Total</th>}
            </tr>
          </thead>
          <tbody>
            {labels.map((l, i) => (
              <tr key={i}>
                <th scope="row">{l}</th>
                {series.map((s) => (
                  <td key={s.name}>{fmt(value(s, i))}</td>
                ))}
                {stacked && many && <td>{fmt(stackTotal(series, i))}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- the baseline and its two ends */

/**
 * The only line a chart draws, and the axis: the baseline across the plot and the first and last label under its two
 * ends. There are no gridlines and no value axis. A body passes its own tones for the line and the words.
 */
export function ChartAxis({ g, labels, lineClass = "stroke-line-strong", textClass = "fill-fg-subtle", font = "" }: { g: Geometry; labels: string[]; lineClass?: string; textClass?: string; font?: string }) {
  const n = labels.length;
  const y = Math.round(g.base) + 0.5;
  const first = labels[0];
  const last = n > 1 ? labels[n - 1] : undefined;
  return (
    <g aria-hidden="true">
      <line x1={0} x2={g.width} y1={y} y2={y} strokeWidth={1} shapeRendering="crispEdges" className={lineClass} />
      <g className={textClass + " text-caption font-normal tabular-nums " + font}>
        {first !== undefined && (
          <text x={0} y={g.base + 20} textAnchor="start">
            {first}
          </text>
        )}
        {last !== undefined && (
          <text x={g.width} y={g.base + 20} textAnchor="end">
            {last}
          </text>
        )}
      </g>
    </g>
  );
}

/* ----------------------------------------------------------------- bars */

type MarksProps = {
  g: Geometry;
  series: ChartSeries[];
  paint: Paint[];
  n: number;
  emphasis: number | null;
  ring: number | null;
  enter: ReturnType<typeof useTransition>;
};

/** One bar as every body draws it: where it stands, how it is painted and what it says. */
export type ChartBar = {
  key: string;
  /** Its category and its series, by index. */
  index: number;
  series: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** The fill class for its state: the series' rest paint, or its strong one on the emphasised category. */
  fill: string;
  /** A 1px edge, for a third series too faint to stand alone. */
  edge: boolean;
  /** The emphasised category of a single series: the current, hovered or focused one. */
  strong: boolean;
  /** The series carries a data hue. */
  hue: boolean;
};
type Box = { x: number; y: number; width: number; height: number };

/** A series' line as Device traces it: one point per category, and how it is painted. */
export type ChartTrace = {
  key: string;
  series: number;
  points: { x: number; y: number }[];
  /** The values behind the points, for a body that names one. */
  values: number[];
  /** The series' rest fill class, used when it carries a data hue. */
  fill: string;
  hue: boolean;
  /** The series is told apart by a dash as well as its color (WCAG 1.4.1). */
  dashed: boolean;
  /** The line's color and its marker's, as CSS colors, and its dash pattern when it has one (a body that draws a line itself). */
  stroke: string;
  marker: string;
  dash?: string;
};

/** One category of a stacked chart as Device lights it: its centre, and its parts from the baseline up. */
export type ChartColumn = {
  index: number;
  x: number;
  parts: { key: string; series: number; /** The part's height in px at the chart's scale. */ height: number; fill: string }[];
};

/** What a body draws (proposals/worlds.md, Bodies): the contract's resolved state for a chart. */
export type ChartBodyProps = {
  kind: "bar" | "line" | "stack";
  width: number;
  height: number;
  /** The image's summary, for the svg's aria-label. */
  text: string;
  g: ChartGeometry;
  labels: string[];
  fmt: (v: number) => string;
  /** The marks as Press and Flat draw them: the bars, the lines or the stacked rails, with their own focus ring. */
  marks: ReactNode;
  /** The same marks as data, for a body that draws them itself (Device): one of these is filled, by kind. */
  bars: ChartBar[];
  traces: ChartTrace[];
  columns: ChartColumn[];
  /** The focus ring's box, while a category has keyboard focus. */
  ring: Box | null;
  /** The faint band behind the active category, when there are several series. */
  band: Box | null;
  /** What the readout says: a single series' emphasised value, or the active stack's total; null when there is nothing to say. */
  reading: string | null;
  /** The emphasised category (the current, hovered or focused one), and the active one (hovered, focused or pinned). */
  emphasis: number | null;
  active: number | null;
  enter: ReturnType<typeof useTransition>;
};

/** Every bar's box and paint, and the focus ring's box for a category. */
function barMarks(g: Geometry, series: ChartSeries[], paint: Paint[], n: number, emphasis: number | null) {
  const k = series.length;
  const gap = 2;
  const group = k === 1 ? Math.min(MAX_BAR, Math.floor(g.slotW * 0.6)) : Math.min(k * MAX_BAR + gap * (k - 1), Math.floor(g.slotW * 0.7));
  const bw = Math.max(2, Math.floor((group - gap * (k - 1)) / k));
  const span = bw * k + gap * (k - 1);
  const baseline = g.y(0);
  const bars: ChartBar[] = [];
  for (let i = 0; i < n; i++) {
    const x0 = g.left + i * g.slotW + (g.slotW - span) / 2;
    series.forEach((s, j) => {
      const v = s.values[i] ?? 0;
      const h = v > 0 ? Math.max(2, baseline - g.y(v)) : 0;
      if (h === 0) return;
      /* One series rests (fg 55% or the hue's mark tone) and the emphasised bar is strong. Several series keep their own paint. */
      const p = paint[j]!;
      const strong = k === 1 && emphasis === i;
      bars.push({
        key: `${s.name}-${i}`,
        index: i,
        series: j,
        x: x0 + j * (bw + gap),
        y: baseline - h,
        width: bw,
        height: h,
        fill: strong ? p.strong : p.rest,
        edge: p.edge,
        strong,
        hue: p.rest.startsWith("fill-data-"),
      });
    });
  }
  const ringOf = (i: number): Box => {
    const top = Math.min(...series.map((s) => g.y(s.values[i] ?? 0)));
    return { x: g.left + i * g.slotW + (g.slotW - span) / 2 - 4, y: top - 4, width: span + 8, height: baseline - top + 8 };
  };
  return { bars, ringOf };
}

/** Each series' points, for a body that traces the line itself. */
function lineTraces(g: Geometry, series: ChartSeries[], paint: Paint[], n: number): ChartTrace[] {
  return series.map((s, j) => ({
    key: s.name,
    series: j,
    points: Array.from({ length: n }, (_, i) => ({ x: g.cx(i), y: g.y(s.values[i] ?? 0) })),
    values: s.values,
    fill: paint[j]!.rest,
    hue: paint[j]!.rest.startsWith("fill-data-"),
    dashed: Boolean(paint[j]!.dash),
    stroke: paint[j]!.stroke,
    marker: paint[j]!.marker,
    dash: paint[j]!.dash?.line,
  }));
}

/** Each category's parts from the baseline up, at the scale the rails use. */
function stackColumns(g: Geometry, series: ChartSeries[], paint: Paint[], n: number): ChartColumn[] {
  const scale = g.plotH / Math.max(1e-9, g.hi - g.lo);
  return Array.from({ length: n }, (_, i) => ({
    index: i,
    x: g.cx(i),
    parts: series
      .map((s, j) => ({ key: `${s.name}-${i}`, series: j, height: Math.max(0, s.values[i] ?? 0) * scale, fill: paint[j]!.rest }))
      .filter((p) => p.height > 0),
  }));
}

/** The focus ring's box for a category of a line or a stacked chart, as Lines and Rails place their own. */
function focusBox(kind: "line" | "stack", g: Geometry, series: ChartSeries[], i: number): Box {
  if (kind === "stack") {
    const bw = Math.max(2, Math.min(MAX_RAIL, Math.floor(g.slotW * 0.5)));
    const top = g.y(stackTotal(series, i));
    return { x: Math.round(g.left + i * g.slotW + (g.slotW - bw) / 2) - 4, y: top - 4, width: bw + 8, height: g.y(0) - top + 8 };
  }
  const ys = series.map((s) => g.y(s.values[i] ?? 0));
  return { x: g.cx(i) - 8, y: Math.min(...ys) - 8, width: 16, height: Math.max(...ys) - Math.min(...ys) + 16 };
}

/** The bars as Press and Flat draw them: the series' paint, growing from the baseline on the responsive tier, and the focus ring. */
function BarRects({ bars, ring, enter }: Pick<ChartBodyProps, "bars" | "ring" | "enter">) {
  return (
    <g aria-hidden="true">
      {bars.map((b) => (
        <motion.rect
          key={b.key}
          x={b.x}
          y={b.y}
          width={b.width}
          height={b.height}
          initial={false}
          animate={{ scaleY: 1, transition: enter }}
          style={{ originX: 0.5, originY: 1 }}
          strokeWidth={1}
          className={"transition-[fill] duration-(--dur-instant) ease-matter " + b.fill + (b.edge ? " " + EDGE : " stroke-transparent")}
        />
      ))}
      {ring && <rect {...ring} fill="none" strokeWidth={2} className="stroke-focus" />}
    </g>
  );
}

/** Where a line stands at `x`, or far below it past the line's ends. */
function lineAt(points: { x: number; y: number }[], x: number): number {
  const i = points.findIndex((p) => p.x >= x);
  if (i < 1) return Infinity;
  const [a, b] = [points[i - 1]!, points[i]!];
  return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
}

/** Press: the marks stand on the page over one baseline, with no frame. A single line names its highest point, and the
    category under the hand gets a thin guide down to the baseline; the large value above is what answers it. */
function PressBody({ width, height, text, g, labels, marks, band, traces, fmt, active }: ChartBodyProps) {
  const points = traces.length === 1 ? traces[0]!.points : [];
  const peak = points.length > 1 ? points.reduce((best, p, i) => (p.y < points[best]!.y ? i : best), 0) : null;
  const top = peak === null ? null : points[peak]!;
  const under = active === null ? null : points[active];
  /* The word sits after its point, or before it where it would run off the end. Where the line stays level there and would
     run through the word, it sits over the point. */
  const before = top !== null && top.x > width - 56;
  const level = top !== null && [10, 20, 30, 40].some((d) => lineAt(points, top.x + (before ? -d : d)) < top.y + 8);
  const at = top && (level ? { x: Math.min(Math.max(top.x, 20), width - 20), y: top.y - 10, textAnchor: "middle" as const } : { x: top.x + (before ? -10 : 10), y: top.y + 5, textAnchor: before ? ("end" as const) : ("start" as const) });
  return (
    <svg width={width} height={height} role="img" aria-label={text} className="block overflow-visible">
      <ChartAxis g={g} labels={labels} />
      {band && <rect {...band} className="fill-[color-mix(in_oklab,var(--fg)_4%,transparent)]" />}
      {under && <line x1={under.x} x2={under.x} y1={Math.min(under.y + 8, g.base)} y2={g.base} strokeWidth={1} className="stroke-line-strong" />}
      {marks}
      {at && (
        <text aria-hidden="true" {...at} className="fill-fg-subtle text-caption tabular-nums">
          {fmt(traces[0]!.values[peak!] ?? 0)}
        </text>
      )}
    </svg>
  );
}

/* ----------------------------------------------------------------- stacked rails */

/**
 * One stacked rail per category, the first series at the bottom. Each segment keeps the control radius (set in CSS,
 * so the Customize radius and the registry's renamed token both reach it) and 2px of air from the next. A segment too
 * short to draw keeps 2px, taken from the air, so a tiny part still shows; a part of zero draws nothing.
 */
function Rails({ g, series, paint, n, emphasis, ring, enter }: MarksProps) {
  const bw = Math.max(2, Math.min(MAX_RAIL, Math.floor(g.slotW * 0.5)));
  const baseline = g.y(0);
  const scale = g.plotH / Math.max(1e-9, g.hi - g.lo);
  return (
    <g aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const x = Math.round(g.left + i * g.slotW + (g.slotW - bw) / 2);
        let y = baseline;
        const parts = series
          .map((s, j) => ({ j, v: Math.max(0, s.values[i] ?? 0) }))
          .filter((p) => p.v > 0)
          .map((p, k, all) => {
            const h = Math.max(2, p.v * scale - (k < all.length - 1 ? RAIL_GAP : 0));
            const top = y - h;
            y = top - (k < all.length - 1 ? RAIL_GAP : 0);
            return { ...p, top, h };
          });
        if (!parts.length) return null;
        return (
          <motion.g
            key={i}
            initial={false}
            animate={{ scaleY: 1, transition: enter }}
            style={{ originX: 0.5, originY: 1 }}
          >
            {parts.map((p) => {
              const fill = emphasis === i ? paint[p.j]!.strong : paint[p.j]!.rest;
              return (
                <rect
                  key={series[p.j]!.name}
                  x={x}
                  y={p.top}
                  width={bw}
                  height={p.h}
                  style={{ rx: `min(var(--radius-control), ${bw / 2}px)` } as CSSProperties}
                  className={"transition-[fill] duration-(--dur-instant) ease-matter " + fill}
                />
              );
            })}
          </motion.g>
        );
      })}
      {ring !== null && (
        <rect
          x={Math.round(g.left + ring * g.slotW + (g.slotW - bw) / 2) - 4}
          y={g.y(stackTotal(series, ring)) - 4}
          width={bw + 8}
          height={baseline - g.y(stackTotal(series, ring)) + 8}
          fill="none"
          strokeWidth={2}
          className="stroke-focus"
        />
      )}
    </g>
  );
}

/* ----------------------------------------------------------------- lines */

function Lines({ g, series, paint, n, emphasis, ring, enter }: MarksProps) {
  return (
    <g aria-hidden="true">
      <motion.g initial={false} animate={{ opacity: 1, transition: enter }}>
        {series.map((s, j) => (
          <path
            key={s.name}
            d={Array.from({ length: n }, (_, i) => `${i === 0 ? "M" : "L"}${g.cx(i)} ${g.y(s.values[i] ?? 0)}`).join(" ")}
            fill="none"
            stroke={paint[j]!.stroke}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray={paint[j]!.dash?.line}
          />
        ))}
      </motion.g>
      {emphasis !== null &&
        series.map((s, j) => (
          <circle key={s.name} cx={g.cx(emphasis)} cy={g.y(s.values[emphasis] ?? 0)} r={4} fill={paint[j]!.marker} stroke="none" />
        ))}
      {ring !== null &&
        series.map((s) => (
          <circle key={s.name} cx={g.cx(ring)} cy={g.y(s.values[ring] ?? 0)} r={8} fill="none" strokeWidth={2} className="stroke-focus" />
        ))}
    </g>
  );
}

/* ----------------------------------------------------------------- legend */

function Swatch({ kind, paint }: { kind: Kind; paint: Paint }) {
  return (
    <svg width={16} height={8} aria-hidden="true" className="shrink-0" focusable="false">
      {kind === "stack" ? (
        <rect x={2} y={2} width={12} height={4} style={{ rx: "min(var(--radius-control), 2px)" } as CSSProperties} className={paint.rest} />
      ) : kind === "bar" ? (
        <rect x={4} y={0} width={8} height={8} strokeWidth={1} className={paint.rest + (paint.edge ? " " + EDGE : " stroke-transparent")} />
      ) : (
        <line x1={0} x2={16} y1={4} y2={4} stroke={paint.stroke} strokeWidth={2} strokeDasharray={paint.dash?.swatch} />
      )}
    </svg>
  );
}

function Legend({ series, kind, paint }: { series: ChartSeries[]; kind: Kind; paint: Paint[] }) {
  return (
    <ul className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-small text-fg-muted">
      {series.map((s, j) => (
        <li key={s.name} className="flex items-center gap-2">
          <Swatch kind={kind} paint={paint[j]!} />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

/* ----------------------------------------------------------------- tooltip */

const TIP = "rounded-control bg-surface-3 px-2 py-1.5 text-small whitespace-nowrap text-fg shadow-tooltip inset-shadow-highlight";

function Tip({ cx, markTop, height, width, look, children }: { cx: number; markTop: number; height: number; width: number; look: string; children: ReactNode }) {
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const measure = useCallback(() => setW(ref.current?.offsetWidth ?? 0), []);
  useLayoutEffect(measure);
  const half = w / 2;
  const left = Math.max(half, Math.min(width - half, cx));
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-10 -translate-x-1/2"
      style={{ left, bottom: height - markTop + 8 }}
    >
      <motion.div
        ref={ref}
        className={"origin-bottom " + look}
        initial={{ opacity: 0, scale: 0.98, y: travel / 4 }}
        animate={{ opacity: 1, scale: 1, y: 0, transition: enter }}
        exit={{ opacity: 0, scale: 0.98, transition: exit }}
      >
        {children}
      </motion.div>
    </div>
  );
}

function TipContent({
  label,
  series,
  many,
  value,
  total,
}: {
  label: string;
  series: ChartSeries[];
  many: boolean;
  value: (s: ChartSeries) => string;
  /** A stacked column's total, under its parts. */
  total?: string;
}) {
  if (!many) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-fg-muted">{label}</span>
        <span className="text-caption font-normal tabular-nums">{value(series[0]!)}</span>
      </div>
    );
  }
  return (
    <div className="grid gap-1">
      <span className="text-fg-muted">{label}</span>
      {series.map((s) => (
        <div key={s.name} className="flex items-center justify-between gap-4">
          <span className="text-fg-muted">{s.name}</span>
          <span className="text-caption font-normal tabular-nums">{value(s)}</span>
        </div>
      ))}
      {total !== undefined && (
        <div className="flex items-center justify-between gap-4 border-t border-line in-[[data-material=flat],[data-material=matte]]:border-transparent pt-1">
          <span className="text-fg-muted">Total</span>
          <span className="text-caption font-normal tabular-nums">{total}</span>
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- public charts */

/** The line chart: the latest value written large above the line, which ends in a dot at it. One series is the data colour, a second grey, and the baseline names its two ends. */
export function Chart(props: ChartProps) {
  return <ChartCore kind="line" {...props} />;
}

/** Bars along a baseline, one column per category, the latest the full-strength bar. One series is the data colour, a second grey. */
export function BarChart(props: BarChartProps) {
  return <ChartCore kind="bar" {...props} />;
}

/** The parts of each category as one thin stacked rail, a data hue per series, with the total written large above and in the tooltip. */
export function StackedBarChart(props: StackedBarChartProps) {
  return <ChartCore kind="stack" {...props} />;
}

/* ----------------------------------------------------------------- Meter */

export type MeterProps = {
  /** What is measured, at the start of the row: "Storage". It names the meter for assistive tech. */
  label: string;
  /** The value, from 0 to max. */
  value: number;
  /** The value that fills the rail. */
  max?: number;
  /** The reading at the end of the row, in tabular figures: "42 of 100 GB". Defaults to the percentage. */
  valueText?: string;
  /** Fills the rail with one of the data hues instead of the foreground, when the color says which thing this is (R7). `sky`, `bubblegum` and `sun` are Flat's slots six to eight; elsewhere its teal, rose and amber. */
  hue?: ChartHue;
  /** A value to aim for or stay under, such as a budget. A 2px tick crosses the rail there, in fg-subtle, and screen readers hear it after the reading. */
  target?: number;
  /** How the target is said: "Budget 80 GB". Defaults to "target" and the percentage. */
  targetText?: string;
  /** Splits the rail into this many equal steps with 2px of air between them, for a count of a few, such as 7 of 10 checks. Filled steps take the fill, the rest the track. */
  steps?: number;
  /** Full is good news, as with free shipping or a goal met: Matte gives no close-to-limit or full warning. */
  goal?: boolean;
  /** Extra classes for the row, such as a width. */
  className?: string;
};

const METER_FILL: Record<ChartHue, string> = {
  blue: "bg-data-blue",
  amber: "bg-data-amber",
  teal: "bg-data-teal",
  violet: "bg-data-violet",
  rose: "bg-data-rose",
  sky: "bg-data-sky",
  bubblegum: "bg-data-bubblegum",
  sun: "bg-data-sun",
};

const TRACK = "bg-[color-mix(in_oklab,var(--fg)_12%,transparent)] in-[[data-material=flat],[data-material=matte]]:bg-slot";
/** Device cuts the rail into the body: a groove with the ink lying in it. */
const GROOVE = " in-[[data-material=device]]:h-1.5 in-[[data-material=device]]:bg-slot in-[[data-material=device]]:shadow-(--slot-shade) forced-colors:in-[[data-material=device]]:border";

/** A world's own rail: the classes of its track, its fill and the end of the fill, and of the cells when it is split into steps. */
type MeterRail = { track: string; fill: string; end: string; cells: string; cell: string; full: string };

/** A thin rail for one value against a limit, with an optional target tick or steps. Static, never the accent. */
export function Meter({ label, value, max = 100, valueText, hue, target, targetText, steps, goal = false, className = "" }: MeterProps) {
  const id = useId();
  const share = (v: number) => (max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0);
  const percent = share(value);
  /* Matte says when a limit is close. Steps are a count of things done, where the last one is good news. */
  const warns = byWorld(useMaterial(), { press: false, matte: true }) && !goal && !(steps && steps > 1);
  const limit = warns ? limitOf(value, max) : null;
  const left = warns ? limitWords(value, max) : null;
  const reading = (valueText ?? `${Math.round(percent)}%`) + (left ? `, ${left}` : "");
  /* Device takes no hue: the rail's label says what it measures. */
  const hued = byWorld(useMaterial(), { press: true, device: false });
  const fill = limit ? LIMIT_FILL[limit] : hue && hued ? METER_FILL[hue] : "bg-fg";
  const rail = byWorld<MeterRail | null>(useMaterial(), { press: null, rack: meterRackRail });
  const count = steps && steps > 1 ? Math.round(steps) : 0;
  const filled = Math.round((percent / 100) * count);
  const aim = target === undefined ? null : share(target);
  const spoken = aim === null ? reading : `${reading}, ${targetText ?? `target ${Math.round(aim)}%`}`;

  /* Fun mode (motion/fun.tsx): the fill grows in from the start and springs to each new value, the reading counts with
     it, and the target tick pops as the fill passes it. Moving, the fill slides (a transform, so its rounded end never
     squashes); still, it is the plain fill below. Off, none of this runs. */
  const fun = useFun();
  const grow = useFunValue(percent, { count: valueText ? value : percent });
  const slide = useTransform(grow.value, (r) => `${r - 100}%`);
  const tick = useRef<HTMLSpanElement>(null);
  const passed = useRef(percent);
  useMotionValueEvent(grow.value, "change", (r) => {
    const el = tick.current;
    if (fun && el && aim !== null && passed.current < aim && r >= aim) {
      animate(el, { scale: [1.8, 1] }, fun.pop).then(() => void (el.style.transform = ""));
    }
    passed.current = r;
  });
  const segments = useRef<(HTMLDivElement | null)[]>([]);
  useLayoutEffect(() => {
    if (!fun || !count) return;
    /* Steps light in turn on arrival, each popping into place. */
    const runs = segments.current.slice(0, filled).map((el, i) => {
      if (!el) return null;
      return animate(el, { opacity: [0, 1], scale: [0.3, 1] }, { ...fun.pop, delay: i * fun.wave * 6 });
    });
    Promise.all(runs).then(() => segments.current.forEach((el) => el && Object.assign(el.style, { opacity: "", transform: "" })));
    return () => runs.forEach((r) => r?.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the arrival plays on mount only
  }, []);
  const shownReading = fun && !count ? (valueText ? countText(valueText, value, grow.shown) : `${Math.round(grow.shown)}%`) + (left ? `, ${left}` : "") : reading;

  return (
    <div data-plot="" className={"grid gap-2 " + className}>
      <div className="flex items-baseline justify-between gap-4">
        <span id={id} className="text-small text-fg">
          {label}
        </span>
        <span className="text-caption font-normal tabular-nums text-fg-subtle">{shownReading}</span>
      </div>
      <div className="relative">
        <div
          role="meter"
          aria-labelledby={id}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={spoken}
          data-body={rail ? "rack" : undefined}
          className={count ? (rail ? rail.cells : "flex h-1 gap-0.5 in-[[data-material=device]]:h-1.5") : rail ? rail.track : "h-1 overflow-hidden rounded-control " + TRACK + GROOVE}
        >
          {count ? (
            Array.from({ length: count }, (_, i) => (
              <div
                key={i}
                ref={(el) => {
                  segments.current[i] = el;
                }}
                className={rail ? (i < filled ? rail.full : rail.cell) : "h-full flex-1 rounded-control " + (i < filled ? fill : TRACK + " in-[[data-material=device]]:bg-slot in-[[data-material=device]]:shadow-(--slot-shade) forced-colors:in-[[data-material=device]]:border")}
              />
            ))
          ) : rail ? (
            <div className={rail.fill + (percent > 0 ? rail.end : "")} style={{ width: `${percent}%` }} />
          ) : grow.moving ? (
            <motion.div className={"h-full w-full rounded-control " + fill} style={{ x: slide }} />
          ) : (
            <div className={"h-full rounded-control " + fill} style={{ width: `${percent}%` }} />
          )}
        </div>
        {/* The target: a neutral tick taller than the rail, so it reads over the fill and the track alike. */}
        {aim !== null && (
          <span ref={tick} aria-hidden="true" className="absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-fg-subtle" style={{ left: `${aim}%` }} />
        )}
      </div>
    </div>
  );
}
