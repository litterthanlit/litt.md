/**
 * Usage: a plan's usage, drawn only in rails. A block: a whole screen built from the Matter UI parts, to copy and make your
 * own. Swap the sample data at the top for yours; the layout, the hues and the words around them stay.
 *
 * Trends sit in thin lines at the foot of the figures, storage and bandwidth split by kind of file, the plan's limits
 * carry their budgets, and build times spread by site. Each hue names one kind of file across the whole screen (R7),
 * everything else stays in the foreground, and nothing moves. The grid measures itself, so it stacks in a narrow box.
 *
 * Allowance is the same plan's quota as one small card, for an agent's tokens: the share used as the one standing
 * figure, one pill bar (danger at 90% and above), a period switch and quiet category lines. It stands alone in a
 * settings panel or a sidebar, where the whole block would be too much.
 */
import { useId, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Breakdown, type BreakdownItem } from "@/components/breakdown";
import { Meter } from "@/components/chart";
import { Sparkline } from "@/components/sparkline";
import { Distribution } from "@/components/distribution";
import { Segmented } from "@/components/segmented";
import { RollingNumber, Stat, StatGroup } from "@/components/stat";
import { Tag } from "@/components/tag";
import { useMaterial, useMotionDial, useTransition } from "@/motion";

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

/** Fourteen days that wander around a level, with quieter weekends. */
function days(seed: number, level: number, swing: number) {
  const next = seeded(seed);
  return Array.from({ length: 14 }, (_, i) => Math.round(level * (i % 7 >= 5 ? 0.55 : 1) + (next() - 0.5) * swing));
}

/** Build times in seconds for one site: most near its median, a few slow ones. */
function builds(seed: number, median: number, spread: number, count = 40) {
  const next = seeded(seed);
  return Array.from({ length: count }, () => {
    const z = Math.sqrt(-2 * Math.log(Math.max(next(), 1e-9))) * Math.cos(2 * Math.PI * next());
    return Math.round(Math.max(8, median * Math.exp(spread * z)));
  });
}

/* Each kind of file keeps one hue everywhere on the page (R7). */
const STORAGE: BreakdownItem[] = [
  { label: "Video", value: 58, hue: "violet" },
  { label: "Images", value: 24, hue: "teal" },
  { label: "Documents", value: 6, hue: "blue" },
  { label: "Fonts", value: 3, hue: "amber" },
];
const BANDWIDTH: BreakdownItem[] = [
  { label: "Images", value: 212, hue: "teal" },
  { label: "Video", value: 151, hue: "violet" },
  { label: "Fonts", value: 31, hue: "amber" },
  { label: "Documents", value: 18, hue: "blue" },
];

const SITES = [
  { label: "Halo site", values: builds(41, 39, 0.28) },
  { label: "Northwind", values: builds(42, 29, 0.22) },
  { label: "Marlow Labs", values: builds(43, 58, 0.3) },
  { label: "Atlas portfolio", values: builds(44, 37, 0.2) },
  { label: "Grotta Type", values: builds(45, 23, 0.18) },
];

/* ----------------------------------------------------------------- the page */

/** A section of the page: a small heading, a quiet note, and its rails. No box: the air does the separating. */
function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid min-w-0 content-start gap-6">
      <div className="grid gap-1">
        <h4 id={id} className="text-body text-fg">
          {title}
        </h4>
        <p className="text-small text-fg-subtle">{note}</p>
      </div>
      {children}
    </section>
  );
}

export function Usage() {
  return (
    <div className="@container w-full">
      <div className="grid grid-cols-1 gap-16">
        <header className="flex flex-wrap items-center gap-3">
          <h3 className="text-h3 text-fg">Halden Studio</h3>
          <Tag>Pro plan</Tag>
          <Tag>October</Tag>
        </header>

        <StatGroup>
          <Stat label="Deploys" value={214} change="Up 12% on September" trend={<Sparkline label="Deploys per day, last 14 days" values={days(1, 19, 8)} />} />
          <Stat
            label="Median build"
            value={39} format={{ style: "unit", unit: "second", unitDisplay: "narrow" }}
            change="Down 4 s on September"
            trend={<Sparkline label="Median build time, last 14 days" values={days(2, 41, 8)} baseline={45} formatValue={(v) => `${v} s`} />}
          />
          <Stat label="Bandwidth" value={412} format={{ style: "unit", unit: "gigabyte", unitDisplay: "short" }} trend={<Sparkline label="Bandwidth per day, last 14 days" values={days(3, 32, 10)} formatValue={(v) => `${v} GB`} />} />
          <Stat label="Sites live" value={14} change="Up 2 on September" />
        </StatGroup>

        <div className="grid grid-cols-1 gap-16 @min-[52rem]:grid-cols-2">
          <Section title="Files" note="Storage by kind of file, against the plan's 100 GB.">
            <Breakdown label="Storage" items={STORAGE} total={100} totalText="91 of 100 GB" formatValue={(v) => `${v} GB`} />
          </Section>

          <div className="grid min-w-0 content-start gap-16">
            <Section title="Traffic" note="Bandwidth by the same kinds, in the same hues.">
              <Breakdown label="Bandwidth" items={BANDWIDTH} totalText="412 GB" formatValue={(v) => `${v} GB`} layout="legend" />
            </Section>
            <Section title="Limits" note="The plan's budgets. The tick is the budget, and only the bar past it is news.">
              <div className="grid gap-6">
                <Meter label="Build minutes" value={1380} max={3000} valueText="1,380 of 3,000" target={2400} targetText="budget 2,400" />
                <Meter label="Bandwidth" value={412} max={500} valueText="412 of 500 GB" target={400} targetText="budget 400 GB" />
                <Meter label="Seats" value={4} max={5} valueText="4 of 5" steps={5} />
                <Meter label="Custom domains" value={7} max={10} valueText="7 of 10" steps={10} />
              </div>
            </Section>
          </div>
        </div>

        <Section title="Build times by site" note="The last 40 builds of each site. Rose is build time.">
          <Distribution label="Build times by site, last 40 builds" items={SITES} hue="rose" domain={[0, 120]} ticks={[0, 40, 80, 120].map((v) => ({ value: v, label: `${v} s` }))} formatValue={(v) => `${Math.round(v)} s`} goal={60} goalLabel="60 s goal" />
        </Section>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- the allowance */

export type UsageBreakdownItem = {
  /** Category or model name, e.g. "Coding", "Search", "Review". */
  label: string;
  /** Formatted amount shown on the right, e.g. "348k" or "$4.20". */
  amount: string;
  /** Share of the window (0 to 100), shown quietly beside the amount. */
  share?: number;
};

export type UsageWindow = {
  /** Stable id for the Segmented option, e.g. "today" or "week". */
  id: string;
  /** Short tab label, e.g. "Today" or "This week". */
  label: string;
  /** Percentage of allowance used (0 to 100). */
  usedPct: number;
  /** Total tokens or requests used in this window, e.g. "612k of 900k tokens". */
  summary: string;
  /** Quiet reset note, e.g. "Resets in 2h 14m" or "Resets Mon 00:00". */
  reset?: string;
  /** Category or model breakdown lines. */
  items: UsageBreakdownItem[];
};

export type AllowanceProps = {
  /** Card title, e.g. "Usage". */
  title?: string;
  /** One or more usage windows (two or three show the Segmented switcher). */
  windows: UsageWindow[];
  /** Controlled active window id. Pair with `onWindowChange`. */
  windowId?: string;
  /** Initial window id when uncontrolled. Defaults to the first window. */
  defaultWindowId?: string;
  /** Fires when the person switches windows. */
  onWindowChange?: (id: string) => void;
};

/** The agent's allowance card: one white paper, rolling allowance figure, one ink pill bar, and quiet breakdown lines. */
export function Allowance({
  title = "Usage",
  windows,
  windowId: controlledId,
  defaultWindowId,
  onWindowChange,
}: AllowanceProps) {
  /* These parts are named in Depth's materials, so only Depth names them. */
  const depth = useMaterial() === "flat";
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
          "matter-paper grid grid-cols-1 rounded-surface bg-surface-1 text-fg forced-colors:border gap-4 p-5 in-[.flat-stage]:gap-2.5 in-[.flat-stage]:p-4"
        }
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <p id={titleId} className="text-body font-title text-fg">
            {title}
          </p>
          {windows.length > 1 && (
            <Segmented
              legend="Usage period"
              size="sm"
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
            data-limit={nearLimit ? "near" : "normal"}
            role="progressbar"
            aria-label={`${title}, ${shown.label}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`${pct}% used, ${shown.summary}`}
            className={"relative w-full overflow-hidden rounded-pill bg-block h-2.5"}
          >
            <motion.span
              aria-hidden="true"
              initial={reduced ? false : { clipPath: "inset(0 100% 0 0 round 999px)" }}
              animate={{ clipPath: `inset(0 ${((1 - barFrac) * 100).toFixed(2)}% 0 0 round 999px)` }}
              transition={spring}
              className={"block size-full transition-colors duration-(--dur-instant) ease-matter " + (nearLimit ? "bg-danger" : "bg-fg")}
            />
          </div>

          <p className="text-small font-normal tabular-nums text-fg-muted">{shown.summary}</p>
        </div>

        {shown.items.length > 0 && (
          <ul className="grid gap-2 pt-0.5 text-small in-[.flat-stage]:gap-1.5">
            {shown.items.map((item) => (
              <li key={item.label} className="flex items-baseline justify-between gap-3">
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
