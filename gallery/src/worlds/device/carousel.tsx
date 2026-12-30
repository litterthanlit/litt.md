/**
 * Carousel, Device's body: between the count and the two keys runs a groove, and in it an ink slide as long as the
 * slides in view, standing where they are among the rest. It slides along the groove as the track moves. It only shows
 * the place: the keys, the drag and the arrows move the track.
 */
import type { CarouselView } from "@/components/carousel";

export function CarouselRailDeviceBody({ view }: { view: CarouselView }) {
  if (view.total < 2) return <span className="flex-1" />;
  const span = (view.last - view.first + 1) / view.total;
  return (
    <span aria-hidden="true" data-body="device" data-part="slot" className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-pill bg-slot shadow-(--slot-shade) forced-colors:border">
      <span className="absolute inset-0 transition-transform duration-(--dur-responsive) ease-responsive" style={{ transform: `translateX(${((view.first / view.total) * 100).toFixed(2)}%)` }}>
        <span className="absolute inset-y-0.5 left-0 rounded-pill bg-fg forced-colors:bg-[Highlight]" style={{ width: `${(span * 100).toFixed(2)}%` }} />
      </span>
    </span>
  );
}
