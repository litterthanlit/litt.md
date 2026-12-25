/**
 * Dialog: the expressive moment. "Placed, not thrown."
 *
 * - Radix Dialog is the accessibility layer (focus trap, Esc, focus return,
 *   aria). Everything visual is ours.
 * - Controlled open state plus AnimatePresence plus forceMount, so exits
 *   animate before Radix unmounts anything.
 * - Panel enter (expressive tier): opacity 0 to 1, y from useTravel() to 0,
 *   scale 0.98 to 1. It may bounce slightly, as the tokens allow. Opened by a
 *   press (a button, a menu row), it grows out of what was pressed instead: its
 *   transform-origin sits on the opener (openerBox, @/motion/deal) and it
 *   scales up from 0.98 without travelling, so it comes out of the
 *   button's side and is placed, not thrown; it shrinks back into it on close. The side sheet
 *   travels the same small distance on x, never its own width.
 * - Exit: quicker and never bouncing (the responsive tier under Depth).
 * - Bodies: the slots (title, description, body, actions) and the centered or right panel around them are drawn by the
 *   body the material picks (byWorld). Matte's is worlds/matte/dialog.tsx: white paper at the 22px card corner, a
 *   0.5px ring and a soft ambient shadow, a dim scrim, the ink key last in the footer, and it opens from its opener on
 *   300ms of cubic-bezier(.23, 1, .32, 1). Every other world keeps the panel and slots below. The phone sheet (DialogSheet)
 *   is shared and keeps its shell in every world.
 * - The panel is solid surface-1 in every world it draws, so nothing on the page shows through its words. Forced
 *   colors gives it a border.
 * - Flat: a solid surface-1 card (no glass, no hairline), and the phone sheet loses its footer rule.
 * - Plain: the page inside one 1px --line-control ring (matter-glass draws it under Plain's tokens), square, no shadow
 *   or blur. The scrim is a flat 8% wash of --fg with no blur, the grabber is a 1px line, and the footer keeps its rule.
 * - Overlay: a canvas tint that only fades (instant tier). No blur.
 * - Corners: the panel is rounded-surface; the sheet hugs the right edge, so
 *   only its left corners are rounded. .matter-glass carries the surface radius,
 *   so the right corners are reset to square.
 * - The anatomy (taste/anatomies.md, Dialog): the title is the loud thing, a question ("Delete checkout-service?"), and
 *   the body says what happens, in grey, in one or two lines. Pass that body as a string and it is the dialog's
 *   description; pass elements (a form, a list) and they are the body as they are. There is no close X when there is
 *   a Cancel: Esc and a click outside both cancel, a phone sheet drags away, and a Cancel in `actions` closes it by
 *   calling onOpenChange(false). A destructive confirm is the only red fill.
 * - Slots: title, body (children), actions. The actions are right-aligned, 12px apart (20px in Plain), primary last. They are marked
 *   data-dialog-footer in all three forms (the panel, the side sheet and the phone sheet share one): focus looks for
 *   it, and Button's danger variant reads it, so a destructive dialog's confirm is the one red fill (R7). Keep the
 *   attribute on any actions row you write by hand.
 * - Opening is yours: keep `open` in state and set it from your button. There is no trigger part; when it closes,
 *   focus returns to what had it when it opened.
 * - DialogDrawer is the same dialog from the right edge (a cart, a settings sheet), with the same five props. On a
 *   phone both are the bottom sheet.
 *
 * On compact screens (useDevice().compact, narrower than 640) the dialog is a
 * bottom sheet, and side="right" is the same sheet (foundations.md section 6):
 * - It rises from the bottom edge by its own height, always on the expressive
 *   spring whatever tier says (a sheet does not use up the view's moment), and
 *   leaves the same way on the exit token. Transform only, its height never
 *   animates, and it has one height: its content, up to the visible screen less
 *   --space-6. --space-6 of the sheet hides below the screen edge, so an
 *   overshoot or a pull never shows a gap.
 * - It sits above the keyboard: the layer is the visible screen
 *   (useVisibleScreen), so when the keyboard opens the sheet's bottom rises with
 *   it and the body scrolls inside, never under the keys.
 * - While it is open it counts itself (useSheetPresence), so a toast fired over
 *   it docks at the top edge instead of covering its buttons.
 * - Glass, rounded on the top corners only, a 32 by 4 grabber at the top (hidden
 *   from assistive tech), the body scrolls inside with overscroll-behavior:
 *   contain, and the footer is padded by the safe-area inset.
 * - It follows a finger through useDismissDrag (@/motion): drag down from
 *   anywhere the guards allow. The scrim lightens with it. The close button is
 *   44px on coarse pointers, and Cancel, Esc and a tap on the scrim still close.
 * - On coarse pointers focus lands on the panel, unless a field carries
 *   data-autofocus, so the keyboard does not open under a sheet that is moving.
 *   Fine pointers keep the focus rule above.
 *
 * DialogSheet is that sheet shell, exported so another overlay can reuse it (the
 * Popover on compact screens). It renders the portal, the scrim and the panel
 * inside a Radix Dialog root, and the panel is a grid with the areas "head close
 * / body body / foot foot". Put each child in an area with style={{ gridArea }}.
 * Inside it, var(--sheet-foot) is the bottom padding a last row needs: --space-6
 * or the safe-area inset, whichever is larger.
 */
import { Children, useLayoutEffect, useRef, type ComponentProps, type ReactNode, type Ref, useCallback } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useTransform } from "motion/react";
import { byWorld, useDevice, useExit, useMaterial, useMotionDial, useOverlayRoot, usePanelEnter, useSheetPresence, useTransition, useTravel, useVisibleScreen } from "@/motion";
import { useDismissDrag } from "@/motion/drag";
import { MATTE_GROW, useMatteMotion, useGrowFrom, useOverlayMotion } from "@/motion/deal";
import { MATTE_SCRIM, DialogMattePanel, DialogMatteSlots } from "@/worlds/matte/dialog";
import { DialogHeatPanel, HEAT_FRAME, HeatEdge } from "@/worlds/heat/dialog";

export type DialogProps = {
  /** Whether the dialog is open. You own it: set it from your button, and from onOpenChange. */
  open: boolean;
  /** Called with the next state when Esc, a click outside or a phone sheet's drag asks to change it. Ignore a false to keep the dialog open, for example while a save runs. A Cancel in `actions` calls it with false too. */
  onOpenChange: (open: boolean) => void;
  /** The question the dialog asks, in ink: the loud thing. It also names the dialog for screen readers, so it is required. */
  title: ReactNode;
  /** What happens, in grey, in one or two lines. Words that come first are the dialog's description, set under the title and read with it; a form or a list after them is the body. */
  children?: ReactNode;
  /** The buttons, right-aligned and 12px apart, the primary last. A destructive confirm here is the one red fill. A Cancel here closes the dialog by calling onOpenChange(false): there is no close X. */
  actions?: ReactNode;
  /** Native: extra classes for the panel. */
  className?: string;
};

/** A dialog: a title that asks, the body that says what happens, and the actions. On a phone it is a bottom sheet. */
export function Dialog(props: DialogProps) {
  return <DialogLayer {...props} side="center" />;
}

/** The same dialog from the right edge, for a cart or a settings sheet: the actions stay pinned while the body scrolls. Same five props as Dialog. */
export function DialogDrawer(props: DialogProps) {
  return <DialogLayer {...props} side="right" />;
}

const FOCUSABLE = ":is(input,textarea,select,button,[href]):not(:disabled)";

/**
 * Where focus goes when a dialog opens. On a coarse pointer it lands on the panel, or on the field marked
 * data-autofocus, so the keyboard never opens under a panel that is still moving. Otherwise `fine` decides.
 */
function focusOnOpen(event: Event, panel: HTMLElement | null, coarse: boolean, fine?: (event: Event) => void) {
  if (!coarse) return fine?.(event);
  if (!panel) return;
  event.preventDefault();
  (panel.querySelector<HTMLElement>("[data-autofocus]") ?? panel).focus({ preventScroll: true });
}

/** A toast is drawn outside the dialog, and pressing it (Undo) is not a press on the page behind. */
const keepForToast = (e: Event) => {
  if ((e.target as Element | null)?.closest?.("[data-toast-region]")) e.preventDefault();
};

/** Flat: the glass becomes a solid surface-1 card with the modal shadow and no hairline. */
const FLAT_PANEL =
  "in-[[data-material=flat],[data-material=matte]]:[--glass-border:transparent] " +
  "in-[[data-material=flat],[data-material=matte]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat],[data-material=matte]]:[--glass-blur:0px] ";

/** The panel hides the page: behind glass, a colored key under the title reads as a smudge on the words. */
const SOLID_PANEL = "[--glass-bg:var(--surface-1)] ";

/** Forced colors drops the ring the panel draws with a shadow, so it takes a real border. */
const EDGE = "forced-colors:border ";

/** Plain: the panel is square; its ring and lack of shadow or blur come from the tokens. */
const PLAIN_PANEL = "in-[[data-material=plain]]:rounded-none ";

const SCRIM =
  "absolute inset-0 bg-[color-mix(in_oklab,var(--canvas)_55%,transparent)] " +
  "in-[[data-material=plain]]:bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] in-[[data-material=plain]]:backdrop-blur-none";

export type DialogSheetProps = {
  /** Whether the sheet is shown. It drives the rise and the exit, so keep rendering the sheet and flip this. */
  open: boolean;
  /** Called when a drag decides to leave. Close the surface here: the exit then plays from where the finger let go. */
  onDismiss: () => void;
  /** Where focus goes on a fine pointer when the sheet opens (Radix onOpenAutoFocus). On a coarse pointer focus lands on the panel unless a field carries data-autofocus. */
  onOpenAutoFocus?: (event: Event) => void;
  /** Where focus goes when the sheet closes (Radix onCloseAutoFocus). Left out, Radix returns it to the Dialog's trigger. */
  onCloseAutoFocus?: (event: Event) => void;
  /** Set false when nothing inside names a description, so Radix does not look for one. Default true. */
  described?: boolean;
  /** The panel element. */
  contentRef?: Ref<HTMLDivElement>;
  /** Extra classes for the panel. */
  className?: string;
  /** The panel's content. Place each child in a grid area with style={{ gridArea }}: head, close, body, foot. It needs a Radix Dialog.Title. */
  children: ReactNode;
};

/**
 * The bottom sheet shell for compact screens: portal, scrim and a draggable glass panel. Render it inside a Radix
 * Dialog root. See the file header for the rules it follows. The Dialog uses it, and so can any overlay that
 * becomes a sheet on a phone.
 */
export function DialogSheet({ open, ...rest }: DialogSheetProps) {
  useSheetPresence(open);
  const overlayRoot = useOverlayRoot();
  return (
    <RadixDialog.Portal container={overlayRoot} forceMount>
      <AnimatePresence>{open && <SheetLayer key="layer" {...rest} />}</AnimatePresence>
    </RadixDialog.Portal>
  );
}

function SheetLayer({ onDismiss, onOpenAutoFocus, onCloseAutoFocus, described = true, contentRef, className = "", children }: Omit<DialogSheetProps, "open">) {
  const { coarse } = useDevice();
  const material = useMaterial();
  const calm = material === "matte";
  const scrimClass = byWorld(material, { press: SCRIM, matte: MATTE_SCRIM });
  const { reduced } = useMotionDial();
  const enter = usePanelEnter("expressive");
  const drag = useDismissDrag({ direction: "down", onDismiss });
  const panel = useRef<HTMLDivElement | null>(null);
  const height = useRef(0);
  const visible = useVisibleScreen(true);

  const setPanel = useCallback(
    (node: HTMLDivElement | null) => {
      panel.current = node;
      if (typeof contentRef === "function") contentRef(node);
      else if (contentRef) contentRef.current = node;
    },
    [contentRef],
  );

  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const read = () => {
      height.current = el.offsetHeight;
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* The scrim is a function of how far the sheet is down, so it comes in with the rise, lightens as a finger pulls
     the sheet away, and goes with the exit. While Motion runs its own enter and exit, the value can be a number or
     a length such as "100%", so both are read. */
  const scrim = useTransform(drag.offset, (y: unknown) => {
    const h = height.current;
    const down = typeof y === "string" ? (y.endsWith("%") ? (parseFloat(y) / 100) * h : parseFloat(y)) : y;
    return h > 0 && typeof down === "number" && Number.isFinite(down) ? 1 - Math.min(1, Math.max(0, down / h)) : 0;
  });

  return (
    /* The layer is the visible screen, so the keyboard lifts the sheet's bottom instead of covering it. */
    <div
      className="fixed inset-0 z-50 grid grid-rows-[minmax(0,1fr)] items-end"
      style={visible ? { top: visible.top, height: visible.height, bottom: "auto" } : undefined}
    >
      <RadixDialog.Overlay forceMount asChild>
        <motion.div data-depth-scrim="dialog" className={scrimClass} style={{ opacity: scrim }} />
      </RadixDialog.Overlay>

      <RadixDialog.Content
        forceMount
        asChild
        ref={setPanel}
        onOpenAutoFocus={(e) => focusOnOpen(e, panel.current, coarse, onOpenAutoFocus)}
        onCloseAutoFocus={onCloseAutoFocus}
        onInteractOutside={keepForToast}
        {...(described ? {} : { "aria-describedby": undefined })}
      >
        <motion.div
          {...drag.panel}
          data-depth-part="dialog"
          data-depth-sheet="bottom"
          data-body={calm ? "matte" : material === "heat" ? "heat" : undefined}
          onPointerDown={drag.onPointerDown}
          className={
            "matter-glass relative grid max-h-full w-full max-w-[40rem] -mb-6 justify-self-center pb-6 " +
            "grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto] rounded-t-surface rounded-b-none " +
            SOLID_PANEL + EDGE + FLAT_PANEL + PLAIN_PANEL + "[--glass-shadow:var(--shadow-modal)] [--sheet-foot:max(var(--space-6),env(safe-area-inset-bottom,0px))] " +
            "focus-visible:outline-none " +
            byWorld(material, { press: "", heat: HEAT_FRAME + " px-px pt-1 " }) +
            className
          }
          style={{ ...drag.panel.style, gridTemplateAreas: '"head close" "body body" "foot foot"' }}
          initial={{ y: reduced ? 0 : "100%" }}
          animate={{ y: 0, transition: enter }}
          exit={{ y: "100%", transition: drag.exit }}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute top-2 in-[[data-material=heat]]:top-3.5 left-1/2 h-1 w-8 -translate-x-1/2 rounded-pill bg-line-strong in-[[data-material=plain]]:h-px in-[[data-material=plain]]:rounded-none in-[[data-material=plain]]:bg-line-control"
          />
          {byWorld(material, { press: null, heat: <HeatEdge /> })}
          {children}
        </motion.div>
      </RadixDialog.Content>
    </div>
  );
}

/** What a body draws the slots from: the contract's words and its layout, never its behavior. */
export type DialogSlotsProps = {
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  /** The right-hand settings sheet. */
  sheet: boolean;
  /** A phone: the bottom sheet. */
  compact: boolean;
  /** Whether there is a body (children) between the head and the footer. */
  hasBody: boolean;
  /** The body. */
  children?: ReactNode;
};

/**
 * What a body draws the centered panel or the right-hand sheet from. Radix's Content wraps the body with asChild, so
 * the body spreads `...rest` (ref, id, aria, data-state, key handlers) on its one root, which carries data-body, and
 * spreads `style` into its own: Radix puts pointer-events there, and without it every click falls through to the scrim.
 */
export type DialogPanelBodyProps = Omit<ComponentProps<typeof motion.div>, "className" | "children" | "initial" | "animate" | "exit"> & {
  /** The right-hand settings sheet. */
  sheet: boolean;
  /** The opener's press is known, so the panel grows from it (flat-like worlds only). */
  grows: boolean;
  /** Device and Rack switch on and off where they stand. */
  switches: boolean;
  /** The caller's extra classes for the panel. */
  className: string;
  /** The entrance and exit in the material's own motion. Matte's body brings its own and reads only `sheet` and `grows`. */
  play: Pick<ComponentProps<typeof motion.div>, "initial" | "animate" | "exit">;
  /** The slots: head, body, foot and close, each in its grid area. */
  children: ReactNode;
};

/** Title, description, body, footer and close, each in its grid area of the panel. */
function DialogDefaultSlots({ title, description, footer, sheet, compact, hasBody, children }: DialogSlotsProps) {
  return (
    <>
      <div className="grid content-start gap-1 pt-6 pr-4 pl-6 sm:pt-8 sm:pl-8" style={{ gridArea: "head" }}>
        <RadixDialog.Title data-decision-title="" className="text-h4 text-fg text-balance">{title}</RadixDialog.Title>
        {description && (
          <RadixDialog.Description className="text-small text-fg-subtle">{description}</RadixDialog.Description>
        )}
      </div>

      {hasBody && (
        <div
          data-dialog-body
          className={"grid min-h-0 content-start gap-4 overflow-y-auto px-6 py-6 sm:px-8 " + (compact ? "overscroll-contain" : "")}
          style={{ gridArea: "body" }}
        >
          {children}
        </div>
      )}

      {footer && (
        <div
          data-dialog-footer
          className={
            /* Plain's keys are words with no box, so its pair needs more room. */
            "flex flex-wrap justify-end gap-3 in-[[data-material=plain]]:gap-5 px-6 sm:px-8 " +
            (compact
              ? "border-t border-line pt-6 pb-(--sheet-foot) in-[[data-material=flat],[data-material=matte]]:border-transparent"
              : sheet
                ? "border-t border-line pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] in-[[data-material=flat],[data-material=matte]]:border-transparent"
                : "pb-6 sm:pb-8 " + (hasBody ? "pt-2" : "pt-6"))
          }
          style={{ gridArea: "foot" }}
        >
          {footer}
        </div>
      )}

    </>
  );
}

/** The centered panel or the right-hand sheet of every world but Matte: glass in Press, a solid card in the flat worlds. */
function DialogDefaultPanel({ sheet, grows: _grows, switches: _switches, className, play, children, style, ...rest }: DialogPanelBodyProps) {
  return (
    <motion.div
      {...rest}
      data-depth-part="dialog"
      data-depth-sheet={sheet ? "right" : undefined}
      data-decision-panel={sheet ? undefined : ""}
      className={
        "matter-glass grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto] [--glass-shadow:var(--shadow-modal)] " +
        SOLID_PANEL +
        EDGE +
        FLAT_PANEL +
        PLAIN_PANEL +
        (sheet
          ? "h-full w-[400px] max-w-[calc(100%-2rem)] rounded-l-surface rounded-r-none "
          : "max-h-full w-full max-w-[480px] rounded-surface ") +
        className
      }
      style={{ ...style, gridTemplateAreas: '"head close" "body body" "foot foot"' }}
      {...play}
    >
      {children}
    </motion.div>
  );
}

/**
 * The panel: title, body and actions, with a dim overlay behind it, inside a Radix Dialog root.
 * Focus lands on the control marked data-autofocus, else the first control in the body, else the first one in
 * the actions, and never on a close button, because there is none. On a touch screen it lands on the panel, or on a
 * control marked data-autofocus, so the keyboard does not open during the entrance. When it closes, focus returns to
 * what had it when the dialog opened.
 */
function DialogLayer({ open, onOpenChange: change, title, actions: footer, side, className = "", children: body }: DialogProps & { side: "center" | "right" }) {
  const tier = "expressive" as const;
  /* Leading words are the description, under the title and linked to it; what follows them (a form, a list) is the body. */
  const parts = Children.toArray(body);
  let words = 0;
  while (words < parts.length && (typeof parts[words] === "string" || typeof parts[words] === "number")) words++;
  const description = parts.slice(0, words).join("").trim() || undefined;
  const rest = parts.slice(words).filter((p) => !(typeof p === "string" && p.trim() === ""));
  const children = rest.length ? rest : undefined;
  const { compact, coarse } = useDevice();
  const material = useMaterial();
  const flat = material === "flat";
  const calm = material === "matte";
  const matteMotion = useMatteMotion();
  const scrimClass = byWorld(material, { press: SCRIM, matte: MATTE_SCRIM });
  const Panel = byWorld(material, { press: DialogDefaultPanel, matte: DialogMattePanel, heat: DialogHeatPanel });
  const Slots = byWorld(material, { press: DialogDefaultSlots, matte: DialogMatteSlots });
  const enter = usePanelEnter(tier);
  const exit = useExit(flat && tier === "expressive" ? "responsive" : tier);
  /* The phone sheet counts itself (DialogSheet). */
  useSheetPresence(open && !compact && side === "right");
  const fadeIn = useTransition("instant");
  const fadeOut = useExit("instant");
  const travel = useTravel();
  const ref = useRef<HTMLDivElement | null>(null);
  const sheet = side === "right";
  /* Where the press that opened it was, read as it opens: the panel grows out of it. */
  const grow = useGrowFrom<HTMLDivElement>(open, !sheet, calm ? MATTE_GROW : undefined);
  const grows = grow.grows;
  /* Under Device the panel switches on and off where it stands (@/motion/deal, the motion languages). */
  const om = useOverlayMotion();
  const switches = om.switches && !sheet;
  const overlayRoot = useOverlayRoot();
  const panelRef = (el: HTMLDivElement | null) => {
    ref.current = el;
    grow.ref(el);
  };
  const hasBody = children != null;

  /* Radix returns focus to its trigger, and there is none: the dialog is opened from your state. So remember what had
     focus as it opened (before anything inside takes it) and give it back on close. */
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, [open]);
  const giveFocusBack = useCallback((e: Event) => {
    e.preventDefault();
    const el = opener.current;
    if (el?.isConnected) el.focus({ preventScroll: true });
  }, []);

  /* Focus the field the person came to fill, or the marked button, else the
     first control in the footer. Never the close button. */
  const pickFocus = (e: Event) => {
    const root = ref.current;
    if (!root) return;
    const el =
      root.querySelector<HTMLElement>("[data-autofocus]") ??
      root.querySelector<HTMLElement>(`[data-dialog-body] ${FOCUSABLE}`) ??
      root.querySelector<HTMLElement>(`[data-dialog-footer] ${FOCUSABLE}`);
    if (el) {
      e.preventDefault();
      el.focus({ preventScroll: true });
    }
  };

  /* The slots are the same on every screen; compact screens only change their padding and the footer's inset. */
  const slots = (
    <Slots title={title} description={description} footer={footer} sheet={sheet} compact={compact} hasBody={hasBody}>
      {children}
    </Slots>
  );

  if (compact) {
    return (
      <RadixDialog.Root open={open} onOpenChange={change}>
        <DialogSheet
          open={open}
          onDismiss={() => change(false)}
          onOpenAutoFocus={pickFocus}
          onCloseAutoFocus={giveFocusBack}
          described={!!description}
          contentRef={ref}
          className={className}
        >
          {slots}
        </DialogSheet>
      </RadixDialog.Root>
    );
  }

  return (
    <RadixDialog.Root open={open} onOpenChange={change}>
      <RadixDialog.Portal container={overlayRoot} forceMount>
        <AnimatePresence>
          {open && (
            <div
              key="layer"
              className={
                "fixed inset-0 z-50 grid " +
                (sheet ? "justify-items-end" : "place-items-center p-gutter")
              }
            >
              <RadixDialog.Overlay forceMount asChild>
                <motion.div
                  data-depth-scrim="dialog"
                  className={scrimClass}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: calm ? matteMotion.scrim : fadeIn }}
                  exit={{ opacity: 0, transition: calm ? matteMotion.scrim : fadeOut }}
                />
              </RadixDialog.Overlay>

              <RadixDialog.Content
                forceMount
                asChild
                ref={panelRef}
                onOpenAutoFocus={(e) => focusOnOpen(e, ref.current, coarse, pickFocus)}
                onCloseAutoFocus={giveFocusBack}
                onInteractOutside={keepForToast}
                {...(description ? {} : { "aria-describedby": undefined })}
              >
                <Panel
                  sheet={sheet}
                  grows={grows}
                  switches={switches}
                  className={className}
                  play={{
                    initial: sheet ? { opacity: 0, x: travel } : switches ? { opacity: 0 } : grows ? { opacity: 0, scale: 0.98 } : { opacity: 0, y: travel, scale: 0.98 },
                    animate: { opacity: 1, x: 0, y: 0, scale: 1, transition: switches ? om.switchIn : enter },
                    exit: sheet
                      ? { opacity: 0, x: travel / 2, transition: exit }
                      : switches
                        ? { opacity: 0, transition: om.switchOut }
                        : grows
                          ? { opacity: 0, scale: 0.99, transition: exit }
                          : { opacity: 0, y: travel / 2, scale: 0.98, transition: exit },
                  }}
                >
                  {slots}
                </Panel>
              </RadixDialog.Content>
            </div>
          )}
        </AnimatePresence>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** The surface alone, for a still preview of it (the gallery's components wall). */
export const DIALOG_SURFACE = { Panel: DialogDefaultPanel, Slots: DialogDefaultSlots };
