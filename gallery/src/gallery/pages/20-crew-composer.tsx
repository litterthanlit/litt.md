import { useState } from "react";
import { CrewComposer, type CrewChip } from "@/components/crew-composer";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "crew-composer",
  title: "Crew composer",
  lede: "Ask a crew for something, with each agent's context in its color.",
  order: 0.507,
  group: "Agents",
  verbs: ["type", "press", "select"],
  worlds: ["flat"],
  summary:
    "Where a person asks a crew for something: the ask in a field that grows, the context as chips each marked in the hue of the agent that will read it, the mode as Flat's segmented control, and Send as a round button in the pop. It belongs to Flat.",
  tiers: ["instant", "responsive"],
  mechanism: "Send presses in to Flat's press scale on the instant tier. The mode's pill glides on the responsive spring. Nothing else moves.",
};

export const docs: PageDocs = {
  components: ["crew-composer"],
  exports: ["CrewComposer"],
  usage: `import { CrewComposer } from "@/components/crew-composer";

<CrewComposer
  value={ask}
  onValueChange={setAsk}
  chips={[{ name: "pay.tsx", hue: "violet", file: true }]}
  modes={[{ value: "fast", label: "Fast" }, { value: "deep", label: "Deep" }]}
  mode={mode}
  onModeChange={setMode}
  onSend={send}
/>`,
  use: ["Starting a task for a crew, where the context each agent gets is worth showing."],
  skip: ["Another world's page. CrewComposer belongs to Flat.", "A chat with one assistant and attachments. Use Composer or PromptBox."],
  keyboard: [
    [["Enter"], "Sends the ask."],
    [["Shift", "Enter"], "Breaks the line."],
    [["Tab"], "Moves through the field, each chip's remove button, the mode and Send."],
  ],
  a11y: ["The composer is a form labelled by its label, and the field by the same words.", "Each remove button is named for its chip.", "Send is named Send, and is off until there is something to send."],
};

const START: CrewChip[] = [
  { name: "pay.tsx", hue: "violet", file: true },
  { name: "retry.test.ts", hue: "bubblegum", file: true },
  { name: "Stripe docs", hue: "sky" },
];

function ComposerDemo() {
  const [ask, setAsk] = useState("Make checkout retry on network errors, and add a test for it");
  const [chips, setChips] = useState(START);
  const [mode, setMode] = useState<"fast" | "deep">("deep");
  return (
    <CrewComposer
      value={ask}
      onValueChange={setAsk}
      chips={chips}
      onRemoveChip={(name) => setChips((c) => c.filter((x) => x.name !== name))}
      modes={[
        { value: "fast", label: "Fast" },
        { value: "deep", label: "Deep" },
      ]}
      mode={mode}
      onModeChange={setMode}
      onSend={() => setAsk("")}
    />
  );
}

/* The wall's tile holds no accent fill (R6): an empty ask, so Send waits in grey. */
function ComposerTile() {
  const [ask, setAsk] = useState("");
  return <CrewComposer value={ask} onValueChange={setAsk} chips={START} onSend={() => setAsk("")} />;
}

export default function CrewComposerPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ComposerTile />}>
      <Stage title="Ask the crew" code="ComposerDemo" caption="The chips carry the color of the agent that will read them: violet for Builder, pink for Tester, sky for Scout. Send is the one blue.">
        <ComposerDemo />
      </Stage>
    </Page>
  );
}
