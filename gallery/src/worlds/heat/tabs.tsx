/**
 * Tabs, Heat's body (proposals/heat.md; taste/matter-principles.md, Heat): a flat square menu strip whose active tab
 * snaps into four 8px amber corner brackets with `‹ label ›` chevrons. Nothing slides.
 *
 * - A row of flat square cells sitting on a 1px `--line` rule; unselected tabs stay quiet in `--fg-muted`, and the
 *   active tab takes `--surface-1`, `--accent-text` and four 8px amber corner brackets.
 * - Instant cuts only (`duration-(--dur-instant) ease-matter`), forced colors keeps borders and Highlight.
 * - The contract (value, roles, roving focus, arrow keys) is tabs.tsx's.
 */
import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { TabsListBodyProps, TabsTriggerBodyProps } from "@/components/tabs";

/* Four 8px corner marks in amber (--accent-text) on the active tab. */
const brackets =
  "pointer-events-none absolute inset-0 bg-no-repeat text-accent-text " +
  "[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-size:8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px,8px_2px,2px_8px] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]";

/** The row: flat square cells over a 1px rule. */
export function TabsListHeatBody({ className, rootProps }: TabsListBodyProps) {
  return (
    <div data-body="heat" className="border-b border-line">
      <TabsPrimitive.List className={"flex w-full gap-1 overflow-x-auto pb-1 [scrollbar-width:none] " + className} {...rootProps} />
    </div>
  );
}

const base =
  "matter-target relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none whitespace-nowrap select-none font-title " +
  "[-webkit-tap-highlight-color:transparent] matter-press " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

const off = "bg-transparent text-fg-muted hover:bg-surface-1 hover:text-fg";
const on = "bg-surface-1 text-accent-text forced-colors:border forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]";

/** One tab: flat square cell, framed in amber corner brackets with chevrons while active. */
export function TabsTriggerHeatBody({ value, shapeClass, active, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  return (
    <TabsPrimitive.Trigger
      ref={triggerRef}
      value={value}
      data-body="heat"
      className={[base, shapeClass, active ? on : off, className].join(" ")}
      {...rootProps}
    >
      {active && <span aria-hidden="true" className={brackets} />}
      {active && <span aria-hidden="true">‹</span>}
      <span className="matter-trim relative">{children}</span>
      {active && <span aria-hidden="true">›</span>}
    </TabsPrimitive.Trigger>
  );
}
