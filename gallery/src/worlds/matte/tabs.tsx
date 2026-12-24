/**
 * Tabs, Matte's body: muted words on a 0.5px hairline, the chosen tab in ink with a 2px ink rule (whole pixels, so it shows on a 1x screen) that glides under
 * it, as the reference's tabs do. No blue anywhere; focus is the 2px outline. Arrow keys, roving focus and panels are Radix's, wired by the contract (tabs.tsx).
 */
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion } from "motion/react";
import type { TabsListBodyProps, TabsTriggerBodyProps } from "@/components/tabs";

/** The list is a hairline under a scrolling row. */
export function TabsListMatteBody({ className, rootProps }: TabsListBodyProps) {
  return (
    <div data-body="matte" className="relative before:pointer-events-none before:absolute before:inset-x-0 before:bottom-0 before:h-(--matte-ring-w) before:bg-(--line)">
      <TabsPrimitive.List className={"flex w-full gap-1 overflow-x-auto [scrollbar-width:none] " + className} {...rootProps} />
    </div>
  );
}

const trigger =
  "matter-target relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none font-title " +
  "text-[color-mix(in_oklab,var(--fg)_74%,transparent)] matter-press hover:text-fg data-[state=active]:text-fg " +
  "[-webkit-tap-highlight-color:transparent] enabled:pointer-coarse:active:text-fg " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/** The chosen tab keeps its rule mounted so it glides. */
export function TabsTriggerMatteBody({ value, active, shapeClass, enter, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  return (
    <TabsPrimitive.Trigger
      ref={triggerRef}
      value={value}
      data-body="matte"
      className={[trigger, shapeClass, "rounded-[calc(var(--radius-control)-4px)]", className].join(" ")}
      {...rootProps}
    >
      {active && (
        <motion.span
          layoutId="tabs-rule"
          transition={enter}
          aria-hidden="true"
          className="absolute inset-x-3 bottom-0 -z-10 h-0.5 rounded-pill bg-fg forced-colors:bg-[Highlight]"
        />
      )}
      <span className="matter-trim relative">{children}</span>
    </TabsPrimitive.Trigger>
  );
}
