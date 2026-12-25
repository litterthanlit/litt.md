/**
 * Pagination, the Device body: where you are in one sentence, and two keys.
 *
 * - "601 to 620 of 1,240" straight on the body, the rows on show in ink at the title weight and the rest in grey. What is
 *   paged is named to a screen reader, in the polite live region, and by the nav.
 * - Previous and Next are Device's keys (Button, secondary), the same as everywhere. A disabled one lies flat.
 * - Motion: a key takes Device's press. Nothing else moves.
 */
import { Button } from "@/components/button";
import type { PaginationBodyProps, PaginationEnd } from "@/components/pagination";
import { useDevice } from "@/motion";

function Step({ end, word }: { end: PaginationEnd; word: string }) {
  const { coarse } = useDevice();
  return (
    <Button ref={end.ref} size={coarse ? "md" : "sm"} variant="secondary" type="button" disabled={end.disabled} onClick={end.onClick}>
      {word}
    </Button>
  );
}

/** Device: the range as a sentence, then Previous and Next. */
export function PaginationDeviceBody({ label, className, range, at, of, total, previous, next }: PaginationBodyProps) {
  return (
    <nav data-body="device" aria-label={label} className={"@container " + className}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" aria-atomic="true" className="m-0 text-body tabular-nums text-fg-muted">
          <span className="sr-only">{range}</span>
          <span aria-hidden="true">
            {at ? (
              <>
                <span className="font-title text-fg">{at}</span> of {total.toLocaleString("en-GB")}
              </>
            ) : (
              of
            )}
          </span>
        </p>
        <ul className="m-0 flex list-none items-center gap-2 p-0">
          <li>
            <Step end={previous} word="Previous" />
          </li>
          <li>
            <Step end={next} word="Next" />
          </li>
        </ul>
      </div>
    </nav>
  );
}
