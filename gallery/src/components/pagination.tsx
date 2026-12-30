/**
 * Pagination: previous and next for a table or list that shows one page of many (taste/anatomies.md, Pagination).
 *
 * - Loud: where you are, said in words: "21 to 40 of 312 orders". The range of rows is in ink at weight; "of 312
 *   orders" is grey. Previous and Next are quiet buttons at the end of the row. There is no row of page numbers.
 * - Contract: a nav named "Pages of <label>". The range ("21 to 40 of 312 orders", "No orders") is a polite live region,
 *   so a screen reader hears the new range after a page change, in words in every body. Previous and Next disable on
 *   the first and last page and stay in place, so nothing shifts, and if the button you just pressed becomes disabled,
 *   focus moves to the other one, so it never drops to the page. 44px targets on a coarse pointer. Nothing moves of its
 *   own; the rows it pages are the table's job (Table, animateChanges).
 * - Press, the tray: the range sits on a raised face (--block, --block-lift) at the start of the row, and one sunken tray
 *   (--tray, --tray-shade, 2px in) at its end holds Previous and Next as raised blocks (--block, --block-lift). Every
 *   block's corners are the control radius less the tray's 2px, so they stay concentric. Pressed, a block sinks
 *   --press-depth and its cast tightens (--block-press) at once (R2, R4). At an end a block lies flat in its socket
 *   (--slot, --tray-shade, --fg-disabled). The tray is 32px (44 on a coarse pointer).
 * - Depth: worlds/flat/pagination.tsx. Device, the machine: worlds/device/pagination.tsx. Rack, the keys:
 *   worlds/rack/pagination.tsx. Heat: worlds/heat/pagination.tsx.
 * - Bodies: Pagination resolves the range and the two ends once, into PaginationBodyProps, and renders the body the
 *   material picks (byWorld). Each body carries data-body on its nav and never changes a prop, the order of the tab
 *   stops, the live range or the focus handoff.
 */
import { PaginationPlainBody } from "@/worlds/plain/pagination";
import { useRef, type RefObject } from "react";
import { byWorld, useMaterial } from "@/motion";
import { PaginationDeviceBody } from "@/worlds/device/pagination";
import { PaginationFlatBody } from "@/worlds/flat/pagination";
import { PaginationHeatBody } from "@/worlds/heat/pagination";
import { PaginationRackBody } from "@/worlds/rack/pagination";

export type PaginationProps = {
  /** What is paged, in the plural, as it reads after a number: "orders". The range says it ("21 to 40 of 312 orders") and the nav is named by it ("Pages of orders"), so give each pagination on a page its own. */
  label: string;
  /** The current page, counting from 1. You hold it in state, and Pagination only reports changes. */
  page: number;
  /** How many rows a page shows. */
  pageSize: number;
  /** How many rows there are in all, not just on this page. */
  total: number;
  /** Called with the page to show next, counting from 1. Fetch or slice your rows and pass the new `page`. */
  onPageChange: (page: number) => void;
  /** Extra classes for the nav, such as a top margin. */
  className?: string;
};

const GROUP = (n: number) => n.toLocaleString("en-GB");
/** The tray is 32px; on a finger it is 44px. */
const TOUCH = "pointer-coarse:h-control-md";
/** A block's corners: the control radius less the tray's 2px, so they stay concentric. */
const BLOCK_RADIUS = "rounded-[calc(var(--radius-control)-2px)]";

/** The raised face the range sits on, as the Number field's figure: a block of its own at the start of the row. */
const FACE =
  "flex h-control-sm items-center rounded-control bg-block px-3 text-caption font-normal tabular-nums text-fg " +
  "shadow-(--block-lift) forced-colors:border " + TOUCH;
/** The tray holds the whole control, sunk into the page. */
const TRAY = "flex h-control-sm items-stretch gap-0.5 rounded-control bg-tray p-0.5 shadow-(--tray-shade) forced-colors:border " + TOUCH;
/** A cell of the tray: its shape and focus, with no fill yet. */
const CELL =
  "matter-target relative grid h-full cursor-pointer select-none place-items-center " + BLOCK_RADIUS + " " +
  "text-small tabular-nums [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";
/** A block: Previous and Next stand up in the tray and sink under a hand. */
const BLOCK =
  CELL + " " +
  "enabled:bg-block enabled:text-fg enabled:shadow-(--block-lift) enabled:forced-colors:border " +
  "enabled:hover:bg-(--block-hover) enabled:active:shadow-(--block-press) enabled:active:translate-y-(--press-sink) " +
  "disabled:cursor-not-allowed disabled:bg-slot disabled:text-fg-disabled disabled:shadow-(--tray-shade) disabled:forced-colors:border";
const END = "px-3 font-title";

/** An end button's state: whether it is off, the ref focus can return to, and what a press does. */
export type PaginationEnd = {
  disabled: boolean;
  ref: RefObject<HTMLButtonElement | null>;
  onClick: () => void;
};

/**
 * What every body of the Pagination draws (proposals/worlds.md, Bodies). Pagination resolves it once, so a body only lays
 * out and styles. `range` is the words a screen reader hears in the live region ("21 to 40 of 312 orders"); the figures
 * (`first`, `last`, `total`) are there for a body that draws them another way, and its drawing is aria-hidden. Each
 * body carries data-body on its nav.
 */
export type PaginationBodyProps = {
  /** The nav's name: "Pages of orders". */
  label: string;
  className: string;
  /** The range in words: "21 to 40 of 312 orders", or "No orders". */
  range: string;
  /** The range's two halves, for a body that weighs them apart: "21 to 40" (empty when there are none) and "of 312 orders" ("No orders"). */
  at: string;
  of: string;
  first: number;
  last: number;
  total: number;
  previous: PaginationEnd;
  next: PaginationEnd;
  /** The page shown and how many there are, for a body with a key for each page. */
  page: number;
  pages: number;
  onPage: (page: number) => void;
};

/** Press, the tray: the range on a raised face, then one tray with Previous and Next as blocks. */
function PressBody({ label, className, range, previous, next }: PaginationBodyProps) {
  /* In Press only the keys are raised: the range is words, so it is not drawn as one. Plain and Matte keep the face. */
  const press = useMaterial() === "press";
  return (
    <nav data-body="press" aria-label={label} className={"@container " + className}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" aria-atomic="true" className={press ? "text-small tabular-nums text-fg-muted" : FACE}>
          {range}
        </p>
        <ul className={TRAY}>
          <li className="flex">
            <button ref={previous.ref} type="button" disabled={previous.disabled} onClick={previous.onClick} className={BLOCK + " " + END}>
              <span className="matter-trim">Previous</span>
            </button>
          </li>
          <li className="flex">
            <button ref={next.ref} type="button" disabled={next.disabled} onClick={next.onClick} className={BLOCK + " " + END}>
              <span className="matter-trim">Next</span>
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}

/** Where you are in words, then Previous and Next, under a table. */
export function Pagination({ label, page, pageSize, total, onPageChange, className = "" }: PaginationProps) {
  const count = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const current = Math.min(Math.max(1, page), count);
  const first = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const last = Math.min(total, current * pageSize);
  const previous = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  /* A pressed button that is about to be disabled hands its focus to the other one. */
  const go = (to: number, from: "previous" | "next") => {
    onPageChange(to);
    if (from === "previous" && to <= 1) requestAnimationFrame(() => next.current?.focus());
    if (from === "next" && to >= count) requestAnimationFrame(() => previous.current?.focus());
  };

  const Body = byWorld(useMaterial(), { press: PressBody, flat: PaginationFlatBody, device: PaginationDeviceBody, rack: PaginationRackBody, heat: PaginationHeatBody, plain: PaginationPlainBody });
  const at = total === 0 ? "" : `${GROUP(first)} to ${GROUP(last)}`;
  const of = total === 0 ? `No ${label}` : `of ${GROUP(total)} ${label}`;
  return (
    <Body
      label={`Pages of ${label}`}
      className={className}
      range={at ? `${at} ${of}` : of}
      at={at}
      of={of}
      first={first}
      last={last}
      total={total}
      page={current}
      pages={count}
      onPage={onPageChange}
      previous={{ disabled: current <= 1, ref: previous, onClick: () => go(current - 1, "previous") }}
      next={{ disabled: current >= count, ref: next, onClick: () => go(current + 1, "next") }}
    />
  );
}
