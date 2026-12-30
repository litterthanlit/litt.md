/**
 * Table: real table semantics, written as data. Pass the `columns` and the `rows`; the part draws the header, the rows
 * and the sort. Props: `columns`, `rows`, `sort`, `onSortChange`, `onRowAction`.
 *
 * - Loud: each row's name, the first column, at weight 500. Every other cell is regular. Headers are 12px grey labels;
 *   the sorted one is in ink with its arrow. Numbers are right-aligned with tabular figures. A status is a mark and a
 *   word, written by the column's `cell`. A hairline parts the rows. No zebra stripes and no vertical lines, in any world.
 * - One contract, per-world dresses (proposals/worlds.md, Bodies). This file is the contract: the markup and the
 *   semantics. What differs per world is only classes, so each world is a TableDress (worlds/<world>/table.tsx; Press's
 *   is below), picked with byWorld(useMaterial()) and read by every part. The region carries data-body. Every dress
 *   keeps the row's height: cells pad space-3 and space-4 with a 1px rule under them (drawn or clear), so a row is the
 *   same height in every world.
 * - Semantics: a <table> with a hidden <caption> (the aria-label you pass), <th scope="col"> headers and a
 *   <th scope="row"> for each row's name, so a screen reader announces the row's name with every value. A sortable
 *   header holds a real button and sets aria-sort on its th. With `onRowAction`, the row's name is a real button that
 *   calls it, and the rest of the row is a mouse target for the same action.
 * - Phones: the table never makes the page scroll sideways. It keeps the width its content needs and scrolls inside its
 *   own region. When there is something to scroll, the region becomes a focusable group named by the caption, so the
 *   arrow keys scroll it. When there is not, it adds no tab stop.
 * - The first column stays in place while the rest scroll sideways, on the region's ground, with a hairline at its end
 *   once cells have passed under it.
 * - In Matte nothing is drawn between rows, and a sort by hand walks every row to its new place (worlds/matte/table.tsx).
 * - Sticky header: it sticks inside the region, so give the Table a max height (max-h-96) and the rows scroll under it.
 * - Sorting is a small, accessible step, not a data layer: the header says which way it is sorted and reports the
 *   press; you sort your rows and pass them back.
 * - Corners: the region is rounded-surface in every world, and clips what reaches its first and last row to it.
 */
import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { AT_ONCE, byWorld, lastInput, useMaterial, useTransition } from "@/motion";
import { tableDeviceDress } from "@/worlds/device/table";
import { tableMatteDress } from "@/worlds/matte/table";
import { tableHeatDress } from "@/worlds/heat/table";
import { tableRackDress } from "@/worlds/rack/table";
import { tablePlainDress } from "@/worlds/plain/table";
import { tableFlatDress } from "@/worlds/flat/table";

/** What a world dresses: the class strings each part of the table takes. Tailwind only builds classes it can read, so
    every string is written out whole. Press's dress is below; the others live in worlds/<world>/table.tsx. */
export type TableDress = {
  /** The scroll region: its corners, frame and ground. */
  region: string;
  /** A header cell: its ground, its rule and the label type. */
  head: string;
  /** A body row: its fill under the hand. */
  row: string;
  /** A body cell: its rule, and whatever draws the row in it. */
  cell: string;
  /** The ground of the held first column once the table is scrolled sideways, so cells pass under it. */
  pinned: string;
  /** The color and weight of the row's name, and of every other cell. */
  primary: string;
  secondary: string;
};

/* Press's slat, drawn in every body cell so the row keeps its height: the cell stays clear (the tray shows through it) and
   a ::before is the slat's face, 2px in from the row's top and from the rule under it, so 4px of tray part two slats.
   The first cell's face starts 4px in and the last ends 4px in. Every face is rounded to the tray's radius less those
   4px (concentric), and every end that is not the row's runs 16px past its cell, which clips it: the faces meet square,
   with their corners cut away, and a lifted slat's shadow never falls across its neighbour's face. */
const SLAT =
  "relative overflow-hidden border-b border-transparent " +
  "before:absolute before:-z-1 before:top-0.5 before:bottom-px before:-start-4 before:-end-4 before:rounded-[calc(var(--radius-surface)-4px)] before:bg-block " +
  "first:before:start-1 last:before:end-1 only:before:start-1 only:before:end-1 " +
  "before:transition-[box-shadow] before:duration-(--dur-instant) before:ease-matter forced-colors:before:border";

/** Press: slats in a tray under a raised rail. */
const pressDress: TableDress = {
  /* The tray: the region's ground, its shade drawn inside a clear 1px border so the box keeps today's size. */
  region: "rounded-surface border border-transparent bg-tray bg-clip-padding shadow-(--tray-shade) forced-colors:border-[CanvasText]",
  /* The rail: each header cell is the tray (opaque, so rows pass under it) with the rail's face 4px in from its top and
     its foot, standing on --block-lift. The cell clips the face's ends, as a slat's. */
  head:
    "overflow-hidden border-b border-transparent bg-tray text-caption matter-legend " +
    "before:absolute before:-z-1 before:top-1 before:bottom-1 before:-start-4 before:-end-4 before:rounded-[calc(var(--radius-surface)-4px)] before:bg-block before:shadow-(--block-lift) " +
    "first:before:start-1 last:before:end-1 only:before:start-1 only:before:end-1 forced-colors:before:border",
  /* The row draws nothing itself: its slat is in its cells, and lifts under the hand and when held. */
  row: "group/row [-webkit-tap-highlight-color:transparent]",
  cell:
    SLAT +
    " group-hover/row:before:shadow-[var(--highlight),var(--block-lift)] pointer-coarse:group-active/row:before:shadow-[var(--highlight),var(--block-lift)]",
  pinned: "in-data-aside:bg-tray",
  primary: "text-fg font-title",
  secondary: "text-fg-subtle",
};

/** A row of data: an `id` that stays the same for the row, and a value for each column's `id`. */
export type TableRowData = { id: string };

/** Which column the rows are sorted by, and which way. */
export type TableSort = {
  /** The `id` of the sorted column. */
  column: string;
  direction: "ascending" | "descending";
};

/** One column: its header and how its cells read. */
export type TableColumn<R extends TableRowData = TableRowData> = {
  /** The key of the row's value this column shows, and the name the sort reports. */
  id: string;
  /** The header, in sentence case: "Last deploy". */
  label: string;
  /** Right-aligns the column and sets its figures tabular, for numbers and dates. */
  numeric?: boolean;
  /** Makes the header a button that reports a sort through `onSortChange`. */
  sortable?: boolean;
  /** A TableFilter (table-filter) for this column, shown at the end of its header. */
  filter?: ReactNode;
  /** Draws the cell when the row's value is not enough on its own, such as a status mark and its word. */
  cell?: (row: R) => ReactNode;
};

export type TableProps<R extends TableRowData = TableRowData> = {
  /** The table's name. It labels the scroll region and is the table's hidden caption, so say what the rows are: "Deploy history". */
  "aria-label": string;
  /** The columns, left to right. The first is the row's name: it is set in ink at weight 500 and is the row header. */
  columns: readonly TableColumn<R>[];
  /** The rows, in the order to show them. Give every row a stable `id`. */
  rows: readonly R[];
  /** Which column is sorted now and which way. Only a column marked `sortable` can be. Leave it out for an unsorted table. */
  sort?: TableSort | null;
  /** Called with the sort a press on a sortable header asks for: ascending, then descending, then none (null). You sort the rows and pass them back. */
  onSortChange?: (sort: TableSort | null) => void;
  /** Makes the rows actionable: the first column's text becomes a button, and a click on the row does the same. Called with the row. */
  onRowAction?: (row: R) => void;
  /** Extra classes for the scroll region: a max width, or a max height such as max-h-96 so the header sticks while the rows scroll. */
  className?: string;
};

/** 16px, 1.5px stroke, like the icon set. */
function SortIcon({ direction, resting }: { direction: "ascending" | "descending" | "none"; resting: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={"shrink-0 " + (direction === "none" ? resting : "")}
    >
      {direction === "none" ? (
        <path d="m5 6.25 3-3 3 3M5 9.75l3 3 3-3" />
      ) : direction === "ascending" ? (
        <path d="M8 13V3M4.5 6.5 8 3l3.5 3.5" />
      ) : (
        <path d="M8 3v10M4.5 9.5 8 13l3.5-3.5" />
      )}
    </svg>
  );
}

/** What a press on a sortable header asks for next: ascending, then descending, then none. */
function nextSort(sort: TableSort | null, column: string): TableSort | null {
  if (!sort || sort.column !== column) return { column, direction: "ascending" };
  return sort.direction === "ascending" ? { column, direction: "descending" } : null;
}

const HEAD = "sticky top-0 z-10 h-control-md whitespace-nowrap";
/* The first column stays put while the others scroll, with a hairline at its end once they pass under it. */
const PIN = "sticky! left-0 in-data-aside:after:absolute in-data-aside:after:inset-y-0 in-data-aside:after:right-0 in-data-aside:after:w-px in-data-aside:after:bg-line forced-colors:in-data-aside:after:bg-[CanvasText]";

/** Past this many rows a sort is too much to follow, and is drawn at once. */
const WALK_ROWS = 60;

/** Matte's one moment: when the same rows come back in another order, each walks from where it stood to its new place. */
function useWalk(body: RefObject<HTMLTableSectionElement | null>, rows: readonly TableRowData[], on: boolean) {
  const move = useTransition("expressive");
  const stood = useRef(new Map<string, number>());
  const order = rows.map((r) => r.id).join("\n");
  useLayoutEffect(() => {
    const old = stood.current;
    const trs = [...(body.current?.rows ?? [])];
    const now = new Map(rows.map((r, i) => [r.id, trs[i]?.offsetTop ?? 0]));
    stood.current = now;
    if (!on || lastInput() === "keyboard" || move === AT_ONCE || !move.duration || rows.length > WALK_ROWS) return;
    /* Another page or a filter brings other rows: they are simply there. */
    if (old.size !== now.size || rows.some((r) => !old.has(r.id))) return;
    const ease = Array.isArray(move.ease) ? `cubic-bezier(${move.ease.join(", ")})` : "ease";
    const walks = rows.flatMap((r, i) => {
      const from = old.get(r.id)! - now.get(r.id)!;
      return from ? [trs[i]!.animate([{ transform: `translateY(${from}px)` }, { transform: "none" }], { duration: Number(move.duration) * 1000, easing: ease })] : [];
    });
    return () => walks.forEach((w) => w.cancel());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);
}

/** A table of rows and columns, in its own scroll region. */
export function Table<R extends TableRowData = TableRowData>({
  "aria-label": label,
  columns,
  rows,
  sort = null,
  onSortChange,
  onRowAction,
  className = "",
}: TableProps<R>) {
  const captionId = useId();
  const region = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState<boolean>();
  /* Rows are under the header only while the region is scrolled down, so only then must a see-through header cover them. */
  const [scrolled, setScrolled] = useState(false);
  /* Cells are under the first column only while the region is scrolled sideways. */
  const [aside, setAside] = useState(false);
  const material = useMaterial();
  const dress = byWorld(material, { press: pressDress, flat: tableFlatDress, device: tableDeviceDress, rack: tableRackDress, heat: tableHeatDress, plain: tablePlainDress, matte: tableMatteDress });
  const body = useRef<HTMLTableSectionElement>(null);
  useWalk(body, rows, material === "matte");

  /* The region scrolls, and takes focus, only while there is something to scroll: a column that lands on part of a pixel
     would otherwise let a finger nudge a table that fits. Until it has been measured it can scroll, so nothing is cut off
     before the script runs. It is measured after every commit, in the same frame; the observer catches what React does
     not draw: a resize, a font that loads. */
  const measure = useCallback(() => {
    const el = region.current;
    if (!el) return;
    setScrolls(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
    setScrolled(el.scrollTop > 0);
    setAside(el.scrollLeft > 0);
  }, []);
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => flushSync(measure));
    if (region.current) observer.observe(region.current);
    const table = region.current?.querySelector("table");
    if (table) observer.observe(table);
    return () => observer.disconnect();
  }, [measure]);

  const onRowClick = (row: R) => (e: MouseEvent) => {
    if (!onRowAction) return;
    /* A button, link or field inside the row does its own thing; the row does not answer for it. */
    if ((e.target as HTMLElement).closest("button,a,input,select,textarea,[role=checkbox]")) return;
    onRowAction(row);
  };

  return (
    <div
      ref={region}
      data-body={material}
      data-depth-part="table"
      data-scrolled={scrolled ? "" : undefined}
      data-aside={aside ? "" : undefined}
      onScroll={measure}
      {...(scrolls ? { role: "group", "aria-labelledby": captionId, tabIndex: 0 } : {})}
      className={"relative w-full " + (scrolls === false ? "overflow-hidden " : "overflow-auto ") + dress.region + " focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " + className}
    >
      <table className="w-full min-w-max border-separate border-spacing-0 text-left text-small contain-paint">
        <caption id={captionId} className="sr-only">
          {label}
        </caption>
        <thead>
          <tr>
            {columns.map((column, index) => {
              const align = column.numeric ? "text-right" : "text-left";
              const sorted = sort?.column === column.id ? sort.direction : "none";
              /* Above the other headers, which the first one holds still against. */
              const pin = index === 0 ? [PIN, dress.pinned, "z-20!"].join(" ") : "";
              const withFilter = (inner: ReactNode) => (
                <div className={"flex h-control-md items-center " + (column.numeric ? "flex-row-reverse pl-2" : "pr-2")}>
                  <div className="min-w-0 flex-1">{inner}</div>
                  <div className="shrink-0">{column.filter}</div>
                </div>
              );
              if (!column.sortable) {
                const text = column.filter ? <span className={"block px-4 " + align}>{column.label}</span> : column.label;
                return (
                  <th key={column.id} scope="col" className={[HEAD, dress.head, pin, align, column.filter ? "p-0 text-fg-subtle" : "px-4 py-3 text-fg-subtle"].join(" ")}>
                    {column.filter ? withFilter(text) : text}
                  </th>
                );
              }
              const button = (
                <button
                  type="button"
                  onClick={() => onSortChange?.(nextSort(sort, column.id))}
                  className={[
                    "group/sort flex h-control-md w-full cursor-pointer matter-press items-center gap-1 px-4",
                    /* Device writes every column name alike, sorted or not. */
                    material === "device" ? "font-title" : material === "plain" ? "text-caption font-title" : "text-caption matter-legend",
                    /* Numbers sit flush right, so the icon goes to the left of the label to keep the label above the figures. */
                    column.numeric ? "flex-row-reverse" : "",
                    "[-webkit-tap-highlight-color:transparent]",
                    "pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]",
                    "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus",
                    sorted === "none" ? "text-fg-subtle hover:text-fg pointer-coarse:active:text-fg" : "text-fg",
                  ].join(" ")}
                >
                  {/* Device: the sorted column's word keeps a short ink bar under it, like a chosen key. */}
                  <span className={sorted === "none" ? undefined : "relative in-[[data-material=device]]:after:absolute in-[[data-material=device]]:after:-bottom-1.5 in-[[data-material=device]]:after:left-1/2 in-[[data-material=device]]:after:h-0.5 in-[[data-material=device]]:after:w-3.5 in-[[data-material=device]]:after:-translate-x-1/2 in-[[data-material=device]]:after:rounded-pill in-[[data-material=device]]:after:bg-fg forced-colors:after:bg-[CanvasText]"}>{column.label}</span>
                  {/* Depth shows an arrow only on the sorted column; an unsorted one appears under the hand. */}
                  <SortIcon direction={sorted} resting="in-[[data-material=flat]]:opacity-0 in-[[data-material=flat]]:group-hover/sort:opacity-100 in-[[data-material=flat]]:group-focus-visible/sort:opacity-100 in-[[data-material=plain]]:pointer-fine:opacity-0 in-[[data-material=plain]]:group-hover/sort:opacity-100 in-[[data-material=plain]]:group-focus-visible/sort:opacity-100 in-[[data-material=matte]]:pointer-fine:opacity-0 in-[[data-material=matte]]:group-hover/sort:opacity-100 in-[[data-material=matte]]:group-focus-visible/sort:opacity-100" />
                </button>
              );
              return (
                <th key={column.id} scope="col" aria-sort={sorted} className={[HEAD, dress.head, pin, align, "p-0"].join(" ")}>
                  {column.filter ? withFilter(button) : button}
                </th>
              );
            })}
          </tr>
        </thead>
        {/* The last row keeps no line under it: the region's own hairline closes the table. */}
        <tbody ref={body} className="[&>tr:last-child>*]:border-b-0">
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={onRowAction ? onRowClick(row) : undefined}
              className={dress.row + (onRowAction ? " cursor-pointer" : "")}
            >
              {columns.map((column, index) => {
                const content = column.cell ? column.cell(row) : ((row as Record<string, unknown>)[column.id] as ReactNode);
                const name = index === 0;
                const cls = [
                  /* font-normal because a <th> is bold by default, and a host app may not reset it. */
                  "h-control-md px-4 py-3 align-middle font-normal whitespace-nowrap",
                  dress.cell,
                  column.numeric ? "text-right text-small font-normal tabular-nums" : "text-left text-small",
                  name ? [dress.primary, PIN, dress.pinned, "z-1"].join(" ") : dress.secondary,
                ].join(" ");
                const inner =
                  name && onRowAction ? (
                    <button
                      type="button"
                      onClick={() => onRowAction(row)}
                      className="-my-3 cursor-pointer matter-press rounded-control py-3 text-left focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                    >
                      {content}
                    </button>
                  ) : (
                    content
                  );
                return name ? (
                  <th key={column.id} scope="row" className={cls}>
                    {inner}
                  </th>
                ) : (
                  <td key={column.id} data-sorted={sort?.column === column.id ? "" : undefined} className={cls}>
                    {inner}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
