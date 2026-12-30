/**
 * AppShell, Device's navigation (skills/matter-ui/taste/anatomies.md, App shell): one body and one thin rule, and a
 * groove down the side of the links with one ink pointer in it, at the page you are on.
 *
 * - The pointer is one for the whole list, whatever its groups: it finds the link with aria-current="page" and slides
 *   along the groove to it on the responsive tier. It is put there at once the first time, and under reduced motion.
 * - The links are words on the body: grey, and ink at the title weight for the current one. No raised row and no fill.
 * - The groove and the pointer are decoration: aria-current says where you are.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** The groove and its pointer, beside whatever navigation it is given. */
export function SidebarDeviceRail({ children }: { children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ y: number; h: number } | null>(null);
  /* No slide until it has been somewhere. */
  const [placed, setPlaced] = useState(false);

  useLayoutEffect(() => {
    const el = rail.current;
    if (!el) return;
    const read = () => {
      const link = el.querySelector<HTMLElement>('[aria-current="page"]');
      const next = link && link.offsetHeight ? { y: link.offsetTop, h: link.offsetHeight } : null;
      setAt((was) => (was?.y === next?.y && was?.h === next?.h ? was : next));
    };
    read();
    const moved = new MutationObserver(read);
    moved.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-current"] });
    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read);
    sized?.observe(el);
    return () => {
      moved.disconnect();
      sized?.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    if (!at || placed) return;
    const frame = requestAnimationFrame(() => setPlaced(true));
    return () => cancelAnimationFrame(frame);
  }, [at, placed]);

  return (
    <div ref={rail} data-body="device" className="relative grid content-start gap-6 pl-3">
      <span aria-hidden="true" data-part="slot" className="pointer-events-none absolute inset-y-0 left-0 w-1.25 rounded-pill bg-slot shadow-(--slot-shade) forced-colors:border" />
      {at && (
        <span
          aria-hidden="true"
          data-part="cap"
          style={{ height: at.h - 16, transform: `translateY(${at.y + 8}px)` }}
          className={
            "pointer-events-none absolute top-0 left-px w-0.75 rounded-pill bg-fg forced-colors:bg-[Highlight] " +
            (placed ? "transition-transform duration-(--dur-responsive) ease-responsive motion-reduce:transition-none" : "")
          }
        />
      )}
      {children}
    </div>
  );
}
