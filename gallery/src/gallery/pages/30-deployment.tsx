import { Deployment } from "@/blocks/deployment";
import { AppFrame, Page, Stage, useReplay, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "deployment",
  title: "Deployment",
  lede: "Where one deploy is.",
  order: 30.65,
  group: "Blocks",
  verbs: ["watch", "press"],
  summary:
    "Where one deploy is, as one small object: the project's name and commit, the status said once as a mark and words, four thin bars for the steps, Logs as a ghost button that opens the build log, and Cancel as a secondary button while it builds. When it is live, Redeploy and Visit site take Cancel's place; Visit site is the one primary.",
  tiers: ["instant", "responsive"],
  block: "deployment",
};

function DesktopDemo() {
  return (
    <AppFrame label="Deployment, desktop">
      <Deployment />
    </AppFrame>
  );
}

function PhoneDemo() {
  return (
    <AppFrame label="Deployment, phone" phone>
      <Deployment />
    </AppFrame>
  );
}

export default function DeploymentPage() {
  const [desktop, replay] = useReplay();
  return (
    <Page meta={meta}>
      <Stage
        title="Desktop"
        tier="responsive"
        size="lg"
        align="start"
        code="DesktopDemo"
        onReplay={replay}
        caption="The build plays as it would stream: the four bars fill in turn, the steps already reached go to ink, and at the end the status turns Ready and Visit site takes Cancel's place. Logs opens the build log under the bars and follows its newest line. Cancel stops the build where it is."
      >
        <DesktopDemo key={desktop} />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        size="lg"
        align="start"
        code="PhoneDemo"
        caption="The same object in one narrow column. The bars keep their four across, and the log opens full width under them."
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
