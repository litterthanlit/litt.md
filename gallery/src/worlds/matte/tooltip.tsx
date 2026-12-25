/**
 * Tooltip, Matte's body: an ink chip, the way a key is, at the 10px chip corner with no border. The words are white
 * (the ink's own opposite, so they flip in dark mode) at 380 and 12px on a 16px line, 5px by 10px of padding, 240px at
 * most; a key is a keycap of its own on the ink, a step quieter. It waits as tooltip.tsx says (the reference's
 * labels wait 350ms; Matter's hover intent is 500ms, kept so every world waits alike).
 *
 * - It grows from the trigger's side over 180ms of cubic-bezier(.23, 1, .32, 1): from 0.97 and a 3px nudge toward the
 *   trigger, fading in, with its transform-origin on the trigger (Radix's). A tooltip opened by keyboard focus, or
 *   inside the skip window, appears in place. The exit is quicker (135ms). Reduced motion shows and hides it at once.
 */
import { motion } from "motion/react";
import { useMatteMotion } from "@/motion/deal";
import type { TooltipBodyProps } from "@/components/tooltip";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/** The nudge in px: three, toward the trigger, as the reference's tip moves from 3px below to rest. */
const NUDGE = 3;

export function TooltipMatteBody({ side, content, keys, instant }: TooltipBodyProps) {
  const calm = useMatteMotion();
  const from = side === "top" ? { y: NUDGE } : side === "bottom" ? { y: -NUDGE } : side === "left" ? { x: NUDGE } : { x: -NUDGE };
  return (
    <motion.div
      data-body="matte"
      data-depth-part="tooltip"
      className="flex max-w-60 origin-(--radix-tooltip-content-transform-origin) items-center gap-2 rounded-[calc(var(--radius-control)-4px)] bg-(--matte-ink) px-2.5 py-1.5 text-caption font-normal text-(--matte-on-ink) shadow-(--matte-ink-shadow) forced-colors:border"
      initial={instant || calm.reduced ? false : { opacity: 0, scale: calm.grow, ...from }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0, transition: calm.menuIn }}
      exit={{ opacity: 0, scale: calm.grow, transition: calm.menuOut }}
    >
      <span className="min-w-0 text-pretty">{content}</span>
      {keys && (
        <kbd className="inline-grid h-4 min-w-4 shrink-0 place-items-center rounded-[calc(var(--radius-control)-8px)] bg-[color-mix(in_oklab,var(--matte-on-ink)_16%,transparent)] px-1 font-sans text-caption font-normal leading-none text-(--matte-on-ink)">
          {keys}
        </kbd>
      )}
    </motion.div>
  );
}

/** The label's look, shared by the charts that place their own. */
export const CHIP =
  "rounded-[calc(var(--radius-control)-4px)] bg-(--matte-ink) px-2.5 py-1.5 text-caption font-normal whitespace-nowrap text-(--matte-on-ink)! shadow-(--matte-ink-shadow) forced-colors:border **:text-inherit";

export type Point = {
  /** The day or name. Empty where the chart has none. */
  name: string;
  /** The number, written out. */
  value: string;
  /** Where the label stands, 0 to 1 across the chart. */
  x: number;
  /** Where this point's share of the width ends, 0 to 1. */
  end: number;
};

const said = (p: Point) => (p.name ? `${p.name}, ${p.value}` : p.value);

export function PointReader({ label, points }: { label: string; points: Point[] }) {
  const [at, setAt] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const n = points.length;
  const on = at === null ? undefined : points[at];

  /* A finger leaves its label up until it touches somewhere else. */
  useEffect(() => {
    if (at === null) return;
    const away = (e: globalThis.PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAt(null);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [at]);

  const under = (e: PointerEvent) => {
    const box = ref.current!.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const i = points.findIndex((p) => x <= p.end);
    return i < 0 ? n - 1 : i;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") return setAt(null);
    const from = at ?? n - 1;
    const to = e.key === "ArrowRight" || e.key === "ArrowUp" ? from + 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? from - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setAt(Math.max(0, Math.min(n - 1, to)));
  };

  if (!n) return null;
  return (
    <>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={n}
        aria-valuenow={(at ?? n - 1) + 1}
        aria-valuetext={said(on ?? points[n - 1]!)}
        onPointerMove={(e) => {
          if (e.pointerType !== "touch" || e.buttons) setAt(under(e));
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "touch") setAt(under(e));
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch" && !ref.current?.matches(":focus-visible")) setAt(null);
        }}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) setAt((was) => was ?? n - 1);
        }}
        onBlur={() => setAt(null)}
        onKeyDown={onKeyDown}
        /* At least 24px tall under a pointer and 44px under a finger, however low the chart is. */
        className="absolute top-1/2 left-0 h-[max(100%,1.5rem)] w-full -translate-y-1/2 touch-pan-y rounded-control select-none pointer-coarse:h-[max(100%,2.75rem)] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
      />
      {on && (
        /* Shifted by its own width as far as the point is along, so it never leaves the chart's sides. */
        <span aria-hidden="true" data-point-label="" style={{ left: `${on.x * 100}%`, transform: `translateX(${-on.x * 100}%)` }} className={"pointer-events-none absolute bottom-[calc(100%+0.5rem)] z-10 flex gap-2 tabular-nums " + CHIP}>
          {on.name && <span>{on.name}</span>}
          <span>{on.value}</span>
        </span>
      )}
    </>
  );
}

/** Points for parts that lie side by side, each as wide as its share. */
export function partPoints(parts: { name: string; value: string; weight: number }[]): Point[] {
  const whole = parts.reduce((s, p) => s + p.weight, 0) || 1;
  let run = 0;
  return parts.map((p) => {
    const from = run / whole;
    run += p.weight;
    return { name: p.name, value: p.value, x: from + p.weight / whole / 2, end: run / whole };
  });
}
