/**
 * Gauge, the Rack body: a dome of square tiles that fills from one foot to the other, with the figure large in the opening.
 * The last tenth of the dome is red and the stretch before it orange, so the end is seen coming. The tiles that are not
 * reached yet are plain ground.
 */
import type { GaugeBodyProps } from "@/components/gauge";
import { packTiles, tileFill } from "@/motion/tiles";

const COLS = 28;
const ROWS = 14;
/* The dome is the same on every load: its cells, packed into tiles of one or two, each with the share it stands at. */
const DOME = packTiles(COLS, ROWS, (c, r) => {
  const d = Math.hypot(c + 0.5 - COLS / 2, ROWS - r - 0.5);
  return d < ROWS && d > ROWS - 3.4 ? 0 : null;
}, 9, 2).map((t) => ({ ...t, share: 1 - Math.atan2(ROWS - t.y - t.size / 2, t.x + t.size / 2 - COLS / 2) / Math.PI }));

export function GaugeRackBody({ label, shown, caption, captionId, share, size, meter, className }: GaugeBodyProps) {
  return (
    <div {...meter} data-body="rack" className={"@container relative w-full " + className} style={{ maxWidth: Math.round(size * 1.1) }}>
      <svg viewBox={`0 0 ${COLS} ${ROWS}`} aria-hidden="true" focusable="false" shapeRendering="crispEdges" className="block h-auto w-full">
        {DOME.map((t) => {
          const lit = share > 0 && t.share <= share;
          return (
            <rect
              key={`${t.x}-${t.y}`}
              x={t.x}
              y={t.y}
              width={t.size}
              height={t.size}
              className={lit ? "forced-colors:fill-[CanvasText]!" : "fill-slot forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText] forced-colors:[stroke-width:0.1]"}
              style={lit ? { fill: tileFill(t.share > 0.9 ? "red" : t.share > 0.7 ? "orange" : "blue", t.tone) } : undefined}
            />
          );
        })}
      </svg>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex flex-col items-center px-[16%] text-center">
        <span className="text-small text-fg-subtle">{label}</span>
        <span className="text-figure text-[length:min(var(--type-figure-size),14cqi)]! tabular-nums text-fg">{shown}</span>
        {caption && (
          <span id={captionId} className="text-small text-fg-subtle">
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}
