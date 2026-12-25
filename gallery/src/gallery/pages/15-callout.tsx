import { useRef, useState } from "react";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Page, Stage, TryIt, useReplay, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "callout",
  title: "Callout",
  lede: "A note in the page flow. The message leads.",
  order: 7.05,
  group: "Layout",
  verbs: ["press"],
  summary:
    "A note in the page flow. The message leads: one sentence in ink, with a status mark on its left and no box around it. A grey second line only when it adds something, and at most one action, a text button on the sentence's line. Only the mark takes the status colour, and a warning or an error is announced once. Nothing about it moves.",
  tiers: [],
};

export const docs: PageDocs = {
  components: ["callout"],
  exports: ["Callout"],
  usage: `import { Callout } from "@/components/callout";

// Information: a mark and one sentence. It is a note and is not announced.
<Callout title="Invoices now round after tax." />

// A warning with one thing to do: a text button on the sentence's line.
<Callout tone="warning" title="Your card expires on 31 January." action={{ label: "Update card", onClick: openBilling }} />

// An error, with a grey second line that adds something. It is announced as it appears.
<Callout tone="danger" title="The last deploy failed.">
  The build couldn't find the Geist font file.
</Callout>

// A quiet × at the end of the line. The callout does not hide itself.
<Callout title="Preview links now last a month." onDismiss={() => setOpen(false)} />`,
  use: [
    "A note belongs in the page, next to the thing it is about, and the reader can carry on without it.",
    "There is one thing to do about it, and the sentence says why. Put it in action, as words.",
    "Something appears after an action and stays, such as a failed deploy or a card that is about to expire. Give it its tone, so a screen reader hears it arrive.",
  ],
  skip: [
    "It should stop the person or ask for a decision. Use Dialog.",
    "It confirms something small and goes away by itself. Use Toast.",
    "A whole view is empty or has failed. Use Empty or ErrorState.",
    "It needs a box, a rail or a tinted fill to be seen. A callout is a mark and words; if they are not enough, the page needs fewer things, not a louder note.",
    "There are several in a row. Keep one callout per place and fold the rest into the page's text.",
    "It needs two actions. Keep the one that moves the work forward; the other belongs in the page.",
  ],
  keyboard: [
    [["Tab"], "Moves to the action, then to the ×. The callout itself takes no focus."],
    [["Enter", "Space"], "Presses the focused action or the ×."],
  ],
  a11y: [
    "Information is a note and is not announced. A success or a warning is a polite status and an error an alert, so a callout that appears after something the person did is said once as it arrives.",
    "Colour is never the only signal. A tone adds a hidden \"Success: \", \"Warning: \" or \"Error: \" before the sentence, and the mark is hidden from assistive tech.",
    "The status marks reach 3:1 as an icon on the page in light and dark, and the words are in fg and fg-subtle, which reach 4.5:1.",
    "The action is a real button, words alone until it is hovered or focused, 32px tall under a mouse and 44px on a touch screen as its own box.",
    "The × is named \"Dismiss\" and the sentence, so two of them on a page are told apart. It grows to 44px on a coarse pointer. Remove the callout in the handler, and if focus was on the ×, move it somewhere sensible.",
    "Nothing moves. Dismissing just unmounts it.",
  ],
};

function TonesDemo() {
  return (
    <div className="grid w-fit max-w-full gap-5">
      <Callout title="Invoices now round after tax." />
      <Callout tone="success" title="atelier-nord.com is live." />
      <Callout tone="warning" title="Your card expires on 31 January." action={{ label: "Update card", onClick: () => {} }} />
      <Callout tone="danger" title="The last deploy failed.">
        The build couldn't find the Geist font file.
      </Callout>
    </div>
  );
}

function RenewalDemo({ tone = "warning" }: { tone?: "neutral" | "warning" }) {
  const [open, setOpen] = useState(true);
  if (!open) return <p className="text-small text-fg-subtle">Dismissed. The callout is gone from the page.</p>;
  return (
    <div className="w-fit max-w-full">
      <Callout tone={tone} title="Your plan renews on 4 November." action={{ label: "Manage plan", onClick: () => {} }} onDismiss={() => setOpen(false)}>
        Switch to monthly billing before then if the studio is slowing down.
      </Callout>
    </div>
  );
}

function ArriveDemo() {
  const [failed, setFailed] = useState(false);
  const deploy = useRef<HTMLButtonElement>(null);
  return (
    <div className="grid w-full max-w-xl justify-items-center gap-4">
      <Button ref={deploy} size="sm" onClick={() => setFailed(true)}>
        Deploy
      </Button>
      {failed && (
        <Callout
          tone="danger"
          title="The deploy to founder-landing failed."
          action={{
            label: "Retry",
            onClick: () => {
              setFailed(false);
              deploy.current?.focus();
            },
          }}
        >
          The build ran out of memory. Make the images smaller, then retry.
        </Callout>
      )}
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): what the recorder has to tell you ---------- */

function RecorderTonesDemo() {
  return (
    <div className="grid w-fit max-w-full gap-5">
      <Callout title="Links to a take expire after a week." />
      <Callout tone="success" title="take_04.wav is backed up." />
      <Callout tone="warning" title="Card A has twelve minutes left." action={{ label: "Switch to card B", onClick: () => {} }} />
      <Callout tone="danger" title="Channel 2 clipped at +0.4 dB.">
        In take_05.wav. Its safety track, 12 dB lower, is clean.
      </Callout>
    </div>
  );
}

function FormatCardDemo() {
  const [open, setOpen] = useState(true);
  if (!open) return <p className="text-small text-fg-subtle">Dismissed. The callout is gone from the page.</p>;
  return (
    <div className="w-fit max-w-full">
      <Callout tone="warning" title="Card B was last formatted a month ago." action={{ label: "Format card", onClick: () => {} }} onDismiss={() => setOpen(false)}>
        Its takes are in the library, so it can start clean before the next shoot day.
      </Callout>
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): notes in a small site's editor ---------- */

function SiteTonesDemo() {
  return (
    <div className="grid w-fit max-w-full gap-5">
      <Callout title="Pictures now load as you scroll." />
      <Callout tone="success" title="Issue fourteen is scheduled for Friday." />
      <Callout tone="warning" title="Your card expires on 31 January." action={{ label: "Update card", onClick: () => {} }} />
      <Callout tone="danger" title="The welcome letter bounced.">
        Three readers' addresses no longer take mail.
      </Callout>
    </div>
  );
}

export default function CalloutPage() {
  const [renewalKey, showRenewal] = useReplay();
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="An action and a ×"
        code="RenewalDemo"
        byWorld={{
          device: {
            demo: (
              <div key={renewalKey} className="grid w-full justify-items-center">
                <FormatCardDemo />
              </div>
            ),
            code: "FormatCardDemo",
          },
          /* A renewal goes ahead by itself, and Matte keeps yellow for what needs you. */
          matte: {
            demo: (
              <div key={renewalKey} className="grid w-full justify-items-center">
                <RenewalDemo tone="neutral" />
              </div>
            ),
          },
        }}
        onReplay={showRenewal}
        replayLabel="Show again"
        caption="The action sits at the end of the sentence, and a quiet × at the end of the line. Closing calls your handler and the callout unmounts at once, with no exit. On a phone both grow to 44px."
      >
        <div key={renewalKey} className="grid w-full justify-items-center">
          <RenewalDemo />
        </div>
      </Stage>

      <Stage
        title="The four tones"
        code="TonesDemo"
        byWorld={{
          flat: { demo: <SiteTonesDemo />, code: "SiteTonesDemo" },
          device: { demo: <RecorderTonesDemo />, code: "RecorderTonesDemo" },
        }}
        caption="No box: a status mark on the left, then one sentence in ink. Only the mark takes the status colour. A grey second line shows only when it adds something, and the one action is a text button on the sentence's line."
      >
        <TonesDemo />
      </Stage>

      <Stage
        title="Said once"
        code="ArriveDemo"
        caption="Press Deploy: the error appears under it and a screen reader hears it once, as an alert. A warning is said politely; information is not said at all."
      >
        <ArriveDemo />
      </Stage>

      <TryIt of="Callout" component={Callout} props={{ tone: "warning", title: "Your card expires on 31 January.", children: "Add a new one before then to keep atelier-nord.com live." }} controls={["title", "tone"]} />
    </Page>
  );
}
