/**
 * PlanCard, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): one calm pricing card on white paper with a
 * Monthly/Yearly pill switch, the price as the one standing rolling figure, quiet included lines and one primary CTA pill.
 *
 * - Ground, then paper, then part: one white paper (.matter-paper, rounded-surface, no outline and nothing cast).
 * - One standing figure: the price rolls cleanly via RollingNumber when switching between Monthly and Yearly, paired
 *   with one quiet billing note underneath.
 * - Restrained hierarchy: no ribbons, no crossed-out hype prices, no decorative badges, no status dots.
 * - Interactive CTA: pressing the action confirms selection calmly in place (and fires `onSelect`), or resets on click.
 */
import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckIcon } from "@/components/icons";
import { RollingNumber } from "@/components/rolling-number";
import { Segmented } from "@/components/segmented";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type PlanBilling = "monthly" | "yearly";

export type PlanCardProps = {
  /** Plan name, e.g. "Studio". */
  name: string;
  /** Monthly price in whole currency units (e.g. 24). */
  monthlyPrice: number;
  /** Optional yearly price billed per month (e.g. 19). Omit to hide the Monthly/Yearly switch. */
  yearlyPrice?: number;
  /** Currency symbol prefix. Default "$". */
  currency?: string;
  /** Unit suffix beside the figure. Default "/ mo". */
  periodLabel?: string;
  /** Quiet billing note shown under the figure when Monthly is active. Default "Cancel any time". */
  monthlyNote?: string;
  /** Quiet billing note shown under the figure when Yearly is active. Default "Billed yearly". */
  yearlyNote?: string;
  /** Short list of included features (3 to 5 lines works best). */
  features: string[];
  /** Primary action pill label. Default "Choose plan". */
  actionLabel?: string;
  /** Controlled billing period. Pair with `onBillingChange`. */
  billing?: PlanBilling;
  /** Starting billing period when uncontrolled. Default "yearly". */
  defaultBilling?: PlanBilling;
  /** Fires when the person switches between Monthly and Yearly. */
  onBillingChange?: (billing: PlanBilling) => void;
  /** Fires when the person presses the CTA pill. */
  onSelect?: (billing: PlanBilling) => void;
  className?: string;
};

/** Flat's pricing card: one white paper, Monthly/Yearly pill switch, rolling price figure, quiet lines, one primary CTA. */
export function PlanCard({
  name,
  monthlyPrice,
  yearlyPrice,
  currency = "$",
  periodLabel = "/ mo",
  monthlyNote = "Cancel any time",
  yearlyNote = "Billed yearly",
  features,
  actionLabel = "Choose plan",
  billing: controlledBilling,
  defaultBilling = "yearly",
  onBillingChange,
  onSelect,
  className = "",
}: PlanCardProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("responsive");
  const leave = useExit("responsive");
  const titleId = useId();

  const hasToggle = yearlyPrice !== undefined;
  const [ownBilling, setOwnBilling] = useState<PlanBilling>(hasToggle ? defaultBilling : "monthly");
  const billing: PlanBilling = hasToggle ? (controlledBilling ?? ownBilling) : "monthly";
  const [chosen, setChosen] = useState<PlanBilling | null>(null);
  const [live, setLive] = useState("");

  const price = billing === "yearly" && yearlyPrice !== undefined ? yearlyPrice : monthlyPrice;
  const note = billing === "yearly" ? yearlyNote : monthlyNote;

  const setBilling = (next: PlanBilling) => {
    if (controlledBilling === undefined) setOwnBilling(next);
    onBillingChange?.(next);
    const nextPrice = next === "yearly" && yearlyPrice !== undefined ? yearlyPrice : monthlyPrice;
    setLive(`${name}, ${next}, ${currency}${nextPrice} ${periodLabel}`);
  };

  const handleSelect = () => {
    const next = chosen === billing ? null : billing;
    setChosen(next);
    if (next) {
      setLive(`Selected ${name} on ${next} billing`);
      onSelect?.(next);
    } else {
      setLive(`Cleared ${name} selection`);
    }
  };

  const isSelected = chosen === billing;

  return (
    <div className={"@container w-full max-w-sm min-w-0 " + className}>
      <section
        data-depth-part="plan-card"
        aria-labelledby={titleId}
        data-part="paper"
        className="matter-paper grid gap-5 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border in-[.flat-stage]:gap-3.5 in-[.flat-stage]:p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <p id={titleId} className="text-body font-label text-fg">
            {name}
          </p>
          {hasToggle && (
            <Segmented
              legend="Billing period"
              size="sm"
              value={billing}
              onValueChange={setBilling}
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "yearly", label: "Yearly" },
              ]}
            />
          )}
        </div>

        <div className="grid gap-1">
          <p className="flex items-baseline gap-1.5 text-fg">
            <span data-plan-price="" className="inline-flex items-center text-figure-lg leading-none tabular-nums">
              <span>{currency}</span>
              <RollingNumber value={price} />
            </span>
            <span className="text-small text-fg-muted">{periodLabel}</span>
          </p>
          <div className="relative grid h-5 items-center overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.p
                key={billing}
                initial={reduced ? false : { y: 6, opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: arrive }}
                exit={{ y: reduced ? 0 : -6, opacity: 0, transition: leave }}
                className="col-start-1 row-start-1 truncate text-small text-fg-muted"
              >
                {note}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        <ul className="grid gap-2 text-small text-fg in-[.flat-stage]:gap-1.5">
          {features.map((item) => (
            <li key={item} className="flex items-center gap-2.5">
              <CheckIcon size={14} className="shrink-0 text-fg-muted" />
              <span className="min-w-0 truncate">{item}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          data-part="pill"
          aria-pressed={isSelected}
          onClick={handleSelect}
          className={
            "matter-target relative flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-pill px-4 text-small font-label " +
            "transition-[background-color,color,opacity,transform] duration-(--dur-instant) ease-matter motion-safe:active:scale-[var(--press-scale)] " +
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border in-[.flat-stage]:hidden [-webkit-tap-highlight-color:transparent] " +
            (isSelected ? "bg-block text-fg hover:bg-(--block-hover)" : "bg-fg text-canvas hover:opacity-90")
          }
        >
          {isSelected && <CheckIcon size={14} />}
          <span>{isSelected ? `${name} selected` : actionLabel}</span>
        </button>

        <p role="status" aria-live="polite" className="sr-only">
          {live}
        </p>
      </section>
    </div>
  );
}
