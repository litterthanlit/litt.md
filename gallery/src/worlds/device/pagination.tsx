/**
 * Pagination, the Device body (proposals/worlds.md, Bodies; material.md, 8): a readout and a row of keys.
 *
 * - The range is three figures in seven segments (Seven-segment) straight on the body, the first row, the last and the
 *   total, with TO and OF engraved between them (matter-legend). The figures are aria-hidden; the range in words stays in
 *   the polite live region as hidden text, and each figure takes the width of the total's digits so the row never
 *   resizes as the page changes.
 * - The keys: Previous and Next are step keys (--block on --key-lift, 2px skirts), their words engraved. A disabled
 *   step key lies flat (--surface-2, a hairline, --fg-disabled).
 * - Motion: nothing glides. A key takes Device's press: it drops a step and comes back in two.
 * - Forced colors gives the keys real borders.
 */
import { SevenSegment } from "@/components/seven-segment";
import type { PaginationBodyProps, PaginationEnd } from "@/components/pagination";

/* A key's corners: the control's less 4px, never under 2px. */
const KEY_RADIUS = "rounded-[max(calc(var(--radius-control)-4px),min(calc(var(--radius-control)-2px),2px))]";
const KEY =
  "matter-target relative grid h-8 shrink-0 cursor-pointer select-none place-items-center " + KEY_RADIUS + " [-webkit-tap-highlight-color:transparent] " +
  "enabled:bg-block enabled:text-fg enabled:shadow-(--key-lift) enabled:forced-colors:border " +
  "enabled:hover:bg-(--block-hover) enabled:active:shadow-(--block-press) enabled:active:translate-y-(--press-sink) " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-[inset_0_0_0_1px_var(--line)] disabled:forced-colors:border " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

function Step({ end, word }: { end: PaginationEnd; word: string }) {
  return (
    <button
      ref={end.ref}
      type="button"
      disabled={end.disabled}
      onClick={end.onClick}
      className={KEY + " px-3 text-caption font-title matter-legend pointer-coarse:h-9"}
    >
      <span className="matter-trim">{word}</span>
    </button>
  );
}

/** One figure in seven segments, as wide as the total's digits. */
function Figure({ value, digits }: { value: number; digits: number }) {
  return <SevenSegment value={value} digits={digits} className="[font-size:calc(var(--type-caption-size)*0.61)]" />;
}

/** Device, the machine: the range in segments on the body, then Previous and Next as step keys. */
export function PaginationDeviceBody({ label, className, range, first, last, total, previous, next }: PaginationBodyProps) {
  const digits = String(total).length;
  return (
    <nav data-body="device" aria-label={label} className={"@container " + className}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" aria-atomic="true" className="m-0">
          <span className="sr-only">{range}</span>
          <span aria-hidden="true" className="flex items-center gap-1 text-fg-subtle">
            <Figure value={first} digits={digits} />
            <span className="px-1 text-caption matter-legend">to</span>
            <Figure value={last} digits={digits} />
            <span className="px-1 text-caption matter-legend">of</span>
            <Figure value={total} digits={digits} />
          </span>
        </p>
        <ul className="flex items-center gap-2">
          <li>
            <Step end={previous} word="Previous" />
          </li>
          <li>
            <Step end={next} word="Next" />
          </li>
        </ul>
      </div>
    </nav>
  );
}
