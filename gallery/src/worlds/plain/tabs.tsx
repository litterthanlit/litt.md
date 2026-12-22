/**
 * Tabs, Plain's body (proposals/plain.md, Quiet): a row of words, the chosen one held in four corner brackets.
 *
 * - The chosen tab is --fg inside four 4px corner marks; every other is --fg-muted, and comes to --fg under the hand.
 *   Nothing else is drawn, no underline, no rule under the row and no frame round the panel: space parts the row from
 *   what it shows.
 * - Each word has room for its brackets on both sides, and the row steps back by that room, so the first word sits
 *   flush with the page's edge.
 * - Disabled is --fg-disabled. Forced colors: the chosen tab's brackets take the system's text color, and it gets a
 *   Highlight outline, so it still differs from its neighbours in a screenshot.
 * - The contract (value, the roles, roving focus, arrow keys) is tabs.tsx's. Nothing glides.
 */
import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { TabsListBodyProps, TabsTriggerBodyProps } from "@/components/tabs";

/** The row: words in a line. It steps back by a word's side room (-mx-3), so the first word is flush. */
export function TabsListPlainBody({ className, rootProps }: TabsListBodyProps) {
  return (
    <TabsPrimitive.List
      data-body="plain"
      className={"-mx-3 flex w-[calc(100%+24px)] max-w-[calc(100%+24px)] overflow-x-auto [scrollbar-width:none] " + className}
      {...rootProps}
    />
  );
}

const trigger =
  "matter-target group/tab relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap select-none px-3 font-normal " +
  "text-fg-muted enabled:hover:text-fg data-[state=active]:cursor-default data-[state=active]:text-fg " +
  "[-webkit-tap-highlight-color:transparent] disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "forced-colors:data-[state=active]:outline-2 forced-colors:data-[state=active]:-outline-offset-2 forced-colors:data-[state=active]:outline-[Highlight] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/* Four corner marks, each two 1px bars 4px long, in the word's color: only on the chosen tab. */
const brackets =
  "pointer-events-none absolute -inset-x-2 -inset-y-1.5 hidden bg-no-repeat group-data-[state=active]/tab:block " +
  "[background-image:linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] " +
  "[background-size:4px_1px,1px_4px,4px_1px,1px_4px,4px_1px,1px_4px,4px_1px,1px_4px] " +
  "[background-position:left_top,left_top,right_top,right_top,left_bottom,left_bottom,right_bottom,right_bottom]";

/** One tab: a word in grey, or in the ink and the brackets while it is the chosen one. */
export function TabsTriggerPlainBody({ value, shapeClass, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  return (
    <TabsPrimitive.Trigger ref={triggerRef} value={value} data-body="plain" className={[trigger, shapeClass, className].join(" ")} {...rootProps}>
      <span className="matter-trim relative">
        <span aria-hidden="true" className={brackets} />
        {children}
      </span>
    </TabsPrimitive.Trigger>
  );
}
