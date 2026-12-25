/**
 * Pagination, Plain's body (proposals/plain.md): the range in grey words, then Previous and Next as words with their
 * arrows, in the ink. At an end a word is grey-pale and loses its weight. No keys and no boxes.
 */
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";
import type { PaginationBodyProps } from "@/components/pagination";

const END =
  "matter-target relative inline-flex h-control-md cursor-pointer select-none items-center gap-2 bg-transparent text-small font-title text-fg " +
  "matter-press [-webkit-tap-highlight-color:transparent] disabled:cursor-not-allowed disabled:font-normal disabled:text-fg-disabled " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus";

/** Plain: the range, then Previous and Next as words. */
export function PaginationPlainBody({ label, className, range, previous, next }: PaginationBodyProps) {
  return (
    <nav data-body="plain" aria-label={label} className={"@container " + className}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p aria-live="polite" aria-atomic="true" className="text-small font-normal tabular-nums text-fg-muted">
          {range}
        </p>
        <ul className="flex items-center gap-6">
          <li>
            <button ref={previous.ref} type="button" disabled={previous.disabled} onClick={previous.onClick} className={END}>
              <ArrowLeftIcon />
              Previous
            </button>
          </li>
          <li>
            <button ref={next.ref} type="button" disabled={next.disabled} onClick={next.onClick} className={END}>
              Next
              <ArrowRightIcon />
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
