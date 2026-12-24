/**
 * Usage, the Matte body: the money, how it compares, and what it went on. Allowance is the same card for a limit: what is
 * left, when it is full again, and what used the rest.
 *
 * - One big figure on white paper over the low bar in colour (SplitBar, worlds/matte/context-meter.tsx). Point at a part or
 *   its name, touch it, or arrow to it, and the figure becomes that part's, its name in place of the grey words. Leave, or
 *   press Escape, and it is the whole again.
 * - Allowance has no period switch: of the limits you pass it shows the one that runs out first. The grey end of its bar is
 *   what is left.
 *
 * Nothing animates. The numbers are the block's (blocks/usage.tsx): replace them there.
 */
import { useState, type ReactNode } from "react";
import type { AllowanceBodyProps, UsageBodyProps, UsageBreakdownItem } from "@/blocks/usage";
import { foldParts, SplitBar } from "./context-meter";

const dollars = (v: number) => `$${v.toLocaleString("en-US")}`;

/** The card: a figure, 56px and 48px on a phone, its grey words, and the bar. */
function Card({ label, part, figure, words, children }: { label: string; part: string; figure: string; words: string | undefined; children: ReactNode }) {
  return (
    <section aria-label={label} data-body="matte" data-depth-part={part} className="@container w-full max-w-md min-w-0">
      <div className="matter-paper grid min-w-0 grid-cols-1 gap-8 rounded-surface p-6 text-fg @min-[24rem]:p-8">
        <div className="grid gap-3">
          <p className="text-figure-lg text-[length:min(3.5rem,14cqi)]! leading-none! tracking-[-0.04em]! text-fg tabular-nums">{figure}</p>
          <p className="text-body text-fg-muted [overflow-wrap:anywhere]">{words}</p>
        </div>
        {children}
      </div>
    </section>
  );
}

export function UsageMatteBody({ spend, compared, kinds }: UsageBodyProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const parts = foldParts(kinds.map((k) => ({ name: k.name, weight: k.spend })));
  const on = picked === null ? undefined : parts[picked];
  return (
    <Card label="Spend this month" part="usage" figure={dollars(on ? on.weight : spend)} words={on ? on.name : compared}>
      {parts.length > 0 && <SplitBar label="What it went on" parts={parts.map((p) => ({ ...p, said: dollars(p.weight) }))} on={on ? picked : null} onPick={setPicked} />}
    </Card>
  );
}

/** Each item's share of what was used. The ones without a share split what is left evenly. */
function shares(items: UsageBreakdownItem[]): number[] {
  const known = items.reduce((sum, i) => sum + (i.share ?? 0), 0);
  const without = items.filter((i) => i.share === undefined).length;
  return items.map((i) => i.share ?? Math.max(0, 100 - known) / without);
}

export function AllowanceMatteBody({ title, windows, windowId }: AllowanceBodyProps) {
  const [picked, setPicked] = useState<number | null>(null);
  /* The limit you name, or the one that runs out first. */
  const shown = windows.find((w) => w.id === windowId) ?? windows.reduce((a, b) => (b.usedPct > a.usedPct ? b : a));
  const used = Math.max(0, Math.min(100, Math.round(shown.usedPct)));
  const share = shares(shown.items);
  const whole = share.reduce((sum, s) => sum + s, 0) || 1;
  /* Without items the bar is one part, what was used. */
  const parts = foldParts(shown.items.length > 0 ? shown.items.map((item, i) => ({ name: item.label, weight: (share[i]! / whole) * used })) : used > 0 ? [{ name: "Used", weight: used }] : []);
  const on = picked === null ? undefined : parts[picked];
  const percent = (weight: number) => `${Math.round(weight)}%`;
  /* An item's own amount goes beside its name: "Coding, 368k". */
  const amount = (name: string) => shown.items.find((i) => i.label === name)?.amount;
  const said = (name: string) => [name, amount(name)].filter(Boolean).join(", ");
  return (
    <Card label={title} part="allowance" figure={on ? percent(on.weight) : `${100 - used}% left`} words={on ? said(on.name) : (shown.back ?? shown.reset ?? shown.summary)}>
      <SplitBar label={`${title}, ${shown.label}`} parts={parts.map((p) => ({ ...p, said: percent(p.weight) }))} rest={100 - used} on={on ? picked : null} onPick={setPicked} />
    </Card>
  );
}
