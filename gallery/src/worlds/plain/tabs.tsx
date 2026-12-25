/**
 * Tabs, Plain's body (proposals/plain.md): a row of words, the chosen one in the ink.
 *
 * - Every word is at the title weight, which says it can be pressed; the chosen one is --fg, the others --fg-muted and
 *   come to --fg under the hand. Nothing else is drawn. Space parts the row from what it shows.
 * - The row steps back by a word's side room, so the first word sits flush with the page's edge.
 * - Disabled is struck through in --fg-disabled, so it is not only paler. Forced colors underlines the chosen word.
 * - The contract (value, the roles, roving focus, arrow keys) is tabs.tsx's. Nothing glides.
 */
import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { TabsListBodyProps, TabsTriggerBodyProps } from "@/components/tabs";

/** The row: words in a line. It steps back by a word's side room, so the first word is flush, and ends where its box ends. */
export function TabsListPlainBody({ className, rootProps }: TabsListBodyProps) {
  return (
    <TabsPrimitive.List
      data-body="plain"
      className={"-ms-control-pad-md flex w-[calc(100%+var(--control-pad-md))] max-w-[calc(100%+var(--control-pad-md))] overflow-x-auto [scrollbar-width:none] " + className}
      {...rootProps}
    />
  );
}

const trigger =
  "matter-target relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap select-none font-title " +
  "text-fg-muted enabled:hover:text-fg data-[state=active]:cursor-default data-[state=active]:text-fg " +
  "[-webkit-tap-highlight-color:transparent] disabled:cursor-not-allowed disabled:text-fg-disabled disabled:line-through " +
  "forced-colors:data-[state=active]:underline forced-colors:data-[state=active]:decoration-2 forced-colors:data-[state=active]:underline-offset-4 " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/** One tab: a word, in the ink while it is the chosen one. */
export function TabsTriggerPlainBody({ value, shapeClass, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  return (
    <TabsPrimitive.Trigger ref={triggerRef} value={value} data-body="plain" className={[trigger, shapeClass, className].join(" ")} {...rootProps}>
      {children}
    </TabsPrimitive.Trigger>
  );
}
