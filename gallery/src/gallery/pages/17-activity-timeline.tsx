import { useState } from "react";
import { ActivityTimeline, type ActivityEvent } from "@/components/activity-timeline";
import { PlusIcon, RetryIcon } from "@/components/icons";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "activity-timeline",
  title: "Activity timeline",
  lede: "A chronological product stream on one white Flat paper — deploys, PRs, reviews and audit logs.",
  order: 9.07,
  group: "Data",
  verbs: ["press", "select"],
  worlds: ["flat"],
  summary:
    "A chronological Flat timeline for changelogs, deploys, pull requests and studio audit feeds on one pure white paper: 1px hairline vertical rail, pure-white bordered icon tiles with color inside only (never duotone, never status dots), interactive kind filters, and expandable receipts with copyable commit SHAs. It belongs to Flat.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. Clicking an entry with a receipt opens its detail tray on Flat's responsive spring, and newly appended events glide into the top of the rail via AnimatePresence. Under reduced motion every change lands at once.",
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
    title: "Production deploy finished",
    summary: "litt.md gallery · edge cache warmed in 14 regions",
    actor: "Vercel · triggered by Nick",
    time: "14:36",
    status: "shipped",
    refLabel: "v0.7.4",
    metrics: { duration: "22.5s" },
    command: "npx vite build gallery && vercel deploy --prod",
    sha: "3c1c04e",
  },
];

<ActivityTimeline
  title="Release stream"
  subtitle="Production deploys, merged PRs and studio reviews"
  events={EVENTS}
  filterable
/>`,
  use: [
    "Product changelogs, deploy feeds, pull request streams, and workspace audit histories inside Flat apps.",
    "When entries carry optional diffs, commands, or commit SHAs that readers inspect on demand.",
  ],
  skip: [
    "Another world's page. ActivityTimeline belongs to Flat and needs data-material=\"flat\" on <html>.",
    "Live step-by-step agent reasoning inside a chat turn. Use Agent timeline.",
    "Comparing timing across build phases as a bar chart. Use Timeline in Press or Chart.",
  ],
  keyboard: [
    [["Tab"], "Moves across filter tabs, expandable entries, and copy-SHA controls."],
    [["Enter", "Space"], "Activates the focused filter tab or expands and collapses an entry's receipt."],
  ],
  a11y: [
    "Each date group renders a real ordered list (<ol>) named by its group heading.",
    "Status is always stated in words (Shipped, Merged, Running, Needs review, Failed) — never by color or a dot alone.",
    "Expandable rows are native buttons with aria-expanded; filter pills use tablist/tab semantics with aria-selected.",
    "Under reduced motion, new rows and receipts appear immediately.",
  ],
};

const STUDIO_EVENTS: ActivityEvent[] = [
  {
    id: "ev-deploy-193",
    group: "Today",
    kind: "deploy",
    title: "Production deploy live on littmd.vercel.app",
    summary: "Cool-gray Press tokens, PressLoader, and non-duotone workspace icons",
    actor: "Vercel · triggered by Nick",
    time: "15:04",
    status: "shipped",
    refLabel: "v0.7.4",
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
    summary: "3 issues closed · Flat timeline and studio settings queued next",
    actor: "Dana Kim · Linear",
    time: "13:18",
    refLabel: "LIN-438",
    brand: "linear",
    detail: "Signed off on 8px control radii, pure-white bordered icon tiles (color inside only), and keyboard shortcut coverage.",
  },
  {
    id: "ev-figma-tokens",
    group: "Yesterday",
    kind: "release",
    title: "Published Figma token frame v0.7",
    summary: "Synced cool slate Press ramp and pure-white Flat surfaces",
    actor: "Mara Chen · Figma",
    time: "18:45",
    refLabel: "Tokens",
    brand: "figma",
    detail: "Exported OKLCH lightness steps matching --flat-* within 0.003 L across light and dark modes.",
  },
  {
    id: "ev-sec-key",
    group: "Yesterday",
    kind: "security",
    title: "Rotated CI deploy token for gallery workflow",
    summary: "Scoped read/write key expires in 90 days",
    actor: "Studio policy",
    time: "11:10",
    status: "warning",
    refLabel: "SEC-19",
    detail: "Previous key revoked automatically after the new secret passed smoke verification.",
  },
];

const EXTRA_EVENTS: ActivityEvent[] = [
  {
    id: "ev-live-1",
    group: "Today",
    kind: "deploy",
    title: "Preview build deployed for flat-timeline-settings",
    summary: "ActivityTimeline and FlatSettings live for visual QA",
    actor: "Vercel Preview",
    time: "Just now",
    status: "running",
    refLabel: "PR #194",
    metrics: { added: 680, removed: 12, duration: "18.2s" },
    command: "npm run verify --prefix gallery",
    sha: "9d4e21a",
  },
  {
    id: "ev-live-2",
    group: "Today",
    kind: "review",
    title: "Design review posted in #design-reviews",
    summary: "Confirmed zero duotone tiles across Activity and Settings",
    actor: "Nick · Slack",
    time: "Just now",
    brand: "slack",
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
    <div className="grid w-full max-w-2xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-caption text-fg-muted">Filter by kind, expand any row for its receipt, or append a live event.</p>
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
        subtitle="Deploys, merged PRs, and design milestones"
        events={events}
        filterable
        defaultOpenId="ev-deploy-193"
      />
    </div>
  );
}

function CompactDemo() {
  return (
    <div className="w-full max-w-2xl">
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
        title="Release & deploy stream"
        tier="responsive"
        align="start"
        code="StreamDemo"
        caption="Pure white paper, 1px hairline rail, non-duotone icon tiles (only the icon inside carries color), filter tabs, and expandable receipts with copyable commit SHAs."
      >
        <StreamDemo />
      </Stage>

      <Stage
        title="Compact audit density"
        tier="instant"
        align="start"
        code="CompactDemo"
        caption="Tighter spacing for security logs, key rotations, and failed CI checks — failures say Failed in words and open their error command inline."
      >
        <CompactDemo />
      </Stage>
    </Page>
  );
}
