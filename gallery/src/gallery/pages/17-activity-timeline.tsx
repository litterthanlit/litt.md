import { useState } from "react";
import { ActivityTimeline, type ActivityEvent } from "@/components/activity-timeline";
import { PlusIcon, RetryIcon } from "@/components/icons";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "activity-timeline",
  title: "Activity timeline",
  lede: "A clean, expressive Depth stream — simple at a glance, with rich details unfolding underneath.",
  order: 9.07,
  group: "Data",
  verbs: ["press", "select"],
  worlds: ["flat", "quiet", "calm"],
  summary:
    "A calm, expressive Depth timeline on pure white paper: clean single-line previews anchored to a 1px vertical rail and pure-white bordered icon tiles (color inside only — zero dots, zero duotone), a gliding ink filter pill on Depth's expressive spring, rolling event count, and smooth spring-unfolding drawers underneath that reveal deploy stage bars, diff ratios, click-to-copy token swatches, metrics, and command receipts. It belongs to Depth.",
  tiers: ["instant", "responsive", "expressive"],
  mechanism:
    "Switching filters glides the ink pill across tabs on Depth's expressive spring while the count rolls cleanly. Clicking any row scales its icon tile gently, rotates the chevron, and unfolds the detail tray underneath with animated bars or swatches. Newly logged events drop smoothly onto the rail. Under reduced motion every change lands immediately.",
};

export const docs: PageDocs = {
  components: ["activity-timeline"],
  exports: ["ActivityTimeline"],
  usage: `import { ActivityTimeline, type ActivityEvent } from "@/components/activity-timeline";

const EVENTS: ActivityEvent[] = [
  {
    id: "dep-1",
    group: "Today",
    kind: "deploy",
    title: "Production deploy live",
    actor: "Vercel · Nick",
    time: "15:04",
    status: "shipped",
    refLabel: "v0.7.4",
    visual: {
      type: "pipeline",
      target: "matterui.dev",
      stages: [
        { label: "Build", duration: "8.2s", weight: 8, tone: "blue" },
        { label: "Checks", duration: "6.1s", weight: 6, tone: "teal" },
        { label: "Bundle", duration: "5.4s", weight: 5, tone: "sky" },
        { label: "Edge", duration: "2.8s", weight: 3, tone: "ink" },
      ],
    },
    sha: "3c1c04e",
  },
];

<ActivityTimeline title="Release stream" events={EVENTS} filterable />`,
  use: [
    "Product changelogs, ship logs, deploy streams, PR histories, and studio audit trails inside Depth apps.",
    "When you want a calm, scannable list at rest where clicking any entry smoothly unfolds visual proof and receipts underneath.",
  ],
  skip: [
    "Another world's page. ActivityTimeline belongs to Depth and needs data-material=\"flat\" on <html>.",
    "Live step-by-step agent reasoning inside a chat turn. Use Agent timeline.",
    "Comparing multi-series numeric trends over weeks or months. Use Chart.",
  ],
  keyboard: [
    [["Tab"], "Moves across gliding filter tabs, expandable entries, swatch buttons, and copy-SHA controls."],
    [["Enter", "Space"], "Switches filters, unfolds or collapses an entry's details, or copies a SHA or swatch token."],
  ],
  a11y: [
    "Each date group renders a real ordered list (<ol>) named by its group heading.",
    "Status is always stated in words (Shipped, Merged, Live, Review, Failed) — never by color or a dot alone.",
    "Expandable rows are native buttons with aria-expanded; filter pills use tablist/tab semantics with aria-selected.",
    "Under reduced motion, the gliding pill, drawer unfold, and bar fills land immediately without animation.",
  ],
};

const STUDIO_EVENTS: ActivityEvent[] = [
  {
    id: "ev-deploy-193",
    group: "Today",
    kind: "deploy",
    title: "Production deploy live on matterui.dev",
    actor: "Vercel · Nick",
    time: "15:04",
    status: "shipped",
    refLabel: "v0.7.4",
    visual: {
      type: "pipeline",
      target: "matterui.dev",
      stages: [
        { label: "Build", duration: "8.2s", weight: 8, tone: "blue" },
        { label: "Checks", duration: "6.1s", weight: 6, tone: "teal" },
        { label: "Bundle", duration: "5.4s", weight: 5, tone: "sky" },
        { label: "Edge", duration: "2.8s", weight: 3, tone: "ink" },
      ],
    },
    metrics: { duration: "22.5s" },
    command: "node skills/matter-ui/scripts/check.mjs && npx vite build gallery",
    sha: "3c1c04e",
  },
  {
    id: "ev-pr-193",
    group: "Today",
    kind: "pr",
    title: "Merged Agent workspace & tactile shortcuts",
    actor: "Nick · GitHub",
    time: "15:03",
    status: "merged",
    refLabel: "PR #192",
    brand: "github",
    visual: {
      type: "diff",
      added: 3240,
      removed: 158,
      files: ["agent-workspace.tsx", "kbd.tsx", "tokens.css"],
    },
    command: "gh pr merge 192 --squash --delete-branch",
    sha: "f3423e5",
  },
  {
    id: "ev-linear-438",
    group: "Today",
    kind: "review",
    title: "Release 0.7 milestone cleared",
    actor: "Dana Kim · Linear",
    time: "13:18",
    refLabel: "LIN-438",
    brand: "linear",
    visual: {
      type: "progress",
      label: "All 3 tracked issues closed",
      done: 3,
      total: 3,
      members: ["NR", "DK", "MC"],
    },
    detail: "Signed off on 8px control radii, pure-white bordered icon tiles, and keyboard shortcut coverage.",
  },
  {
    id: "ev-figma-tokens",
    group: "Yesterday",
    kind: "release",
    title: "Figma palette v0.7 published",
    actor: "Mara Chen · Figma",
    time: "18:45",
    refLabel: "Tokens",
    brand: "figma",
    visual: {
      type: "swatches",
      items: [
        { label: "surface-1", tone: "surface" },
        { label: "surface-2", tone: "tray" },
        { label: "data-blue", tone: "blue" },
        { label: "data-sky", tone: "sky" },
        { label: "data-teal", tone: "teal" },
      ],
    },
    detail: "Click any swatch above to copy its CSS variable name.",
  },
  {
    id: "ev-sec-key",
    group: "Yesterday",
    kind: "security",
    title: "CI checks green & deploy key rotated",
    actor: "Studio policy",
    time: "11:10",
    refLabel: "SEC-19",
    visual: {
      type: "metrics",
      items: [
        { label: "Contrast pairs", value: "1,645", tone: "success" },
        { label: "Rules clean", value: "537", tone: "success" },
        { label: "Key TTL", value: "90d" },
      ],
    },
  },
];

const EXTRA_EVENTS: ActivityEvent[] = [
  {
    id: "ev-live-1",
    group: "Today",
    kind: "deploy",
    title: "Preview shipped for PR #194",
    actor: "Vercel Preview",
    time: "Now",
    status: "running",
    refLabel: "PR #194",
    visual: {
      type: "pipeline",
      target: "pr-194.vercel.app",
      stages: [
        { label: "Verify", duration: "9.1s", weight: 9, tone: "blue" },
        { label: "Bundle", duration: "6.4s", weight: 6, tone: "sky" },
        { label: "Preview", duration: "2.7s", weight: 3, tone: "teal" },
      ],
    },
    command: "npm run verify --prefix gallery",
    sha: "0e6777d",
  },
  {
    id: "ev-live-2",
    group: "Today",
    kind: "review",
    title: "Design review cleared in #design-reviews",
    actor: "Nick · Slack",
    time: "Now",
    brand: "slack",
    visual: {
      type: "metrics",
      items: [
        { label: "Reflow 320px", value: "0px", tone: "success" },
        { label: "Duotone tiles", value: "0", tone: "success" },
        { label: "CI checks", value: "22/22", tone: "success" },
      ],
    },
  },
];

const COMPACT_AUDIT: ActivityEvent[] = [
  {
    id: "aud-1",
    group: "Today",
    kind: "security",
    title: "API key sk_live_••84a2 created",
    actor: "Nick",
    time: "14:52",
    refLabel: "Write",
    sha: "key_84a2",
  },
  {
    id: "aud-2",
    group: "Today",
    kind: "deploy",
    title: "Dark-mode contrast check failed",
    actor: "GitHub Actions",
    time: "14:40",
    status: "failed",
    refLabel: "Run #842",
    detail: "Active tag measured 4.38:1 on dark block. Switched ink to foreground.",
    command: "npm run test:a11y --prefix gallery -- --shard 5/6",
  },
  {
    id: "aud-3",
    group: "Today",
    kind: "pr",
    title: "Contrast fix pushed",
    actor: "Nick · GitHub",
    time: "14:44",
    status: "merged",
    brand: "github",
    refLabel: "179e261",
    sha: "179e261",
  },
];

function StreamDemo() {
  const [events, setEvents] = useState<ActivityEvent[]>(STUDIO_EVENTS);
  const [cursor, setCursor] = useState(0);

  const logEvent = () => {
    const next = EXTRA_EVENTS[cursor % EXTRA_EVENTS.length];
    const unique: ActivityEvent = { ...next, id: `${next.id}-${cursor}` };
    setEvents((prev) => [unique, ...prev]);
    setCursor((c) => c + 1);
  };

  return (
    <div className="grid w-full max-w-2xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-caption text-fg-muted">
          Click any row to unfold its details, switch filters, or log a live event.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={logEvent}
            className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] bg-fg px-3 text-caption font-title text-surface-1 transition-[opacity,transform] duration-(--dur-instant) ease-matter hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:active:scale-[var(--press-scale)]"
          >
            <PlusIcon size={12} />
            <span>Log event</span>
          </button>
          {cursor > 0 && (
            <button
              type="button"
              onClick={() => {
                setEvents(STUDIO_EVENTS);
                setCursor(0);
              }}
              className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <RetryIcon size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <ActivityTimeline
        title="Release stream"
        subtitle="Deploys, merged PRs, design tokens and security checks"
        events={events}
        filterable
      />
    </div>
  );
}

function CompactDemo() {
  return (
    <div className="w-full max-w-2xl">
      <ActivityTimeline title="Security & CI audit" events={COMPACT_AUDIT} density="compact" />
    </div>
  );
}

const TILE_EVENTS: ActivityEvent[] = [
  {
    id: "tile-1",
    group: "Today",
    kind: "deploy",
    title: "Production deploy live",
    actor: "Vercel · Nick",
    time: "15:04",
    status: "shipped",
    visual: STUDIO_EVENTS[0].visual,
    sha: "3c1c04e",
  },
  {
    id: "tile-2",
    group: "Today",
    kind: "pr",
    title: "Merged Agent workspace",
    actor: "Nick · GitHub",
    time: "15:03",
    status: "merged",
    brand: "github",
    visual: STUDIO_EVENTS[1].visual,
    sha: "f3423e5",
  },
  {
    id: "tile-3",
    group: "Today",
    kind: "release",
    title: "Figma palette published",
    actor: "Mara Chen · Figma",
    time: "13:18",
    brand: "figma",
    visual: STUDIO_EVENTS[3].visual,
  },
];

function TimelineTile() {
  return (
    <div className="w-full">
      <ActivityTimeline events={TILE_EVENTS} density="compact" />
    </div>
  );
}

export default function ActivityTimelinePage() {
  return (
    <Page meta={meta} docs={docs} tile={<TimelineTile />}>
      <Stage
        title="Release & deploy stream"
        tier="expressive"
        align="start"
        code="StreamDemo"
        caption="Clean, quiet preview at rest with a gliding filter pill and rolling count. Click any row to unfold its deploy pipeline, diff ratio, token swatches, or command receipt underneath."
      >
        <StreamDemo />
      </Stage>

      <Stage
        title="Compact audit density"
        tier="instant"
        align="start"
        code="CompactDemo"
        caption="Tighter density for settings and ops logs — click any row to inspect its receipt."
      >
        <CompactDemo />
      </Stage>
    </Page>
  );
}
