import { useState } from "react";
import { SubscribePill } from "@/components/subscribe-pill";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "subscribe-pill",
  title: "Subscribe pill",
  lede: "Join a letter or waitlist on one pill.",
  order: 1.0001,
  group: "Inputs",
  verbs: ["type", "press"],
  worlds: ["flat"],
  summary:
    "A newsletter or waitlist sign-up on one white Depth pill: an email field beside an ink submit pill that morphs on Depth's expressive spring into a confirmation line and a self-drawing check circle. Invalid input shows one quiet line underneath. It belongs to Depth.",
  tiers: ["instant", "responsive", "expressive"],
  mechanism:
    "Nothing moves on load. Submitting a valid email sends the field upward on the responsive exit while the confirmation line rises into place on Depth's expressive spring and the check draws itself inside the ink circle. Pressing the button shrinks it to 0.96. Under reduced motion every state lands at once.",
};

export const docs: PageDocs = {
  components: ["subscribe-pill"],
  exports: ["SubscribePill"],
  usage: `import { SubscribePill } from "@/components/subscribe-pill";

<SubscribePill
  placeholder="you@studio.com"
  actionLabel="Join"
  confirmedLabel="You're on the list"
  onSubscribe={(email) => console.log(email)}
/>`,
  use: [
    "Newsletter, Friday letter or early-access waitlist sign-ups on a personal site, portfolio or launch page.",
    "When one email address is the entire form — no name fields, no checkboxes, no modal.",
  ],
  skip: [
    "Another world's page. SubscribePill belongs to Depth's white pill on the grey ground, and needs data-material=\"flat\" on <html>.",
    "Multi-field registration or preference forms. Use Form and Input.",
  ],
  keyboard: [
    [["Tab"], "Moves from the email field to the Join pill (or the check circle once subscribed)."],
    [["Enter"], "Submits the email address directly from the field."],
  ],
  a11y: [
    "Uses a real <form> and <input type=\"email\"> with an accessible label and native keyboard submission.",
    "Invalid submissions set aria-invalid and link a single role=\"alert\" message via aria-describedby, returning focus to the field.",
    "Confirmation is announced once in a polite status region, and clicking the check circle lets you enter another address.",
    "Under reduced motion the confirmation and check appear immediately with no drawing.",
  ],
};

function SubscribeDemo() {
  return <SubscribePill placeholder="nick@matterui.dev" actionLabel="Join" confirmedLabel="You're on the list" />;
}

/** Self-running tile: silently rehearses idle -> filled -> confirmed check until a hand arrives. */
const RUN_STEPS: { step: "idle" | "typing" | "done"; email?: string }[] = [
  { step: "typing", email: "nick@matterui.dev" },
  { step: "done", email: "nick@matterui.dev" },
  { step: "idle" },
];

function SubscribeTile() {
  const [stepIdx, setStepIdx] = useState(0);
  const run = useSelfRun((n) => setStepIdx((n + 1) % RUN_STEPS.length), { every: 2100, first: 1100 });
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <SubscribePill placeholder="nick@matterui.dev" actionLabel="Join" confirmedLabel="You're on the list" rehearse={RUN_STEPS[stepIdx]} />
    </div>
  );
}

function SubscribedDemo() {
  return <SubscribePill placeholder="you@studio.com" actionLabel="Notify me" confirmedLabel="Saved for Issue 16" defaultEmail="maya@fieldnotes.co" />;
}

export default function SubscribePillPage() {
  return (
    <Page meta={meta} docs={docs} tile={<SubscribeTile />}>
      <Stage
        title="Join the letter"
        tier="expressive"
        code="SubscribeDemo"
        caption="Enter any email address and press Join to watch the field swap into the confirmation line with a self-drawing check. Press the check circle to reset, or submit empty to see the quiet validation line."
      >
        <SubscribeDemo />
      </Stage>

      <Stage
        title="Confirmed"
        tier="expressive"
        code="SubscribedDemo"
        caption="Pass defaultEmail to restore or preview the confirmed state on the same pill."
      >
        <SubscribedDemo />
      </Stage>

      <TryIt
        of="SubscribePill"
        component={SubscribePill}
        props={{ placeholder: "you@studio.com", actionLabel: "Join", confirmedLabel: "You're on the list" }}
        controls={["placeholder", "actionLabel", "confirmedLabel"]}
      />
    </Page>
  );
}
