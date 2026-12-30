/**
 * Pagination, the Rack body (proposals/rack.md): a square for each page, and one bright tile that
 * jumps to the page you are on. The range is a line of words in ink at the start of the row; Previous and Next are keys
 * with their words. Past seven pages the squares follow you, and a very narrow box keeps only the two keys.
 *
 * - Every key is --block inside the 1px outline of --block-lift at the control radius, 32px tall (44 on a coarse
 *   pointer). Hover takes a step of fill and a press darkens the outline to --block-press, on the frame. Nothing moves
 *   or sinks. At an end a key lies flat: --surface-2 with a --line hairline and --fg-disabled words.
 * - Forced colors keeps a real border on every key.
 */
import type { PaginationBodyProps } from "@/components/pagination";
import { TILE_ORDER, tileFill } from "@/motion/tiles";

const TOUCH = "pointer-coarse:h-control-md";
/* A key: a fill in a 1px outline, the square-cornered one shape for what a hand touches. */
const KEY =
  "matter-target relative grid h-control-sm cursor-pointer select-none place-items-center rounded-control text-small " +
  "[-webkit-tap-highlight-color:transparent] matter-press " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " + TOUCH;
const END =
  KEY +
  " px-4 font-title enabled:bg-block enabled:text-fg enabled:shadow-[inset_var(--block-lift)] enabled:hover:bg-(--block-hover) enabled:active:shadow-[inset_var(--block-press)] enabled:forced-colors:border " +
  "enabled:pointer-coarse:active:bg-(--block-hover) disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-[inset_0_0_0_1px_var(--line)] disabled:forced-colors:border";

const MOST = 7; // the pages in sight at once
const PAGE = "matter-target relative grid size-9 cursor-pointer place-items-center rounded-control text-small tabular-nums select-none pointer-coarse:size-11 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus ";

/** Rack: a square for each page with one bright tile that jumps to yours, then Previous and Next as keys. */
export function PaginationRackBody({ label, className, range, previous, next, page, pages, onPage }: PaginationBodyProps) {
  const shown = Math.min(MOST, pages);
  const first = Math.max(1, Math.min(pages - shown + 1, page - Math.floor(shown / 2)));
  return (
    <nav data-body="rack" aria-label={label} className={"@container " + className}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" aria-atomic="true" className="text-small font-normal tabular-nums text-fg">
          {range}
        </p>
        {pages > 1 && (
          <ul className="relative flex bg-surface-3 @max-[20rem]:hidden">
            <li
              aria-hidden="true"
              role="presentation"
              className="absolute top-0 left-0 size-9 forced-color-adjust-none transition-transform duration-150 ease-[steps(4,end)] motion-reduce:transition-none pointer-coarse:size-11"
              style={{ backgroundColor: tileFill(TILE_ORDER[(page - 1) % TILE_ORDER.length]!), transform: `translateX(${(page - first) * 100}%)` }}
            />
            {Array.from({ length: shown }, (_, i) => first + i).map((n) => (
              <li key={n}>
                <button type="button" aria-label={`Page ${n}`} aria-current={n === page ? "page" : undefined} onClick={() => n !== page && onPage(n)} className={PAGE + (n === page ? "font-title text-[var(--tile-ink)] forced-colors:text-[Highlight]" : "text-fg hover:bg-(--block-hover)")}>
                  {n}
                </button>
              </li>
            ))}
          </ul>
        )}
        <ul className="flex items-center gap-1">
          <li>
            <button ref={previous.ref} type="button" disabled={previous.disabled} onClick={previous.onClick} className={END}>
              <span className="matter-trim">Previous</span>
            </button>
          </li>
          <li>
            <button ref={next.ref} type="button" disabled={next.disabled} onClick={next.onClick} className={END}>
              <span className="matter-trim">Next</span>
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
