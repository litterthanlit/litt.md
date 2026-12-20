import { useEffect, useState } from "react";
import { PromptBox, type PromptContextChip, type PromptModelOption } from "@/components/prompt-box";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "prompt-box",
  title: "Prompt box",
  lede: "A prompt field, context chips, model switch and ink send circle.",
  order: 1.00001,
  group: "Agents",
  verbs: ["press", "type"],
  worlds: ["flat"],
  summary:
    "An agent prompt composer on one white Depth paper: optional removable file context chips above a clean borderless field, a quiet model pill switcher on the bottom left, and one circular ink action button on the right that turns into Stop while streaming. It belongs to Depth.",
  tiers: ["instant"],
  mechanism:
    "Nothing moves on load. Typing lights the action circle into full ink on the instant tier; pressing Enter or clicking sends the prompt and flips the circle to Stop until the response finishes or is stopped. Under reduced motion every change lands at once.",
};

export const docs: PageDocs = {
  components: ["prompt-box"],
  exports: ["PromptBox"],
  usage: `import { PromptBox } from "@/components/prompt-box";

<PromptBox
  models={[
    { value: "sonnet", label: "Sonnet" },
    { value: "opus", label: "Opus" },
  ]}
  context={[{ id: "1", label: "tokens.css" }]}
  onSubmit={(prompt, model) => console.log(model, prompt)}
/>`,
  use: [
    "Starting or steering an agent session on a Depth screen without a cluttered multi-row toolbar.",
    "Pairing a clean prompt input with attached file chips, a compact model switcher, and a single send/stop action.",
  ],
  skip: [
    "Another world's page. PromptBox belongs to Depth's white paper on the grey ground, and needs data-material=\"flat\" on <html>.",
    "Hardware-key composer with mode lamps. Use Composer.",
  ],
  keyboard: [
    [["Enter"], "Sends the prompt when the field has text and the agent is idle."],
    [["Shift", "Enter"], "Inserts a newline inside the prompt field."],
    [["Tab"], "Moves across context remove buttons, the field, the model switch and the send/stop circle."],
  ],
  a11y: [
    "The textarea carries an accessible label and stays read-only while running so the sent prompt remains readable.",
    "The send/stop circle updates its aria-label between Send prompt and Stop response, and announces submissions via a polite live region.",
    "Context chips expose dedicated Remove <name> buttons when removable.",
  ],
};

const MODELS: PromptModelOption[] = [
  { value: "sonnet", label: "Sonnet" },
  { value: "opus", label: "Opus" },
];

const INITIAL_CHIPS: PromptContextChip[] = [
  { id: "tokens", label: "tokens.css" },
  { id: "tool-call", label: "tool-call.tsx" },
];

function PromptBoxDemo() {
  const [value, setValue] = useState("Audit dark-mode contrast across the new agent cards");
  const [model, setModel] = useState("opus");
  const [chips, setChips] = useState<PromptContextChip[]>(INITIAL_CHIPS);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => {
      setRunning(false);
      setStatus("Ready");
    }, 2200);
    return () => window.clearTimeout(id);
  }, [running]);

  const handleSubmit = (_prompt: string, picked: string) => {
    const label = MODELS.find((m) => m.value === picked)?.label ?? picked;
    setRunning(true);
    setStatus(`Running on ${label}`);
  };

  return (
    <PromptBox
      value={value}
      onValueChange={(v) => {
        setValue(v);
        if (status) setStatus("");
      }}
      models={MODELS}
      model={model}
      onModelChange={setModel}
      context={chips}
      onRemoveContext={(id) => setChips((prev) => prev.filter((c) => c.id !== id))}
      running={running}
      status={status}
      onSubmit={handleSubmit}
      onStop={() => {
        setRunning(false);
        setStatus("Stopped");
      }}
    />
  );
}

/** Self-running tile: toggles quietly between Sonnet and Opus on a poised prompt until a hand arrives. */
function PromptBoxTile() {
  const [model, setModel] = useState("opus");
  const [running, setRunning] = useState(false);
  const run = useSelfRun((n) => setModel(n % 2 === 0 ? "sonnet" : "opus"), { every: 2400, first: 1800 });

  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <PromptBox
        defaultValue="Audit dark-mode contrast across the new agent cards"
        models={MODELS}
        model={model}
        onModelChange={setModel}
        context={[{ id: "tokens", label: "tokens.css" }]}
        running={running}
        status={running ? "Streaming" : undefined}
        onSubmit={() => setRunning(true)}
        onStop={() => setRunning(false)}
      />
    </div>
  );
}

function StreamingPromptDemo() {
  const [running, setRunning] = useState(true);
  return (
    <PromptBox
      defaultValue="Generate 390px and 320px screenshots for PR #185"
      models={MODELS}
      defaultModel="sonnet"
      context={[{ id: "qa", label: "qa_agents.py" }]}
      running={running}
      status={running ? "Streaming" : "Stopped"}
      onSubmit={() => setRunning(true)}
      onStop={() => setRunning(false)}
    />
  );
}

export default function PromptBoxPage() {
  return (
    <Page meta={meta} docs={docs} tile={<PromptBoxTile />}>
      <Stage
        title="Composer with context"
        tier="instant"
        code="PromptBoxDemo"
        caption="Remove a context chip, switch between Sonnet and Opus, or press Enter to send and watch the ink circle switch to Stop."
      >
        <PromptBoxDemo />
      </Stage>

      <Stage
        title="Streaming state"
        tier="instant"
        code="StreamingPromptDemo"
        caption="While the agent streams, the prompt stays readable and the ink action circle becomes Stop."
      >
        <StreamingPromptDemo />
      </Stage>

      <TryIt
        of="PromptBox"
        component={PromptBox}
        props={{
          placeholder: "Ask the agent anything...",
          models: MODELS,
          defaultModel: "opus",
          context: [{ id: "tokens", label: "tokens.css" }],
        }}
        controls={["placeholder", "running"]}
      />
    </Page>
  );
}
