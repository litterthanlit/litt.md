/**
 * Select, Matte's body. The trigger is the input's grey well (40px, 14px corner, a 0.5px ring, no border); open or
 * focused it turns to paper under the 2px blue ring, and the chevron is a filled grey icon (--matte-icon). The list is a
 * paper popover at an 18px corner held by the pop shadow (a 0.5px ring and an inset top glow), rows 42px high at a 12px
 * corner (concentric with the 6px pad), the picked row in ink with an ink check. Keyboard, positioning and the gliding
 * highlight are the contract's (select.tsx).
 */
import * as SelectPrimitive from "@radix-ui/react-select";
import { motion } from "motion/react";
import { CheckIcon } from "@/components/icons";
import type { SelectListBodyProps, SelectRowBodyProps, SelectSize, SelectTriggerBodyProps } from "@/components/select";

const field =
  "group/trigger flex w-full min-w-0 cursor-pointer items-center gap-control rounded-control bg-surface-2 text-left font-normal text-fg " +
  "shadow-[inset_0_0_0_var(--matte-ring-w)_var(--matte-ring)] " +
  "data-placeholder:text-fg-subtle " +
  "pointer-coarse:text-(length:--control-text-lg) " +
  "[-webkit-tap-highlight-color:transparent] " +
  "transition-[background-color,color,box-shadow] duration-(--dur-instant) ease-matter " +
  "data-[state=open]:bg-surface-1 " +
  "data-[state=open]:shadow-[0_0_0_var(--matte-ring-w)_var(--matte-ring),0_0_0_3px_color-mix(in_oklab,var(--focus)_22%,transparent),inset_0_0_0_2px_var(--focus)] " +
  "focus-visible:outline-none focus-visible:bg-surface-1 " +
  "focus-visible:shadow-[0_0_0_var(--matte-ring-w)_var(--matte-ring),0_0_0_3px_color-mix(in_oklab,var(--focus)_22%,transparent),inset_0_0_0_2px_var(--focus)] " +
  "aria-invalid:shadow-[inset_0_0_0_1px_var(--danger)] " +
  "aria-invalid:focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--danger)_22%,transparent),inset_0_0_0_2px_var(--danger)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:data-placeholder:text-fg-disabled disabled:shadow-none " +
  "forced-colors:border";

const sizes: Record<SelectSize, string> = {
  sm: "h-control-sm px-3 text-small pointer-coarse:h-control-md",
  md: "h-control-md px-3.5 text-body",
  lg: "h-control-lg px-4 text-(length:--control-text-lg)",
};

/** A filled chevron, 16px, in the grey icon color. */
function ChevronFilled({ className }: { className?: string }) {
  return (
    <svg width={16} height={16} viewBox="0 0 16 16" aria-hidden="true" focusable="false" className={className}>
      <path d="M4.2 6.1a.75.75 0 0 1 1.2-.6L8 7.6l2.6-2.1a.75.75 0 0 1 .95 1.16l-3.07 2.5a.75.75 0 0 1-.96 0L4.45 6.66a.75.75 0 0 1-.25-.56Z" fill="currentColor" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" />
    </svg>
  );
}

/** The trigger holds the value and a filled grey chevron. */
export function SelectMatteTrigger({ root, size, className, selected, placeholder }: SelectTriggerBodyProps) {
  return (
    <SelectPrimitive.Trigger {...root} data-body="matte" className={[field, sizes[size], className].join(" ")}>
      <span className="min-w-0 flex-1 truncate">
        <SelectPrimitive.Value placeholder={placeholder}>{selected}</SelectPrimitive.Value>
      </span>
      <SelectPrimitive.Icon asChild>
        <ChevronFilled className="shrink-0 text-(--matte-icon) group-disabled/trigger:text-fg-disabled" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

/** The popover: paper, an 18px corner, the pop shadow (ring and top glow), a 6px pad. */
export function SelectMatteList({ root, glide, children }: SelectListBodyProps) {
  return (
    <motion.div
      {...root}
      data-body="matte"
      className={
        "group/list relative z-50 max-h-(--radix-select-content-available-height) max-w-(--radix-select-content-available-width) " +
        "min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) rounded-[calc(var(--radius-surface)-4px)] bg-surface-1 shadow-float outline-none forced-colors:border"
      }
    >
      <SelectPrimitive.Viewport
        ref={glide.ref}
        className="isolate rounded-[calc(var(--radius-surface)-4px)] p-1.5 overscroll-contain [&>[data-ring]]:rounded-[calc(var(--radius-control)-2px)] [scrollbar-color:var(--line-strong)_transparent]! [scrollbar-width:thin]!"
      >
        {glide.highlight}
        {children}
      </SelectPrimitive.Viewport>
    </motion.div>
  );
}

const row =
  "relative flex h-(--matte-h-row) w-full scroll-my-1.5 cursor-pointer select-none items-center gap-3 rounded-[calc(var(--radius-control)-2px)] px-3 text-body outline-none " +
  "[-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "text-fg-muted data-[state=checked]:font-title data-[state=checked]:text-fg group-data-[quiet=false]/list:data-[highlighted]:text-fg " +
  "forced-colors:group-data-[quiet=false]/list:data-[highlighted]:[forced-color-adjust:none] forced-colors:group-data-[quiet=false]/list:data-[highlighted]:text-[HighlightText] forced-colors:group-data-[quiet=false]/list:data-[highlighted]:**:text-[HighlightText] " +
  "data-[disabled]:pointer-events-none data-[disabled]:text-fg-disabled " +
  "pointer-coarse:active:bg-surface-2 pointer-coarse:active:text-fg";

/** The picked row keeps an ink check in a fixed cell, even when the highlight moves. */
export function SelectMatteRow({ item, option }: SelectRowBodyProps) {
  return (
    <SelectPrimitive.Item {...item} className={row}>
      <span className="min-w-0 flex-1 truncate">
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
