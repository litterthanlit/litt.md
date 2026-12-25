import { SignIn } from "@/blocks/sign-in";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";
import { CodeBlock } from "../docs/code-block";

export const meta: PageMeta = {
  id: "sign-in",
  title: "Sign in",
  lede: "The page before the app.",
  order: 30.95,
  group: "Blocks",
  verbs: ["type", "press"],
  summary:
    "The page someone meets before the app: the wordmark, one left-aligned column with the title in two inks, email and password, Sign in and a second way in, and from 1024 up a quiet column of what is new. An empty or wrong field says so under itself and takes focus, and a refusal from the server shows in a callout above the fields. Sign in is the one accent fill.",
  summaryByWorld: {
    matte: "The page before the app, as just the form: a greeting, email and password on a white card with one Sign in, and under it the way in with GitHub and the forgotten password. An empty or wrong field says so under itself and takes focus, and a refusal shows above the fields.",
  },
  tiers: ["instant"],
  block: "sign-in",
};

export const usage = `import { SignIn } from "@/components/matter-blocks/sign-in";

<SignIn />`;

function DesktopDemo() {
  return (
    <AppFrame label="Sign in, desktop" bare>
      <SignIn />
    </AppFrame>
  );
}

function PhoneDemo() {
  return (
    <AppFrame label="Sign in, phone" phone bare>
      <SignIn />
    </AppFrame>
  );
}

export default function SignInPage() {
  return (
    <Page meta={meta}>
      <Stage
        title="Desktop"
        tier="instant"
        size="lg"
        align="start"
        code="DesktopDemo"
        byWorld={{
          matte: {
            demo: <DesktopDemo />,
            caption: "Press Sign in with the fields empty: each one says what it needs, and focus goes to the first. A password under eight characters stands in for a wrong one, and the answer shows above the fields. Eight or more signs in.",
          },
        }}
        caption="Press Sign in with the fields empty: each one says what it needs, and focus goes to the first. A password under eight characters stands in for a wrong one, and the server's answer shows in a callout above the fields, read out as it arrives. Eight or more signs in. Sign in shows its loading state while it waits, and the second way in waits with it."
      >
        <DesktopDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        size="lg"
        align="start"
        code="PhoneDemo"
        byWorld={{
          matte: {
            demo: <PhoneDemo />,
            caption: "The same card across the width, with 44px targets, and the email field brings up the email keyboard.",
          },
        }}
        caption="The column takes the width and the what's-new column goes, so the form is all there is. The fields and both buttons are 44px tall, and the email field brings up the email keyboard."
      >
        <PhoneDemo />
      </Stage>
      <div className="part-doc-sections">
        <section aria-labelledby="usage" className="grid content-start gap-4">
          <h2 id="usage" className="scroll-mt-24">Usage</h2>
          <CodeBlock code={usage} label="Usage code" className="doc-example" />
        </section>
      </div>
    </Page>
  );
}
