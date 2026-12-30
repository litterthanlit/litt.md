/**
 * Bar list: a ranked list where each row carries a thin bar for its share. Top pages, most-used shortcuts,
 * busiest repos. A sibling of the Meter and the Stat delta in chart.tsx and stat.tsx.
 *
 * - Anatomy: an optional lead (a key cap, an icon or a small avatar, up to 48px wide so two key caps fit), the
 *   label (small, fg, truncates), the bar, the value (small, fg, tabular, end-aligned) and an optional delta
 *   (caption). A row is at least 44px tall (airy) and rows are split by `--line` hairlines.
 * - Bar: the Meter's rail, a 4px rail at the control radius. The track is fg at 12% (the Meter's), the fill is `--fg` (the quiet
 *   default) or the hue's mark tone, and its width is value / max, where max defaults to the largest value. One
 *   hue means one thing in a list (R7): the quantity the bars measure, or, with a hue per row, each row's kind. A bar never takes the accent.
 * - Alignment: one grid for the whole list. Every row is a subgrid of it, so the bars start at the same x and end
 *   at the same x, and the values and deltas line up as columns. The list measures itself with a container query,
 *   not the window: under 28rem the bar moves under the label at the full width of the row, and the lead, the
 *   value and the delta stay on the first line.
 * - Delta: a word and the number ("Up 15%"), at the caption size. The word says the direction. The color says
 *   whether it is news by a mark before the words (an arrow or a dot, success for good, danger for bad, the words
 *   stay ink), with the judgment in hidden text ("good news"), exactly as the Stat does.
 * - Rows: a row with an `href` is a link, and a row without one is a button when the list has `onSelect`. Both
 *   fill with fg at 4% on hover, at the control radius, on the instant tier, and with fg at 6% while pressed on a
 *   coarse pointer. Their focus ring is inset (2px `outline-focus`, -2px offset), because the row is flush with its
 *   neighbours. A static row has no hover and no focus stop.
 * - Semantics: an ordered list named by `label`. Each row reads "Archive, 412 times" plus the delta's words, built
 *   from the visible text and hidden words. The lead and the bar are hidden from assistive tech: put anything that
 *   matters in the label.
 * - Motion: none. The bars never animate, and hover and press are color changes at `--dur-instant`.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): the bars grow in rank order on arrival, a beat
 *   apart, and spring to new lengths; each value counts with its bar and never shows more than it holds. Rows that
 *   trade places slide past each other, the climber over the other, measured from layout offsets. While a row slides it
 *   borrows the list's own background, so the two never show through each other; still, every row is the static row.
 *   Rows are keyed by label in fun mode, so a row keeps its identity when it moves. Reduced motion turns it off.
 */
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { animate, motion, useTransform } from "motion/react";
import { byWorld, useFun, useFunValue, useMaterial } from "@/motion";
import { barListRackRail } from "@/worlds/rack/bar-list";
import { deltaMark } from "@/components/stat";
import { BAR_LIST_HEAT } from "@/worlds/heat/bar-list";

/** The data hues, in their fixed order (R7): the five, then slots six to eight, Flat's own (elsewhere its teal, rose and amber). */
export type BarListHue = "blue" | "amber" | "teal" | "violet" | "rose" | "sky" | "bubblegum" | "sun";

/** Whether a change is good news, bad news or neither. It sets the delta's color, and a hidden word for screen readers. */
type Tone = "good" | "bad" | "neutral";

/** The hue's mark tone fills the bar. */
const HUE: Record<BarListHue, string> = {
  blue: "bg-data-blue",
  amber: "bg-data-amber",
  teal: "bg-data-teal",
  violet: "bg-data-violet",
  rose: "bg-data-rose",
  sky: "bg-data-sky",
  bubblegum: "bg-data-bubblegum",
  sun: "bg-data-sun",
};

const TONE: Record<Tone, string> = {
  good: "text-fg",
  bad: "text-fg",
  neutral: "text-fg-subtle",
};
const TONE_WORD: Record<Tone, string> = { good: ", good news", bad: ", bad news", neutral: "" };

const groupDigits = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 2 });

export type BarListItem = {
  /** What the row is, in a few words: "Archive". It truncates when the row is narrow. */
  label: string;
  /** The row's quantity, zero or more. It sets the bar's width and is the number shown. */
  value: number;
  /** A node before the label: a Kbd, a 16px icon or a small avatar, up to 48px wide. It is hidden from screen readers. */
  lead?: ReactNode;
  /** Makes the row a link. The row still calls `onSelect` when it is pressed. */
  href?: string;
  /** What changed, in words and a number: "Up 15% on last month". Never an arrow on its own. */
  delta?: string;
  /** Whether the change is good news, bad news or neither. A fall in errors is good, so this is not the direction. */
  tone?: Tone;
  /** This row's own data hue, when the rows are kinds and each kind keeps its color on the page (video in violet). It overrides the list's hue. One hue per kind. `sky`, `bubblegum` and `sun` are Flat's slots six to eight; in every other world they are its teal, rose and amber. */
  hue?: BarListHue;
};

export type BarListProps = {
  /** Names the list for assistive tech and says what it ranks: "Most-used shortcuts". */
  label: string;
  /** The rows, in the order to show them. Sort them yourself: the list does not. */
  items: BarListItem[];
  /** The value that fills a bar. Defaults to the largest value, so the first bar of a sorted list is full. */
  max?: number;
  /** Turns a value into the text shown and read: `(v) => \`${v} s\``. The default groups thousands. */
  formatValue?: (value: number) => string;
  /** What the values count, said after the number to screen readers: "times". Pass ["commit", "commits"] to say the first for exactly 1. Leave it out when the label says it. */
  unit?: string | [one: string, other: string];
  /** Colors the bars with one of the data hues. Leave it out for the quiet foreground default. `sky`, `bubblegum` and `sun` are Flat's slots six to eight; in every other world they are its teal, rose and amber. */
  hue?: BarListHue;
  /** Makes rows without an `href` buttons, and is called with the row and its index when any row is pressed. */
  onSelect?: (item: BarListItem, index: number) => void;
  /** Extra classes for the list's box, such as a width or a top margin. */
  className?: string;
};

/*
 * The columns, named by their start line. 0.5rem edge tracks hold the rows' side padding, so a fill reaches past
 * the text (Plain has no fills, so its edge is 0). Cells carry their own air (no column gap), so a column that no row uses is 0px wide.
 */
const WIDE = "[--bar-edge:0.5rem] in-[[data-material=plain]]:[--bar-edge:0px] grid-cols-[var(--bar-edge)_[lead]_auto_[label]_fit-content(14rem)_[bar]_minmax(6rem,1fr)_[value]_auto_[delta]_auto_[end]_var(--bar-edge)]";
const NARROW = "@max-[28rem]:grid-cols-[var(--bar-edge)_[lead]_auto_[label]_minmax(0,1fr)_[value]_auto_[delta]_auto_[end]_var(--bar-edge)]";

const ROW = "col-span-full grid min-h-control-md grid-cols-subgrid items-center rounded-control py-2 text-left in-[[data-material=plain]]:hover:bg-transparent";
const PRESS =
  "w-full cursor-pointer [-webkit-tap-highlight-color:transparent] matter-press " +
  "hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] in-[[data-material=flat]]:hover:bg-surface-3 pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

function Row({
  item,
  index,
  share,
  fill,
  shown,
  format,
  said,
  onSelect,
  register,
  leader,
}: {
  item: BarListItem;
  index: number;
  share: number;
  fill: string;
  shown: string;
  format: (value: number) => string;
  said: string;
  onSelect?: (item: BarListItem, index: number) => void;
  register?: (el: HTMLLIElement | null) => void;
  /** The row holds the list's largest value. */
  leader: boolean;
}) {
  const tone = item.tone ?? "neutral";
  const heat = byWorld<{ body: string; row: string; track: string; lead: string; rest: string; leadWords: string } | null>(useMaterial(), { press: null, heat: BAR_LIST_HEAT });
  const bar = heat && !item.hue ? (leader ? heat.lead : heat.rest) : fill;
  const weight = heat && leader ? " " + heat.leadWords : "";
  /* Fun mode: the bar grows in rank order and springs to new lengths, the value counting with it. */
  const fun = useFun();
  const grow = useFunValue(share, { count: item.value, delay: index * (fun?.wave ?? 0) * 5 });
  const slide = useTransform(grow.value, (r) => `${r - 100}%`);
  const value = fun && grow.moving ? format(Math.round(grow.shown)) : shown;
  const press = () => onSelect?.(item, index);
  const rail = byWorld<{ track: string; fill: string; end: string } | null>(useMaterial(), { press: null, rack: barListRackRail });
  const material = useMaterial();
  const dotted = byWorld(material, { press: false, device: true });
  const cells = (
    <>
      {item.lead != null && (
        <span aria-hidden="true" className="col-start-[lead] row-start-1 pr-3">
          <span className="flex max-w-12 items-center gap-1 in-[[data-material=plain]]:[&>kbd]:min-w-0 in-[[data-material=plain]]:[&>kbd]:px-0 in-[[data-material=plain]]:gap-2">{item.lead}</span>
        </span>
      )}
      <span className={"relative col-start-[label] row-start-1 block min-w-0 truncate text-small text-fg" + weight}>
        {item.label}
        <span className="sr-only">, </span>
      </span>
      <span
        aria-hidden="true"
        className="col-start-[bar] row-start-1 px-4 @max-[28rem]:col-start-[label] @max-[28rem]:col-end-[end] @max-[28rem]:row-start-2 @max-[28rem]:px-0 @max-[28rem]:pt-1 @max-[12rem]:row-start-3"
      >
        {dotted ? (
          <span data-body={material} data-part="matrix" className={UNLIT}>
            {share > 0 && <span className={LIT} style={{ width: `max(6px, round(${share}%, 6px))` }} />}
          </span>
        ) : (
        <span
          data-body={rail ? "rack" : heat?.body}
          className={rail ? "block " + rail.track : heat ? heat.track : "block h-1 overflow-hidden rounded-control bg-[color-mix(in_oklab,var(--fg)_12%,transparent)] in-[[data-material=flat],[data-material=matte]]:bg-slot"}
        >
          {rail ? (
            <span className={rail.fill + (share > 0 ? rail.end : "") + (item.hue ? " " + fill + "!" : "")} style={{ width: `${share}%` }} />
          ) : grow.moving ? (
            <motion.span className={"block h-full w-full rounded-control " + bar} style={{ x: slide }} />
          ) : (
            <span className={"block h-full rounded-control " + bar} style={{ width: `${share}%` }} />
          )}
        </span>
        )}
      </span>
      <span className={"col-start-[value] row-start-1 text-right @max-[28rem]:pl-3 text-small tabular-nums text-fg" + weight}>
        {value}
        {said && <span className="sr-only">{said}</span>}
      </span>
      {item.delta && (
        <span className={"col-start-[delta] row-start-1 inline-flex items-center gap-1.5 pl-4 text-caption whitespace-nowrap @max-[12rem]:col-start-[label] @max-[12rem]:col-end-[end] @max-[12rem]:row-start-2 @max-[12rem]:justify-self-end " + TONE[tone]}>
          <span className="grid w-3 shrink-0 place-items-center">{deltaMark(item.delta, tone)}</span>
          {item.delta}
          <span className="sr-only">{TONE_WORD[tone]}</span>
        </span>
      )}
    </>
  );
  return (
    <li ref={register} data-body={heat?.body} className={"group/row col-span-full grid grid-cols-subgrid border-t border-line first:border-t-0 in-[[data-material=flat],[data-material=matte]]:border-transparent " + (heat?.row ?? "")}>
      {item.href ? (
        <a href={item.href} onClick={press} className={ROW + " " + PRESS}>
          {cells}
        </a>
      ) : onSelect ? (
        <button type="button" onClick={press} className={ROW + " " + PRESS}>
          {cells}
        </button>
      ) : (
        <div className={ROW}>{cells}</div>
      )}
    </li>
  );
}

/* Device counts in dots: two rows of them lit on the body as far as the value, in whole dots, over the unlit rest.
   The dots of the row under a pointer or the keys swell. */
const DOTS = "block h-3 bg-size-[6px_6px] forced-colors:bg-none ";
const UNLIT = DOTS + "bg-[radial-gradient(circle,color-mix(in_oklab,var(--fg)_15%,transparent)_1.25px,transparent_1.75px)] forced-colors:border";
const LIT =
  DOTS +
  "bg-[radial-gradient(circle,var(--fg)_1.75px,transparent_2.25px)] forced-colors:bg-[CanvasText] " +
  "group-hover/row:bg-[radial-gradient(circle,var(--fg)_2.5px,transparent_3px)] group-focus-within/row:bg-[radial-gradient(circle,var(--fg)_2.5px,transparent_3px)]";

/* In Plain one series is the ink, and rows of different kinds take the strengths of ink in the order the kinds appear
   (the first the strongest), past four the palest. Each row is named, so the strength is never the only cue. */
function inkOf(items: BarListItem[], hue: BarListHue) {
  const kinds = [...new Set(items.flatMap((item) => (item.hue ? [item.hue] : [])))];
  return ["bg-fg", HUE.amber, HUE.teal, HUE.violet][Math.min(kinds.indexOf(hue), 3)]!;
}

/** A ranked list with a thin bar in each row. Rows can link or be pressed; the bars never animate. */
export function BarList({ label, items, max, formatValue, unit, hue, onSelect, className = "" }: BarListProps) {
  const fmt = formatValue ?? groupDigits;
  const top = max ?? Math.max(0, ...items.map((item) => item.value));
  const material = useMaterial();
  const fill = hue ? byWorld(material, { press: HUE[hue], plain: "bg-fg" }) : "bg-fg";
  const own = (h: BarListHue) => byWorld(material, { press: HUE[h], plain: inkOf(items, h) });
  const unitFor = (v: number) => (Array.isArray(unit) ? (v === 1 ? unit[0] : unit[1]) : unit);

  /* Fun mode: rows keep their identity by label (when labels are unique), and a row that changed place slides from
     where it was. Offsets, not the screen, so a zoomed or scaled parent never skews the slide. */
  const fun = useFun();
  const byLabel = !!fun && new Set(items.map((i) => i.label)).size === items.length;
  const rows = useRef(new Map<string, HTMLLIElement>());
  const was = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    if (!byLabel || !fun) return void was.current.clear();
    rows.current.forEach((el, key) => {
      const from = was.current.get(key);
      const to = el.offsetTop;
      was.current.set(key, to);
      if (from === undefined || from === to) return;
      Object.assign(el.style, { position: "relative", zIndex: from > to ? "2" : "1", background: backdrop(el) });
      animate(el, { y: [from - to, 0] }, fun.swap).then(() => Object.assign(el.style, { position: "", zIndex: "", background: "", transform: "" }));
    });
  });

  return (
    <div data-plot="" className={"@container w-full " + className}>
      <ol role="list" aria-label={label} className={"m-0 grid list-none p-0 " + WIDE + " " + NARROW}>
        {items.map((item, i) => {
          const share = top > 0 ? Math.max(0, Math.min(100, (item.value / top) * 100)) : 0;
          const word = unit ? unitFor(item.value) : "";
          /* Hidden words after the number: the unit, then a comma when the delta follows. */
          const said = (word ? ` ${word}` : "") + (item.delta ? ", " : "");
          const key = byLabel ? item.label : `${i}-${item.label}`;
          return (
            <Row
              key={key}
              item={item}
              index={i}
              share={share}
              leader={top > 0 && item.value === Math.max(...items.map((x) => x.value))}
              fill={item.hue ? own(item.hue) : fill}
              shown={fmt(item.value)}
              format={fmt}
              said={said}
              onSelect={onSelect}
              register={
                byLabel
                  ? (el) => {
                      if (el) rows.current.set(key, el);
                      else rows.current.delete(key);
                    }
                  : undefined
              }
            />
          );
        })}
      </ol>
    </div>
  );
}

/** The first background behind an element that is not transparent: what a sliding row borrows so it covers the other. */
function backdrop(el: HTMLElement) {
  for (let at: HTMLElement | null = el.parentElement; at; at = at.parentElement) {
    const bg = getComputedStyle(at).backgroundColor;
    if (bg && bg !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(bg)) return bg;
  }
  return "";
}
