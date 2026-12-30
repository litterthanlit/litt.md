/**
 * Resizable, Device's body: the divider is a groove cut between the panels, with a small key standing in it to take hold
 * of. The line across the key lights orange while a hand drags it (`data-part="light"`). The separator itself, its keys
 * and its drag are resizable.tsx's: these classes dress it, and the key is drawn inside.
 */
export const DEVICE_DIVIDER =
  "bg-slot! shadow-(--slot-shade) forced-colors:bg-[CanvasText]!";
export const DEVICE_DIVIDER_ACROSS = "w-1!";
export const DEVICE_DIVIDER_STACKED = "h-1!";

export function ResizableGripDeviceBody({ horizontal, dragging }: { horizontal: boolean; dragging: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-body="device"
      className={
        "pointer-events-none absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[calc(var(--radius-control)-4px)] forced-colors:border " +
        (horizontal ? "h-9 w-3.5 " : "h-3.5 w-9 ") +
        (dragging ? "bg-cap-held shadow-(--block-press)" : "bg-cap shadow-(--key-lift)")
      }
    >
      <span
        data-part={dragging ? "light" : undefined}
        className={
          "rounded-pill forced-colors:bg-[CanvasText] " +
          (horizontal ? "h-4 w-0.5 " : "h-0.5 w-4 ") +
          (dragging ? "bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)]" : "bg-cap-grip")
        }
      />
    </span>
  );
}
