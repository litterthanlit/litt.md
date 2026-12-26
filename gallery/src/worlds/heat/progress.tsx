/**
 * Progress, Heat's body (taste/matter-principles.md, Heat): the slider's square dashes, filled from the left. While the
 * amount is not known, a short run of lit dashes steps along them. HeatDashes is the row on its own, for Heat's other
 * meters.
 */
import { useEffect, useId, useState } from "react";
import type { ProgressBodyProps } from "@/components/progress";
import { useMotionDial } from "@/motion";

export type HeatDashesProps = {
  /** How many dashes. */
  count: number;
  /** Which are lit, or how many from the start. */
  on: number | ((index: number) => boolean);
  /** The lit dashes' classes. */
  lit?: string;
  /** Classes for the row: its height and gap. */
  className?: string;
};

/** A row of square dashes. Decorative: the part that draws it says the value. */
export function HeatDashes({ count, on, lit = "bg-accent-text", className = "h-3 gap-[3px]" }: HeatDashesProps) {
  const isOn = typeof on === "number" ? (i: number) => i < on : on;
  return (
    <span aria-hidden="true" className={"flex min-w-0 " + className}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} data-on={isOn(i) ? "" : undefined} className={"flex-1 " + (isOn(i) ? lit + " forced-colors:bg-[CanvasText]" : "bg-line-strong forced-colors:border")} />
      ))}
    </span>
  );
}

const DASHES = 20;
const RUN = 5;

/** A dashed row that fills with the work. */
export function ProgressHeatBody({ label, max, share, known, reading, done }: ProgressBodyProps) {
  const labelId = useId();
  const { reduced } = useMotionDial();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (known || reduced) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % (2 * (DASHES - RUN))), 90);
    return () => window.clearInterval(id);
  }, [known, reduced]);
  const start = step <= DASHES - RUN ? step : 2 * (DASHES - RUN) - step;
  /* Never empty once it has begun, and never full before it is done. */
  const filled = done ? DASHES : share > 0 ? Math.max(1, Math.min(DASHES - 1, Math.round(share * DASHES))) : 0;
  return (
    <div data-body="heat" className="grid min-w-0 grid-cols-1 gap-2.5">
      <div className="flex items-baseline justify-between gap-4">
        <span id={labelId} className="min-w-0 truncate text-small text-fg-subtle">
          {label}
        </span>
        {reading && <span className="shrink-0 text-small font-title tabular-nums text-fg">{reading}</span>}
      </div>
      <div
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={known ? Math.round(share * max) : undefined}
        aria-valuetext={reading || undefined}
      >
        <HeatDashes count={DASHES} on={known ? filled : (i) => i >= start && i < start + RUN} />
      </div>
    </div>
  );
}
