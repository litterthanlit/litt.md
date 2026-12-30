/**
 * Range chart, the Device dress: the fader under the bars, and the bars answering the finger.
 *
 * - The rail is the Slider's groove, lit in the ink over the range, with the Slider's cap at each end. A held cap sinks
 *   onto its skirt and its line lights orange: a hand is on it.
 * - Under a pointer the bar it is on stands widest and its neighbours swell a little, as the Chart's dots do; a plate
 *   above names it.
 * - A segment that matches the range is a key that stays down with an ink bar under its words, as the Segmented's does.
 */
import type { RangeChartDress } from "@/components/range-chart";

const CAP = "rounded-[calc(var(--radius-control)-4px)] forced-colors:border forced-colors:bg-[Highlight] ";

export const rangeChartDeviceDress: RangeChartDress = {
  barMax: 6,
  round: false,
  bar: {
    on: "fill-fg",
    dimmed: "fill-[color-mix(in_oklab,var(--fg)_55%,transparent)]",
    hovered: "fill-fg",
    out: "fill-[color-mix(in_oklab,var(--fg)_22%,transparent)]",
  },
  swell: [2.2, 1.6, 1.25],
  rail: "h-2 rounded-pill bg-slot shadow-(--slot-shade)",
  fill: "bg-lamp-on shadow-(--slot-fill-shade)",
  cap: { box: "h-7 w-4.5", face: CAP + "bg-cap shadow-(--key-lift)", held: CAP + "bg-cap-held shadow-(--block-press)" },
  grip: "bg-cap-grip inset-y-1.5! w-0.5! rounded-pill",
  lit: "bg-accent! shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)]",
  segment:
    "bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] shadow-(--block-press) after:absolute after:bottom-1 after:left-1/2 after:h-0.5 after:w-3.5 after:-translate-x-1/2 after:rounded-pill after:bg-fg",
  tip: "whitespace-nowrap rounded-control bg-surface-3 shadow-tooltip",
  guide: "hidden",
  reset: "",
};
