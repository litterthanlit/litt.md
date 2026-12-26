/**
 * Legend, the Matte body: each series is its name in ink with a small round dot in its hue, straight on the paper.
 *
 * - No tray and no fill at rest; under the hand a soft grey wash at the control radius.
 * - A shown series is a filled 8px dot and its word in --fg; a hidden one is the dot as an outline and the word in
 *   --fg-muted, so only color changes and the weight never does.
 * - With `lines` the dot is the 12px rail cut as the chart dashes the line (never color alone, WCAG 1.4.1).
 * - The last shown series cannot be hidden: aria-disabled and the hidden note. Focus is the house ring.
 */
import type { LegendBodyProps, LegendHue } from "@/components/legend";

const MARK: Record<LegendHue, string> = {
  blue: "bg-data-blue",
  amber: "bg-data-amber",
  teal: "bg-data-teal",
  violet: "bg-data-violet",
  rose: "bg-data-rose",
  sky: "bg-data-sky",
  bubblegum: "bg-data-bubblegum",
  sun: "bg-data-sun",
};
const LINE: Record<LegendHue, string> = {
  blue: "stroke-data-blue",
  amber: "stroke-data-amber",
  teal: "stroke-data-teal",
  violet: "stroke-data-violet",
  rose: "stroke-data-rose",
  sky: "stroke-data-sky",
  bubblegum: "stroke-data-bubblegum",
  sun: "stroke-data-sun",
};
const DASH: Partial<Record<LegendHue, string>> = { teal: "5 2", violet: "2 2", rose: "6 2 2 2", sky: "8 2", bubblegum: "4 1 1 1 1 1", sun: "1 1" };

/** Matte: words in ink with a dot, on the paper. */
export function LegendMatteBody({ label, items, lines, className, noteId, note, press, keyDown }: LegendBodyProps) {
  return (
    <div data-body="matte" role="group" aria-label={label} className={"flex flex-wrap gap-x-1 " + className}>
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
              "matter-target relative inline-flex h-control-sm shrink-0 items-center gap-2 rounded-control px-2.5 whitespace-nowrap select-none text-small " +
              "[-webkit-tap-highlight-color:transparent] pointer-coarse:h-control-md " +
              "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
              (last
                ? "cursor-default"
                : "cursor-pointer hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]")
            }
            onClick={(e) => press(e, item.name)}
            onKeyDown={(e) => keyDown(e, item.name)}
          >
            {lines && DASH[hue] ? (
              <svg width={12} height={8} aria-hidden="true" focusable="false" className="shrink-0">
                <line x1={0} x2={12} y1={4} y2={4} strokeWidth={shown ? 3 : 1} strokeDasharray={DASH[hue]} className={shown ? LINE[hue] : "stroke-fg-muted"} />
              </svg>
            ) : (
              <span
                aria-hidden="true"
                className={"size-2 shrink-0 rounded-pill border forced-colors:border-[CanvasText] " + (shown ? "border-transparent " + MARK[hue] : "border-fg-muted")}
              />
            )}
            <span className={"matter-trim " + (shown ? "text-fg" : "text-fg-muted")}>{item.name}</span>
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
