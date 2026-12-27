import { useContext } from "react";
import { Dashboard, Growth, Insights } from "@/blocks/dashboard";
import { Framed } from "@/components/framed";
import { useMaterial } from "@/motion";
import { AppFrame, Page, PreviewContext, Stage, useReplay, type PageMeta } from "../kit";
import { DEPLOY_PICTURES } from "../screen-pictures";
import { SpaceTopNav } from "../world-switcher";

export const meta: PageMeta = {
  id: "dashboard",
  title: "Dashboard",
  lede: "A deploy dashboard, built from the parts.",
  /* Matte borrows Depth's words where it has none, but its dashboard is the deploys. */
  ledeByWorld: { flat: "What the studio's agents spend, brushed by hand and read as one figure.", matte: "What needs you, one number and what just happened." },
  order: 30.1, group: "Blocks",
  verbs: ["hover"],
  summary:
    "The studio's deploy dashboard, built from the parts: an app shell with a full-height sidebar, four number tiles, a chart of deploys per day, and a table of recent deploys with its pagination. On a phone the sidebar becomes the bottom sheet. One accent fill in the view would be a primary button, and this view has none.",
  summaryByWorld: {
    flat: "What the studio's agents spend, as four views in one app shell. Overview has one large figure over its own chart: drag across the days and the figure, the facts, the models and the agents all recount. Models compares four models in one table. Budgets says what is left this month, with the cap as a slider and Save only once it has moved. Invoices is a list, and a month opens to its own page. Blue is the data, and each agent keeps its own color.",
    matte: "The studio's deploys on one quiet page. A card says what didn't go live and why, and leaves once it has. One number counts the week's deploys over a cover for each project. Press a cover and its latest three come out from behind it, and the number is that project's own. Under it, the latest builds. On a phone the nav is in the bottom sheet.",
  },
  tiers: ["instant", "responsive"],
  block: "dashboard",
};

export const usage = `import { Dashboard } from "@/components/matter-blocks/dashboard";

<Dashboard />`;

function DesktopDemo() {
  return (
    <AppFrame label="Studio dashboard, desktop" bare className="[--gutter:var(--space-8)]">
      <Dashboard label="Desktop" viewportHeight="min(56rem, 85svh)" pictures={DEPLOY_PICTURES} />
    </AppFrame>
  );
}

function PhoneDemo() {
  return (
    <AppFrame label="Studio dashboard, phone" phone bare className="[--gutter:var(--space-4)]">
      <Dashboard label="Phone" viewportHeight="44rem" pictures={DEPLOY_PICTURES} />
    </AppFrame>
  );
}

function GrowthDemo() {
  return (
    <AppFrame label="Growth, desktop">
      <Growth />
    </AppFrame>
  );
}

function GrowthPhoneDemo() {
  return (
    <AppFrame label="Growth, phone" phone>
      <Growth />
    </AppFrame>
  );
}
function InsightsDemo() {
  return (
    <AppFrame label="Insights, desktop">
      <Insights />
    </AppFrame>
  );
}

function InsightsPhoneDemo() {
  return (
    <AppFrame label="Insights, phone" phone>
      <Insights />
    </AppFrame>
  );
}
export default function DashboardPage() {
  const material = useMaterial();
  const preview = useContext(PreviewContext);

  const [desktop, replayDesktop] = useReplay();
  const [phone, replayPhone] = useReplay();
  const [insights, replayInsights] = useReplay();
  /* Under Depth it is the studio's full-bleed spend screen, not the deploy dashboard in a frame. */
  if (material === "flat") {
    if (preview) return <Dashboard />;
    return (
      <Framed>
        <Dashboard headingAs="h1" topActions={<SpaceTopNav material="flat" activeSpace="dashboard" />} />
      </Framed>
    );
  }
  return (
    <Page meta={meta} usage={usage}>
      <Stage
        title="Desktop"
        tier="responsive"
        size="lg"
        code="DesktopDemo"
        onReplay={replayDesktop}
        caption={material === "matte" ? "One loud thing at a time. Press See why to read the line that failed, then Try again: its row builds, goes live, and the card leaves. Press a project and its latest three come out from behind its cover; press it again and they go back." : "Four parts and nothing else. The sidebar fills the window's height and its links stay put while the page scrolls. The tiles are quiet, " + (material === "heat" ? "the bars are ink with today in amber" : "the bars are the foreground at 55% with today in full") + ", and the table's status is a tag whose text carries the color. The one entrance is the chart's, on the responsive tier. Scroll the frame, hover a bar, and press Next under the table."}
      >
        <DesktopDemo key={desktop} />
      </Stage>

      <Stage
        title="Phone"
        tier="expressive"
        size="lg"
        code="PhoneDemo"
        onReplay={replayPhone}
        caption={material === "matte" ? "The card, the number and the rows in one column, the nav in the bottom sheet. The covers stand two by two. Touch one to see its latest three." : "The sidebar becomes a top bar with a menu button, and the nav opens in the bottom sheet that Dialog and Popover use. The tiles go two across, the chart fits the screen with every other label thinned out, and the table scrolls inside its own box. The sheet does not use up the view's one expressive moment."}
      >
        <PhoneDemo key={phone} />
      </Stage>

      <Stage
        title="Twelve weeks, in rails"
        size="lg"
        align="start"
        code="GrowthDemo"
        caption="Sign-ups by source stack into one thin rail per week, a hue per source. The legend hides a source and the slider narrows the weeks: the chart redraws at once, and the colors stay with their sources because a hue belongs to the series, not its place. The funnel is one quantity in one hue, and retention is a table whose dots step through one hue, with the number in every cell. Nothing is boxed; air separates the sections."
      >
        <GrowthDemo />
      </Stage>

      <Stage
        title="Growth on a phone"
        align="start"
        code="GrowthPhoneDemo"
        caption="The same page in one column. The figures go two across, the filters stack above the chart, the funnel and retention follow, and the retention table scrolls sideways inside its own box with the signup week held at the start."
      >
        <GrowthPhoneDemo />
      </Stage>

      <Stage
        title="The studio this fortnight"
        tier="responsive"
        size="lg"
        align="start"
        code="InsightsDemo"
        onReplay={replayInsights}
        caption={"Seven panels, one idea each. Color carries data and nothing else: " + (material === "heat" ? "ink" : "blue") + " is a reply within the goal, violet a press of a shortcut, amber the Finance label and teal the credits, in the gauge and in the heatmap alike. The deploy and the credit meters need no hue, so they stay in the quiet foreground. The panels are raised and flat, with no glass and no shadow, and Create rule is the one accent fill. The dot plot fades in once on the responsive tier; nothing else moves on its own."}
      >
        <InsightsDemo key={insights} />
      </Stage>

      <Stage
        title="Insights on a phone"
        tier="instant"
        align="start"
        code="InsightsPhoneDemo"
        caption="The same panels in one column. The grid measures itself, so the frame is enough to stack it. The bar list keeps its rails aligned, the months of credits scroll sideways inside their own box and start at today, and the token field folds its senders until you tap it."
      >
        <InsightsPhoneDemo />
      </Stage>
    </Page>
  );
}
