/**
 * Switch, the Device body (proposals/worlds.md, Bodies; material.md, 8): a toggle key that flips with a detent.
 *
 * - A key (--block, --key-lift: its face, a dark rim and a 2px skirt) in a well (--tray, --tray-shade), 52 by 32, the
 *   key 24 by 28 and 2px in, so it crosses 24px (--sw-travel). Its corners are the well's less those 2px, so the two
 *   stay concentric at every shape. Two grip lines on its face tell which way it faces.
 * - The light: an orange lamp lies in the floor of the well, under the key (`data-part="light"`). It is always there. The
 *   key covers it when off and uncovers it when it slides away, as on a phone's silent switch, so the key's own travel
 *   shows the state and nothing has to fade in.
 * - The key crosses on the responsive tier, and reduced motion flips it at once. A drag follows the finger 1:1 and lands
 *   on the nearer side, like the other bodies.
 * - The hand: press and the key sinks the whole --press-depth (2px) onto its well and its skirt goes with it.
 * - Its word ("Off", "On") is plain text on the body beside the well, at the caption size, so the light never says the
 *   state alone. A disabled switch has no light.
 * - Forced colors drops shadows and fills, so the well and the key get real borders and the lamp is a system highlight
 *   the key covers or uncovers.
 */
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useEffect, useRef, type CSSProperties } from "react";
import type { SwitchBodyProps } from "@/components/switch";
import { useSound } from "@/motion/sound";

const focusRing = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/* The button holds the track's well and its words side by side; its label is the row's, stretched over the whole row. */
const housing =
  "[--sw-travel:1.5rem] " +
  "peer relative z-1 inline-flex h-8 shrink-0 cursor-pointer matter-press touch-pan-y items-center gap-2 self-start rounded-control " +
  "disabled:cursor-not-allowed " +
  focusRing;

/* The well is cut into the body. It clips the key's cast, so nothing spills past its walls. */
const well =
  "relative inline-flex h-8 w-13 shrink-0 items-center overflow-hidden rounded-control p-0.5 " +
  "forced-colors:border forced-colors:p-px";
const wellOn = " bg-tray shadow-(--tray-shade) group-hover/switch:bg-[color-mix(in_oklab,var(--tray),var(--fg)_4%)]";
const wellDisabled = " bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)]";

/* The key's face. At rest its skirt shows 2px below it; pressed it sinks that 2px and the skirt closes. */
const keyBase =
  "pointer-events-none relative z-1 flex h-7 w-6 shrink-0 items-center justify-center gap-1 rounded-[calc(var(--radius-control)-2px)] " +
  "group-active/switch:shadow-(--block-press) group-active/switch:translate-y-(--press-sink) " +
  "forced-colors:border";
const keyOn = " bg-cap shadow-(--key-lift)";
const keyDisabled = " bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)]";

const grip = "h-3 w-px bg-[color-mix(in_oklab,var(--fg)_28%,transparent)] forced-colors:bg-[CanvasText]";

/* The word beside the key, and its lamp, straight on the body. */
const readoutLook = "inline-flex h-6 min-w-6 shrink-0 items-center gap-1.5 text-caption font-title";
const lamp =
  "absolute start-2.5 top-1/2 h-3.5 w-1 -translate-y-1/2 rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] forced-colors:bg-[Highlight]";

/* The key crosses on the responsive tier; the press, the colors and the cast fade on the instant one. Dragging, only
   those keep a transition, so the key follows the finger. */
const flip: CSSProperties = {
  transitionProperty: "translate, transform, background-color, box-shadow",
  transitionDuration: "var(--dur-responsive), var(--dur-instant), var(--dur-instant), var(--dur-instant)",
  transitionTimingFunction: "var(--ease-responsive), var(--ease-out), var(--ease-out), var(--ease-out)",
};
const follow: CSSProperties = {
  transitionProperty: "transform, background-color, box-shadow",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: "var(--ease-out)",
};

/** Device, the toggle key: a key that slides off the light in its well, its word beside it. */
export function SwitchDeviceBody({ shown, disabled, dragging, x, words, root, className }: SwitchBodyProps) {
  const { play } = useSound();
  const prev = useRef(shown);
  useEffect(() => {
    if (dragging && prev.current !== shown && !disabled) play("switch");
    prev.current = shown;
  }, [shown, dragging, disabled, play]);
  const onCheckedChange = (next: boolean) => {
    if (!disabled) play("switch");
    prev.current = next;
    root.onCheckedChange?.(next);
  };
  const lit = !disabled && shown;
  return (
    <SwitchPrimitive.Root {...root} onCheckedChange={onCheckedChange} data-body="device" className={housing + className}>
      <span aria-hidden="true" data-part="well" className={well + (disabled ? wellDisabled : wellOn)}>
        {!disabled && <span data-part="light" className={lamp} />}
        <SwitchPrimitive.Thumb
          data-part="key"
          className={keyBase + (disabled ? keyDisabled : keyOn)}
          style={{ ...(dragging ? follow : flip), translate: `${x} 0` }}
        >
          <span className={grip} />
          <span className={grip} />
        </SwitchPrimitive.Thumb>
      </span>
      <span aria-hidden="true" className={readoutLook + (disabled ? " opacity-50" : "")}>
        <span className={lit ? "text-fg" : "text-fg-subtle"}>{shown ? words[1] : words[0]}</span>
      </span>
    </SwitchPrimitive.Root>
  );
}
