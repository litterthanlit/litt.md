/**
 * Toast: custom, no Radix (skills/matter-ui/taste/anatomies.md, Toast). The loud thing is what happened, in one line,
 * with Undo and its key. No title, no description, no tone, no close button and, outside Device, no timer bar.
 *
 * - <Toaster> is a provider plus a portal. Mount it once around the part of the app that fires toasts; children call
 *   useToast(). A bare toast() also works and routes to the Toaster mounted last.
 * - `mark` says what happened ("done", "working", "failed", "needs-you") as a shape and colour before the words, in a body
 *   that draws one (Matte, Device). The words still say it, and "needs-you" names the card "Needs you" and is spoken before
 *   the message, unless the message says so itself. toast.error is "failed" unless told otherwise.
 * - `toast({ message, action })`: the message is one line (it wraps to two at most). The action is one small button, such as
 *   Undo; give it `keys: "⌘Z"` and the key shows beside the label and presses it while the toast is up (never from inside a
 *   text field, which keeps its own undo).
 * - `toast.error({ message, action })` (also on the `toast` that useToast returns) is the one that stays: it has no clock, and leaves when you act
 *   on it, press Esc or swipe it away. Everything else leaves on its own. An error with no action gets a Dismiss button, so a
 *   mouse can always close it. Naming and announcing: the card is a group named "Error", and the one polite live region says
 *   "Error." before the message. A second, assertive region was removed in the last rebuild because it talks over what the
 *   person is doing; a polite one waits for a pause, and a toast that stays does not need to interrupt, because it is still
 *   there (F8 reaches it). So an error is loud on screen, in being the toast that stays, and spoken in the same calm voice.
 * - Bodies: the card (its surface, one line and the action) is drawn by the body the material picks (byWorld); the stack, the
 *   clock, the drag, the announcing and the keys stay here. Depth is worlds/flat/toast.tsx: frosted glass with the words in
 *   ink and a ghost action. Matte is worlds/matte/toast.tsx: a white paper card. Device is worlds/device/toast.tsx: a plate
 *   of the body. Press, Plain, Rack and Heat draw the default body below in their own tokens.
 * - Device draws the stack coming out of a slot (ToastDeviceFrame): a slip rises out of it from its full height,
 *   goes back into it on a timeout, and carries a thin line for the time left to undo.
 * - Look: matter-glass (float shadow), rounded-surface, 360px, at least 72px tall and taller when its words wrap (WCAG 1.4.10
 *   and 1.4.12).
 * - Stack (the Toaster takes no props, only the app as children): the newest is in front. Older toasts sit behind, 8px and 16px up,
 *   scaled 0.96 and 0.92, fading, cut to the front toast's height so only their top
 *   edges show. Beyond three they wait out of sight and move up as space frees. Hover
 *   or keyboard focus expands the stack into a list, each toast at its own measured
 *   height. Only transform and opacity move; a height snaps, never animates.
 * - Motion: entering is expressive (from below by useTravel(), scale 0.98 to 1).
 *   Restacking is responsive. Exiting is useExit("expressive"): x by travel
 *   toward the right edge, fading, never bouncing.
 * - Behavior: auto-dismiss after 5s, or 8s with an action (an error never auto-dismisses). Paused while hovered,
 *   focused, held by a finger or when the tab is hidden. Esc dismisses the
 *   focused toast. F8 moves focus to the newest toast. The Toaster keeps one empty,
 *   hidden polite live region and writes a toast's message and action into it
 *   after it appears, which screen readers hear more reliably than a region that
 *   arrives with its words already in it.
 * - Touch: there is no hover, so tapping the stack pins it open; tap outside to
 *   close it again.
 *
 * On phones and touch (foundations.md section 6; both signals come from useDevice,
 * so <DeviceProvider mode="phone"> previews them on a desktop):
 * - compact (narrower than 640): the stack spans the page gutters and sits
 *   --space-4 above the bottom edge or the safe-area inset. A toast that leaves
 *   by itself (timeout, close, Esc) drops by --travel instead of going sideways.
 * - While a sheet is open (useSheetOpen) the stack keeps off the sheet's buttons. On
 *   compact screens it docks at the top edge, --space-2 below the safe-area inset where
 *   the command menu sits; it arrives from above, older toasts peek below the newest,
 *   and a timeout lifts it by --travel. Wider screens have the sheet on the right, so it
 *   docks bottom left, no wider than the room beside the sheet. A toast already up moves when a sheet opens, and stays where it is
 *   until the stack empties, so it never jumps back when the sheet closes. Pressing a
 *   toast never closes the dialog under it.
 * - coarse (a finger): the front toast follows a sideways drag one to one, through
 *   useDismissDrag. Past --dismiss-distance of its width, or faster than
 *   --dismiss-velocity, it carries on the way it was going on the exit token;
 *   otherwise it springs back. Esc dismisses too, so a swipe is
 *   never the only way. Fine pointers get no drag.
 *
 * Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): a mouse can throw the front toast away too, and
 * a thrown toast leaves with the speed it was let go at, on fun mode's throw spring, as it fades. One let go short
 * springs back with a little life. Esc still dismisses. Reduced motion turns it off.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { byWorld, useDevice, useFun, useMaterial, useOverlayRoot, useSheetOpen, useTransition, useTravel } from "@/motion";
import { useMatteMotion } from "@/motion/deal";
import { ToastHeatBody } from "@/worlds/heat/toast";
import { ToastMatteBody } from "@/worlds/matte/toast";
import { ToastDeviceBody, ToastDeviceFrame } from "@/worlds/device/toast";
import { ToastFlatBody } from "@/worlds/flat/toast";
import { useDismissDrag, type DismissInfo } from "@/motion/drag";
import { Button } from "@/components/button";
import { XCircleIcon } from "@/components/icons";

export type ToastOptions = {
  /** What happened, in one line. It wraps to two lines at most. */
  message: ReactNode;
  /** What happened, as a mark at the start, in a world that draws one (Matte, Device): a green check ("done"), a blue half disc ("working"), a red cross ("failed") or a yellow triangle ("needs-you"). Without it a toast is plain; toast.error is "failed". The words still have to say it. */
  mark?: "done" | "working" | "failed" | "needs-you";
  /** One small button on the right, such as Undo. Pressing it runs onClick and dismisses the toast. `keys` ("⌘Z") shows the key beside the label and presses it from the keyboard while the toast is up. */
  action?: { label: string; onClick: () => void; keys?: string };
};

type ToastItem = ToastOptions & { id: string; error?: boolean };

/** Shows a toast. Its `error` shows one that stays until you act on it or press Esc; with no action it gets a Dismiss button. */
type ToastFn = ((options: ToastOptions) => string) & { error: (options: ToastOptions) => string };

type ToastApi = {
  toast: ToastFn;
  dismiss: (id: string) => void;
  dismissAll: () => void;
};

/**
 * What a body draws a toast from. The stack, the clock, the drag and the announcing are the contract's: a body draws the
 * card and spreads `rootProps` on its one root, which carries data-body.
 */
export type ToastBodyProps = {
  /** Everything the root needs but its look: ref, drag, motion, data-toast-id, inert, pointer handlers. */
  rootProps: Omit<ComponentProps<typeof motion.div>, "className" | "children"> & { [attr: `data-${string}`]: string | undefined };
  /** Where it sits in the stack: the edge it is docked to and the origin it scales from. Add absolute inset-x-0. */
  place: string;
  /** A folded toast behind the front one is cut to this height, and clips what is below it. */
  fit: number | undefined;
  /** Measured by the stack: the content's own height. */
  contentRef: Ref<HTMLDivElement>;
  /** Read aloud: its children are the lines the announcer says. */
  wordsRef: Ref<HTMLDivElement>;
  /** The front toast, or any toast while the stack is open, shows its content. */
  showContent: boolean;
  /** The responsive tier, for what fades with the stack. */
  move: Transition;
  message: ReactNode;
  /** What happened, for a body that draws a mark for it. */
  mark?: ToastOptions["mark"];
  action?: { label: string; onClick: () => void; keys?: string };
  /** Runs the action, then dismisses. */
  onAction: () => void;
  /** It is the newest toast. */
  front?: boolean;
  /** The stack is docked at the top edge. */
  top?: boolean;
  /** How long its clock runs in all, in ms, for a body that draws the time left. Not given for an error, which has none. */
  life?: number;
  /** The clock is stopped. */
  idle?: boolean;
};

/** What a body may put round the whole stack: Device's slot. `shown` is true while a toast is up or leaving. */
export type ToastFrameProps = { top: boolean; shown: boolean; children: ReactNode };

function NoFrame({ children }: ToastFrameProps) {
  return <>{children}</>;
}

/** The card of Press, Plain, Rack and Heat: glass in the world's tokens, one line and the action. */
function ToastDefaultBody({ rootProps, place, fit, contentRef, wordsRef, showContent, move, message, action, onAction }: ToastBodyProps) {
  const { style, ...root } = rootProps;
  /* Press marks a failure as Callout does; the group's name already says "Error". */
  const failed = useMaterial() === "press" && rootProps["data-toast-kind"] === "error";
  return (
    <motion.div
      {...root}
      data-depth-part="toast"
      className={"matter-glass absolute inset-x-0 rounded-surface " + place}
      style={fit ? { ...style, height: fit } : style}
    >
      {/* A folded toast cut to the front's height hides the rest here: clipping the glass itself would cut its shadow. */}
      <div className={"h-full " + (fit ? "overflow-hidden" : "")}>
        <motion.div ref={contentRef} className="flex min-h-18 items-center gap-3 px-4 py-3" initial={false} animate={{ opacity: showContent ? 1 : 0, transition: move }}>
          {failed && <XCircleIcon size={16} aria-hidden="true" className="shrink-0 text-danger-mark" />}
          <div ref={wordsRef} className="min-w-0 flex-1">
            <p className="line-clamp-2 text-small font-title text-fg">{message}</p>
          </div>
          {action && (
            <Button size="sm" variant="ghost" keys={action.keys} className="pointer-coarse:h-control-md" onClick={onAction}>
              {action.label}
            </Button>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

/* Stack geometry. A toast is at least MIN_HEIGHT tall, and is taken as that until it has been measured. */
const MAX_VISIBLE = 3;
const MIN_HEIGHT = 72;
/* Far enough into Device's slot that a two-line toast is out of sight. */
const SLOT_DEPTH = 104;
const GAP = 8;
const PEEK = 8;
const SCALES = [1, 0.96, 0.92];
const FADES = [1, 0.8, 0.55];
const AUTO_DISMISS_MS = 5000;
const ACTION_DISMISS_MS = 8000;

type Slot = { y: number; scale: number; opacity: number };

/* Where a toast sits in the stack. Docked at the bottom, older toasts go up; docked at the top, they go down.
   `before` is how far the expanded list puts it from the edge: the newer visible toasts' heights and gaps. */
function slotFor(depth: number, expanded: boolean, top: boolean, before: number, visible: number): Slot {
  const d = Math.min(depth, visible - 1);
  const away = depth >= visible;
  const way = top ? 1 : -1;
  return expanded
    ? { y: way * before, scale: 1, opacity: away ? 0 : 1 }
    : { y: way * d * PEEK, scale: SCALES[d], opacity: away ? 0 : FADES[d] };
}

const ToastContext = createContext<ToastApi | null>(null);

/** Toasters that are mounted, newest last. toast() talks to the last one. */
const sinks: Array<(options: ToastOptions, error?: boolean) => string> = [];
const sinkWatchers = new Set<() => void>();
const watchSinks = (notify: () => void) => {
  sinkWatchers.add(notify);
  return () => void sinkWatchers.delete(notify);
};

function show(options: ToastOptions): string {
  return sinks[sinks.length - 1]?.(options) ?? "";
}

/**
 * Fire a toast that stays: something failed and needs you. It has no clock, so it leaves when you press its action, press
 * Esc or swipe it away. With no `action` it shows a Dismiss button, so a mouse can close it too. Everything else is as for
 * toast(): it goes to the Toaster mounted last, and it returns an empty string when none is mounted.
 *
 * @param options What to show: the message and, usually, the action that puts it right, such as Try again.
 * @returns An id you can pass to dismiss().
 */
function showError(options: ToastOptions): string {
  return sinks[sinks.length - 1]?.(options, true) ?? "";
}

/**
 * Fire a toast from anywhere, without a hook. It goes to the Toaster mounted last, and does nothing
 * (it returns an empty string) when no Toaster is mounted. `toast.error(options)` is the one that stays until acted on.
 *
 * @param options What to show. Only the message is required.
 * @returns An id you can pass to dismiss().
 */
export const toast = Object.assign(show, { error: showError });

/**
 * The Toaster's controls: toast(options) shows a toast and returns its id, dismiss(id) removes one, and
 * dismissAll() clears the stack. Use it inside a Toaster, or it throws.
 */
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must be used inside <Toaster>");
  return api;
}

/* False while a server renders and while the client hydrates, true after, so the portal never causes a hydration mismatch. */
const subscribeNever = () => () => {};

/**
 * Holds the toasts and draws them in a corner of the screen, above everything else. Mount it once, around
 * the part of the app that fires toasts. A Toaster inside another one adds nothing: its toasts go to the outer one,
 * so a page that nests them (a section that brings its own) still has one stack and one Notifications region.
 */
export function Toaster({ children }: {
  /** The part of the app that fires toasts. It renders as it is; the toasts themselves are drawn in a portal on the page body. */
  children?: ReactNode;
}) {
  const outer = useContext(ToastContext);
  return outer ? <>{children}</> : <ToasterRoot>{children}</ToasterRoot>;
}

function ToasterRoot({ children }: { children?: ReactNode }) {
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);
  const overlayRoot = useOverlayRoot();
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const push = useCallback((options: ToastOptions, error = false) => {
    const id = `toast-${++counter.current}`;
    /* An error with no action still needs a way out for a mouse: Dismiss, which does nothing but close it. */
    const action = options.action ?? (error ? { label: "Dismiss", onClick: () => {} } : undefined);
    setItems((list) => [...list, { ...options, mark: options.mark ?? (error ? "failed" : undefined), action, error, id }]);
    return id;
  }, []);
  const fail = useCallback((options: ToastOptions) => push(options, true), [push]);
  const dismiss = useCallback((id: string) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const dismissAll = useCallback(() => setItems([]), []);

  useEffect(() => {
    sinks.push(push);
    sinkWatchers.forEach((notify) => notify());
    return () => {
      const at = sinks.indexOf(push);
      if (at >= 0) sinks.splice(at, 1);
      sinkWatchers.forEach((notify) => notify());
    };
  }, [push]);
  /* Two Toasters on one page (a page of separate demos) must not share a region name. */
  const place = useSyncExternalStore(watchSinks, () => sinks.indexOf(push), () => 0);

  const api = useMemo<ToastApi>(() => ({ toast: Object.assign((options: ToastOptions) => push(options), { error: fail }), dismiss, dismissAll }), [push, fail, dismiss, dismissAll]);

  return (
    <ToastContext value={api}>
      {children}
      {mounted && createPortal(<ToastRegion items={items} dismiss={dismiss} place={place} />, overlayRoot ?? document.body)}
    </ToastContext>
  );
}

type Announce = (id: string, text: string) => void;

/* The words go in a frame after the region is cleared, so the same words twice are heard twice. Toasts that arrive in
   one frame are read together. Keyed by toast, so a strict-mode double mount reads it once. */
function useAnnouncer() {
  const status = useRef<HTMLDivElement>(null);
  const queued = useRef(new Map<string, string>());
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const announce = useCallback<Announce>((id, text) => {
    queued.current.set(id, text);
    if (status.current) status.current.textContent = "";
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (queued.current.size && status.current) status.current.textContent = [...queued.current.values()].join(" ");
      queued.current.clear();
    });
  }, []);
  return { status, announce };
}

/** What a toast is, when its message may not say: an error, or something that waits on you. */
const kindOf = (item: ToastItem) => (item.error ? "Error" : item.mark === "needs-you" ? "Needs you" : undefined);

/* The message, read as a sentence, then the action and its key when there is one. */
function spoken(words: HTMLElement, action?: { label: string; keys?: string }, kind?: string): string {
  const said = [...words.children]
    .map((el) => el.textContent?.trim() ?? "")
    .filter(Boolean)
    .map((line) => (/[.!?…]$/.test(line) ? line : line + "."))
    .join(" ");
  const heard = action ? said + " " + action.label + (action.keys ? ", " + action.keys : "") + "." : said;
  /* "Halo needs you" already says it. */
  if (!kind || (kind === "Needs you" && /\bneeds you\b/i.test(said))) return heard;
  return kind + ". " + heard;
}

function ToastRegion({ items, dismiss, place }: { items: ToastItem[]; dismiss: (id: string) => void; place: number }) {
  const { compact, coarse } = useDevice();
  const live = useAnnouncer();
  /* The edge is chosen while the stack is empty and kept until it empties again, so a toast never jumps. */
  const sheetOpen = useSheetOpen();
  const [docked, setDocked] = useState(sheetOpen);
  /* A sheet opening under a toast moves it too, or it would lie over the sheet's main button. */
  if (items.length === 0 ? docked !== sheetOpen : sheetOpen && !docked) setDocked(sheetOpen);
  const top = compact && docked;
  const regionRef = useRef<HTMLElement>(null);
  const Frame = byWorld(useMaterial(), { press: NoFrame, device: ToastDeviceFrame });
  /* True until the last toast has finished leaving. */
  const [leaving, setLeaving] = useState(false);
  if (items.length > 0 && !leaving) setLeaving(true);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [hover, setHover] = useState(false);
  const [focusIn, setFocusIn] = useState(false);
  const [kbd, setKbd] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [tabHidden, setTabHidden] = useState(() => document.visibilityState === "hidden");

  const [heights, setHeights] = useState<Record<string, number>>({});
  const measured = useCallback((id: string, h: number | null) => {
    setHeights((all) => {
      if (all[id] === h) return all;
      const next = { ...all };
      if (h === null) delete next[id];
      else next[id] = h;
      return next;
    });
  }, []);

  /* A pressed action takes its toast away, so focus goes back to what had it before, unless the action moved it. */
  const leave = useCallback(() => {
    if (regionRef.current?.contains(document.activeElement)) returnFocus.current?.focus();
  }, []);

  const visible = MAX_VISIBLE;
  const expanded = hover || kbd || pinned;
  const paused = hover || focusIn || pinned || tabHidden;
  const count = Math.min(items.length, visible);
  /* Newest first: before[d] is the room the newer visible toasts take in the expanded list. */
  const sizes = items.map((t) => heights[t.id] ?? MIN_HEIGHT).reverse();
  const before = [0];
  for (let d = 1; d < count; d++) before.push(before[d - 1] + sizes[d - 1] + GAP);
  const front = sizes[0] ?? MIN_HEIGHT;
  const height = count === 0 ? 0 : expanded ? before[count - 1] + sizes[count - 1] : front + (count - 1) * PEEK;

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  /* A removed element fires no blur and no pointerleave, so re-read the truth. */
  const syncFocus = useCallback(() => {
    const region = regionRef.current;
    const active = document.activeElement;
    const inside = !!region && !!active && region.contains(active);
    setFocusIn(inside);
    setKbd(inside && !!active && active.matches(":focus-visible"));
  }, []);

  useEffect(() => {
    syncFocus();
    if (items.length === 0) {
      setHover(false);
      setPinned(false);
    }
  }, [items.length, syncFocus]);

  /* F8 jumps to the newest toast, the way Radix does. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "F8" || items.length === 0) return;
      e.preventDefault();
      const newest = items[items.length - 1];
      const toast = regionRef.current?.querySelector<HTMLElement>(`[data-toast-id="${newest.id}"]`);
      (toast?.querySelector<HTMLElement>("button") ?? toast)?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items]);

  /* An action's key ("⌘Z") presses it from the keyboard while its toast is up, but never from a text field, which keeps its own undo. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.shiftKey || !(e.metaKey || e.ctrlKey)) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      const hit = [...items].reverse().find((t) => t.action?.keys && t.action.keys.replace("⌘", "").toLowerCase() === e.key.toLowerCase());
      if (!hit?.action) return;
      e.preventDefault();
      hit.action.onClick();
      dismiss(hit.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items, dismiss]);

  /* On touch the stack opens by tap and closes by tapping elsewhere. */
  useEffect(() => {
    if (!pinned) return;
    const onDown = (e: PointerEvent) => {
      if (!regionRef.current?.contains(e.target as Node)) setPinned(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [pinned]);

  return (
    <section
      ref={regionRef}
      data-toast-region=""
      aria-label={place > 0 ? `Notifications ${place + 1} (F8)` : "Notifications (F8)"}
      className={
        "fixed z-60 " +
        (top
          ? "inset-x-gutter top-[calc(var(--space-2)+env(safe-area-inset-top,0px))] mx-auto max-w-[40rem] "
          : compact
            ? "inset-x-gutter bottom-[calc(var(--space-4)+env(safe-area-inset-bottom,0px))] mx-auto max-w-[40rem] "
            : /* Docked, it also stops short of the 25rem sheet, which on a narrow window reaches past the usual width. */
            (docked ? "left-6 w-[min(22.5rem,calc(100vw-25rem-2.5rem))] " : "right-6 w-90 ") + "bottom-[max(1.5rem,env(safe-area-inset-bottom,0px))] ") +
        /* A modal dialog turns the body's pointer events off; the toast's action still has to be pressed. */
        (count === 0 ? "pointer-events-none" : "pointer-events-auto")
      }
      style={{ height }}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") setHover(true);
      }}
      onPointerLeave={() => setHover(false)}
      onFocus={(e) => {
        const from = e.relatedTarget as HTMLElement | null;
        if (from && !e.currentTarget.contains(from)) returnFocus.current = from;
        setFocusIn(true);
        setKbd(e.target.matches(":focus-visible"));
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocusIn(false);
          setKbd(false);
        }
      }}
      onClick={(e) => {
        if (coarse && items.length > 1 && !(e.target as HTMLElement).closest("button")) setPinned((p) => !p);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        const id = (e.target as HTMLElement).closest<HTMLElement>("[data-toast-id]")?.dataset.toastId;
        if (!id) return;
        const rest = items.filter((t) => t.id !== id);
        dismiss(id);
        const next = rest[rest.length - 1];
        requestAnimationFrame(() => {
          const card = next && regionRef.current?.querySelector<HTMLElement>(`[data-toast-id="${next.id}"]`);
          ((card && (card.querySelector<HTMLElement>("button") ?? card)) || returnFocus.current)?.focus();
        });
      }}
    >
      <div ref={live.status} role="status" aria-live="polite" aria-atomic="true" className="sr-only" />
      <Frame top={top} shown={leaving}>
      <AnimatePresence
        onExitComplete={() => {
          setLeaving(false);
          syncFocus();
        }}
      >
        {items.map((item, i) => {
          const depth = items.length - 1 - i;
          return (
            <ToastView
              key={item.id}
              item={item}
              depth={depth}
              slot={slotFor(depth, expanded, top, before[Math.min(depth, count - 1)], visible)}
              fit={!expanded && depth > 0 ? front : undefined}
              expanded={expanded}
              visible={visible}
              paused={paused}
              top={top}
              onDismiss={dismiss}
              onActed={leave}
              onMeasure={measured}
              onAnnounce={live.announce}
            />
          );
        })}
      </AnimatePresence>
      </Frame>
    </section>
  );
}

function ToastView({
  item,
  depth,
  slot,
  fit,
  expanded,
  visible,
  paused,
  top,
  onDismiss,
  onActed,
  onMeasure,
  onAnnounce,
}: {
  item: ToastItem;
  depth: number;
  slot: Slot;
  /** The front toast's height, while this one peeks from behind it in the folded stack. */
  fit: number | undefined;
  expanded: boolean;
  /** How many toasts show at once: the stack's depth. */
  visible: number;
  paused: boolean;
  top: boolean;
  onDismiss: (id: string) => void;
  /** The action has run and the toast is about to go. */
  onActed: () => void;
  onMeasure: (id: string, height: number | null) => void;
  onAnnounce: Announce;
}) {
  const { compact, coarse } = useDevice();
  const material = useMaterial();
  const calm = useMatteMotion();
  const Body = byWorld(material, { press: ToastDefaultBody, flat: ToastFlatBody, matte: ToastMatteBody, device: ToastDeviceBody, heat: ToastHeatBody });
  const matte = material === "matte";
  const enter = useTransition("expressive");
  const move = useTransition("responsive");
  const travel = useTravel();
  const settled = useRef(false);
  const node = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  /* The way a swipe sent this toast. A timeout and Esc leave it null: they drop on compact
     screens and go right elsewhere. */
  const swiped = useRef<"left" | "right" | null>(null);
  /* Fun mode: how fast the swipe was going when it let go, in px/ms, so the toast leaves at that speed. */
  const thrown = useRef(0);
  const fun = useFun();
  const [held, setHeld] = useState(false);

  const away = depth >= visible;
  /* Arrivals and timeouts come from, and go back to, the edge the stack is docked at. Device's come out of a slot
     there, so they travel their own height, whole; under reduced motion they only appear. */
  const slotted = material === "device";
  const way = slotted && travel ? SLOT_DEPTH : travel;
  const edge = top ? -way : way;
  const whole = slotted && travel !== 0;
  const showContent = depth === 0 || expanded;

  /* A finger swipes a toast sideways, one to one. It is off for a mouse, which has Esc, except in fun
     mode, where a mouse can throw it too. */
  const drag = useDismissDrag({
    direction: "sideways",
    tier: "expressive",
    enabled: coarse || !!fun,
    onDismiss: (info: DismissInfo) => {
      swiped.current = info.direction === "down" ? null : info.direction;
      thrown.current = info.velocity;
      onDismiss(item.id);
    },
  });

  /* The content's own height, which a folded toast behind the front keeps even while its box is cut to the front's. */
  useLayoutEffect(() => {
    const el = content.current;
    if (!el) return;
    const read = () => onMeasure(item.id, el.offsetHeight);
    read();
    if (typeof ResizeObserver === "undefined") return () => onMeasure(item.id, null);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => {
      ro.disconnect();
      onMeasure(item.id, null);
    };
  }, [item.id, onMeasure]);

  useEffect(() => {
    if (words.current) onAnnounce(item.id, spoken(words.current, item.action, kindOf(item)));
  }, [item.id, item.action, item.error, onAnnounce]);

  /* A finger resting on a toast holds its clock, so it never leaves under the thumb. */
  useEffect(() => {
    if (!held) return;
    const release = () => setHeld(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [held]);

  /* A toast with an action waits longer, so there is time to reach it. */
  const wanted = item.action ? ACTION_DISMISS_MS : AUTO_DISMISS_MS;
  const remaining = useRef(wanted);
  /* An error has no clock at all: it waits for you. */
  const idle = paused || away || held || !!item.error;

  /* The clock only runs while the toast is visible and nobody is reading it. */
  useEffect(() => {
    if (idle) return;
    const started = performance.now();
    const timer = window.setTimeout(() => onDismiss(item.id), Math.max(remaining.current, 0));
    return () => {
      window.clearTimeout(timer);
      remaining.current -= performance.now() - started;
    };
  }, [idle, item.id, onDismiss]);

  return (
    <Body
      place={top ? "top-0 origin-bottom" : "bottom-0 origin-top"}
      fit={fit}
      contentRef={content}
      wordsRef={words}
      showContent={showContent}
      move={matte ? calm.menuIn : move}
      front={depth === 0}
      top={top}
      life={item.error ? undefined : wanted}
      idle={idle}
      message={item.message}
      mark={item.mark}
      action={item.action}
      onAction={() => {
        item.action?.onClick();
        onActed();
        onDismiss(item.id);
      }}
      rootProps={{
        ref: node,
        ...drag.panel,
        "data-toast-id": item.id,
        "data-toast-kind": item.error ? "error" : undefined,
        role: kindOf(item) ? "group" : undefined,
        "aria-label": kindOf(item),
        tabIndex: -1,
        inert: away,
        style: drag.panel.style,
        onPointerDown: (e) => {
          /* Only a toast that shows its content can be swiped; the ones peeking from behind wait their turn. */
          if (!showContent) return;
          drag.onPointerDown(e);
          if (coarse) setHeld(true);
        },
        initial: { opacity: whole ? 1 : 0, y: slot.y + edge, scale: matte ? calm.grow : whole ? 1 : 0.98 },
        animate: { opacity: slot.opacity, y: slot.y, scale: slot.scale, transition: settled.current || slotted ? (matte ? calm.menuIn : move) : matte ? calm.menuIn : enter },
        variants: {
          /* Read when the exit starts: a swipe carries on one more toast width from where the finger let go, a
             timeout drops (or, docked at the top, lifts) by the travel token on compact screens, and everywhere else
             the toast goes right. */
          leave: () => {
            if (swiped.current) {
              const now = drag.offset.get() as unknown;
              const from = typeof now === "number" ? now : 0;
              const by = node.current?.offsetWidth ?? 0;
              const to = from + (swiped.current === "left" ? -by : by);
              if (fun) {
                /* Fun mode: it carries the speed it was thrown at, the way it was going, and fades on the exit token. */
                const velocity = (swiped.current === "left" ? -1 : 1) * thrown.current * 1000;
                return { opacity: 0, x: to, transition: { x: { ...fun.throw, velocity }, opacity: drag.exit } };
              }
              return { opacity: 0, x: to, transition: drag.exit };
            }
            /* The front one goes back into the slot. */
            if (whole && depth === 0) return { y: slot.y + edge, transition: drag.exit };
            return compact || slotted
              ? { opacity: 0, y: slot.y + (slotted ? 0 : edge), transition: drag.exit }
              : { opacity: 0, x: travel, transition: drag.exit };
          },
        },
        exit: "leave",
        onAnimationComplete: () => {
          settled.current = true;
        },
      }}
    />
  );
}

/** The surface alone, for a still preview of it (the gallery's components wall). */
export const TOAST_SURFACE = { Body: ToastDefaultBody };
