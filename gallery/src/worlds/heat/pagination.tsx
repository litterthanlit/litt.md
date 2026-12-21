/**
 * Pagination, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): the range in ink words and square
 * Previous / Next keys.
 *
 * - Every key is flat (`rounded-none`, 1px `--line` border, zero cast).
 * - Disabled Previous / Next keys lie flat in `--surface-2` with `--fg-disabled`.
 * - Forced colors keeps borders on every key.
 */
import type { PaginationBodyProps } from "@/components/pagination";

const TOUCH = "pointer-coarse:h-control-md";

const KEY =
  "matter-target relative inline-flex h-control-sm cursor-pointer select-none items-center justify-center rounded-none border text-small " +
  "[-webkit-tap-highlight-color:transparent] transition-[background-color,color,border-color] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
  TOUCH;

const END =
  KEY +
  " gap-1.5 px-3.5 font-title enabled:border-line enabled:bg-block enabled:text-fg enabled:hover:border-line-strong enabled:hover:bg-(--block-hover) " +
  "enabled:pointer-coarse:active:bg-(--block-hover) disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-2 disabled:text-fg-disabled";


/** Heat, the menu pager: the range in words, then square Previous and Next keys. */
export function PaginationHeatBody({ label, className, range, previous, next }: PaginationBodyProps) {
  return (
    <nav data-body="heat" aria-label={label} className={"@container " + className}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" aria-atomic="true" className="text-small font-normal tabular-nums text-fg">
          {range}
        </p>
        <ul className="flex items-center gap-1">
          <li>
            <button ref={previous.ref} type="button" disabled={previous.disabled} onClick={previous.onClick} className={END}>
              <span aria-hidden="true">‹</span>
              <span className="matter-trim">Previous</span>
            </button>
          </li>
          <li>
            <button ref={next.ref} type="button" disabled={next.disabled} onClick={next.onClick} className={END}>
              <span className="matter-trim">Next</span>
              <span aria-hidden="true">›</span>
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
