import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { CodeInput } from "@/components/code-input";
import { useMotionDial } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "code-input",
  title: "Code input",
  lede: "A one-time code, one cell per digit.",
  order: 2.02,
  group: "Inputs",
  verbs: ["type"],
  summary:
    "A one-time code, such as the six digits from a sign-in email, drawn as one cell per digit and built as one real field, so paste, one-time-code autofill and screen readers work as in any field. The last digit checks it, with no button. A wrong code says so and stays selected, so typing again replaces it.",
  tiers: ["instant"],
  mechanism:
    "One real input lies over the cells, invisible, so typing, paste and one-time-code autofill work as in any field; the cells are only drawn from its value. The cell the next digit goes into is ringed, and nothing blinks. The last digit runs onComplete once, and while the answer is on its way the field is read-only. A wrong code puts its words under the cells and selects every digit. A right one turns the digits to the success ink and says Verified.",
};

export const docs: PageDocs = {
  components: ["code-input"],
  exports: ["CodeInput"],
  usage: `import { CodeInput } from "@/components/code-input";

const verify = async (code: string) => code === "123456"; // your server's check

<CodeInput
  label="Enter the code we sent to ana@ink.studio"
  onComplete={async (code) => {
    try {
      return (await verify(code)) ? true : "That code didn't match. Type it again.";
    } catch {
      return "We couldn't check that. Paste or type it again.";
    }
  }}
/>`,
  use: [
    "A one-time code someone copies from an email, a text message or an authenticator app: signing in, two-step verification, confirming an address.",
    "A short number read off another screen, such as a pairing code. Set length.",
  ],
  skip: [
    "A code with letters, a password, or anything longer than about eight digits. Use a TextField.",
    "A number someone chooses, such as a quantity or a PIN they set. Use a TextField or a NumberField.",
  ],
  keyboard: [
    [["Tab"], "Moves focus into the code. The cell the next digit goes into is ringed."],
    [["0-9"], "Fills the next cell. Anything else is dropped."],
    [["Backspace"], "Clears the last digit, or every digit while they are selected."],
    [["⌘V", "Ctrl+V"], "Pastes a whole code at once. Spaces and dashes in it are dropped."],
  ],
  a11y: [
    "One real input, named by the label, with autocomplete=\"one-time-code\", so the browser and password managers can fill it, and a screen reader hears one field, not six.",
    "The cells are drawn from its value and hidden from assistive tech.",
    "The line under the cells is a polite status, so a wrong code and \"Verified.\" are each said once, and it is linked with aria-describedby. A wrong code sets aria-invalid.",
    "While the code is being checked the field is read-only and aria-busy.",
    "It brings up the number pad. The field's text is 16px, so iOS never zooms in on it.",
  ],
};

const RIGHT = "424242";

/** Stands in for your server. */
const verify = (code: string) =>
  new Promise<true | string>((resolve) => window.setTimeout(() => resolve(code === RIGHT ? true : "That code didn't match. Type it again."), 500));

/* The study draws its objects unfocused, so the current cell and its caret would never show. A focusin on the field
   is what React's onFocus listens to, so it lights them without moving the real focus off the page. */
function Lit({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector("input")?.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  }, []);
  return <div ref={box}>{children}</div>;
}

/** Types the code into the field one digit at a time, so the Replay shows the ring move cell by cell. */
function TypeIn() {
  const { reduced } = useMotionDial();
  const [code, setCode] = useState(reduced ? RIGHT : "");
  useEffect(() => {
    if (reduced) return;
    let n = 0;
    const timer = window.setInterval(() => {
      n += 1;
      setCode(RIGHT.slice(0, n));
      if (n >= 6) window.clearInterval(timer);
    }, 220);
    return () => window.clearInterval(timer);
  }, [reduced]);
  return (
    <Lit>
      <CodeInput label="Enter the code we sent to ana@ink.studio" value={code} />
    </Lit>
  );
}

export const study: PageStudy = {
  object: (
    <Lit>
      <CodeInput label="Enter the code we sent to ana@ink.studio" defaultValue="424" />
    </Lit>
  ),
  parts: [
    { name: "The cells", selector: "[aria-hidden=true]" },
    { name: "A digit cell", selector: "[aria-hidden=true] > span:nth-child(1)" },
    { name: "The current cell", selector: "[aria-hidden=true] > span:nth-child(4)" },
    { name: "The caret", selector: "[aria-hidden=true] > span:nth-child(4) > span" },
  ],
  states: {
    default: (
      <Lit>
        <CodeInput label="Sign-in code" defaultValue="424" />
      </Lit>
    ),
    disabled: <CodeInput label="Sign-in code" defaultValue="424242" disabled />,
    error: <CodeInput label="Sign-in code" defaultValue="135790" aria-invalid />,
    empty: (
      <Lit>
        <CodeInput label="Sign-in code" />
      </Lit>
    ),
  },
  replay: {
    label: "Type the code",
    caption: "Watch the ring and the caret move on one cell at a time as each digit lands.",
    run: () => <TypeIn />,
  },
};

function SignInDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className="grid w-fit max-w-full justify-items-start gap-4">
      <CodeInput key={round} className="w-full" label="Enter the code we sent to ana@ink.studio" onComplete={verify} />
      <Button size="sm" variant="ghost" className="-ml-3" onClick={() => setRound((r) => r + 1)}>
        Send a new code
      </Button>
    </div>
  );
}

function PairingDemo() {
  return (
    <div className="w-fit max-w-full">
      <CodeInput label="Enter the four digits on the meeting room screen" length={4} onComplete={(code) => (code === "0412" ? true : "No screen shows that code. Check it and type it again.")} />
    </div>
  );
}

export default function CodeInputPage() {
  return (
    <Page meta={meta} docs={docs} study={study}>
      <Stage
        title="Sign in with a code"
        tier="instant"
        code="SignInDemo"
        caption={`Type or paste six digits; "424 242" pastes as 424242. The sixth checks the code. The right one here is ${RIGHT}. Any other says so and stays selected, so typing again replaces it.`}
      >
        <SignInDemo />
      </Stage>

      <Stage
        title="A shorter code"
        tier="instant"
        code="PairingDemo"
        caption="Four digits, answered at once. The right one is 0412."
      >
        <PairingDemo />
      </Stage>

      <TryIt of="CodeInput" component={CodeInput} props={{ label: "Enter the code we sent to ana@ink.studio" }} controls={["label", "length", "disabled"]} />
    </Page>
  );
}
