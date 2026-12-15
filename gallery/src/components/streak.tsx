/**
 * Streak, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): how long a run has lasted (issues sent, days
 * read) on one white paper. The track is the state.
 *
 * - A muted label with the status as a word on the right ("Active"), then one figure (text-figure) with its unit beside
 *   it in the muted ink. Never a dot, a bubble or a check.
 * - One track of equal segments, one per week or day, 8px tall with 3px gaps and rounded outer ends: done slots are the
 *   ink, a missed one stays grey, and the open current slot is Depth blue at low opacity (full blue once logged). Each
 *   slot's label sits under its segment, the current one in the ink and semibold.
 * - Every segment is a native button (44px target). The current one toggles (aria-pressed); the others inspect
 *   (hover, focus or press reads a slot's detail in the status line). The footer repeats the action as a plain ink
 *   button beside a muted status line.
 * - Logging announces the new streak in a polite live region. Forced colors keeps real borders.
 */
import { useId, useState, type ReactNode } from "react";

/** One entry in a Streak cadence (a day, an issue, or a week). */
export type StreakSlot = {
  /** Short label printed under the pill capsule, such as "W1" or "Fri". */
  label: string;
  /** Whether this slot is complete. */
  done: boolean;
  /** Optional plain-language detail shown on hover or focus, such as "Issue 12 sent". */
  detail?: string;
  /** Marks this slot as the interactive current slot that the reader can toggle. */
  current?: boolean;
};

export type StreakProps = {
  /** Heading for the cadence, such as "Friday letter" or "Reading streak". */
  label: ReactNode;
  /** Singular and plural unit after the standing figure, e.g. ["week", "weeks"]. */
  unit: [one: string, other: string];
  /** Ordered slots from oldest to newest. */
  slots: StreakSlot[];
  /** Controlled state of the current slot (overrides slot.done on the current slot). */
  checked?: boolean;
  /** Initial state of the current slot when uncontrolled. */
  defaultChecked?: boolean;
  /** Called when the reader toggles the current slot. Leave out for a read-only streak. */
  onToggle?: (done: boolean) => void;
  /** Optional action caption shown beside the current slot toggle, such as "Log this week". */
  actionLabel?: string;
  /** Optional status word beside the figure; defaults to "Active" when the streak is running. */
  statusLabel?: string;
  /** Extra classes on the root container. */
  className?: string;
};

/** How long a run has lasted: the count, its status in a word, and a pill for each day or week, the ink when done. */
export function Streak({
  label,
  unit,
  slots,
  checked,
  defaultChecked,
  onToggle,
  actionLabel = "Log today",
  statusLabel,
  className = "",
}: StreakProps) {
  const headingId = useId();
  const currentIdx = slots.findIndex((s) => s.current);
  const initialDone = currentIdx >= 0 ? (defaultChecked ?? slots[currentIdx]!.done) : false;
  const [innerDone, setInnerDone] = useState(initialDone);
  const [inspectIdx, setInspectIdx] = useState<number | null>(null);
  const [live, setLive] = useState("");

  const currentDone = checked !== undefined ? checked : innerDone;
  const resolved = slots.map((s, i) => (i === currentIdx ? { ...s, done: currentDone } : s));

  /* Count consecutive completed slots from the latest completed entry backward (including current if done, or up to current if open). */
  let count = 0;
  let end = resolved.length - 1;
  if (currentIdx === resolved.length - 1 && !currentDone) end = resolved.length - 2;
  for (let i = end; i >= 0; i--) {
    if (resolved[i]!.done) count++;
    else break;
  }

  const totalDone = resolved.filter((s) => s.done).length;
  const unitWord = count === 1 ? unit[0] : unit[1];
  const active = count > 0;
  const statusText = statusLabel ?? (active ? "Active" : "Paused");

  const toggleCurrent = () => {
    if (!onToggle && checked === undefined && currentIdx < 0) return;
    const next = !currentDone;
    if (checked === undefined) setInnerDone(next);
    onToggle?.(next);
    const nextCount = next ? count + 1 : Math.max(0, count - 1);
    const nextUnit = nextCount === 1 ? unit[0] : unit[1];
    setLive(next ? `Logged. ${nextCount} ${nextUnit} running.` : `Removed. ${nextCount} ${nextUnit} running.`);
  };

  const focusedSlot = inspectIdx !== null ? resolved[inspectIdx] : null;

  const statusLine = focusedSlot
    ? `${focusedSlot.label}${focusedSlot.detail ? ` · ${focusedSlot.detail}` : focusedSlot.done ? " · Done" : " · Open"}`
    : currentIdx >= 0
      ? currentDone
        ? `${resolved[currentIdx]!.label} · Done`
        : `${actionLabel} · Not done yet`
      : `${totalDone} of ${resolved.length} completed`;
  const canLog = currentIdx >= 0 && (onToggle !== undefined || checked === undefined);

  return (
    <div
      data-depth-part="streak"
      data-part="paper"
      data-active={active}
      className={"matter-paper grid w-full min-w-0 gap-4 rounded-surface bg-surface-1 p-5 forced-colors:border " + className}
    >
      <header className="grid gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <span id={headingId} data-part="lettering" className="text-small text-fg-muted">
            {label}
          </span>
          <span data-part="lettering" data-status className="text-small font-title text-fg">
            {statusText}
          </span>
        </div>
        <p className="flex items-baseline gap-2 text-fg">
          <span data-part="figure" className="text-figure tabular-nums">
            {count}
          </span>
          <span data-part="lettering" className="text-small text-fg-muted">
            {unitWord}
          </span>
        </p>
      </header>

      <div
        role="list"
        aria-labelledby={headingId}
        className="grid gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, resolved.length)}, minmax(0, 1fr))` }}
      >
        {resolved.map((slot, i) => {
          const isCurrent = i === currentIdx;
          const interactive = isCurrent && canLog;
          const state = slot.done ? "done" : isCurrent ? "open" : "missed";
          const label = interactive
            ? `${slot.label}: ${actionLabel}${slot.done ? ", done" : ", not yet"}`
            : `${slot.label}: ${slot.done ? "done" : isCurrent ? "open" : "missed"}${slot.detail ? `, ${slot.detail}` : ""}`;
          const inspect = {
            onPointerEnter: () => setInspectIdx(i),
            onPointerLeave: () => setInspectIdx((cur) => (cur === i ? null : cur)),
            onFocus: () => setInspectIdx(i),
            onBlur: () => setInspectIdx((cur) => (cur === i ? null : cur)),
          };
          return (
            <div key={slot.label + i} role="listitem" className="min-w-0">
              <button
                type="button"
                data-part="segment"
                data-state={state}
                data-current={isCurrent || undefined}
                {...(interactive ? { "aria-pressed": slot.done } : {})}
                aria-label={label}
                onClick={interactive ? toggleCurrent : () => setInspectIdx((cur) => (cur === i ? null : i))}
                {...inspect}
                className="matter-target relative grid min-h-11 w-full cursor-pointer content-center justify-items-center gap-1.5 py-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus motion-safe:active:opacity-70 [-webkit-tap-highlight-color:transparent]"
              >
                <span
                  aria-hidden="true"
                  data-bar
                  className={
                    "block h-2 w-full transition-[background-color,opacity] duration-(--dur-instant) ease-matter forced-colors:border forced-colors:border-[CanvasText] " +
                    (slot.done ? "bg-fg forced-colors:bg-[CanvasText]" : "bg-surface-3")
                  }
                />
                <span
                  aria-hidden="true"
                  data-part="lettering"
                  className={"text-caption tabular-nums " + (isCurrent ? "font-title text-fg" : "text-fg-muted")}
                >
                  {slot.label}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p data-part="lettering" className="min-h-5 min-w-0 text-small text-fg-muted">
          {statusLine}
        </p>
        {canLog && (
          <button
            type="button"
            data-part="action"
            onClick={toggleCurrent}
            className="matter-target relative min-h-11 shrink-0 cursor-pointer rounded-pill bg-fg px-4 text-small font-title text-canvas transition-[opacity,transform] duration-(--dur-instant) ease-matter hover:opacity-90 motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]"
          >
            {currentDone ? "Undo" : actionLabel}
          </button>
        )}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
