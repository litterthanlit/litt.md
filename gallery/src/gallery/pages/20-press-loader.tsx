import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { PressLoader, type PressLoaderVariant } from "@/components/press-loader";
import { Segmented } from "@/components/segmented";
import { Page, Stage, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "press-loader",
  title: "Press loader",
  lede: "Four tactile warm-stone agentic loaders built from Press trays, carved slots and top-lit blocks.",
  order: 1.06,
  group: "Agents",
  verbs: ["select", "watch"],
  worlds: ["press"],
  summary:
    "Four physical agentic loaders built for Press's warm-stone instrument grammar: weighted stone keys depressing in a tray, a top-lit carriage gliding inside a carved groove, discrete Blue 4 step detents, and calibrated drafting slots. Available in full instrument (md) and inline compact (sm) trays. It belongs to Press.",
  tiers: ["instant", "responsive"],
  mechanism:
    "All four mechanisms run on a single shared requestAnimationFrame loop writing only transform and opacity directly to the DOM (zero per-frame React re-renders). Each stops automatically when paused, off-screen via IntersectionObserver, or under reduced motion, pre-rolling to a balanced mid-work frame when stilled.",
};

export const docs: PageDocs = {
  components: ["press-loader"],
  exports: ["PressLoader"],
  usage: `import { PressLoader } from "@/components/press-loader";

<PressLoader
  variant="keys"
  label="Reviewing pull request #194"
  detail="Reading 3 modified files"
  step={2}
  steps={4}
  seconds={4}
  paused={!running}
/>`,
  use: [
    "Active agent reasoning, build checks, parallel worker rows and streaming chat turns inside Press interfaces.",
    "When you want a tactile, physical warm-stone status instrument rather than a flat spinner or hardware LCD.",
  ],
  skip: [
    "Another world's page. PressLoader belongs to Press's warm-stone trays, carved slots and top-lit blocks.",
    "Deterministic file uploads with a known percentage. Use Progress.",
    "Button busy states. Use Button's loading prop.",
  ],
  keyboard: [[["Tab"], "PressLoader is a status indicator and takes no focus; its companion controls remain standard Press keys."]],
  a11y: [
    "Exposes role=\"status\" with aria-live=\"polite\" named by the live phase label.",
    "The animated stone mechanism and ticking seconds are aria-hidden so screen readers are never flooded.",
    "Under reduced motion, nothing animates and each mechanism rests on a balanced mid-work pose.",
  ],
};

const MECHANISMS: { value: PressLoaderVariant; label: string; title: string; detail: string }[] = [
  { value: "keys", label: "Keys", title: "Thinking through the change", detail: "Weighted stone keys settling in a tray" },
  { value: "carriage", label: "Carriage", title: "Building production bundle", detail: "Top-lit stone shuttle in a carved slot" },
  { value: "steps", label: "Steps", title: "Running CI checks on PR #194", detail: "Discrete Blue 4 step detents" },
  { value: "draft", label: "Draft", title: "Drafting release summary", detail: "Calibrated drafting slots" },
];

function InteractiveLoaderDemo() {
  const [variant, setVariant] = useState<PressLoaderVariant>("keys");
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(2);
  const [seconds, setSeconds] = useState(3);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    timerRef.current = window.setInterval(() => {
      setSeconds((s) => s + 1);
      setStep((cur) => (cur >= 4 ? 1 : cur + 1));
    }, 1200);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [running]);

  const current = MECHANISMS.find((m) => m.value === variant) ?? MECHANISMS[0]!;

  return (
    <Card as="div" className="w-full max-w-lg">
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            legend="Loader mechanism"
            size="sm"
            value={variant}
            onValueChange={(v) => {
              setVariant(v as PressLoaderVariant);
              setRunning(true);
            }}
            options={MECHANISMS.map((m) => ({ value: m.value, label: m.label }))}
          />
          <Button
            size="sm"
            variant={running ? "secondary" : "primary"}
            onClick={() => setRunning((r) => !r)}
          >
            {running ? "Pause" : "Run"}
          </Button>
        </div>

        <PressLoader
          variant={variant}
          label={current.title}
          detail={current.detail}
          step={variant === "steps" ? step : undefined}
          steps={variant === "steps" ? 4 : undefined}
          seconds={seconds}
          paused={!running}
        />

        <div className="flex flex-wrap items-center gap-2">
          <PressLoader
            size="sm"
            variant={variant}
            label={current.title}
            step={variant === "steps" ? step : undefined}
            steps={variant === "steps" ? 4 : undefined}
            seconds={seconds}
            paused={!running}
          />
        </div>
      </div>
    </Card>
  );
}

function AllFourDemo() {
  return (
    <div className="grid w-full max-w-lg gap-3">
      <PressLoader variant="keys" label="Thinking through the change" detail="Weighted stone keys" paused />
      <PressLoader variant="carriage" label="Building production bundle" detail="Carriage shuttle slot" paused />
      <PressLoader variant="steps" label="Running CI checks" detail="Discrete step detents" step={2} steps={4} paused />
      <PressLoader variant="draft" label="Drafting release summary" detail="Calibrated drafting slots" paused />
    </div>
  );
}

export const study: PageStudy = {
  object: (
    <div className="grid w-full max-w-md gap-2.5">
      <PressLoader variant="keys" label="Thinking through the change" detail="Reading 3 modified files" seconds={3} paused />
      <PressLoader variant="carriage" label="Building production bundle" seconds={6} paused />
      <PressLoader variant="steps" label="Running CI checks" step={3} steps={4} paused />
      <PressLoader variant="draft" label="Drafting release summary" paused />
    </div>
  ),
  parts: [
    { name: "The recessed loader tray", selector: "[data-part=tray]" },
    { name: "The raised stone key", selector: "[data-part=block]" },
  ],
  states: {
    default: <PressLoader variant="keys" label="Thinking through the change" seconds={3} paused />,
    loading: <PressLoader variant="steps" label="Running CI checks" step={2} steps={4} seconds={5} paused />,
  },
};

export default function PressLoaderPage() {
  return (
    <Page
      meta={meta}
      docs={docs}
      study={study}
      tile={<PressLoader variant="keys" label="Thinking through the change" seconds={3} paused />}
    >
      <Stage
        title="Interactive mechanisms"
        tier="responsive"
        caption="Pick any mechanism or press Run to watch Press's stone trays, carved grooves and Blue 4 detents move with physical weight."
        code="InteractiveLoaderDemo"
      >
        <InteractiveLoaderDemo />
      </Stage>

      <Stage
        title="All four mechanisms"
        tier="instant"
        caption="Keys for thinking, carriage for execution, steps for verification, and draft for streaming prose — each in full (md) or inline (sm) trays."
        code="AllFourDemo"
      >
        <AllFourDemo />
      </Stage>
    </Page>
  );
}
