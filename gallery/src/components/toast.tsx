/**
 * Toast: custom, no Radix. The other half of the expressive moment.
 *
 * - <Toaster> is a provider plus a portal. Mount it once around the part of the
 *   app that fires toasts; children call useToast(). A bare toast() also works
 *   and routes to the Toaster mounted last.
 * - Bodies: the card itself (its surface, words, action, close button and clock) is drawn by the body the material
 *   picks (byWorld); the stack, the clock, the drag, the announcing and the keys stay here. Matte's is
 *   worlds/matte/toast.tsx: a white paper card, one line and an optional action, a 1px hairline along its bottom that
 *   drains to show the time left (paused with the clock), a close button that appears on hover or focus, and a status
 *   (success, error) as a 6px dot with its word.
 * - Device: worlds/device/toast.tsx, an LCD strip: the words in the field's ink on smoked glass with one key for the action and one
 *   to dismiss. Under a Toaster with `line`, the strip is the whole stack, a feed of news in one line: one line at a time, the
 *   newest, with the older ones waiting out of sight until it goes.
 * - Flat: an ink pill with canvas words and buttons; an error keeps canvas too, since red
 *   would not read on ink.
 * - Plain: the page inside one line, as it is everywhere else: matter-glass is --canvas inside the 1px --line-control edge
 *   with no shadow, blur or radius, so the toast needs no class of its own; the description steps down to --fg-muted.
 * - Look: matter-glass (float shadow), rounded-surface, 360px, at least 72px tall and
 *   taller when its words wrap (WCAG 1.4.10 and 1.4.12): the title takes up to two
 *   lines and the description up to four, so a narrow screen or larger text never cuts
 *   what to do. No status dot: an error's title is --danger, the rest are --fg, and the
 *   words say the rest. A small ghost action and a round close button.
 * - Stack: the newest is in front. Older toasts sit behind, 8px and 16px up,
 *   scaled 0.96 and 0.92, fading, cut to the front toast's height so only their top
 *   edges show. Beyond three they wait out of sight and move up as space frees. Hover
 *   or keyboard focus expands the stack into a list, each toast at its own measured
 *   height. Only transform and opacity move; a height snaps, never animates.
 * - Motion: entering is expressive (from below by useTravel(), scale 0.98 to 1).
 *   Restacking is responsive. Exiting is useExit("expressive"): x by travel
 *   toward the right edge, fading, never bouncing.
 * - Behavior: auto-dismiss after 5s (the spec); errors and toasts with an action stay. Paused while hovered,
 *   focused, held by a finger or when the tab is hidden. Escape dismisses the
 *   focused toast. F8 moves focus to the newest toast. The Toaster keeps two empty,
 *   hidden live regions, polite and (for errors) assertive, and writes a toast's
 *   title and description into one after it appears, which screen readers hear
 *   more reliably than a region that arrives with its words already in it.
 * - Touch: there is no hover, so tapping the stack pins it open; tap outside to
 *   close it again.
 *
 * On phones and touch (foundations.md section 6; both signals come from useDevice,
 * so <DeviceProvider mode="phone"> previews them on a desktop):
 * - compact (narrower than 640): the stack spans the page gutters and sits
 *   --space-4 above the bottom edge or the safe-area inset. A toast that leaves
 *   by itself (timeout, close, Esc) drops by --travel instead of going sideways.
 * - compact, while a bottom sheet is open (useSheetOpen): the stack docks at the top
 *   edge instead, --space-2 below the safe-area inset where the command menu sits,
 *   so it never covers the sheet's buttons. It arrives from above, older toasts peek
 *   below the newest, and a timeout lifts it by --travel. The stack picks its edge
 *   when its first toast arrives and keeps it until it empties, so a toast never
 *   jumps between edges when the sheet closes.
 * - coarse (a finger): the front toast follows a sideways drag one to one, through
 *   useDismissDrag. Past --dismiss-distance of its width, or faster than
 *   --dismiss-velocity, it carries on the way it was going on the exit token;
 *   otherwise it springs back. The dismiss button stays and is 44px, so a swipe is
 *   never the only way. Fine pointers get no drag.
 *
 * Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): a mouse can throw the front toast away too, and
 * a thrown toast leaves with the speed it was let go at, on fun mode's throw spring, as it fades. One let go short
 * springs back with a little life. The close button is still there. Reduced motion turns it off.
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
import { ToastMatteBody } from "@/worlds/matte/toast";
import { ToastDeviceBody } from "@/worlds/device/toast";
import { useDismissDrag, type DismissInfo } from "@/motion/drag";
import { Button } from "@/components/button";
import { StatusDot, XIcon } from "@/components/icons";

export type ToastTone = "neutral" | "success" | "error";

export type ToastOptions = {
  /** The message. Keep it to a few words: it wraps to two lines at most. */
  title: ReactNode;
  /** More detail in a quieter color, such as what to do next. It wraps to four lines at most, and the toast grows to fit. */
  description?: ReactNode;
  /** "neutral" (the default), "success" or "error". An error's title is the danger color; errors are announced at once and stay until dismissed. */
  tone?: ToastTone;
  /** A small button on the right, such as Undo or View. Pressing it runs onClick and then dismisses the toast. A toast with an action stays until dismissed, so there is time to reach it. */
  action?: { label: string; onClick: () => void };
  /** Milliseconds before it dismisses itself. The default is 5000; errors and toasts with an action stay unless you set it. 0 or Infinity stays until dismissed. */
  duration?: number;
};

type ToastItem = ToastOptions & { id: string };

type ToastApi = {
  toast: (options: ToastOptions) => string;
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
  tone: ToastTone;
  title: ReactNode;
  description?: ReactNode;
  action?: { label: string; onClick: () => void };
  /** Runs the action, then dismisses. */
  onAction: () => void;
  onDismiss: () => void;
  /** The time left. `ms` is the whole wait (null when the toast stays until dismissed) and `idle` is true while the clock is held (hover, focus, a finger, a hidden tab or a toast out of sight). */
  clock: { ms: number | null; idle: boolean };
};

/** The card of every world but Matte: glass in Press, an ink pill in the flat worlds. */
function ToastDefaultBody({ rootProps, place, fit, contentRef, wordsRef, showContent, move, tone, title, description, action, onAction, onDismiss }: ToastBodyProps) {
  const { style, ...root } = rootProps;
  return (
    <motion.div
      {...root}
      data-depth-part="toast"
      data-tone={tone}
      className={"matter-glass absolute inset-x-0 rounded-surface " + FLAT_PILL + place}
      style={fit ? { ...style, height: fit } : style}
    >
      {/* A folded toast cut to the front's height hides the rest here: clipping the glass itself would cut its shadow. */}
      <div className={"h-full " + (fit ? "overflow-hidden" : "")}>
        <motion.div
          ref={contentRef}
          className="flex min-h-18 items-center gap-3 px-4 py-3 in-[[data-material=flat],[data-material=matte]]:px-6"
          initial={false}
          animate={{ opacity: showContent ? 1 : 0, transition: move }}
        >
          {tone !== "neutral" && (
            <svg aria-hidden="true" className="hidden shrink-0 in-[[data-material=flat],[data-material=matte]]:block" width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="10" fill="currentColor" />
              <path d={tone === "success" ? "m5.5 10 3 3 6-6" : "M10 5.5v5m0 3.5v.1"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          <div ref={wordsRef} className="min-w-0 flex-1">
            <p className="line-clamp-2 text-small font-title text-fg in-[[data-material=flat],[data-material=matte]]:text-canvas">
              {tone === "error" && <StatusDot tone="danger" className="mr-2 align-middle in-[[data-material=flat],[data-material=matte]]:hidden" />}
              {title}
            </p>
            {description && <p className="line-clamp-4 text-caption font-normal text-fg-subtle in-[[data-material=plain]]:text-fg-muted in-[[data-material=flat],[data-material=matte]]:text-canvas in-[[data-material=flat],[data-material=matte]]:opacity-80">{description}</p>}
          </div>
          {action && (
            <Button size="sm" variant="ghost" className={"pointer-coarse:h-control-md " + FLAT_BUTTON} onClick={onAction}>
              {action.label}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            iconOnly
            aria-label="Dismiss notification"
            className={"pointer-coarse:-mr-1.5 pointer-coarse:h-control-md pointer-coarse:w-control-md " + FLAT_BUTTON}
            onClick={onDismiss}
          >
            <XIcon />
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
}

/* Stack geometry. A toast is at least MIN_HEIGHT tall, and is taken as that until it has been measured. */
/** Flat: an ink pill, solid, no hairline; its buttons read canvas on it. */
const FLAT_PILL =
  "in-[[data-material=flat],[data-material=matte]]:rounded-control in-[[data-material=flat],[data-material=matte]]:[--glass-bg:var(--fg)] in-[[data-material=flat],[data-material=matte]]:[--glass-border:transparent] " +
  "in-[[data-material=flat],[data-material=matte]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat],[data-material=matte]]:[--glass-blur:0px] ";
const FLAT_BUTTON =
  "in-[[data-material=flat],[data-material=matte]]:text-canvas in-[[data-material=flat],[data-material=matte]]:hover:bg-[color-mix(in_oklab,var(--canvas)_16%,transparent)] " +
  "in-[[data-material=flat],[data-material=matte]]:focus-visible:outline-canvas";

const MAX_VISIBLE = 3;
const MIN_HEIGHT = 72;
const GAP = 8;
const PEEK = 8;
const SCALES = [1, 0.96, 0.92];
const FADES = [1, 0.8, 0.55];
const AUTO_DISMISS_MS = 5000;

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
const sinks: Array<(options: ToastOptions) => string> = [];
const sinkWatchers = new Set<() => void>();
const watchSinks = (notify: () => void) => {
  sinkWatchers.add(notify);
  return () => void sinkWatchers.delete(notify);
};

/**
 * Fire a toast from anywhere, without a hook. It goes to the Toaster mounted last, and does nothing
 * (it returns an empty string) when no Toaster is mounted.
 *
 * @param options What to show. Only the title is required.
 * @returns An id you can pass to dismiss().
 */
export function toast(options: ToastOptions): string {
  return sinks[sinks.length - 1]?.(options) ?? "";
}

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
export function Toaster({
  children,
  line = false,
}: {
  /** The part of the app that fires toasts. It renders as it is; the toasts themselves are drawn in a portal on the page body. */
  children?: ReactNode;
  /** One line at a time instead of a stack: only the newest toast shows, and the older ones wait out of sight until it goes. */
  line?: boolean;
}) {
  const outer = useContext(ToastContext);
  return outer ? <>{children}</> : <ToasterRoot line={line}>{children}</ToasterRoot>;
}

function ToasterRoot({ children, line }: { children?: ReactNode; line: boolean }) {
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);
  const overlayRoot = useOverlayRoot();
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const push = useCallback((options: ToastOptions) => {
    const id = `toast-${++counter.current}`;
    setItems((list) => [...list, { ...options, id }]);
    return id;
  }, []);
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

  const api = useMemo<ToastApi>(() => ({ toast: push, dismiss, dismissAll }), [push, dismiss, dismissAll]);

  return (
    <ToastContext value={api}>
      {children}
      {mounted && createPortal(<ToastRegion items={items} dismiss={dismiss} place={place} line={line} />, overlayRoot ?? document.body)}
    </ToastContext>
  );
}

type Announce = (id: string, text: string, urgent: boolean) => void;

/* The words go in a frame after the region is cleared, so the same words twice are heard twice. Toasts that arrive in
   one frame are read together. Keyed by toast, so a strict-mode double mount reads it once. */
function useAnnouncer() {
  const status = useRef<HTMLDivElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const queued = useRef({ status: new Map<string, string>(), alert: new Map<string, string>() });
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const announce = useCallback<Announce>((id, text, urgent) => {
    const region = (urgent ? alert : status).current;
    queued.current[urgent ? "alert" : "status"].set(id, text);
    if (region) region.textContent = "";
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      for (const [q, el] of [[queued.current.status, status.current], [queued.current.alert, alert.current]] as const) {
        if (q.size && el) el.textContent = [...q.values()].join(" ");
        q.clear();
      }
    });
  }, []);
  return { status, alert, announce };
}

/* The title and the description, each read as a sentence. */
function spoken(words: HTMLElement): string {
  return [...words.children]
    .map((el) => el.textContent?.trim() ?? "")
    .filter(Boolean)
    .map((line) => (/[.!?…]$/.test(line) ? line : line + "."))
    .join(" ");
}

function ToastRegion({ items, dismiss, place, line }: { items: ToastItem[]; dismiss: (id: string) => void; place: number; line: boolean }) {
  const { compact, coarse } = useDevice();
  const live = useAnnouncer();
  /* The edge is chosen while the stack is empty and kept until it empties again, so a toast never jumps. */
  const sheetOpen = useSheetOpen();
  const overSheet = compact && sheetOpen;
  const [docked, setDocked] = useState(overSheet);
  if (items.length === 0 && docked !== overSheet) setDocked(overSheet);
  const top = compact && docked;
  const regionRef = useRef<HTMLElement>(null);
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

  const visible = line ? 1 : MAX_VISIBLE;
  const expanded = !line && (hover || kbd || pinned);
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
      regionRef.current?.querySelector<HTMLElement>(`[data-toast-id="${newest.id}"] button`)?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items]);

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
      aria-label={place > 0 ? `Notifications ${place + 1} (F8)` : "Notifications (F8)"}
      className={
        "fixed z-60 " +
        (top
          ? "inset-x-gutter top-[calc(var(--space-2)+env(safe-area-inset-top,0px))] mx-auto max-w-[40rem] "
          : compact
            ? "inset-x-gutter bottom-[calc(var(--space-4)+env(safe-area-inset-bottom,0px))] mx-auto max-w-[40rem] "
            : "right-6 bottom-[max(1.5rem,env(safe-area-inset-bottom,0px))] w-90 ") +
        (count === 0 ? "pointer-events-none" : "")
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
        if (coarse && !line && items.length > 1 && !(e.target as HTMLElement).closest("button")) setPinned((p) => !p);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        const id = (e.target as HTMLElement).closest<HTMLElement>("[data-toast-id]")?.dataset.toastId;
        if (!id) return;
        const rest = items.filter((t) => t.id !== id);
        dismiss(id);
        const next = rest[rest.length - 1];
        requestAnimationFrame(() => {
          const target = next && regionRef.current?.querySelector<HTMLElement>(`[data-toast-id="${next.id}"] button`);
          (target || returnFocus.current)?.focus();
        });
      }}
    >
      <div ref={live.status} role="status" aria-live="polite" aria-atomic="true" className="sr-only" />
      <div ref={live.alert} role="alert" aria-live="assertive" aria-atomic="true" className="sr-only" />
      <AnimatePresence onExitComplete={syncFocus}>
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
              onMeasure={measured}
              onAnnounce={live.announce}
            />
          );
        })}
      </AnimatePresence>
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
  onMeasure,
  onAnnounce,
}: {
  item: ToastItem;
  depth: number;
  slot: Slot;
  /** The front toast's height, while this one peeks from behind it in the folded stack. */
  fit: number | undefined;
  expanded: boolean;
  /** How many toasts show at once: the stack's depth, or one under a Toaster with `line`. */
  visible: number;
  paused: boolean;
  top: boolean;
  onDismiss: (id: string) => void;
  onMeasure: (id: string, height: number | null) => void;
  onAnnounce: Announce;
}) {
  const { compact, coarse } = useDevice();
  const material = useMaterial();
  const calm = useMatteMotion();
  const Body = byWorld(material, { press: ToastDefaultBody, matte: ToastMatteBody, device: ToastDeviceBody });
  const matte = material === "matte";
  const enter = useTransition("expressive");
  const move = useTransition("responsive");
  const travel = useTravel();
  const settled = useRef(false);
  const node = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  /* The way a swipe sent this toast. A timeout, the close button and Esc leave it null: they drop on compact
     screens and go right elsewhere. */
  const swiped = useRef<"left" | "right" | null>(null);
  /* Fun mode: how fast the swipe was going when it let go, in px/ms, so the toast leaves at that speed. */
  const thrown = useRef(0);
  const fun = useFun();
  const [held, setHeld] = useState(false);

  const tone = item.tone ?? "neutral";
  const away = depth >= visible;
  /* Arrivals and timeouts come from, and go back to, the edge the stack is docked at. */
  const edge = top ? -travel : travel;
  const showContent = depth === 0 || expanded;

  /* A finger swipes a toast sideways, one to one. It is off for a mouse, which has the close button, except in fun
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
    if (words.current) onAnnounce(item.id, spoken(words.current), tone === "error");
  }, [item.id, tone, onAnnounce]);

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

  const wanted = item.duration ?? (tone === "error" || item.action ? Infinity : AUTO_DISMISS_MS);
  const persistent = !Number.isFinite(wanted) || wanted <= 0;
  const remaining = useRef(persistent ? 0 : wanted);
  const idle = persistent || paused || away || held;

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
      tone={tone}
      title={item.title}
      description={item.description}
      action={item.action}
      onAction={() => {
        item.action?.onClick();
        onDismiss(item.id);
      }}
      onDismiss={() => onDismiss(item.id)}
      clock={{ ms: persistent ? null : wanted, idle }}
      rootProps={{
        ref: node,
        ...drag.panel,
        "data-toast-id": item.id,
        inert: away,
        style: drag.panel.style,
        onPointerDown: (e) => {
          /* Only a toast that shows its content can be swiped; the ones peeking from behind wait their turn. */
          if (!showContent) return;
          drag.onPointerDown(e);
          if (coarse) setHeld(true);
        },
        initial: { opacity: 0, y: slot.y + edge, scale: matte ? calm.grow : 0.98 },
        animate: { opacity: slot.opacity, y: slot.y, scale: slot.scale, transition: settled.current ? (matte ? calm.menuIn : move) : matte ? calm.menuIn : enter },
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
            return compact
              ? { opacity: 0, y: slot.y + edge, transition: drag.exit }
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
