import { Activity } from "@/blocks/activity";
import { Framed } from "@/components/framed";
import { useMaterial } from "@/motion";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "activity",
  title: "Activity",
  lede: "What happened in the studio, newest first.",
  ledeByWorld: { matte: "What happened in the studio, in plain sentences." },
  order: 30.9,
  group: "Blocks",
  verbs: ["select", "press"],
  summary:
    "A studio's activity as one feed: a filter by kind, then the events grouped by day, each one sentence in two inks with its time in tabular figures. A deploy says how it ended in a tag, in words. Show earlier adds the next day below, and a kind with nothing in it says so. Nothing is accent filled, and nothing moves on its own.",
  summaryByWorld: {
    matte: "A studio's news as plain sentences on one white page, lines between the rows, under one large Today. A comment's words sit under it in quotes, and only a deploy that failed has a button, See why, which opens the reason in place. The time shows on the row you point at or focus, and always on touch. A quiet Everything menu narrows the feed to deploys, comments or people, and Show earlier adds the day before.",
  },
  tiers: ["instant"],
  block: "activity",
};

/* Elsewhere no window round it: a block sits on the tray at its own size. Framed keeps the page's one h1. */
function DesktopDemo() {
  /* Matte's Activity paints its own white, so it sits on the mat as the other screens do. */
  if (useMaterial() === "matte") {
    return (
      <AppFrame label="Activity, desktop" window>
        <Activity />
      </AppFrame>
    );
  }
  return (
    <Framed>
      <Activity />
    </Framed>
  );
}

/* The wall's tile is a window onto the feed: the whole feed is taller than a tile holds. */
const TILE = (
  <AppFrame label="Activity, desktop" window>
    <Activity />
  </AppFrame>
);

function PhoneDemo() {
  return (
    <AppFrame label="Activity, phone" phone window>
      <Activity />
    </AppFrame>
  );
}

export default function ActivityPage() {
  const matte = useMaterial() === "matte";
  return (
    <Page meta={meta} tile={TILE}>
      <Stage
        title="Desktop"
        tier="instant"
        size="lg"
        code="DesktopDemo"
        caption={matte ? "Point at a row, or arrow down the rows, to read its time. Press See why on the deploy that failed. Open Everything and pick Deploys, Comments or People: a day with none of that kind says so in one sentence. Show earlier adds the day before below, so nothing above it moves." : "Who and what are in the foreground and the verb is in the grey, so a glance down the column reads the names and the projects. Pick Deploys, Comments or People and the days keep their order. Show earlier adds the day before below, so nothing above it moves. A kind with nothing in it says so, and offers everything again."}
      >
        <DesktopDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        size="lg"
        code="PhoneDemo"
        caption={matte ? "The same rows in a phone-wide column. Under a finger every time is shown, and a long sentence or comment wraps inside its row." : "The same feed in a phone-wide column. The time drops under the sentence when the line runs out, and a commit wraps inside its own line instead of pushing the page sideways."}
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
