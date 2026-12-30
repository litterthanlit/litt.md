/**
 * Tabs, Device's body (proposals/worlds.md, Bodies; material.md, 8): legends engraved on the body over one groove, with
 * one pointer in it, like the needle on a radio's dial.
 *
 * - Each tab is a legend, an engraved caption in normal letters (matter-legend: --engrave), --fg-subtle until chosen and
 *   --fg when it is. Under the row runs one groove (--slot, --slot-shade; `data-part="slot"`) and in it one ink pointer as
 *   wide as the current word. The pointer never says the state alone: aria-selected does, and so does the word's ink.
 *   Tabs take no accent (R6 keeps it for the view's one accent).
 * - Motion: the pointer slides along the groove to the new tab on the contract's spring (the same one Press's face and
 *   Depth's rule ride), because the groove is there to carry it. Reduced motion puts it there at once.
 * - Forced colors drops shadows and fills, so the groove is an outline and the pointer a system highlight.
 * - The contract (value, the roles, roving focus, arrow keys, the touch fill) is tabs.tsx's.
 */
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion } from "motion/react";
import type { TabsListBodyProps, TabsTriggerBodyProps } from "@/components/tabs";

/** The row: the legends, and the groove under them. */
export function TabsListDeviceBody({ className, rootProps }: TabsListBodyProps) {
  return (
    <div data-body="device" className="relative">
      <span aria-hidden="true" data-part="slot" className="pointer-events-none absolute inset-x-0 bottom-0 h-1.25 rounded-pill bg-slot shadow-(--slot-shade) forced-colors:border" />
      <TabsPrimitive.List className={"relative flex w-full overflow-x-auto [scrollbar-width:none] " + className} {...rootProps} />
    </div>
  );
}

const base =
  "matter-target group/tab relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none " +
  "font-title text-small [-webkit-tap-highlight-color:transparent] " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/* A legend over the groove. */
const legend = "h-control-md px-control-pad-md pb-1.25 rounded-control text-fg-subtle hover:text-fg data-[state=active]:text-fg enabled:pointer-coarse:active:text-fg";

/* The pointer: a hair inside the groove, as wide as the word. */
const pointer = "absolute inset-x-control-pad-md bottom-px h-0.75 rounded-pill bg-fg forced-colors:bg-[Highlight]";

/** One tab: a legend, and the pointer when it is the open one. The selected state is Radix's data-state. */
export function TabsTriggerDeviceBody({ value, active, enter, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  return (
    <TabsPrimitive.Trigger
      ref={triggerRef}
      value={value}
      data-body="device"
      className={[base, legend, className].join(" ")}
      {...rootProps}
    >
      <span className="matter-trim relative">{children}</span>
      {active && <motion.span layoutId="tabs-indicator" transition={enter} aria-hidden="true" className={pointer} />}
    </TabsPrimitive.Trigger>
  );
}
