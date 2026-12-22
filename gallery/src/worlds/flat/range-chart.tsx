/**
 * Range chart, the Flat (Depth) dress: the bars are the data and the rail is glass, because a hand takes it.
 *
 * - The bars in the range are the one data colour, as in the Chart, and end round at the top. The bars outside it step
 *   back to grey; under the pointer the others fade so the one read stands out.
 * - The rail is the Slider's: a thin recessed tube (--flat-tube) with Depth blue glass over the range (--flat-tube-fill)
 *   and a glass bead at each end (--flat-bead), which squeezes a little while a hand holds it.
 * - The readout over a bar floats, so it is frosted, and a wide bar needs no line under it. Whole range shows only while the range is narrowed; its room is kept.
 */
import type { RangeChartDress } from "@/components/range-chart";

const BEAD = "rounded-pill bg-(image:--flat-bead) shadow-(--flat-bead-lift)";

export const rangeChartFlatDress: RangeChartDress = {
  barMax: 10,
  round: true,
  bar: {
    on: "fill-data-blue",
    dimmed: "fill-[color-mix(in_oklab,var(--data-blue)_45%,transparent)]",
    hovered: "fill-data-blue",
    out: "fill-[color-mix(in_oklab,var(--fg)_14%,transparent)]",
  },
  rail: "h-2 rounded-pill bg-(image:--flat-tube) shadow-(--flat-tube-well)",
  fill: "bg-(image:--flat-tube-fill) shadow-(--flat-tube-fill-lift)",
  cap: { box: "size-5", face: BEAD + " transition-[scale] duration-(--dur-instant) ease-matter", held: BEAD + " scale-85 transition-[scale] duration-(--dur-instant) ease-matter" },
  grip: "bg-transparent",
  tip: "whitespace-nowrap rounded-pill bg-(--flat-float-tint-solid) shadow-[var(--flat-float-ring),var(--flat-float-cast)] forced-colors:border",
  guide: "hidden",
  reset: "disabled:invisible",
};
