import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { Progress } from "@/components/progress";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "progress",
  title: "Progress",
  lede: "How far along the work is, while it happens.",
  ledeByWorld: {
    device: "How far along the work is, as one thin tape with a red head.",
  },
  order: 8.02,
  group: "Feedback",
  verbs: ["watch"],
  summary:
    "How far along work is that is happening now, such as an upload or an import: the reading on the label's line in ink, in tabular figures, and one thin bar under it. With no number yet the bar moves and the label says what is happening. At the end it says Done in words and the row goes; it never rests at 100%.",
  summaryByWorld: {
    device: "One thin tape cut into the body: the done part in the ink and a red head at its leading edge, with the label and the value in words above. With no value yet a short run of tape travels the slot and back. For the one piece of work a screen is about, `large` draws two tape reels instead, the supply emptying and the take-up filling.",
  },
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["progress"],
  exports: ["Progress"],
  usage: `import { Progress } from "@/components/progress";

<Progress label="Uploading brief.pdf" value={3.2} max={8} format={(v, max) => \`\${v} of \${max} MB\`} />

// With no value the bar moves and the label says what is happening.
<Progress label="Preparing export" />

// At max it says Done, then the row goes.
<Progress label="Importing pages" value={1204} max={1204} />`,
  use: [
    "Work the person started and is waiting on: an upload, an import, a build with counted steps.",
    "A row in a list of uploads, one Progress under each file.",
  ],
  skip: [
    "A quantity against a limit that does not move while you watch, such as storage used. That is a Meter (chart).",
    "A failure. Say it where it happened, in a Toast or in the row's own text; Progress is only what is still going.",
    "Steps of a flow the person moves through. That is Steps.",
    "A card that is one job, such as one image uploading. Use CardProgress (Card), which speaks for the whole card.",
  ],
  a11y: [
    "role=\"progressbar\", named by the label, with aria-valuenow while the value is known and the reading as aria-valuetext.",
    "With no value there is no aria-valuenow, so it reads as busy, and the label says what is going on.",
    "Done is announced once in a polite status that stays after the row has gone, so a long wait need not be watched.",
    "Under reduced motion the bar jumps to each new value, the moving band stands still at the start and the row leaves at once.",
  ],
};

const MB = 8;
const PAUSED = 3.2;

/** A pretend upload: a few hundred kB at a time, unevenly, as a real one goes. One button starts it, pauses it and, at
 *  the end, starts another, so it never goes away under the hand. `large` is for the one piece of work a screen is about. */
const STEPS = [0.4, 0.9, 0.3, 1.1, 0.7, 1.4, 0.6, 1.2, 0.9, 0.5];

function UploadDemo({ large }: { large?: boolean }) {
  const [run, setRun] = useState(0);
  const [going, setGoing] = useState(false);
  const [step, setStep] = useState(0);
  const [sent, setSent] = useState<number | undefined>(PAUSED);
  const finished = sent !== undefined && sent >= MB;
  useEffect(() => {
    if (!going || finished) return;
    const timer = window.setTimeout(
      () => {
        setSent(Math.min(MB, (sent ?? 0) + STEPS[step % STEPS.length]!));
        setStep(step + 1);
      },
      sent === undefined ? 1400 : 280, // a moment before the first byte, while the value is not known
    );
    return () => window.clearTimeout(timer);
  }, [going, finished, sent, step]);

  const press = () => {
    if (!finished) {
      if (going) setSent(sent ?? 0);
      return setGoing(!going);
    }
    setRun(run + 1);
    setSent(undefined);
    setGoing(true);
  };
  return (
    <div className="grid w-full max-w-sm gap-6">
      <div className="min-h-12">
        <Progress
          key={run}
          large={large}
          label={!going ? "brief.pdf, paused" : sent === undefined ? "Waiting for the first bytes" : "Uploading brief.pdf"}
          value={sent}
          max={MB}
          format={(v, max) => `${v.toFixed(1)} of ${max} MB`}
        />
      </div>
      <Button size="sm" className="justify-self-start" onClick={press}>
        {finished ? "Upload again" : going ? "Pause" : "Resume"}
      </Button>
    </div>
  );
}

function StatesDemo() {
  return (
    <div className="grid w-full max-w-sm gap-8">
      <Progress label="Preparing export, counting the pages" />
      <Progress label="Importing pages" value={412} max={1204} format={(v, max) => `${v.toLocaleString("en-GB")} of ${max.toLocaleString("en-GB")}`} />
      <Progress label="Uploading silk.jpg" value={6.8} max={8} format={(v, max) => `${v} of ${max} MB`} />
    </div>
  );
}

export default function ProgressPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="An upload"
        tier="instant"
        code="UploadDemo"
        byWorld={{
          device: {
            demo: <UploadDemo large />,
            code: "UploadDemo",
            caption:
              "One upload is what this screen is about, so it takes the large version. The upload waits, paused part way. Press Resume and the reels turn as the bytes go: the left reel empties and speeds up while the right fills and slows, because the tape moves at one pace. Pause stops them where they are. At the end it says Done and the row goes. Upload again starts from nothing: the reels sit at the start and the label says what is going on.",
          },
        }}
        caption="The upload waits, paused part way. Press Resume and the bar fills as the bytes go, a transform on the instant tier, and the reading counts in tabular figures. Pause stops it where it is. At the end the reading says Done in words, a screen reader hears it once, and the row goes a moment later. Upload again starts from nothing: the bar moves and the label says what is happening."
      >
        <UploadDemo />
      </Stage>

      <Stage
        title="Not known, and under way"
        tier="instant"
        code="StatesDemo"
        caption="With no number the bar moves and the words say what is happening; there is no spinner as well. With a number the reading says how far, in words or a percent."
      >
        <StatesDemo />
      </Stage>

      <TryIt of="Progress" component={Progress} props={{ label: "Uploading brief.pdf", value: 40, className: "w-full max-w-sm" }} controls={["label", "value"]} />
    </Page>
  );
}
