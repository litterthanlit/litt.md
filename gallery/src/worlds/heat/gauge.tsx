/**
 * The Gauge's Heat figure (taste/matter-principles.md, Heat): the big one, as wide as its value, narrow at `min` and
 * wide at `max` (`.matter-climb`, tokens.css). The Gauge draws it only for a `figure`: the value text is a sentence, and
 * a sentence wraps and grows with the reader's text as words do.
 *
 * - The widest figure is laid out unseen beside the live one, so the room is kept. It is the longer of the figure shown
 *   and the same words with the range's ends in place of the value.
 * - A figure too wide for the opening is set smaller until it fits, centred. It never wraps, since a number broken in two
 *   reads as two numbers, and it never crosses the ticks.
 */
import type { CSSProperties } from "react";
import type { GaugeFigureProps } from "@/components/gauge";
import { countText } from "@/motion";

/** A figure's width in ems at Saira's widest, near enough to fit it in the opening. */
const widthInEms = (text: string) => [...text].reduce((ems, c) => ems + (/\d/.test(c) ? 0.76 : c === "%" ? 0.96 : /[\s.,:'\u2212-]/.test(c) ? 0.3 : /[MW]/.test(c) ? 1.1 : 0.9), 0);

export function GaugeFigureHeat({ shown, figure, value, min, max, share }: GaugeFigureProps) {
  if (figure === undefined) return <span className="text-h2 tabular-nums text-fg">{shown}</span>;
  const widest = [figure, countText(figure, value, min), countText(figure, value, max)].reduce((a, b) => (widthInEms(b) > widthInEms(a) ? b : a));
  return (
    <span data-body="heat" className="@container flex w-full justify-center">
      <span className="matter-climb text-figure-lg tabular-nums text-fg" data-widest={widest} style={{ "--climb": share, "--climb-em": widthInEms(widest) } as CSSProperties}>
        <span>{shown}</span>
      </span>
    </span>
  );
}
