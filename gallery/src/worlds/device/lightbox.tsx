/**
 * Lightbox, Device's rail (skills/matter-ui/taste/anatomies.md, Lightbox): a short groove under the image with one ink
 * cap in it, as wide as one image's share of the set, at the image shown. It slides as you move, and a pointer can
 * press or drag along the groove to go there. The arrows, the keys and the count say the same, so it is hidden from
 * screen readers. Reduced motion puts the cap there at once.
 */
import type { PointerEvent } from "react";
import type { LightboxRailProps } from "@/components/lightbox";
import { useSound } from "@/motion/sound";

export function LightboxDeviceRail({ index, total, go }: LightboxRailProps) {
  const { play } = useSound();
  const to = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = Math.max(0, Math.min(total - 1, Math.floor(((e.clientX - box.left) / box.width) * total)));
    if (at === index) return;
    play("notch", { pitch: 0.9 + at / (total * 4) });
    go(at);
  };
  return (
    <div
      aria-hidden="true"
      data-body="device"
      className="w-40 max-w-full cursor-pointer touch-none justify-self-center py-4 -my-2"
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        to(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) to(e);
      }}
    >
      <div data-part="slot" className="h-1.75 rounded-pill bg-slot p-px shadow-(--slot-shade) forced-colors:border">
        <div
          data-part="cap"
          style={{ width: `${100 / total}%`, transform: `translateX(${index * 100}%)` }}
          className="h-full rounded-pill bg-fg transition-transform duration-(--dur-responsive) ease-responsive motion-reduce:transition-none forced-colors:bg-[Highlight]"
        />
      </div>
    </div>
  );
}
