import { EvalBench, type EvalCase } from "@/components/eval-bench";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "eval-bench",
  title: "Eval bench",
  lede: "A frameless Device agent evaluation and regression bench with a smoked-LCD pass bar, filter tabs, Geist Mono traces, and Re-run failed key.",
  order: 0.91,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Verify agent regressions on a frameless hardware bench parted by 1px hairlines. A smoked-LCD pass-rate bar inside a 4px-inset aluminium well maps each eval spec to monochrome pass or signal-red fail segments while arrow keys step Device's cobalt bar across cases to inspect Geist Mono traces and trigger Re-run failed. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Filter tabs (All, Failed, Passed) stay inline with the title over a recessed pass-rate meter and single-tab-stop listbox with zero dead space between rows. Pressing Re-run failed clears failing specs to 100% pass, flips the smoked-LCD readout to ALL PASS, and lets Reset restore the initial run.",
};

export const docs: PageDocs = {
  components: ["eval-bench"],
  exports: ["EvalBench"],
  usage: `import { EvalBench } from "@/components/eval-bench";

// Needs data-material="device" on <html>.
<EvalBench title="Eval bench" showTrace />`,
  use: [
    "Reviewing automated agent evals, regression assertions, and failure traces inside a Device workflow.",
    "Filtering failing specs and re-running them directly from one compact hardware surface.",
  ],
  skip: [
    "Watching live multi-agent orchestration trees—use AgentOrchestrator.",
    "Reading an unstructured chronological command stream—use EventTape.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Moves the cobalt selection bar through visible evaluation specs."],
    [["Home", "End"], "Jumps to the first or last visible spec."],
    [["Tab"], "Moves between filter tabs, the spec list, Re-run failed, and Reset hardware keys."],
  ],
  a11y: [
    "Filter buttons expose tablist semantics and the smoked-LCD pass-rate bar exposes native meter semantics.",
    "Pass and fail status are always printed in words and scores beside the recessed lamp.",
    "Filter switches, re-runs, and resets announce once in a polite status region.",
  ],
};

const GREEN_SUITE: EvalCase[] = [
  { id: "g1", name: "Contrast parity", suite: "a11y/contrast", status: "passed", score: "100%", latency: "0.4s", trace: "PASS 42/42 pairs cleared 4.5:1 AA on light and dark." },
  { id: "g2", name: "Concentric corners", suite: "layout/radii", status: "passed", score: "100%", latency: "0.3s", trace: "PASS inner radius matches outer minus inset across 6 wells." },
  { id: "g3", name: "320px reflow", suite: "layout/mobile", status: "passed", score: "100%", latency: "0.4s", trace: "PASS layout/mobile verified clean (0px horizontal overflow)." },
  { id: "g4", name: "Keyboard trap", suite: "a11y/focus", status: "passed", score: "100%", latency: "0.5s", trace: "PASS single Tab stop listbox with arrow wrap verified." },
];

function EvalBenchDemo() {
  return <EvalBench title="Eval bench" showTrace />;
}

function TileEvalBenchDemo() {
  return <EvalBench title="Eval bench" showTrace={false} />;
}

function AllPassEvalDemo() {
  return <EvalBench title="Release gate evals" cases={GREEN_SUITE} showTrace />;
}

export default function EvalBenchPage() {
  return (
    <Page meta={meta} docs={docs} tile={<TileEvalBenchDemo />}>
      <Stage
        title="Regression suite with failing spec"
        tier="instant"
        size="lg"
        code="EvalBenchDemo"
        caption="Inspect the failing 320px reflow trace in Geist Mono, filter by Failed or Passed, and press Re-run failed to clear the bench."
      >
        <EvalBenchDemo />
      </Stage>

      <Stage
        title="All-pass release bench"
        tier="instant"
        size="lg"
        code="AllPassEvalDemo"
        caption="When every eval clears, the smoked-LCD bar settles to monochrome ink and prints ALL PASS."
      >
        <AllPassEvalDemo />
      </Stage>

      <TryIt
        of="EvalBench"
        component={EvalBench}
        props={{ title: "Eval bench", showTrace: true }}
        controls={["title", "showTrace"]}
      />
    </Page>
  );
}
