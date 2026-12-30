/**
 * Select, Plain's body (proposals/plain.md, Quiet): a field like the text field, and a list that is the page again.
 *
 * - The trigger is Input's pale shape with the value in --fg and a plain chevron after it. The hand, and the open list,
 *   take it one step darker; an error tints it. In a table it is only the word and its chevron.
 * - The list is one flat sheet a step darker than the shape, so it reads on the page and on a field. No edge, no shadow.
 * - Rows are --fg-muted words at the title weight. The current one is --fg with a check; the row under the hand is --fg
 *   on the page's white, and the keys' row also takes the --focus outline.
 * - The contract (props, roles, keys, the highlight's focus, the exit) is select.tsx's.
 */
import * as SelectPrimitive from "@radix-ui/react-select";
import { motion } from "motion/react";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import type { SelectListBodyProps, SelectRowBodyProps, SelectTriggerBodyProps } from "@/components/select";

const field =
  "matter-edge group/trigger flex w-full min-w-0 cursor-pointer matter-press items-center gap-control rounded-control bg-(--shape) px-3.5 text-left font-normal text-fg " +
  "data-placeholder:text-fg-subtle pointer-coarse:text-(length:--control-text-lg) [-webkit-tap-highlight-color:transparent] " +
  "enabled:hover:bg-(--shape-held) data-[state=open]:bg-(--shape-held) aria-invalid:bg-(--shape-wrong)! " +
  /* In a table the row holds it, so it is a word and its chevron. */
  "in-[td]:bg-transparent! in-[td]:px-0 " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:data-placeholder:text-fg-disabled forced-colors:border";

const sizeMd = "h-control-md text-body";

/** Plain, the trigger: the value on the shape, and a plain chevron. */
export function SelectPlainTrigger({ root, className, selected, placeholder }: SelectTriggerBodyProps) {
  return (
    <SelectPrimitive.Trigger {...root} data-body="plain" className={[field, sizeMd, className].join(" ")}>
      <span className="min-w-0 flex-1 truncate">
        <SelectPrimitive.Value placeholder={placeholder}>{selected}</SelectPrimitive.Value>
      </span>
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="shrink-0 text-fg-subtle group-disabled/trigger:text-fg-disabled" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

/** Plain, the list: one flat sheet. */
export function SelectPlainList({ root, glide, children }: SelectListBodyProps) {
  return (
    <motion.div
      {...root}
      data-body="plain"
      className={
        "group/list relative z-50 max-h-(--radix-select-content-available-height) max-w-(--radix-select-content-available-width) " +
        "min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) rounded-surface bg-(--shape-held) " +
        "outline-none forced-colors:border"
      }
    >
      <SelectPrimitive.Viewport
        ref={glide.ref}
        className="isolate p-1.5 overscroll-contain [&>[data-ring]]:rounded-control [&>[data-ring]]:bg-canvas [&>[data-ring]]:shadow-none [&>[data-ring=true]]:shadow-[inset_0_0_0_2px_var(--focus)] forced-colors:[&>[data-ring]]:bg-[Highlight] [scrollbar-color:var(--line-strong)_transparent]! [scrollbar-width:thin]!"
      >
        {glide.highlight}
        {children}
      </SelectPrimitive.Viewport>
    </motion.div>
  );
}

const row =
  "group/row relative flex h-control-md w-full scroll-my-1 cursor-pointer select-none items-center gap-3 rounded-control px-3.5 text-small font-title text-fg-muted outline-none " +
  "[-webkit-tap-highlight-color:transparent] " +
  "data-[state=checked]:text-fg group-data-[quiet=false]/list:data-[highlighted]:text-fg data-[highlighted]:text-fg pointer-coarse:active:text-fg " +
  "forced-colors:group-data-[quiet=false]/list:data-[highlighted]:[forced-color-adjust:none] forced-colors:group-data-[quiet=false]/list:data-[highlighted]:text-[HighlightText] forced-colors:group-data-[quiet=false]/list:data-[highlighted]:**:text-[HighlightText] " +
  "data-[disabled]:pointer-events-none data-[disabled]:text-fg-disabled";

/** Plain, a row: a word in grey, the current one in the ink with a check, the one under the hand in the ink. */
export function SelectPlainRow({ item, option }: SelectRowBodyProps) {
  return (
    <SelectPrimitive.Item {...item} className={row}>
      <span className="min-w-0 flex-1">
        <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
      </span>
      <span className="grid size-4 shrink-0 place-items-center">
        <SelectPrimitive.ItemIndicator className="grid place-items-center text-fg">
          <CheckIcon />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}
