/**
 * Tabs, Matte's body. Underline (page sections): muted words on a 0.5px hairline, the chosen tab in ink with a
 * 1.5px ink rule that glides under it, as the reference's tabs do. Segmented: the grey well with a white paper key
 * (0.5px ring, lit top highlight) behind the chosen tab, at concentric corners. No blue anywhere; focus is the 2px
 * outline. Arrow keys, roving focus and panels are Radix's, wired by the contract (tabs.tsx).
 */
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion } from "motion/react";
import type { TabsListBodyProps, TabsTriggerBodyProps } from "@/components/tabs";

/** The underline list is a hairline under a scrolling row; the segmented list is the grey well. */
export function TabsListMatteBody({ variant, size, className, rootProps }: TabsListBodyProps) {
  if (variant === "underline") {
    return (
      <div data-body="matte" data-variant={variant} className="relative after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-(--matte-ring-w) after:bg-(--line)">
        <TabsPrimitive.List className={"flex w-full gap-1 overflow-x-auto [scrollbar-width:none] " + className} {...rootProps} />
      </div>
    );
  }
  return (
    <TabsPrimitive.List
      data-body="matte"
      data-variant={variant}
      className={
        "inline-flex w-fit max-w-full gap-0.5 overflow-x-auto overflow-y-hidden rounded-control bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] p-0.5 forced-colors:border [scrollbar-width:none] " +
        (size === "sm" ? "h-control-sm pointer-coarse:h-control-md " : "h-control-md ") +
        className
      }
      {...rootProps}
    />
  );
}

const trigger =
  "matter-target relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none font-title " +
  "text-[color-mix(in_oklab,var(--fg)_74%,transparent)] transition-colors duration-(--dur-instant) ease-matter hover:text-fg data-[state=active]:text-fg " +
  "[-webkit-tap-highlight-color:transparent] enabled:pointer-coarse:active:text-fg " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";

/** The chosen tab keeps its indicator mounted so it glides: a rule (underline) or a paper key (segmented). */
export function TabsTriggerMatteBody({ value, variant, active, shapeClass, enter, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  const underline = variant === "underline";
  return (
    <TabsPrimitive.Trigger
      ref={triggerRef}
      value={value}
      data-body="matte"
      className={[trigger, shapeClass, underline ? "rounded-[calc(var(--radius-control)-4px)]" : "rounded-[calc(var(--radius-control)-2px)]", className].join(" ")}
      {...rootProps}
    >
      {active && (
        <motion.span
          layoutId={underline ? "tabs-rule" : "tabs-indicator"}
          transition={enter}
          aria-hidden="true"
          className={
            underline
              ? "absolute inset-x-3 bottom-0 -z-10 h-[1.5px] rounded-pill bg-fg forced-colors:bg-[Highlight]"
              : "matter-lit-soft absolute inset-0 -z-10 rounded-[calc(var(--radius-control)-2px)] bg-surface-1 forced-colors:border-2 forced-colors:border-[Highlight] forced-colors:bg-transparent forced-colors:[forced-color-adjust:none]"
          }
        />
      )}
      <span className="matter-trim relative">{children}</span>
    </TabsPrimitive.Trigger>
  );
}
