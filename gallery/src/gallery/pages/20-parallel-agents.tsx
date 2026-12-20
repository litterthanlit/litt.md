import { Button } from "@/components/button";
import { ParallelAgents } from "@/components/parallel-agents";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useMemo, useState } from "react";
import { END, taskAt, useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "parallel-agents",
  title: "Parallel agents",
  lede: "One task fanned out to several agents, then brought back together.",
  order: 0.504,
  group: "Agents",
  verbs: ["watch", "press"],
  summary:
    "One task split across several agents: a row each with its name, what it is doing, its state in a word and a bar for how far along it is. The tasks done is the one figure. Once every agent is done, Merge brings the work back together as the last stage. Depth gives each agent its own hue on a white paper, Press is a raised card, Device a channel strip with an LCD and Rack hue-coded modules.",
  tiers: ["responsive", "expressive"],
  mechanism:
    "Each bar grows on the responsive spring as progress arrives, and an agent's wave runs only while it works. When a task is done, the figure rolls the new count in on Flat's expressive spring. You pass progress, so it never moves on its own. Under reduced motion bars and the figure jump.",
};

export const docs: PageDocs = {
  components: ["parallel-agents"],
  exports: ["ParallelAgents"],
  usage: `import { ParallelAgents } from "@/components/parallel-agents";

<ParallelAgents
  agents={[
    { name: "Scout", hue: "sky", state: "done", line: "Read the docs", progress: 1 },
    { name: "Builder", hue: "violet", state: "working", line: "Editing pay.tsx", progress: 0.6 },
  ]}
  done={3}
  total={6}
  onMerge={merge}
/>`,
  use: ["Two to four agents splitting one task, where who is doing what matters.", "Next to other crew parts, so each agent's hue carries across."],
  skip: ["Many independent runs to pick from. Use RunList.", "One agent and its answer. Use Run.", "Who needs you across a crew, with nothing to merge. Use AgentStatus."],
  keyboard: [
    [["Tab"], "Moves to Merge once every agent is done. In Device, to the list of agents."],
    [["ArrowUp", "ArrowDown"], "Device only: steps through the agents."],
  ],
  a11y: [
    "The agents are a list. Each bar is a progressbar named by its agent.",
    "Each state is a word; the hue and wave never say it alone.",
    "The tasks done is said once each time it changes, in a polite status.",
  ],
};

function MergeDemo() {
  const [merged, setMerged] = useState(false);
  const agents = useMemo(() => taskAt(END, false).members, []);
  return (
    <div className="grid w-full justify-items-center gap-4">
      <ParallelAgents title="Fix checkout retry" agents={agents} done={6} total={6} merged={merged} onMerge={() => setMerged(true)} />
      {merged && (
        <Button size="sm" variant="secondary" onClick={() => setMerged(false)}>
          Undo the merge
        </Button>
      )}
    </div>
  );
}

function SwarmDemo() {
  const task = useCrewTask(6.5);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1000 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center gap-4">
      <ParallelAgents agents={task.members} done={task.done} total={6} />
      <Button variant={task.live ? "secondary" : "primary"} onClick={task.live ? task.stop : task.start}>
        {task.live ? "Stop the task" : "Run the task"}
      </Button>
    </div>
  );
}

export default function ParallelAgentsPage() {
  return (
    <Page meta={meta} docs={docs} tile={<SwarmDemo />}>
      <Stage title="Three agents, one task" tier="expressive" code="SwarmDemo" caption="Crocus reads the docs. Oriel writes the fix. Equinox runs the tests.">
        <SwarmDemo />
      </Stage>

      <Stage title="Brought back together" tier="instant" code="MergeDemo" caption="Merge waits until every agent is done, so the work lands once. After it the button gives way to the word.">
        <MergeDemo />
      </Stage>
    </Page>
  );
}
