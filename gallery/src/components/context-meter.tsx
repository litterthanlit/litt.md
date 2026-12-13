/**
 * ContextMeter: a frameless Device context-window & token-budget hardware instrument.
 *
 * - Recessed smoked-LCD bar meter: 24 monochrome LCD segments nested inside a concentric 4px-inset aluminium well
 *   (`rounded-surface` 8px around `p-1` 4px and `rounded-control` 4px inside), showing live total fill, an 85%
 *   high-water threshold tick, and the selected bucket highlighted in cobalt (`bg-select`) right on the glass.
 * - Direct bucket control: keyboard-navigable bucket listbox (`gap-0`, zero dead space) lets the operator inspect
 *   what fills the window and compact heavy tool traces or history with one hardware key press (`notch` / `key-down`
 *   Web Audio detents), updating the standing tabular figure immediately.
 * - Colour rule: monochrome glass and hairlines, cobalt strictly on the active selected bucket and its meter share,
 *   signal red strictly in the ceiling lamp when usage reaches 85%+. Zero data hues, zero motion on load (R4).
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type ContextBucket = {
  /** Stable bucket identifier. */
  id: string;
  /** Human-readable bucket name in All Geist (e.g. "Workspace files"). */
  label: string;
  /** Current token count in thousands (e.g. 41.2 = 41.2k tokens). */
  tokensK: number;
  /** Whether the operator can compact this bucket to reclaim headroom. */
  compactable?: boolean;
};

export type ContextMeterProps = {
  /** Header title printed in All Geist. Defaults to "Context window". */
  title?: string;
  /** Maximum context capacity in thousands of tokens. Defaults to 128. */
  limitK?: number;
  /** Breakdown buckets contributing to total usage. */
  buckets?: ContextBucket[];
  /** Called whenever a bucket is compacted or restored. */
  onBucketsChange?: (buckets: ContextBucket[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_CONTEXT_BUCKETS: ContextBucket[] = [
  { id: "system", label: "System & rules", tokensK: 8.4, compactable: false },
  { id: "files", label: "Workspace files", tokensK: 41.2, compactable: false },
  { id: "tools", label: "Tool traces", tokensK: 34.6, compactable: true },
  { id: "history", label: "Turn history", tokensK: 16.8, compactable: true },
];

const SEGMENTS = 24;

const MICRO_KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

/** Frameless Device context-window instrument with a 24-segment smoked-LCD meter and interactive bucket compaction. */
export function ContextMeter({
  title = "Context window",
  limitK = 128,
  buckets: initialBuckets = DEFAULT_CONTEXT_BUCKETS,
  onBucketsChange,
  className = "",
}: ContextMeterProps) {
  const uid = useId();
  const { play } = useSound();

  const [buckets, setBuckets] = useState<ContextBucket[]>(initialBuckets);
  const [selectedId, setSelectedId] = useState<string>(initialBuckets[2]?.id ?? initialBuckets[0]?.id ?? "");
  const [compacted, setCompacted] = useState(false);
  const [live, setLive] = useState("");

  const totalK = buckets.reduce((sum, b) => sum + b.tokensK, 0);
  const freeK = Math.max(0, limitK - totalK);
  const pct = Math.min(100, Math.round((totalK / Math.max(1, limitK)) * 100));
  const high = pct >= 85;

  const activeIdx = Math.max(0, buckets.findIndex((b) => b.id === selectedId));
  const active = buckets[activeIdx] ?? buckets[0]!;

  /* Compute start/end segment indices for the active bucket so it highlights directly on the LCD meter. */
  let beforeActiveK = 0;
  for (let i = 0; i < activeIdx; i++) beforeActiveK += buckets[i]!.tokensK;
  const filledSegments = Math.min(SEGMENTS, Math.round((totalK / Math.max(1, limitK)) * SEGMENTS));
  const activeStartSeg = Math.floor((beforeActiveK / Math.max(1, limitK)) * SEGMENTS);
  const activeEndSeg = Math.min(
    filledSegments,
    Math.max(activeStartSeg + (active.tokensK > 0 ? 1 : 0), Math.round(((beforeActiveK + active.tokensK) / Math.max(1, limitK)) * SEGMENTS)),
  );

  function selectIdx(nextIdx: number) {
    if (buckets.length === 0) return;
    const clamped = Math.min(buckets.length - 1, Math.max(0, nextIdx));
    const item = buckets[clamped]!;
    setSelectedId(item.id);
    play("notch");
    setLive(`${item.label}: ${item.tokensK.toFixed(1)}k tokens.`);
  }

  function compactNow() {
    play("key-down");
    const next = buckets.map((b) => (b.compactable ? { ...b, tokensK: Math.max(2.4, Number((b.tokensK * 0.35).toFixed(1))) } : b));
    const nextTotal = next.reduce((sum, b) => sum + b.tokensK, 0);
    setBuckets(next);
    setCompacted(true);
    onBucketsChange?.(next);
    setLive(`Compacted traces and history to ${nextTotal.toFixed(1)}k of ${limitK}k tokens.`);
  }

  function restoreNow() {
    play("key-up");
    setBuckets(initialBuckets);
    setCompacted(false);
    onBucketsChange?.(initialBuckets);
    setLive(`Restored context breakdown to ${initialBuckets.reduce((s, b) => s + b.tokensK, 0).toFixed(1)}k tokens.`);
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (buckets.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIdx((activeIdx + 1) % buckets.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIdx((activeIdx - 1 + buckets.length) % buckets.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(buckets.length - 1);
    }
  }

  return (
    <div data-body="device" className={"grid w-full max-w-md min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar: title + standing tabular figure */}
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            data-part="light"
            className={
              "inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " +
              (high ? "bg-signal" : "bg-lamp-on")
            }
          />
          <span id={`${uid}-title`} className="text-small font-title text-fg">
            {title}
          </span>
        </div>
        <div className="flex items-baseline gap-1 tabular-nums">
          <span className="text-h3 font-title text-fg">{totalK.toFixed(1)}k</span>
          <span className="text-caption text-fg-subtle">/ {limitK}k</span>
        </div>
      </div>

      {/* Recessed 4px-inset well holding 24-segment smoked-LCD meter */}
      <div
        data-part="well"
        className="rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
      >
        <div
          data-part="lcd"
          className="grid gap-2 rounded-control bg-field p-2.5 text-field-ink shadow-(--lcd-edge)"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <div className="flex items-center justify-between gap-2 text-caption tabular-nums">
            <span className="truncate font-title text-field-ink">
              {pct}% used{high ? " · High" : ""}
            </span>
            <span className="shrink-0 font-mono text-lcd-dim">{freeK.toFixed(1)}k free</span>
          </div>

          <div
            role="meter"
            aria-label={title}
            aria-valuemin={0}
            aria-valuemax={limitK}
            aria-valuenow={Math.round(totalK)}
            aria-valuetext={`${totalK.toFixed(1)}k of ${limitK}k tokens (${pct}%)`}
            className="grid grid-cols-24 gap-0.5"
          >
            {Array.from({ length: SEGMENTS }, (_, i) => {
              const lit = i < filledSegments;
              const inActive = lit && i >= activeStartSeg && i < activeEndSeg;
              const overWarn = lit && i >= Math.floor(SEGMENTS * 0.85);
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className="block h-5 rounded-none"
                  style={{
                    backgroundColor: inActive
                      ? "var(--select)"
                      : overWarn
                        ? "var(--signal)"
                        : lit
                          ? "var(--field-ink)"
                          : "color-mix(in oklab, var(--field-ink) 14%, transparent)",
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive bucket listbox (zero dead space) */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Context buckets"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={active ? `${uid}-b-${active.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {buckets.map((bucket, idx) => {
          const selected = bucket.id === active?.id;
          const share = Math.round((bucket.tokensK / Math.max(1, limitK)) * 100);
          return (
            <div
              key={bucket.id}
              id={`${uid}-b-${bucket.id}`}
              role="option"
              aria-selected={selected}
              onClick={() => selectIdx(idx)}
              className={
                "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "transition-colors duration-(--dur-instant) ease-matter " +
                (selected
                  ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-fg hover:bg-surface-2")
              }
            >
              <span className={"min-w-0 truncate text-small " + (selected ? "font-title text-select-ink" : "text-fg")}>
                {bucket.label}
              </span>
              <span className={"shrink-0 text-caption tabular-nums " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                {bucket.tokensK.toFixed(1)}k · {share}%
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer hairline: Compact / Restore hardware keys */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
        <span className="truncate text-caption text-fg-subtle">
          {compacted ? "Traces compacted · headroom reclaimed" : "Compactable: traces & history"}
        </span>
        <div className="flex items-center gap-1.5">
          {!compacted ? (
            <button type="button" data-part="key" onClick={compactNow} className={MICRO_KEY}>
              Compact
            </button>
          ) : (
            <button type="button" data-part="key" onClick={restoreNow} className={MICRO_KEY}>
              Restore
            </button>
          )}
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
