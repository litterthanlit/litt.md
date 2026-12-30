/**
 * ScrollArea, Device's body: the bar is a groove and the thumb a cap that slides in it. While a hand holds the cap a
 * line along it lights orange (`data-part="light"`). When it shows and hides is scroll-area.tsx's.
 */
export const DEVICE_SCROLL_BAR = "rounded-pill bg-slot p-px! shadow-(--slot-shade) forced-colors:border";
export const DEVICE_SCROLL_THUMB = "group/thumb relative flex-1 rounded-pill bg-cap shadow-(--key-lift) active:bg-cap-held forced-colors:bg-[CanvasText]";

export function ScrollGripDeviceBody({ axis }: { axis: "x" | "y" }) {
  return (
    <span
      aria-hidden="true"
      data-body="device"
      data-part="light"
      className={
        "pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-accent opacity-0 shadow-[0_0_0.45em_var(--accent)] transition-opacity duration-(--dur-instant) ease-matter group-active/thumb:opacity-100 forced-colors:hidden " +
        (axis === "y" ? "h-4 max-h-[60%] w-0.5" : "h-0.5 w-4 max-w-[60%]")
      }
    />
  );
}
