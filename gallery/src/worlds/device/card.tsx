/**
 * Card, Device's body: only CardProgress differs. A card that is one job draws how far as a thin line cut into it, not
 * the tape window of Device's Progress, which would stand taller than the card's own words. The line keeps its room,
 * unseen, while the work waits and after it is done, so the card never jumps.
 */
import type { CardProgressBodyProps } from "@/components/card";

export function CardProgressDeviceBody({ share, running, words }: CardProgressBodyProps) {
  return (
    <div data-body="device" className="grid min-w-0 gap-3">
      {words}
      <div aria-hidden="true" className={"flex h-4 items-end pb-px " + (running ? "" : "invisible")}>
        <span data-part="slot" className="block h-1.5 w-full overflow-hidden rounded-control bg-slot shadow-(--slot-shade) forced-colors:border">
          {/* Short of full while it runs: whether the work has finished is `done`'s to say. */}
          <span
            className="block h-full w-full origin-left bg-fg transition-[transform] duration-(--dur-instant) ease-matter forced-colors:bg-[CanvasText]!"
            style={{ transform: `scaleX(${running ? Math.min(share, 0.999) : 0})` }}
          />
        </span>
      </div>
    </div>
  );
}
