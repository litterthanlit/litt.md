import { ApprovalChain, type ApprovalStep } from "@/components/approval-chain";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "approval-chain",
  title: "Approval chain",
  lede: "A frameless Device multi-user sign-off and escalation rail with recessed blocking lamps, Sign off keys, and a smoked-LCD quorum readout.",
  order: 0.88,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Track who approved, who is blocking, and what happens next for sensitive agent releases on a frameless hairline rail. Arrow keys step Device's cobalt bar across ordered sign-off stages while orange lamps mark strictly the blocking reviewer; Sign off, Request change, and Reset keys update quorum live beside a smoked-LCD readout. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Each sign-off stage sits in a single-tab-stop listbox with zero dead space between rows and hairline sequence cues. Completing quorum advances queued auto-deploy stages and flips the smoked-LCD readout from waiting to QUORUM MET with Web Audio detents only in answer to a hand.",
};

export const docs: PageDocs = {
  components: ["approval-chain"],
  exports: ["ApprovalChain"],
  usage: `import { ApprovalChain } from "@/components/approval-chain";

// Needs data-material="device" on <html>.
<ApprovalChain action="Deploy release 2026.12 to prod" quorum={2} />`,
  use: [
    "Requiring multi-reviewer human sign-off before an agent merges, deploys, or rotates production secrets.",
    "Showing blocking reviewers, escalation order, and live quorum state in one compact Device deck.",
  ],
  skip: [
    "Reviewing line-by-line file diff hunks before approving a single patch—use PatchGate.",
    "Managing workspace-wide user roles and seat counts—use TeamRoster.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Steps the cobalt selection bar through ordered sign-off stages."],
    [["Home", "End"], "Jumps to the first or last reviewer in the chain."],
    [["Tab"], "Moves from the reviewer list to the Sign off, Request change, and Reset hardware keys."],
  ],
  a11y: [
    "Single-tab-stop listbox with aria-activedescendant keeps keyboard traversal crisp.",
    "Every reviewer state is printed in explicit words (Approved, Waiting, Queued, Changes) beside its recessed lamp.",
    "Sign-offs, change requests, and resets announce once in a polite status region.",
  ],
};

const ESCALATED_CHAIN: ApprovalStep[] = [
  { id: "e1", initials: "AG", reviewer: "Migration Agent", role: "Schema diff", status: "approved", stamp: "11:04" },
  { id: "e2", initials: "MY", reviewer: "Maya Chen", role: "DB owner", status: "changes", stamp: "Changes" },
  { id: "e3", initials: "NK", reviewer: "Nick", role: "Security lead", status: "waiting", stamp: "Waiting" },
];

function ApprovalChainDemo() {
  return <ApprovalChain action="Deploy release 2026.12 to prod" quorum={2} />;
}

function ChangesRequestedDemo() {
  return <ApprovalChain action="Run prod billing migration" quorum={2} steps={ESCALATED_CHAIN} />;
}

export default function ApprovalChainPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ApprovalChainDemo />}>
      <Stage
        title="Production sign-off rail"
        tier="instant"
        size="lg"
        code="ApprovalChainDemo"
        caption="Select Nick's blocking step and press Sign off to meet quorum and advance Prod Gate, or press Request change to hold the release."
      >
        <ApprovalChainDemo />
      </Stage>

      <Stage
        title="Held for changes"
        tier="instant"
        size="lg"
        code="ChangesRequestedDemo"
        caption="A red recessed lamp flags a reviewer who requested changes while orange marks the remaining waiting sign-off."
      >
        <ChangesRequestedDemo />
      </Stage>

      <TryIt
        of="ApprovalChain"
        component={ApprovalChain}
        props={{ action: "Deploy release 2026.12 to prod", quorum: 2 }}
        controls={["action", { name: "quorum", type: "number", min: 1, max: 3, step: 1 }]}
      />
    </Page>
  );
}
