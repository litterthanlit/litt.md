/**
 * Distribution, the Rack body: each part is one square tile, and the area of the square is its share. They stand side by
 * side on one floor, so the biggest is seen before a number is read.
 *
 * The list under them is the text a screen reader hears, so colour is never the only way to tell a part.
 */
import type { DistributionBodyProps } from "@/components/distribution";
import { Tile, TILE_ORDER } from "@/motion/tiles";

export function DistributionRackBody({ labelId, label, parts, other, format, className }: DistributionBodyProps) {
  const top = parts[0]!;
  const side = (v: number) => Math.sqrt(Math.max(0, v));
  const floor = parts.reduce((sum, p) => sum + side(p.value), 0) || 1;
  const hue = (name: string, i: number) => (name === other ? "mint" : TILE_ORDER[i % TILE_ORDER.length]!);
  return (
    <div role="group" aria-labelledby={labelId} data-body="rack" className={"grid min-w-0 gap-4 " + className}>
      <div className="grid gap-1">
        <span id={labelId} className="text-small text-fg-subtle">
          {label}
        </span>
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <span className="whitespace-nowrap text-figure-lg tabular-nums text-fg">{format(top.value)}</span>
          <span className="min-w-0 text-body text-fg [overflow-wrap:anywhere]">{top.name}</span>
        </p>
      </div>
      <div aria-hidden="true" className="flex items-end">
        {parts.map((p, i) => (
          <Tile key={p.name} hue={hue(p.name, i)} className="aspect-square min-w-0 forced-colors:border" style={{ width: `${(side(p.value) / floor) * 100}%` }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-small text-fg-subtle">
        {parts.map((p, i) => (
          <li key={p.name} className="flex min-w-0 items-center gap-2">
            <Tile hue={hue(p.name, i)} className="size-4 shrink-0 forced-colors:border" />
            <span className="min-w-0 truncate">{p.name}</span>
            <span className="tabular-nums text-fg">{format(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
