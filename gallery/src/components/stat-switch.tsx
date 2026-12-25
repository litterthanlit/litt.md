"use client";
/**
 * StatSwitch: a few headline numbers in one tray. The pressed number is the white key and gets one large line under
 * it, so the others wait until they are pressed. The loud thing is the key.
 *
 * - The numbers are a Segmented's radios, so arrows move between them and a screen reader hears one group. On a narrow
 *   container they stand two by two in the same tray.
 * - Under the tray: what changed, in words, at the left; the period at the right. Then the line, over one base line.
 * - The line is read by pointing, dragging a finger or, from the keyboard, with the arrows: the period gives way to the
 *   day and its value, and a thin guide drops to the base line. Nothing moves on arrival or on a key.
 */
import { useId, useState, type PointerEvent } from "react";
import { Segmented } from "@/components/segmented";
import { Sparkline } from "@/components/sparkline";
import { deltaMark } from "@/components/stat";

export type StatSwitchItem = {
  /** What the number measures: "Deploys this week". It also tells the items apart. */
  label: string;
  /** The number as it is read: "38", "99.98%". */
  value: string;
  /** What changed, with the direction in words: "Up 12% on last week". */
  change?: string;
  /** The stretch the line covers: "Last 14 days". */
  period: string;
  /** The line, oldest first: each point's name and value. Use real figures; two are enough for a line. */
  points: { label: string; value: number }[];
  /** Writes a point's value when the line is read. */
  format?: (value: number) => string;
};

export type StatSwitchProps = {
  /** Names the group of numbers for a screen reader: "This week". */
  label: string;
  /** Two to four numbers. */
  stats: StatSwitchItem[];
  /** Extra classes, such as a width. It fills its container. */
  className?: string;
};

const HEIGHT = 132;
/* The Sparkline's own ends: its first point half a stroke in, its last at the bead's centre. */
const START = 1;
const END = 5;

/* Segmented's tray and radios, drawn tall: the sliding block is put away and the chosen number is itself the key. */
const TRAY =
  "w-full [&>div]:grid [&>div]:h-auto [&>div]:grid-flow-row [&>div]:grid-cols-2 [&>div]:gap-0 [&>div]:rounded-surface [&>div]:p-1 " +
  "@min-[30rem]:[&>div]:flex [&>div>span]:hidden [&>div>label]:min-w-0! [&>div]:overflow-visible " +
  "[&_label]:block [&_label]:h-auto [&_label]:grow [&_label]:rounded-control [&_label]:px-3.5 [&_label]:py-3 [&_label]:text-left [&_label]:font-normal " +
  "[&_label[data-chosen]]:bg-block [&_label[data-chosen]]:shadow-[0_3px_0_color-mix(in_oklab,var(--slot-fill)_60%,var(--block)),var(--block-lift)] " +
  "[&_label[data-chosen]]:mb-[3px] forced-colors:[&_label[data-chosen]]:border-2";

export function StatSwitch({ label, stats, className = "" }: StatSwitchProps) {
  const id = useId();
  const [picked, setPicked] = useState(stats[0]?.label);
  const [at, setAt] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const stat = stats.find((s) => s.label === picked) ?? stats[0];
  if (!stat) return null;
  const n = stat.points.length;
  const values = stat.points.map((p) => p.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const point = at === null ? undefined : stat.points[at];
  const write = stat.format ?? String;
  const reading = point ? `${point.label} · ${write(point.value)}` : null;
  const x = (i: number) => START + (n > 1 ? (i * (width - START - END)) / (n - 1) : width - START - END);

  const read = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setWidth(box.width);
    const share = (e.clientX - box.left - START) / Math.max(1, box.width - START - END);
    setAt(Math.round(Math.min(1, Math.max(0, share)) * (n - 1)));
  };

  return (
    <div data-body="press" className={"@container w-full min-w-0 " + className}>
      <Segmented
        label={label}
        value={stat.label}
        onValueChange={(v) => {
          setPicked(v);
          setAt(null);
        }}
        className={TRAY}
        options={stats.map((s) => ({
          value: s.label,
          label: (
            <span className="grid gap-1 whitespace-normal">
              <span className="text-small">{s.label}</span>
              <span className="text-figure-lg tabular-nums">{s.value}</span>
            </span>
          ),
        }))}
      />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-small text-fg-muted">
        <span className="inline-flex items-center gap-1.5">
          {stat.change && deltaMark(stat.change, "neutral")}
          {stat.change}
        </span>
        <span aria-hidden="true" className="ms-auto tabular-nums">
          {reading ?? stat.period}
        </span>
      </div>
      {/* One range lies over the line: the arrows step through it, and a finger or a pointer reads where it is. */}
      <div
        className="relative mt-3 touch-pan-y rounded-control has-[:focus-visible]:outline-(length:--focus-width) has-[:focus-visible]:outline-offset-(--focus-gap) has-[:focus-visible]:outline-focus"
        onPointerMove={read}
        onPointerDown={read}
        onPointerLeave={(e) => e.pointerType !== "touch" && setAt(null)}
      >
        {point && <span aria-hidden="true" className="absolute bottom-0 h-full w-px bg-line-strong" style={{ left: x(at!) }} />}
        <Sparkline
          key={stat.label}
          label={`${stat.label}, ${stat.period.toLowerCase()}`}
          values={values}
          formatValue={write}
          hue="blue"
          height={HEIGHT}
          min={low - (high - low) * 0.25}
          className="relative"
        />
        <label htmlFor={id} className="sr-only">
          {stat.label}, one point at a time
        </label>
        <input
          id={id}
          type="range"
          min={0}
          max={n - 1}
          value={at ?? n - 1}
          aria-valuetext={`${(point ?? stat.points[n - 1]!).label}, ${write((point ?? stat.points[n - 1]!).value)}`}
          onChange={(e) => {
            setWidth(e.currentTarget.parentElement!.clientWidth);
            setAt(Number(e.currentTarget.value));
          }}
          onFocus={(e) => {
            if (!e.currentTarget.matches(":focus-visible")) return;
            setWidth(e.currentTarget.parentElement!.clientWidth);
            setAt(n - 1);
          }}
          onBlur={() => setAt(null)}
          className="pointer-events-none absolute inset-0 size-full opacity-0"
        />
      </div>
    </div>
  );
}
