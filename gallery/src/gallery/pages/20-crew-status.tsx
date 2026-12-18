import { Button } from "@/components/button";
import { CrewFigure, CrewStatus, crewLabel, type CrewHue, type CrewState } from "@/components/crew-status";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useCrewTask } from "../crew-task";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "crew-status",
  title: "Crew status",
  lede: "One agent's state in words, with a wave in its own color while it works.",
  order: 0.501,
  group: "Agents",
  verbs: ["watch"],
  worlds: ["flat"],
  summary:
    "The atom of Flat's crew parts: an agent's state as a word, colored when it is a status (Needs you, Done, Didn't finish), and while it works a small wave of three squares in the agent's own hue. Each agent of a crew keeps one hue, sky, violet, bubblegum then amber, across every crew part. It also holds the crew's rolling figure. It belongs to Flat.",
  tiers: ["expressive"],
  mechanism:
    "Nothing moves at rest. While an agent works, three 3px squares in its hue swell one after another, a second a cycle, and they are gone the moment it stops. The figure beside a crew part rolls a new value in from below on Flat's expressive spring. Under reduced motion the word stands alone and the figure changes in place.",
};

export const docs: PageDocs = {
  components: ["crew-status"],
  exports: ["CrewStatus", "CrewFigure", "CrewAvatar"],
  usage: `import { CrewStatus } from "@/components/crew-status";

<CrewStatus state="working" hue="violet" />`,
  use: [
    "Any place a crew agent's state is said: a row, a card head, a list of runs.",
    "When several agents work at once and a person needs to follow who is who.",
  ],
  skip: [
    "Another world's page. The crew parts belong to Flat and need data-material=\"flat\" on <html>.",
    "One assistant with no crew. Use AssistantStatus or WorkingLoader.",
  ],
  keyboard: [],
  a11y: [
    "The state is always a word, never a color or a wave alone.",
    "The wave is aria-hidden, so nothing is read while it moves.",
    "Each hue is paired with the agent's name wherever it carries meaning.",
  ],
};

const CREW: { name: string; hue: CrewHue; state: CrewState }[] = [
  { name: "Scout", hue: "sky", state: "done" },
  { name: "Builder", hue: "violet", state: "working" },
  { name: "Tester", hue: "bubblegum", state: "waiting" },
  { name: "Docs", hue: "amber", state: "queued" },
];

function CrewDemo() {
  return (
    <ul className="m-0 grid w-full max-w-xs list-none gap-3 p-0">
      {CREW.map((a) => (
        <li key={a.name} className="flex items-center justify-between gap-4 text-body">
          <span className="font-label">{crewLabel(a)}</span>
          <CrewStatus state={a.state} hue={a.hue} />
        </li>
      ))}
    </ul>
  );
}

function LiveDemo() {
  const task = useCrewTask();
  const self = useSelfRun(() => {
    if (!task.live) task.start();
  }, { every: 3000, first: 400 });
  return (
    <div ref={self.ref} className="grid w-full max-w-xs gap-4">
      <Button size="sm" variant={task.live ? "secondary" : "primary"} onClick={task.live ? task.stop : task.start} className="justify-self-start">
        {task.live ? "Stop" : "Run the task"}
      </Button>
      <ul className="m-0 grid list-none gap-3 p-0">
        {task.members.map((m) => (
          <li key={m.name} className="flex items-center justify-between gap-4 text-body">
            <span className="font-label">{crewLabel(m)}</span>
            <CrewStatus state={m.state} hue={m.hue} />
          </li>
        ))}
      </ul>
      <CrewFigure value={String(task.done)} unit="of 6 tasks done" />
    </div>
  );
}


export default function CrewStatusPage() {
  return (
    <Page meta={meta} docs={docs} tile={<LiveDemo />}>
      <Stage title="A crew of four" code="CrewDemo" caption="Each agent keeps its hue. Only the working one has a wave; the others say where they are in words.">
        <CrewDemo />
      </Stage>
      <Stage title="While a task runs" tier="expressive" code="LiveDemo" caption="Run the task. Waves come and go with the work, and the figure rolls each time a task is done.">
        <LiveDemo />
      </Stage>
      <TryIt
        of="CrewStatus"
        component={CrewStatus}
        props={{ state: "working", hue: "violet" }}
        controls={[{ name: "state", options: ["queued", "working", "waiting", "done", "stopped", "failed"] }, { name: "hue", options: ["sky", "violet", "bubblegum", "amber"] }]}
      />
    </Page>
  );
}
