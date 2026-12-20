import { useState } from "react";
import { Button } from "@/components/button";
import { AgentStatus } from "@/components/agent-status";
import type { CrewRow } from "@/components/agent-crew";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { BUILDER, DOCS, SCOUT, TESTER, useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "agent-status",
  title: "Agent status",
  lede: "Where each agent is, with the one that needs you on top.",
  order: 0.501,
  group: "Agents",
  verbs: ["watch", "press"],
  summary:
    "A crew's roster sorted by urgency. The agent that needs you is one lifted row with its question and Deny and Allow inline. Every other agent is a quiet row: its glyph, its name, what it is doing in grey, the time, and an icon for where it is. It belongs to Depth.",
  tiers: ["instant"],
  mechanism: "Nothing moves at rest. The working mark moves only on an agent that is working. A press follows the world's press tokens on the instant tier.",
};

export const docs: PageDocs = {
  components: ["agent-status"],
  exports: ["AgentStatus"],
  usage: `import { AgentStatus } from "@/components/agent-status";

<AgentStatus
  agents={[
    { name: "Tester", hue: "bubblegum", state: "waiting", question: "wants to run a migration" },
    { name: "Builder", hue: "violet", state: "working", line: "Running tests", time: "1:12" },
  ]}
  onAnswer={(agent, answer) => {}}
/>`,
  use: [
    "Any place a crew's agents are listed and one may need a decision.",
    "When a person should see who needs them first and the rest at a glance.",
  ],
  skip: [
    "A whole run with its steps and its answer. Use Run.",
    "Many runs at once, as a list to open. Use RunList.",
  ],
  keyboard: [
    [["Tab"], "Moves to Deny and Allow on the row that needs you."],
    [["Enter"], "Answers with the focused button. Focus then rests on that agent's row."],
  ],
  a11y: [
    "The status is an icon and also text for a screen reader (Working, Done, Queued), so color never says it alone.",
    "The answer is announced in a polite status, and focus moves to the answered row instead of dropping to the page.",
    "The agent's colour is its glyph only, never text.",
  ],
};

const START: CrewRow[] = [
  { ...SCOUT, state: "done", line: "Wrote the release notes", time: "4m" },
  { ...BUILDER, state: "working", line: "Running tests", time: "1:12" },
  { ...TESTER, state: "waiting", question: "wants to run a migration" },
  { ...DOCS, state: "queued", line: "Queued" },
];

function CrewDemo() {
  const [crew, setCrew] = useState(START);
  return (
    <AgentStatus
      agents={crew}
      onAnswer={(a, answer) =>
        setCrew((c) => c.map((x) => (x.name === a.name ? { ...x, state: answer === "allow" ? "working" : "stopped", line: answer === "allow" ? "Running the migration" : "Denied", time: "0:00" } : x)))
      }
    />
  );
}

function RowDemo() {
  return <AgentStatus agents={[{ ...BUILDER, name: "Builder", state: "working", line: "Searching 12 sources", time: "0:08" }]} />;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function LiveDemo() {
  const task = useCrewTask();
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 400 });
  return (
    <div ref={self.ref} className="grid w-full max-w-md gap-4">
      <Button size="sm" variant={task.live ? "secondary" : "primary"} onClick={task.live ? task.stop : task.start} className="justify-self-start">
        {task.live ? "Stop" : "Run the task"}
      </Button>
      <AgentStatus agents={task.members.map((m) => ({ ...m, time: m.state === "queued" ? undefined : clock(task.elapsed) }))} />
    </div>
  );
}

export default function AgentStatusPage() {
  return (
    <Page meta={meta} docs={docs} tile={<LiveDemo />}>
      <Stage title="Needs you, then the rest" code="CrewDemo" caption="Tester asks first, in the one lifted row. Allow it and the row folds into the list, and focus stays on it.">
        <CrewDemo />
      </Stage>
      <Stage title="One agent is one row" tier="instant" code="RowDemo" caption="A loader is the working state of a row: the mark moves while it works, and the words say what it is doing.">
        <RowDemo />
      </Stage>
      <Stage title="While a task runs" tier="instant" code="LiveDemo" caption="Run the task. Rows keep their order by urgency; the spinner turns only on the agent that works.">
        <LiveDemo />
      </Stage>
    </Page>
  );
}
