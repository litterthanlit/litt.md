/**
 * Usage, the Rack body: the money as area. The month is one field of plain tiles, a hue for each model, and a tile four times
 * the size cost four times as much.
 *
 * - Point at a tile, or at a name under it, and the figure becomes that model's: its tiles keep their colour, the rest go
 *   dark, and the tile in hand comes apart into four.
 * - The key switches to last month on the same scale, so a cheaper month leaves part of the field empty.
 * - The list names every model beside its tile with its spend, so colour is never the only way to tell them apart. A
 *   press on a name holds it, for touch and the keyboard.
 */
import { useId, useMemo, useState } from "react";
import { Segmented } from "@/components/segmented";
import type { UsageBodyProps } from "@/blocks/usage";
import { packTiles, Tile, tilePlace, TileQuad, type TileHue } from "@/motion/tiles";

const COLS = 16;
const ROWS = 8;
const HUES: TileHue[] = ["lilac", "blue", "mint", "pink", "orange", "green"];
const hueOf = (i: number) => HUES[i % HUES.length]!;
const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** The field for one month: cells in columns from the left, so each model is one block, packed into squares. */
function field(values: number[], scale: number) {
  const each = scale / (COLS * ROWS);
  let run = 0;
  const ends = values.map((v) => (run += v));
  return packTiles(COLS, ROWS, (c, r) => {
    const at = ends.findIndex((end) => (c * ROWS + r + 0.5) * each < end);
    return at < 0 ? null : at;
  }, 27);
}

export function UsageRackBody({ spend, compared, rack }: UsageBodyProps) {
  const id = useId();
  const models = rack?.models;
  const [month, setMonth] = useState("now");
  const [over, setOver] = useState<{ model: number; tile?: number } | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const now = month === "now";
  const values = useMemo(() => (models ?? []).map((m) => (now ? m.spend : m.before)), [models, now]);
  const before = sum((models ?? []).map((m) => m.before));
  const scale = Math.max(spend, before, 1);
  const tiles = useMemo(() => field(values, scale), [values, scale]);
  const picked = over?.model ?? held;
  return (
    <section data-body="rack" aria-labelledby={id} className="@container w-full max-w-md min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-surface bg-surface-1 p-[min(1.25rem,9cqi)] text-fg forced-colors:border">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            <h3 id={id} className="sr-only">
              Spend
            </h3>
            <p className="text-figure text-[length:min(2rem,23cqi)]! tabular-nums">{dollars(picked === null ? sum(values) || spend : values[picked]!)}</p>
            <p className="text-small text-fg-subtle">{picked !== null ? models![picked]!.name : now ? compared : "Spent last month"}</p>
          </div>
          <Segmented label="Month" value={month} onValueChange={(v) => { setMonth(v); setOver(null); }} options={[{ value: "before", label: "Last month" }, { value: "now", label: "This month" }]} />
        </div>

        <div aria-hidden="true" className="relative aspect-2/1 forced-colors:border" onPointerLeave={() => setOver(null)}>
          {tiles.map((t, i) => (
            <span key={`${month}-${i}`} className="block pr-0.5 pb-0.5" style={tilePlace(t, COLS, ROWS)} onPointerEnter={(e) => e.pointerType === "mouse" && setOver({ model: t.value, tile: i })}>
              {over?.tile === i ? <TileQuad hue={hueOf(t.value)} open /> : <Tile hue={picked === null || picked === t.value ? hueOf(t.value) : "off"} tone={t.tone} className="size-full" />}
            </span>
          ))}
        </div>

        <ul role="list" className="m-0 grid list-none p-0 text-small">
          {(models ?? []).map((m, i) => (
            <li key={m.name}>
              <button
                type="button"
                aria-pressed={held === i}
                onClick={() => setHeld(held === i ? null : i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOver({ model: i })}
                onPointerLeave={() => setOver(null)}
                className="group flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-3 rounded-control text-start focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
              >
                <Tile hue={hueOf(i)} className="size-4 shrink-0" />
                <span className="min-w-0 flex-1 underline-offset-4 group-hover:underline group-aria-pressed:underline">{m.name}</span>
                <span className="shrink-0 tabular-nums">{dollars(values[i]!)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The allowance's bar: Slider's square bar with an ink end, and the danger mark once the limit is near. */
export const allowanceRackRail = {
  track: "h-2 overflow-hidden bg-slot shadow-[inset_0_0_0_1px_rgba(0,0,0,0.3)] forced-colors:border",
  fill: "block h-full bg-slot-fill bg-[linear-gradient(to_left,var(--fg)_2px,transparent_2px)] forced-colors:bg-[CanvasText]",
  near: "block h-full bg-danger-mark bg-[linear-gradient(to_left,var(--fg)_2px,transparent_2px)] forced-colors:bg-[CanvasText]",
};
