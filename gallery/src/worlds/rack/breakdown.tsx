/**
 * Breakdown, the Rack body: the whole is a row of clips in the track colours, and each part has a square bar under its
 * name, filled with the same clip. Free space is the empty slot. Every clip is named beside its bar or its key, so
 * colour is never the only way to tell a part.
 */
import type { BreakdownBodyProps, BreakdownHue } from "@/components/breakdown";

const CLIPS: Record<BreakdownHue, string> = {
  blue: "bg-data-blue-tint shadow-[inset_0_0_0_1px_var(--data-blue)]",
  amber: "bg-data-amber-tint shadow-[inset_0_0_0_1px_var(--data-amber)]",
  teal: "bg-data-teal-tint shadow-[inset_0_0_0_1px_var(--data-teal)]",
  violet: "bg-data-violet-tint shadow-[inset_0_0_0_1px_var(--data-violet)]",
  rose: "bg-data-rose-tint shadow-[inset_0_0_0_1px_var(--data-rose)]",
  sky: "bg-data-sky-tint shadow-[inset_0_0_0_1px_var(--data-sky)]",
  bubblegum: "bg-data-bubblegum-tint shadow-[inset_0_0_0_1px_var(--data-bubblegum)]",
  sun: "bg-data-sun-tint shadow-[inset_0_0_0_1px_var(--data-sun)]",
};
/** The folded part, and the empty slot. */
const REST = "bg-slot shadow-[inset_0_0_0_1px_var(--line-control)]";
const EMPTY = "bg-slot shadow-[inset_0_0_0_1px_rgba(0,0,0,0.3)]";
const look = (hue: BreakdownHue | null) => (hue ? CLIPS[hue] : REST);

export function BreakdownRackBody({ id, label, parts, free, whole, reading, summary, layout, share, percent, withUnit, format, className }: BreakdownBodyProps) {
  return (
    <div data-body="rack" className={"grid grid-cols-1 content-start " + (layout === "legend" ? "gap-4 " : "gap-6 ") + className}>
      <div className="grid grid-cols-1 gap-2">
        <div aria-hidden="true" className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 truncate text-small text-fg">{label}</span>
          <span className="shrink-0 whitespace-nowrap text-small tabular-nums text-fg-subtle">{reading}</span>
        </div>
        <div role="img" aria-label={summary} className="flex h-6 gap-px">
          {parts
            .filter((p) => p.value > 0)
            .map((p, i) => (
              <span key={`${i}-${p.label}`} className={"min-w-1 basis-0 forced-colors:border " + look(p.hue)} style={{ flexGrow: p.value }} />
            ))}
          {(free > 0 || parts.every((p) => p.value <= 0)) && <span className={"basis-0 forced-colors:border " + EMPTY} style={{ flexGrow: free || 1 }} />}
        </div>
      </div>
      {layout === "legend" ? (
        <ul role="list" aria-label={label} className="m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0">
          {parts.map((p, i) => (
            <li key={`${i}-${p.label}`} className="flex max-w-full min-w-0 items-center gap-2 text-small">
              <span aria-hidden="true" className={"size-2.5 shrink-0 forced-colors:border " + look(p.hue)} />
              <span className="min-w-0 truncate text-fg">
                {p.label}
                <span className="sr-only">, </span>
              </span>
              <span className="shrink-0 whitespace-nowrap tabular-nums text-fg-subtle">{format(p.value)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <ul role="list" aria-label={label} className="m-0 grid list-none grid-cols-1 gap-6 p-0">
          {parts.map((p, i) => (
            <li key={`${i}-${p.label}`} className="grid grid-cols-1 gap-2">
              <div aria-hidden="true" className="flex items-baseline justify-between gap-4">
                <span id={`${id}-${i}`} className="min-w-0 truncate text-small text-fg">
                  {p.label}
                </span>
                <span className="shrink-0 whitespace-nowrap text-small tabular-nums text-fg-subtle">
                  {format(p.value)}
                  <span className="ml-2 inline-block min-w-[4ch] text-right">{percent(share(p.value))}</span>
                </span>
              </div>
              <div
                role="meter"
                aria-labelledby={`${id}-${i}`}
                aria-valuemin={0}
                aria-valuemax={whole}
                aria-valuenow={p.value}
                aria-valuetext={`${withUnit(p.value)}, ${percent(share(p.value))}`}
                className={"h-2 " + EMPTY}
              >
                {p.value > 0 && <div className={"h-full min-w-1 forced-colors:border " + look(p.hue)} style={{ width: `${share(p.value) * 100}%` }} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
