/**
 * Select, the Device body (material.md, 8): a field with the value and its step keys, and a list on a plate of the body.
 *
 * - The trigger is one well (--field, --field-shade, `data-part="well"`) at the control height, the value plain text in
 *   it. Pressing the value opens the list, as Radix's trigger does. Its end carries one small wheel (--cap, ribbed,
 *   `data-part="cap"`) that rolls to the previous and the next option without opening the list, by a drag, a scroll or a
 *   press on its upper or lower half, 36px wide on a coarse pointer. The value rolls the same way as the wheel. At either
 *   end of the list the wheel gives a little and comes back.
 * - Inside another well, such as a composer, it is a plain trigger with a chevron: a well in a well reads as a hole.
 *   A well under 12rem wide, as in a rule's row, shows the chevron too: the wheel would eat the value.
 * - The value's button runs the whole well, under the wheel, so the open list is as wide as the field.
 * - The wheel is a pointer extra: out of the tab order and the accessibility tree, and a press on one never moves focus,
 *   so the keyboard is Radix's alone.
 * - The list floats: a plate of the body with a lift. The current row is marked by a lamp lit at its start, never the
 *   lamp alone: the word stays and aria-selected says it.
 * - The highlight switches from row to row in place, in the selection blue (--select, --select-ink), in steps on the
 *   instant tier. The list switches on and off where it stands, with no slide.
 * - Forced colors drops shadows and fills, so the well, the wheel and the list get real borders, a lit lamp is a system
 *   highlight and an unlit one an outline, and the highlighted row is Highlight with HighlightText.
 * - The contract (props, roles, keys, the exit) is select.tsx's.
 */
import * as SelectPrimitive from "@radix-ui/react-select";
import { animate, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useMotionDial, useTransition } from "@/motion";
import { ChevronDownIcon } from "@/components/icons";
import type { SelectListBodyProps, SelectRowBodyProps, SelectTriggerBodyProps } from "@/components/select";
import { useSound } from "@/motion/sound";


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

/* The room the wheel takes at the value's end. */
const wheelRoom = "pr-9 pointer-coarse:pr-12";
/** A well narrower than this has no room for the wheel. */
const TIGHT = 192;
/** How far the wheel is dragged, or scrolled, for one option, in px. */
const NOTCH = 21;

/**
 * The wheel: a knurled drum half sunk in the well's end, rolled by a drag, a scroll or a press on its upper or lower half.
 * Its ribs move with the hand, and past either end of the list it gives a little and rolls back.
 */
function Wheel({ step, disabled }: { step: SelectTriggerBodyProps["step"]; disabled: boolean }) {
  const { play } = useSound();
  const box = useRef<HTMLButtonElement>(null);
  const [roll, setRoll] = useState(0);
  const [held, setHeld] = useState(false);
  const hand = useRef<{ y: number; moved: boolean } | null>(null);
  const turn = (way: 1 | -1) => {
    if (disabled || !(way > 0 ? step.canNext : step.canPrev)) return false;
    play("notch");
    (way > 0 ? step.next : step.prev)();
    setRoll((r) => r - way * NOTCH);
    return true;
  };
  const latest = useRef(turn);
  latest.current = turn;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let sum = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      sum += e.deltaY;
      if (Math.abs(sum) < NOTCH) return;
      latest.current(sum > 0 ? 1 : -1);
      sum = 0;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);
  const [pull, setPull] = useState(0);
  const letGo = () => {
    hand.current = null;
    setPull(0);
    setHeld(false);
  };
  return (
    <button
      ref={box}
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      disabled={disabled}
      data-part="cap"
      data-no-drag=""
      /* A press never takes focus from the value, and never starts a drag on the page behind. */
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        hand.current = { y: e.clientY, moved: false };
      }}
      onPointerMove={(e) => {
        const h = hand.current;
        if (!h) return;
        const by = e.clientY - h.y;
        if (!h.moved && Math.abs(by) < 4) return;
        h.moved = true;
        setHeld(true);
        if (Math.abs(by) < NOTCH) return setPull(Math.max(-NOTCH, Math.min(NOTCH, by)));
        /* Up brings the next option round, as a thumb on a real wheel does. */
        if (turn(by < 0 ? 1 : -1)) {
          h.y += by < 0 ? -NOTCH : NOTCH;
          setPull(0);
        } else setPull(by < 0 ? -6 : 6);
      }}
      onPointerUp={(e) => {
        const h = hand.current;
        letGo();
        if (!h || h.moved) return;
        const r = e.currentTarget.getBoundingClientRect();
        turn(e.clientY > r.top + r.height / 2 ? 1 : -1);
      }}
      onPointerCancel={letGo}
      className={
        "group/wheel absolute inset-y-1 right-1.5 w-5 cursor-ns-resize touch-none overflow-hidden rounded-[calc(var(--radius-control)-4px)] bg-cap shadow-[0_0_0_1px_color-mix(in_oklab,black_32%,transparent)] active:brightness-90 " +
        "pointer-coarse:w-9 [-webkit-tap-highlight-color:transparent] disabled:cursor-not-allowed disabled:opacity-50 forced-colors:border " +
        "in-[[data-part=well]_[data-part=well]]:hidden"
      }
    >
      <span
        className={"absolute inset-x-0 -inset-y-150 [background-image:repeating-linear-gradient(180deg,color-mix(in_oklab,black_32%,transparent)_0_1px,transparent_1px_3px)] " + (held ? "" : "transition-transform duration-(--dur-responsive) ease-responsive motion-reduce:transition-none")}
        style={{ transform: `translateY(${(roll % (NOTCH * 20)) + pull}px)` }}
      />
      {/* The drum's round: dark where it turns away at either edge, lit where it faces you. */}
      <span className="absolute inset-0 [background-image:linear-gradient(180deg,color-mix(in_oklab,black_50%,transparent),transparent_30%,color-mix(in_oklab,white_32%,transparent)_48%,transparent_68%,color-mix(in_oklab,black_50%,transparent))]" />
    </button>
  );
}

/** Device, the trigger: the value in a well, with its wheel at the end. The trigger is a well itself, so what changes
    inside another well (a composer) asks for two. There it is the value and a chevron. */
export function SelectDeviceTrigger({ root, className, invalid, disabled, selected, placeholder, step }: SelectTriggerBodyProps) {
  const well = useRef<HTMLDivElement>(null);
  const [tight, setTight] = useState(false);
  /* The value rolls the way the wheel turned. A pick from the list, or the keyboard, changes it in place. */
  const word = useRef<HTMLSpanElement>(null);
  const way = useRef(0);
  const { reduced } = useMotionDial();
  const spring = useTransition("responsive");
  const turned = { ...step, next: () => { way.current = 1; step.next(); }, prev: () => { way.current = -1; step.prev(); } };
  useLayoutEffect(() => {
    const from = way.current;
    way.current = 0;
    if (!from || reduced || !word.current) return;
    const run = animate(word.current, { y: [from * 14, 0], opacity: [0, 1] }, spring);
    return () => run.stop();
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps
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
      <SelectPrimitive.Trigger {...root} className={[readout, padMd, tight ? "pr-2" : wheelRoom + " in-[[data-part=well]_[data-part=well]]:pr-0"].join(" ")} style={stepped}>
        <span ref={word} className="min-w-0 flex-1 truncate">
          <SelectPrimitive.Value placeholder={placeholder}>{selected}</SelectPrimitive.Value>
        </span>
        <ChevronDownIcon className={"ml-1 shrink-0 text-fg-subtle " + (tight ? "" : "hidden in-[[data-part=well]_[data-part=well]]:block")} />
      </SelectPrimitive.Trigger>
      {!tight && <Wheel step={turned} disabled={disabled} />}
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
