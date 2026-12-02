import { useState } from "react";
import { ActivityTimeline, type ActivityEvent } from "@/components/activity-timeline";
import { RetryIcon, SparkleIcon } from "@/components/icons";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "activity-timeline",
  title: "Activity timeline",
  lede: "A fun, visual Flat stream — deploy bars, diff ratios, click-to-copy swatches and 1-click cheers.",
  order: 9.07,
  group: "Data",
  verbs: ["press", "select"],
  worlds: ["flat"],
  summary:
    "A playful, straight-to-the-point Flat timeline on pure white paper: a clickable proportional cadence bar, desktop time gutter, 1px hairline vertical rail, pure-white bordered icon tiles (color inside only — zero dots, zero duotone), chunky interactive pure-2D visuals (hoverable deploy stage bars, diff ratio strips, click-to-copy Pantone swatches, bouncy progress bars, and standing metric figures), 1-click cheer pills with a pure-2D geometric confetti burst, and expandable receipts. It belongs to Flat.",
  tiers: ["instant", "responsive", "expressive"],
  mechanism:
    "Clicking any cadence bar segment or filter tab narrows the stream immediately with a rolling count. Swatches lift on hover and copy their token on click, cheer pills pop a pure-2D geometric burst on Flat's expressive spring, and new milestones drop onto the rail smoothly. Under reduced motion everything lands at once.",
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
    cheers: 4,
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

<ActivityTimeline title="Ship log" events={EVENTS} filterable />`,
  use: [
    "Product changelogs, ship logs, deploy streams, PR histories, and token drops in Flat apps.",
    "When you want every event to scan visually in two seconds and reward small interactions (hovering stages, copying swatches, cheering a ship).",
  ],
  skip: [
    "Another world's page. ActivityTimeline belongs to Flat and needs data-material=\"flat\" on <html>.",
    "Live step-by-step agent reasoning inside a chat turn. Use Agent timeline.",
    "Comparing multi-series numeric trends over weeks or months. Use Chart.",
  ],
  keyboard: [
    [["Tab"], "Moves across filter tabs, cadence segments, expandable entries, swatch buttons, and cheer pills."],
    [["Enter", "Space"], "Filters the stream, copies a swatch token, toggles a cheer, or opens an entry's receipt."],
  ],
  a11y: [
    "Each date group renders a real ordered list (<ol>) named by its group heading.",
    "Status is always stated in words (Shipped, Merged, Live, Review, Failed) — never by color or a dot alone.",
    "Expandable rows use aria-expanded, cheer pills use aria-pressed, and filter tabs use tablist/tab semantics.",
    "Under reduced motion, the confetti burst and spring drop-ins are disabled so every change lands immediately.",
  ],
};

const STUDIO_EVENTS: ActivityEvent[] = [
  {
    id: "ev-deploy-193",
    group: "Today",
    kind: "deploy",
    title: "Production deploy live",
    actor: "Vercel · Nick",
    time: "15:04",
    status: "shipped",
    refLabel: "v0.7.4",
    cheers: 4,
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
    metrics: { duration: "22.5s" },
    command: "node skills/litt-md/scripts/check.mjs && npx vite build gallery",
    sha: "3c1c04e",
  },
  {
    id: "ev-pr-193",
    group: "Today",
    kind: "pr",
    title: "Merged Press workspace & tactile loaders",
    actor: "Nick · GitHub",
    time: "15:03",
    status: "merged",
    refLabel: "PR #193",
    brand: "github",
    cheers: 7,
    visual: {
      type: "diff",
      added: 3240,
      removed: 158,
      files: ["press-loader.tsx", "press-agent-workspace.tsx", "tokens.css"],
    },
    command: "gh pr merge 193 --squash --delete-branch",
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
    cheers: 3,
    visual: {
      type: "progress",
      label: "All 3 tracked issues closed",
      done: 3,
      total: 3,
      members: ["NR", "DK", "MC"],
    },
  },
  {
    id: "ev-figma-tokens",
    group: "Yesterday",
    kind: "release",
    title: "Figma palette v0.7 dropped",
    summary: "Click any swatch to copy its token",
    actor: "Mara Chen · Figma",
    time: "18:45",
    refLabel: "Tokens",
    brand: "figma",
    cheers: 5,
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
    cheers: 1,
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
    sha: "2d9ef92",
  },
  {
    id: "ev-live-2",
    group: "Today",
    kind: "review",
    title: "Design QA passed in #design-reviews",
    actor: "Nick · Slack",
    time: "Now",
    brand: "slack",
    cheers: 2,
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

  const shipEvent = () => {
    const next = EXTRA_EVENTS[cursor % EXTRA_EVENTS.length];
    const unique: ActivityEvent = { ...next, id: `${next.id}-${cursor}` };
    setEvents((prev) => [unique, ...prev]);
    setCursor((c) => c + 1);
  };

  return (
    <div className="grid w-full max-w-3xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-caption text-fg-muted">
          Filter by kind, click a deploy stage, copy a swatch, cheer a ship, or drop a new event.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={shipEvent}
            className="litt-target group relative inline-flex h-8 cursor-pointer items-center gap-1.5 overflow-hidden rounded-[calc(var(--radius-surface)-8px)] bg-fg px-3 text-caption font-title text-surface-1 transition-transform duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:active:scale-[var(--press-scale)]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,color-mix(in_oklab,var(--data-blue)_32%,transparent)_0%,color-mix(in_oklab,var(--data-sky)_26%,transparent)_52%,color-mix(in_oklab,var(--data-violet)_26%,transparent)_100%)] opacity-0 transition-opacity duration-(--dur-responsive) ease-responsive group-hover:opacity-100"
            />
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <SparkleIcon size={12} />
              <span>Ship event</span>
            </span>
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

      <ActivityTimeline title="Ship log" events={events} filterable />
    </div>
  );
}

function CompactDemo() {
  return (
    <div className="w-full max-w-3xl">
      <ActivityTimeline title="Security & CI audit" events={COMPACT_AUDIT} density="compact" defaultOpenId="aud-2" />
    </div>
  );
}

export default function ActivityTimelinePage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Visual ship log"
        tier="expressive"
        align="start"
        code="StreamDemo"
        caption="No double-nested row boxes, one punchy headline per milestone, interactive color cadence bar, hoverable deploy bars, click-to-copy swatches, big metric figures, and 1-click cheer pills."
      >
        <StreamDemo />
      </Stage>

      <Stage
        title="Compact audit density"
        tier="instant"
        align="start"
        code="CompactDemo"
        caption="Tighter density for settings and ops logs — click any row with a receipt to inspect its command or SHA."
      >
        <CompactDemo />
      </Stage>
    </Page>
  );
}
