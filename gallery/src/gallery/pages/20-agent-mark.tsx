import { useState } from "react";
import { AGENT_STATES, AGENT_STATE_WORDS, AGENTS, AgentMark, type AgentId, type AgentMarkState } from "@/components/agent-mark";
import { Segmented } from "@/components/segmented";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "agent-mark",
  title: "Agent mark",
  lede: "Eight agents, each with its own glyph and traditional Japanese colour.",
  order: 0.5,
  group: "Agents",
  verbs: ["watch"],
  worlds: ["flat"],
  summary:
    "Depth's eight agent marks — Vesper, Oriel, Rill, Admiral, Crocus, Moss, Dawn and Equinox — each drawn in a three-stop gradient from a traditional Japanese palette, with a top sheen from 24px up, a 16% tinted wash below 24px, and six states (idle, thinking, working, waiting, done and sorry). An agent's colour only ever marks that agent; Beni is reserved for sorry. It belongs to Depth.",
  tiers: ["expressive"],
  mechanism:
    "Nothing moves at rest. Thinking breathes gently to 1.06; working pulses each glyph part in order, 150ms apart; waiting bobs inside a Depth blue ring; done pops once into a white check on a circle in the agent’s colour on Depth's expressive spring; sorry turns Beni and shakes once. Under reduced motion every state stands still.",
};

export const docs: PageDocs = {
  components: ["agent-mark"],
  exports: ["AgentMark"],
  usage: `import { AgentMark } from "@/components/agent-mark";

<AgentMark agent="vesper" size={36} state="working" />`,
  use: [
    "Identifying each agent in a crew, swarm, approval, or status row with a distinct shape and colour.",
    "Showing what an agent is doing (thinking, working, waiting, done, or sorry) beside its name.",
  ],
  skip: [
    "Another world's page. AgentMark belongs to Depth and needs data-material=\"flat\" on <html>.",
    "Buttons or general status indicators. An agent's colour only ever marks that agent.",
  ],
  keyboard: [],
  a11y: [
    "Rendered with role=\"img\" and aria-label naming the agent and active state by default; pass label to override.",
    "Pass decorative when the agent's name and state already sit in text beside the mark.",
    "Under reduced motion every animated state holds still while keeping its visual cue (the blue ring for waiting, the check for done, Beni for sorry).",
  ],
};

const SIZES = [16, 20, 24, 32, 48] as const;

function TeamDemo() {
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
            data-part="paper"
            className="matter-paper flex flex-col items-center gap-2 rounded-surface bg-surface-1 px-3 py-4 text-center"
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
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="All eight agents in all six states"
      className="w-full max-w-3xl overflow-x-auto rounded-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <div
        data-part="paper"
        className="matter-paper grid min-w-[34rem] gap-3 rounded-surface bg-surface-1 p-4 sm:p-5"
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
  return (
    <div data-part="paper" className="matter-paper grid w-full max-w-xs grid-cols-4 place-items-center gap-4 rounded-surface bg-surface-1 p-5">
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
        caption="Eight agents, each with its own glyph and traditional Japanese colour. Switch the state to preview thinking, working, waiting, done and sorry."
      >
        <TeamDemo />
      </Stage>

      <Stage
        title="All eight agents in all six states"
        tier="expressive"
        code="MatrixDemo"
        caption="Idle rests still, thinking breathes to 1.06, working pulses each part 150ms apart, waiting bobs inside a Depth blue ring, done pops into a check, and sorry turns Beni and shakes once."
      >
        <MatrixDemo />
      </Stage>

      <Stage
        title="Sizes (16 to 48px)"
        tier="instant"
        code="SizesDemo"
        caption="Below 24px (16 and 20px) a 16% colour wash sits behind the glyph at 72%. From 24px up, the white top sheen and hue drop shadow appear."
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
