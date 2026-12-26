/**
 * Pagination, the Depth body (taste/anatomies.md, Pagination): where you are, said in words, then two quiet buttons.
 *
 * - The loud thing is the range of rows, "21 to 40", in ink at the label weight, in tabular figures. The rest of the
 *   sentence, "of 312 orders", is grey. It is one line of words on the page, with nothing round it.
 * - Previous and Next are the shared Button, secondary and small (Depth's glass), each with a chevron on its outer side,
 *   at the end of the row. At either end its button is disabled where it stands, so nothing shifts. No page numbers.
 * - On a narrow row the buttons wrap under the words. They are 32px tall, 44 on a coarse pointer.
 */
import { Button } from "@/components/button";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import type { PaginationBodyProps } from "@/components/pagination";

const END = "pointer-coarse:h-control-md";

/** Depth: "21 to 40 of 312 orders" in words, the range in ink, then quiet Previous and Next. */
export function PaginationFlatBody({ label, className, at, of, previous, next }: PaginationBodyProps) {
  return (
    <nav data-body="flat" aria-label={label} className={"flex flex-wrap items-center justify-between gap-x-4 gap-y-3 " + className}>
      <p aria-live="polite" aria-atomic="true" className="text-small tabular-nums text-fg-muted">
        {at && <span className="font-label text-fg">{at}</span>}
        {at ? ` ${of}` : of}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button ref={previous.ref} variant="secondary" size="sm" icon={<ChevronLeftIcon />} disabled={previous.disabled} onClick={previous.onClick} className={END}>
          Previous
        </Button>
        <Button ref={next.ref} variant="secondary" size="sm" disabled={next.disabled} onClick={next.onClick} className={END}>
          Next
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
