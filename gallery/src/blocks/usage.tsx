/**
 * Usage: what a plan has spent, as one small object. A block: a piece for your own page, built from the Matter UI
 * parts, to copy and make your own. Swap the sample data at the top for yours; the layout and the words around it stay.
 *
 * The spend is the one loud thing: its figure at the figure step, a grey line that says in words how it changed since last month, with no arrow and no green or red (spending more is not good news),
 * then one line chart of the month. Under a hairline three quiet facts (runs, tokens, when it resets) sit in grey
 * labels over plain values. There is no box inside the box, no legend and no second chart: the line is one quantity, so
 * it is one data hue. The object is a paper surface in every world and takes that world's material.
 *
 * Allowance is the same plan's quota as one small card, for an agent's tokens: the share used as the one standing
 * figure, one pill bar (danger at 90% and above), a period switch and quiet category lines. It stands alone in a
 * settings panel or a sidebar, where the whole block would be too much.
 *
 * Matte draws both another way from the same data (worlds/matte/usage.tsx): one low bar shows what the money went on,
 * and the figure becomes the part you point at. The three facts are gone, and Allowance says what is left of the limit
 * that runs out first.
 */
import { useId, useState } from "react";
import { motion } from "motion/react";
import { Sparkline } from "@/components/sparkline";
import { Segmented } from "@/components/segmented";
import { RollingNumber } from "@/components/stat";
import { byWorld, useMaterial, useMotionDial, useTransition } from "@/motion";
import { AllowanceMatteBody, UsageMatteBody } from "@/worlds/matte/usage";
import { allowanceRackRail, UsageRackBody } from "@/worlds/rack/usage";

/* ----------------------------------------------------------------- data */

/** A seeded generator (mulberry32), so the block draws the same data on every load and on the server. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The month's spend so far, in dollars, one value per day, oldest first. It climbs, a little slower at weekends. */
function spendByDay(total: number, count = 30) {
  const next = seeded(7);
  const share = Array.from({ length: count }, (_, i) => (i % 7 >= 5 ? 0.5 : 1) * (0.6 + next()));
  const sum = share.reduce((a, b) => a + b, 0);
  let run = 0;
  return share.map((s) => Math.round((run += (s / sum) * total)));
}

/** This month's spend and the quiet facts under it. Load yours from your billing. */
const SPEND = 1284;
const SINCE_LAST_MONTH = "$212 more than last month";
/** What the spend went on, largest first. The amounts add up to SPEND. */
const KINDS = [
  { name: "Agents", spend: 748 },
  { name: "Builds", spend: 384 },
  { name: "Storage", spend: 152 },
];
/** The same spend by model, this month and last, largest first. This month adds up to SPEND, and last month to $212 less. */
const MODELS = [
  { name: "Claude Opus 5.6", spend: 702, before: 502 },
  { name: "Claude Sonnet 5.6", spend: 388, before: 370 },
  { name: "Claude Haiku 5.5", spend: 194, before: 200 },
];
const DAILY = spendByDay(SPEND);
const FACTS = [
  { label: "Runs", value: "3,410" },
  { label: "Tokens", value: "48.2M" },
  { label: "Resets", value: "in 9 days" },
];

/* ----------------------------------------------------------------- the object */

export type UsageBodyProps = {
  /** The month's spend so far, in dollars. */
  spend: number;
  /** How it compares, in words: "$212 more than last month". */
  compared: string;
  /** The running total for each day so far, the first of the month first. */
  daily: number[];
  /** What it went on, in dollars, largest first. Matte draws it as the bar. */
  kinds: { name: string; spend: number }[];
  /** The spend by model, this month and last, and the quiet facts under the chart. Rack draws them. */
  rack?: { models: { name: string; spend: number; before: number }[]; facts: { label: string; value: string }[] };
};

export function Usage() {
  const Body = byWorld(useMaterial(), { press: UsagePressBody, matte: UsageMatteBody, rack: UsageRackBody });
  return <Body spend={SPEND} compared={SINCE_LAST_MONTH} daily={DAILY} kinds={KINDS} rack={{ models: MODELS, facts: FACTS }} />;
}

function UsagePressBody({ spend, compared, daily }: UsageBodyProps) {
  const id = useId();
  const material = useMaterial();
  return (
    <section aria-labelledby={id} className="@container w-full max-w-md min-w-0">
      <div className="matter-paper grid grid-cols-[minmax(0,1fr)] gap-1 rounded-surface bg-surface-1 p-[min(1.25rem,9cqi)] text-fg forced-colors:border in-[[data-material=heat]]:shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:shadow-none">
        <p id={id} className="text-small text-fg-subtle">
          Spend this month
        </p>
        <p className="text-figure text-[length:min(var(--type-figure-size),23cqi)]! tabular-nums text-fg">
          <RollingNumber value={spend} locale="en-US" format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />
        </p>
        <p className="text-small text-fg-subtle">{compared}</p>

        <Sparkline className="mt-4 mb-3" label="Spend per day this month, running total" values={daily} hue={material === "flat" ? "blue" : undefined} height={72} formatValue={(v) => `$${v.toLocaleString("en-US")}`} />

        <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,3.5rem),1fr))] gap-x-4 gap-y-3 border-t border-line pt-4">
          {FACTS.map((f) => (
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

/* ----------------------------------------------------------------- the allowance */

export type UsageBreakdownItem = {
  /** Category or model name, e.g. "Coding", "Search", "Review". */
  label: string;
  /** Formatted amount shown on the right, e.g. "348k" or "$4.20". */
  amount: string;
  /** Share of what was used (0 to 100), shown quietly beside the amount. Matte draws its bar from it; parts without one share what is left evenly. */
  share?: number;
};

export type UsageWindow = {
  /** Stable id for the Segmented option, e.g. "today" or "week". */
  id: string;
  /** Short tab label, e.g. "Today" or "This week". */
  label: string;
  /** Percentage of allowance used (0 to 100). */
  usedPct: number;
  /** Total tokens or requests used in this window, e.g. "16.3M of 24M tokens". */
  summary: string;
  /** Quiet reset note, e.g. "Resets in 2h 14m" or "Resets Mon 00:00". */
  reset?: string;
  /** When there is more, as a plain sentence: "Back to full on Monday". Matte says it in place of `reset`. */
  back?: string;
  /** Category or model breakdown lines. */
  items: UsageBreakdownItem[];
};

export type AllowanceProps = {
  /** Card title, e.g. "Usage". */
  title?: string;
  /** One or more usage windows. Two or three show the Segmented switcher; Matte has none and shows the one that runs out first, or `windowId`. */
  windows: UsageWindow[];
  /** Controlled active window id. Pair with `onWindowChange`. */
  windowId?: string;
  /** Initial window id when uncontrolled. Defaults to the first window. Not read in Matte, which has no switch. */
  defaultWindowId?: string;
  /** Fires when the person switches windows. Never in Matte. */
  onWindowChange?: (id: string) => void;
};

export type AllowanceBodyProps = Required<Pick<AllowanceProps, "title" | "windows">> & Omit<AllowanceProps, "title" | "windows">;

/** What an agent has left to spend, as one card. */
export function Allowance({ title = "Usage", ...props }: AllowanceProps) {
  const Body = byWorld(useMaterial(), { press: AllowancePressBody, matte: AllowanceMatteBody });
  return props.windows.length ? <Body title={title} {...props} /> : null;
}

/** The agent's allowance card: one white paper, rolling allowance figure, one ink pill bar, and quiet breakdown lines. */
function AllowancePressBody({
  title,
  windows,
  windowId: controlledId,
  defaultWindowId,
  onWindowChange,
}: AllowanceBodyProps) {
  /* These parts are named in Depth's materials, so only Depth names them. */
  const depth = useMaterial() === "flat";
  const ends = byWorld(useMaterial(), { press: "999px", plain: "0px" });
  const rail = byWorld<{ track: string; fill: string; near: string } | null>(useMaterial(), { press: null, rack: allowanceRackRail });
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
    <div className={"@container w-full max-w-sm min-w-0"}>
      <section
        aria-labelledby={titleId}
        data-depth-part="allowance"
        data-part={depth ? "paper" : undefined}
        className={
          "matter-paper grid grid-cols-1 rounded-surface bg-surface-1 text-fg forced-colors:border in-[[data-material=heat]]:shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:shadow-none gap-4 p-5 in-[.flat-stage]:gap-2.5 in-[.flat-stage]:p-4"
        }
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <p id={titleId} className="text-body font-title text-fg">
            {title}
          </p>
          {windows.length > 1 && (
            <Segmented
              label="Usage period"
              value={shown.id}
              onValueChange={pickWindow}
              options={windows.map((w) => ({ value: w.id, label: w.label }))}
            />
          )}
        </div>

        <div className={"grid grid-cols-1 " + "gap-2 in-[.flat-stage]:gap-1.5"}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="flex items-baseline gap-1.5">
              <span
                className="inline-flex items-center font-title leading-none tabular-nums text-figure-lg text-fg"
              >
                <RollingNumber value={pct} />
                <span>%</span>
              </span>
              <span className="text-small font-normal text-fg-muted">used</span>
            </p>
            {shown.reset && <span className="text-caption font-normal tabular-nums text-fg-muted">{shown.reset}</span>}
          </div>

          <div
            data-hook="usage-bar"
            data-limit={nearLimit ? "near" : "normal"}
            role="progressbar"
            aria-label={`${title}, ${shown.label}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`${pct}% used, ${shown.summary}`}
            className={rail ? rail.track : "relative w-full overflow-hidden rounded-pill bg-block h-2.5"}
          >
            {rail ? (
              <span aria-hidden="true" className={nearLimit ? rail.near : rail.fill} style={{ width: `${pct}%` }} />
            ) : (
            <motion.span
              aria-hidden="true"
              initial={reduced ? false : { clipPath: `inset(0 100% 0 0 round ${ends})` }}
              animate={{ clipPath: `inset(0 ${((1 - barFrac) * 100).toFixed(2)}% 0 0 round ${ends})` }}
              transition={spring}
              className={"block size-full transition-colors duration-(--dur-instant) ease-matter " + (nearLimit ? "bg-danger" : "bg-fg")}
            />
            )}
          </div>

          <p className="text-small font-normal tabular-nums text-fg-muted">{shown.summary}</p>
        </div>

        {shown.items.length > 0 && (
          <ul className="grid gap-2 pt-0.5 text-small in-[.flat-stage]:gap-1.5">
            {shown.items.map((item) => (
              <li key={item.label} className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="min-w-0 truncate text-fg">{item.label}</span>
                {item.share !== undefined && (
                  <span aria-hidden="true" data-share="" className="hidden">
                    <span style={{ width: Math.max(0, Math.min(100, item.share)) + "%" }} />
                  </span>
                )}
                <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                  <span className="font-title text-fg">{item.amount}</span>
                  {item.share !== undefined && <span className="w-10 text-right font-normal text-fg-muted">{item.share}%</span>}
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
