import { QuotaDeck, type QuotaMember } from "@/components/quota-deck";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "quota-deck",
  title: "Quota deck",
  lede: "A frameless Device per-user and per-agent spend quota instrument with a 20-segment smoked-LCD meter, cobalt share highlighting, and cap steppers.",
  order: 0.9,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Monitor team and automated-agent monthly spend on a frameless screen parted by 1px hairlines. A 20-segment smoked-LCD bar meter recessed 4px inside an aluminium well highlights the selected member's share in cobalt while − and + hardware keys tune monthly caps in $25 steps beside a latching Hard cap key. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "The recessed meter uses role=\"meter\" with explicit tabular totals and shifts to signal red once workspace spend reaches 85%. Selecting any human or agent seat in the zero-gap listbox highlights its exact segment span on the glass and binds the footer cap steppers and smoked-LCD CAP readout to that seat.",
};

export const docs: PageDocs = {
  components: ["quota-deck"],
  exports: ["QuotaDeck"],
  usage: `import { QuotaDeck } from "@/components/quota-deck";

// Needs data-material="device" on <html>.
<QuotaDeck title="Team quotas" workspaceBudget={500} />`,
  use: [
    "Allocating monthly token or spend caps across humans and background agents in one Device console.",
    "Inspecting who drives workspace utilization and latching hard spend stops per seat.",
  ],
  skip: [
    "Measuring a single agent turn's context-window token buckets—use ContextMeter.",
    "Managing seat invites and workspace permission roles—use TeamRoster.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Moves the cobalt selection bar and highlights that member's share on the smoked-LCD meter."],
    [["Home", "End"], "Jumps to the first or last operator in the quota list."],
    [["Tab"], "Moves from the list to the − / + cap stepper keys and Hard cap toggle."],
  ],
  a11y: [
    "The 20-segment smoked-LCD bar exposes native meter semantics with exact spent, budget, and free values.",
    "Load state (Nominal, Watch, Ceiling) is printed in words beside the recessed header lamp.",
    "Hard cap uses aria-pressed and every cap adjustment announces once in a polite status region.",
  ],
};

const HIGH_LOAD_QUOTAS: QuotaMember[] = [
  { id: "h1", initials: "RB", name: "Release Bot", kind: "agent", spentUsd: 175, capUsd: 175, hardCap: true },
  { id: "h2", initials: "NK", name: "Nick", kind: "human", spentUsd: 140, capUsd: 200, hardCap: false },
  { id: "h3", initials: "VA", name: "Verifier Agent", kind: "agent", spentUsd: 120, capUsd: 125, hardCap: true },
];

function QuotaDeckDemo() {
  return <QuotaDeck title="Team quotas" workspaceBudget={500} />;
}

function HighSpendQuotaDemo() {
  return <QuotaDeck title="Prod compute pool" workspaceBudget={500} members={HIGH_LOAD_QUOTAS} />;
}

export default function QuotaDeckPage() {
  return (
    <Page meta={meta} docs={docs} tile={<QuotaDeckDemo />}>
      <Stage
        title="Per-user & per-agent spend quotas"
        tier="instant"
        size="lg"
        code="QuotaDeckDemo"
        caption="Select any human or agent seat to highlight its share on the 20-segment smoked-LCD bar, then step its cap with − / + or latch Hard cap."
      >
        <QuotaDeckDemo />
      </Stage>

      <Stage
        title="Ceiling warning readout"
        tier="instant"
        size="lg"
        code="HighSpendQuotaDemo"
        caption="Past 85% utilization, the header lamp and meter switch to signal red and print Ceiling beside the standing tabular total."
      >
        <HighSpendQuotaDemo />
      </Stage>

      <TryIt
        of="QuotaDeck"
        component={QuotaDeck}
        props={{ title: "Team quotas", workspaceBudget: 500 }}
        controls={["title", { name: "workspaceBudget", type: "number", min: 350, max: 1000, step: 50 }]}
      />
    </Page>
  );
}
