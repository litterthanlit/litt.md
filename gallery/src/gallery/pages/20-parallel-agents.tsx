import { Button } from "@/components/button";
import { ParallelAgents } from "@/components/parallel-agents";
import type { CrewRow } from "@/components/agent-crew";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useState } from "react";
import { BUILDER, DOCS, SCOUT, TESTER, useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "parallel-agents",
  title: "Crew",
  lede: "A crew of agents, with the one that needs you on top.",
  order: 0.504,
  group: "Agents",
  verbs: ["watch", "press"],
  summary:
    "A crew of agents. What needs you goes first, with no fill: its question and its own Deny and Allow. Two or more asking stack, oldest first, and only the first Allow is the primary. Everyone else folds into one grey line (\"Three others working\") that opens to quiet rows, and with nothing asking the whole crew is one line (\"Four agents working\"). No times, no bars and no figures.",
  tiers: ["instant", "responsive"],
  mechanism: "Nothing moves at rest. In Depth and Matte the fold opens on the responsive tier; elsewhere it opens at once. A press follows the world's press tokens on the instant tier.",
};

export const docs: PageDocs = {
  components: ["parallel-agents"],
  exports: ["ParallelAgents"],
  usage: `import { ParallelAgents } from "@/components/parallel-agents";

<ParallelAgents
  agents={[
    { name: "Tester", hue: "bubblegum", state: "waiting", question: "wants to run npm run db:migrate" },
    { name: "Builder", hue: "violet", state: "working", line: "Running tests" },
  ]}
  onAnswer={(agent, answer) => {}}
/>`,
  use: ["Any place a crew's agents are listed and one may need a decision, so a person sees who needs them first and the rest in a line.", "One working agent as a single row: pass one agent in the state working.", "Next to other crew parts, so each agent's glyph carries across."],
  skip: ["Many independent runs to pick from. Use RunList.", "One agent and its answer. Use Run."],
  keyboard: [
    [["Tab"], "Moves to Deny and Allow on each agent that asks, then to the line that folds the rest."],
    [["Enter", "Space"], "Answers with the focused button, or opens and closes the fold. After an answer focus goes to the next agent that asks, else to the fold."],
  ],
  a11y: [
    "Each agent that asks is a group named for its question, and its buttons say whose they are (\"Allow Tester\").",
    "The fold is a button with aria-expanded. Each state is an icon and also text for a screen reader, so colour never says it alone.",
    "A decision, and an agent that finishes or fails, is announced once in a polite status.",
  ],
};

const START: CrewRow[] = [
  { ...SCOUT, state: "done", line: "Wrote the release notes" },
  { ...BUILDER, state: "working", line: "Running tests" },
  { ...TESTER, state: "waiting", question: "wants to run npm run db:migrate", touches: "Checkout database, in production" },
  { ...DOCS, state: "queued", line: "Queued" },
];

const TWO_ASK: CrewRow[] = [
  { ...TESTER, state: "waiting", question: "wants to run npm run db:migrate", touches: "Checkout database, in production" },
  { ...BUILDER, state: "waiting", question: "wants to push to main", touches: "Halo site, for everyone" },
  { ...SCOUT, state: "working", line: "Reading the Stripe docs" },
  { ...DOCS, state: "working", line: "Updating the README" },
];

const REST: CrewRow[] = [
  { ...SCOUT, state: "working", line: "Reading the Stripe docs" },
  { ...BUILDER, state: "working", line: "Editing pay.tsx" },
  { ...TESTER, state: "working", line: "Running tests" },
  { ...DOCS, state: "working", line: "Updating the README" },
];

/** What an answer does to the crew in these demos: Allow sends the agent to work, Deny stops it. */
function answered(crew: CrewRow[], name: string, answer: "allow" | "deny"): CrewRow[] {
  return crew.map((x) => (x.name === name ? { ...x, state: answer === "allow" ? "working" : "stopped", line: answer === "allow" ? "Running the migration" : "Denied", question: undefined } : x));
}

function AnswerDemo() {
  const [crew, setCrew] = useState(START);
  return <ParallelAgents agents={crew} onAnswer={(a, answer) => setCrew((c) => answered(c, a.name, answer))} />;
}

function StackDemo() {
  const [crew, setCrew] = useState(TWO_ASK);
  return <ParallelAgents agents={crew} onAnswer={(a, answer) => setCrew((c) => answered(c, a.name, answer))} />;
}

function RestDemo() {
  return <ParallelAgents agents={REST} />;
}

function RowDemo() {
  return <ParallelAgents agents={[{ ...BUILDER, state: "working", line: "Searching twelve sources" }]} />;
}

function CrewDemo() {
  const task = useCrewTask(6.5);
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 1000 });
  return (
    <div ref={self.ref} className="grid w-full justify-items-center gap-4">
      <ParallelAgents agents={task.members} />
      <Button variant="secondary" onClick={task.live ? task.stop : task.start}>
        {task.live ? "Stop the task" : "Run the task"}
      </Button>
    </div>
  );
}

export default function ParallelAgentsPage() {
  return (
    <Page meta={meta} docs={docs} tile={<CrewDemo />}>
      <Stage title="Needs you, then the rest" tier="instant" code="AnswerDemo" caption="Tester asks first, with its own Deny and Allow. The other three fold into one grey line; open it to see them. Allow Tester and it joins them, and focus goes to that line.">
        <AnswerDemo />
      </Stage>

      <Stage title="Two ask, oldest first" tier="instant" code="StackDemo" caption="Two agents ask, so they stack in the order they asked, split by a hairline. Only the first Allow is the primary.">
        <StackDemo />
      </Stage>

      <Stage title="At rest" tier="responsive" code="RestDemo" caption="With nothing asking, the whole crew is one line. It opens to the rows.">
        <RestDemo />
      </Stage>

      <Stage title="One agent is one row" tier="instant" code="RowDemo" caption="A loader is the working state of a row: its mark says it is at work, and the words say what it is doing.">
        <RowDemo />
      </Stage>

      <Stage title="Three agents, one task" tier="instant" code="CrewDemo" caption="Crocus reads the docs. Oriel writes the fix. Equinox runs the tests. The line says how many are working, in words.">
        <CrewDemo />
      </Stage>
    </Page>
  );
}
