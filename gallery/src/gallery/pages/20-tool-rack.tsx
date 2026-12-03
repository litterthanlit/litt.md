import { ToolRack, type ToolPermission } from "@/components/tool-rack";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "tool-rack",
  title: "Tool rack",
  lede: "A frameless Device agent tool and MCP permission matrix with recessed 3-way selector wells and signal lamps.",
  order: 0.98,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press"],
  summary:
    "Arm, gate, or disarm an agent's connected tools between crisp 1px hairlines. Each tool carries a tiny recessed lamp (orange strictly for Ask, monochrome for Auto, off for Off), a Geist Mono scope, and a concentric 3-way hardware selector well; Safe mode and Lock all keys sit beside a smoked-LCD armed readout. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Each tool's Off / Ask / Auto selector is a roving radiogroup inside a concentric 4px-inset aluminium well, taking one Tab stop per tool. Arrow keys or clicks switch modes with Device's tactile switch sound and update the live status readout immediately.",
};

export const docs: PageDocs = {
  components: ["tool-rack"],
  exports: ["ToolRack"],
  usage: `import { ToolRack } from "@/components/tool-rack";

// Needs data-material="device" on <html>.
<ToolRack title="Tool permissions" />`,
  use: [
    "Configuring autonomy and approval boundaries for an agent's filesystem, shell, git, and MCP tools under Device.",
    "Giving operators a single-tap Safe mode or Lock all hardware override.",
  ],
  skip: [
    "Simple on/off app connection lists without per-tool approval tiers—use ToolConnectors.",
    "Single binary preference toggles—use Switch.",
  ],
  keyboard: [
    [["Tab"], "Moves between each tool's 3-way permission well and the Safe mode / Lock all footer keys."],
    [["←", "→", "↑", "↓"], "Steps between Off, Ask, and Auto for the focused tool."],
    [["Home", "End"], "Jumps to Off or Auto for the focused tool."],
  ],
  a11y: [
    "Each tool row uses a native radiogroup with roving tabIndex so four tools take four Tab stops, not twelve.",
    "Orange appears strictly in recessed lamps for gated (Ask) tools, paired with the explicit Ask key label.",
    "Mode switches, Safe mode, and Lock all announce once in a polite live region.",
  ],
};

const MCP_SERVERS: ToolPermission[] = [
  { id: "github", name: "GitHub PRs", scope: "read, comment, review", mode: "auto" },
  { id: "linear", name: "Linear issues", scope: "triage, state update", mode: "ask" },
  { id: "postgres", name: "Postgres MCP", scope: "read-only analytics", mode: "auto" },
  { id: "deploy", name: "Vercel deploy", scope: "preview branches only", mode: "off" },
];

function WorkspaceToolsDemo() {
  return <ToolRack title="Tool permissions" />;
}

function McpRackDemo() {
  return <ToolRack title="MCP servers" tools={MCP_SERVERS} />;
}

export default function ToolRackPage() {
  return (
    <Page meta={meta} docs={docs} tile={<WorkspaceToolsDemo />}>
      <Stage
        title="Workspace tool permission matrix"
        tier="instant"
        size="lg"
        code="WorkspaceToolsDemo"
        caption="Switch individual tools between Off, Ask, and Auto, or press Safe mode and Lock all to clamp permissions at once."
      >
        <WorkspaceToolsDemo />
      </Stage>

      <Stage
        title="Connected MCP server rack"
        tier="instant"
        size="lg"
        code="McpRackDemo"
        caption="Use the same hardware patch-bay layout for external MCP connectors with monospace capability scopes."
      >
        <McpRackDemo />
      </Stage>

      <TryIt
        of="ToolRack"
        component={ToolRack}
        props={{ title: "Tool permissions" }}
        controls={["title"]}
      />
    </Page>
  );
}
