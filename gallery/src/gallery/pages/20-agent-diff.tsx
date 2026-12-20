import { useState } from "react";
import { AgentDiff, type AgentDiffFile } from "@/components/agent-diff";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "agent-diff",
  title: "Agent diff",
  lede: "Changed files and monochrome diff hunks on one paper.",
  order: 1.000018,
  group: "Agents",
  verbs: ["press"],
  worlds: ["flat"],
  summary:
    "A compact file-changes and patch review card on one white Depth paper: touched files with tabular line counts, an expandable monochrome diff well (added lines in crisp ink on paper, removed lines muted with strikethrough), and optional Revert and Apply actions. It belongs to Depth.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. Clicking a file flips its icon badge to full ink, turns its chevron a quarter turn, and opens its monochrome diff hunk on Depth's responsive transition. Under reduced motion every hunk opens and closes at once.",
};

export const docs: PageDocs = {
  components: ["agent-diff"],
  exports: ["AgentDiff"],
  usage: `import { AgentDiff } from "@/components/agent-diff";

<AgentDiff
  title="File changes"
  defaultOpenId="prompt"
  files={[
    {
      id: "prompt",
      path: "components/prompt-box.tsx",
      added: 42,
      removed: 6,
      lines: [
        { type: "ctx", text: "const canSend = running || trimmed.length > 0;" },
        { type: "del", text: "return <button className=\"bg-accent\">Send</button>;" },
        { type: "add", text: "return <button className=\"bg-fg text-canvas\">Send</button>;" },
      ],
    },
  ]}
/>`,
  use: [
    "Reviewing the exact files and hunks an agent edited before applying or opening a pull request.",
    "Showing readable diffs in Depth without noisy multi-hue syntax highlighting.",
  ],
  skip: [
    "Another world's page. AgentDiff belongs to Depth's white paper on the grey ground, and needs data-material=\"flat\" on <html>.",
    "Side-by-side full-repository code review. Use a dedicated diff viewer.",
  ],
  keyboard: [
    [["Tab"], "Moves across expandable file rows and optional footer actions."],
    [["Enter", "Space"], "Opens or closes the focused file's diff hunk."],
  ],
  a11y: [
    "Every expandable file row is a native button with aria-expanded and 44px minimum height.",
    "Diff lines distinguish additions and removals by explicit + and - prefixes plus ink weight and strikethrough, never by color alone.",
    "Under reduced motion diff wells open and close immediately.",
  ],
};

const PATCH_FILES: AgentDiffFile[] = [
  {
    id: "prompt",
    path: "components/prompt-box.tsx",
    added: 48,
    removed: 4,
    lines: [
      { type: "ctx", text: "const canSend = running || trimmed.length > 0;" },
      { type: "del", text: "const tone = canSend ? \"bg-block\" : \"opacity-40\";" },
      { type: "add", text: "const tone = canSend ? \"bg-fg text-canvas\" : \"bg-block text-fg-subtle\";" },
    ],
  },
  {
    id: "usage",
    path: "components/usage-card.tsx",
    added: 18,
    removed: 6,
    lines: [
      { type: "del", text: "className=\"matter-paper grid gap-4\"" },
      { type: "add", text: "className=\"matter-paper grid grid-cols-1 gap-4\"" },
    ],
  },
  {
    id: "takes",
    path: "play-object/takes.ts",
    added: 3,
    removed: 0,
    lines: [
      { type: "ctx", text: "flat: [" },
      { type: "add", text: "  \"prompt-box\", \"tool-permissions\", \"agent-diff\"," },
    ],
  },
];

const TILE_FILES: AgentDiffFile[] = [
  {
    id: "prompt",
    path: "prompt-box.tsx",
    added: 48,
    removed: 4,
    lines: [
      { type: "del", text: "className=\"bg-block\"" },
      { type: "add", text: "className=\"bg-fg text-canvas\"" },
    ],
  },
  {
    id: "usage",
    path: "usage-card.tsx",
    added: 18,
    removed: 6,
    lines: [
      { type: "del", text: "grid gap-4" },
      { type: "add", text: "grid grid-cols-1 gap-4" },
    ],
  },
  {
    id: "takes",
    path: "takes.ts",
    added: 3,
    removed: 0,
    lines: [{ type: "add", text: "\"prompt-box\", \"tool-permissions\", \"agent-diff\"" }],
  },
];

function AgentDiffDemo() {
  return <AgentDiff title="File changes" files={PATCH_FILES} defaultOpenId="prompt" />;
}

/** Self-running tile: cycles cleanly between the collapsed file list and the first hunk until touched. */
function AgentDiffTile() {
  const [openId, setOpenId] = useState<string | null>(null);
  const run = useSelfRun((n) => setOpenId(n % 2 === 0 ? "prompt" : null), { every: 2400, first: 1800 });

  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <AgentDiff title="File changes" files={TILE_FILES} openId={openId} onOpenChange={setOpenId} />
    </div>
  );
}

function ReviewPatchDemo() {
  const [applied, setApplied] = useState(false);
  return (
    <AgentDiff
      title="Patch ready"
      files={PATCH_FILES.slice(0, 2)}
      defaultOpenId="usage"
      applied={applied}
      onApply={() => setApplied(true)}
      onRevert={() => setApplied(false)}
    />
  );
}

export default function AgentDiffPage() {
  return (
    <Page meta={meta} docs={docs} tile={<AgentDiffTile />}>
      <Stage
        title="Monochrome diff hunks"
        tier="responsive"
        code="AgentDiffDemo"
        caption="Tap any touched file to open its monochrome diff well: additions lift on paper in ink, removals read muted with strikethrough."
      >
        <AgentDiffDemo />
      </Stage>

      <Stage
        title="Review with Apply & Revert"
        tier="responsive"
        code="ReviewPatchDemo"
        caption="Pass onApply and onRevert when a patch needs one final sign-off before landing."
      >
        <ReviewPatchDemo />
      </Stage>

      <TryIt of="AgentDiff" component={AgentDiff} props={{ title: "File changes", files: PATCH_FILES }} controls={["title", "applied"]} />
    </Page>
  );
}
