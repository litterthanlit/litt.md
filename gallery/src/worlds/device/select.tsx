/**
 * Select, the Device body (material.md, 8): a field with the value and its step keys, and a list on a plate of the body.
 *
 * - The trigger is one well (--field, --field-shade, `data-part="well"`) at the control height, the value plain text in
 *   it. Pressing the value opens the list, as Radix's trigger does. Its end carries two small keys (--block, --key-lift,
 *   `data-part="key"`) that step to the previous and the next option without opening the list, 44px wide with a 44px
 *   target on a coarse pointer. They sink the whole --press-depth (2px), and one lies flat at the end of the list.
 * - Inside another well, such as a composer, it is a plain trigger with a chevron: a well in a well reads as a hole.
 *   A well under 12rem wide, as in a rule's row, shows the chevron too: the keys would eat the value.
 * - The value's button runs the whole well, under the keys, so the open list is as wide as the field.
 * - The keys are a pointer extra: out of the tab order and the accessibility tree, and a press on one never moves focus,
 *   so the keyboard is Radix's alone.
 * - The list floats: a plate of the body with a lift. The current row is marked by a lamp lit at its start, never the
 *   lamp alone: the word stays and aria-selected says it.
 * - The highlight switches from row to row in place, in the selection blue (--select, --select-ink), in steps on the
 *   instant tier. The list switches on and off where it stands, with no slide.
 * - Forced colors drops shadows and fills, so the well, the keys and the list get real borders, a lit lamp is a system
 *   highlight and an unlit one an outline, and the highlighted row is Highlight with HighlightText.
 * - The contract (props, roles, keys, the exit) is select.tsx's.
 */
import * as SelectPrimitive from "@radix-ui/react-select";
import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronDownIcon } from "@/components/icons";
import type { SelectListBodyProps, SelectRowBodyProps, SelectTriggerBodyProps } from "@/components/select";


/* Device changes in place, in three steps on the instant tier. */
const STEPS = "steps(3, end)";
const stepped: CSSProperties = { transitionTimingFunction: `${STEPS}` };

/* The well holds the value and the keys, 4px in, so their corners are the well's less 4px. */
const wellLook =
  "matter-edge group/readout relative flex w-full min-w-0 items-stretch gap-1 rounded-control bg-field p-1 text-field-ink " +
  "shadow-(--field-shade) forced-colors:border " +
  "has-[:focus-visible]:outline-(length:--focus-width) has-[:focus-visible]:outline-offset-(--focus-gap) has-[:focus-visible]:outline-focus " +
  "data-[invalid]:shadow-[inset_0_0_0_1px_var(--danger),var(--field-shade)] " +
  "data-[disabled]:bg-transparent data-[disabled]:text-fg-disabled data-[disabled]:shadow-[inset_0_0_0_1px_var(--line-strong)] " +
  "in-data-[part=well]:bg-transparent in-data-[part=well]:p-0 in-data-[part=well]:text-fg in-data-[part=well]:shadow-none";

const sizeMd = "h-control-md text-body";
/* The well's own 4px counts, so the value starts where an Input's does. */
const padMd = "pl-[calc(var(--control-pad-md)-4px)] in-[[data-part=well]_[data-part=well]]:pl-control-pad-md";

const readout =
  "flex h-full min-w-0 flex-1 cursor-pointer items-center rounded-[calc(var(--radius-control)-2px)] text-left font-normal text-field-ink outline-none " +
  "data-placeholder:text-field-ink-subtle pointer-coarse:text-(length:--control-text-lg) " +
  "[-webkit-tap-highlight-color:transparent] " +
  "matter-press matter-press-wide " +
  "hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] data-[state=open]:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
  "disabled:cursor-not-allowed disabled:bg-transparent disabled:text-fg-disabled disabled:hover:bg-transparent";

const keys = "absolute inset-y-1 right-1 flex gap-0.5";
/* The room the two keys and their gap take at the value's end. */
const keysRoom = "pr-[4.875rem] pointer-coarse:pr-[5.875rem]";
/** A well narrower than this has no room for the keys. */
const TIGHT = 192;
const keyBox =
  "matter-target relative grid w-9 cursor-pointer place-items-center rounded-[calc(var(--radius-control)-2px)] bg-block text-fg-muted shadow-(--key-lift) " +
  "pointer-coarse:w-11 [-webkit-tap-highlight-color:transparent] " +
  "matter-press " +
  "enabled:hover:bg-(--block-hover) enabled:hover:text-fg " +
  "enabled:active:shadow-(--block-press) enabled:active:translate-y-(--press-sink) " +
  "disabled:cursor-not-allowed disabled:bg-transparent disabled:text-fg-disabled disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border";

/* Small solid triangles, the way a hardware key is marked. They draw in the key's ink. */
function Arrow({ up }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 8 8" aria-hidden="true" className="size-2 shrink-0 forced-colors:fill-[CanvasText]">
      <path d={up ? "M1 5.5 4 2.5 7 5.5Z" : "M1 2.5 4 5.5 7 2.5Z"} fill="currentColor" />
    </svg>
  );
}

function Key({ up, onPress, disabled }: { up?: boolean; onPress: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      disabled={disabled}
      /* A press never takes focus from the readout, and never starts a drag on the page behind. */
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      data-part="key"
      className={keyBox}
      style={stepped}
    >
      <Arrow up={up} />
    </button>
  );
}

/** Device, the trigger: the value in a well, with its step keys at the end. The trigger is a well itself, so what changes
    inside another well (a composer) asks for two. There it is the value and a chevron. */
export function SelectDeviceTrigger({ root, className, invalid, disabled, selected, placeholder, step }: SelectTriggerBodyProps) {
  const well = useRef<HTMLDivElement>(null);
  const [tight, setTight] = useState(false);
  useLayoutEffect(() => {
    const el = well.current;
    if (!el) return;
    const measure = () => setTight(el.offsetWidth > 0 && el.offsetWidth < TIGHT);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div
      ref={well}
      data-body="device"
      data-part="well"
      data-invalid={invalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={[wellLook, sizeMd, className].join(" ")}
    >
      <SelectPrimitive.Trigger {...root} className={[readout, padMd, tight ? "pr-2" : keysRoom + " in-[[data-part=well]_[data-part=well]]:pr-0"].join(" ")} style={stepped}>
        <span className="min-w-0 flex-1 truncate">
          <SelectPrimitive.Value placeholder={placeholder}>{selected}</SelectPrimitive.Value>
        </span>
        <ChevronDownIcon className={"ml-1 shrink-0 text-fg-subtle " + (tight ? "" : "hidden in-[[data-part=well]_[data-part=well]]:block")} />
      </SelectPrimitive.Trigger>
      {!tight && (
        <span className={keys + " in-[[data-part=well]_[data-part=well]]:hidden"}>
          <Key up onPress={step.prev} disabled={disabled || !step.canPrev} />
          <Key onPress={step.next} disabled={disabled || !step.canNext} />
        </span>
      )}
    </div>
  );
}

/** Device, the list: a plate of the body with a lift, and the selection bar in blue. */
export function SelectDeviceList({ root, glide, children }: SelectListBodyProps) {
  return (
    <motion.div
      {...root}
      data-body="device"
      className={
        "group/list relative z-50 max-h-(--radix-select-content-available-height) max-w-(--radix-select-content-available-width) " +
        "min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) rounded-surface text-fg outline-none " +
        "[background:var(--plate-face)] shadow-[var(--plate-edge),var(--shadow-float)] forced-colors:border"
      }
    >
      <SelectPrimitive.Viewport
        ref={glide.ref}
        className="rounded-surface p-1 overscroll-contain [scrollbar-color:var(--line-strong)_transparent]! [scrollbar-width:thin]!"
      >
        {children}
      </SelectPrimitive.Viewport>
    </motion.div>
  );
}

const row =
  "relative flex h-control-md w-full scroll-my-1 cursor-pointer select-none items-center gap-3 rounded-control px-3 text-small outline-none " +
  "[-webkit-tap-highlight-color:transparent] " +
  "matter-press " +
  "text-fg-muted data-[state=checked]:text-fg data-[state=checked]:font-title " +
  "group-data-[quiet=false]/list:data-[highlighted]:text-select-ink group-data-[quiet=false]/list:data-[highlighted]:bg-select " +
  "forced-colors:group-data-[quiet=false]/list:data-[highlighted]:[forced-color-adjust:none] forced-colors:group-data-[quiet=false]/list:data-[highlighted]:bg-[Highlight] forced-colors:group-data-[quiet=false]/list:data-[highlighted]:text-[HighlightText] forced-colors:group-data-[quiet=false]/list:data-[highlighted]:**:text-[HighlightText] " +
  "data-[disabled]:pointer-events-none data-[disabled]:opacity-40 " +
  "pointer-coarse:active:bg-surface-2 pointer-coarse:active:text-fg";

const unlit = "size-1.5 rounded-pill bg-line-strong forced-colors:border forced-colors:bg-transparent";
const lit = "size-1.5 rounded-pill bg-current forced-colors:bg-[Highlight]";

/** Device, a row: a lamp at its start, lit on the current option, and the word. */
export function SelectDeviceRow({ item, option }: SelectRowBodyProps) {
  return (
    <SelectPrimitive.Item {...item} className={row} style={stepped}>
      <span aria-hidden="true" data-part="light" className="relative grid size-4 shrink-0 place-items-center">
        <span className={unlit} />
        <SelectPrimitive.ItemIndicator className="absolute inset-0 grid place-items-center">
          <span className={lit} />
        </SelectPrimitive.ItemIndicator>
      </span>
      <span className="min-w-0 flex-1 truncate">
        <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
      </span>
    </SelectPrimitive.Item>
  );
}
