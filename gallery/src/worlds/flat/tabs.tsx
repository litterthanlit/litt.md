/** Depth tabs. Page sections use an underline. Segmented tabs raise the selected view. */
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion } from "motion/react";
import type { TabsListBodyProps, TabsTriggerBodyProps } from "@/components/tabs";

/** Keep long labels reachable on narrow screens. */
export function TabsListFlatBody({ variant, size, className, rootProps }: TabsListBodyProps) {
  if (variant === "underline") {
    return (
      <div data-body="flat" data-depth-part="tabs" data-variant={variant}>
        <TabsPrimitive.List className={"flex w-full gap-1 overflow-x-auto [scrollbar-width:none] " + className} {...rootProps} />
      </div>
    );
  }
  return (
    <TabsPrimitive.List
      data-body="flat"
      data-depth-part="tabs"
      data-variant={variant}
      className={
        "inline-flex w-fit max-w-full gap-0.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] " +
        (size === "sm" ? "h-control-sm pointer-coarse:h-control-md " : "h-control-md ") +
        className
      }
      {...rootProps}
    />
  );
}

/* What a finger holding a tab shows: the fg 6% fill that rows and segments share, and the stronger text color. */
const press =
  "[-webkit-tap-highlight-color:transparent] " +
  "enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] enabled:pointer-coarse:active:text-fg";

const trigger =
  "matter-target relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none rounded-pill font-title " +
  "text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:text-fg data-[state=active]:text-fg " +
  press + " " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";

/** Keep the selected indicator mounted under the active label. */
export function TabsTriggerFlatBody({ value, active, shapeClass, enter, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  return (
    <TabsPrimitive.Trigger ref={triggerRef} value={value} data-body="flat" className={[trigger, shapeClass, className].join(" ")} {...rootProps}>
      {active && (
        <motion.span
          data-depth-indicator=""
          layoutId="tabs-indicator"
          transition={enter}
          aria-hidden="true"
          className="absolute inset-0 -z-10 rounded-pill bg-block forced-colors:border-2 forced-colors:border-[Highlight] forced-colors:bg-transparent forced-colors:[forced-color-adjust:none]"
        />
      )}
      <span className="matter-trim relative">{children}</span>
    </TabsPrimitive.Trigger>
  );
}
