/**
 * Project cover, the Rack body: every project draws its own cover out of square tiles, from its name, so the same project
 * always has the same one. Two hues each, the largest tiles first. A project with nothing to show yet is a cover of empty
 * places. The picture is decorative: the card says the name and the status.
 */
import { useMemo } from "react";
import type { ProjectCoverProps } from "@/components/list-cover";
import { packTiles, Tile, tileDice, tilePlace, TILE_ORDER } from "@/motion/tiles";

const COLS = 8, ROWS = 5;

/** A name as a number, the same every time. */
const seedOf = (name: string) => {
  const n = [...name].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return Math.imul(n ^ (n >>> 15), 2246822507) >>> 0;
};

export function ProjectCoverRackBody({ name, seed = name, empty = name === "blank" }: ProjectCoverProps) {
  const tiles = useMemo(() => {
    const n = seedOf(seed), dice = tileDice(n);
    const first = n % TILE_ORDER.length, second = (first + 1 + (n >>> 8) % (TILE_ORDER.length - 1)) % TILE_ORDER.length;
    return packTiles(COLS, ROWS, () => 0, n, 4).map((t) => ({ ...t, hue: TILE_ORDER[dice() < 0.7 ? first : second]! }));
  }, [seed]);
  return (
    <span aria-hidden="true" data-body="rack" className="absolute inset-0 block bg-surface-1">
      {tiles.map((t, i) => (
        <span key={i} className="absolute p-px" style={tilePlace(t, COLS, ROWS)}>
          {empty ? <span className="block size-full bg-slot" /> : <Tile hue={t.hue} tone={t.tone} className="size-full" />}
        </span>
      ))}
    </span>
  );
}
