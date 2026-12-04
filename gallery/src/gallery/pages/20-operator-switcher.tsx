import { OperatorSwitcher, type OperatorAccount } from "@/components/operator-switcher";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "operator-switcher",
  title: "Operator switcher",
  lede: "A frameless Device user, workspace, and agent-account switcher with cobalt keyboard selection and a smoked-LCD session readout.",
  order: 0.86,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press"],
  summary:
    "Switch active human seats, team workspaces, and automated service accounts on a clean frameless screen parted by 1px hairlines. Arrow keys step Device's cobalt selection bar through the seat list while a smoked-LCD readout tracks the current operator, role, and lock state; Switch and Lock hardware keys commit changes with tactile detents. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "The active operator header holds a monochrome monogram, workspace name, and compact smoked-LCD status readout over a single-tab-stop listbox with zero dead space between rows. Recessed lamps pair with explicit presence words, orange lights strictly when an operator is reviewing, and Lock suspends the current seat without leaving the panel.",
};

export const docs: PageDocs = {
  components: ["operator-switcher"],
  exports: ["OperatorSwitcher"],
  usage: `import { OperatorSwitcher } from "@/components/operator-switcher";

// Needs data-material="device" on <html>.
<OperatorSwitcher defaultActiveId="u-nick" />`,
  use: [
    "Switching between human accounts, team workspaces, and agent service seats inside a Device workstation.",
    "Locking an operator session or inspecting presence state with one hardware key press.",
  ],
  skip: [
    "Managing roles, invites, and licensed seat capacity across a team—use TeamRoster.",
    "Running arbitrary slash commands or global search—use CommandMenu.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Steps the cobalt selection bar through available human and agent accounts."],
    [["Enter", "Space"], "Commits the highlighted account as the active operator session."],
    [["Home", "End"], "Jumps to the first or last account in the list."],
  ],
  a11y: [
    "Native listbox with aria-activedescendant keeps the seat list to one Tab stop.",
    "Presence and active role are always spoken and printed in words beside the recessed lamp.",
    "Session switches and lock toggles announce once in a polite status region.",
  ],
};

const AGENT_ACCOUNTS: OperatorAccount[] = [
  { id: "a-ci", initials: "CI", name: "Release Bot", workspace: "prod-deploy", role: "Deployer", kind: "agent", presence: "online" },
  { id: "a-qa", initials: "QA", name: "Verifier Agent", workspace: "eval-lab", role: "Auditor", kind: "agent", presence: "reviewing" },
  { id: "a-nick", initials: "NK", name: "Nick", workspace: "studio-main", role: "Owner", kind: "human", presence: "online" },
];

function OperatorSwitcherDemo() {
  return <OperatorSwitcher defaultActiveId="u-nick" />;
}

function AgentSessionDemo() {
  return <OperatorSwitcher accounts={AGENT_ACCOUNTS} defaultActiveId="a-ci" />;
}

export default function OperatorSwitcherPage() {
  return (
    <Page meta={meta} docs={docs} tile={<OperatorSwitcherDemo />}>
      <Stage
        title="Workspace & seat switcher"
        tier="instant"
        size="lg"
        code="OperatorSwitcherDemo"
        caption="Highlight any operator or service bot with arrow keys or a click, press Switch to change the active seat, or press Lock to hold the session."
      >
        <OperatorSwitcherDemo />
      </Stage>

      <Stage
        title="Service-agent session view"
        tier="instant"
        size="lg"
        code="AgentSessionDemo"
        caption="Automated deployers and audit bots sit alongside human owners with explicit role words and a monochrome smoked-LCD readout."
      >
        <AgentSessionDemo />
      </Stage>

      <TryIt
        of="OperatorSwitcher"
        component={OperatorSwitcher}
        props={{ defaultActiveId: "u-nick" }}
        controls={[{ name: "defaultActiveId", options: ["u-nick", "u-maya", "u-sam", "u-bot"] }]}
      />
    </Page>
  );
}
