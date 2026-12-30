/**
 * Popover: a floating panel that holds one small task, opened from the thing you pressed (taste/anatomies.md, Popover). A
 * small form, a share link, a filter set, a detail card. Rows that run a command belong to Menu; a hint is a Tooltip.
 *
 * - One part, five props: `trigger` (the element you press), `children` (the task), `title`, `open` and `onOpenChange`.
 *   There is no close X: Esc and a click outside close it, and focus goes back to the trigger. A button inside that
 *   finishes the task closes it by calling onOpenChange(false).
 * - `title` is for a trigger that does not already say what the popover is for. When it is left out, the trigger's own
 *   words name the popover, so a field labelled "Due date" opens a popover that is named "Due date".
 * - Radix Popover is the accessibility layer (role="dialog", focus into the panel and back to the trigger, Esc, outside
 *   click, aria-expanded on the trigger). Everything visual is written here.
 * - Surface: floating glass (matter-glass, default float shadow), rounded-surface, p-1 (4px) like Menu. The content sits
 *   in a 12px pad inside that inset, so a form field starts 16px from the edge, like a Menu row's label. It is 320px wide,
 *   opens below the trigger lined up with its start, and flips when there is no room. It never grows past the room on
 *   screen, and scrolls inside when it is taller than the room.
 * - Glass never sits on glass. When the trigger sits inside a glass surface (a dialog, the header, a toast) or inside
 *   another popover, the panel is solid (bg-surface-2 + shadow-float), as Menu's submenus are. Found from the DOM when
 *   the panel opens, so nothing has to be wired by hand.
 * - Motion, responsive tier. The panel grows from the trigger: Radix gives --radix-popover-content-transform-origin, and
 *   it travels a quarter of the travel token from the side it actually opens on (after collision flipping). We wait for
 *   Radix to place it, then read data-side. Exit uses useExit. AnimatePresence + forceMount + controlled open lets the
 *   exit play.
 * - Focus: Radix moves it into the panel on open. It lands on the control marked data-autofocus, else the first
 *   focusable control, else the panel itself. Closing returns it to the trigger. Opened with the pointer, a button gets no
 *   ring (:focus-visible), a text field always does.
 * - Plain: the page inside a 1px --line-control ring, square, no glass and no cast. The solid panel (inside glass) is
 *   canvas inside that ring too, never a surface fill.
 *
 * On a phone (foundations.md section 6; useDevice().compact, so a desktop can preview it with
 * <DeviceProvider mode="phone">) the popover is a bottom sheet, the same as a dialog, because it holds fields and
 * pickers that need the width and a place above the keyboard:
 * - It is DialogSheet from dialog.tsx, the same sheet the Dialog uses, so a phone has one: it rises by its own height,
 *   follows a finger down to close, and leaves on the exit token. It is a modal there (focus trapped and returned to the
 *   trigger, Esc, a tap on the scrim), and it has no close button.
 * - The same children render in both. Only the shell changes, so a caller keeps one copy of the content. `title` is the
 *   sheet's heading (the Radix Dialog title); without one the heading is the trigger's name, kept for screen readers.
 * - Radix Popover cannot be a sheet, so the root holds a Radix Dialog root beside the Popover one, both driven by the same
 *   open state, and the trigger is the Dialog's on a phone: that is what returns focus to it and points its aria-controls
 *   at the sheet.
 * - Glass never sits on glass: a sheet opened from a trigger inside a dialog, another sheet or the header is solid, found
 *   from the trigger when it opens.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import * as RadixPopover from "@radix-ui/react-popover";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { useDevice, useExit, byWorld, useMaterial, useOverlayRoot, useTransition, useTravel } from "@/motion";
import { useOverlayMotion } from "@/motion/deal";
import { DialogSheet } from "@/components/dialog";
import { POPOVER_HEAT } from "@/worlds/heat/popover";

type Side = "top" | "right" | "bottom" | "left";

/* The open state, and the way to change it (a drag, Esc and a tap on the scrim on a phone ask through this). */
const PopoverState = createContext<{ open: boolean; change: (open: boolean) => void; trigger: RefObject<HTMLElement | null> }>({ open: false, change: () => {}, trigger: { current: null } });

export type PopoverProps = {
  /** The element that opens it: one focusable element, usually a Button. It gets aria-expanded, and its own words name the popover when there is no `title`. */
  trigger: ReactElement;
  /** The one small task: a form, a link and a button, a detail card, a set of options. The same content shows in the anchored panel and in the phone sheet. Close it from a button inside with onOpenChange(false). */
  children: ReactNode;
  /** A heading, only when the trigger does not already say what this is for. It names the popover, and on a phone it is the sheet's heading, so do not repeat it at the top of your content. */
  title?: string;
  /** Whether the popover is open. Pair it with onOpenChange. Leave it out and the popover keeps its own state. */
  open?: boolean;
  /** Called with the next state when Esc, a click outside or the trigger asks to change it. Ignore a false to keep the popover open, for example while a save runs. */
  onOpenChange?: (open: boolean) => void;
  /** Which edge of the trigger the panel lines up with. "end" is for a trigger at the end of its row. A phone sheet ignores it. */
  align?: "start" | "end";
};

/** What a popover must not be glass over: any glass surface, and any popover. */
const FLOATING = ".matter-glass, [data-popover-surface]";

/** What the trigger's own words call it: its aria-labelledby text, its aria-label, or what it says. */
function nameOf(el: Element | null): string {
  if (!el) return "";
  const by = el.getAttribute("aria-labelledby");
  if (by) {
    const text = by
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
      .filter(Boolean)
      .join(" ");
    if (text) return text;
  }
  return el.getAttribute("aria-label")?.trim() || el.textContent?.trim() || "";
}

/** A floating panel for one small task, opened from its trigger. On a phone it is a bottom sheet, the same as a dialog. */
export function Popover({ trigger, children, title, open: openProp, onOpenChange, align = "start" }: PopoverProps) {
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const change = useCallback(
    (next: boolean) => {
      setInner(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const { compact } = useDevice();
  const triggerRef = useRef<HTMLElement | null>(null);
  /* On a phone the panel is a Radix Dialog, so its trigger is the Dialog's: that is what gives the sheet its
     aria-controls and brings focus back to this button when the sheet closes. */
  const Trigger = (compact ? RadixDialog.Trigger : RadixPopover.Trigger) as typeof RadixPopover.Trigger;
  /* Both Radix roots are only context, so they cost nothing. The Popover one serves the anchored panel; the Dialog one
     serves the sheet a phone gets. Both follow the same open state. */
  return (
    <PopoverState value={{ open, change, trigger: triggerRef }}>
      <RadixPopover.Root open={open} onOpenChange={change} modal={false}>
        <RadixDialog.Root open={open} onOpenChange={change}>
          <Trigger asChild ref={triggerRef as RefObject<HTMLButtonElement>} className={HELD_KEY}>
            {trigger}
          </Trigger>
          <Content title={title} align={align}>{children}</Content>
        </RadixDialog.Root>
      </RadixPopover.Root>
    </PopoverState>
  );
}

/* Device: the key that opened it stays down while it is open, as every key in use does. */
const HELD_KEY =
  "in-[[data-material=device]]:data-[state=open]:[&>[data-part=key]]:translate-y-(--press-depth) in-[[data-material=device]]:data-[state=open]:[&>[data-part=key]~span]:translate-y-(--press-depth) " +
  "in-[[data-material=device]]:data-[state=open]:[&>[data-part=key]]:[--key-edge:inset_0_1px_2px_color-mix(in_oklab,black_14%,transparent),0_0_0_1px_color-mix(in_oklab,black_18%,transparent)] " +
  "in-[[data-material=device]]:data-[state=open]:data-[variant=ghost]:[&>span:first-child]:bg-tray in-[[data-material=device]]:data-[state=open]:data-[variant=ghost]:[&>span:first-child]:shadow-(--tray-shade)";

const SIDE: Side = "bottom";

/** The panel. On a phone (narrower than 640px) it is a bottom sheet with `title` as its heading, and the same children. */
function Content({ title, align, children }: { title?: string; align: "start" | "end"; children: ReactNode }) {
  const { open } = useContext(PopoverState);
  const { compact } = useDevice();
  const overlayRoot = useOverlayRoot();
  if (compact) {
    return (
      <Sheet open={open} title={title}>
        {children}
      </Sheet>
    );
  }
  return (
    <RadixPopover.Portal container={overlayRoot} forceMount>
      <AnimatePresence>
        {open && (
          <Surface key="popover" title={title} align={align}>
            {children}
          </Surface>
        )}
      </AnimatePresence>
    </RadixPopover.Portal>
  );
}

/* Flat: the glass becomes a solid surface-1 card with the float shadow and no hairline. */
export const FLAT_PANEL =
  "in-[[data-material=flat],[data-material=matte]]:[--glass-bg:var(--surface-1)] in-[[data-material=flat],[data-material=matte]]:[--glass-border:transparent] " +
  "in-[[data-material=flat],[data-material=matte]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat],[data-material=matte]]:[--glass-blur:0px]";

/* ------------------------------------------------------------ the phone sheet */

/** The popover on a phone: DialogSheet with a heading and the body. It drags away; there is no close button. */
function Sheet({ open, title, children }: { open: boolean; title?: string; children: ReactNode }) {
  const { change } = useContext(PopoverState);
  const panel = useRef<HTMLDivElement | null>(null);
  const [overFloating, setOverFloating] = useState(false);
  return (
    <DialogSheet
      open={open}
      onDismiss={() => change(false)}
      onOpenAutoFocus={(e) => {
        /* Fine pointers: the marked control, else Radix's first focusable. A coarse pointer is handled by the sheet. */
        const target = panel.current?.querySelector<HTMLElement>("[data-autofocus]");
        if (!target) return;
        e.preventDefault();
        target.focus({ preventScroll: true });
      }}
      described={false}
      contentRef={panel}
      className={(overFloating ? "[--glass-bg:var(--surface-2)] [--glass-shadow:var(--shadow-float)] in-[[data-material=plain]]:[--glass-bg:var(--surface-3)] in-[[data-material=plain]]:[--glass-shadow:none] " : "") + FLAT_PANEL}
    >
      <SheetParts title={title} onFloating={setOverFloating}>
        {children}
      </SheetParts>
    </DialogSheet>
  );
}

function SheetParts({ title, onFloating, children }: { title?: string; onFloating: (floating: boolean) => void; children: ReactNode }) {
  const marker = useRef<HTMLSpanElement | null>(null);
  const [named, setNamed] = useState("");
  /* Is the trigger inside another floating surface, and what does it say? The Dialog's trigger has aria-controls = this
     sheet's id, so find it from the panel this renders in, before the first paint. */
  useLayoutEffect(() => {
    const id = marker.current?.closest<HTMLElement>('[role="dialog"]')?.id;
    const trigger = id ? document.querySelector(`[aria-controls="${CSS.escape(id)}"]`) : null;
    onFloating(Boolean(trigger?.closest(FLOATING)));
    setNamed(nameOf(trigger));
  }, [onFloating]);

  return (
    <>
      <span ref={marker} hidden />
      {title ? (
        <div className="grid content-start pt-6 pr-4 pl-6" style={{ gridArea: "head" }}>
          <RadixDialog.Title className="text-h4 text-fg text-balance">{title}</RadixDialog.Title>
        </div>
      ) : (
        <RadixDialog.Title className="sr-only">{named || "Popover"}</RadixDialog.Title>
      )}
      <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pt-6 pb-(--sheet-foot)" style={{ gridArea: "body" }}>
        {children}
      </div>
    </>
  );
}

/** The animated surface. */
function Surface({ title, align, children }: { title?: string; align: "start" | "end"; children: ReactNode }) {
  const { trigger: triggerRef } = useContext(PopoverState);
  const side = SIDE;
  const titleId = useId();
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
  const look = byWorld<{ body?: string; surface: string; edge?: ReactNode }>(useMaterial(), { press: { surface: "" }, heat: POPOVER_HEAT });

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const el = useRef<HTMLDivElement | null>(null);
  /* null until Radix has placed the panel; then the side it really opened on. */
  const [placed, setPlaced] = useState<Side | null>(null);
  /* Is the trigger inside another floating surface? Radix gives the trigger aria-controls = this
     panel's id while it is open, so find it from there, before the first paint. */
  const [overFloating, setOverFloating] = useState(false);
  /* What names the dialog: the title, or else what the trigger says. */
  const [named, setNamed] = useState("");

  useLayoutEffect(() => {
    const id = el.current?.id;
    const trigger = id ? document.querySelector(`[aria-controls="${CSS.escape(id)}"]`) : null;
    setOverFloating(Boolean(trigger?.closest(FLOATING)));
    setNamed(nameOf(trigger));
  }, []);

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

  /* Radix forwards onPlaced to its popper, but the popover types omit it. */
  const placedProp = { onPlaced } as Record<string, unknown>;

  const flat = overFloating;
  const surface =
    "relative z-50 max-w-(--radix-popover-content-available-width) rounded-surface p-1 outline-none " +
    "origin-(--radix-popover-content-transform-origin) data-[state=closed]:pointer-events-none " +
    "w-80" +
    (flat ? " bg-surface-2 shadow-float in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=plain]]:bg-surface-3 in-[[data-material=plain]]:shadow-none" : " matter-glass " + FLAT_PANEL);

  return (
    <RadixPopover.Content
      forceMount
      asChild
      {...(title ? { "aria-labelledby": titleId } : { "aria-label": named || "Popover" })}
      side={side}
      align={align}
      sideOffset={8}
      collisionPadding={8}
      onOpenAutoFocus={(e) => {
        const target = el.current?.querySelector<HTMLElement>("[data-autofocus]");
        if (!target) return;
        e.preventDefault();
        target.focus({ preventScroll: true });
      }}
      onCloseAutoFocus={() => {
        /* After a click outside Radix leaves focus where it fell, which is the body when nothing focusable was hit. Bring it back to the trigger then, and leave it be when the click landed on something focusable. */
        const at = document.activeElement;
        if (!at || at === document.body) triggerRef.current?.focus({ preventScroll: true });
      }}
      {...placedProp}
    >
      <motion.div
        ref={el}
        data-popover-surface=""
        data-body={look.body}
        data-depth-part="popover"
        className={surface + " " + look.surface}
        initial={{ opacity: 0, scale: om.grow }}
        animate={{ opacity: placed ? 1 : 0, scale: placed ? 1 : om.grow, transition: enter }}
        exit={{ opacity: 0, scale: om.grow, x: out.x, y: out.y, transition: exit }}
        style={{ x, y }}
      >
        {look.edge}
        <div
          className={
            "max-h-[calc(var(--radix-popover-content-available-height)-0.5rem)] overflow-y-auto overscroll-contain rounded-control p-3 in-[[data-material=flat],[data-material=matte]]:rounded-[calc(var(--radius-surface)-4px)]"
          }
        >
          {title && (
            <p id={titleId} className="mb-3 text-small font-title text-fg">
              {title}
            </p>
          )}
          {children}
        </div>
      </motion.div>
    </RadixPopover.Content>
  );
}
