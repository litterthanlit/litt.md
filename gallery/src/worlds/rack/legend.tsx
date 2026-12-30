/**
 * Legend, the Rack body (proposals/rack.md): a row of names, each with its tile beside it.
 *
 * - Each item is a toggle button with a square tile for a swatch, in the series' hue, then the name (small, --fg) and the
 *   reading (caption, tabular, --fg-subtle). Items touch, so no pointer lands between two (the hit area has no gap); a
 *   hover fills the ink at 8%, on the instant tier.
 * - A hidden series is an empty grey tile and its name in --fg-subtle, so only colour changes: the box never changes size
 *   and the weight stays put. aria-pressed says the state.
 * - With `lines` the tile holds the chart's dash in dark ink (never colour alone, WCAG 1.4.1).
 * - The last shown item cannot be hidden: aria-disabled, the hidden note, and it keeps its tab stop. Focus is the house
 *   ring, 2px out. Forced colors gives the swatch a real border and the hidden one a dashed border.
 */
import type { LegendBodyProps, LegendHue } from "@/components/legend";
import { DATA_TILE, tileFill } from "@/motion/tiles";

const DASH: Partial<Record<LegendHue, string>> = { teal: "5 2", violet: "2 2", rose: "6 2 2 2", sky: "8 2", bubblegum: "4 1 1 1 1 1", sun: "1 1" };

/** Rack: a tile beside each name, a hidden one an empty grey tile. */
export function LegendRackBody({ label, items, lines, className, noteId, note, press, keyDown }: LegendBodyProps) {
  return (
    <div data-body="rack" role="group" aria-label={label} className={"flex flex-wrap " + className}>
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
              "matter-target relative inline-flex h-control-sm shrink-0 items-center gap-2 rounded-control px-2.5 whitespace-nowrap select-none " +
              "transition-colors duration-(--dur-instant) ease-matter [-webkit-tap-highlight-color:transparent] pointer-coarse:h-control-md " +
              "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
              (last
                ? "cursor-default"
                : "cursor-pointer hover:bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_8%,transparent)]")
            }
            onClick={(e) => press(e, item.name)}
            onKeyDown={(e) => keyDown(e, item.name)}
          >
            <span
              aria-hidden="true"
              className={"relative grid size-4 shrink-0 place-items-center forced-colors:border forced-color-adjust-none " + (shown ? "" : "bg-slot forced-colors:border-dashed")}
              style={shown ? { backgroundColor: tileFill(...DATA_TILE[hue]) } : undefined}
            >
              {lines && DASH[hue] && (
                <svg width={14} height={10} aria-hidden="true" focusable="false" className="block">
                  <line x1={0} x2={14} y1={5} y2={5} strokeWidth={2} strokeDasharray={DASH[hue]} className={shown ? "stroke-[var(--tile-ink)]" : "stroke-fg-subtle"} />
                </svg>
              )}
            </span>
            <span className={"matter-trim text-small font-title transition-colors duration-(--dur-instant) ease-matter " + (shown ? "text-fg" : "text-fg-subtle")}>
              {item.name}
            </span>
            {item.value !== undefined && <span className="matter-trim text-caption font-normal tabular-nums text-fg-subtle">{item.value}</span>}
          </button>
        );
      })}
      <span id={noteId} className="sr-only">
        {note}
      </span>
    </div>
  );
}
