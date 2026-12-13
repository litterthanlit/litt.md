import { useState } from "react";
import { ToolUse, type ToolUseItem } from "@/components/tool-use";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "tool-use",
  title: "Tool use",
  lede: "Agent tool calls with monochrome logos on one paper.",
  order: 1.00002,
  group: "Agents",
  verbs: ["press"],
  worlds: ["flat"],
  summary:
    "A run of agent tool calls on one white Depth paper, each anchored by a monochrome vector app logo (GitHub, Linear, Figma, Slack, Postgres, Terminal, Browser, Notion) in a pill badge that flips to full ink while running. Tap any call with details to open its payload in a quiet grey well. It belongs to Depth.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. The running call's logo badge stands in full ink and flips back to a grey bubble once finished on the instant tier. Expanding a call opens its payload well on Depth's responsive transition and turns the chevron a quarter turn. Under reduced motion every change lands at once.",
};

export const docs: PageDocs = {
  components: ["tool-use"],
  exports: ["ToolUse", "ToolLogo"],
  usage: `import { ToolUse } from "@/components/tool-use";

<ToolUse
  title="Using tools"
  items={[
    { id: "1", brand: "figma", tool: "Figma", action: "Read frame tokens", status: "done", meta: "0.4s" },
    { id: "2", brand: "github", tool: "GitHub", action: "Open PR #184", status: "running" },
    { id: "3", brand: "linear", tool: "Linear", action: "Move LIN-42 to review", status: "queued" },
  ]}
/>`,
  use: [
    "Showing which external apps and tools an agent is calling right now (GitHub, Linear, Figma, Slack, Postgres, Terminal) with recognizable monochrome marks.",
    "Letting people tap a finished or failed call to inspect the real query, diff or response without filling the page with raw JSON.",
  ],
  skip: [
    "Another world's page. ToolUse belongs to Depth's white paper on the grey ground, and needs data-material=\"flat\" on <html>.",
    "Streaming full terminal logs. Use a Log view.",
    "Asking for approval before running a destructive command. Use Agent status.",
  ],
  keyboard: [
    [["Tab"], "Moves across expandable tool call rows."],
    [["Enter", "Space"], "Opens or closes the focused call's payload details."],
  ],
  a11y: [
    "Every tool logo is decorative (aria-hidden) beside the tool's real name and action in plain text.",
    "State is always written in words (Running, Failed, Queued or elapsed time), never carried by color or a status dot.",
    "Expandable rows are native buttons with aria-expanded and 44px minimum height.",
    "Under reduced motion details open and close immediately.",
  ],
};

const DEMO_ITEMS: ToolUseItem[] = [
  {
    id: "figma",
    brand: "figma",
    tool: "Figma",
    action: "Read Pricing Frame tokens",
    status: "done",
    meta: "0.4s",
    detail: "radius.surface: 16px\npadding: 20px\ntype: figure-lg (44px)",
  },
  {
    id: "github",
    brand: "github",
    tool: "GitHub",
    action: "Push branch & open PR #184",
    status: "running",
    detail: "branch: flat-agent-tools\nfiles: 6 changed (+418 -12)",
  },
  {
    id: "linear",
    brand: "linear",
    tool: "Linear",
    action: "Link PR to LIN-42",
    status: "queued",
    detail: "state: In Review\nassignee: Nick",
  },
  {
    id: "slack",
    brand: "slack",
    tool: "Slack",
    action: "Post preview in #design",
    status: "queued",
  },
];

const STACK_ITEMS: ToolUseItem[] = [
  {
    id: "pg",
    brand: "postgres",
    tool: "Postgres",
    action: "Query active seats",
    status: "done",
    meta: "18ms",
    detail: "SELECT count(*) FROM seats WHERE active = true;\n→ 1,204 rows",
  },
  {
    id: "term",
    brand: "terminal",
    tool: "Terminal",
    action: "npm run verify",
    status: "done",
    meta: "3.2s",
    detail: "typecheck ok · 516 files clean · 154 rules passed",
  },
  {
    id: "notion",
    brand: "notion",
    tool: "Notion",
    action: "Update release notes",
    status: "failed",
    detail: "403 Forbidden: token missing write scope on Release Log",
  },
  {
    id: "browser",
    brand: "browser",
    tool: "Browser",
    action: "Capture 390px mobile shot",
    status: "done",
    meta: "1.1s",
  },
];

function ToolUseDemo() {
  return <ToolUse title="Using tools" items={DEMO_ITEMS} defaultOpenId="figma" />;
}

/** Self-running tile: advances the active ink logo badge smoothly across GitHub, Figma and Linear until touched. */
function tileItemsFor(active: number): ToolUseItem[] {
  const base: { id: string; brand: ToolUseItem["brand"]; tool: string; action: string; meta: string; detail: string }[] = [
    { id: "figma", brand: "figma", tool: "Figma", action: "Read frame tokens", meta: "0.4s", detail: "radius: 16px · padding: 20px" },
    { id: "github", brand: "github", tool: "GitHub", action: "Open PR #184", meta: "1.1s", detail: "flat-agent-tools -> main" },
    { id: "linear", brand: "linear", tool: "Linear", action: "Update LIN-42", meta: "0.3s", detail: "Status set to In Review" },
  ];
  return base.map((item, idx) => ({
    ...item,
    status: idx < active ? "done" : idx === active ? "running" : "queued",
    meta: idx < active ? item.meta : undefined,
  }));
}

function ToolUseTile() {
  const [step, setStep] = useState(1);
  const run = useSelfRun((n) => setStep((n + 2) % 4), { every: 2200, first: 1700 });
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <ToolUse title="Using tools" items={tileItemsFor(step)} />
    </div>
  );
}

function StackToolsDemo() {
  return <ToolUse title="Release checks" items={STACK_ITEMS} defaultOpenId="notion" />;
}

export default function ToolUsePage() {
  return (
    <Page meta={meta} docs={docs} tile={<ToolUseTile />}>
      <Stage
        title="Live tool run"
        tier="responsive"
        code="ToolUseDemo"
        caption="Each app carries a crisp monochrome vector mark inside a pill badge — grey bubble once finished, full ink while running. Click Figma, GitHub or Linear to open its call payload."
      >
        <ToolUseDemo />
      </Stage>

      <Stage
        title="Errors and more logos"
        tier="responsive"
        code="StackToolsDemo"
        caption="Built-in monochrome marks cover GitHub, Linear, Figma, Slack, Postgres, Terminal, Browser and Notion, or pass any custom logo node. Failed calls warn in danger words and keep their error payload one click away."
      >
        <StackToolsDemo />
      </Stage>

      <TryIt of="ToolUse" component={ToolUse} props={{ title: "Using tools", items: DEMO_ITEMS }} controls={["title"]} />
    </Page>
  );
}
