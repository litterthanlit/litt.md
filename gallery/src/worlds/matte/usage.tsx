/**
 * Usage, the Matte body: the money, how it compares, and what it went on. Allowance is the same card for a limit: what is
 * left, when it is full again, and what used the rest.
 *
 * - One figure on white paper over the bar of blocks in colour, each part named with its amount (SplitBar,
 *   worlds/matte/context-meter.tsx). Point at a part or its name, touch it, or arrow to it, and its block comes up and the
 *   figure turns to its amount, with its name in place of the grey words. Leave, or press Escape, and it is the whole again.
 * - Usage's moment is its arrival: the blocks land one after the other and the figure counts what has landed. A screen
 *   reader hears the whole amount from the start, and pointing at a part ends it.
 * - Allowance has no period switch: of the limits you pass it shows the one that runs out first. The grey end of its bar is
 *   what is left. In the last tenth a yellow triangle stands before the words, red with "Full" when nothing is left, and
 *   the parts keep their own colours, so you still see what used it. A bar of one part has no parts to tell apart, so it
 *   turns yellow or red itself.
 *
 * The numbers are the block's (blocks/usage.tsx): replace them there.
 */
import { useEffect, useState, type ReactNode } from "react";
import type { AllowanceBodyProps, UsageBodyProps, UsageBreakdownItem } from "@/blocks/usage";
import { foldParts, SplitBar } from "./context-meter";
import { useMotionDial } from "@/motion";
import { Roll, RollingNumber } from "@/motion/change";
import { LIMIT_FILL, limitOf, limitWords, WarningIcon } from "@/components/icons";

const dollars = (v: number) => `$${v.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })}`;

/** The card: a figure, its grey words, after a triangle where a limit is close, and the bar. */
function Card({ label, part, figure, said, words, warn, children }: { label: string; part: string; figure: string; said?: string; words: string | undefined; warn?: "near" | "full"; children: ReactNode }) {
  return (
    <section aria-label={label} data-body="matte" data-depth-part={part} className="@container w-full max-w-md min-w-0">
      <div className="matter-paper grid min-w-0 grid-cols-1 gap-6 rounded-surface p-6 text-fg forced-colors:border @min-[24rem]:p-8">
        <div className="grid gap-1">
          <p className="text-figure-lg text-[length:var(--matte-figure-size)]! leading-[1.1]! text-fg tabular-nums">
            <RollingNumber value={figure} said={said} />
          </p>
          <p className="flex min-w-0 items-start gap-2 text-body text-fg-muted">
            {warn && (
              <span className="flex h-[1lh] shrink-0 items-center">
                <WarningIcon size={16} aria-hidden="true" className={(warn === "full" ? "text-danger-mark" : "text-warning-mark") + " forced-colors:text-[CanvasText]"} />
              </span>
            )}
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <Roll>{words}</Roll>
            </span>
          </p>
        </div>
        {children}
      </div>
    </section>
  );
}

/** The pause between two blocks landing, in ms. */
const BEAT = 380;

/** How many of the parts have landed: one more each beat. All of them at once with reduced motion. */
function useLanding(count: number) {
  const { reduced } = useMotionDial();
  const [landed, setLanded] = useState(0);
  const done = reduced || landed >= count;
  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(() => setLanded((n) => n + 1), BEAT);
    return () => window.clearTimeout(timer);
  }, [done, landed]);
  return { shown: done ? count : landed, finish: () => setLanded(count) };
}

export function UsageMatteBody({ spend, compared, kinds }: UsageBodyProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const parts = foldParts(kinds.map((k) => ({ name: k.name, weight: k.spend })));
  const { shown, finish } = useLanding(parts.length);
  const on = picked === null ? undefined : parts[picked];
  const landing = shown < parts.length;
  const soFar = parts.slice(0, shown).reduce((sum, p) => sum + p.weight, 0);
  return (
    <Card label="Spend this month" part="usage" figure={dollars(on ? on.weight : landing ? soFar : spend)} said={dollars(on ? on.weight : spend)} words={on ? on.name : landing ? "This month" : compared}>
      {parts.length > 0 && (
        <SplitBar
          label="What it went on"
          parts={parts.map((p) => ({ ...p, said: dollars(p.weight) }))}
          shown={shown}
          on={on ? picked : null}
          onPick={(at) => {
            if (at !== null) finish();
            setPicked(at);
          }}
        />
      )}
    </Card>
  );
}

/** Each item's share of what was used. The ones without a share split what is left evenly, and so do all of them when every share is 0. */
function shares(items: UsageBreakdownItem[]): number[] {
  const known = items.reduce((sum, i) => sum + (i.share ?? 0), 0);
  const without = items.filter((i) => i.share === undefined).length;
  if (known === 0 && without === 0) return items.map(() => 1);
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
  const limit = limitOf(used, 100);
  const split = parts.length > 1;
  const percent = (weight: number) => `${Math.round(weight)}%`;
  /* An item's own amount goes beside its name: "Coding, 368k". The rest, folded together, have no one amount to say. */
  const amount = on && !on.folded ? shown.items.find((i) => i.label === on.name)?.amount : undefined;
  return (
    <Card label={title} part="allowance" warn={(split && !on && limit) || undefined} figure={on ? percent(on.weight) : (limitWords(used, 100) ?? `${100 - used}% left`)} words={on ? [on.name, amount].filter(Boolean).join(", ") : ((limit === "full" ? (shown.reset ?? shown.back) : (shown.back ?? shown.reset)) ?? shown.summary)}>
      <SplitBar label={`${title}, ${shown.label}`} parts={parts.map((p) => ({ ...p, said: percent(p.weight) }))} rest={100 - used} fill={limit && !split ? LIMIT_FILL[limit] : undefined} on={on ? picked : null} onPick={setPicked} />
    </Card>
  );
}
