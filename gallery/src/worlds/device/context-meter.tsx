/**
 * ContextMeter, the Device body: a frameless context-window instrument. A recessed smoked-LCD bar of 24 monochrome
 * segments in a concentric 4px-inset aluminium well shows the live total fill, an 85% high-water mark and the
 * selected source highlighted in cobalt (`bg-select`) right on the glass.
 *
 * - The sources are a keyboard-navigable listbox (one tab stop): choosing one lights its share of the meter and says
 *   its tokens (`notch` detent). The percent is the standing tabular figure in the header.
 * - Compact is one hardware key (`key-down` detent) in the footer, shown when `onCompact` is passed.
 * - Colour rule: monochrome glass and hairlines, cobalt strictly on the selected source, signal red strictly in the
 *   ceiling lamp and the segments past 85%. Zero data hues, zero motion on load (R4).
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";
import type { ContextMeterBodyProps } from "@/components/context-meter";

const SEGMENTS = 24;

const MICRO_KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "matter-press " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:translate-y-(--press-sink) " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border";

/** Device: the smoked-LCD instrument with a listbox of its sources and one Compact key. */
export function ContextMeterDeviceBody({ title, sources, limit, used, share, nearly, onCompact, className }: ContextMeterBodyProps) {
  const uid = useId();
  const { play } = useSound();
  const [selected, setSelected] = useState<string>(sources[2]?.name ?? sources[0]?.name ?? "");
  const [live, setLive] = useState("");

  const totalK = used / 1000;
  const limitK = limit / 1000;
  const freeK = Math.max(0, limitK - totalK);
  const pct = share;
  const high = pct >= 85 || nearly;

  const activeIdx = Math.max(0, sources.findIndex((b) => b.name === selected));
  const active = sources[activeIdx] ?? sources[0];

  /* Compute start/end segment indices for the active source so it highlights directly on the LCD meter. */
  let beforeActiveK = 0;
  for (let i = 0; i < activeIdx; i++) beforeActiveK += sources[i]!.tokens / 1000;
  const activeK = (active?.tokens ?? 0) / 1000;
  const filledSegments = Math.min(SEGMENTS, Math.round((totalK / Math.max(1, limitK)) * SEGMENTS));
  const activeStartSeg = Math.floor((beforeActiveK / Math.max(1, limitK)) * SEGMENTS);
  const activeEndSeg = Math.min(
    filledSegments,
    Math.max(activeStartSeg + (activeK > 0 ? 1 : 0), Math.round(((beforeActiveK + activeK) / Math.max(1, limitK)) * SEGMENTS)),
  );

  function selectIdx(nextIdx: number) {
    if (sources.length === 0) return;
    const clamped = Math.min(sources.length - 1, Math.max(0, nextIdx));
    const item = sources[clamped]!;
    setSelected(item.name);
    play("notch");
    setLive(`${item.name}: ${(item.tokens / 1000).toFixed(1)}k tokens.`);
  }

  function compactNow() {
    play("key-down");
    onCompact?.();
    setLive("Compacting the context.");
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (sources.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIdx((activeIdx + 1) % sources.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIdx((activeIdx - 1 + sources.length) % sources.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(sources.length - 1);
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
        aria-label="Context sources"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={active ? `${uid}-b-${activeIdx}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
      >
        {sources.map((bucket, idx) => {
          const selectedRow = bucket.name === active?.name;
          const part = Math.round((bucket.tokens / Math.max(1, limit)) * 100);
          return (
            <div
              key={bucket.name}
              id={`${uid}-b-${idx}`}
              role="option"
              aria-selected={selectedRow}
              onClick={() => selectIdx(idx)}
              className={
                "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "matter-press " +
                (selectedRow
                  ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]"
                  : "text-fg hover:bg-surface-2")
              }
            >
              <span className={"min-w-0 truncate text-small " + (selectedRow ? "font-title text-select-ink" : "text-fg")}>
                {bucket.name}
              </span>
              <span className={"shrink-0 text-caption tabular-nums " + (selectedRow ? "text-select-ink" : "text-fg-subtle")}>
                {(bucket.tokens / 1000).toFixed(1)}k · {part}%
              </span>
            </div>
          );
        })}
      </div>

      {onCompact && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
          <span className="truncate text-caption text-fg-subtle">Reclaim headroom</span>
          <div className="flex items-center gap-1.5">
            <button type="button" data-part="key" onClick={compactNow} className={MICRO_KEY}>
              Compact
            </button>
          </div>
        </div>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
