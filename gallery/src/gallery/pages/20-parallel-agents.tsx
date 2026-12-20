import { Button } from "@/components/button";
import { ParallelAgents } from "@/components/parallel-agents";
import type { CrewRow } from "@/components/agent-crew";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useState } from "react";
import { BUILDER, DOCS, SCOUT, TESTER, useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "parallel-agents",
  title: "Parallel agents",
  lede: "A crew of agents, with the one that needs you on top.",
  order: 0.504,
  group: "Agents",
  verbs: ["watch", "press"],
  summary:
    "A crew sorted by urgency. The agent that needs you is one lifted row with its question and Deny and Allow inline. Every other agent is a quiet row: its status icon, its name, what it is doing in grey, and the time. The bar worlds also draw how far along each agent is.",
  tiers: ["instant"],
  mechanism: "Nothing moves at rest. The working mark moves only on an agent that is working. A press follows the world's press tokens on the instant tier.",
};

export const docs: PageDocs = {
  components: ["parallel-agents"],
  exports: ["ParallelAgents"],
  usage: `import { ParallelAgents } from "@/components/parallel-agents";

<ParallelAgents
  agents={[
    { name: "Tester", hue: "bubblegum", state: "waiting", question: "wants to run a migration" },
    { name: "Builder", hue: "violet", state: "working", line: "Running tests", time: "1:12" },
  ]}
  onAnswer={(agent, answer) => {}}
/>`,
  use: ["Two to four agents on one task, where who needs a decision matters most.", "Next to other crew parts, so each agent's glyph carries across."],
  skip: ["Many independent runs to pick from. Use RunList.", "One agent and its answer. Use Run."],
  keyboard: [
    [["Tab"], "Moves to Deny and Allow on the row that needs you."],
    [["Enter"], "Answers with the focused button. Focus then rests on that agent's row."],
  ],
  a11y: [
    "The agents are a list. Each state is an icon and also text for a screen reader.",
    "The answer is announced in a polite status, and focus moves to the answered row instead of dropping to the page.",
  ],
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const START: CrewRow[] = [
  { ...SCOUT, state: "done", line: "Wrote the release notes", time: "4m" },
  { ...BUILDER, state: "working", line: "Running tests", time: "1:12" },
  { ...TESTER, state: "waiting", question: "wants to run a migration" },
  { ...DOCS, state: "queued", line: "Queued" },
];

function AnswerDemo() {
  const [crew, setCrew] = useState(START);
  return (
    <ParallelAgents
      agents={crew}
      onAnswer={(a, answer) =>
        setCrew((c) => c.map((x) => (x.name === a.name ? { ...x, state: answer === "allow" ? "working" : "stopped", line: answer === "allow" ? "Running the migration" : "Denied", time: "0:00" } : x)))
      }
    />
  );
}

function CrewDemo() {
  const task = useCrewTask(6.5);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1000 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center gap-4">
      <ParallelAgents agents={task.members.map((m) => ({ ...m, time: m.state === "queued" ? undefined : clock(task.elapsed) }))} />
      <Button variant="secondary" onClick={task.live ? task.stop : task.start}>
        {task.live ? "Stop the task" : "Run the task"}
      </Button>
    </div>
  );
}

export default function ParallelAgentsPage() {
  return (
    <Page meta={meta} docs={docs} tile={<CrewDemo />}>
      <Stage title="Needs you, then the rest" tier="instant" code="AnswerDemo" caption="Tester asks first, in the one lifted row. Allow it and the row folds into the list, and focus stays on it.">
        <AnswerDemo />
      </Stage>

      <Stage title="Three agents, one task" tier="instant" code="CrewDemo" caption="Crocus reads the docs. Oriel writes the fix. Equinox runs the tests. Rows keep their order by urgency.">
        <CrewDemo />
      </Stage>
    </Page>
  );
}
