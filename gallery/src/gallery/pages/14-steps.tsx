import { useState } from "react";
import { Button } from "@/components/button";
import { Steps, type Step } from "@/components/steps";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "steps",
  title: "Steps",
  lede: "Where someone is in a flow of a few steps.",
  order: 6.03,
  group: "Navigation",
  verbs: ["press"],
  summary:
    "Where someone is in a flow of a few steps, said in words: \"Step two of four\" over a row of names, the current one in ink, done ones grey with a tick. In a narrow box it is one sentence. Done steps can be gone back to; nothing animates.",
  summaryByWorld: {
    matte:
      "Where someone is in a flow of a few steps: a low bar in as many pieces, green behind, blue now and grey ahead, with each step's name under its piece. In a narrow box the names give way to the current one and \"Step two of four\". Done steps can be gone back to; nothing animates.",
  },
  tiers: [],
};

export const docs: PageDocs = {
  components: ["steps"],
  exports: ["Steps"],
  usage: `import { useState } from "react";
import { Steps } from "@/components/steps";

const [step, setStep] = useState(1);

<Steps
  label="Checkout"
  steps={[
    { id: "cart", label: "Cart" },
    { id: "shipping", label: "Shipping" },
    { id: "payment", label: "Payment" },
    { id: "review", label: "Review" },
  ]}
  current={step}
  onStepSelect={setStep}
/>`,
  use: [
    "A flow of three to five steps someone goes through once: checking out, setting up a studio, importing a site.",
    "Above the form of the step it names, with that form's own Continue and Back under it.",
  ],
  skip: [
    "Views someone moves between freely and in any order. Those are Tabs.",
    "Where a page sits in a hierarchy. That is a Breadcrumb.",
    "A checklist of things to do in any order. Use a List with a check on each row.",
    "An agent working through a task. That is a Plan.",
  ],
  keyboard: [
    [["Tab", "Shift+Tab"], "Moves to the done steps when they can be gone back to. The current step and what is left are not buttons."],
    [["Enter", "Space"], "Goes back to the focused step. Focus stays on it."],
  ],
  a11y: [
    "A nav named by the label, holding an ordered list. The current step has aria-current=\"step\".",
    "Done and not started are said in hidden text, so the tick and the grey never carry it alone.",
    "The narrow form shows one sentence and keeps the whole list for a screen reader. Outside Matte it has no buttons, so keep a Back button beside it.",
    "Going back is a real button named by the step, and only done steps get one.",
  ],
};

const CHECKOUT: Step[] = [
  { id: "cart", label: "Cart" },
  { id: "shipping", label: "Shipping" },
  { id: "payment", label: "Payment" },
  { id: "review", label: "Review" },
];

/* Back and Continue belong to the flow, not to Steps: the flow moves forward by its own buttons. */
function CheckoutDemo() {
  const [step, setStep] = useState(1);
  return (
    <div className="grid w-full max-w-120 gap-5">
      <Steps label="Checkout" steps={CHECKOUT} current={step} onStepSelect={setStep} />
      <div className="flex gap-2">
        <Button disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          Back
        </Button>
        <Button onClick={() => setStep((s) => (s >= CHECKOUT.length ? 0 : s + 1))}>
          {step >= CHECKOUT.length ? "Start again" : step === CHECKOUT.length - 1 ? "Place order" : "Continue"}
        </Button>
      </div>
    </div>
  );
}

function NarrowDemo() {
  return (
    <div className="grid w-full max-w-72 gap-6">
      <Steps label="Checkout, narrow" steps={CHECKOUT} current={1} />
      <Steps label="Checkout, finished" steps={CHECKOUT} current={CHECKOUT.length} />
    </div>
  );
}

/* ---------- the overview's tile, in each world's own data ---------- */

const RECORDER_SETUP: Step[] = [
  { id: "card", label: "Card" },
  { id: "inputs", label: "Inputs" },
  { id: "timecode", label: "Timecode" },
  { id: "backup", label: "Backup" },
];

const START_SITE: Step[] = [
  { id: "name", label: "Name" },
  { id: "first-post", label: "First post" },
  { id: "letter", label: "Letter" },
  { id: "address", label: "Address" },
];

function StepsTile({ label, steps }: { label: string; steps: Step[] }) {
  const [step, setStep] = useState(1);
  return (
    <div className="grid w-full max-w-md gap-5">
      <Steps label={label} steps={steps} current={step} onStepSelect={setStep} />
      <div className="flex gap-2">
        <Button size="sm" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          Back
        </Button>
        <Button size="sm" onClick={() => setStep((s) => (s >= steps.length ? 0 : s + 1))}>
          {step >= steps.length ? "Start again" : "Continue"}
        </Button>
      </div>
    </div>
  );
}

export default function StepsPage() {
  return (
    <Page
      meta={meta}
      docs={docs}
      tile={<StepsTile label="Checkout" steps={CHECKOUT} />}
      tileByWorld={{ device: <StepsTile label="Set up the recorder" steps={RECORDER_SETUP} />, flat: <StepsTile label="Start your site" steps={START_SITE} /> }}
    >
      <Stage
        title="Checkout"
        code="CheckoutDemo"
        byWorld={{
          matte: {
            demo: <CheckoutDemo />,
            caption: "Continue moves on and Back moves back, and a done step is a button that goes back to it. Done pieces are green, the current one is blue with its name in ink, and later ones are grey. Place the order and the line says all four steps are done.",
          },
        }}
        caption="Continue moves on and Back moves back, and a done step is a button that goes back to it. The current step is in ink at weight, done ones are grey with a tick and later ones grey. Place the order and the line says all four steps are done."
      >
        <CheckoutDemo />
      </Stage>

      <Stage
        title="In a narrow box"
        code="NarrowDemo"
        caption="Under 29rem of its own box the row is one sentence: which step, and its name. The box decides, not the screen."
      >
        <NarrowDemo />
      </Stage>

      <TryIt of="Steps" component={Steps} props={{ label: "Checkout", steps: CHECKOUT, current: 1, className: "w-full max-w-120" }} controls={["current"]} />
    </Page>
  );
}
