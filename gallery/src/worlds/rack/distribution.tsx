/**
 * Distribution, the Rack body: the shares as clips in the rack's own track colours, side by side in one tall bar, with a
 * square key in the same clip before each name. Five colours are easy to match to five names; five greys are not.
 * The legend is the text a screen reader hears, so colour is never the only way to tell a part.
 */
import type { DistributionBodyProps } from "@/components/distribution";

const CLIPS = [
  "bg-data-blue-tint shadow-[inset_0_0_0_1px_var(--data-blue)]",
  "bg-data-violet-tint shadow-[inset_0_0_0_1px_var(--data-violet)]",
  "bg-data-rose-tint shadow-[inset_0_0_0_1px_var(--data-rose)]",
  "bg-data-amber-tint shadow-[inset_0_0_0_1px_var(--data-amber)]",
];
const REST = "bg-slot shadow-[inset_0_0_0_1px_var(--line-control)]";

export function DistributionRackBody({ labelId, label, parts, other, format, className }: DistributionBodyProps) {
  const top = parts[0]!;
  const clip = (name: string, i: number) => (name === other ? REST : CLIPS[i % CLIPS.length]!);
  return (
    <div role="group" aria-labelledby={labelId} data-body="rack" className={"grid min-w-0 gap-3 " + className}>
      <div className="grid gap-1">
        <span id={labelId} className="text-small text-fg-subtle">
          {label}
        </span>
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <span className="whitespace-nowrap text-figure-lg tabular-nums text-fg">{format(top.value)}</span>
          <span className="min-w-0 text-body text-fg [overflow-wrap:anywhere]">{top.name}</span>
        </p>
      </div>
      <div aria-hidden="true" className="flex h-6 gap-px">
        {parts.map((p, i) => (
          <span key={p.name} className={"min-w-1 basis-0 forced-colors:border " + clip(p.name, i)} style={{ flexGrow: p.value }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-small text-fg-subtle">
        {parts.map((p, i) => (
          <li key={p.name} className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className={"size-2.5 shrink-0 forced-colors:border " + clip(p.name, i)} />
            <span className="min-w-0 truncate">{p.name}</span>
            <span className="tabular-nums text-fg">{format(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
