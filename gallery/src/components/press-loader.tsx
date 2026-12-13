/**
 * PressLoader, a Press part (taste/matter-principles.md, Press): four tactile, physical agentic loaders built from
 * Press's warm stone trays, carved slots, and top-lit raised blocks — never flat circles or hardware LCDs.
 *
 * - `keys` (Thinking / Reasoning): four miniature top-lit stone keys inside a recessed tray that settle downward one
 *   by one under physical weight, then lift back to catch the top light.
 * - `carriage` (Running / Building / Executing): a raised stone shuttle tipped with Press Blue 4 gliding back and forth
 *   inside a carved horizontal groove with smooth weighted deceleration.
 * - `steps` (Planning / Verifying / Sweeping): discrete step detents inside a recessed rail where completed steps sit
 *   settled in Blue 4, the active step breathes with weight, and upcoming steps wait as recessed wells.
 * - `draft` (Writing / Drafting / Patching): three staggered carved slots filled smoothly left-to-right via GPU
 *   `transform: scaleX` in a calibrated drafting cascade.
 *
 * - Single shared requestAnimationFrame loop: writes only `transform` and `opacity` directly to DOM nodes when running,
 *   stops automatically when `paused`, off-screen (IntersectionObserver), or under reduced motion, and pre-rolls to a
 *   balanced mid-work pose when paused or stilled. Zero React re-renders per frame.
 * - Sizes: `md` renders a full warm-stone recessed tray with live phase label, optional step counter and elapsed clock;
 *   `sm` renders a compact single-row inline tray for chat turns, worker rows, PR checks and popovers.
 * - Semantics: `role="status"` with the label spoken in words; the physical mechanism is `aria-hidden="true"`.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionDial } from "@/motion";

export type PressLoaderVariant = "keys" | "carriage" | "steps" | "draft";

export type PressLoaderPhase =
  | "thinking"
  | "searching"
  | "planning"
  | "building"
  | "running"
  | "verifying"
  | "writing";

export const PRESS_LOADER_VARIANTS: readonly PressLoaderVariant[] = ["keys", "carriage", "steps", "draft"];

export const PRESS_PHASE_META: Record<PressLoaderPhase, { label: string; variant: PressLoaderVariant }> = {
  thinking: { label: "Thinking through the change", variant: "keys" },
  searching: { label: "Searching workspace files", variant: "carriage" },
  planning: { label: "Planning steps", variant: "steps" },
  building: { label: "Building bundle", variant: "carriage" },
  running: { label: "Running checks", variant: "steps" },
  verifying: { label: "Verifying contrast and depth", variant: "steps" },
  writing: { label: "Drafting response", variant: "draft" },
};

export type PressLoaderProps = {
  /** Which physical Press mechanism to render. When omitted, derived from `phase` (defaults to `"keys"`). */
  variant?: PressLoaderVariant;
  /** Semantic agent phase; supplies a sensible default `variant` and `label` when omitted. */
  phase?: PressLoaderPhase;
  /** Visible status sentence, e.g. "Running CI checks on PR #194". */
  label?: string;
  /** Optional secondary detail line (shown in `md` size). */
  detail?: string;
  /** Current 1-based step for `"steps"` or step readouts (e.g. `2`). */
  step?: number;
  /** Total step count (e.g. `4`). */
  steps?: number;
  /** Optional elapsed seconds shown in tabular numerals beside the label. */
  seconds?: number;
  /** Compact inline `"sm"` tray or full `"md"` instrument tray. Defaults to `"md"`. */
  size?: "sm" | "md";
  /** Holds the mechanism still on a balanced mid-work frame when true. Defaults to `false`. */
  paused?: boolean;
  /** Extra classes on the outer container. */
  className?: string;
};

/* ---------- Single shared rAF loop (zero per-frame React re-renders) ---------- */

const runners = new Set<(dt: number) => void>();
let rafId = 0;
let lastNow = 0;

function tick(now: number) {
  const dt = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  runners.forEach((fn) => fn(dt));
  rafId = runners.size > 0 ? requestAnimationFrame(tick) : 0;
}

function joinLoop(fn: (dt: number) => void) {
  runners.add(fn);
  if (!rafId) {
    lastNow = performance.now();
    rafId = requestAnimationFrame(tick);
  }
  return () => {
    runners.delete(fn);
    if (runners.size === 0 && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function formatSec(s: number): string {
  const whole = Math.max(0, Math.floor(s));
  const m = Math.floor(whole / 60);
  const r = whole % 60;
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

/* ---------- Mechanism 1: Weighted Stone Keys (Thinking / Reasoning) ---------- */

function KeysMechanism({ live, compact }: { live: boolean; compact: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const keys = Array.from(root.querySelectorAll<HTMLElement>("[data-key]"));
    const glints = Array.from(root.querySelectorAll<HTMLElement>("[data-glint]"));
    let t = 0.65; /* Pre-roll to a weighted mid-wave frame */

    const paint = () => {
      const period = 1.65;
      keys.forEach((el, i) => {
        const phase = ((t / period - i * 0.16) % 1 + 1) % 1;
        /* Smooth physical key depression on the first 42% of the cycle, settling back into the light */
        const dip = phase < 0.42 ? Math.sin((phase / 0.42) * Math.PI) : 0;
        const depth = compact ? 1.5 : 2.2;
        el.style.transform = `translateY(${(dip * depth).toFixed(2)}px) scaleY(${(1 - dip * 0.08).toFixed(3)})`;
        const glint = glints[i];
        if (glint) glint.style.opacity = (0.14 + dip * 0.86).toFixed(3);
      });
    };

    paint();
    if (!live) return;
    return joinLoop((dt) => {
      t += dt;
      paint();
    });
  }, [live, compact]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-part="tray"
      className={
        "grid shrink-0 grid-cols-4 items-center gap-1 rounded-control bg-slot shadow-(--slot-shade) " +
        (compact ? "h-5 px-1" : "h-7 px-1.5")
      }
    >
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          data-key=""
          data-part="block"
          className={
            "relative block overflow-hidden rounded-[calc(var(--radius-control)-2px)] bg-block shadow-[var(--highlight),var(--block-lift)] " +
            (compact ? "h-3 w-2" : "h-4 w-2.5")
          }
        >
          <span
            data-glint=""
            className="absolute inset-x-0 top-0 h-[2px] bg-accent opacity-20"
          />
        </span>
      ))}
    </div>
  );
}

/* ---------- Mechanism 2: Weighted Carriage Slot (Running / Building) ---------- */

function CarriageMechanism({ live, compact }: { live: boolean; compact: boolean }) {
  const shuttleRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const shuttle = shuttleRef.current;
    if (!shuttle) return;
    let t = 0.48; /* Pre-roll to mid-travel */

    const paint = () => {
      const cycle = 1.9;
      const u = ((t / cycle) % 1 + 1) % 1;
      /* Smooth pendulum sweep inside the carved groove */
      const tri = u < 0.5 ? u * 2 : (1 - u) * 2;
      const pos = easeInOutSine(tri);
      const travelPct = 178; /* 0%..178% of shuttle width inside track */
      shuttle.style.transform = `translateX(${(pos * travelPct).toFixed(1)}%)`;
    };

    paint();
    if (!live) return;
    return joinLoop((dt) => {
      t += dt;
      paint();
    });
  }, [live]);

  return (
    <div
      aria-hidden="true"
      data-part="slot"
      className={
        "relative shrink-0 overflow-hidden rounded-control bg-slot p-0.5 shadow-(--slot-shade) " +
        (compact ? "h-5 w-12" : "h-6 w-16")
      }
    >
      <span
        ref={shuttleRef}
        data-part="block"
        className="relative flex h-full w-[36%] items-center justify-center overflow-hidden rounded-[calc(var(--radius-control)-2px)] bg-block shadow-[var(--highlight),var(--block-lift)]"
      >
        <span className="h-full w-1 bg-accent" />
      </span>
    </div>
  );
}

/* ---------- Mechanism 3: Letterpress Step Detents (Planning / Verifying / Sweeping) ---------- */

function StepsMechanism({
  live,
  compact,
  step = 2,
  steps = 4,
}: {
  live: boolean;
  compact: boolean;
  step?: number;
  steps?: number;
}) {
  const activeRef = useRef<HTMLSpanElement>(null);
  const count = Math.max(2, Math.min(6, Math.round(steps)));
  const activeIndex = Math.max(0, Math.min(count - 1, Math.round(step) - 1));

  useLayoutEffect(() => {
    const el = activeRef.current;
    if (!el) return;
    let t = 0.35;

    const paint = () => {
      const wave = 0.5 + 0.5 * Math.sin(t * 4.2);
      el.style.opacity = (0.58 + wave * 0.42).toFixed(3);
      el.style.transform = `translateY(${((1 - wave) * -1.2).toFixed(2)}px)`;
    };

    paint();
    if (!live) return;
    return joinLoop((dt) => {
      t += dt;
      paint();
    });
  }, [live, activeIndex]);

  return (
    <div
      aria-hidden="true"
      data-part="tray"
      className={
        "flex shrink-0 items-center gap-1 rounded-control bg-slot shadow-(--slot-shade) " +
        (compact ? "h-5 px-1" : "h-6 px-1.5")
      }
    >
      {Array.from({ length: count }).map((_, i) => {
        const done = i < activeIndex;
        const current = i === activeIndex;
        return (
          <span
            key={i}
            ref={current ? activeRef : undefined}
            className={
              "block rounded-[calc(var(--radius-control)-2px)] " +
              (compact ? "h-2.5 w-2.5 " : "h-3 w-3 ") +
              (done
                ? "bg-accent shadow-[var(--highlight),var(--block-lift)]"
                : current
                  ? "bg-accent shadow-[var(--highlight),var(--block-lift)]"
                  : "bg-surface-3 opacity-55")
            }
          />
        );
      })}
    </div>
  );
}

/* ---------- Mechanism 4: Calibrated Drafting Slots (Writing / Patching) ---------- */

function DraftMechanism({ live, compact }: { live: boolean; compact: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const bars = Array.from(root.querySelectorAll<HTMLElement>("[data-bar]"));
    let t = 0.85; /* Pre-roll to staggered drafting look */

    const paint = () => {
      const period = 2.1;
      const u = ((t / period) % 1 + 1) % 1;
      const caps = [0.92, 0.76, 0.58];
      bars.forEach((bar, i) => {
        const start = i * 0.2;
        const span = 0.42;
        let fill: number;
        if (u < start) {
          fill = 0.14;
        } else if (u < start + span) {
          fill = 0.14 + easeInOutSine((u - start) / span) * (caps[i]! - 0.14);
        } else if (u < 0.86) {
          fill = caps[i]!;
        } else {
          const reset = easeInOutSine((u - 0.86) / 0.14);
          fill = caps[i]! * (1 - reset) + 0.14 * reset;
        }
        bar.style.transform = `scaleX(${fill.toFixed(3)})`;
      });
    };

    paint();
    if (!live) return;
    return joinLoop((dt) => {
      t += dt;
      paint();
    });
  }, [live]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-part="tray"
      className={
        "grid shrink-0 content-center gap-1 rounded-control bg-slot shadow-(--slot-shade) " +
        (compact ? "h-5 w-11 px-1" : "h-7 w-14 px-1.5")
      }
    >
      {[0, 1, 2].map((i) => (
        <span key={i} className="block h-[3px] w-full overflow-hidden rounded-pill bg-surface-3">
          <span
            data-bar=""
            className={
              "block h-full w-full origin-left rounded-pill " +
              (i === 0 ? "bg-accent" : "bg-fg")
            }
          />
        </span>
      ))}
    </div>
  );
}

/* ---------- Public PressLoader Component ---------- */

/** Press's tactile warm-stone agentic loader: weighted stone keys, carriage slot, step detents or calibrated drafting slots. */
export function PressLoader({
  variant: variantProp,
  phase = "thinking",
  label: labelProp,
  detail,
  step,
  steps,
  seconds,
  size = "md",
  paused = false,
  className = "",
}: PressLoaderProps) {
  const { reduced } = useMotionDial();
  const hostRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      setOnScreen(entries.some((e) => e.isIntersecting));
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const meta = PRESS_PHASE_META[phase];
  const variant = variantProp ?? meta.variant;
  const label = labelProp ?? meta.label;
  const live = !paused && !reduced && onScreen;
  const compact = size === "sm";

  const mechanism =
    variant === "keys" ? (
      <KeysMechanism live={live} compact={compact} />
    ) : variant === "carriage" ? (
      <CarriageMechanism live={live} compact={compact} />
    ) : variant === "steps" ? (
      <StepsMechanism live={live} compact={compact} step={step} steps={steps} />
    ) : (
      <DraftMechanism live={live} compact={compact} />
    );

  const stepMeta =
    typeof step === "number" && typeof steps === "number" && steps > 0
      ? `${Math.min(steps, Math.max(1, step))} of ${steps}`
      : null;

  if (compact) {
    return (
      <div
        ref={hostRef}
        role="status"
        aria-live="polite"
        data-part="tray"
        className={
          "inline-flex min-w-0 max-w-full items-center gap-2.5 rounded-control bg-tray px-2.5 py-1.5 text-fg shadow-(--tray-shade) " +
          className
        }
      >
        {mechanism}
        <span className="min-w-0 flex-1 truncate text-caption font-title text-fg">{label}</span>
        {stepMeta && (
          <span className="shrink-0 text-caption tabular-nums text-fg-subtle">{stepMeta}</span>
        )}
        {typeof seconds === "number" && (
          <span aria-hidden="true" className="shrink-0 font-mono text-caption tabular-nums text-fg-subtle">
            {formatSec(seconds)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      role="status"
      aria-live="polite"
      data-part="tray"
      className={
        "flex min-w-0 items-center justify-between gap-3.5 rounded-surface bg-tray px-4 py-3 text-fg shadow-(--tray-shade) " +
        className
      }
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        {mechanism}
        <div className="grid min-w-0 flex-1 gap-0.5">
          <span className="truncate text-small font-title text-fg">{label}</span>
          {detail && <span className="truncate text-caption text-fg-muted">{detail}</span>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {stepMeta && (
          <span className="rounded-control bg-block px-2 py-0.5 text-caption font-title tabular-nums text-fg shadow-[var(--highlight),var(--block-lift)]">
            {stepMeta}
          </span>
        )}
        {typeof seconds === "number" && (
          <span aria-hidden="true" className="font-mono text-caption tabular-nums text-fg-subtle">
            {formatSec(seconds)}
          </span>
        )}
        <span className="sr-only">{paused ? "Paused" : "Working"}</span>
      </div>
    </div>
  );
}
