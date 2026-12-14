import { useState } from "react";
import { AgentTimeline, type AgentTimelineStep } from "@/components/agent-timeline";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "agent-timeline",
  title: "Agent timeline",
  lede: "Step-by-step agent progress on one vertical rail.",
  order: 1.00003,
  group: "Agents",
  verbs: ["press"],
  worlds: ["flat"],
  summary:
    "A vertical timeline of an agent's multi-step run on one white Depth paper: 24px step circles (checked grey bubble once done, full ink while active, quiet outline ahead) on a rail that fills with ink as steps finish, with expandable step notes one click away. It belongs to Depth.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. As each step completes, its circle switches from ink to a checked grey bubble and the connecting rail turns ink on the instant tier. Clicking a step with notes opens a quiet grey bubble on Depth's responsive transition. Under reduced motion every change lands at once.",
};

export const docs: PageDocs = {
  components: ["agent-timeline"],
  exports: ["AgentTimeline"],
  usage: `import { AgentTimeline } from "@/components/agent-timeline";

<AgentTimeline
  title="Ship pricing card"
  steps={[
    { id: "1", title: "Read Depth tokens", summary: "4 files inspected", status: "done", time: "0.6s" },
    { id: "2", title: "Build PlanCard component", summary: "RollingNumber + Segmented", status: "done", time: "1.8s" },
    { id: "3", title: "Verify in headless Chromium", summary: "Light, dark and 390px", status: "active", time: "Now" },
    { id: "4", title: "Open pull request", status: "pending" },
  ]}
/>`,
  use: [
    "Showing the sequence and timing of a multi-step agent task — planning, editing, testing and shipping — on one calm paper.",
    "Letting readers click a step to read its summary note or failure reason without scrolling a raw transcript.",
  ],
  skip: [
    "Another world's page. AgentTimeline belongs to Depth's white paper on the grey ground, and needs data-material=\"flat\" on <html>.",
    "One-line live activity inside a header or composer. Use Assistant status.",
    "Individual external app calls with tool logos. Use Tool use.",
  ],
  keyboard: [
    [["Tab"], "Moves across expandable steps."],
    [["Enter", "Space"], "Opens or closes the focused step's detail note."],
  ],
  a11y: [
    "Rendered as a real ordered list (<ol>) with aria-current=\"step\" on the active step.",
    "Every step uses a 24px numbered or checked circle — never a small status dot — and carries its timing or Failed status in words.",
    "Expandable steps are native buttons with aria-expanded.",
    "Under reduced motion notes open and close immediately.",
  ],
};

const RUN_STEPS: AgentTimelineStep[] = [
  {
    id: "read",
    title: "Inspect Depth design tokens",
    summary: "Read tokens.css and matter-principles.md",
    status: "done",
    time: "0.6s",
    detail: "Matched Depth v1.22 paper, pill and ink contrast rules across light and dark themes.",
  },
  {
    id: "build",
    title: "Write PlanCard and gallery page",
    summary: "RollingNumber + Monthly/Yearly switch",
    status: "done",
    time: "1.9s",
    detail: "Created plan-card.tsx and 18-plan-card.tsx with zero class collisions.",
  },
  {
    id: "verify",
    title: "Capture desktop and mobile shots",
    summary: "1440px, 390px and 320px reflow",
    status: "active",
    time: "Now",
    detail: "0px horizontal overflow across light, dark and narrow mobile frames.",
  },
  {
    id: "pr",
    title: "Open pull request",
    status: "pending",
  },
];

const FAILED_STEPS: AgentTimelineStep[] = [
  { id: "lint", title: "Run Matter UI rules & typecheck", summary: "516 files clean", status: "done", time: "1.4s" },
  {
    id: "build",
    title: "Verify production bundle",
    summary: "Build exited with 1 error",
    status: "failed",
    time: "Failed",
    detail: "Missing registry metadata entry in gen-registry.mjs for the new component.",
  },
  { id: "push", title: "Push branch and open PR", status: "pending" },
];

function TimelineDemo() {
  return <AgentTimeline title="Ship pricing card" steps={RUN_STEPS} defaultOpenId="build" />;
}

/** Self-running tile: walks the active ink step circle down 3 concise steps until a hand arrives. */
function tileStepsFor(stage: number): AgentTimelineStep[] {
  const base = [
    { id: "1", title: "Read Depth tokens", summary: "4 files inspected", time: "0.6s", detail: "tokens.css + matter-principles.md" },
    { id: "2", title: "Build component", summary: "Zero lint or collision issues", time: "1.8s", detail: "plan-card.tsx + gallery page" },
    { id: "3", title: "Verify screenshots", summary: "Light, dark and 390px", time: "1.1s", detail: "0px overflow across all viewports" },
  ];
  return base.map((s, idx) => ({
    ...s,
    status: idx < stage ? "done" : idx === stage ? "active" : "pending",
    time: idx < stage ? s.time : idx === stage ? "Now" : undefined,
  }));
}

function TimelineTile() {
  const [stage, setStage] = useState(1);
  const run = useSelfRun((n) => setStage((n + 2) % 4), { every: 2200, first: 1700 });
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <AgentTimeline title="Ship pricing card" steps={tileStepsFor(stage)} />
    </div>
  );
}

function FailedTimelineDemo() {
  return <AgentTimeline title="Release check" steps={FAILED_STEPS} defaultOpenId="build" />;
}

export default function AgentTimelinePage() {
  return (
    <Page meta={meta} docs={docs} tile={<TimelineTile />}>
      <Stage
        title="Multi-step run"
        tier="responsive"
        code="TimelineDemo"
        caption="Completed steps switch to checked grey circles and turn the rail ink; the active step holds the ink circle. Click any completed or active step to read its note."
      >
        <TimelineDemo />
      </Stage>

      <Stage
        title="Stopped on error"
        tier="responsive"
        code="FailedTimelineDemo"
        caption="When a step fails, the rail stops there with a danger cross and Failed in words, keeping the error note one click away."
      >
        <FailedTimelineDemo />
      </Stage>

      <TryIt of="AgentTimeline" component={AgentTimeline} props={{ title: "Ship pricing card", steps: RUN_STEPS }} controls={["title"]} />
    </Page>
  );
}
