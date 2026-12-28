/**
 * Stat: a number tile for one figure that tells you how things stand, such as active projects or the
 * median build time. Compose a row of them in a StatGroup. Props: `label`, `value`, `change`, `format`, `trend`.
 *
 * - Loud: the figure, one per object, with the label above it in grey. In a StatGroup only the first figure is large
 *   (the figure step); the others are row-sized values under it, so the group still has one loud thing.
 * - `format` is Intl.NumberFormat options for a numeric `value` ({ style: "unit", unit: "second" } for 41s,
 *   { style: "percent" } for 0.62). A unit is part of the format, not a separate prop. A string value is shown as given.
 * - `change` reads from before to now with the direction in words ("Up 4 since 9:00"); the arrow mark before it is drawn
 *   from the words, never a bare +4. Its colour is not a verdict
 *   unless `good` says which way is good news; only Matte then colours the arrow.
 *
 * - Bodies (proposals/worlds.md): this file resolves the state once into StatBodyProps and renders the body the
 *   material picks (byWorld). Press, here, is a calm surface (.matter-raised: hairline and top highlight, zero cast)
 *   with the quiet label along its top and the figure standing directly on the surface in text-figure (no raised
 *   button box around a read-only number). Flat (worlds/flat/stat.tsx) is a paper card holding one figure that rolls
 *   to a new value, the large figure when the Stat stands alone (taste v1.22). Device (worlds/device/stat.tsx) is a plate with the label engraved above the
 *   figure in seven segments. Rack (worlds/rack/stat.tsx) is a panel with the figure in ink on it and
 *   the change as one grey line. Matte (worlds/matte/stat.tsx) is white paper with the
 *   large figure at 380; Plain (worlds/plain/stat.tsx) is a hairline over the words. Never glass (R3), never an accent rail. A tile links nowhere, so it has no
 *   hover and no motion.
 * - Type: the label is the small size in fg-subtle, the value is the figure step (18px in Press, 28px in Flat) in fg
 *   in the sans with tabular numbers (a figure that updates does not wobble). The value carries the title weight, and
 *   the label and change stay at the text weight (R8).
 * - Change: a word and the number ("Up 12% on last week") at the caption size, in fg-subtle. The word says the
 *   direction; the mark before it is an arrow when the words say Up or Down and a dot otherwise.
 * - Trend: an optional slot at the foot of the tile, under the change and the full width of the tile, for a Sparkline.
 *   It sits at the bottom whatever else the tile holds, so the trends in a row of tiles line up even when only some
 *   tiles have a delta. It is part of the description, so a screen reader reads the value, the change, then the trend.
 * - Group: a description list that measures itself, not the window: the shell takes 240px of a laptop screen, so the
 *   window is the wrong measure. A grid, two across, four across from 40rem and one below 20rem; in Depth, Matte and
 *   Plain the large first tile takes a row and the others share the rows under it, so none leaves a hole. Tiles in a
 *   row share the row's height. Columns named in `className` (grid-cols-3) are kept in every world.
 * - Semantics: each tile is a term (the label) and its description (the value), so a screen reader reads
 *   "Active projects, 12". A Stat outside a group wraps itself in its own list.
 * - Motion: a figure rolls to its new value, and that is how it changes. In Press (a number) only the changed digits move,
 *   on the responsive tier (RollingNumber, below); under Flat each digit turns on the expressive spring
 *   (worlds/flat/stat.tsx). Device, Rack and Heat set the new figure at once. The first paint is still, and reduced motion
 *   sets it at once. An entrance cascade belongs to the page.
 * - RollingNumber is the figure on its own, for a count that updates in place inside another part (a total, a percent, a
 *   price) with no tile around it. It takes the font, size and color of where it sits.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): a value given as a number counts up on arrival
 *   with fun mode's pen, the same steady hand that draws a Sparkline in the trend slot, so the figure and its line
 *   arrive together. While it counts, screen readers get the value itself. At rest it is the static tile exactly.
 */
import { createContext, useContext, useState, type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { ArrowDownIcon, ArrowUpIcon, MARK_TEXT, StatusDot, type StatusTone } from "@/components/icons";
import { byWorld, useExit, useFun, useFunValue, useMaterial, useTransition, useTravel } from "@/motion";
import { QuietNumber } from "@/motion/change";
import { StatFlatBody } from "@/worlds/flat/stat";
import { StatDeviceBody } from "@/worlds/device/stat";
import { StatRackBody } from "@/worlds/rack/stat";
import { StatGroupHeat, StatHeatBody } from "@/worlds/heat/stat";
import { StatPlainBody } from "@/worlds/plain/stat";
import { StatMatteBody } from "@/worlds/matte/stat";

/** Whether a change is good news, bad news or neither. Stat knows only when `good` says which way is good, and only Matte colours it. */
export type StatTone = "good" | "bad" | "neutral";

const MARK: Record<StatTone, StatusTone> = { good: "success", bad: "danger", neutral: "neutral" };

/** The mark before a delta: an arrow when the words say Up or Down (or lead with + or −), otherwise a dot, in the tone's mark colour. */
export function deltaMark(delta: string, tone: StatTone): ReactNode {
  return <DeltaMark delta={delta} tone={tone} />;
}
/** The tone of a change, when the app has said which way is good. Without that, or for words with no direction, neutral. */
export function toneOf(change: string, good?: "up" | "down"): StatTone {
  const way = /^(up|\+|increase)/i.test(change) ? "up" : /^(down|[−-]|decrease)/i.test(change) ? "down" : null;
  return !good || !way ? "neutral" : way === good ? "good" : "bad";
}

/* Device's four mark colours say where work stands (tokens.css), and a change is not work, so its arrow is grey there. */
function DeltaMark({ delta, tone }: { delta: string; tone: StatTone }) {
  const mark = MARK[useMaterial() === "device" ? "neutral" : tone];
  const cls = "shrink-0 " + MARK_TEXT[mark];
  if (/^(up|\+|increase)/i.test(delta)) return <ArrowUpIcon size={12} aria-hidden="true" className={cls} />;
  if (/^(down|[−-]|decrease)/i.test(delta)) return <ArrowDownIcon size={12} aria-hidden="true" className={cls} />;
  return <StatusDot tone={mark} />;
}

const InGroup = createContext(false);

export type StatProps = {
  /** What the figure measures, in sentence case with no colon: "Deploys this week". */
  label: string;
  /** The figure. A number (formatted with `format`) or a short string such as "99.98". It is set in the sans with tabular numbers. */
  value: number | string;
  /** The change from before to now, with the direction in words: "Up 4 since 9:00". The arrow mark is drawn from the words. Never write a bare +4. */
  change?: string;
  /** Which way is good news for this figure: "up" for deploys, "down" for errors or a build time. Matte then colours the change's arrow green or red; leave it out and it stays grey. */
  good?: "up" | "down";
  /** How a numeric value is written, as Intl.NumberFormat options: `{ style: "unit", unit: "second" }` for 41s, `{ style: "percent" }` for 62%. Without it a number shows with grouped thousands and every decimal. */
  format?: Intl.NumberFormatOptions;
  /** A Sparkline for the foot of the tile, under the change and the full width of the tile. It sits at the bottom, so trends in a row line up whether or not a tile has a change. */
  trend?: ReactNode;
  /** Extra classes for the tile, such as a column span. */
  className?: string;
};

/** What a body draws: the contract's resolved state (proposals/worlds.md, Bodies). */
export type StatBodyProps = {
  label: string;
  /** The value as given, for a body that rolls a number itself. */
  value: number | string;
  /** The value written out: a number through `format`, a string as given. */
  text: string;
  /** What shows now: `text`, or fun mode's count while it moves. */
  figure: ReactNode;
  /** The Intl options the number is written with. */
  format: Intl.NumberFormatOptions;
  change?: string;
  /** The mark drawn before the change's words. */
  mark: ReactNode;
  /** Good news, bad news or neither: neutral unless the app said which way is good. */
  tone: StatTone;
  trend?: ReactNode;
  className: string;
};

/** Press: a calm surface (.matter-raised), the label quiet along the top, and the figure standing directly on it with no raised button box. */
function PressBody({ label, value, figure, text, format, change, mark, trend, className }: StatBodyProps) {
  return (
    <div
      data-body="press"
      data-part="surface"
      className={"matter-raised flex h-full min-w-0 flex-col gap-1.5 rounded-surface p-4 forced-colors:border @min-[48rem]:p-5 " + className}
    >
      <dt data-part="lettering" className="text-small text-fg-subtle">{label}</dt>
      <dd className="m-0 flex flex-1 flex-col gap-1.5">
        <span data-part="lettering" className="text-figure tabular-nums text-fg">
          {typeof value === "number" && figure === text ? <RollingNumber value={value} format={format} /> : figure}
        </span>
        {change && (
          <span data-part="lettering" className="inline-flex items-center gap-1.5 text-caption font-normal text-fg-subtle">
            {mark}
            {change}
          </span>
        )}
        {trend ? <div className="mt-auto pt-3">{trend}</div> : null}
      </dd>
    </div>
  );
}

/** One number tile. Put it in a StatGroup, or on its own. */
export function Stat({ label, value, change, good, format = RAW, trend, className = "" }: StatProps) {
  const grouped = useContext(InGroup);
  /* Fun mode: a number counts with the pen. Its digits are hidden from screen readers while they move. */
  const fun = useFun();
  const numeric = typeof value === "number";
  const counted = useFunValue(numeric ? value : 0, { kind: "draw" });
  const Body = byWorld(useMaterial(), { press: PressBody, flat: StatFlatBody, device: StatDeviceBody, rack: StatRackBody, heat: StatHeatBody, plain: StatPlainBody, matte: StatMatteBody });
  const write = (n: number) => new Intl.NumberFormat("en-GB", format).format(n);
  const text = numeric ? write(value) : value;
  const figure =
    fun && numeric && counted.moving ? (
      <>
        <span aria-hidden="true">{write(Math.round(counted.shown))}</span>
        <span className="sr-only">{text}</span>
      </>
    ) : (
      text
    );
  const tile = (
    <Body label={label} value={value} text={text} figure={figure} format={format} change={change} mark={change ? deltaMark(change, "neutral") : null} tone={change ? toneOf(change, good) : "neutral"} trend={trend} className={className} />
  );
  return grouped ? tile : <dl className="@container">{tile}</dl>;
}

export type StatGroupProps = {
  /** The tiles. Each is a Stat. */
  children: ReactNode;
  /** Extra classes for the grid, such as a top margin. */
  className?: string;
};

/** A grid of Stats that measures its own width: two across, four across from 40rem, one below 20rem. In Depth, Matte and Plain its first Stat is the large figure on a row of its own, and the others are row-sized and share the rows under it. */
export function StatGroup({ children, className = "" }: StatGroupProps) {
  /* Where the first tile is the large one it takes a row of its own, and the rest share the rows under it, so three tiles
     or five leave no hole. Where every tile is the same rank they stand in the grid. */
  const lead = byWorld(useMaterial(), { press: false, flat: true, plain: true, matte: true });
  const Joined = byWorld<((props: { className: string; children: ReactNode }) => ReactNode) | null>(useMaterial(), { press: null, heat: StatGroupHeat });
  /* A caller who names columns gets a grid of them, with the large tile across the top. The default of two is :where(),
     so theirs wins whatever its number. */
  const columns = className.includes("grid-cols-");
  /* Device sets no card, so its rows of figures are parted by a hairline under each row instead. */
  const ruled = byWorld(useMaterial(), {
    press: "",
    device:
      "grid grid-cols-2 gap-x-10 gap-y-6 *:border-line-strong *:nth-[n+3]:border-t *:nth-[n+3]:pt-6 @max-[20rem]:grid-cols-1 @max-[20rem]:*:nth-2:border-t @max-[20rem]:*:nth-2:pt-6 @min-[40rem]:grid-cols-4 @min-[40rem]:*:nth-[-n+4]:border-t-0 @min-[40rem]:*:nth-[-n+4]:pt-0 ",
  });
  const layout = ruled ? ruled + (columns ? className : "") : lead
    ? columns
      ? "grid gap-4 [:where(&)]:grid-cols-2 *:min-w-0 *:first:not-only:col-span-full "
      : "flex flex-wrap gap-4 *:min-w-0 *:flex-[1_1_9.5rem] "
    : "grid grid-cols-2 gap-4 @max-[20rem]:grid-cols-1 @min-[40rem]:grid-cols-4 ";
  if (Joined) {
    return (
      <InGroup.Provider value>
        <Joined className={className}>{children}</Joined>
      </InGroup.Provider>
    );
  }
  return (
    <InGroup.Provider value>
      <div className="@container">
        <dl className={ruled && columns ? layout : layout + className}>
          {children}
        </dl>
      </div>
    </InGroup.Provider>
  );
}

/** The number as the tile wrote it: grouped thousands, every decimal. */
const RAW: Intl.NumberFormatOptions = { maximumFractionDigits: 20 };

export type RollingNumberProps = {
  /** The figure. When it changes, the characters that differ roll to their new value. */
  value: number;
  /** Intl.NumberFormat options, such as { style: "currency", currency: "EUR" } or { style: "percent" }. */
  format?: Intl.NumberFormatOptions;
  /** The locale for the format. */
  locale?: string;
  /** Extra classes, such as a text size. It takes the font, size and color of where it sits. */
  className?: string;
};

/**
 * A number whose changed digits roll to the new value: up when it rises, down when it falls. Only the characters that
 * differ move, each on the responsive tier: the old one leaves half of the travel token and fades, the new one comes in
 * from the other side, in a cell that clips them. Under Matte the digits that differ bend into the next (QuietNumber, motion/change.tsx). The first render does not roll, and reduced motion changes the digits at
 * once. Screen readers get the whole formatted figure as text and a change is not announced: put it in a live region
 * yourself if it should be.
 */
export function RollingNumber({ value, format, locale = "en-GB", className = "" }: RollingNumberProps) {
  const Body = byWorld(useMaterial(), { press: RollingDigits, matte: QuietDigits });
  return <Body value={value} text={new Intl.NumberFormat(locale, format).format(value)} className={className} />;
}

type DigitsProps = { value: number; text: string; className: string };

/** Matte: every digit is one line, and the ones that differ bend into the next. */
function QuietDigits({ text, className }: DigitsProps) {
  return (
    <span className={"inline-flex tabular-nums " + className}>
      <QuietNumber value={text} />
    </span>
  );
}

function RollingDigits({ value, text, className }: DigitsProps) {
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();

  /* Which way the last change went: 1 when it rose, -1 when it fell. Set while rendering, so the new digits and the
     leaving ones both know it in the same render. */
  const [prev, setPrev] = useState(value);
  const [dir, setDir] = useState(1);
  if (value !== prev) {
    setPrev(value);
    setDir(value > prev ? 1 : -1);
  }
  /* Through `custom`, so a digit that is leaving takes the newest direction too. */
  const roll: Variants = {
    enter: (d: number) => ({ y: (d * travel) / 2, opacity: 0 }),
    center: { y: 0, opacity: 1, transition: enter },
    leave: (d: number) => ({ y: (-d * travel) / 2, opacity: 0, transition: exit }),
  };

  /* Which change each place's character arrived in, by place from the right. It keys the character, so one that comes
     back while its last copy is still leaving is a new element: AnimatePresence would bring the leaving copy back, and
     that one could then stay at its enter pose, unseen. */
  const [arrived, setArrived] = useState({ text, at: [...text].map(() => 0), changes: 0 });
  if (arrived.text !== text) {
    const changes = arrived.changes + 1;
    const before = [...arrived.text].reverse();
    setArrived({ text, changes, at: [...text].reverse().map((ch, place) => (before[place] === ch ? arrived.at[place]! : changes)) });
  }

  /* Keyed by place from the right, so a new leading column never shifts the others' keys. */
  const chars = [...text].map((ch, i, all) => ({ ch, place: all.length - 1 - i }));

  return (
    <span data-depth-part="rolling-figure" className={"inline-flex tabular-nums " + className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map(({ ch, place }) => (
          <span key={place} className="relative inline-flex overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout" custom={dir}>
              <motion.span key={arrived.at[place]} custom={dir} variants={roll} initial="enter" animate="center" exit="leave" className="inline-block whitespace-pre">
                {ch}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
    </span>
  );
}
