import { useState } from "react";
import { AGENT_PHASES, AGENT_STATES, AGENT_STATE_WORDS, AGENTS, AgentMark, type AgentId, type AgentMarkState } from "@/components/agent-mark";
import { useMaterial } from "@/motion";
import { Segmented } from "@/components/segmented";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "agent-mark",
  title: "Agent mark",
  lede: "One agent's mark, and what it is doing.",
  order: 0.5,
  group: "Agents",
  verbs: ["watch"],
  worlds: ["flat", "device"],
  ledeByWorld: {
    flat: "Eight agents, each with its own glyph and traditional Japanese colour.",
    device: "An agent's state drawn as a halftone form on a small dot-matrix screen.",
  },
  summary:
    "Depth's eight agent marks (Vesper, Oriel, Rill, Admiral, Crocus, Moss, Dawn and Equinox), each drawn in a three-stop gradient from a traditional Japanese palette, with a top sheen from 24px up, a 16% tinted wash below 24px, and six states (idle, thinking, working, waiting, done and sorry). What an agent is doing (searching, organizing, reasoning, planning, building, running or writing) is a state of the same mark. An agent's colour only ever marks that agent; Beni is reserved for sorry. It belongs to Depth.",
  summaryByWorld: {
    device: "An agent's mark on a small dot-matrix screen: its state drawn as a halftone form, a ring that breathes while it thinks, a wave that travels while it runs, lines that fill while it writes. Idle, waiting, done and sorry hold one still frame. Device has no agent colours, so the agent is named in words beside the mark.",
  },
  tiers: ["expressive"],
  mechanism:
    "Nothing moves at rest. Thinking breathes gently to 1.06; working pulses each glyph part in order, 150ms apart; waiting bobs inside a Depth blue ring; done pops once into a white check on a circle in the agent\u2019s colour on Depth's expressive spring; sorry turns Beni and shakes once. A phase moves as thinking or working does. Under reduced motion every state stands still.",
  movesByWorld: {
    device: "Nothing moves at rest. While the agent thinks, works or is in a phase, one frame loop draws its form and a new state fades in over the old one; it runs only while the part is on screen. Idle, waiting, done and sorry hold one still frame. Under reduced motion every state is one still frame.",
  },
};

export const docs: PageDocs = {
  components: ["agent-mark"],
  exports: ["AgentMark"],
  usage: `import { AgentMark } from "@/components/agent-mark";

<AgentMark agent="vesper" size={36} state="working" />
<AgentMark agent="crocus" size={28} state="searching" />`,
  use: [
    "Identifying each agent in a crew, swarm, approval, or status row with a distinct shape and colour.",
    "Showing what an agent is doing (thinking, working, waiting, done, sorry, or a phase such as searching or writing) beside its name.",
  ],
  useByWorld: {
    device: [
      "Marking an agent's status row with a screen that shows what it is doing.",
      "Showing a phase (searching, building, writing) as its own form, so a glance tells which one the agent is in.",
    ],
  },
  skip: [
    "Another world's page. AgentMark's colours belong to Depth and need data-material=\"flat\" on <html>.",
    "Buttons or general status indicators. An agent's colour only ever marks that agent.",
    "A sentence or a step count. Put the words beside the mark, and use Plan for the steps.",
  ],
  skipByWorld: {
    device: [
      "Buttons or general status indicators.",
      "A sentence or a step count. Put the words beside the mark, and use Plan for the steps.",
    ],
  },
  keyboard: [],
  a11y: [
    "Rendered with role=\"img\" and an aria-label naming the agent and active state.",
    "Pass decorative when the agent's name and state already sit in text beside the mark.",
    "Under reduced motion every animated state holds still while keeping its visual cue (the blue ring for waiting, the check for done, Beni for sorry).",
  ],
  a11yByWorld: {
    device: [
      "Rendered with role=\"img\" and an aria-label naming the agent and active state.",
      "Pass decorative when the agent's name and state already sit in text beside the mark.",
      "Under reduced motion every state is one still frame; the label still says the state.",
    ],
  },
};

/** Depth's white paper under a demo; in any other world the marks sit on the page itself. */
const paper = (flat: boolean, layout: string) =>
  flat ? { "data-part": "paper", className: "matter-paper rounded-surface bg-surface-1 " + layout } : { className: layout };

const SIZES = [16, 20, 24, 32, 48] as const;

function TeamDemo() {
  const flat = useMaterial() === "flat";
  const [state, setState] = useState<AgentMarkState>("idle");
  return (
    <div className="grid w-full max-w-2xl justify-items-center gap-6">
      <div className="max-w-full overflow-x-auto">
        <Segmented
          legend="State"
          size="sm"
          value={state}
          onValueChange={setState}
          options={AGENT_STATES.map((s) => ({ value: s, label: AGENT_STATE_WORDS[s] }))}
        />
      </div>
      <ul className="m-0 grid w-full list-none grid-cols-2 gap-4 p-0 sm:grid-cols-4">
        {AGENTS.map((a) => (
          <li
            key={a.id}
            {...paper(flat, "flex flex-col items-center gap-2 px-3 py-4 text-center")}
          >
            <AgentMark agent={a.id} size={44} state={state} />
            <div className="grid gap-0.5">
              <span className="text-body font-label text-fg">{a.name}</span>
              <span className="text-caption text-fg-muted">{a.label}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MatrixDemo() {
  const flat = useMaterial() === "flat";
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="All eight agents in all six states"
      className="w-full max-w-3xl overflow-x-auto rounded-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <div
        {...paper(flat, "grid min-w-[34rem] gap-3 p-4 sm:p-5")}
      >
        <div className="grid grid-cols-[6.5rem_repeat(6,minmax(0,1fr))] items-center gap-2 border-b border-line pb-2 text-center text-caption font-label text-fg-muted">
          <span className="text-left">Agent</span>
          {AGENT_STATES.map((s) => (
            <span key={s}>{AGENT_STATE_WORDS[s]}</span>
          ))}
        </div>
        {AGENTS.map((a) => (
          <div
            key={a.id}
            className="grid grid-cols-[6.5rem_repeat(6,minmax(0,1fr))] items-center gap-2 py-1"
          >
            <span className="grid text-left">
              <span className="text-small font-label text-fg">{a.name}</span>
              <span className="text-caption text-fg-muted">{a.label}</span>
            </span>
            {AGENT_STATES.map((s) => (
              <span key={s} className="grid place-items-center">
                <AgentMark agent={a.id} size={32} state={s} decorative />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function PhasesDemo() {
  const [agent, setAgent] = useState<AgentId>("crocus");
  return (
    <ul className="m-0 grid w-full max-w-2xl list-none grid-cols-2 gap-4 p-0 sm:grid-cols-4">
      {AGENT_PHASES.map((p) => (
        <li key={p} className="flex flex-col items-center gap-2 text-center">
          <AgentMark agent={agent} size={48} state={p} decorative />
          <span className="text-small font-label text-fg">{AGENT_STATE_WORDS[p]}</span>
        </li>
      ))}
      <li className="col-span-full flex flex-wrap justify-center gap-1.5">
        {AGENTS.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={agent === a.id}
            onClick={() => setAgent(a.id)}
            className={
              "matter-target relative inline-flex h-8 cursor-pointer items-center rounded-control px-3 text-small transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
              (agent === a.id ? "font-label text-fg" : "text-fg-muted hover:text-fg")
            }
          >
            {a.name}
          </button>
        ))}
      </li>
    </ul>
  );
}

function SizesDemo() {
  const [agent, setAgent] = useState<AgentId>("vesper");
  return (
    <div className="grid w-full max-w-xl justify-items-center gap-5">
      <div className="flex flex-wrap items-end justify-center gap-6">
        {SIZES.map((px) => (
          <div key={px} className="flex flex-col items-center gap-2">
            <AgentMark agent={agent} size={px} />
            <span className="text-caption tabular-nums text-fg-muted">{px}px</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {AGENTS.map((a) => (
          <button
            key={a.id}
            data-agent-action="select"
            type="button"
            aria-pressed={agent === a.id}
            onClick={() => setAgent(a.id)}
            className={
              "matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-small transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
              (agent === a.id ? "bg-surface-1 font-label text-fg" : "text-fg-muted hover:text-fg")
            }
          >
            <AgentMark agent={a.id} size={16} decorative />
            <span>{a.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function MarkTile() {
  const flat = useMaterial() === "flat";
  return (
    <div {...paper(flat, "grid w-full max-w-xs grid-cols-4 place-items-center gap-4 p-5")}>
      {AGENTS.map((a) => (
        <AgentMark key={a.id} agent={a.id} size={36} />
      ))}
    </div>
  );
}

export default function AgentMarkPage() {
  return (
    <Page meta={meta} docs={docs} tile={<MarkTile />}>
      <Stage
        title="The agent team"
        tier="expressive"
        code="TeamDemo"
        caption="Eight agents. Switch the state to preview thinking, working, waiting, done and sorry."
      >
        <TeamDemo />
      </Stage>

      <Stage
        title="All eight agents in all six states"
        tier="expressive"
        code="MatrixDemo"
        caption="Idle rests still. Thinking and working move while the agent works; waiting, done and sorry each have a mark of their own."
      >
        <MatrixDemo />
      </Stage>

      <Stage
        title="What it is doing"
        tier="expressive"
        code="PhasesDemo"
        caption="Searching, organizing, reasoning, planning, building, running and writing are states of the same mark. Reasoning and planning move as thinking does, the rest as working does."
      >
        <PhasesDemo />
      </Stage>

      <Stage
        title="Sizes (16 to 48px)"
        tier="instant"
        code="SizesDemo"
        caption="From 16 to 48px the mark keeps its shape and takes whatever room it is given."
      >
        <SizesDemo />
      </Stage>

      <TryIt
        of="AgentMark"
        component={AgentMark}
        props={{ agent: "vesper", size: 48, state: "working" }}
        controls={[
          { name: "agent", options: AGENTS.map((a) => a.id) },
          "size",
          { name: "state", options: [...AGENT_STATES] },
        ]}
      />
    </Page>
  );
}
