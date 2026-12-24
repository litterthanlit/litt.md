/**
 * Usage, the Matte body: the money, how it compares, and the line that got there. Allowance is the same card for a limit:
 * what is left, when it is full again, one thin line.
 *
 * - One big figure on white paper. Point at the line, drag along it, or arrow through it, and the figure becomes the
 *   total by that day, with the rest of the month gone grey. Leave, or press Escape, and it is this month again.
 * - The line is one Tab stop, a slider over the days, so a screen reader hears "$548 by 14 March".
 * - Allowance has no period switch: of the limits you pass it shows the one that runs out first. "Where it went" opens
 *   the breakdown in place.
 *
 * Nothing animates. The numbers are the block's (blocks/usage.tsx): replace them there.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { AllowanceBodyProps, UsageBodyProps } from "@/blocks/usage";
import { ChevronDownIcon } from "@/components/icons";

const CARD = "matter-paper grid min-w-0 grid-cols-1 gap-8 rounded-surface p-6 text-fg @min-[24rem]:p-8";
/** 56px, and 48px on a phone. */
const FIGURE = "text-figure-lg text-[length:min(3.5rem,14cqi)]! leading-none! tracking-[-0.04em]! tabular-nums text-fg";

const dollars = (v: number) => `$${v.toLocaleString("en-US")}`;

/* The chart's own box: 100 by 100, stretched to fit, with a line that keeps its weight. */
const TOP = 3;
const BASE = 97;

export function UsageMatteBody({ spend, compared, daily, month }: UsageBodyProps) {
  const last = daily.length - 1;
  const most = Math.max(1, ...daily);
  /* The day being looked at, or null for the month so far. */
  const [day, setDay] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const at = day ?? last;
  const value = day === null ? spend : daily[day]!;
  const by = `by ${at + 1} ${month}`;

  const x = (i: number) => (last > 0 ? (i / last) * 100 : 100);
  const y = (v: number) => BASE - (v / most) * (BASE - TOP);
  const line = (from: number, to: number) => daily.slice(from, to + 1).map((v, i) => `${i ? "L" : "M"}${x(i + from).toFixed(2)} ${y(v).toFixed(2)}`).join("");

  /* A finger leaves its day up until it touches somewhere else. */
  useEffect(() => {
    if (day === null) return;
    const away = (e: PointerEvent) => {
      if (!plot.current?.contains(e.target as Node)) setDay(null);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [day]);

  const point = (e: ReactPointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width) setDay(Math.max(0, Math.min(last, Math.round(((e.clientX - box.left) / box.width) * last))));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") return setDay(null);
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, PageUp: at + 7, PageDown: at - 7, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setDay(Math.max(0, Math.min(last, to)));
  };

  return (
    <section aria-label="Spend this month" data-body="matte" className="@container w-full max-w-md min-w-0">
      <div className={CARD}>
        <div className="grid gap-3">
          <p className={FIGURE}>{dollars(value)}</p>
          <p className="text-body text-fg-muted">{day === null ? compared : `By ${at + 1} ${month}`}</p>
        </div>
        {/* Time runs left to right in every language's chart. A month with no days yet has none. */}
        {daily.length > 0 && <div
          ref={plot}
          dir="ltr"
          role="slider"
          tabIndex={0}
          aria-label="Spend by day"
          aria-valuemin={1}
          aria-valuemax={daily.length}
          aria-valuenow={at + 1}
          aria-valuetext={`${dollars(value)} ${by}`}
          onKeyDown={onKeyDown}
          onPointerMove={(e) => {
            if (e.pointerType !== "touch" || e.buttons) point(e);
          }}
          onPointerDown={point}
          onPointerLeave={(e) => {
            if (e.pointerType !== "touch" && !e.currentTarget.matches(":focus-visible")) setDay(null);
          }}
          onBlur={() => setDay(null)}
          className="relative h-33 cursor-crosshair touch-pan-y rounded-control select-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-8 focus-visible:outline-focus"
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible" fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
            {day !== null && <path d={line(at, last)} vectorEffect="non-scaling-stroke" className="stroke-line-strong forced-colors:stroke-[GrayText]" />}
            <path d={line(0, at)} vectorEffect="non-scaling-stroke" className="stroke-fg forced-colors:stroke-[CanvasText]" />
          </svg>
          <span aria-hidden="true" style={{ left: `${x(at)}%`, top: `${y(daily[at] ?? 0)}%` }} className="absolute size-2 -translate-1/2 rounded-pill bg-fg forced-colors:bg-[CanvasText]" />
        </div>}
      </div>
    </section>
  );
}

export function AllowanceMatteBody({ title, windows, windowId }: AllowanceBodyProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  /* The limit you name, or the one that runs out first. */
  const shown = windows.find((w) => w.id === windowId) ?? windows.reduce((a, b) => (b.usedPct > a.usedPct ? b : a));
  const left = 100 - Math.max(0, Math.min(100, Math.round(shown.usedPct)));

  return (
    <section aria-label={title} data-body="matte" data-depth-part="allowance" className="@container w-full max-w-md min-w-0">
      <div className={CARD}>
        <div className="grid gap-3">
          <p className={FIGURE}>{left}% left</p>
          <p className="text-body text-fg-muted">{shown.back ?? shown.reset ?? shown.summary}</p>
        </div>
        <ThinLine label={`${title}, ${shown.label}`} pct={left} text={`${left}% left, ${shown.summary} used`} />
        {shown.items.length > 0 && (
          <div className="-my-3 grid gap-3">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={listId}
              onClick={() => setOpen((v) => !v)}
              className="matter-press matter-target relative flex min-h-11 cursor-pointer items-center gap-2 justify-self-start rounded-control text-body text-fg-muted [-webkit-tap-highlight-color:transparent] hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
            >
              Where it went
              <ChevronDownIcon size={12} className={"shrink-0 " + (open ? "rotate-180" : "")} />
            </button>
            <ul id={listId} hidden={!open} className="m-0 list-none gap-3 p-0 pb-3 text-body not-[[hidden]]:grid">
              {shown.items.map((item) => (
                <li key={item.label} className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="min-w-0 text-fg [overflow-wrap:anywhere]">{item.label}</span>
                  <span className="tabular-nums text-fg-muted">{item.amount}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/** A share as one thin line in ink. The words beside it say the number. */
export function ThinLine({ label, pct, text }: { label: string; pct: number; text: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-valuetext={text}
      className="h-[3px] overflow-hidden rounded-pill bg-[color-mix(in_oklab,var(--fg)_14%,transparent)] forced-colors:h-2 forced-colors:border"
    >
      <div style={{ width: `${pct}%` }} className="h-full rounded-pill bg-fg forced-colors:bg-[CanvasText]" />
    </div>
  );
}
