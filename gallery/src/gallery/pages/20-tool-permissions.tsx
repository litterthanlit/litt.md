import { useState } from "react";
import { ToolPermissions, type ToolPermissionItem } from "@/components/tool-permissions";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "tool-permissions",
  title: "Tool permissions",
  lede: "Which tools an agent may use, one switch each.",
  order: 0.01,
  group: "Agents",
  verbs: ["press", "drag"],
  worlds: ["flat", "device"],
  summary:
    "Which tools an agent may use. Each tool is a name in ink with its scope in grey, a grey app mark and one switch at the end; the switch alone says on or off. A locked tool says why in its scope line. It belongs to Depth.",
  summaryByWorld: {
    device: "Which tools an agent may use, as rows on a panel parted by hairlines: each tool a name in ink with its scope in mono, and a toggle key whose lamp says on or off.",
  },
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. Pressing a row or dragging its switch across centre allows or blocks that tool; only the switch changes. Under reduced motion every switch settles at once.",
  movesByWorld: {
    device: "Nothing moves on load. Pressing a row flips its toggle key with a detent, lights or darkens its lamp on the instant tier. Under reduced motion every key settles at once.",
  },
};

export const docs: PageDocs = {
  components: ["tool-permissions"],
  exports: ["ToolPermissions"],
  usage: `import { ToolPermissions } from "@/components/tool-permissions";

<ToolPermissions
  tools={[
    { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/matter-ui", allowed: true },
    { id: "linear", brand: "linear", name: "Linear", scope: "Issues and triage", allowed: true },
    { id: "figma", brand: "figma", name: "Figma", scope: "Read frames" },
    { id: "browser", brand: "browser", name: "Browser", scope: "Locked by your workspace", disabled: true },
  ]}
  label="Tools for this agent"
  onValueChange={(ids) => {}}
/>`,
  use: [
    "Letting people grant or revoke which MCP servers, apps and built-in tools an agent can reach during a run.",
    "Showing a policy the person cannot change: a locked tool stays in the list with its switch fixed, and its scope line says why.",
  ],
  skip: [
    "Showing the calls an agent is making right now. Use Tool call.",
    "Asking before one risky call runs. Use ToolApproval from Tool call, which asks at the moment it matters.",
  ],
  keyboard: [
    [["Tab"], "Moves across the switches."],
    [["Space", "Enter"], "Allows or blocks the focused tool."],
  ],
  a11y: [
    "Each row is a real switch (role=\"switch\" with aria-checked) across the full row height.",
    "App marks are decorative (aria-hidden); the tool's name and scope stay plain text, and the switch says on or off. The list is named by `label`.",
    "Each change is announced in a polite live region (\"Figma allowed\").",
  ],
  a11yByWorld: {
    device: [
      "Each row is a real switch (role=\"switch\" with aria-checked) across the full row height.",
      "The lamps are decorative (aria-hidden); the tool's name and scope stay plain text, and the switch says on or off. The list is named by `label`.",
      "Each change is announced in a polite live region (\"Figma allowed\").",
    ],
  },
};

const WORKSPACE_TOOLS: ToolPermissionItem[] = [
  { id: "github", brand: "github", name: "GitHub", scope: "litterthanlit/matter-ui", allowed: true },
  { id: "linear", brand: "linear", name: "Linear", scope: "Issues and triage", allowed: true },
  { id: "figma", brand: "figma", name: "Figma", scope: "Read frame tokens", allowed: true },
  { id: "slack", brand: "slack", name: "Slack", scope: "#design-reviews" },
];

const SANDBOX_TOOLS: ToolPermissionItem[] = [
  { id: "postgres", brand: "postgres", name: "Postgres", scope: "Read-only replica", allowed: true },
  { id: "notion", brand: "notion", name: "Notion", scope: "Release notes" },
  { id: "terminal", brand: "terminal", name: "Terminal", scope: "npm test, check", allowed: true },
  { id: "browser", brand: "browser", name: "Browser", scope: "Locked by your workspace", disabled: true },
];

const TILE_TOOLS: ToolPermissionItem[] = WORKSPACE_TOOLS.slice(0, 3).map((t) => ({ ...t, allowed: t.id !== "figma" }));

/** Self-running tile: quietly allows and blocks Figma until a hand arrives. */
function PermissionsTile() {
  const [allowed, setAllowed] = useState<string[]>(["github", "linear"]);
  const run = useSelfRun(
    (n) => setAllowed(n % 2 === 0 ? ["github", "linear", "figma"] : ["github", "linear"]),
    { every: 2400, first: 1800 },
  );
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <ToolPermissions tools={TILE_TOOLS} value={allowed} onValueChange={setAllowed} />
    </div>
  );
}

function WorkspaceToolsDemo() {
  return <ToolPermissions tools={WORKSPACE_TOOLS} />;
}

function SandboxToolsDemo() {
  return <ToolPermissions label="Sandbox tools" tools={SANDBOX_TOOLS} />;
}

export default function ToolPermissionsPage() {
  return (
    <Page meta={meta} docs={docs} tile={<PermissionsTile />}>
      <Stage
        title="Workspace tools"
        tier="responsive"
        code="WorkspaceToolsDemo"
        caption="Press any row or drag a switch across centre: the tool is allowed or blocked."
      >
        <WorkspaceToolsDemo />
      </Stage>

      <Stage
        title="Sandbox and locked tools"
        tier="responsive"
        code="SandboxToolsDemo"
        caption="A policy-locked tool stays in the list with its switch fixed, and its scope line says why."
      >
        <SandboxToolsDemo />
      </Stage>

      <TryIt of="ToolPermissions" component={ToolPermissions} props={{ label: "Tool permissions", tools: WORKSPACE_TOOLS }} controls={["label"]} />
    </Page>
  );
}
