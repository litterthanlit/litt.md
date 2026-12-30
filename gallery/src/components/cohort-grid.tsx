/**
 * Cohort grid: retention by signup week as a real table. One row per cohort, one column per period since signup,
 * and in every cell the number itself, with a dot in front of it in one data hue's four steps (R7), so the eye
 * still finds where retention holds. The numbers are the point; the dots are the Heatmap's scale beside them.
 *
 * - Columns: the cohort's name (small, `--fg`, at the start), its size (caption, `--fg-subtle`, tabular, at the end,
 *   headed "Users"), then a cell per period: an 8px dot just before the value (caption at 400, `--fg`,
 *   tabular, end-aligned). Every number keeps the width of the grid's longest, so the dots line up in a column
 *   and the figures do too. Both inks pass 4.5:1, and no value is set quieter for being low: color is never the
 *   only signal.
 * - Color (components.md, Heatmap): zero is an empty dot at fg 8%. The four steps are the hue's mark tone over
 *   transparent at 30, 55, 80 and 100%. With no `hue`, the steps are the world's sequential ramp where it has one
 *   (Depth's pale blue to indigo) and teal's four mixes in every other world, as before. The default steps are
 *   the quartiles of the non-zero values, as in the Heatmap. A missing or `null` value (a cohort too young for that period) is an empty cell: no dot, no number,
 *   and "no data" for a screen reader. The legend under the table is "Less", the five levels, "More", hidden from
 *   screen readers because the numbers already say it.
 * - Average: `average` adds a last row in a <tfoot>, over a `--line-strong` hairline. For shares it is "All
 *   cohorts", the share of every user who has reached the period (the cohorts weighted by size), with the total
 *   size. For counts it is "Average cohort", the mean count of the cohorts that have reached the period, with the
 *   mean size, so it stays on the cells' scale and takes its dots from the same steps.
 * - Look: the Table's. A hairline box at the surface radius filled surface-1, rows on 1px `--line`, 44px rows,
 *   the header row at the caption size and the label weight in `--fg-subtle`, sentence case. Period cells are
 *   compact, about 64px. No hover: there is nothing to pick.
 * - Fit: the table keeps the width its content needs and scrolls sideways inside its own box, so the page never
 *   does. The cohort column is sticky at the start on the box's own surface, and a hairline appears at its end
 *   once the periods have scrolled under it. When there is something to scroll, the box becomes a focusable group
 *   named by the caption (the Table's choice: a group, so several grids on a page do not repeat a landmark), so
 *   the arrow keys scroll it. When there is not, it adds no tab stop.
 * - Semantics: a native <table> with an sr-only <caption> (the label), `th scope="col"` headers and a `th
 *   scope="row"` per cohort, so a screen reader announces "12 Oct, Week 3, 41%". The caption is hidden because the
 *   card or section around the grid names it with its own heading, and a visible caption would scroll with the
 *   table. No roving tabindex and no tooltip: every number is already on screen.
 * - Motion: none. Static, like the Meter and the Breakdown.
 */
import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode, type RefObject } from "react";
import { byWorld, useMaterial } from "@/motion";
import { CohortGridRackBody } from "@/worlds/rack/cohort-grid";
import { COHORT_HEAT } from "@/worlds/heat/cohort-grid";

/** The data hues, in their fixed order (R7): the five, then slots six to eight, Flat's own (elsewhere its teal, rose and amber). */
export type CohortHue = "blue" | "amber" | "teal" | "violet" | "rose" | "sky" | "bubblegum" | "sun";

/** One cohort: the people who signed up in one period, and how many of them were still active in each period after. */
export type Cohort = {
  /** When the cohort signed up, in a few characters: "12 Oct", "Aug 2026". It names the row and every value in it. */
  label: string;
  /** How many people the cohort started with. Shown in the size column, and the weight of the cohort in the average row. */
  size: number;
  /** One value per period since signup, the first period first: the share still active (0 to 100), or a count with `valueType="count"`. A period the cohort has not reached yet is `null`, or leave it off the end. */
  values: (number | null)[];
};

export type CohortGridProps = {
  /** The grid's name: "Retention by signup week". It is the table's hidden caption and names the scroll box. */
  label: string;
  /** The cohorts, oldest first, so the youngest (with the fewest periods) sit at the bottom and the grid reads as a triangle. */
  cohorts: Cohort[];
  /** One header per period column: ["Month 0", "Month 1"]. Leave it out and they are `periodLabel` and the period's number. */
  periods?: string[];
  /** The word before each period's number when `periods` is left out: "Month" gives "Month 0", "Month 1". */
  periodLabel?: string;
  /** The header of the first column, over the cohorts' names. */
  cohortLabel?: string;
  /** The header of the size column. */
  sizeLabel?: string;
  /** Whether the values are shares of the cohort (0 to 100, written "42%") or counts of people (written "1,240"). */
  valueType?: "percent" | "count";
  /** The one data hue the dots are made of. Pick it for what the grid is about and keep it the same for the same thing across a view. Leave it out for the world's sequential ramp: Depth's blue ramp, or teal's four steps in a world with no ramp. `sky`, `bubblegum` and `sun` are Flat's slots six to eight; elsewhere its teal, rose and amber. */
  hue?: CohortHue;
  /** Where each of the four dot levels starts, lowest first. Zero is always the empty dot, and a value under the first step is still the lightest level. The default is the quartiles of the non-zero values. */
  steps?: [number, number, number, number];
  /** Turns a value into the text in its cell: `(v) => v.toFixed(1) + "%"`. The default rounds a share to a whole percent and groups a count's thousands. */
  formatValue?: (value: number) => string;
  /** Adds a last row that sums up every cohort: "All cohorts" for shares (weighted by size), "Average cohort" for counts. */
  average?: boolean;
  /** Extra classes for the grid's outer box, such as a max width. */
  className?: string;
};

/** What a world's own grid gets: the rows, the written headers and values, and the scroll box's ref and semantics. */
export type CohortGridBodyProps = {
  captionId: string;
  label: string;
  rows: Cohort[];
  summary: Cohort | null;
  headers: string[];
  cohortLabel: string;
  sizeLabel: string;
  format: (value: number) => string;
  formatSize: (size: number) => string;
  /** Spread on the box that scrolls, so it is measured and focusable only when it has something to scroll. */
  box: HTMLAttributes<HTMLDivElement> & { ref: RefObject<HTMLDivElement | null> };
  className: string;
};

/* ----------------------------------------------------------------- tokens and helpers */

/** An empty dot: the foreground at 8%. */
const EMPTY = "bg-[color-mix(in_oklab,var(--fg)_8%,transparent)]";

/** The four steps of each hue as classes, 30, 55, 80 and 100% of the mark tone over transparent. Literal strings, so Tailwind sees them. */
const HUE: Record<CohortHue, readonly [string, string, string, string]> = {
  blue: [
    "bg-[color-mix(in_oklab,var(--data-blue)_30%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-blue)_55%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-blue)_80%,transparent)]",
    "bg-data-blue",
  ],
  amber: [
    "bg-[color-mix(in_oklab,var(--data-amber)_30%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-amber)_55%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-amber)_80%,transparent)]",
    "bg-data-amber",
  ],
  teal: [
    "bg-[color-mix(in_oklab,var(--data-teal)_30%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-teal)_55%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-teal)_80%,transparent)]",
    "bg-data-teal",
  ],
  violet: [
    "bg-[color-mix(in_oklab,var(--data-violet)_30%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-violet)_55%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-violet)_80%,transparent)]",
    "bg-data-violet",
  ],
  rose: [
    "bg-[color-mix(in_oklab,var(--data-rose)_30%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-rose)_55%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-rose)_80%,transparent)]",
    "bg-data-rose",
  ],
  sky: [
    "bg-[color-mix(in_oklab,var(--data-sky)_30%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-sky)_55%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-sky)_80%,transparent)]",
    "bg-data-sky",
  ],
  bubblegum: [
    "bg-[color-mix(in_oklab,var(--data-bubblegum)_30%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-bubblegum)_55%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-bubblegum)_80%,transparent)]",
    "bg-data-bubblegum",
  ],
  sun: [
    "bg-[color-mix(in_oklab,var(--data-sun)_30%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-sun)_55%,transparent)]",
    "bg-[color-mix(in_oklab,var(--data-sun)_80%,transparent)]",
    "bg-data-sun",
  ],
};

/** With no hue, under Depth and Matte: the world's sequential ramp (Depth's pale to deep blue, the Heatmap's). Every other world has none and draws teal's four steps. */
const RAMP = ["bg-[color:var(--data-seq-1)]", "bg-[color:var(--data-seq-2)]", "bg-[color:var(--data-seq-3)]", "bg-[color:var(--data-seq-4)]"] as const;

/** Device: the ink at four strengths over the empty dot, whatever hue is asked for. */
const DEVICE_INK = [
  "bg-[color-mix(in_oklab,var(--fg)_26%,transparent)]",
  "bg-[color-mix(in_oklab,var(--fg)_46%,transparent)]",
  "bg-[color-mix(in_oklab,var(--fg)_70%,transparent)]",
  "bg-fg",
] as const;

const groupDigits = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 0 });
const wholePercent = (n: number) => `${Math.round(n)}%`;
const isValue = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/** The value at a fraction of the sorted list, interpolating between neighbours. */
function quantile(sorted: number[], p: number) {
  if (sorted.length === 0) return 0;
  const at = (sorted.length - 1) * p;
  const lo = Math.floor(at);
  const hi = Math.ceil(at);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (at - lo);
}

/** The quartiles of the non-zero values: the level 1 start, then the first, second and third quartile. The Heatmap's scale. */
function quartileSteps(cohorts: Cohort[]): [number, number, number, number] {
  const values = cohorts.flatMap((c) => c.values).filter((v): v is number => isValue(v) && v > 0);
  if (values.length === 0) return [1, 2, 3, 4];
  const sorted = values.sort((a, b) => a - b);
  return [sorted[0]!, quantile(sorted, 0.25), quantile(sorted, 0.5), quantile(sorted, 0.75)];
}

/** 0 for an empty dot, then 1 to 4. A non-zero value under the first step is still level 1. */
function levelOf(value: number, steps: readonly number[]) {
  if (!(value > 0)) return 0;
  let level = 1;
  for (let k = 1; k < 4; k++) if (value >= steps[k]!) level = k + 1;
  return level;
}

/** The summary row: for shares, every user who reached the period (cohorts weighted by size); for counts, the mean cohort. */
function averageRow(cohorts: Cohort[], periods: number, valueType: "percent" | "count"): Cohort {
  const values = Array.from({ length: periods }, (_, p) => {
    const reached = cohorts.filter((c) => isValue(c.values[p]));
    if (reached.length === 0) return null;
    if (valueType === "count") return reached.reduce((s, c) => s + c.values[p]!, 0) / reached.length;
    const people = reached.reduce((s, c) => s + Math.max(0, c.size), 0);
    return people > 0 ? reached.reduce((s, c) => s + c.values[p]! * Math.max(0, c.size), 0) / people : null;
  });
  const total = cohorts.reduce((s, c) => s + Math.max(0, c.size), 0);
  return valueType === "count"
    ? { label: "Average cohort", size: cohorts.length ? total / cohorts.length : 0, values }
    : { label: "All cohorts", size: total, values };
}

/* ----------------------------------------------------------------- cells */

const headCell = "h-control-md border-b border-line in-[[data-material=flat],[data-material=matte]]:border-transparent px-3 py-3 align-middle text-caption whitespace-nowrap text-fg-subtle matter-legend";
const bodyCell = "h-control-md px-3 py-3 align-middle whitespace-nowrap";
/** The sticky cohort column: the box's own surface under it (under Device only once the periods scroll under it), and a hairline at its end once the periods scroll under it. */
const sticky =
  "sticky left-0 z-10 bg-surface-1 pl-4 in-[[data-material=plain]]:pl-0 text-left after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-line after:opacity-0 group-data-[scrolled=true]:after:opacity-100 in-[[data-material=device]]:group-data-[scrolled=false]:bg-transparent";
const figures = "text-caption font-normal tabular-nums";

/** Device: what a cell tells the grid when a pointer is on it, and how much its dot swells: most under the pointer,
    a little along its cohort's row and its period's column. */
type Swell = { scale: number; onPointerEnter: () => void };

function ValueCell({ value, fill, text, line, chars, shade, swell }: { value: number | null | undefined; fill: string; text: string; line: string; chars: number; shade?: { mix: number | null; cell: string }; swell?: Swell }) {
  if (!isValue(value)) {
    return (
      <td className={bodyCell + " " + line}>
        <span className="sr-only">no data</span>
      </td>
    );
  }
  if (shade) {
    return (
      <td
        data-mix={shade.mix ?? undefined}
        className={bodyCell + " " + line + " text-right " + figures + (shade.mix === null ? " text-fg-muted" : " text-fg " + shade.cell)}
        style={shade.mix === null ? undefined : { background: `color-mix(in oklab, var(--fg) ${shade.mix}%, var(--canvas))` }}
      >
        {text}
      </td>
    );
  }
  return (
    <td className={bodyCell + " " + line} onPointerEnter={swell?.onPointerEnter}>
      {/* The dot sits just before its number, and the number keeps the width of the grid's longest, so the dots line up too. */}
      <span className="flex items-center justify-end gap-2">
        <span aria-hidden="true" data-cohort-mark="" style={swell && swell.scale !== 1 ? { transform: `scale(${swell.scale})` } : undefined} className={"size-2 shrink-0 rounded-pill transition-transform duration-(--dur-instant) ease-matter " + fill} />
        <span className={figures + " text-right text-fg"} style={{ minWidth: `${chars}ch` }}>
          {text}
        </span>
      </span>
    </td>
  );
}

/* ----------------------------------------------------------------- the grid */

/** Retention by cohort as a table: a row per cohort, a cell per period with its number and a dot in one hue's four steps. Static. */
export function CohortGrid({
  label,
  cohorts,
  periods,
  periodLabel = "Week",
  cohortLabel = "Cohort",
  sizeLabel = "Users",
  valueType = "percent",
  hue,
  steps,
  formatValue,
  average = false,
  className = "",
}: CohortGridProps) {
  const captionId = useId();
  const region = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const fmt = formatValue ?? (valueType === "count" ? groupDigits : wholePercent);
  const count = Math.max(periods?.length ?? 0, ...cohorts.map((c) => c.values.length));
  const headers = Array.from({ length: count }, (_, p) => periods?.[p] ?? `${periodLabel} ${p}`);
  const scale = steps ?? quartileSteps(cohorts);
  /* The four steps: the hue's mixes, or with no hue the world's ramp (Flat's), else teal's as before. */
  const material = useMaterial();
  const edge = byWorld(material, { press: "", matte: " in-[[data-material=matte]]:shadow-(--matte-shadow)" });
  const ramp = byWorld(material, { press: HUE.teal, device: DEVICE_INK, flat: RAMP, plain: RAMP });
  /* Plain's steps are its four strengths of ink whatever hue is asked for: one grey mixed four ways falls under 3:1. */
  const fills = hue && byWorld(material, { press: true, device: false, plain: false }) ? HUE[hue] : ramp;
  const device = byWorld(material, { press: false, device: true });
  const [under, setUnder] = useState<{ row: string; p: number } | null>(null);
  const Body = byWorld<((props: CohortGridBodyProps) => ReactNode) | null>(material, { press: null, rack: CohortGridRackBody });
  const heat = byWorld<{ body: string; box: string; table: string; sticky: (scrolls: boolean) => string; line?: string; cell: string; mix: (t: number) => number; legend: string[] } | null>(material, { press: null, heat: COHORT_HEAT });
  const fillOf = (v: number) => {
    const level = levelOf(v, scale);
    return level === 0 ? EMPTY : fills[level - 1]!;
  };
  const summary = average && cohorts.length > 0 ? averageRow(cohorts, count, valueType) : null;
  /* The longest value as written, in tabular figures, so every number takes the same width and the dots form columns. */
  const chars = Math.max(
    1,
    ...[...cohorts, ...(summary ? [summary] : [])].flatMap((c) => c.values.filter(isValue).map((v) => fmt(v).length)),
  );

  /* Heat fills the cell by how much it holds, between the grid's own smallest and largest. A first column that is
     everyone says nothing by shade, so it stays plain. */
  const whole = valueType === "percent" && cohorts.every((c) => !isValue(c.values[0]) || c.values[0] === 100);
  const spread = cohorts.flatMap((c) => c.values.slice(whole ? 1 : 0)).filter((v): v is number => isValue(v) && v > 0);
  const low = Math.min(...spread);
  const high = Math.max(...spread);
  const shadeOf = (v: number | null | undefined, p: number) =>
    heat ? { cell: heat.cell, mix: !isValue(v) || v <= 0 || (whole && p === 0) ? null : heat.mix(high > low ? (Math.min(high, Math.max(low, v)) - low) / (high - low) : 1) } : undefined;

  // The box is focusable only while there is something to scroll, and the sticky column's edge shows once it has scrolled.
  useEffect(() => {
    const el = region.current;
    if (!el) return;
    const measure = () => {
      setScrolls(el.scrollWidth > el.clientWidth + 1);
      setScrolled(el.scrollLeft > 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, []);

  if (Body) {
    const box = {
      ref: region,
      onScroll: (e: { currentTarget: HTMLDivElement }) => setScrolled(e.currentTarget.scrollLeft > 1),
      ...(scrolls ? { role: "group", "aria-labelledby": captionId, tabIndex: 0 } : {}),
    };
    return <Body captionId={captionId} label={label} rows={cohorts} summary={summary} headers={headers} cohortLabel={cohortLabel} sizeLabel={sizeLabel} format={fmt} formatSize={groupDigits} box={box} className={className} />;
  }

  const row = (cohort: Cohort, line: string, key: string) => (
    <tr key={key}>
      <th scope="row" className={bodyCell + " " + sticky + " " + line + " text-small font-normal text-fg " + (heat?.sticky(scrolls) ?? "")}>
        {cohort.label}
      </th>
      <td className={bodyCell + " " + line + " text-right " + figures + " text-fg-subtle"}>{groupDigits(cohort.size)}</td>
      {headers.map((_, p) => {
        const v = cohort.values[p];
        const end = p === headers.length - 1 ? " pr-4" : "";
        const swell = device
          ? { scale: !under ? 1 : under.row === key ? (under.p === p ? 1.75 : 1.3) : under.p === p ? 1.3 : 1, onPointerEnter: () => setUnder({ row: key, p }) }
          : undefined;
        return <ValueCell key={p} swell={swell} value={v} fill={isValue(v) ? fillOf(v) : ""} text={isValue(v) ? fmt(v) : ""} line={line + end} chars={chars} shade={shadeOf(v, p)} />;
      })}
    </tr>
  );

  return (
    <div data-depth-part="cohort-grid" className={"grid min-w-0 grid-cols-1 gap-3 " + className}>
      {/* Matte's edge is on a box of its own: the pinned column's fill would cover part of it on the box that scrolls. */}
      <div className={"min-w-0 rounded-surface" + edge}>
        <div
          ref={region}
          onScroll={(e) => setScrolled(e.currentTarget.scrollLeft > 1)}
          {...(scrolls ? { role: "group", "aria-labelledby": captionId, tabIndex: 0 } : {})}
          data-scrolled={scrolled}
          data-hook="cohort-region"
          className={
            "group relative w-full overflow-x-auto rounded-surface border border-line in-[[data-material=flat],[data-material=matte]]:border-transparent bg-surface-1 in-[[data-material=device]]:border-transparent in-[[data-material=device]]:bg-transparent " +
            "[scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin] " +
            "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
            (heat?.box ?? "")
          }
          data-body={heat?.body}
        >
          <table data-body={device ? "device" : undefined} onPointerLeave={() => setUnder(null)} className={"w-full min-w-max border-separate border-spacing-0 text-left text-small " + (heat?.table ?? "")}>
            <caption id={captionId} className="sr-only">
              {label}
            </caption>
            <thead>
              <tr>
                <th scope="col" className={headCell + " " + sticky + " " + (heat?.sticky(scrolls) ?? "")}>
                  {cohortLabel}
                </th>
                <th scope="col" className={headCell + " text-right"}>
                  {sizeLabel}
                </th>
                {headers.map((h, p) => (
                  <th key={p} scope="col" className={headCell + " text-right" + (p === headers.length - 1 ? " pr-4" : "") + (under?.p === p ? " text-fg!" : "")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cohorts.map((c, i) => row(c, i === cohorts.length - 1 ? "" : "border-b border-line in-[[data-material=flat],[data-material=matte]]:border-transparent", `${i}-${c.label}`))}
            </tbody>
            {summary && <tfoot>{row(summary, "border-t border-line-strong in-[[data-material=flat],[data-material=matte],[data-material=plain]]:border-transparent", "summary")}</tfoot>}
          </table>
        </div>
      </div>
      <Legend fills={heat ? heat.legend : fills} square={!!heat} />
    </div>
  );
}

/* ----------------------------------------------------------------- legend */

/** "Less", the five levels, "More", under the table at its end. Hidden from screen readers: the numbers carry it. */
function Legend({ fills, square }: { fills: readonly string[]; square: boolean }) {
  return (
    <div aria-hidden="true" className={"flex items-center gap-2 justify-self-end whitespace-nowrap text-fg-subtle " + figures}>
      <span>Less</span>
      <span className="flex items-center gap-1">
        {(square ? fills : [EMPTY, ...fills]).map((fill, i) => (
          <span key={i} data-cohort-mark="" className={(square ? "size-3 " : "size-2 rounded-pill ") + fill} />
        ))}
      </span>
      <span>More</span>
    </div>
  );
}
