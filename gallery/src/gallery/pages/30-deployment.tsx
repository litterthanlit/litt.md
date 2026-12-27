import { Deployment } from "@/blocks/deployment";
import { useMaterial } from "@/motion";
import { AppFrame, Page, Stage, useReplay, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "deployment",
  title: "Deployment",
  lede: "Where one deploy is.",
  ledeByWorld: { matte: "What is going live, and the one thing to press." },
  order: 30.65,
  group: "Blocks",
  verbs: ["watch", "press"],
  summary:
    "Where one deploy is, as one small object: the project's name and commit, the step names as the progress (the ones behind in ink, the current one at weight, the rest grey, no bars), the state said in one word beside its mark (Building, Failed, Ready), Logs as a ghost button that opens the build log, and Cancel as a secondary button while it builds. When it is live, Redeploy and Visit site take Cancel's place; Visit site is the one primary.",
  summaryByWorld: {
    matte: "One deploy as one card: the project, its state as a mark and a word, and one sentence on the step it is on, where it is live or why it failed. The build is one bar that races your last one, a thin line named Last time: blue while it builds, green when it is live, red where it failed. One button changes its job, from Cancel to Visit site or Try again, and Build log opens the log in place.",
  },
  tiers: ["instant", "responsive"],
  block: "deployment",
};

function DesktopDemo() {
  return <Deployment />;
}

function FailedDemo() {
  return <Deployment failsAt={7} />;
}

function PhoneDemo() {
  return (
    <AppFrame label="Deployment, phone" phone>
      <Deployment />
    </AppFrame>
  );
}

export default function DeploymentPage() {
  const matte = useMaterial() === "matte";
  const [desktop, replay] = useReplay();
  const [failed, replayFailed] = useReplay();
  return (
    <Page meta={meta}>
      <Stage
        title="Desktop"
        tier="responsive"
        size="lg"
        code="DesktopDemo"
        onReplay={replay}
        caption={matte ? "The build plays as it would stream. The bar races your last build: the thin line is where that one was by now, and it leans as the bar goes past. While it runs the button is Cancel. At the end the state says Live and the same button becomes Visit site, so your focus never moves. Build log opens in place and follows its newest line until you scroll up." : "The build plays as it would stream: each step goes to ink as the next one takes the weight, and at the end the word beside the mark turns Ready and Visit site takes Cancel's place. Logs opens the build log under the steps and follows its newest line. Cancel stops the build where it is."}
      >
        <DesktopDemo key={desktop} />
      </Stage>

      <Stage
        title="When it fails"
        tier="instant"
        code="FailedDemo"
        onReplay={replayFailed}
        caption={matte ? "The state says Failed and one sentence says why. Try again builds it again, and this time it finishes. Press Build log to read the error." : "The step it stopped in is marked, and the word beside the mark says Failed. Redeploy builds it again, and this time it finishes. Open Logs to read the error."}
      >
        <FailedDemo key={failed} />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        size="lg"
        code="PhoneDemo"
        caption={matte ? "The same card in one narrow column. Long words wrap, and the button moves under Build log when there is no room beside it." : "The same object in one narrow column. The steps stay in one column, and the log opens full width under them."}
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
