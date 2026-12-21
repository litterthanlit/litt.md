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
    "Where one deploy is, as one small object: the project's name and commit, the step names as the progress (the ones behind in ink, the current one at weight, the rest grey, no bars), the state said in one word beside its mark (Building, Failed, Ready), Logs as a ghost button that opens the build log, and Cancel as a secondary button while it builds. When it is live, Redeploy and Visit site take Cancel's place; Visit site is the one primary.",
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
        caption="The build plays as it would stream: each step goes to ink as the next one takes the weight, and at the end the word beside the mark turns Ready and Visit site takes Cancel's place. Logs opens the build log under the steps and follows its newest line. Cancel stops the build where it is."
      >
        <DesktopDemo key={desktop} />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        size="lg"
        align="start"
        code="PhoneDemo"
        caption="The same object in one narrow column. The steps stay in one column, and the log opens full width under them."
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
