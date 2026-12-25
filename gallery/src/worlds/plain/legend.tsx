/**
 * Legend, the Plain body: each series is its name in ink with a square swatch in its hue, on the page.
 *
 * - No tray, no fill, no corner. A link's answer under the hand: the name takes an underline.
 * - A shown series is a filled 8px square and its word in --fg; a hidden one is the square as a 1px outline and the word in
 *   --fg-muted, so only color changes and the weight never does.
 * - Blue, the first series, is the ink itself, as the chart draws it, and rose, the fifth, takes the strength blue leaves free.
 * - With `lines` the square is the 12px rail cut as the chart dashes the line (never color alone, WCAG 1.4.1).
 * - The last shown series cannot be hidden: aria-disabled and the hidden note. Focus is the house ring.
 */
import type { LegendBodyProps, LegendHue } from "@/components/legend";

const FILL: Record<LegendHue, string> = {
  blue: "fill-fg",
  amber: "fill-data-amber",
  teal: "fill-data-teal",
  violet: "fill-data-violet",
  rose: "fill-data-blue",
  sky: "fill-data-sky",
  bubblegum: "fill-data-bubblegum",
  sun: "fill-data-sun",
};
const LINE: Record<LegendHue, string> = {
  blue: "stroke-fg",
  amber: "stroke-data-amber",
  teal: "stroke-data-teal",
  violet: "stroke-data-violet",
  rose: "stroke-data-blue",
  sky: "stroke-data-sky",
  bubblegum: "stroke-data-bubblegum",
  sun: "stroke-data-sun",
};
const DASH: Partial<Record<LegendHue, string>> = { teal: "5 2", violet: "2 2", rose: "6 2 2 2", sky: "8 2", bubblegum: "4 1 1 1 1 1", sun: "1 1" };

/** Plain: words with a square swatch. */
export function LegendPlainBody({ label, items, lines, className, noteId, note, press, keyDown }: LegendBodyProps) {
  return (
    <div data-body="plain" role="group" aria-label={label} className={"flex flex-wrap gap-x-2 " + className}>
      {items.map((item) => {
        const { shown, hue, last } = item;
        return (
          <button
            key={item.name}
            type="button"
            aria-pressed={shown}
            aria-disabled={last || undefined}
            aria-describedby={last ? noteId : undefined}
            aria-keyshortcuts="Alt+Enter"
            className={
              "matter-target relative inline-flex h-control-sm shrink-0 items-center gap-2 px-2 whitespace-nowrap select-none text-small " +
              "[-webkit-tap-highlight-color:transparent] pointer-coarse:h-control-md " +
              "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
              (last
                ? "cursor-default"
                : "group cursor-pointer")
            }
            onClick={(e) => press(e, item.name)}
            onKeyDown={(e) => keyDown(e, item.name)}
          >
            {lines && DASH[hue] ? (
              <svg width={12} height={8} aria-hidden="true" focusable="false" className="shrink-0">
                <line x1={0} x2={12} y1={4} y2={4} strokeWidth={shown ? 3 : 1} strokeDasharray={DASH[hue]} className={shown ? LINE[hue] : "stroke-fg-muted"} />
              </svg>
            ) : (
              <svg width={8} height={8} aria-hidden="true" focusable="false" className="shrink-0">
                <rect x={0.5} y={0.5} width={7} height={7} className={shown ? LINE[hue] + " " + FILL[hue] + " forced-colors:fill-[CanvasText]" : "fill-none stroke-fg-muted"} />
              </svg>
            )}
            <span className={"matter-trim underline-offset-4 group-hover:underline " + (shown ? "text-fg" : "text-fg-muted")}>{item.name}</span>
            {item.value !== undefined && <span className="matter-trim tabular-nums text-fg-muted">{item.value}</span>}
          </button>
        );
      })}
      <span id={noteId} className="sr-only">
        {note}
      </span>
    </div>
  );
}
