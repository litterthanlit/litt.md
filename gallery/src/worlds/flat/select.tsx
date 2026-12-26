/** Depth select. The contract handles positioning, keyboard navigation and the moving highlight. */
import * as SelectPrimitive from "@radix-ui/react-select";
import { motion } from "motion/react";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import type { SelectListBodyProps, SelectRowBodyProps, SelectTriggerBodyProps } from "@/components/select";

const field =
  "matter-edge group/trigger flex w-full min-w-0 cursor-pointer items-center gap-control rounded-control bg-block text-left font-normal text-fg " +
  "data-placeholder:text-fg-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "[-webkit-tap-highlight-color:transparent] " +
  "hover:bg-(--block-hover) enabled:pointer-coarse:active:bg-(--block-hover) " +
  "data-[state=open]:bg-[color-mix(in_oklab,var(--block),var(--fg)_9%)] " +
  "matter-press " +
  "focus-visible:outline-none focus-visible:shadow-(--focus-ring) " +
  "aria-invalid:shadow-[0_0_0_2px_var(--canvas),0_0_0_4px_var(--danger)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:data-placeholder:text-fg-disabled " +
  "disabled:shadow-none " +
  "forced-colors:border forced-colors:focus-visible:outline-(length:--focus-width) forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-offset-(--focus-gap)";

const sizeMd = "h-control-md px-control-pad-md text-body";

/** The trigger holds the value and an open-state chevron. */
export function SelectFlatTrigger({ root, className, selected, placeholder }: SelectTriggerBodyProps) {
  return (
    <SelectPrimitive.Trigger {...root} data-body="flat" data-depth-part="select" className={[field, sizeMd, className].join(" ")}>
      <span className="min-w-0 flex-1 truncate">
        <SelectPrimitive.Value placeholder={placeholder}>{selected}</SelectPrimitive.Value>
      </span>
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="shrink-0 text-fg-subtle group-disabled/trigger:text-fg-disabled" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

/** The portal carries its own marker for Depth styles. */
export function SelectFlatList({ root, glide, children }: SelectListBodyProps) {
  return (
    <motion.div
      {...root}
      data-body="flat"
      data-depth-part="select"
      data-depth-list=""
      data-depth-float="select"
      className={
        "group/list relative z-50 max-h-(--radix-select-content-available-height) max-w-(--radix-select-content-available-width) " +
        "min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) matter-paper rounded-panel bg-surface-1 shadow-float outline-none forced-colors:border"
      }
    >
      <SelectPrimitive.Viewport
        ref={glide.ref}
        className="isolate rounded-control p-1 overscroll-contain [&>[data-ring]]:rounded-[calc(var(--radius-control)-4px)] [scrollbar-color:var(--line-strong)_transparent]! [scrollbar-width:thin]!"
      >
        {glide.highlight}
        {children}
      </SelectPrimitive.Viewport>
    </motion.div>
  );
}

/* A row is one line of ink. The chosen one is told by its check at the start, and nothing else; a description sits in grey under it. */
const row =
  "relative flex min-h-control-md w-full scroll-my-1 cursor-pointer select-none items-center gap-2.5 rounded-[calc(var(--radius-control)-4px)] px-3 py-1.5 text-small text-fg outline-none " +
  "[-webkit-tap-highlight-color:transparent] " +
  "matter-press " +
  "forced-colors:group-data-[quiet=false]/list:data-[highlighted]:[forced-color-adjust:none] forced-colors:group-data-[quiet=false]/list:data-[highlighted]:text-[HighlightText] forced-colors:group-data-[quiet=false]/list:data-[highlighted]:**:text-[HighlightText] " +
  "data-[disabled]:pointer-events-none data-[disabled]:text-fg-disabled " +
  "pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_7%,transparent)]";

/** The chosen option carries a check in a fixed cell at the start, so the labels line up whether or not one is chosen. */
export function SelectFlatRow({ item, option }: SelectRowBodyProps) {
  return (
    <SelectPrimitive.Item {...item} className={row}>
      <span className="grid size-4 shrink-0 place-items-center">
        <SelectPrimitive.ItemIndicator className="grid place-items-center text-fg">
          <CheckIcon />
        </SelectPrimitive.ItemIndicator>
      </span>
      <span className="grid min-w-0 flex-1">
        <span className="truncate">
          <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
        </span>
        {option.description && <span className="truncate text-caption text-fg-muted">{option.description}</span>}
      </span>
    </SelectPrimitive.Item>
  );
}
