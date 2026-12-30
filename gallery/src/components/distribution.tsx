/**
 * Distribution: how a whole divides into its parts, such as readers by browser or storage by project
 * (taste/anatomies.md, "Distribution"). One bar, the biggest share named large above it, and a legend under it.
 *
 * - Anatomy: the loud thing is the biggest share, named large above the bar ("62%" and its name). Under it is one bar,
 *   8px tall, its parts side by side 2px apart, widest first, each a shade of one data colour (the data colour at 100%,
 *   then stepping lighter, Other the lightest). Under the bar a legend in grey names every part with a swatch, and each
 *   value is written in ink: no hover-only numbers, so nothing is learned by pointing.
 * - Parts: at most four and Other. Give it as many parts as you have; it sorts them by size, keeps the four biggest and
 *   folds the rest, and any part you named "Other", into one Other that always comes last. A part of zero is left out.
 * - Values: `format` turns a part's value into the text in the legend and above the bar, with the total so the default
 *   can say the share: `(value, total) => \`${value} GB\``. The default is the share as a whole percent.
 * - There is no donut, no hover state and no entrance: the bar is there on the first frame.
 * - Rest: the bar and its legend.
 * - Matte paints the parts in the data colours in order instead, Other in grey, and pointing at the bar, dragging on it or arrowing
 *   along it says a part and its share (worlds/matte/tooltip.tsx).
 * - Forced colors gives each part a border, so the parts stay apart.
 * - Accessibility: the group is named by the label. The bar is hidden from screen readers because the legend, a list,
 *   already says every name and value.
 */
import { useId, useState, type ReactNode } from "react";
import { DistributionRackBody } from "@/worlds/rack/distribution";
import { byWorld, useMaterial } from "@/motion";
import { partPoints, PointReader } from "@/worlds/matte/tooltip";

/** What reads a value off the bar under a pointer, a finger or the arrow keys. Only Matte has one. */
type Reading = {
  Reader: (props: { label: string; points: { name: string; value: string; x: number; end: number }[] }) => ReactNode;
  points: (parts: { name: string; value: string; weight: number }[]) => { name: string; value: string; x: number; end: number }[];
};

/** One part of the whole. */
export type DistributionPart = {
  /** What the part is, in a word or two: "Chrome", "Video". */
  name: string;
  /** How much of the whole it is, zero or more, in any unit: counts, bytes, minutes. */
  value: number;
};

export type DistributionProps = {
  /** What is divided, in a few words: "Readers by browser". It names the group and sits above the biggest share in grey. */
  label: string;
  /** The parts, in any order. The four biggest keep their own; the rest are folded into Other. */
  parts: DistributionPart[];
  /** Turns a part's value into text, given the total: `(value) => \`${value} GB\``. Default: the share as a whole percent. */
  format?: (value: number, total: number) => string;
  /** Extra classes for the group, such as a width. */
  className?: string;
};

/** What a world's own body gets: the parts as drawn, biggest first with Other last, and the figure's writer. */
export type DistributionBodyProps = {
  labelId: string;
  label: string;
  parts: DistributionPart[];
  /** The folded part's name, which a body draws quietly. */
  other: string;
  format: (value: number) => string;
  className: string;
};

const OTHER = "Other";
const MAX_PARTS = 4;

/** The data colour at each step, biggest first: 100%, then lighter. Other takes the last. Mixed into transparent so it sits on any surface. */
const SHADES = [100, 72, 52, 36, 22];
/** Heat's are ink on paper or black, and the lightest still holds 3:1 there. */
const HEAT_SHADES = [100, 80, 68, 58, 48];
const shade = (base: string, shades: number[], step: number) => `color-mix(in oklab, ${base} ${shades[Math.min(step, shades.length - 1)]}%, transparent)`;

/** Matte's parts take the data colours in order, not shades of one; Other stays grey. */
const HUES = ["var(--data-sky)", "var(--data-violet)", "var(--data-bubblegum)", "var(--data-amber)"];
const OTHER_GREY = "color-mix(in oklab, var(--fg) 45%, transparent)";

const percent = (value: number, total: number) => `${Math.round((value / total) * 100)}%`;

/** The parts as drawn: the four biggest, then one Other that holds the rest and anything called Other. Zero parts are dropped. */
function fold(parts: DistributionPart[]) {
  const real = parts.filter((p) => p.value > 0 && p.name.trim().toLowerCase() !== OTHER.toLowerCase()).sort((a, b) => b.value - a.value);
  const named = parts.filter((p) => p.value > 0 && p.name.trim().toLowerCase() === OTHER.toLowerCase());
  const rest = [...real.slice(MAX_PARTS), ...named];
  const kept = real.slice(0, MAX_PARTS);
  const other = rest.reduce((sum, p) => sum + p.value, 0);
  return other > 0 ? [...kept, { name: OTHER, value: other }] : kept;
}

/** How a whole divides: the biggest share named large above one bar of shades of the data colour, and a legend that writes every value. */
export function Distribution({ label, parts, format, className = "" }: DistributionProps) {
  const labelId = useId();
  const material = useMaterial();
  const base = byWorld(material, { press: "var(--data-blue)", device: "var(--fg)" });
  const shades = byWorld(material, { press: SHADES, heat: HEAT_SHADES });
  const Body = byWorld<((props: DistributionBodyProps) => ReactNode) | null>(material, { press: null, rack: DistributionRackBody });
  /* Device: the part under a pointer stands out of the bar and the large figure reads it. */
  const device = byWorld(material, { press: false, device: true });
  const [held, setHeld] = useState<string | null>(null);
  const hand = (name: string) => (device ? { onPointerEnter: () => setHeld(name), onPointerLeave: () => setHeld(null) } : undefined);
  const stands = (name: string) => (device ? " rounded-control origin-center transition-[transform,opacity] duration-(--dur-instant) ease-matter " + (held === null ? "" : held === name ? "scale-y-[1.75]" : "opacity-35") : "");
  const shown = fold(parts);
  const total = shown.reduce((sum, p) => sum + p.value, 0);
  if (total <= 0) return null;
  const fmt = (v: number) => (format ? format(v, total) : percent(v, total));
  const top = shown[0]!;
  const read = shown.find((p) => p.name === held) ?? top;
  const matte = byWorld<Reading | null>(material, { press: null, matte: { Reader: PointReader, points: partPoints } });
  const paint = (p: DistributionPart, i: number) => (matte ? (p.name === OTHER ? OTHER_GREY : HUES[i]!) : shade(base, shades, p.name === OTHER ? shades.length - 1 : i));
  const bar = (
    <div aria-hidden="true" className={"flex h-2 gap-0.5 rounded-control " + (device ? "" : "overflow-hidden")}>
      {shown.map((p, i) => (
        <span
          key={p.name}
          {...hand(p.name)}
          className={"h-full forced-colors:border forced-colors:border-[CanvasText] " + (matte ? "min-w-1.5" : "min-w-0.5") + stands(p.name)}
          style={{ flexGrow: p.value, flexBasis: 0, backgroundColor: paint(p, i) }}
        />
      ))}
    </div>
  );
  if (Body) return <Body labelId={labelId} label={label} parts={shown} other={OTHER} format={fmt} className={className} />;

  return (
    <div role="group" aria-labelledby={labelId} data-body={material} data-plot="" className={"grid min-w-0 gap-3 " + className}>
      <div className="grid gap-1">
        <span id={labelId} className="text-small text-fg-subtle">
          {label}
        </span>
        {/* In a narrow box the name drops under the figure. The figure itself wraps only when it is alone and still too wide. */}
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-3 in-[[data-material=matte]]:@container">
          <span className="min-w-0 text-figure-lg in-[[data-material=matte]]:text-[length:var(--matte-figure-size)]! in-[[data-material=matte]]:leading-[1.1]! tabular-nums text-fg wrap-anywhere">{fmt(read.value)}</span>
          <span className="min-w-0 text-body text-fg [overflow-wrap:anywhere]">{read.name}</span>
        </p>
      </div>
      {matte ? (
        <div className="relative">
          {bar}
          <matte.Reader label={label} points={matte.points(shown.map((p) => ({ name: p.name, value: fmt(p.value), weight: p.value })))} />
        </div>
      ) : (
        bar
      )}
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-small text-fg-subtle">
        {shown.map((p, i) => (
          <li key={p.name} {...hand(p.name)} className="flex min-w-0 flex-wrap items-center gap-x-2">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-pill in-[[data-material=heat]]:rounded-none forced-colors:border" style={{ backgroundColor: paint(p, i) }} />
            <span className="min-w-0 truncate">{p.name}</span>
            <span className="tabular-nums text-fg">{fmt(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
