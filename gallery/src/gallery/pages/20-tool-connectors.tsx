import { useState } from "react";
import { ToolConnectors, type ToolConnectorItem } from "@/components/tool-connectors";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "tool-connectors",
  title: "Tool connectors",
  lede: "Connect or mute external agent tools with monochrome logos and switches.",
  order: 1.000015,
  group: "Agents",
  verbs: ["press", "drag"],
  worlds: ["flat"],
  summary:
    "An agent's connected apps and MCP tools on one white Depth paper: each integration pairs a monochrome vector mark (GitHub, Linear, Figma, Slack, Postgres, Notion, Browser, Terminal) with Depth's over-centre switch and a live connected count. It belongs to Depth.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. Clicking any row or dragging a switch over centre snaps the pill into full ink and flips that tool's logo badge from quiet grey to ink while updating the header count. Under reduced motion every switch settles at once.",
};

export const docs: PageDocs = {
  components: ["tool-connectors"],
  exports: ["ToolConnectors"],
  usage: `import { ToolConnectors } from "@/components/tool-connectors";

<ToolConnectors
  items={[
    { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/matter-ui", connected: true },
    { id: "linear", brand: "linear", name: "Linear", scope: "Design systems", connected: true },
    { id: "figma", brand: "figma", name: "Figma", scope: "Read frames", connected: false },
  ]}
/>`,
  use: [
    "Letting people grant or revoke which MCP servers and external apps an agent can reach during a run.",
    "Pairing recognizable monochrome app logos with real tactile switches instead of noisy multi-color badges.",
  ],
  skip: [
    "Another world's page. ToolConnectors belongs to Depth's white paper on the grey ground, and needs data-material=\"flat\" on <html>.",
    "Showing live calls the agent is executing right now. Use Tool use.",
  ],
  keyboard: [
    [["Tab"], "Moves across connector switches."],
    [["Space", "Enter"], "Connects or disconnects the focused tool."],
  ],
  a11y: [
    "Each row wraps Depth's accessible Switch (role=\"switch\" with aria-checked) across the full row height.",
    "Monochrome logos are decorative (aria-hidden); tool names and workspace scopes remain plain text.",
    "Changes announce via a polite live region (e.g. \"Figma connected\").",
  ],
};

const WORKSPACE_CONNECTORS: ToolConnectorItem[] = [
  { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/matter-ui", connected: true },
  { id: "linear", brand: "linear", name: "Linear", scope: "Issues & triage", connected: true },
  { id: "figma", brand: "figma", name: "Figma", scope: "Read frame tokens", connected: true },
  { id: "slack", brand: "slack", name: "Slack", scope: "#design-reviews", connected: false },
];

const DATA_CONNECTORS: ToolConnectorItem[] = [
  { id: "postgres", brand: "postgres", name: "Postgres", scope: "Read-only replica", connected: true },
  { id: "notion", brand: "notion", name: "Notion", scope: "Release notes", connected: false },
  { id: "terminal", brand: "terminal", name: "Terminal", scope: "Local sandbox", connected: true },
  { id: "browser", brand: "browser", name: "Browser", scope: "Headless QA", connected: false, disabled: true },
];

const TILE_CONNECTORS: ToolConnectorItem[] = [
  { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/matter-ui", connected: true },
  { id: "linear", brand: "linear", name: "Linear", scope: "Issues & triage", connected: true },
  { id: "figma", brand: "figma", name: "Figma", scope: "Read frame tokens", connected: false },
];

function ConnectorsDemo() {
  return <ToolConnectors title="Connectors" items={WORKSPACE_CONNECTORS} />;
}

/** Self-running tile: quietly flips Figma on and off on Flat's over-centre switch until a hand arrives. */
function ConnectorsTile() {
  const [connected, setConnected] = useState<string[]>(["github", "linear"]);
  const run = useSelfRun(
    (n) => setConnected(n % 2 === 0 ? ["github", "linear", "figma"] : ["github", "linear"]),
    { every: 2400, first: 1800 },
  );

  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <ToolConnectors title="Connectors" items={TILE_CONNECTORS} connectedIds={connected} onConnectedChange={setConnected} />
    </div>
  );
}

function DataConnectorsDemo() {
  return <ToolConnectors title="Environment tools" items={DATA_CONNECTORS} />;
}

export default function ToolConnectorsPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ConnectorsTile />}>
      <Stage
        title="Workspace apps"
        tier="responsive"
        code="ConnectorsDemo"
        caption="Click any row or drag a switch across centre: the pill and monochrome app logo flip into full ink together."
      >
        <ConnectorsDemo />
      </Stage>

      <Stage
        title="Sandbox & locked tools"
        tier="responsive"
        code="DataConnectorsDemo"
        caption="Covers Postgres, Notion, Terminal and Browser marks too; policy-locked connectors stay visible and disabled."
      >
        <DataConnectorsDemo />
      </Stage>

      <TryIt of="ToolConnectors" component={ToolConnectors} props={{ title: "Connectors", items: WORKSPACE_CONNECTORS }} controls={["title"]} />
    </Page>
  );
}
