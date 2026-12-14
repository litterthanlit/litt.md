import { CrewRun } from "@/components/crew-run";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { BUILDER, PHASES, TASK, useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "crew-run",
  title: "Crew run",
  lede: "One agent's run in its own color: the time, the phases, each step as it lands.",
  order: 0.502,
  group: "Agents",
  verbs: ["press", "watch"],
  worlds: ["flat"],
  summary:
    "An agent's run on a white paper, worn in the agent's hue: the task and its state with the working wave, the time as the one large figure, the phases as pills with the current one in the agent's hue, and each step rising in with its detail. One quiet action, Stop or Run again. It belongs to Flat.",
  tiers: ["responsive", "expressive"],
  mechanism:
    "The figure rolls each second in on Flat's expressive spring, the part's one bounce. Each step rises 8px into place on the responsive spring, with no bounce. The phase pill changes color at once. You pass the time, so the part never moves on its own. Under reduced motion steps and seconds change in place.",
};

export const docs: PageDocs = {
  components: ["crew-run"],
  exports: ["CrewRun"],
  usage: `import { CrewRun } from "@/components/crew-run";

<CrewRun
  task="Fix checkout retry"
  agent={{ name: "Builder", hue: "violet" }}
  state="working"
  elapsed={9}
  phases={["Plan", "Read", "Edit", "Test"]}
  phase={2}
  steps={steps}
  onStop={stop}
/>`,
  use: ["One agent of a crew doing a task with steps worth seeing as they happen.", "When the time it has taken is the number a person watches."],
  skip: [
    "Another world's page. CrewRun belongs to Flat.",
    "A single assistant with no crew, where the state and its approval matter most. Use AgentStatus.",
    "A whole turn with the answer it wrote. Use AgentRun.",
  ],
  keyboard: [
    [["Tab"], "Moves to Stop or Run again."],
    [["Escape"], "Stops a working run."],
  ],
  a11y: [
    "The card is a group named by the task; the phases and steps are lists, and the current phase is marked as the current step.",
    "The state is said once each time it changes, in a polite status. The ticking figure is hidden from a screen reader.",
  ],
};

function RunDemo() {
  const task = useCrewTask();
  return <CrewRun task={TASK} agent={BUILDER} state={task.state} elapsed={task.elapsed} phases={PHASES} phase={task.phase} steps={task.steps} onStop={task.stop} onRun={task.start} />;
}

function RunTile() {
  const task = useCrewTask(6);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1200 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center">
      <CrewRun task={TASK} agent={BUILDER} state={task.state} elapsed={task.elapsed} phases={PHASES} phase={task.phase} steps={task.steps} onStop={task.stop} onRun={task.start} />
    </div>
  );
}

export default function CrewRunPage() {
  return (
    <Page meta={meta} docs={docs} tile={<RunTile />}>
      <Stage title="Fix checkout retry" tier="expressive" code="RunDemo" caption="Press Run to start it. Each step lands as it happens, the phase it is in wears the builder's violet, and Escape stops it.">
        <RunDemo />
      </Stage>
    </Page>
  );
}
