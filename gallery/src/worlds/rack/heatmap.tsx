/**
 * Heatmap, the Rack body: the sequencer's square step cells, 1px apart, stepping in tint from pale to the full colour.
 *
 * - The cells share the width there is, up to 14.5px each, so a month shows every day from its first one, with nothing
 *   faded or out of view. In a narrow box a grid of a few rows puts each row's label and total on a line above its
 *   cells, which then take the whole width. Only a grid too long for its box (a year of weeks on a phone) scrolls, and
 *   it opens on the latest column, with no fade over the edges.
 * - Rows are 24px high when there are few, and closer when there are many, such as a week of days.
 * - A cell under the pointer or focus takes an ink outline and a flat tooltip names it. A tap pins it. Arrows move,
 *   Home and End run along a row, and with Ctrl jump to the corners.
 * - Nothing draws itself or fades in (Rack: things are there on the frame).
 */
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { HeatmapBodyProps, HeatmapHue } from "@/components/heatmap";

const PAINT: Record<HeatmapHue, readonly [tint: string, mark: string]> = {
  blue: ["var(--data-blue-tint)", "var(--data-blue)"],
  amber: ["var(--data-amber-tint)", "var(--data-amber)"],
  teal: ["var(--data-teal-tint)", "var(--data-teal)"],
  violet: ["var(--data-violet-tint)", "var(--data-violet)"],
  rose: ["var(--data-rose-tint)", "var(--data-rose)"],
  sky: ["var(--data-sky-tint)", "var(--data-sky)"],
  bubblegum: ["var(--data-bubblegum-tint)", "var(--data-bubblegum)"],
  sun: ["var(--data-sun-tint)", "var(--data-sun)"],
};
/** Empty, then the four steps. */
const steps = ([tint, mark]: readonly [string, string]) => [
  "var(--surface-1)",
  `color-mix(in oklab, ${tint} 55%, var(--surface-1))`,
  tint,
  `color-mix(in oklab, ${tint} 45%, ${mark})`,
  mark,
];

const WIDEST = 14.5;
const NARROWEST = 6;

type Cell = { r: number; c: number };

export function HeatmapRackBody({ label, rows, cols, cell, columnTicks, hue = "teal", level, cellName, valueText, summary, className }: HeatmapBodyProps) {
  const fills = steps(PAINT[hue]);
  const few = rows.length <= 4;
  const high = few ? 24 : Math.max(14, cell);
  /* A few long rows, such as a month each, have room to stack in a narrow box. */
  const stacks = few && cols <= 31;
  const hasTotals = rows.some((r) => r.total !== undefined);
  const hasTicks = !!columnTicks?.length;
  const sumId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<(Cell & { x: number; y: number }) | null>(null);
  const [tab, setTab] = useState<Cell>(() => ({ r: 0, c: Math.max(0, rows[0]!.values.reduce<number>((last, v, c) => (v === null ? last : c), 0)) }));

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth - el.clientWidth;
  }, [cols]);

  const cellOf = (target: EventTarget): [Cell, HTMLElement] | null => {
    const el = (target as HTMLElement).closest<HTMLElement>("[data-r]");
    return el ? [{ r: Number(el.dataset.r), c: Number(el.dataset.c) }, el] : null;
  };
  const show = (target: EventTarget) => {
    const hit = cellOf(target);
    const box = root.current?.getBoundingClientRect();
    if (!hit || !box || rows[hit[0].r]!.values[hit[0].c] === null) return setTip(null);
    const at = hit[1].getBoundingClientRect();
    const x = Math.max(70, Math.min(box.width - 70, at.left + at.width / 2 - box.left));
    setTip({ ...hit[0], x, y: at.top - box.top });
  };
  const onPointerMove = (e: PointerEvent) => e.pointerType !== "touch" && show(e.target);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") return setTip(null);
    const from = cellOf(e.target)?.[0];
    if (!from) return;
    const lastRow = rows.length - 1;
    const end = (r: number) => rows[r]!.values.length - 1;
    const all = e.ctrlKey || e.metaKey;
    const to: Cell | null =
      e.key === "ArrowRight" ? { r: from.r, c: Math.min(end(from.r), from.c + 1) }
      : e.key === "ArrowLeft" ? { r: from.r, c: Math.max(0, from.c - 1) }
      : e.key === "ArrowDown" ? { r: Math.min(lastRow, from.r + 1), c: from.c }
      : e.key === "ArrowUp" ? { r: Math.max(0, from.r - 1), c: from.c }
      : e.key === "Home" ? { r: all ? 0 : from.r, c: 0 }
      : e.key === "End" ? { r: all ? lastRow : from.r, c: end(all ? lastRow : from.r) }
      : null;
    if (!to) return;
    e.preventDefault();
    root.current?.querySelector<HTMLElement>(`[data-r="${to.r}"][data-c="${Math.min(to.c, end(to.r))}"]`)?.focus();
  };

  const tracks = { gridTemplateColumns: `repeat(${cols}, minmax(${stacks ? 3 : NARROWEST}px, 1fr))` };
  const gutter = (side: "start" | "end") => (
    <div aria-hidden="true" className={"flex flex-col gap-px text-small whitespace-nowrap tabular-nums " + (stacks ? "@max-[30rem]:hidden " : "") + (side === "start" ? "pr-4 text-fg-subtle" : "pl-4 text-right text-fg")}>
      {hasTicks && <span className="h-6" />}
      {rows.map((row, r) => (
        <span key={r} className="flex items-center leading-none" style={{ height: high, justifyContent: side === "end" ? "flex-end" : undefined }}>
          {side === "start" ? row.label : row.total}
        </span>
      ))}
    </div>
  );

  return (
    <div ref={root} data-body="rack" data-depth-part="heatmap" className={"@container relative grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] justify-center " + className} style={{ maxWidth: `calc(${cols * (WIDEST + 1)}px + 14rem)` }}>
      {gutter("start")}
      <div ref={scroller} className={"min-w-0 overflow-x-auto [scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin] " + (stacks ? "@max-[30rem]:col-span-3" : "")}>
        <div style={{ maxWidth: cols * (WIDEST + 1) - 1, minWidth: cols * ((stacks ? 3 : NARROWEST) + 1) - 1 }}>
          {hasTicks && (
            <div aria-hidden="true" className="grid h-6 gap-px text-small text-fg-subtle" style={tracks}>
              {columnTicks!.map((t) => (
                <span key={t.index} className="row-start-1 whitespace-nowrap" style={t.index > cols - 4 ? { gridColumnEnd: -1, justifySelf: "end" } : { gridColumnStart: t.index + 1 }}>
                  {t.label}
                </span>
              ))}
            </div>
          )}
          <div
            role="grid"
            /* One surface takes every press and finds the day under it, so a day is not its own touch target. */
            data-pointer-layer=""
            aria-label={label}
            aria-describedby={sumId}
            className="flex flex-col gap-px"
            onKeyDown={onKeyDown}
            onFocus={(e) => {
              const hit = cellOf(e.target);
              if (hit) setTab(hit[0]);
              show(e.target);
            }}
            onBlur={() => setTip(null)}
            onPointerMove={onPointerMove}
            onPointerLeave={(e) => e.pointerType !== "touch" && setTip(null)}
            onClick={(e) => show(e.target)}
          >
            {rows.map((row, r) => (
              <div key={r} role="row" className="grid gap-px" style={tracks}>
                <span role="rowheader" className="sr-only">
                  {row.label}
                </span>
                {stacks && (
                  <span aria-hidden="true" className="col-span-full hidden justify-between gap-4 py-1 text-small text-fg-subtle tabular-nums @max-[30rem]:flex">
                    <span>{row.label}</span>
                    <span className="text-fg">{row.total}</span>
                  </span>
                )}
                {row.values.map((v, c) => (
                  <span
                    key={c}
                    role="gridcell"
                    data-r={r}
                    data-c={c}
                    tabIndex={tab.r === r && tab.c === c ? 0 : -1}
                    aria-label={`${cellName(r, c)}, ${valueText(r, c)}`}
                    className={"min-w-0 focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus forced-colors:border " + (v === null ? "invisible" : tip?.r === r && tip.c === c ? "outline-2 -outline-offset-2 outline-fg" : "")}
                    style={{ gridColumnStart: c + 1, height: high, background: v === null ? undefined : fills[level(v)] }}
                  />
                ))}
                {row.total !== undefined && (
                  <span role="gridcell" className="sr-only">
                    Total {row.total}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {hasTotals ? gutter("end") : <span />}
      <div aria-hidden="true" className="col-span-2 col-start-2 mt-3 flex items-center gap-2 justify-self-end text-small whitespace-nowrap text-fg-subtle">
        <span>Less</span>
        <span className="flex gap-px">
          {fills.map((fill, i) => (
            <span key={i} className="size-3.5 forced-colors:border" style={{ background: fill }} />
          ))}
        </span>
        <span>More</span>
      </div>
      {tip && (
        <div aria-hidden="true" className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-control bg-fg px-2 py-1 text-small whitespace-nowrap text-canvas" style={{ left: tip.x, top: tip.y - 4 }}>
          {cellName(tip.r, tip.c)} <span className="tabular-nums">{valueText(tip.r, tip.c)}</span>
        </div>
      )}
      <span id={sumId} className="sr-only">
        {summary}
      </span>
    </div>
  );
}
