import { useState } from "react";
import { PlanCard, type PlanBilling } from "@/components/plan-card";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "plan-card",
  title: "Plan card",
  lede: "One plan, a rolling price, and nothing extra.",
  order: 1.00015,
  group: "Commerce",
  verbs: ["select", "press"],
  worlds: ["flat"],
  summary:
    "A calm pricing card on one white Depth paper: the plan name beside a Monthly/Yearly segmented pill, the price as the one standing rolling figure, a short list of what is included, and one ink action pill. No ribbons, crossed-out prices or badge clutter. It belongs to Depth.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. Switching between Monthly and Yearly rolls only the changed digits of the price via RollingNumber and swaps the quiet billing line on the responsive tier. Pressing the action pill shrinks it to 0.96. Under reduced motion the price and note update immediately.",
};

export const docs: PageDocs = {
  components: ["plan-card"],
  exports: ["PlanCard"],
  usage: `import { PlanCard } from "@/components/plan-card";

<PlanCard
  name="Studio"
  monthlyPrice={24}
  yearlyPrice={19}
  yearlyNote="Billed yearly · save 20%"
  features={[
    "Unlimited personal sites",
    "Custom domains and SSL",
    "Direct email support",
  ]}
  actionLabel="Start Studio"
  onSelect={(billing) => console.log(billing)}
/>`,
  use: [
    "Indie software, studio memberships or paid newsletters where one clear plan and a calm Monthly/Yearly switch say everything.",
    "Pairing two PlanCards side by side (Starter and Studio) with a single shared billing state.",
  ],
  skip: [
    "Another world's page. PlanCard belongs to Depth's white paper on the grey ground, and needs data-material=\"flat\" on <html>.",
    "Enterprise feature-matrix tables with dozens of rows. Use a Table.",
  ],
  keyboard: [
    [["Tab"], "Moves across the Monthly/Yearly switch and the action pill."],
    [["←", "→"], "Switches between Monthly and Yearly inside the billing toggle."],
    [["Enter", "Space"], "Selects the plan on the action pill."],
  ],
  a11y: [
    "The card is a named section with a real radio-group Segmented control for billing period and a native list of included features.",
    "RollingNumber exposes the full formatted price as plain text to screen readers while hiding the animated digit slots.",
    "Billing and selection changes are announced once in a polite status region.",
    "Under reduced motion digits and billing notes change immediately.",
  ],
};

const STUDIO_FEATURES = ["Unlimited personal sites", "Custom domains and SSL", "Direct email support"];
const SOLO_FEATURES = ["One personal site", "Custom domain included", "Weekly backups"];

function StudioPlanDemo() {
  return (
    <PlanCard
      name="Studio"
      monthlyPrice={24}
      yearlyPrice={19}
      yearlyNote="Billed yearly · save 20%"
      features={STUDIO_FEATURES}
      actionLabel="Start Studio"
    />
  );
}

/** Self-running tile: toggles Monthly / Yearly calmly so the price figure rolls until a hand arrives. */
function PlanTile() {
  const [billing, setBilling] = useState<PlanBilling>("yearly");
  const run = useSelfRun((n) => setBilling(n % 2 === 0 ? "monthly" : "yearly"), { every: 2200, first: 1100 });
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <PlanCard
        name="Studio"
        monthlyPrice={24}
        yearlyPrice={19}
        yearlyNote="Billed yearly · save 20%"
        features={STUDIO_FEATURES}
        actionLabel="Start Studio"
        billing={billing}
        onBillingChange={setBilling}
      />
    </div>
  );
}

function PairPlanDemo() {
  const [billing, setBilling] = useState<PlanBilling>("yearly");
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <PlanCard
        name="Personal"
        monthlyPrice={12}
        yearlyPrice={9}
        yearlyNote="Billed yearly · save 25%"
        features={SOLO_FEATURES}
        actionLabel="Start Personal"
        billing={billing}
        onBillingChange={setBilling}
      />
      <PlanCard
        name="Studio"
        monthlyPrice={24}
        yearlyPrice={19}
        yearlyNote="Billed yearly · save 20%"
        features={STUDIO_FEATURES}
        actionLabel="Start Studio"
        billing={billing}
        onBillingChange={setBilling}
      />
    </div>
  );
}

export default function PlanCardPage() {
  return (
    <Page meta={meta} docs={docs} tile={<PlanTile />}>
      <Stage
        title="One plan"
        tier="responsive"
        code="StudioPlanDemo"
        caption="Switch between Monthly and Yearly to watch the price digits roll in place while the quiet billing note swaps underneath. Press Start Studio to toggle selection."
      >
        <StudioPlanDemo />
      </Stage>

      <Stage
        title="Two plans, shared billing"
        tier="responsive"
        code="PairPlanDemo"
        caption="Control billing from the parent so switching Monthly or Yearly on either card rolls both prices together."
      >
        <PairPlanDemo />
      </Stage>

      <TryIt
        of="PlanCard"
        component={PlanCard}
        props={{
          name: "Studio",
          monthlyPrice: 24,
          yearlyPrice: 19,
          yearlyNote: "Billed yearly · save 20%",
          features: STUDIO_FEATURES,
          actionLabel: "Start Studio",
        }}
        controls={["name", "actionLabel", "currency"]}
      />
    </Page>
  );
}
