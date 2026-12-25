/**
 * Switch (components.md, "Switch"): an on or off setting that takes effect as a setting.
 *
 * - Built on @radix-ui/react-switch. The root is a <button role="switch"> with aria-checked,
 *   Space toggles it, and inside a <form> a hidden input sends the value like a checkbox:
 *   the value when on, nothing when off. The hidden input is Radix's, so name, value and
 *   required are passed straight to it.
 * - A block in a tray (material.md, 6, "Press"; the boards of 26 October 2026). The tray is 92 by 32, sunken: --tray
 *   with --tray-shade, at the control radius. The block fills half of it, 44 by 28, set 2px in, raised once, by its
 *   cast: --block with --block-lift. Its corners are the control radius less those 2px, so the two stay concentric at
 *   every shape.
 * - The tray's floor says the state: "On" set in the floor's start, "Off" at its end, at the caption size and the
 *   title weight, in --fg. The block carries no word; it covers the word on its side and its travel uncovers the
 *   other. Position and word both change, so color is never the signal.
 * - No invalid state. A choice that can be wrong, such as accepting terms, is a Checkbox.
 * - The setting's name is the loud thing (anatomies.md, Switch). The label is a real <label for> stretched over the whole
 *   row, so a click anywhere in it toggles the switch. The row is full width: the name first, the switch at its end, so
 *   the switches of a settings list line up in one column. Its accessible name is only its text (the words on the control
 *   are hidden from screen readers, aria-checked says the state), and the description is linked with aria-describedby.
 * - A description only when it changes what the switch means: grey, one line. A disabled switch says why in words, in
 *   its description, never a faded row with no reason.
 * - Hand: press anywhere on the row and the block presses down (its cast tightens). A click, a tap or Space toggles
 *   it. Or take the block and drag it: it follows the finger one to one, says the side it is over, and lands on the
 *   nearer side when let go. A drag that ends where it started changes nothing.
 * - Motion: the block crosses on the responsive tier (bounce 0), by translate; its fill, word and cast change on the
 *   instant tier. The tray never moves. Hover deepens the tray's floor a little.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): the block crosses on fun mode's glide spring,
 *   as a CSS linear() easing, so it meets the far wall with a little life and settles. At rest it is exactly the
 *   block above. Reduced motion turns it off.
 * - Touch: rows are at least 44px tall. The tray owns a sideways drag and leaves vertical scrolling to the page.
 * - One contract, three bodies (proposals/worlds.md, Bodies). This file is the contract: the props, the Radix root with
 *   its role and aria-checked, the hidden input, the label and description, the hand (press, drag, keys) and the state.
 *   It resolves them once into SwitchBodyProps and renders the body the material picks (byWorld). PressBody, above, is
 *   the default. worlds/flat/switch.tsx and worlds/device/switch.tsx are the other two; each draws its own root
 *   element, and its own --sw-travel, which a drag measures. A frame that sets its own look (a study's strip, a
 *   preview inside a MaterialProvider) draws its own body, not <html>'s.
 * - Flat (R1 to R3, proposals/flat-pill.md), worlds/flat/switch.tsx: a small ink pill with a canvas knob when on and an
 *   outline pill (the 1.5px --line-control edge, a --line-control knob) when off.
 *   The word sits in type beside it in the text weight, both words in one cell so the row never reflows. The pill is
 *   44 by 26 and the knob 20, so the crossing is 18px.
 * - Device, worlds/device/switch.tsx: a toggle key in a well that flips with a detent (three steps on the instant
 *   tier, never a spring), and its word beside it in the mono, with a lamp that lights when on.
 * - Heat, worlds/heat/switch.tsx: the thick block with its lit edge thrown along a deep slot tray, as Press drew it until
 *   2026-11-16.
 * - Rack, worlds/rack/switch.tsx: a toggle key with its word on its face that lights when on; nothing slides, and it changes on the frame.
 * - Forced colors drops box-shadow and background colors, so the tray and the block get real borders and system
 *   colors mark the on state.
 */
import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { byWorld, useFun, useMaterial } from "@/motion";
import { SwitchMatteBody } from "@/worlds/matte/switch";
import { SwitchDeviceBody } from "@/worlds/device/switch";
import { SwitchRackBody } from "@/worlds/rack/switch";
import { SwitchFlatBody } from "@/worlds/flat/switch";
import { SwitchPlainBody } from "@/worlds/plain/switch";
import { SwitchHeatBody } from "@/worlds/heat/switch";

export type SwitchProps = {
  /** The setting's name, in ink: the loud thing. Required, because a switch alone has no name. The whole row is the target. */
  label: ReactNode;
  /** One grey line under the name, only when it changes what the switch means. A disabled switch says why here. It is linked to the switch with aria-describedby. */
  description?: ReactNode;
  /** Whether the switch is on, when you control it. Pair it with onCheckedChange. */
  checked?: boolean;
  /** Called with the new state each time the switch is toggled, by click, tap, drag, label or Space. */
  onCheckedChange?: (checked: boolean) => void;
  /** Mutes the row, skips it in the tab order and keeps a form from sending it. Say why in `description`. */
  disabled?: boolean;
  /** Native, passed to the hidden input: whether the switch starts on, when you do not control it. */
  defaultChecked?: boolean;
  /** Native, passed to the hidden input: the name a form sends the value under. A form sends it only while the switch is on. */
  name?: string;
  /** Native, passed to the hidden input: what a form sends while the switch is on. */
  value?: string;
  /** Native, passed to the hidden input: marks the switch as required, for a form that must have it on. */
  required?: boolean;
  /** Native: the id of the switch, which the label points at. Made up for you when left out. */
  id?: string;
  /** Native: extra classes for the row, such as a width. */
  className?: string;
  /** Native: the switch button, for focus or a form library. */
  ref?: Ref<HTMLButtonElement>;
};

/**
 * What the contract hands a body: the switch resolved once. A body draws the control (the Radix root and what is
 * inside it); the row, the label and the description stay with the contract. A body keeps the root's role, aria-checked
 * and wiring (`root`), says the state without color alone, gives the row 44px, sets --sw-travel on the root (what a
 * drag measures) and carries data-body on it.
 */
export type SwitchBodyProps = {
  /** The side shown: the switch's state, or the side a drag is over. */
  shown: boolean;
  disabled: boolean;
  /** A hand is dragging the knob, so it follows 1:1 and nothing eases it. */
  dragging: boolean;
  /** The knob's translate: the drag's px while dragging, else the start or --sw-travel. */
  x: string;
  /** [off, on]: the words a body that spells the state sets on the control. */
  words: [string, string];
  /** The knob's transitions: the crossing on the responsive tier or fun mode's glide, and while dragging only the colors. */
  motion: CSSProperties;
  /** The Radix root's props: id, checked, handlers, aria-describedby, name, value, required, ref. */
  root: ComponentProps<typeof SwitchPrimitive.Root> & { "data-no-drag": "" };
  /** Where the control sits in the row. */
  className: string;
};

/** The words a body that spells the state sets on the control, [off, on]. */
const WORDS: [string, string] = ["Off", "On"];

/** How far the block crosses in Press, in px: the tray's 92, less 2px on each side, less the block's own 44. Flat and Device set their own through --sw-travel. */
const TRAVEL = 44;
/** --sw-travel in px. A knob sized in rem sets it in rem, so it still reaches the far side when text is larger. */
function travelOf(el: Element) {
  const set = getComputedStyle(el).getPropertyValue("--sw-travel");
  const unit = set.trim().endsWith("rem") ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1;
  return parseFloat(set) * unit || TRAVEL;
}
/** How far a finger moves before a press becomes a drag, in px. */
const SLOP = 4;

const focusRing = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/* The tray is the button, sunk into the surface (--tray, --tray-shade), as on the boards of 26 October. The row's label
   is stretched over the whole row, so the tray sits above it (z-1) and a press on the tray itself still lands on the
   button. It clips the block, so a cast never spills past its walls. */
const tray =
  "[--sw-travel:2.75rem] " +
  "peer relative z-1 inline-flex h-8 w-23 shrink-0 cursor-pointer touch-pan-y items-center self-start overflow-hidden rounded-control p-0.5 " +
  "bg-tray shadow-(--tray-shade) " +
  "matter-press " +
  "enabled:group-hover/switch:bg-[color-mix(in_oklab,var(--tray),var(--fg)_4%)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border forced-colors:p-px " + // the border is real, so the padding gives it back its px
  focusRing;

/* A word set in the floor, one in each half. The block covers the one on its side and uncovers the other, so travel
   is what reveals the state. --fg on the --tray floor keeps 4.5:1. */
const floorWord =
  "pointer-events-none absolute inset-y-0 flex w-1/2 select-none items-center justify-center text-caption font-title text-fg " +
  "forced-colors:text-[CanvasText]";

/* The block, bare: raised once, by its cast, with no word on it. Its corners are the control radius less the 2px it is
   set in, so they stay concentric with the tray's. */
const blockBase =
  "pointer-events-none flex h-7 w-11 shrink-0 rounded-[calc(var(--radius-control)-2px)] " +
  "forced-colors:border";

const blockLift = "shadow-(--block-lift) group-active/switch:shadow-(--block-press)";
const blockOff = "bg-block " + blockLift;
const blockOn = "bg-block " + blockLift + " forced-colors:bg-[Highlight]";
/* Disabled, the block lies flat: no cast, a hairline. */
const blockDisabled = "bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)]";

/** Press, the default body: a raised block that slides in a sunken tray to a stop, uncovering the word set in the floor. */
function PressBody({ shown, disabled, x, words, motion, root, className }: SwitchBodyProps) {
  const block = blockBase + " " + (disabled ? blockDisabled : shown ? blockOn : blockOff);
  const word = floorWord + (disabled ? " text-fg-disabled" : "");
  /* The word under the block is out of sight, so it is out of the page too: a contrast check never reads it through the block. */
  const covered = " opacity-0";
  return (
    <SwitchPrimitive.Root {...root} data-body="press" className={tray + className}>
      <span aria-hidden="true" className={word + " left-0" + (shown ? "" : covered)}>{words[1]}</span>
      <span aria-hidden="true" className={word + " right-0" + (shown ? covered : "")}>{words[0]}</span>
      <SwitchPrimitive.Thumb className={block} style={{ ...motion, translate: `${x} 0` }} />
    </SwitchPrimitive.Root>
  );
}

/* The block's crossing on the responsive tier, and its fill, word and cast on the instant tier. While a hand drags it,
   it follows one to one, so only the colors keep their fade. */
const crossing: CSSProperties = {
  transitionProperty: "translate, background-color, color, box-shadow",
  transitionDuration: "var(--dur-responsive), var(--dur-instant), var(--dur-instant), var(--dur-instant)",
  transitionTimingFunction: "var(--ease-responsive), var(--ease-out), var(--ease-out), var(--ease-out)",
};
const following: CSSProperties = {
  transitionProperty: "background-color, color, box-shadow",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: "var(--ease-out)",
};

/** One switch with its label. Use checked and onCheckedChange to control it, or defaultChecked to leave it alone. */
export function Switch({
  label,
  description,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  required,
  name,
  value,
  id: idProp,
  className = "",
  ref,
}: SwitchProps) {
  const auto = useId();
  const id = idProp ?? auto;
  const descriptionId = description ? `${id}-description` : undefined;
  const Body = byWorld(useMaterial(), { press: PressBody, flat: SwitchFlatBody, device: SwitchDeviceBody, plain: SwitchPlainBody, rack: SwitchRackBody, heat: SwitchHeatBody, matte: SwitchMatteBody });

  /* The switch keeps its own state when you do not control it, because a drag sets it to a side, not a flip. */
  const [inner, setInner] = useState(defaultChecked ?? false);
  const on = checked ?? inner;
  const set = (next: boolean) => {
    if (checked === undefined) setInner(next);
    onCheckedChange?.(next);
  };

  /* A hand on the block: where it took hold, and where the block is now. A press becomes a drag past SLOP px. */
  const hand = useRef<{ id: number; x0: number; from: number; at: number; scale: number; travel: number; moved: boolean } | null>(null);
  const dropped = useRef(-1);
  const [dragX, setDragX] = useState<number | null>(null);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const scale = el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1;
    const travel = travelOf(el);
    const from = on ? travel : 0;
    hand.current = { id: e.pointerId, x0: e.clientX, from, at: from, scale, travel, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const dx = (e.clientX - h.x0) / h.scale;
    if (!h.moved && Math.abs(dx) < SLOP) return;
    h.moved = true;
    h.at = Math.min(h.travel, Math.max(0, h.from + dx));
    setDragX(h.at);
  };
  const onPointerEnd = (e: PointerEvent<HTMLButtonElement>) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    hand.current = null;
    if (!h.moved) return;
    setDragX(null);
    if (e.type === "pointercancel") return;
    /* The click that follows a drag must not flip it back: the drop already chose the side. */
    dropped.current = e.timeStamp;
    const next = h.at > h.travel / 2;
    if (next !== on) set(next);
  };
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (dropped.current >= 0 && e.timeStamp - dropped.current < 500) e.preventDefault(); // Radix skips its toggle
    dropped.current = -1;
  };

  const dragging = dragX !== null;
  const shown = dragging ? dragX > (hand.current?.travel ?? TRAVEL) / 2 : on;
  const x = dragging ? `${dragX}px` : on ? "var(--sw-travel)" : "0px";

  /* Fun mode: the crossing (the first transitioned property) takes the glide spring; the rest keep the instant tier. */
  const fun = useFun();
  const motion: CSSProperties = dragging
    ? following
    : fun
      ? {
          ...crossing,
          transitionDuration: `${fun.glideCss.duration}ms, var(--dur-instant), var(--dur-instant), var(--dur-instant)`,
          transitionTimingFunction: `${fun.glideCss.easing}, var(--ease-out), var(--ease-out), var(--ease-out)`,
        }
      : crossing;

  return (
    <div
      className={
        "group/switch relative flex w-full select-none flex-wrap items-start gap-x-4 gap-y-2 py-1.5 " +
        className
      }
    >
      <Body
        shown={shown}
        disabled={!!disabled}
        dragging={dragging}
        x={x}
        words={WORDS}
        motion={motion}
        className=" order-2 ml-auto"
        root={{
          ref,
          id,
          checked: on,
          onCheckedChange: set,
          disabled,
          required,
          name,
          value,
          "aria-describedby": descriptionId,
          onPointerDown,
          onPointerMove,
          onPointerUp: onPointerEnd,
          onPointerCancel: onPointerEnd,
          onClick,
          "data-no-drag": "",
        }}
      />
      {/* The words never go narrower than their longest word: where that and the switch do not fit side by side, the switch takes its own line. */}
      <div className="order-1 grow basis-0 peer-disabled:[&>label]:cursor-not-allowed peer-disabled:[&>label]:text-fg-disabled">
        {/* The label is stretched over the whole row, so a click anywhere in it toggles the switch. */}
        <label
          htmlFor={id}
          className={
            "flex min-h-8 cursor-pointer items-center text-small font-title text-fg after:absolute after:inset-0"
          }
        >
          {label}
        </label>
        {description && (
          <p
            id={descriptionId}
            /* A disabled switch keeps its description at --fg-subtle: it is often what says why the switch is off-limits. */
            className="text-small text-fg-subtle"
          >
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
