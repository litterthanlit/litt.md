/**
 * HoverCard: a preview of what a link points at, shown while the pointer rests on it or keyboard focus is on it
 * (components.md, "Hover card"). A person's card behind their name, a project's status behind its link, a commit
 * behind its hash. HoverCard, HoverCardTrigger and HoverCardContent, as shadcn names them.
 *
 * - It only previews. The trigger is a real link or button that leads to the same thing, so a tap on a touch screen
 *   follows it and the card stays shut. Never put the only way to do something in a hover card.
 * - Touch has no hover: a press and hold of 500ms opens it (the tooltip's hold, as ContextMenu's), and the click the
 *   release may leave behind is swallowed. Lifting early, drifting or scrolling cancels it; a touch outside closes it.
 * - Opens after the pointer rests 500ms on the trigger (`openDelay`), and at once when keyboard focus lands on it.
 *   Closes 200ms after the pointer leaves both the trigger and the card (`closeDelay`), so the pointer can cross the gap
 *   to a link inside it, and at once on blur or Esc. Focus never moves into it.
 * - Surface: floating glass at the surface radius with the float shadow, 16px of padding, 256 or 320px wide. Solid
 *   (surface-2) when the trigger sits inside another glass surface, as the Popover is: glass never sits on glass.
 * - Plain: the page inside a 1px --line-control ring, square, no glass and no cast. The solid card (inside glass) is
 *   canvas inside that ring too, never a surface fill.
 * - Motion: the Popover's, on the responsive tier. It grows from the trigger and travels a quarter of the travel token
 *   from the side it opens on, and leaves on the exit token. Under reduced motion it appears and goes.
 * - Built on Radix Popover's positioning (collision flipping, the transform origin), without its dialog role or its
 *   focus moves: the card is supplementary, and what it says must also be reachable by following the trigger.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import * as RadixPopover from "@radix-ui/react-popover";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { byWorld, useDevice, useExit, useMaterial, useOverlayRoot, useTransition, useTravel } from "@/motion";
import { useOverlayMotion } from "@/motion/deal";
import { HOVER_CARD_HEAT } from "@/worlds/heat/hover-card";

type Side = "top" | "right" | "bottom" | "left";

const HOLD_DELAY = 500; // ms of press and hold before it opens on touch: the tooltip's hold (an interaction delay)
const HOLD_SLOP = 10; // px a finger may drift during the hold before it counts as a scroll or a drag
const CLICK_WINDOW = 500; // ms after a hold ends in which the click it may leave behind is swallowed

type Ctx = {
  open: boolean;
  /** Open after the delay (true) or close after the delay (false). */
  later: (next: boolean) => void;
  /** Open or close now. */
  now: (next: boolean) => void;
  /** Keep it as it is: the pointer came back. */
  hold: () => void;
  anchor: RefObject<HTMLElement | null>;
};

const HoverCardContext = createContext<Ctx | null>(null);

export type HoverCardProps = {
  /** Whether it is open. Pair it with onOpenChange. Leave it out and the card keeps its own state. */
  open?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** How long the pointer rests on the trigger before it opens, in ms. Keyboard focus opens it at once. */
  openDelay?: number;
  /** How long after the pointer leaves the trigger and the card before it closes, in ms. Room to cross the gap. */
  closeDelay?: number;
  /** A HoverCardTrigger and a HoverCardContent. */
  children: ReactNode;
};

/** The root: holds the open state and the timers. Put a HoverCardTrigger and a HoverCardContent inside it. */
export function HoverCard({ open: openProp, onOpenChange, openDelay = 500, closeDelay = 200, children }: HoverCardProps) {
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const timer = useRef(0);
  const anchor = useRef<HTMLElement | null>(null);

  const now = useCallback(
    (next: boolean) => {
      window.clearTimeout(timer.current);
      setInner(next);
      if (next !== open) onOpenChange?.(next);
    },
    [open, onOpenChange],
  );
  const later = useCallback(
    (next: boolean) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => now(next), next ? openDelay : closeDelay);
    },
    [now, openDelay, closeDelay],
  );
  const hold = useCallback(() => window.clearTimeout(timer.current), []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <HoverCardContext value={{ open, later, now, hold, anchor }}>
      <RadixPopover.Root open={open} onOpenChange={now} modal={false}>
        {children}
      </RadixPopover.Root>
    </HoverCardContext>
  );
}

export type HoverCardTriggerProps = {
  /** One element: the link or button that leads to what the card previews. It keeps its own look and behavior. */
  children: ReactElement;
};

/** Wraps the link the card previews. The pointer resting on it, or keyboard focus, opens the card. On touch a press and hold does; a tap follows the link. */
export function HoverCardTrigger({ children }: HoverCardTriggerProps) {
  const ctx = useContext(HoverCardContext);
  if (!ctx) throw new Error("HoverCardTrigger must sit inside a HoverCard.");
  const { later, now, anchor } = ctx;
  const { coarse } = useDevice();
  /* `pending` is the hold's timer and where the finger went down. `held` is true from the moment the hold opens the
     card until that press ends; `swallowUntil` then covers the click the release may cause. */
  const pending = useRef<{ timer: number; x: number; y: number } | null>(null);
  const held = useRef(false);
  const swallowUntil = useRef(0);
  const cancelHold = () => {
    if (pending.current) window.clearTimeout(pending.current.timer);
    pending.current = null;
  };
  useEffect(() => cancelHold, []);
  return (
    <RadixPopover.Anchor
      asChild
      ref={anchor as Ref<HTMLDivElement>}
      onPointerEnter={(e: ReactPointerEvent) => {
        if (e.pointerType !== "touch") later(true);
      }}
      onPointerLeave={(e: ReactPointerEvent) => {
        if (e.pointerType !== "touch") later(false);
      }}
      className="pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]"
      onPointerDown={(e: ReactPointerEvent) => {
        cancelHold();
        held.current = false;
        swallowUntil.current = 0;
        if ((e.pointerType !== "touch" && !coarse) || !e.isPrimary) return;
        pending.current = {
          x: e.clientX,
          y: e.clientY,
          timer: window.setTimeout(() => {
            pending.current = null;
            held.current = true;
            now(true);
          }, HOLD_DELAY),
        };
      }}
      onPointerMove={(e: ReactPointerEvent) => {
        const at = pending.current;
        if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > HOLD_SLOP) cancelHold();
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
      onContextMenu={(e: MouseEvent) => {
        /* The long press must not also raise the browser's own menu. */
        if (pending.current || held.current) e.preventDefault();
      }}
      onClickCapture={(e: MouseEvent) => {
        /* Looking at the preview is not following the link. */
        if (performance.now() < swallowUntil.current) {
          swallowUntil.current = 0;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onFocus={(e: FocusEvent<HTMLElement>) => {
        /* Keyboard focus only: a tap focuses too, and must not open it. */
        if (e.currentTarget.matches(":focus-visible")) now(true);
      }}
      onBlur={() => now(false)}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === "Escape") now(false);
      }}
    >
      {children}
    </RadixPopover.Anchor>
  );
}

const WIDTH = { sm: "w-64", md: "w-80" } as const;
/** What a card must not be glass over: any glass surface, and any popover. */
const FLOATING = ".matter-glass, [data-popover-surface]";

/** Flat: the glass becomes a solid surface-1 card with the float shadow and no hairline. */
export const FLAT_PANEL =
  "in-[[data-material=flat],[data-material=matte]]:[--glass-bg:var(--surface-1)] in-[[data-material=flat],[data-material=matte]]:[--glass-border:transparent] " +
  "in-[[data-material=flat],[data-material=matte]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat],[data-material=matte]]:[--glass-blur:0px]";


export type HoverCardContentProps = {
  /** The side of the trigger it opens on first. With no room there it flips. */
  side?: Side;
  /** Which edge of the trigger it lines up with. */
  align?: "start" | "center" | "end";
  /** Gap between the trigger and the card, in px. */
  sideOffset?: number;
  /** sm is 256px, md is 320px. It never grows past the room on screen. */
  size?: "sm" | "md";
  /** Draw a solid surface instead of glass. Left out, it is solid only when the trigger sits inside a glass surface. */
  solid?: boolean;
  /** The preview: a name and a line, an avatar, a status, a link or two. */
  children: ReactNode;
};

/** The card. Render it inside a HoverCard, next to the HoverCardTrigger. */
export function HoverCardContent({ side = "bottom", align = "start", sideOffset = 8, size = "sm", solid, children }: HoverCardContentProps) {
  const ctx = useContext(HoverCardContext);
  const overlayRoot = useOverlayRoot();
  if (!ctx) throw new Error("HoverCardContent must sit inside a HoverCard.");
  return (
    <RadixPopover.Portal container={overlayRoot} forceMount>
      <AnimatePresence>
        {ctx.open && (
          <Surface key="card" ctx={ctx} side={side} align={align} sideOffset={sideOffset} size={size} solid={solid}>
            {children}
          </Surface>
        )}
      </AnimatePresence>
    </RadixPopover.Portal>
  );
}

function Surface({
  ctx,
  side,
  align,
  sideOffset,
  size,
  solid,
  children,
}: Required<Omit<HoverCardContentProps, "solid">> & { ctx: Ctx; solid?: boolean }) {
  /* The material's motion language (@/motion/deal): it grows from om.grow, and under Device it switches on and off
     in steps where it stands, with no slide. */
  const om = useOverlayMotion();
  const springIn = useTransition("responsive");
  const springOut = useExit("responsive");
  const enter = om.switches ? om.switchIn : springIn;
  const exit = om.switches ? om.switchOut : springOut;
  const fullTravel = useTravel();
  const travel = om.slides ? fullTravel : 0;
  const latest = useRef(enter);
  latest.current = enter;
  const look = byWorld<{ body?: string; surface: string; edge?: ReactNode }>(useMaterial(), { press: { surface: "" }, heat: HOVER_CARD_HEAT });
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const el = useRef<HTMLDivElement | null>(null);
  /* null until Radix has placed the card; then the side it really opened on. */
  const [placed, setPlaced] = useState<Side | null>(null);
  const [overFloating, setOverFloating] = useState(false);

  useLayoutEffect(() => {
    setOverFloating(Boolean(ctx.anchor.current?.closest(FLOATING)));
  }, [ctx.anchor]);

  /* A quarter of the travel, starting nearer the trigger than the resting place. */
  const offset = (s: Side) => {
    const d = travel / 4;
    return { x: s === "left" ? d : s === "right" ? -d : 0, y: s === "top" ? d : s === "bottom" ? -d : 0 };
  };
  const onPlaced = () => {
    const s = (el.current?.dataset.side as Side | undefined) ?? "bottom";
    const o = offset(s);
    x.jump(o.x);
    y.jump(o.y);
    setPlaced(s);
  };
  useEffect(() => {
    if (!placed) return;
    animate(x, 0, latest.current);
    animate(y, 0, latest.current);
  }, [placed, x, y]);
  const out = offset(placed ?? side);

  /* Radix forwards onPlaced to its popper, but the popover types omit it. It is a preview, not a dialog: no role, and
     focus never moves into it or back. */
  const extra = { onPlaced, role: undefined } as Record<string, unknown>;
  const flat = solid ?? overFloating;

  return (
    <RadixPopover.Content
      forceMount
      asChild
      side={side}
      align={align}
      sideOffset={sideOffset}
      collisionPadding={8}
      onOpenAutoFocus={(e) => e.preventDefault()}
      onCloseAutoFocus={(e) => e.preventDefault()}
      onFocusOutside={(e) => {
        /* Focus on the trigger is what opened it: the card mounts during that same focus event, which then reaches
           Radix's outside-focus listener. It is not a reason to close. */
        if (ctx.anchor.current?.contains(e.target as Node)) e.preventDefault();
      }}
      {...extra}
    >
      <motion.div
        ref={el}
        data-popover-surface=""
        data-depth-float="hover-card"
        data-body={look.body}
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch") ctx.hold();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") ctx.later(false);
        }}
        className={
          "relative z-50 max-w-(--radix-popover-content-available-width) rounded-surface outline-none " +
          "origin-(--radix-popover-content-transform-origin) data-[state=closed]:pointer-events-none " +
          WIDTH[size] +
          (flat ? " bg-surface-2 shadow-float in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=plain]]:bg-canvas in-[[data-material=plain]]:shadow-[0_0_0_1px_var(--line-control)]" : " matter-glass " + FLAT_PANEL) +
          (look.surface && " " + look.surface)
        }
        initial={{ opacity: 0, scale: om.grow }}
        animate={{ opacity: placed ? 1 : 0, scale: placed ? 1 : om.grow, transition: enter }}
        exit={{ opacity: 0, scale: om.grow, x: out.x, y: out.y, transition: exit }}
        style={{ x, y }}
      >
        {look.edge}
        {/* Scrolls inside the card when the screen is shorter than it. The padding sits inside the scroller, so a focus
            ring is never clipped, and the card's own glass keeps its shadow. */}
        <div className="max-h-(--radix-popover-content-available-height) overflow-y-auto rounded-surface p-4">{children}</div>
      </motion.div>
    </RadixPopover.Content>
  );
}
