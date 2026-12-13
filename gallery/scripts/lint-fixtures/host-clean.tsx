/**
 * Lint fixture (not compiled, not shipped): what a good agent writes in a host app that installed
 * matter from the registry. `node scripts/lint-matter.mjs --self-test` lints it in host mode and it
 * must come back with no failures and no warnings.
 *
 * It also holds the constructs that must NOT trip the lint: comments and JSX text that name the
 * things matter forbids (rounded-lg, text-sm, font-bold, shadow-md, ease-in-out, bg-zinc-900),
 * prose strings, duration and ease on different lines of one class list, variants, ternaries,
 * template literals, data objects with a `duration` key, and a matter-allow line.
 */
import { useState } from "react";
import { motion } from "motion/react";
import { Button } from "@/components/matter/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/matter/dialog";
import { Checkbox } from "@/components/matter/checkbox";
import { TextField } from "@/components/matter/input";
import { Tag } from "@/components/matter/tag";
import { useExit, useStagger, useTransition, useTravel } from "@/lib/matter/motion";
import { cn } from "@/lib/utils";

// No rounded-lg, no text-sm, no font-bold, no shadow-md and no bg-zinc-900 in here: ease-in-out is out too.
/* The old card used `transition-all duration-300` and `bg-primary`; the tiers replace both. */

type Tier = { name: string; price: string; duration: number; unit: string; includes: string[]; featured?: boolean };

const TIERS: Tier[] = [
  { name: "Sprint", price: "$4,800", duration: 2, unit: "weeks", includes: ["One focused design sprint, start to finish", "A Framer site that ships, not a mockup"] },
  { name: "Studio", price: "$12,000", duration: 6, unit: "weeks", includes: ["Brand, site and the system behind them", "Weekly review with Nick, plus a Friday note"], featured: true },
  { name: "Retainer", price: "$3,200 a month", duration: 4, unit: "weeks", includes: ["One build a month, any size", "Rounded corners, shadows and motion stay on the system"] },
];

/** A class list whose duration and ease sit on different lines of the same cn(...) call. */
const rowClass = cn(
  "flex min-h-matter-control-md items-center gap-matter-control rounded-matter-control px-matter-control-pad-md",
  "text-matter-body text-matter-fg-muted hover:bg-matter-surface-2 hover:text-matter-fg",
  "transition-[background-color,color]",
  "duration-(--matter-dur-instant)",
  "ease-matter",
);

/** Classes in an array, joined; and a shared base the ease comes from. */
const chipClass = [
  "inline-flex items-center rounded-matter-pill px-matter-control-pad-sm",
  "rounded-[min(var(--matter-radius-control),calc(var(--matter-control-sm)/2))]",
  "rounded-[calc(var(--matter-radius-surface)-4px)]",
  "rounded-[calc(var(--matter-radius-surface)-8px)]",
  "transition-colors",
  "duration-(--matter-dur-instant)",
  "ease-matter",
].join(" ");
const sharedRow = (extra: string) => cn(rowClass, extra, "hover:duration-(--matter-dur-instant)");

/** Enter and exit in one class list: each duration finds its own ease. */
const sheetClass = (open: boolean) =>
  cn(
    "fixed inset-x-0 bottom-0 rounded-t-matter-surface bg-matter-surface-1 shadow-matter-modal",
    open
      ? "translate-y-0 transition-transform duration-(--matter-dur-expressive) ease-matter-expressive"
      : "translate-y-full transition-transform duration-(--matter-dur-exit-expressive) ease-matter",
  );

/** Radix state variants: the closed state exits on the instant ease, the open state enters on the tier. */
const panelClass =
  "origin-top transition-[opacity,transform] " +
  "data-[state=open]:duration-(--matter-dur-responsive) data-[state=open]:ease-matter-responsive " +
  "data-[state=closed]:duration-(--matter-dur-exit-responsive) data-[state=closed]:ease-matter-out";

function Spinner() {
  return <span className="size-4 animate-spin rounded-matter-pill border border-matter-line-strong" aria-hidden />;
}

function Price({ tier }: { tier: Tier }) {
  const label = `${tier.name}, ${tier.duration} ${tier.unit}`;
  return (
    <div className="flex items-baseline gap-matter-control">
      <span className="text-matter-h2 text-matter-fg">{tier.price}</span>
      <span className="text-matter-small text-matter-fg-subtle">{label}</span>
      <a href="#plans" className="text-matter-small text-matter-accent-text underline underline-offset-4">Compare plans</a>
      <span className="rounded-matter-control bg-matter-data-amber-tint px-2 text-matter-caption text-matter-data-amber-text">Finance</span>
    </div>
  );
}

function PricingCard({ tier, index }: { tier: Tier; index: number }) {
  const enter = useTransition("expressive");
  const stagger = useStagger();
  const travel = useTravel();
  return (
    <motion.article
      initial={{ opacity: 0, y: travel / 2 }}
      animate={{ opacity: 1, y: 0, transition: { ...enter, delay: stagger * index } }}
      className={cn(
        "matter-raised flex flex-col gap-matter-gutter rounded-matter-surface border border-matter-line bg-matter-surface-1 p-matter-gutter",
        tier.featured && "border-matter-line-strong shadow-matter-float",
      )}
    >
      <header className="flex items-center justify-between">
        <h3 className="text-matter-h4 text-matter-fg">{tier.name}</h3>
        {tier.featured ? <Tag>Most picked</Tag> : null}
      </header>
      <Price tier={tier} />
      <ul className="flex flex-col gap-matter-control text-matter-body text-matter-fg-muted">
        {tier.includes.map((line) => (
          <li key={line} className={rowClass}>{line}</li>
        ))}
      </ul>
      <Button size="lg" variant={tier.featured ? "primary" : "secondary"} className="mt-auto w-full">
        Book {tier.name}
      </Button>
      {/* Nick's note: bold type, big shadows and bg-white cards are what this studio stays away from. */}
      <p className="text-matter-small text-matter-fg-subtle">Nick's studio sets titles at 500 and labels at 600, never bold. Shadows are glows, not drops.</p>
    </motion.article>
  );
}

export function SettingsDialog() {
  const [name, setName] = useState("Nick");
  const [email, setEmail] = useState("nick@studio.example");
  const [notify, setNotify] = useState(true);
  const exit = useExit("responsive");
  void exit;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">Settings</Button>
      </DialogTrigger>
      <DialogContent className="flex w-full max-w-matter-reading flex-col gap-matter-gutter p-matter-gutter">
        <h2 className="text-matter-h3 text-matter-fg">Settings</h2>
        <p className="text-matter-body text-matter-fg-muted">How the studio reaches you. Changes save when you press Save.</p>
        <TextField label="Display name" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="flex items-center gap-matter-control text-matter-body text-matter-fg">
          <Checkbox checked={notify} onCheckedChange={(v) => setNotify(v === true)} />
          Email me when a project moves
        </label>
        <div className="flex justify-end gap-matter-control">
          <DialogClose asChild>
            <Button size="lg" variant="secondary">Cancel</Button>
          </DialogClose>
          <Button size="lg">Save</Button>
        </div>
        <button
          type="button"
          className={cn(
            "inline-flex h-matter-control-sm items-center rounded-matter-control px-matter-control-pad-sm",
            "font-matter-mono font-normal text-matter-caption text-matter-fg-subtle shadow-[inset_0_0_0_1px_var(--matter-line)]",
            "transition-colors duration-(--matter-dur-instant) ease-matter hover:text-matter-fg",
          )}
        >
          <Spinner />
          <span className="pl-matter-control">Syncing</span>
        </button>
        <kbd
          className="rounded-matter-control bg-matter-surface-2 px-matter-control-pad-sm text-[0.6875rem] text-matter-fg-subtle" // matter-allow: the spec's 11px kbd has no type token
        >
          Esc
        </kbd>
      </DialogContent>
    </Dialog>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex max-w-matter-content flex-col gap-matter-section px-matter-gutter py-matter-section font-matter-sans font-normal">
      <section className="flex max-w-matter-reading flex-col gap-matter-gutter">
        <h1 className="text-matter-display text-matter-fg">Pricing that fits how we work</h1>
        <p className="text-matter-reading text-matter-fg-muted">
          Three ways to work with the studio. Pick the one that matches the size of the build.
        </p>
        <SettingsDialog />
      </section>
      <section className="grid gap-matter-gutter md:grid-cols-3">
        {TIERS.map((tier, index) => (
          <PricingCard key={tier.name} tier={tier} index={index} />
        ))}
      </section>
      <div
        className={sheetClass(false) + " " + panelClass}
        style={{ borderRadius: "var(--matter-radius-surface)", boxShadow: "var(--matter-shadow-float)", color: "var(--matter-fg)" }}
      />
      <span className={chipClass + " " + sharedRow("text-matter-small")}>Draft</span>
      <div className="rounded-none bg-[color-mix(in_oklab,var(--matter-fg)_6%,transparent)] inset-shadow-matter-highlight shadow-none md:rounded-matter-pill" />
    </main>
  );
}
