/**
 * Heatmap, the Rack body: the sequencer's square step cells, 1px apart, stepping in tint from pale to the full colour.
 *
 * - The cells share the width there is, up to 14.5px each, so a month shows every day from its first one, with nothing
 *   faded or out of view. In a narrow box a grid of a few rows puts each row's label and total on a line above its
 *   cells, which then take the whole width. Only a grid too long for its box (a year of weeks on a phone) scrolls, and
 *   it opens on the latest column, with no fade over the edges.
 * - Rows are 24px high when there are few, and closer when there are many, such as a week of days.
 * - One layer over the cells takes every press and finds the day under it, so a finger anywhere on a day reads it and a
 *   finger that slides reads each day it crosses. The day stays named until a tap elsewhere or a second tap on it. Where
 *   the grid scrolls, a drag scrolls it and a tap reads. The cell takes an ink outline and a flat tooltip names it.
 * - Arrows move, Home and End run along a row, and with Ctrl jump to the corners.
 * - Nothing draws itself or fades in (Rack: things are there on the frame).
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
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
const same = (a: Cell | null, b: Cell | null) => a?.r === b?.r && a?.c === b?.c;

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
  const grid = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  /* Named by a pointer, or by the keyboard: the pointer's wins. */
  const [point, setPoint] = useState<Cell | null>(null);
  const [focused, setFocused] = useState<Cell | null>(null);
  const [scrolls, setScrolls] = useState(false);
  const [moved, setMoved] = useState(0);
  const named = point ?? focused;
  const [tab, setTab] = useState<Cell>(() => ({ r: 0, c: Math.max(0, rows[0]!.values.reduce<number>((last, v, c) => (v === null ? last : c), 0)) }));

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth - el.clientWidth;
    const measure = () => {
      setScrolls(el.scrollWidth > el.clientWidth + 1);
      setMoved((n) => n + 1);
    };
    measure();
    const size = new ResizeObserver(measure);
    size.observe(el);
    return () => size.disconnect();
  }, [cols]);

  /* A finger names a day until the next press somewhere else. */
  useEffect(() => {
    if (!point) return;
    const away = (e: globalThis.PointerEvent) => !root.current?.contains(e.target as Node) && setPoint(null);
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [point]);

  /* The tooltip stands over its cell, held inside the heatmap's sides, and hides while its cell is scrolled out. */
  useLayoutEffect(() => {
    const el = tip.current;
    const cell = named && grid.current?.querySelector(`[data-r="${named.r}"][data-c="${named.c}"]`);
    if (!el || !cell || !root.current || !scroller.current) return;
    const box = root.current.getBoundingClientRect();
    const view = scroller.current.getBoundingClientRect();
    const at = cell.getBoundingClientRect();
    const middle = at.left + at.width / 2;
    el.style.visibility = middle < view.left || middle > view.right ? "hidden" : "";
    el.style.left = `${Math.max(0, Math.min(box.width - el.offsetWidth, middle - box.left - el.offsetWidth / 2))}px`;
    el.style.top = `${at.top - box.top - el.offsetHeight - 4}px`;
  }, [named?.r, named?.c, moved]);

  const cellOf = (target: EventTarget): Cell | null => {
    const el = (target as HTMLElement).closest<HTMLElement>("[data-r]");
    return el ? { r: Number(el.dataset.r), c: Number(el.dataset.c) } : null;
  };
  /* The day under a pointer: its column by the row's own edges, its row by the cells' band. The lines between cells belong to the nearer one. */
  const cellAt = (e: PointerEvent): Cell | null => {
    for (let r = 0; r < rows.length; r++) {
      const first = grid.current?.querySelector(`[data-r="${r}"]`)?.getBoundingClientRect();
      if (!first || e.clientY < first.top - 1 || e.clientY > first.bottom) continue;
      const c = Math.floor((e.clientX - first.left) / (first.width + 1));
      return c >= 0 && c < rows[r]!.values.length && rows[r]!.values[c] !== null ? { r, c } : null;
    }
    return null;
  };
  const read = (e: PointerEvent) => {
    const next = cellAt(e);
    setPoint((was) => (same(was, next) ? was : next));
  };
  const press = (e: PointerEvent) => {
    const next = cellAt(e);
    setPoint((was) => (same(was, next) ? null : next));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      setPoint(null);
      return setFocused(null);
    }
    const from = cellOf(e.target);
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
    setPoint(null);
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
      <div ref={scroller} onScroll={() => setMoved((n) => n + 1)} className={"min-w-0 overflow-x-auto [scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin] " + (stacks ? "@max-[30rem]:col-span-3" : "")}>
        <div style={{ maxWidth: cols * (WIDEST + 1) - 1, minWidth: cols * ((stacks ? 3 : NARROWEST) + 1) - 1 }}>
          {hasTicks && (
            <div aria-hidden="true" className="grid h-6 gap-px text-small text-fg-subtle" style={tracks}>
              {/* At the closest columns the last label, held to the end, would run into the one before it, so it goes. */}
              {columnTicks!.filter((t, i, all) => !(scrolls && i > 0 && t.index > cols - 4 && t.index - all[i - 1]!.index < 7)).map((t) => (
                <span key={t.index} className="row-start-1 whitespace-nowrap" style={t.index > cols - 4 ? { gridColumnEnd: -1, justifySelf: "end" } : { gridColumnStart: t.index + 1 }}>
                  {t.label}
                </span>
              ))}
            </div>
          )}
          <div className="relative">
            <div
              ref={grid}
              role="grid"
              /* The layer after it takes every press, so a day is not its own touch target. */
              data-pointer-layer=""
              aria-label={label}
              aria-describedby={sumId}
              className="flex flex-col gap-px"
              onKeyDown={onKeyDown}
              onFocus={(e) => {
                const cell = cellOf(e.target);
                if (cell) setTab(cell);
                setFocused(cell);
              }}
              onBlur={() => setFocused(null)}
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
                      className={"min-w-0 focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus forced-colors:border " + (v === null ? "invisible" : named?.r === r && named.c === c ? "outline-2 -outline-offset-2 outline-fg" : "")}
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
            <div
              aria-hidden="true"
              className={"absolute inset-0 select-none " + (scrolls ? "touch-pan-x touch-pan-y" : "touch-pan-y")}
              onPointerMove={(e) => (e.pointerType !== "touch" || (e.buttons > 0 && !scrolls)) && read(e)}
              onPointerLeave={(e) => e.pointerType !== "touch" && setPoint(null)}
              onPointerDown={(e) => e.pointerType === "touch" && !scrolls && press(e)}
              onPointerUp={(e) => e.pointerType === "touch" && scrolls && press(e)}
            />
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
      {named && rows[named.r]?.values[named.c] != null && (
        <div ref={tip} aria-hidden="true" className="pointer-events-none absolute z-10 flex gap-3 rounded-control bg-fg px-2 py-1 text-small whitespace-nowrap text-canvas">
          <span>{cellName(named.r, named.c)}</span>
          <span className="font-title tabular-nums">{valueText(named.r, named.c)}</span>
        </div>
      )}
      <span id={sumId} className="sr-only">
        {summary}
      </span>
    </div>
  );
}
