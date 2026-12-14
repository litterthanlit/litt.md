import { CrewSwarm } from "@/components/crew-swarm";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "crew-swarm",
  title: "Crew swarm",
  lede: "A crew of agents on one task, each in its own color.",
  order: 0.504,
  group: "Agents",
  verbs: ["watch"],
  worlds: ["flat"],
  summary:
    "Three agents working one task together: a row each with its avatar, name and what it is doing, its status with the working wave, and a bar in its own hue. The tasks done is the one figure. Hairlines between rows, as in a grouped list. It belongs to Flat.",
  tiers: ["responsive", "expressive"],
  mechanism:
    "Each bar grows on the responsive spring as progress arrives, and an agent's wave runs only while it works. When a task is done, the figure rolls the new count in on Flat's expressive spring. You pass progress, so it never moves on its own. Under reduced motion bars and the figure jump.",
};

export const docs: PageDocs = {
  components: ["crew-swarm"],
  exports: ["CrewSwarm"],
  usage: `import { CrewSwarm } from "@/components/crew-swarm";

<CrewSwarm
  members={[
    { name: "Scout", hue: "sky", state: "done", line: "Read the docs", progress: 1 },
    { name: "Builder", hue: "violet", state: "working", line: "Editing pay.tsx", progress: 0.6 },
  ]}
  done={3}
  total={6}
/>`,
  use: ["Two to four agents splitting one task, where who is doing what matters.", "Next to other crew parts, so each agent's hue carries across."],
  skip: ["Another world's page. CrewSwarm belongs to Flat.", "Many independent runs. Use RunList.", "A swarm with tokens and cost per agent. Use AgentSwarm."],
  keyboard: [],
  a11y: [
    "The agents are a list. Each bar is a progressbar named by its agent.",
    "Each state is a word; the hue and wave never say it alone.",
    "The tasks done is said once each time it changes, in a polite status.",
  ],
};

function SwarmDemo() {
  const task = useCrewTask(6.5);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1000 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center gap-4">
      <CrewSwarm members={task.members} done={task.done} total={6} />
      <button type="button" onClick={task.live ? task.stop : task.start} className="text-small font-label text-accent-text underline-offset-4 hover:underline">
        {task.live ? "Stop the task" : "Run the task"}
      </button>
    </div>
  );
}

export default function CrewSwarmPage() {
  return (
    <Page meta={meta} docs={docs} tile={<SwarmDemo />}>
      <Stage title="Three agents, three colors" tier="expressive" code="SwarmDemo" caption="Run the task. Scout reads, Builder writes the fix, Tester runs the tests: each in its own color, so you can follow who did what.">
        <SwarmDemo />
      </Stage>
    </Page>
  );
}
