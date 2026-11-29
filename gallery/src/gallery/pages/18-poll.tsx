import { useEffect, useState } from "react";
import { Poll, type PollOption } from "@/components/poll";
import { useMotionDial } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta, type PageStudy } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "poll",
  title: "Poll",
  lede: "A question for your readers, with everyone's share once they vote.",
  order: 1.00018,
  group: "Data",
  verbs: ["select"],
  worlds: ["flat"],
  summary:
    "One question on a white paper, the total votes as its one standing rolling number, and the choices as grey bubble pills. Once a reader picks one, every pill fills with its share in a deeper grey and says its percentage, and the reader's pick takes an ink check. Choosing another moves the vote at once, and choosing the same one again takes it back. It belongs to Flat.",
  tiers: ["instant", "expressive"],
  mechanism:
    "Each choice is a native button with aria-pressed. On a vote, a deeper grey layer inside each pill grows from zero to its share along X on Flat's expressive spring (350ms, a little bounce, since the shares arrive), the vote count rolls, and pressing any pill shrinks it to 0.96. A polite live region announces the vote. Under reduced motion the shares are there at once.",
};

export const docs: PageDocs = {
  components: ["poll"],
  exports: ["Poll"],
  usage: `import { Poll } from "@/components/poll";

<Poll
  question="Which series for Issue 15?"
  options={[
    { id: "coast", label: "Coast at dusk", votes: 84 },
    { id: "greenhouse", label: "Greenhouse notes", votes: 52 },
    { id: "trains", label: "Morning trains", votes: 39 },
  ]}
/>`,
  use: [
    "A light reader question in a post, newsletter issue or portfolio site under Flat.",
    "Two to six clear options where seeing everyone else's share is part of the answer.",
  ],
  skip: [
    "Another world's page. Poll is drawn in Flat's paper, pills and standing figure; it needs data-material=\"flat\" on <html>.",
    "A form setting that submits with other fields. Use RadioGroup or CardPicker.",
    "A single binary choice. Use Switch or Button.",
  ],
  keyboard: [
    [["Tab"], "Moves between the choices."],
    [["Enter", "Space"], "Votes for the focused choice, or removes your vote if already picked."],
  ],
  a11y: [
    "Every choice is a native button with aria-pressed and a readable percentage and vote count once revealed.",
    "Voting announces the choice, percentage and vote count once in a polite status region.",
    "Your pick is never shown by a shade alone: it has an ink check and its label at the title weight, and forced colors outlines it in Highlight.",
    "Under reduced motion the shares appear at their final width with no spring.",
  ],
};

const NEXT_ISSUE: PollOption[] = [
  { id: "coast", label: "Coast at dusk", votes: 84 },
  { id: "greenhouse", label: "Greenhouse notes", votes: 52 },
  { id: "trains", label: "Morning trains", votes: 39 },
  { id: "books", label: "Books on the desk", votes: 21 },
];

const READING_TIME: PollOption[] = [
  { id: "morning", label: "With morning coffee", votes: 112 },
  { id: "commute", label: "On the train", votes: 68 },
  { id: "evening", label: "Before bed", votes: 46 },
];

function ReaderPollDemo() {
  return (
    <Poll
      question="Which series for Issue 15?"
      options={NEXT_ISSUE}
      defaultValue="coast"
      note="Closes Thursday at 18:00. You can change your vote until then."
      className="max-w-md"
    />
  );
}

function UnvotedPollDemo() {
  return (
    <Poll
      question="When do you read the Friday letter?"
      options={READING_TIME}
      showFigure={false}
      note="Pick one to see when everyone else reads it."
      className="max-w-md"
    />
  );
}

const RUN_VOTES: (string | null)[] = ["coast", "greenhouse", "trains", null];

function PollTile() {
  const [picked, setPicked] = useState<string | null>(RUN_VOTES[0]!);
  const run = useSelfRun((n) => setPicked(RUN_VOTES[(n + 1) % RUN_VOTES.length]!), { every: 2100, first: 1100 });
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <Poll question="Which series for Issue 15?" options={NEXT_ISSUE.slice(0, 3)} value={picked} onVote={setPicked} className="max-w-sm" />
    </div>
  );
}

function ReplayPoll() {
  const { reduced } = useMotionDial();
  const [picked, setPicked] = useState<string | null>(reduced ? "coast" : null);
  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => setPicked("coast"), 300);
    return () => window.clearTimeout(timer);
  }, [reduced]);
  return <Poll question="Which series for Issue 15?" options={NEXT_ISSUE} value={picked} onVote={setPicked} className="max-w-md" />;
}

export const study: PageStudy = {
  object: <Poll question="Which series for Issue 15?" options={NEXT_ISSUE.slice(0, 3)} defaultValue="coast" className="max-w-md" />,
  parts: [
    { name: "The question", selector: "header > p:first-child" },
    { name: "The figure", selector: "[data-part=figure]" },
    { name: "A choice pill", selector: "button[data-part=pill]" },
    { name: "A share", selector: "[data-part=bubble]" },
    { name: "Your pick", selector: "[data-part=circle]" },
  ],
  states: {
    default: <Poll question="Which series for Issue 15?" options={NEXT_ISSUE.slice(0, 3)} defaultValue="coast" className="max-w-md" />,
    empty: <Poll question="When do you read the letter?" options={READING_TIME} showFigure={false} className="max-w-md" />,
  },
  replay: {
    label: "Replay the vote",
    caption: "Watch every share fill its pill the moment a choice is picked.",
    run: () => <ReplayPoll />,
  },
};

export default function PollPage() {
  return (
    <Page meta={meta} docs={docs} study={study} tile={<PollTile />}>
      <Stage
        title="Reader poll"
        tier="expressive"
        code="ReaderPollDemo"
        caption="Four choices with the shares open and your pick in ink. Choose another to move your vote, or choose yours again to clear it."
      >
        <ReaderPollDemo />
      </Stage>
      <Stage
        title="Before voting"
        tier="expressive"
        code="UnvotedPollDemo"
        caption="Before a reader votes, the choices wait as plain grey pills and the total is a quiet line. Once they pick one, every share fills."
      >
        <UnvotedPollDemo />
      </Stage>
      <TryIt
        of="Poll"
        component={Poll}
        props={{ question: "Which series for Issue 15?", options: NEXT_ISSUE, showFigure: true, showResults: false, className: "max-w-md" }}
        controls={[
          { name: "showFigure", type: "boolean" },
          { name: "showResults", type: "boolean" },
        ]}
      />
    </Page>
  );
}
