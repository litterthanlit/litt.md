/**
 * Tooltip: the words that name an icon-only button or finish cut-off text (taste/anatomies.md, Tooltip).
 *
 * - Three props: `content` (one short line), `keys` (its key, in grey after the words) and `children` (the trigger). It
 *   has no title, no picture and no link: anything with an action is a Popover. It opens above its trigger, flips to the
 *   other side when there is no room, and is never controlled, so it has no side, align or open props.
 * - Anything that already has words gets none: a button with a visible label does not need one.
 * - Radix Tooltip is the accessibility layer (aria-describedby, Escape, hover
 *   intent, the skip window). Everything visual is ours.
 * - Bodies: the label's surface is drawn by the body the material picks (byWorld); the placement, the hover and hold
 *   timing, the skip window and the aria stay here. Matte's is worlds/matte/tooltip.tsx: an ink chip at the 10px
 *   chip corner with white 380 words at 12px, which grows from the trigger in 180ms of cubic-bezier(.23, 1, .32, 1).
 * - Flat: an ink pill with canvas text, no highlight.
 * - Plain: the page inside a 1px --line-control ring, text in --fg, no highlight, no cast. The key cap is the same
 *   ring with no fill.
 * - Look: a solid surface-3 chip with shadow-tooltip. It is too small for glass
 *   to read. rounded-control, text-small, 6px by 8px, 240px at most. A key
 *   is the shared Kbd chip (kbd.tsx).
 * - Motion (responsive tier): it grows from the trigger. Opacity 0 to 1, scale
 *   the material's grow scale (useOverlayMotion, @/motion/deal; under Device it switches on in steps) to 1, and a nudge of travel/4 toward the trigger, from the side it
 *   really renders on (Radix data-side, read after collision flipping).
 *   transform-origin is Radix's trigger-side origin. The exit is useExit, a
 *   quiet fade, run by AnimatePresence on a force-mounted Radix portal.
 * - Only a cold open plays that entrance: hover after the half-second delay, or the
 *   touch hold. A tooltip that opens inside the skip window, or on keyboard
 *   focus (the trigger is focused and :focus-visible as it opens), appears in
 *   place with no entrance, so sweeping across a toolbar or tabbing through it
 *   never waits on motion. That is decided once per opening and holds when a
 *   collision flip remounts the surface. Exits never change.
 * - Delays are interaction, not animation: half a second of hover intent, then a 300ms
 *   window after one closes in which a neighbour opens at once, without the delay
 *   and without the entrance. The window is shared by every tooltip under one
 *   TooltipProvider. Keyboard focus opens instantly (Radix does this on its own;
 *   a click never opens one).
 * - Touch (foundations.md section 6): Radix never opens on touch, and a tap is
 *   the button's own action, so a tap no longer shows a label. A press and hold
 *   of 500ms does (an interaction delay like the hover wait above, not a motion
 *   token). The hold is cancelled by lifting early, by drifting past a small
 *   slop, or by the browser taking the touch to scroll. The click a hold may
 *   leave behind is swallowed once, so reading a label never also runs the
 *   action. The next touch anywhere closes it, and a touch on the trigger
 *   still does what the trigger does. The native long-press menu and text
 *   selection are off on the trigger on coarse pointers. Shortcut chips are
 *   not rendered on coarse pointers.
 * - Both signals come from useDevice (coarse), so <DeviceProvider mode="phone">
 *   previews it with a mouse: there the hold works for any pointer and hover
 *   opens nothing, as on a finger device. A touch on a pointer-fine device
 *   (a touch laptop) holds too.
 */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { AnimatePresence, motion } from "motion/react";
import { byWorld, useDevice, useExit, useMaterial, useOverlayRoot, useTransition, useTravel } from "@/motion";
import { useOverlayMotion } from "@/motion/deal";
import { Kbd } from "./kbd";
import { TooltipMatteBody } from "@/worlds/matte/tooltip";

export type TooltipSide = "top" | "right" | "bottom" | "left";

const OPEN_DELAY = 500; // ms of hover intent before the first tooltip opens (interaction delay, not animation)
const SKIP_WINDOW = 300; // ms after one closes during which the next opens at once (interaction delay)
const HOLD_DELAY = 500; // ms of press and hold before a tooltip opens on touch (interaction delay, not animation)
const HOLD_SLOP = 10; // px a finger may drift during the hold before it counts as a scroll or a drag
const CLICK_WINDOW = 500; // ms after a hold ends in which the click it may leave behind is swallowed

/* When a tooltip under this provider last closed. The next one to open inside SKIP_WINDOW of it opens with no entrance. */
type Clock = { closedAt: number };
const SharedClock = createContext<Clock | null>(null);

/**
 * Mount once near the root so every tooltip shares the skip window. Without it each
 * Tooltip adds its own provider, so tooltips still work but do not share that window.
 */
export function TooltipProvider({
  children,
}: {
  /** Your app, or the part of it that holds tooltips. */
  children: ReactNode;
}) {
  const [clock] = useState<Clock>(() => ({ closedAt: -Infinity }));
  return (
    <SharedClock.Provider value={clock}>
      <TooltipPrimitive.Provider delayDuration={OPEN_DELAY} skipDelayDuration={SKIP_WINDOW}>
        {children}
      </TooltipPrimitive.Provider>
    </SharedClock.Provider>
  );
}

export type TooltipProps = {
  /** One short line, in ink: the name of an icon-only button or the rest of cut-off text. It has no title, picture or link; anything with an action is a Popover. On touch it only shows on a press and hold, so the label that matters must also be the trigger's aria-label or visible text. */
  content: string;
  /** The key that does the same thing, written as people read it ("⇧⌘C", "E"), in grey after the words. It is not shown on touch screens. */
  keys?: string;
  /** The trigger: one focusable element. */
  children: ReactElement;
};

const isSide = (v: string | null): v is TooltipSide => v === "top" || v === "right" || v === "bottom" || v === "left";

/** A short label for the one element inside it. It opens after a hover delay, at once on focus, or on a press and hold on touch. */
export function Tooltip({ content, keys, children }: TooltipProps) {
  const shared = useContext(SharedClock);
  const [own] = useState<Clock>(() => ({ closedAt: -Infinity }));
  const clock = shared ?? own;
  const overlayRoot = useOverlayRoot();
  const { coarse } = useDevice();
  const [open, setInner] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  /* Decided as it opens and kept for the whole opening, so a later render (a flip, a new label) cannot replay the entrance. */
  const [opening, setOpening] = useState({ open, instant: false });
  if (opening.open !== open) {
    const trigger = triggerRef.current;
    const focused = trigger !== null && trigger === document.activeElement && trigger.matches(":focus-visible");
    setOpening({ open, instant: open && (focused || performance.now() - clock.closedAt < SKIP_WINDOW) });
  }
  useLayoutEffect(() => {
    if (!open) return;
    return () => {
      clock.closedAt = performance.now();
    };
  }, [open, clock]);

  const change = (next: boolean) => {
    setInner(next);
  };
  const latest = useRef(change);
  latest.current = change;

  /* Press and hold. `pending` is the timer and where the finger went down. `held` is true from the moment the hold
     opens the tooltip until that press ends; `swallowUntil` then covers the click the release may cause. */
  const pending = useRef<{ timer: number; x: number; y: number } | null>(null);
  const held = useRef(false);
  const swallowUntil = useRef(0);
  const cancelHold = () => {
    if (pending.current) window.clearTimeout(pending.current.timer);
    pending.current = null;
  };
  useEffect(() => cancelHold, []);

  /* The next touch anywhere closes it, at once: Radix waits for the click of an outside touch, which a scroll never makes. */
  useEffect(() => {
    if (!open) return;
    const onTouch = (e: PointerEvent) => {
      if (e.pointerType === "touch") latest.current(false);
    };
    document.addEventListener("pointerdown", onTouch, true);
    return () => document.removeEventListener("pointerdown", onTouch, true);
  }, [open]);

  const tree = (
    <TooltipPrimitive.Root open={open} onOpenChange={change}>
      <TooltipPrimitive.Trigger
        ref={triggerRef}
        asChild
        className="pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]"
        onPointerDown={(e) => {
          held.current = false;
          swallowUntil.current = 0;
          cancelHold();
          if ((e.pointerType !== "touch" && !coarse) || !e.isPrimary) return;
          pending.current = {
            x: e.clientX,
            y: e.clientY,
            timer: window.setTimeout(() => {
              pending.current = null;
              held.current = true;
              latest.current(true);
            }, HOLD_DELAY),
          };
        }}
        onPointerMove={(e) => {
          const at = pending.current;
          if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > HOLD_SLOP) cancelHold();
          /* A finger has no hover. This also keeps a mouse from opening it while a phone is previewed. */
          if (coarse && e.pointerType !== "touch") e.preventDefault();
        }}
        onPointerUp={() => {
          cancelHold();
          if (held.current) swallowUntil.current = performance.now() + CLICK_WINDOW;
          held.current = false;
        }}
        onPointerCancel={() => {
          cancelHold();
          held.current = false;
        }}
        onFocus={(e) => {
          /* Focus handed back after a mouse press is not someone arriving by keyboard: no label, or it would stay up. */
          if (!e.currentTarget.matches(":focus-visible")) e.preventDefault();
        }}
        onContextMenu={(e) => {
          /* The long press must not also raise the browser's own menu. */
          if (pending.current || held.current) e.preventDefault();
        }}
        onClickCapture={(e) => {
          /* Reading a label is not pressing the button. Stopping it here also keeps Radix's click from closing the label. */
          if (performance.now() < swallowUntil.current) {
            swallowUntil.current = 0;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {children}
      </TooltipPrimitive.Trigger>
      <AnimatePresence>
        {open && (
          <TooltipPrimitive.Portal container={overlayRoot} key="tooltip" forceMount>
            <TooltipSurface content={content} keys={coarse ? undefined : keys} instant={opening.instant} />
          </TooltipPrimitive.Portal>
        )}
      </AnimatePresence>
    </TooltipPrimitive.Root>
  );

  return shared ? tree : <TooltipProvider>{tree}</TooltipProvider>;
}

/** What a body draws a tooltip from. Placement, timing and aria are the contract's. */
export type TooltipBodyProps = {
  /** The side it really renders on, after collision flipping. */
  side: TooltipSide;
  content: string;
  /** The key, in grey after the words. Not given on touch. */
  keys?: string;
  /** Opened by keyboard focus or inside the skip window: it appears in place with no entrance. */
  instant: boolean;
  /** The entrance and exit in the material's own motion. Matte's body brings its own. */
  play: Pick<ComponentProps<typeof motion.div>, "initial" | "animate" | "exit">;
};

/** The chip of every world but Matte. */
function TooltipDefaultBody({ content, keys, play }: TooltipBodyProps) {
  return (
    <motion.div
      data-depth-part="tooltip"
      className="flex max-w-60 origin-(--radix-tooltip-content-transform-origin) items-center gap-3 rounded-control bg-surface-3 px-2 py-1.5 text-small text-fg shadow-tooltip inset-shadow-highlight in-[[data-material=device]]:bg-block in-[[data-material=device]]:shadow-float in-[[data-material=device]]:forced-colors:border in-[[data-material=flat],[data-material=matte]]:bg-fg in-[[data-material=flat],[data-material=matte]]:text-canvas in-[[data-material=flat],[data-material=matte]]:inset-shadow-none in-[[data-material=flat],[data-material=matte]]:px-3 in-[[data-material=flat],[data-material=matte]]:[&_kbd]:bg-transparent in-[[data-material=flat],[data-material=matte]]:[&_kbd]:text-canvas in-[[data-material=flat],[data-material=matte]]:[&_kbd]:opacity-70 in-[[data-material=flat],[data-material=matte]]:[&_kbd]:shadow-none in-[[data-material=plain]]:bg-fg in-[[data-material=plain]]:text-canvas in-[[data-material=plain]]:shadow-none in-[[data-material=plain]]:inset-shadow-none in-[[data-material=plain]]:[&_kbd]:bg-transparent in-[[data-material=plain]]:[&_kbd]:text-canvas in-[[data-material=plain]]:[&_kbd]:opacity-70 in-[[data-material=plain]]:[&_kbd]:shadow-none"
      {...play}
    >
      <span className="min-w-0 text-pretty">{content}</span>
      {keys && <Kbd>{keys}</Kbd>}
    </motion.div>
  );
}

function TooltipSurface({ content, keys, instant }: Pick<TooltipProps, "content" | "keys"> & { instant: boolean }) {
  const requested: TooltipSide = "top";
  const hostRef = useRef<HTMLDivElement>(null);
  const Body = byWorld(useMaterial(), { press: TooltipDefaultBody, matte: TooltipMatteBody });
  const [side, setSide] = useState<TooltipSide>(requested);
  /* The material's motion language (@/motion/deal): it grows from om.grow, and under Device it switches on and off
     in steps where it stands, with no slide. */
  const om = useOverlayMotion();
  const springIn = useTransition("responsive");
  const springOut = useExit("responsive");
  const enter = om.switches ? om.switchIn : springIn;
  const exit = om.switches ? om.switchOut : springOut;
  const fullTravel = useTravel();
  const travel = om.slides ? fullTravel : 0;

  /* Radix flips the tooltip when it would collide with the viewport. It writes
     the side it really renders on to data-side, a beat after mount. Follow it,
     and remount the surface (key) so the entrance starts on the right side. */
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const read = () => {
      const s = host.getAttribute("data-side");
      if (isSide(s)) setSide(s);
    };
    read();
    const watch = new MutationObserver(read);
    watch.observe(host, { attributes: true, attributeFilter: ["data-side"] });
    return () => watch.disconnect();
  }, []);

  /* Start a quarter of the travel nearer the trigger, then move away from it. */
  const d = travel / 4;
  const toward = side === "top" ? { y: d } : side === "bottom" ? { y: -d } : side === "left" ? { x: d } : { x: -d };

  return (
    <TooltipPrimitive.Content
      ref={hostRef}
      side={requested}
      align="center"
      sideOffset={8}
      collisionPadding={8}
      className="z-50 data-[state=closed]:pointer-events-none"
    >
      <Body
        key={side}
        side={side}
        content={content}
        keys={keys}
        instant={instant}
        play={{
          initial: instant ? false : { opacity: 0, scale: om.grow, ...toward },
          animate: { opacity: 1, scale: 1, x: 0, y: 0, transition: enter },
          exit: { opacity: 0, scale: om.grow, transition: exit },
        }}
      />
    </TooltipPrimitive.Content>
  );
}

/** The surface alone, for a still preview of it (the gallery's components wall). */
export const TOOLTIP_SURFACE = { Body: TooltipDefaultBody };
