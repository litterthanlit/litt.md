import { PromptDeck } from "@/components/prompt-deck";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "prompt-deck",
  title: "Prompt deck",
  lede: "A frameless Device agent prompt console with context chips, a recessed effort selector well, and smoked-LCD readout.",
  order: 0.99,
  group: "Agents",
  worlds: ["device"],
  verbs: ["type", "select", "press"],
  summary:
    "Compose and dispatch an agent task on a clean theme-native surface parted by 1px hairlines. Removable Geist Mono file chips sit along the top beside a compact smoked-LCD status readout; a recessed 3-key effort well (Fast, Balanced, Deep) and tactile Dispatch / Stop key sit at the foot. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "The borderless All Geist textarea sends on Enter (Shift+Enter adds a newline) and shows Device's cobalt focus ring on keyboard focus. Effort keys live in a concentric 4px-inset radiogroup well; dispatching latches the smoked-LCD readout into RUN with a red signal lamp until completed or stopped by hand.",
};

export const docs: PageDocs = {
  components: ["prompt-deck"],
  exports: ["PromptDeck"],
  usage: `import { PromptDeck } from "@/components/prompt-deck";

// Needs data-material="device" on <html>.
<PromptDeck defaultEffort="balanced" />`,
  use: [
    "Dispatching coding, review, or verification tasks to an agent under Device with explicit file context and reasoning effort.",
    "Keeping prompt entry crisp and readable on the host surface while reserving smoked LCD glass for run status.",
  ],
  skip: [
    "General chat message fields with file upload queues—use Composer.",
    "Quick keyboard jump palettes across routes and actions—use CommandMenu.",
  ],
  keyboard: [
    [["Enter"], "Dispatches the current prompt (or stops an active run)."],
    [["Shift", "Enter"], "Inserts a newline in the prompt field."],
    [["←", "→"], "Steps between Fast, Balanced, and Deep inside the effort selector well."],
  ],
  a11y: [
    "Prompt textarea has an explicit accessible label, and every removable file chip names the file it removes.",
    "Effort presets form a single-tab-stop radiogroup inside the recessed well.",
    "Dispatch, stop, completion, and chip changes announce politely in a live status region.",
  ],
};

function PromptDeckDemo() {
  return <PromptDeck defaultEffort="balanced" />;
}

function EmptyDeckDemo() {
  return (
    <PromptDeck
      defaultValue=""
      defaultEffort="deep"
      defaultFiles={[{ id: "tokens", name: "tokens.css" }]}
      placeholder="Ask the agent to inspect a component or run checks…"
    />
  );
}

export default function PromptDeckPage() {
  return (
    <Page meta={meta} docs={docs} tile={<PromptDeckDemo />}>
      <Stage
        title="Agent prompt deck with context chips"
        tier="instant"
        size="lg"
        code="PromptDeckDemo"
        caption="Remove or re-attach Geist Mono context chips, switch reasoning effort in the recessed well, and press Dispatch or Enter to latch a run."
      >
        <PromptDeckDemo />
      </Stage>

      <Stage
        title="Empty draft on Deep effort"
        tier="instant"
        size="lg"
        code="EmptyDeckDemo"
        caption="Dispatch disables automatically while the prompt is empty; typing unlocks the key immediately."
      >
        <EmptyDeckDemo />
      </Stage>

      <TryIt
        of="PromptDeck"
        component={PromptDeck}
        props={{ defaultEffort: "balanced" }}
        controls={[
          "placeholder",
          { name: "defaultEffort", options: ["fast", "balanced", "deep"] },
        ]}
      />
    </Page>
  );
}
