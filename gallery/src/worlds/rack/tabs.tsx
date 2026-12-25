/**
 * Tabs, the Rack body (proposals/rack.md): square keys along a strip, the chosen one lit. Nothing slides.
 *
 * - A row of keys, each a flat box in a 1px outline (--block with --block-lift) at the control radius, a
 *   hair apart (4px), over a 1px rule (--line) that runs the width of the strip. The chosen key is lit in the ink
 *   (--fg, with the canvas for words), never the accent (R6), and the rest are --fg-subtle words, --fg on hover. The
 *   words keep their weight and size, so no key changes width when chosen.
 * - Motion: nothing travels between tabs. The fill and the words change on the frame (the instant tier); no underline
 *   glides, no face crosses. Reduced motion zeroes the tier.
 * - Forced colors: real borders on the keys and the box, and Highlight with HighlightText on the chosen key.
 * - The contract (value, the roles, roving focus, arrow keys, the touch fill) is tabs.tsx's.
 */
import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { TabsListBodyProps, TabsTriggerBodyProps } from "@/components/tabs";

/** The row: a rule under the keys. */
export function TabsListRackBody({ className, rootProps }: TabsListBodyProps) {
  return (
    <div data-body="rack" className="border-b border-line">
      <TabsPrimitive.List className={"-mb-px flex w-full gap-1 overflow-x-auto px-px pt-px pb-2 [scrollbar-width:none] " + className} {...rootProps} />
    </div>
  );
}

const base =
  "matter-target relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none font-title " +
  "[-webkit-tap-highlight-color:transparent] matter-press " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-(length:--focus-width)";

/* A key in the strip: a box in an outline, lit when chosen. Each state is its own string, so no two fills meet. */
const keyOff =
  "focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus rounded-control bg-block text-fg-subtle shadow-[inset_var(--block-lift)] hover:bg-(--block-hover) hover:text-fg enabled:pointer-coarse:active:text-fg " +
  "disabled:bg-surface-2 disabled:shadow-[inset_0_0_0_1px_var(--line)] forced-colors:border";
/* An ink ring would vanish on the ink key, so there it is drawn in the paper, 2px inside the edge. */
const keyOn =
  "focus-visible:-outline-offset-[calc(var(--focus-width)+2px)] focus-visible:outline-canvas rounded-control bg-fg text-canvas shadow-[inset_var(--block-lift)] forced-colors:border forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]";

/** One tab: a key. The selected state is Radix's data-state. */
export function TabsTriggerRackBody({ value, shapeClass, active, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  return (
    <TabsPrimitive.Trigger
      ref={triggerRef}
      value={value}
      data-body="rack"
      className={[base, shapeClass, active ? keyOn : keyOff, className].join(" ")}
      {...rootProps}
    >
      <span className="matter-trim relative">{children}</span>
    </TabsPrimitive.Trigger>
  );
}
