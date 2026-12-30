/**
 * Pagination, the Device body: where you are in one sentence, and two keys.
 *
 * - "601 to 620 of 1,240" straight on the body, the rows on show in ink at the title weight and the rest in grey. What is
 *   paged is named to a screen reader, in the polite live region, and by the nav.
 * - Previous and Next are Device's keys (Button, secondary), the same as everywhere. A disabled one lies flat.
 * - Under the sentence a short groove holds an ink cap: where these rows lie in all of them, and how much of them they
 *   are. It is decoration, since the sentence says both.
 * - Motion: a key takes Device's press, and the cap slides along its groove to the next page on the responsive tier.
 *   Reduced motion puts it there at once.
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
export function PaginationDeviceBody({ label, className, range, at, of, first, last, total, previous, next }: PaginationBodyProps) {
  /* The cap is never narrower than a twelfth of the groove, so one page of thousands still shows. The ends stay true:
     the first page rests at the left and the last at the right. */
  const share = total ? Math.min(1, (last - first + 1) / total) : 0;
  const wide = Math.max(1 / 12, share);
  const along = total && share < 1 ? Math.min(1, (first - 1) / total / (1 - share)) : 0;
  return (
    <nav data-body="device" aria-label={label} className={"@container " + className}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="grid gap-2">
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
        {total > 0 && (
          <div aria-hidden="true" data-part="slot" className="h-1.75 w-full min-w-16 rounded-pill bg-slot p-px shadow-(--slot-shade) forced-colors:border">
            <div
              data-part="cap"
              style={{ width: `${wide * 100}%`, transform: `translateX(${(along * (1 - wide) * 100) / wide}%)` }}
              className="h-full rounded-pill bg-fg transition-transform duration-(--dur-responsive) ease-responsive motion-reduce:transition-none forced-colors:bg-[Highlight]"
            />
          </div>
        )}
        </div>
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
