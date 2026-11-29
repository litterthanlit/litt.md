/**
 * AgentUsage, a Flat part (skills/litt-md/taste/litt-principles.md, Flat): an agent's quota, token usage and category
 * breakdown on one white paper.
 *
 * - Ground, then paper, then part: one white paper (.litt-paper, rounded-surface, no outline and nothing cast).
 * - One standing figure: percentage used rolling cleanly via RollingNumber, paired with a quiet reset line.
 * - One crisp 10px pill bar (inset(... round 999px) like VuMeter and Poll, so caps stay true semicircles at every share)
 *   in full Flat ink (turning danger only when at or above 90%).
 * - Optional period switch (Segmented size="sm", e.g. Today / Week) and 2–4 quiet category lines underneath.
 * - Reduced motion updates figures and bar width immediately with no spring.
 */
import { useId, useState } from "react";
import { motion } from "motion/react";
import { RollingNumber } from "@/components/rolling-number";
import { Segmented } from "@/components/segmented";
import { useMotionDial, useTransition } from "@/motion";

export type UsageBreakdownItem = {
  /** Category or model name, e.g. "Coding", "Search", "Review". */
  label: string;
  /** Formatted amount shown on the right, e.g. "348k" or "$4.20". */
  amount: string;
  /** Share of the window (0 to 100), shown quietly beside the amount. */
  share?: number;
};

export type UsageWindow = {
  /** Stable id for the Segmented option, e.g. "today" or "week". */
  id: string;
  /** Short tab label, e.g. "Today" or "This week". */
  label: string;
  /** Percentage of allowance used (0 to 100). */
  usedPct: number;
  /** Total tokens or requests used in this window, e.g. "612k of 900k tokens". */
  summary: string;
  /** Quiet reset note, e.g. "Resets in 2h 14m" or "Resets Mon 00:00". */
  reset?: string;
  /** Category or model breakdown lines. */
  items: UsageBreakdownItem[];
};

export type AgentUsageProps = {
  /** Card title, e.g. "Usage". */
  title?: string;
  /** One or more usage windows (two or three show the Segmented switcher). */
  windows: UsageWindow[];
  /** Controlled active window id. Pair with `onWindowChange`. */
  windowId?: string;
  /** Initial window id when uncontrolled. Defaults to the first window. */
  defaultWindowId?: string;
  /** Fires when the person switches windows. */
  onWindowChange?: (id: string) => void;
  /** Compact rail layout: inline rolling percentage, 8px ink pill bar, and one summary/reset line without the breakdown list. */
  compact?: boolean;
  className?: string;
};

/** Flat's agent usage card: one white paper, rolling allowance figure, one ink pill bar, and quiet breakdown lines. */
export function AgentUsage({
  title = "Usage",
  windows,
  windowId: controlledId,
  defaultWindowId,
  onWindowChange,
  compact = false,
  className = "",
}: AgentUsageProps) {
  const { reduced } = useMotionDial();
  const spring = useTransition("expressive");
  const titleId = useId();
  const [live, setLive] = useState("");

  const [ownId, setOwnId] = useState(() => defaultWindowId ?? windows[0]?.id ?? "");
  const activeId = controlledId ?? ownId;
  const shown = windows.find((w) => w.id === activeId) ?? windows[0];

  if (!shown) return null;

  const pct = Math.max(0, Math.min(100, Math.round(shown.usedPct)));
  const nearLimit = pct >= 90;
  const barFrac = Math.max(0.02, pct / 100);

  const pickWindow = (next: string) => {
    if (controlledId === undefined) setOwnId(next);
    onWindowChange?.(next);
    const target = windows.find((w) => w.id === next);
    if (target) setLive(`${target.label}: ${Math.round(target.usedPct)}% used, ${target.summary}`);
  };

  return (
    <div className={"@container w-full max-w-sm min-w-0 " + className}>
      <section
        aria-labelledby={titleId}
        data-part="paper"
        className={
          "litt-paper grid grid-cols-1 rounded-surface bg-surface-1 text-fg forced-colors:border " +
          (compact ? "gap-2.5 p-4" : "gap-4 p-5 in-[.flat-stage]:gap-2.5 in-[.flat-stage]:p-4")
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-baseline gap-2">
            <p id={titleId} className="text-body font-label text-fg">
              {title}
            </p>
            {compact && (
              <span className={"inline-flex items-center text-small font-label tabular-nums " + (nearLimit ? "text-danger" : "text-fg-muted")}>
                <RollingNumber value={pct} />
                <span>%</span>
              </span>
            )}
          </div>
          {windows.length > 1 && (
            <Segmented
              legend="Usage period"
              size="sm"
              value={shown.id}
              onValueChange={pickWindow}
              options={windows.map((w) => ({ value: w.id, label: w.label }))}
            />
          )}
        </div>

        <div className={"grid grid-cols-1 " + (compact ? "gap-2" : "gap-2 in-[.flat-stage]:gap-1.5")}>
          {!compact && (
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="flex items-baseline gap-1.5">
                <span className={"inline-flex items-center text-figure-lg leading-none tabular-nums " + (nearLimit ? "text-danger" : "text-fg")}>
                  <RollingNumber value={pct} />
                  <span>%</span>
                </span>
                <span className="text-small text-fg-muted">used</span>
              </p>
              {shown.reset && <span className="text-caption font-normal tabular-nums text-fg-muted">{shown.reset}</span>}
            </div>
          )}

          <div
            role="progressbar"
            aria-label={`${title}, ${shown.label}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`${pct}% used, ${shown.summary}`}
            className={"relative w-full overflow-hidden rounded-pill bg-block " + (compact ? "h-2" : "h-2.5")}
          >
            <motion.span
              aria-hidden="true"
              initial={reduced ? false : { clipPath: "inset(0 100% 0 0 round 999px)" }}
              animate={{ clipPath: `inset(0 ${((1 - barFrac) * 100).toFixed(2)}% 0 0 round 999px)` }}
              transition={spring}
              className={"block size-full transition-colors duration-(--dur-instant) ease-litt " + (nearLimit ? "bg-danger" : "bg-fg")}
            />
          </div>

          {compact ? (
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-caption font-normal tabular-nums text-fg-muted">
              <span className="min-w-0 truncate">{shown.summary}</span>
              {shown.reset && <span className="shrink-0">{shown.reset}</span>}
            </div>
          ) : (
            <p className="text-caption font-normal tabular-nums text-fg-muted">{shown.summary}</p>
          )}
        </div>

        {!compact && shown.items.length > 0 && (
          <ul className="grid gap-2 pt-0.5 text-small in-[.flat-stage]:gap-1.5">
            {shown.items.map((item) => (
              <li key={item.label} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-fg">{item.label}</span>
                <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                  <span className="font-label text-fg">{item.amount}</span>
                  {item.share !== undefined && <span className="w-8 text-right text-caption font-normal text-fg-muted">{item.share}%</span>}
                </span>
              </li>
            ))}
          </ul>
        )}

        <p role="status" aria-live="polite" className="sr-only">
          {live}
        </p>
      </section>
    </div>
  );
}
