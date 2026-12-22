/**
 * Pagination, the Rack body (proposals/rack.md): square keys in 1px outlines, as an instrument's page buttons are. The
 * range is a line of words in ink at the start of the row; Previous and Next are keys with their words.
 *
 * - Every key is --block inside the 1px outline of --block-lift at the control radius, 32px tall (44 on a coarse
 *   pointer). Hover takes a step of fill and a press darkens the outline to --block-press, on the frame. Nothing moves
 *   or sinks. At an end a key lies flat: --surface-2 with a --line hairline and --fg-disabled words.
 * - Forced colors keeps a real border on every key.
 */
import type { PaginationBodyProps } from "@/components/pagination";

const TOUCH = "pointer-coarse:h-control-md";
/* A key: a fill in a 1px outline, the square-cornered one shape for what a hand touches. */
const KEY =
  "matter-target relative grid h-control-sm cursor-pointer select-none place-items-center rounded-control text-small " +
  "[-webkit-tap-highlight-color:transparent] transition-[background-color,color,box-shadow] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " + TOUCH;
const END =
  KEY +
  " px-4 font-title enabled:bg-block enabled:text-fg enabled:shadow-(--block-lift) enabled:hover:bg-(--block-hover) enabled:active:shadow-(--block-press) enabled:forced-colors:border " +
  "enabled:pointer-coarse:active:bg-(--block-hover) disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-[inset_0_0_0_1px_var(--line)] disabled:forced-colors:border";

/** Rack, the keys: the range in ink words, then Previous and Next as keys in outlines. */
export function PaginationRackBody({ label, className, range, previous, next }: PaginationBodyProps) {
  return (
    <nav data-body="rack" aria-label={label} className={"@container " + className}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" aria-atomic="true" className="text-small font-normal tabular-nums text-fg">
          {range}
        </p>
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
