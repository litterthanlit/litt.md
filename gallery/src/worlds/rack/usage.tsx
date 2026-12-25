/**
 * Usage, the Rack body: two months as two rows of clips on one scale, one clip for each model, so what grew can be seen
 * without reading a number. This month is the tall row and last month the thin, pale one.
 *
 * - The key names every clip beside its mark, in the order the clips stand, so colour is never the only way to tell
 *   them apart.
 * - Nothing grows or fades in (Rack: things are there on the frame).
 */
import { useId } from "react";
import { RollingNumber } from "@/components/stat";
import type { UsageBodyProps } from "@/blocks/usage";

const CLIPS = [
  { full: "bg-data-violet-tint shadow-[inset_0_0_0_1px_var(--data-violet)]", pale: "bg-[color-mix(in_oklab,var(--data-violet-tint)_38%,var(--surface-1))] shadow-[inset_0_0_0_1px_var(--data-violet)]" },
  { full: "bg-data-blue-tint shadow-[inset_0_0_0_1px_var(--data-blue)]", pale: "bg-[color-mix(in_oklab,var(--data-blue-tint)_38%,var(--surface-1))] shadow-[inset_0_0_0_1px_var(--data-blue)]" },
  { full: "bg-data-teal-tint shadow-[inset_0_0_0_1px_var(--data-teal)]", pale: "bg-[color-mix(in_oklab,var(--data-teal-tint)_38%,var(--surface-1))] shadow-[inset_0_0_0_1px_var(--data-teal)]" },
];

const dollars = (n: number) => `$${n.toLocaleString("en-US")}`;

export function UsageRackBody({ spend, compared, rack }: UsageBodyProps) {
  const id = useId();
  const { models = [], facts = [] } = rack ?? {};
  const before = models.reduce((sum, m) => sum + m.before, 0);
  const scale = Math.max(spend, before, 1);
  const row = (values: number[], tone: "full" | "pale", height: string) => (
    <div aria-hidden="true" className={"flex gap-px " + height} style={{ width: `${(values.reduce((a, b) => a + b, 0) / scale) * 100}%` }}>
      {values.map((v, i) => (
        <span key={i} className={"min-w-0.5 basis-0 forced-colors:border " + CLIPS[i % CLIPS.length]![tone]} style={{ flexGrow: v }} />
      ))}
    </div>
  );
  return (
    <section data-body="rack" aria-labelledby={id} className="@container w-full max-w-md min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] rounded-surface border border-line-strong bg-surface-1 p-[min(1.25rem,9cqi)] text-fg">
        <p id={id} className="text-small text-fg-subtle">
          Spend this month
        </p>
        <p className="text-figure text-[length:min(2rem,23cqi)]! tabular-nums text-fg">
          <RollingNumber value={spend} locale="en-US" format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />
        </p>
        <p className="text-small text-fg-subtle">{compared}</p>

        <div className="mt-4 grid gap-1 text-small text-fg-subtle">
          <span>This month</span>
          {row(models.map((m) => m.spend), "full", "h-8")}
          <span className="mt-1.5">Last month</span>
          {row(models.map((m) => m.before), "pale", "h-4")}
        </div>
        <ul role="list" className="m-0 mt-3 mb-5 grid list-none gap-1.5 p-0 text-small">
          {models.map((m, i) => (
            <li key={m.name} className="flex flex-wrap items-center justify-between gap-x-4">
              <span className="flex min-w-0 items-center gap-2 text-fg-subtle">
                <span aria-hidden="true" className={"size-2.5 shrink-0 forced-colors:border " + CLIPS[i % CLIPS.length]!.full} />
                <span className="min-w-0">{m.name}</span>
              </span>
              <span className="shrink-0 tabular-nums text-fg">
                {dollars(m.spend)}
                <span className="sr-only">, last month {dollars(m.before)}</span>
              </span>
            </li>
          ))}
        </ul>

        <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,3.5rem),1fr))] gap-x-4 gap-y-3 border-t border-line pt-4">
          {facts.map((f) => (
            <div key={f.label} className="grid min-w-0 content-start gap-0.5">
              <dt className="text-small text-fg-subtle">{f.label}</dt>
              <dd className="m-0 break-words text-body font-title text-fg">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** The allowance's bar: Slider's square bar with an ink end, and the danger mark once the limit is near. */
export const allowanceRackRail = {
  track: "h-2 overflow-hidden bg-slot shadow-[inset_0_0_0_1px_rgba(0,0,0,0.3)] forced-colors:border",
  fill: "block h-full bg-slot-fill bg-[linear-gradient(to_left,var(--fg)_2px,transparent_2px)] forced-colors:bg-[CanvasText]",
  near: "block h-full bg-danger-mark bg-[linear-gradient(to_left,var(--fg)_2px,transparent_2px)] forced-colors:bg-[CanvasText]",
};
