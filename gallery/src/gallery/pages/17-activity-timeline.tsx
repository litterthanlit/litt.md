import { useState } from "react";
import { ActivityTimeline, type ActivityEvent } from "@/components/activity-timeline";
import { PlusIcon, RetryIcon } from "@/components/icons";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "activity-timeline",
  title: "Activity timeline",
  lede: "A visual chronological product stream on pure white paper — deploy strips, diff bars, token swatches and audit logs.",
  order: 9.07,
  group: "Data",
  verbs: ["press", "select"],
  worlds: ["flat"],
  summary:
    "A visual Flat timeline for changelogs, deploys, pull requests and studio audit feeds on pure white paper: a proportional cadence strip, desktop time gutter, 1px hairline vertical rail, pure-white bordered icon tiles with color inside only (zero dots, zero duotone), inline pure-2D visuals (deploy pipelines, diff bars, token swatches, milestone progress, and metric tiles), and expandable receipts with copyable SHAs. It belongs to Flat.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. Filtering updates the cadence strip and rolling count immediately, clicking a row opens its receipt on Flat's responsive spring, and newly logged events glide onto the rail via AnimatePresence. Under reduced motion every change lands at once.",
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
    title: "Production deploy live on littmd.vercel.app",
    summary: "Cool-gray Press tokens, PressLoader, and non-duotone icons",
    actor: "Vercel · triggered by Nick",
    time: "15:04",
    status: "shipped",
    refLabel: "v0.7.4",
    visual: {
      type: "pipeline",
      target: "littmd.vercel.app",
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

<ActivityTimeline
  title="Studio release stream"
  subtitle="Production deploys, merged PRs and design milestones"
  events={EVENTS}
  filterable
/>`,
  use: [
    "Product changelogs, deploy streams, pull request histories, and design token releases inside Flat apps.",
    "When each event carries a quick visual artifact (deploy stages, diff ratio, token swatches, or milestone progress) plus an optional expandable receipt.",
  ],
  skip: [
    "Another world's page. ActivityTimeline belongs to Flat and needs data-material=\"flat\" on <html>.",
    "Live step-by-step agent reasoning inside a chat turn. Use Agent timeline.",
    "Comparing multi-series time data over weeks or months. Use Chart.",
  ],
  keyboard: [
    [["Tab"], "Moves across filter tabs, expandable entries, and copy-SHA controls."],
    [["Enter", "Space"], "Activates the focused filter tab or expands and collapses an entry's receipt."],
  ],
  a11y: [
    "Each date group renders a real ordered list (<ol>) named by its group heading.",
    "Status is always stated in words (Shipped, Merged, Running, Needs review, Failed) — never by color or a dot alone.",
    "Expandable rows are native buttons with aria-expanded; filter pills use tablist/tab semantics with aria-selected.",
    "Command receipts wrap cleanly without keyboard-trapped horizontal scroll containers, and under reduced motion every change lands immediately.",
  ],
};

const STUDIO_EVENTS: ActivityEvent[] = [
  {
    id: "ev-deploy-193",
    group: "Today",
    kind: "deploy",
    title: "Production deploy live on littmd.vercel.app",
    summary: "Cool-gray Press tokens, PressLoader, and pure-white icon tiles",
    actor: "Vercel · triggered by Nick",
    time: "15:04",
    status: "shipped",
    refLabel: "v0.7.4",
    visual: {
      type: "pipeline",
      target: "littmd.vercel.app",
      stages: [
        { label: "Build", duration: "8.2s", weight: 8, tone: "blue" },
        { label: "Checks", duration: "6.1s", weight: 6, tone: "teal" },
        { label: "Bundle", duration: "5.4s", weight: 5, tone: "sky" },
        { label: "Edge", duration: "2.8s", weight: 3, tone: "ink" },
      ],
    },
    metrics: { added: 145, removed: 146, duration: "22.5s" },
    detail: "All 1,645 contrast pairs, 156 APCA text pairs, and production bundles verified clean before promoting to production.",
    command: "node skills/litt-md/scripts/check.mjs && npx vite build gallery",
    sha: "3c1c04e",
  },
  {
    id: "ev-pr-193",
    group: "Today",
    kind: "pr",
    title: "Merged PR #193: Press agent workspace & tactile loaders",
    summary: "Added PressLoader and PressAgentWorkspace, unified icon tiles across worlds",
    actor: "Nick · GitHub",
    time: "15:03",
    status: "merged",
    refLabel: "PR #193",
    brand: "github",
    visual: {
      type: "diff",
      added: 3240,
      removed: 158,
      files: ["press-loader.tsx", "press-agent-workspace.tsx", "tokens.css"],
    },
    metrics: { added: 3240, removed: 158, duration: "2m 14s" },
    detail: "Squashed 4 commits into main and deleted remote branch press-agent-workspace.",
    command: "gh pr merge 193 --squash --delete-branch",
    sha: "f3423e5",
  },
  {
    id: "ev-linear-438",
    group: "Today",
    kind: "review",
    title: "Linear milestone Release 0.7 marked ready",
    summary: "All 3 tracked issues closed · Flat timeline and studio settings queued next",
    actor: "Dana Kim · Linear",
    time: "13:18",
    refLabel: "LIN-438",
    brand: "linear",
    visual: {
      type: "progress",
      label: "Release 0.7 scope",
      done: 3,
      total: 3,
      members: ["NR", "DK", "MC"],
    },
    detail: "Signed off on 8px control radii, pure-white bordered icon tiles (color inside only), and keyboard shortcut coverage.",
  },
  {
    id: "ev-figma-tokens",
    group: "Yesterday",
    kind: "release",
    title: "Published Figma token frame v0.7",
    summary: "Synced cool-gray trays, pure-white paper, and semantic data accents",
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
    detail: "Exported OKLCH lightness steps matching --flat-* within 0.003 L across light and dark modes.",
  },
  {
    id: "ev-sec-key",
    group: "Yesterday",
    kind: "security",
    title: "Rotated CI deploy token & verified studio checks",
    summary: "Scoped read/write key expires in 90 days",
    actor: "Studio policy",
    time: "11:10",
    status: "warning",
    refLabel: "SEC-19",
    visual: {
      type: "metrics",
      items: [
        { label: "Contrast pairs", value: "1,645 / 1,645", tone: "success" },
        { label: "Lint rules", value: "537 clean", tone: "success" },
        { label: "Key TTL", value: "90 days" },
      ],
    },
    detail: "Previous key revoked automatically after the new secret passed smoke verification.",
  },
];

const EXTRA_EVENTS: ActivityEvent[] = [
  {
    id: "ev-live-1",
    group: "Today",
    kind: "deploy",
    title: "Preview build deployed for flat-timeline-settings",
    summary: "Visual ActivityTimeline and FlatSettings live on Vercel Preview",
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
    metrics: { added: 680, removed: 12, duration: "18.2s" },
    command: "npm run verify --prefix gallery",
    sha: "6acdbfc",
  },
  {
    id: "ev-live-2",
    group: "Today",
    kind: "review",
    title: "Design review posted in #design-reviews",
    summary: "Confirmed visual cadence bars and pure-white icon tiles",
    actor: "Nick · Slack",
    time: "Now",
    brand: "slack",
    visual: {
      type: "metrics",
      items: [
        { label: "Overflow (320px)", value: "0px", tone: "success" },
        { label: "Duotone tiles", value: "0", tone: "success" },
        { label: "Themes", value: "Light & Dark" },
      ],
    },
    detail: "Every icon sits inside a crisp white bordered tile with color inside only.",
  },
];

const COMPACT_AUDIT: ActivityEvent[] = [
  {
    id: "aud-1",
    group: "Today",
    kind: "security",
    title: "API key sk_live_••84a2 created",
    actor: "Nick · Studio owner",
    time: "14:52",
    refLabel: "Read / Write",
    sha: "key_84a2",
  },
  {
    id: "aud-2",
    group: "Today",
    kind: "deploy",
    title: "Production build failed on contrast check",
    actor: "GitHub Actions",
    time: "14:40",
    status: "failed",
    refLabel: "Run #842",
    detail: "Accent text on dark block measured 4.38:1 (below 4.5:1 AA threshold). Switched active tag ink to foreground.",
    command: "npm run test:a11y --prefix gallery -- --shard 5/6",
  },
  {
    id: "aud-3",
    group: "Today",
    kind: "pr",
    title: "Contrast fix pushed to press-agent-workspace",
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

  const appendEvent = () => {
    const next = EXTRA_EVENTS[cursor % EXTRA_EVENTS.length];
    const unique: ActivityEvent = { ...next, id: `${next.id}-${cursor}` };
    setEvents((prev) => [unique, ...prev]);
    setCursor((c) => c + 1);
  };

  return (
    <div className="grid w-full max-w-3xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-caption text-fg-muted">
          Filter by kind, inspect each inline visual artifact, click any card for its receipt, or log a live event.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={appendEvent}
            className="litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] bg-fg px-3 text-caption font-title text-surface-1 transition-opacity duration-(--dur-instant) ease-litt hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
              className="litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <RetryIcon size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <ActivityTimeline
        title="Studio release stream"
        subtitle="Deploys, merged PRs, design token frames and security checks"
        events={events}
        filterable
        defaultOpenId="ev-deploy-193"
      />
    </div>
  );
}

function CompactDemo() {
  return (
    <div className="w-full max-w-3xl">
      <ActivityTimeline
        title="Security & CI audit"
        subtitle="Compact density for settings and ops logs"
        events={COMPACT_AUDIT}
        density="compact"
        defaultOpenId="aud-2"
      />
    </div>
  );
}

export default function ActivityTimelinePage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Visual release & deploy stream"
        tier="responsive"
        align="start"
        code="StreamDemo"
        caption="Proportional cadence bar on top, desktop time gutter, pure-white bordered icon tiles (color inside only), and inline visual artifacts — deploy stage strips, diff ratio bars, tokenized palette swatches, milestone progress, and verification metrics."
      >
        <StreamDemo />
      </Stage>

      <Stage
        title="Compact audit density"
        tier="instant"
        align="start"
        code="CompactDemo"
        caption="Tighter density for settings and security logs — failures say Failed in words and open their command receipt inline."
      >
        <CompactDemo />
      </Stage>
    </Page>
  );
}
