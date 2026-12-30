/**
 * ContextMeter, the Rack body: a black well that fills with tiles, a hue for each source. What you add falls in from the
 * top and piles up, so you see the window getting full.
 *
 * - One tile is about a ninety-sixth of the window. A source that takes anything has at least one, and tiles already in the
 *   well stay where they are: only what is new falls, and what Compact takes away leaves from the top of the pile.
 * - Nothing falls when the part first shows. With reduced motion the tiles are simply there.
 * - The names stand under it with their hue's square and their share, so colour is never the only way to tell them apart.
 *   Past 90% an amber triangle and "Nearly full" in ink stand beside the percent, as every warning does.
 * - Compact is a key under the well, always there: when the window is filling up it is the next thing to press.
 */
import { useState } from "react";
import { Button } from "@/components/button";
import type { ContextMeterBodyProps } from "@/components/context-meter";
import { WarningIcon } from "@/components/icons";
import { Tile, TILE_ORDER, tileDice, type TileHue, type TileTone } from "@/motion/tiles";

const COLS = 16;
const ROWS = 6;
const CELLS = COLS * ROWS;

type Bit = { id: number; source: number; tone: TileTone; fresh: boolean };
type Pile = { cols: Bit[][]; counts: number[]; next: number };

/** A source past the sixth is plain grey. */
const hueOf = (i: number): TileHue => TILE_ORDER[i] ?? "off";
const k = (n: number) => (n >= 1e6 ? `${Number((n / 1e6).toFixed(2))}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

/** How many tiles each source has, never more than the well holds: the last source gives way first. */
function countTiles(tokens: number[], limit: number): number[] {
  let room = CELLS;
  return tokens.map((t) => {
    const want = t > 0 ? Math.max(1, Math.round((t / Math.max(1, limit)) * CELLS)) : 0;
    const got = Math.min(room, want);
    room -= got;
    return got;
  });
}

/** The same pile with some tiles taken off and some dropped on. */
function settle(pile: Pile, counts: number[], fresh: boolean): Pile {
  const cols = pile.cols.map((c) => c.map((b) => ({ ...b, fresh: false })));
  let next = pile.next;
  const sources = Math.max(counts.length, pile.counts.length);
  for (let s = 0; s < sources; s++) {
    for (let extra = (pile.counts[s] ?? 0) - (counts[s] ?? 0); extra > 0; extra--) {
      let from = -1;
      let depth = -1;
      cols.forEach((c, i) => c.forEach((b, j) => b.source === s && j >= depth && ((from = i), (depth = j))));
      cols[from]?.splice(depth, 1);
    }
  }
  for (let s = 0; s < counts.length; s++) {
    for (let more = counts[s]! - (pile.counts[s] ?? 0); more > 0; more--) {
      const dice = tileDice(next + 1);
      const low = Math.min(...cols.map((c) => c.length));
      const open = cols.filter((c) => c.length <= low + 1 && c.length < ROWS);
      open[Math.floor(dice() * open.length)]?.push({ id: next++, source: s, tone: Math.floor(dice() * 3) as TileTone, fresh });
    }
  }
  return { cols, counts, next };
}

const empty = (): Pile => ({ cols: Array.from({ length: COLS }, () => []), counts: [], next: 0 });

export function ContextMeterRackBody({ title, sources, limit, used, share, nearly, onCompact, className }: ContextMeterBodyProps) {
  const counts = countTiles(sources.map((s) => s.tokens), limit);
  const [pile, setPile] = useState(() => settle(empty(), counts, false));
  /* The well follows the sources during render, so the figure and the tiles never disagree for a frame. */
  if (counts.join() !== pile.counts.join()) setPile(settle(pile, counts, true));

  return (
    <div role="group" aria-label={title} data-body="rack" className={"grid w-full max-w-md min-w-0 grid-cols-1 gap-4 text-fg " + className}>
      <span aria-hidden="true" className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <span className="text-figure-lg tabular-nums">{share}%</span>
        {nearly ? (
          <span className="inline-flex items-center gap-1.5 text-small whitespace-nowrap text-fg">
            <WarningIcon size={14} aria-hidden="true" className="shrink-0 self-center text-warning-mark forced-colors:text-[CanvasText]" />
            Nearly full
          </span>
        ) : (
          <span className="text-small whitespace-nowrap text-fg-muted">of context</span>
        )}
      </span>

      <div
        role="meter"
        aria-label={`${title} used`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={share}
        aria-valuetext={`${share}% used, ${k(used)} of ${k(limit)} tokens`}
        className="grid aspect-16/6 grid-cols-16 overflow-hidden bg-[var(--tile-screen)] forced-colors:border"
      >
        {pile.cols.map((col, i) => (
          <span key={i} aria-hidden="true" className="flex h-full min-w-0 flex-col-reverse">
            {col.map((b, j) => (
              <Tile key={b.id} hue={hueOf(b.source)} tone={b.tone} fall={b.fresh ? ROWS - j : 0} wait={i * 22} className="h-1/6 w-full shrink-0" />
            ))}
          </span>
        ))}
      </div>

      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0 text-small">
        {sources.map((s, i) => (
          <li key={s.name} className="flex max-w-full min-w-0 items-center gap-2">
            <Tile hue={hueOf(i)} className="size-4 shrink-0" />
            <span className="min-w-0 truncate">{s.name}</span>
            <span className="shrink-0 whitespace-nowrap tabular-nums text-fg-subtle">{Math.round((s.tokens / Math.max(1, limit)) * 100)}%</span>
          </li>
        ))}
      </ul>

      {onCompact && (
        <Button variant="secondary" type="button" onClick={onCompact} className="justify-self-end">
          Compact
        </Button>
      )}
    </div>
  );
}
