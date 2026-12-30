/**
 * Breakdown, the Rack body: the whole is a black panel of a hundred tiles, one for each percent, and each part is its
 * share of them. Free space stays black.
 *
 * - Point at a part, on the panel or in the list, and the others go dark.
 * - Every part is named beside its own tile with its value, so colour is never the only way to tell them apart. A part too
 *   small for a tile of its own still gets one.
 */
import { useState } from "react";
import type { BreakdownBodyProps, BreakdownHue } from "@/components/breakdown";
import { DATA_TILE, Tile, toneAt, type TileHue, type TileTone } from "@/motion/tiles";

const COLS = 20;
const CELLS = COLS * 5;
const look = (hue: BreakdownHue | null): readonly [TileHue, TileTone] => (hue ? DATA_TILE[hue] : ["off", 1]);

/** How many of the hundred tiles each part has: the largest remainders round up, and the sum never passes what is used. */
function deal(shares: number[]): number[] {
  const exact = shares.map((s) => s * CELLS);
  const out = exact.map((n) => (n > 0 ? Math.max(1, Math.floor(n)) : 0));
  let left = Math.min(CELLS, Math.round(exact.reduce((a, b) => a + b, 0))) - out.reduce((a, b) => a + b, 0);
  const order = exact.map((n, i) => ({ i, rest: n - Math.floor(n) })).sort((a, b) => b.rest - a.rest);
  for (const { i } of order) if (left > 0 && exact[i]! > 1) (out[i]!++, left--);
  for (; left < 0; left++) out[out.indexOf(Math.max(...out))]!--;
  return out;
}

export function BreakdownRackBody({ id, label, parts, whole, reading, summary, layout, share, percent, withUnit, format, className }: BreakdownBodyProps) {
  const [over, setOver] = useState<number | null>(null);
  const cells = deal(parts.map((p) => share(p.value))).flatMap((n, i) => Array.from({ length: n }, () => i));
  const point = (i: number | null) => ({ onPointerEnter: (e: { pointerType: string }) => e.pointerType === "mouse" && setOver(i) });
  return (
    <div data-body="rack" className={"grid grid-cols-1 content-start gap-4 " + className} onPointerLeave={() => setOver(null)}>
      <div className="grid grid-cols-1 gap-3">
        <div aria-hidden="true" className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 truncate text-small text-fg">{label}</span>
          <span className="shrink-0 whitespace-nowrap text-small tabular-nums text-fg-subtle">{reading}</span>
        </div>
        <div role="img" aria-label={summary} className="grid grid-cols-20 overflow-hidden bg-[var(--tile-screen)] forced-colors:border">
          {Array.from({ length: CELLS }, (_, c) => {
            const i = cells[c];
            if (i === undefined) return <span key={c} className="aspect-square" {...point(null)} />;
            const [hue, tone] = look(parts[i]!.hue);
            const dark = over !== null && over !== i;
            return (
              <span key={c} className="aspect-square" {...point(i)}>
                <Tile hue={dark ? "off" : hue} tone={tone === 1 ? toneAt(c) : tone} className="size-full" />
              </span>
            );
          })}
        </div>
      </div>
      <ul role="list" aria-label={label} className={"m-0 list-none p-0 text-small " + (layout === "legend" ? "flex flex-wrap gap-x-4 gap-y-2" : "grid grid-cols-1")}>
        {parts.map((p, i) => {
          const [hue, tone] = look(p.hue);
          return (
            <li key={`${i}-${p.label}`} className={"flex min-w-0 items-center " + (layout === "legend" ? "max-w-full gap-2" : "min-h-9 gap-3")} {...point(i)}>
              <Tile hue={hue} tone={tone} className="size-4 shrink-0 forced-colors:border" />
              <span id={`${id}-${i}`} className={"min-w-0 truncate text-fg " + (layout === "legend" ? "" : "flex-1")}>
                {p.label}
                {layout === "legend" && <span className="sr-only">, </span>}
              </span>
              {layout === "legend" ? (
                <span className="shrink-0 whitespace-nowrap tabular-nums text-fg-subtle">{format(p.value)}</span>
              ) : (
                <span
                  role="meter"
                  aria-labelledby={`${id}-${i}`}
                  aria-valuemin={0}
                  aria-valuemax={whole}
                  aria-valuenow={p.value}
                  aria-valuetext={`${withUnit(p.value)}, ${percent(share(p.value))}`}
                  className="shrink-0 whitespace-nowrap tabular-nums text-fg"
                >
                  {format(p.value)}
                  <span className="ml-2 inline-block min-w-[4ch] text-right text-fg-subtle">{percent(share(p.value))}</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
