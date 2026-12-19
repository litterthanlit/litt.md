/**
 * Stat: a number tile for one figure that tells you how things stand, such as active projects or the
 * median build time. Compose a row of them in a StatGroup.
 *
 * - Bodies (proposals/worlds.md): this file resolves the state once into StatBodyProps and renders the body the
 *   material picks (byWorld). Press, here, is a calm surface (.matter-raised: hairline and top highlight, zero cast)
 *   with the quiet label along its top and the figure standing directly on the stone in text-figure (no raised
 *   button box around a read-only number). Flat (worlds/flat/stat.tsx) is a paper card holding one figure that rolls
 *   to a new value, the large figure when the Stat stands alone (taste v1.22). Device (worlds/device/stat.tsx) is a plate with the label engraved above an LCD window that
 *   shows the figure in seven segments. Rack (worlds/rack/stat.tsx) is a panel with a value box (a light cut in the
 *   control line) for the figure and the delta as a small flat key. Never glass (R3), never an accent rail. A tile links nowhere, so it has no
 *   hover and no motion.
 * - Type: the label is the small size in fg-subtle, the value is the figure step (18px in Press, 28px in Flat, 44px
 *   for a Flat Stat on its own) in fg
 *   in the sans with tabular numbers (a figure that updates does not wobble), and a unit follows the value at the same
 *   size in regular fg-subtle. The value carries the title weight, and the label and delta stay at the text weight (R8).
 * - Delta: a word and the number ("Up 12% on last week") at the caption size. The word says the direction. The
 *   words stay in ink (fg-subtle for neither); the color is a small mark before them, an arrow when the words say Up
 *   or Down and a dot otherwise: success for good, danger for bad. Hidden text repeats the judgment ("good news"),
 *   so color is never the only signal.
 * - Trend: an optional slot at the foot of the tile, under the delta and the full width of the tile, for a Sparkline.
 *   It sits at the bottom whatever else the tile holds, so the trends in a row of tiles line up even when only some
 *   tiles have a delta. It is part of the description, so a screen reader reads the value, the delta, then the trend.
 * - Group: a description list laid out as a grid that measures itself (a container query), not the window: the
 *   shell takes 240px of a laptop screen, so the window is the wrong measure. Two across, four across from 40rem,
 *   one below 20rem. Tiles in a row share the row's height.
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
import { StatFlatBody } from "@/worlds/flat/stat";
import { StatDeviceBody } from "@/worlds/device/stat";
import { StatRackBody } from "@/worlds/rack/stat";
import { StatHeatBody } from "@/worlds/heat/stat";

/** Whether a change is good news, bad news or neither. It sets the delta's color, and a hidden word for screen readers. */
export type StatTone = "good" | "bad" | "neutral";

/** The delta's words are ink; the colour is the arrow or dot before them (SKILL.md, Status). */
const TONE: Record<StatTone, string> = {
  good: "text-fg",
  bad: "text-fg",
  neutral: "text-fg-subtle",
};
const MARK: Record<StatTone, StatusTone> = { good: "success", bad: "danger", neutral: "neutral" };

/** The mark before a delta: an arrow when the words say Up or Down (or lead with + or −), otherwise a dot, in the tone's mark colour. */
export function deltaMark(delta: string, tone: StatTone): ReactNode {
  const up = /^(up|\+|increase)/i.test(delta);
  const down = /^(down|[−-]|decrease)/i.test(delta);
  const cls = "shrink-0 " + MARK_TEXT[MARK[tone]];
  if (up) return <ArrowUpIcon size={12} aria-hidden="true" className={cls} />;
  if (down) return <ArrowDownIcon size={12} aria-hidden="true" className={cls} />;
  return <StatusDot tone={MARK[tone]} />;
}
const TONE_WORD: Record<StatTone, string> = { good: ", good news", bad: ", bad news", neutral: "" };

const InGroup = createContext(false);

export type StatProps = {
  /** What the figure measures, in sentence case with no colon: "Deploys this week". */
  label: string;
  /** The figure. A number or a short string such as "99.98". It is set in the sans with tabular numbers. */
  value: ReactNode;
  /** A unit that follows the value in fg-subtle, such as "s" or "%". Leave it out for a plain count. */
  unit?: string;
  /** A word and the number: "Up 12% on last week". Say the direction in words. Never write an arrow on its own. */
  delta?: string;
  /** Whether the change is good news, bad news or neither. A fall in build time is good, so this is not the direction. */
  tone?: StatTone;
  /** A Sparkline for the foot of the tile, under the delta and the full width of the tile. It sits at the bottom, so trends in a row line up whether or not a tile has a delta. */
  trend?: ReactNode;
  /** Extra classes for the tile, such as a column span. */
  className?: string;
};

/** What a body draws: the contract's resolved state (proposals/worlds.md, Bodies). */
export type StatBodyProps = {
  label: string;
  /** The value as given, for a body that draws the figure itself (Device's segments). */
  value: ReactNode;
  /** The value as it shows now: the given one, or fun mode's count while it moves. */
  figure: ReactNode;
  unit?: string;
  delta?: string;
  /** The delta's text class: ink, or the subtle ink for neutral. Never a status color. */
  toneClass: string;
  /** The mark drawn before the delta's words, in the tone's mark color. */
  mark: ReactNode;
  /** Hidden words after the delta: ", good news", ", bad news" or nothing. */
  toneWord: string;
  trend?: ReactNode;
  /** The Stat stands on its own, outside a StatGroup: its figure is the whole object (Flat sets it large). */
  alone: boolean;
  className: string;
};

/** Press: a calm warm-stone surface (.matter-raised), the label quiet along the top, and the figure standing directly on it with no raised button box. */
function PressBody({ label, value, figure, unit, delta, toneClass, mark, toneWord, trend, className }: StatBodyProps) {
  return (
    <div
      data-body="press"
      data-part="surface"
      className={"matter-raised flex h-full min-w-0 flex-col gap-1.5 rounded-surface p-4 forced-colors:border @min-[48rem]:p-5 " + className}
    >
      <dt data-part="lettering" className="text-small text-fg-subtle">{label}</dt>
      <dd className="m-0 flex flex-1 flex-col gap-1.5">
        <span data-part="lettering" className="text-figure tabular-nums text-fg">
          {typeof value === "number" && figure === value ? <RollingNumber value={value} format={RAW} /> : figure}
          {unit && <span className="font-normal text-fg-subtle">{unit}</span>}
        </span>
        {delta && (
          <span data-part="lettering" className={"inline-flex items-center gap-1.5 text-caption font-normal " + toneClass}>
            {mark}
            {delta}
            <span className="sr-only">{toneWord}</span>
          </span>
        )}
        {trend ? <div className="mt-auto pt-3">{trend}</div> : null}
      </dd>
    </div>
  );
}

/** One number tile. Put it in a StatGroup, or on its own. */
export function Stat({ label, value, unit, delta, tone = "neutral", trend, className = "" }: StatProps) {
  const grouped = useContext(InGroup);
  /* Fun mode: a number counts with the pen. Its digits are hidden from screen readers while they move. */
  const fun = useFun();
  const numeric = typeof value === "number";
  const counted = useFunValue(numeric ? value : 0, { kind: "draw" });
  const Body = byWorld(useMaterial(), { press: PressBody, flat: StatFlatBody, device: StatDeviceBody, rack: StatRackBody, heat: StatHeatBody });
  const figure =
    fun && numeric && counted.moving ? (
      <>
        <span aria-hidden="true">{Math.round(counted.shown)}</span>
        <span className="sr-only">{value}</span>
      </>
    ) : (
      value
    );
  const tile = (
    <Body label={label} value={value} figure={figure} unit={unit} delta={delta} toneClass={TONE[tone]} mark={delta ? deltaMark(delta, tone) : null} toneWord={TONE_WORD[tone]} trend={trend} alone={!grouped} className={className} />
  );
  return grouped ? tile : <dl className="@container">{tile}</dl>;
}

export type StatGroupProps = {
  /** The tiles. Each is a Stat. */
  children: ReactNode;
  /** Extra classes for the grid, such as a top margin. */
  className?: string;
};

/** A grid of Stats that measures its own width: two across, four across from 40rem, one below 20rem. */
export function StatGroup({ children, className = "" }: StatGroupProps) {
  return (
    <InGroup.Provider value>
      <div className="@container">
        <dl className={"grid grid-cols-2 gap-4 @max-[20rem]:grid-cols-1 @min-[40rem]:grid-cols-4 " + className}>
          {children}
        </dl>
      </div>
    </InGroup.Provider>
  );
}

/** The number as the tile wrote it: no grouping, every decimal. */
const RAW: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 20 };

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
 * from the other side, in a cell that clips them. The first render does not roll, and reduced motion changes the digits at
 * once. Screen readers get the whole formatted figure as text and a change is not announced: put it in a live region
 * yourself if it should be.
 */
export function RollingNumber({ value, format, locale = "en-GB", className = "" }: RollingNumberProps) {
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();
  const text = new Intl.NumberFormat(locale, format).format(value);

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

  /* Keyed by place from the right, so a new leading column never shifts the others' keys. */
  const chars = [...text].map((ch, i, all) => ({ ch, place: all.length - 1 - i }));

  return (
    <span data-depth-part="rolling-figure" className={"inline-flex tabular-nums " + className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map(({ ch, place }) => (
          <span key={place} className="relative inline-flex overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout" custom={dir}>
              <motion.span key={ch} custom={dir} variants={roll} initial="enter" animate="center" exit="leave" className="inline-block whitespace-pre">
                {ch}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
    </span>
  );
}
