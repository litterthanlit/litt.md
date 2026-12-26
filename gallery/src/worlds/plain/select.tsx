/**
 * Select, Plain's body (proposals/plain.md, Quiet): a field like the text field, and a list that is the page again.
 *
 * - The trigger is the input's line: no fill, no frame, no side padding, the value in --fg and a plain chevron after
 *   it, one 1px --line-control rule along its foot. Under the hand the rule goes to --fg; open, it is 2px in --fg;
 *   focus is 2px in --focus, an error 2px in --danger. Disabled thins it to --line.
 * - The list is the page inside one line: --canvas inside a 1px --line-control edge, no glass, no shadow, square.
 * - Rows are --fg-muted words at the title weight. The current one is --fg with a check; the row under the hand is --fg,
 *   and the keys' row also takes a --focus outline. The glide (glide.tsx) draws no wash; forced colors keeps its Highlight.
 * - The contract (props, roles, keys, the highlight's focus, the exit) is select.tsx's.
 */
import * as SelectPrimitive from "@radix-ui/react-select";
import { motion } from "motion/react";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import type { SelectListBodyProps, SelectRowBodyProps, SelectTriggerBodyProps } from "@/components/select";

const field =
  "matter-rule group/trigger flex w-full min-w-0 cursor-pointer matter-press items-center gap-control rounded-none bg-transparent px-0 text-left font-normal text-fg " +
  "data-placeholder:text-fg-subtle pointer-coarse:text-(length:--control-text-lg) [-webkit-tap-highlight-color:transparent] " +
  "bg-[linear-gradient(var(--plain-rule),var(--plain-rule))] bg-[length:100%_var(--plain-rule-w)] bg-bottom bg-no-repeat [--plain-rule:var(--line-control)] [--plain-rule-w:1px] " +
  "enabled:hover:[--plain-rule:var(--fg)] data-[state=open]:[--plain-rule:var(--fg)] data-[state=open]:[--plain-rule-w:2px] " +
  "focus-visible:outline-none focus-visible:[--plain-rule:var(--focus)] focus-visible:[--plain-rule-w:2px] " +
  "aria-invalid:[--plain-rule:var(--danger)] aria-invalid:[--plain-rule-w:2px] " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled disabled:data-placeholder:text-fg-disabled disabled:[--plain-rule:var(--line)] " +
  "forced-colors:border-b forced-colors:focus-visible:outline-(length:--focus-width) forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-offset-(--focus-gap)";

const sizeMd = "h-control-md text-body";

/** Plain, the trigger: the value on a line, and a plain chevron. */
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

/** Plain, the list: the page inside one line. */
export function SelectPlainList({ root, glide, children }: SelectListBodyProps) {
  return (
    <motion.div
      {...root}
      data-body="plain"
      className={
        "group/list relative z-50 max-h-(--radix-select-content-available-height) max-w-(--radix-select-content-available-width) " +
        "min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) rounded-none bg-canvas " +
        "shadow-[inset_0_0_0_1px_var(--line-control)] outline-none forced-colors:border"
      }
    >
      <SelectPrimitive.Viewport
        ref={glide.ref}
        className="isolate p-px overscroll-contain [&>[data-ring]]:rounded-none [&>[data-ring]]:bg-transparent [&>[data-ring]]:shadow-none [&>[data-ring=true]]:shadow-[inset_0_0_0_2px_var(--focus)] forced-colors:[&>[data-ring]]:bg-[Highlight] [scrollbar-color:var(--line-strong)_transparent]! [scrollbar-width:thin]!"
      >
        {glide.highlight}
        {children}
      </SelectPrimitive.Viewport>
    </motion.div>
  );
}

const row =
  "group/row relative flex h-control-md w-full scroll-my-1 cursor-pointer select-none items-center gap-3 px-4 text-small font-title text-fg-muted outline-none " +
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
