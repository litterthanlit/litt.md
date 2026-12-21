/**
 * Tabs, Device's body (proposals/worlds.md, Bodies; material.md, 8): legends engraved on the body, with a lamp under
 * the current one. It switches on in place and never glides.
 *
 * - Each tab is a legend, a caption in the mono as engraved capitals (matter-legend: --label-case,
 *   --label-tracking, --engrave), --fg-subtle until chosen and --fg when it is. Under every legend sits a small lamp
 *   (6px). The current one is lit in --fg, the rest are dim rings. A lamp never says the state alone: aria-selected does,
 *   and so does the word's ink. Tabs take no accent (R6 keeps it for the view's one accent). A hairline runs under the
 *   row, as on the other bodies.
 * - Motion: nothing travels between tabs. The change switches in place in three steps on the instant tier (steps(3,
 *   end), --dur-instant), as the switch's detent does: the lamp lights and the word's ink changes.
 *   Reduced motion zeroes the tier, so the step is at once.
 * - Forced colors drops shadows and fills, so a lit lamp is a system highlight and an unlit one an outline.
 * - The contract (value, the roles, roving focus, arrow keys, the touch fill) is tabs.tsx's.
 */
import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { CSSProperties } from "react";
import type { TabsListBodyProps, TabsTriggerBodyProps } from "@/components/tabs";

/* The step: three even steps on the instant tier, as the display's segments light. */
const STEPS = "steps(3, end)";
const STEP: CSSProperties = {
  transitionProperty: "color, background-color, box-shadow, transform",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: STEPS,
};

/** The row: a hairline under the legends. */
export function TabsListDeviceBody({ className, rootProps }: TabsListBodyProps) {
  return (
    <div data-body="device" className="border-b border-line">
      <TabsPrimitive.List className={"-mb-px flex w-full overflow-x-auto pb-px [scrollbar-width:none] " + className} {...rootProps} />
    </div>
  );
}

const base =
  "matter-target group/tab relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none " +
  "font-title text-small [-webkit-tap-highlight-color:transparent] " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";

/* A legend with its lamp below. */
const legend = "h-control-md px-control-pad-md pb-1.5 rounded-control text-fg-subtle hover:text-fg data-[state=active]:text-fg enabled:pointer-coarse:active:text-fg";

/* The lamp: unlit a dim ring, lit the ink of the body. */
const lamp =
  "size-1.5 shrink-0 rounded-pill shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--fg)_30%,transparent)] " +
  "group-data-[state=active]/tab:bg-fg group-data-[state=active]/tab:shadow-[0_0_5px_color-mix(in_oklab,var(--fg)_45%,transparent)] " +
  "forced-colors:border forced-colors:bg-transparent forced-colors:group-data-[state=active]/tab:bg-[Highlight]";

/** One tab: a legend and its lamp. The selected state is Radix's data-state. */
export function TabsTriggerDeviceBody({ value, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  return (
    <TabsPrimitive.Trigger
      ref={triggerRef}
      value={value}
      data-body="device"
      className={[base, legend, className].join(" ")}
      {...rootProps}
      style={{ ...STEP, ...rootProps.style }}
    >
      <span className="matter-trim relative">{children}</span>
      <span aria-hidden="true" className={lamp + " absolute bottom-1 left-1/2 -translate-x-1/2"} style={STEP} />
    </TabsPrimitive.Trigger>
  );
}
