/**
 * Price: one amount, with what it was and what it costs per unit when those matter (components.md, "Price").
 *
 * - Money is an amount and a currency code, Shopify's MoneyV2 shape ({ amount: "90.0", currencyCode: "EUR" }), so a
 *   Storefront API price needs no mapping. The amount may be a string or a number.
 * - Type: the amount at the size of where it sits, the title weight, --fg, in the sans with tabular figures, as a
 *   Stat's value. Formatted by Intl.NumberFormat in the page's locale (or `locale`). Whole amounts drop the cents
 *   ("€90"), any other keeps two places ("€12.50"), so a price never reads "€90.00" beside "€12.50" for no reason.
 * - From: a product whose variants differ in price shows its lowest after "From" in --fg-subtle at the text weight.
 * - Sale: a compare-at price higher than the price follows it, struck through, in --fg-subtle at the text weight.
 *   Hidden words say "Sale price" and "Regular price", so the strike is never the only signal. `saving` adds a neutral
 *   Tag after it ("Save 25%"). Never red, never the accent, never a status color: a sale is not a status.
 * - Unit price: an optional line under it at the caption size in --fg-subtle ("€4.20 / 100 ml").
 * - Motion: none. A price that changes just changes; a total that changes while someone watches is a Rolling number.
 */
import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckIcon } from "@/components/icons";
import { RollingNumber } from "@/components/stat";
import { Segmented } from "@/components/segmented";
import { Tag } from "@/components/tag";
import { useExit, useMotionDial, useTransition } from "@/motion";

/** An amount and its currency, as Shopify's Storefront API gives it: { amount: "90.0", currencyCode: "EUR" }. */
export type Money = {
  /** The amount, as a decimal string or a number. */
  amount: string | number;
  /** The ISO 4217 currency code: EUR, USD, GBP. */
  currencyCode: string;
};

const amountOf = (money: Money) => (typeof money.amount === "number" ? money.amount : Number.parseFloat(money.amount));

/** Formats money in the page's locale (or the one given): "€90" for a whole amount, "€12.50" for any other. */
export function formatMoney(money: Money, locale?: string): string {
  const n = amountOf(money);
  const whole = Number.isInteger(n);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: money.currencyCode,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(n);
}

/** The same money times a count, such as a line's unit price times its quantity. */
export const multiplyMoney = (money: Money, by: number): Money => ({
  amount: Math.round(amountOf(money) * by * 100) / 100,
  currencyCode: money.currencyCode,
});

/** The sum of several amounts in one currency, such as a cart's subtotal. An empty list gives zero in `currencyCode`. */
export const sumMoney = (list: Money[], currencyCode = list[0]?.currencyCode ?? "EUR"): Money => ({
  amount: Math.round(list.reduce((sum, m) => sum + amountOf(m) * 100, 0)) / 100,
  currencyCode,
});

/** How much a compare-at price saves, as a whole percent, or null when it saves nothing. */
export function savingOf(price: Money, compareAt?: Money | null): number | null {
  if (!compareAt) return null;
  const now = amountOf(price);
  const was = amountOf(compareAt);
  if (!(was > now) || was <= 0) return null;
  return Math.round(((was - now) / was) * 100);
}

export type PriceProps = {
  /** What it costs now. */
  price: Money;
  /** What it cost before a sale. Shown struck through after the price, only when it is higher. */
  compareAt?: Money | null;
  /** Says "From" before the price, for a product whose variants differ in price. Pass its lowest. */
  from?: boolean;
  /** Adds a neutral tag with what the sale saves ("Save 25%"). Use it on a product's page, not in a grid. */
  saving?: boolean;
  /** What it costs per unit, on a line under the price: { price, per: "100 ml" }. */
  unitPrice?: { price: Money; per: string };
  /** The locale to format in. Leave it out for the page's. */
  locale?: string;
  /** Extra classes for the price, such as a size: it takes the size of where it sits. */
  className?: string;
};

/** One amount at the title weight, with a struck-through compare-at price and a unit price when they apply. */
export function Price({ price, compareAt, from = false, saving = false, unitPrice, locale, className = "" }: PriceProps) {
  const saved = savingOf(price, compareAt);
  const sale = saved !== null;
  const line = (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1">
      {from && <span className="text-fg-subtle">From</span>}
      <span className="font-title text-fg tabular-nums">
        {sale && <span className="sr-only">Sale price </span>}
        {formatMoney(price, locale)}
      </span>
      {sale && compareAt && (
        <s className="text-fg-subtle tabular-nums">
          <span className="sr-only">Regular price </span>
          {formatMoney(compareAt, locale)}
        </s>
      )}
      {sale && saving && <Tag className="self-center">{`Save ${saved}%`}</Tag>}
    </span>
  );
  if (!unitPrice) return <span className={"inline-block " + className}>{line}</span>;
  return (
    <span className={"inline-grid gap-1 " + className}>
      {/* A block of its own, so the caller's text-right moves the amount with the unit price under it. */}
      <span className="block">{line}</span>
      <span className="text-caption font-normal text-fg-subtle tabular-nums">
        {formatMoney(unitPrice.price, locale)} / {unitPrice.per}
      </span>
    </span>
  );
}

/* ---------------------------------------------------------------- plan card */

/*

 * PlanCard, a Depth part, merged into Price (formerly Plan card) (skills/matter-ui/taste/matter-principles.md, Flat): one calm pricing card on white paper with a
 * Monthly/Yearly pill switch, the price as the one standing rolling figure, quiet included lines and one primary CTA pill.
 *
 * - Ground, then paper, then part: one white paper (.matter-paper, rounded-surface, no outline and nothing cast).
 * - One standing figure: the price rolls cleanly via RollingNumber when switching between Monthly and Yearly, paired
 *   with one quiet billing note underneath.
 * - Restrained hierarchy: no ribbons, no crossed-out hype prices, no decorative badges, no status dots.
 * - Interactive CTA: pressing the action confirms selection calmly in place (and fires `onSelect`), or resets on click.
 
*/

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
        data-depth-part="price-plan"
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
              label="Billing period"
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
          <p className="flex flex-wrap items-baseline gap-x-1.5 text-fg">
            <span data-plan-price="" className="inline-flex items-center text-figure-lg leading-none tabular-nums">
              <span>{currency}</span>
              <RollingNumber value={price} />
            </span>
            <span className="text-small text-fg-muted">{periodLabel}</span>
          </p>
          <div className="relative grid min-h-5 grid-cols-[minmax(0,1fr)] items-center overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.p
                key={billing}
                initial={reduced ? false : { y: 6, opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: arrive }}
                exit={{ y: reduced ? 0 : -6, opacity: 0, transition: leave }}
                className="col-start-1 row-start-1 text-small text-fg-muted"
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
              <span className="min-w-0">{item}</span>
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
            "matter-press " +
            "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border in-[.flat-stage]:hidden [-webkit-tap-highlight-color:transparent] " +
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
