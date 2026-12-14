/**
 * Pricing (/pricing): calm, editorial Matter UI licensing page.
 * Dynamic catalog counts, Annual / Lifetime billing toggle via Matter's Segmented control, three clear tiers
 * (Free MIT core, Pro, Team), and an honest FAQ accordion.
 */
import { useMemo, useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/accordion";
import { Button } from "@/components/button";
import { ArrowUpRightIcon, CheckIcon } from "@/components/icons";
import { Segmented } from "@/components/segmented";
import { Tag } from "@/components/tag";
import { sectionCounts, type CatalogSection } from "../catalog";
import type { PageMeta } from "../kit";
import { routeHref } from "../route";

export const meta: PageMeta = {
  id: "pricing",
  title: "Pricing",
  lede: "MIT core primitives free forever. Pro adds composed blocks, desktop screens, special instruments, all six worlds, and hosted MCP.",
  order: 0.85,
  wall: true,
  summary:
    "Matter UI pricing: MIT-licensed core components and CLI free forever, plus Pro and Team licenses for blocks, screens, special components, all six worlds, and hosted MCP.",
  tiers: ["instant", "responsive"],
};

type Billing = "annual" | "lifetime";

const STAT_LINKS: readonly { key: CatalogSection; label: string; route: string }[] = [
  { key: "components", label: "Components", route: "flat/components" },
  { key: "blocks", label: "Blocks", route: "blocks" },
  { key: "screens", label: "Screens", route: "screens" },
  { key: "special", label: "Special Components", route: "special" },
];

const FREE_ITEMS = [
  "Core MIT components with full keyboard and screen-reader support",
  "Starter blocks (Sign in, Activity)",
  "Depth base tokens and Tailwind v4 theme",
  "shadcn CLI registry install and llms.txt docs",
  "Light, dark, and reduced-motion support out of the box",
];

const PRO_ITEMS = [
  "Everything in Free",
  "All Pro data tables, charts, pickers, and overlays",
  "Full Blocks, Screens, and Special Components library",
  "All 6 design worlds (Depth, Press, Device, Plain, Rack, Heat)",
  "Hosted OAuth MCP server for Claude, Cursor, and Codex",
  "Matter UI design skill and automated rule linter",
];

const TEAM_ITEMS = [
  "Everything in Pro",
  "Up to 10 designer and engineer seats",
  "Shared commercial license for unlimited SaaS and client projects",
  "Shared hosted MCP access for team editors and CI workflows",
  "Priority access as new screens, blocks, and worlds land",
];

const FAQS: readonly { id: string; q: string; a: string }[] = [
  {
    id: "cli",
    q: "How does CLI installation work?",
    a: "Every component, block, and screen installs straight into your repository via the shadcn CLI (npx shadcn@latest add @matter/<name>). You own plain React and Tailwind v4 source files with zero opaque runtime lock-in.",
  },
  {
    id: "ai-mcp",
    q: "Does Matter UI work with AI tools and MCP?",
    a: "Yes. Free users get llms.txt, per-component Markdown docs, and the public shadcn MCP registry today. Pro adds a hosted OAuth MCP server covering all Pro blocks, screens, and worlds alongside the Matter UI design skill and rule linter.",
  },
  {
    id: "license",
    q: "What does the commercial license cover?",
    a: "Core components are MIT licensed for any personal or commercial project. Pro covers one builder across unlimited production apps and client work; Team extends the same commercial rights to up to 10 seats. Neither license allows repackaging Matter UI as a competing component library or template marketplace.",
  },
  {
    id: "updates",
    q: "How do Annual and Lifetime updates work?",
    a: "Annual includes twelve months of new components, blocks, screens, worlds, and hosted MCP access; code you install during your subscription stays yours forever. Lifetime is a single payment covering every future update without renewal.",
  },
  {
    id: "preview",
    q: "Can I test Pro pieces before purchasing?",
    a: "Yes. Every component, block, desktop screen, special instrument, and world is live in this gallery right now so you can test keyboard navigation, light and dark themes, reduced motion, and mobile reflow before checkout opens.",
  },
];

const EXPLORE_CTA =
  "matter-target relative inline-flex h-control-md w-full items-center justify-center gap-2 rounded-control bg-block px-control-pad-md text-body font-title text-fg shadow-(--block-lift) select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "in-[[data-material=flat]]:rounded-pill in-[[data-material=flat]]:bg-surface-3 in-[[data-material=flat]]:shadow-none forced-colors:border";

function FeatureList({ items }: { items: readonly string[] }) {
  return (
    <ul className="grid gap-2.5 text-small text-fg-muted">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5">
          <CheckIcon size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-fg" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PricingPage() {
  const [billing, setBilling] = useState<Billing>("annual");
  const counts = useMemo(() => sectionCounts(), []);

  const proPrice = billing === "annual" ? "$149" : "$249";
  const proUnit = billing === "annual" ? "/ year" : "lifetime";
  const teamPrice = billing === "annual" ? "$449" : "$799";
  const teamUnit = billing === "annual" ? "/ year · up to 10 seats" : "lifetime · up to 10 seats";

  return (
    <article aria-labelledby="page-pricing" className="grid gap-14 pb-24">
      <header className="grid gap-8">
        <div className="grid gap-3">
          <h1 id="page-pricing" tabIndex={-1} className="text-h1 text-balance text-fg outline-none">
            Free core. Pro depth.
          </h1>
          <p className="max-w-(--measure) text-reading text-fg-muted">{meta.lede}</p>
        </div>

        <nav aria-label="Library overview" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STAT_LINKS.map((stat) => (
            <a
              key={stat.key}
              href={routeHref(stat.route)}
              className="matter-target group relative grid content-between gap-2 rounded-surface bg-surface-1 p-4 outline-1 -outline-offset-1 outline-line transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus in-[[data-material=flat]]:outline-0 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-small text-fg-muted">{stat.label}</span>
                <ArrowUpRightIcon
                  size={14}
                  aria-hidden="true"
                  className="shrink-0 text-fg-subtle transition-colors duration-(--dur-instant) ease-matter group-hover:text-fg"
                />
              </div>
              <span className="text-figure text-fg tabular-nums">{counts[stat.key]}</span>
            </a>
          ))}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <Segmented
            legend="Billing interval"
            size="sm"
            value={billing}
            onValueChange={setBilling}
            options={[
              { value: "annual", label: "Annual" },
              { value: "lifetime", label: "Lifetime" },
            ]}
          />
          <p className="text-small text-fg-muted">
            Every component, block, and screen is open to browse and test live right now.
          </p>
        </div>
      </header>

      <section aria-label="Plans" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="grid content-between gap-8 rounded-surface bg-surface-1 p-6 outline-1 -outline-offset-1 outline-line in-[[data-material=flat]]:outline-0">
          <div className="grid gap-6">
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-h3 text-fg">Free</h2>
                <Tag status="neutral">MIT</Tag>
              </div>
              <p className="flex items-baseline gap-1.5">
                <span className="text-figure text-fg tabular-nums">$0</span>
                <span className="text-small text-fg-muted">forever</span>
              </p>
              <p className="text-small text-fg-muted">
                Core primitives, Depth base tokens, and the full CLI workflow.
              </p>
            </div>
            <FeatureList items={FREE_ITEMS} />
          </div>

          <div className="grid gap-2">
            <a href={routeHref("flat/components")} className={EXPLORE_CTA}>
              <span>Explore components</span>
            </a>
            <p className="text-center text-caption font-normal text-fg-subtle">
              No account required to install.
            </p>
          </div>
        </div>

        <div
          data-answer=""
          className="grid content-between gap-8 rounded-surface bg-surface-2 p-6 outline-1 -outline-offset-1 outline-line-strong in-[[data-material=flat]]:bg-surface-3 in-[[data-material=flat]]:outline-0"
        >
          <div className="grid gap-6">
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-h3 text-fg">Pro</h2>
                <Tag>Full library</Tag>
              </div>
              <p className="flex flex-wrap items-baseline gap-1.5">
                <span className="text-figure text-fg tabular-nums">{proPrice}</span>
                <span className="text-small text-fg-muted">{proUnit}</span>
              </p>
              <p className="text-small text-fg-muted">
                For individual builders shipping complete products and agent workspaces.
              </p>
            </div>
            <FeatureList items={PRO_ITEMS} />
          </div>

          <div className="grid gap-2">
            <Button variant="primary" size="md" block disabled>
              Checkout opens soon
            </Button>
            <p className="text-center text-caption font-normal text-fg-muted">
              All Pro pieces are live to test in the gallery today.
            </p>
          </div>
        </div>

        <div className="grid content-between gap-8 rounded-surface bg-surface-1 p-6 outline-1 -outline-offset-1 outline-line in-[[data-material=flat]]:outline-0">
          <div className="grid gap-6">
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-h3 text-fg">Team</h2>
                <Tag status="neutral">Up to 10 seats</Tag>
              </div>
              <p className="flex flex-wrap items-baseline gap-1.5">
                <span className="text-figure text-fg tabular-nums">{teamPrice}</span>
                <span className="text-small text-fg-muted">{teamUnit}</span>
              </p>
              <p className="text-small text-fg-muted">
                Shared commercial license and hosted MCP access for product teams.
              </p>
            </div>
            <FeatureList items={TEAM_ITEMS} />
          </div>

          <div className="grid gap-2">
            <Button variant="secondary" size="md" block disabled>
              Checkout opens soon
            </Button>
            <p className="text-center text-caption font-normal text-fg-subtle">
              Shared team licensing opens alongside Pro.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="pricing-faq" className="grid max-w-content gap-5">
        <h2 id="pricing-faq" className="text-h2 text-fg">
          Questions
        </h2>
        <Accordion type="single" collapsible headingLevel={3}>
          {FAQS.map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </article>
  );
}
