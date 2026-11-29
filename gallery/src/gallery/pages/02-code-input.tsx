import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { CodeInput } from "@/components/code-input";
import { useMotionDial } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta, type PageStudy } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "code-input",
  title: "Code input",
  lede: "A short one-time code, one cell per character.",
  order: 2.02,
  group: "Inputs",
  verbs: ["type"],
  summary:
    "A short one-time code, such as the six digits from a sign-in email, drawn as one cell per character, each cut into the page like an Input, but built as one real field, so paste, the browser's one-time-code autofill and screen readers all work as in any field. The next cell takes the focus edge and a still caret, and the last character runs onComplete once. The edges fade on the instant tier.",
  summaryByWorld: {
    flat: "A short one-time code, such as the six digits from a sign-in email, drawn as one white rounded square per character on the grey ground, each with one large figure in it, but built as one real field, so paste, the browser's one-time-code autofill and screen readers all work as in any field. The next cell takes an ink ring and a still bar, a typed figure arrives in its cell, and the last character runs onComplete once.",
  },
  tiers: ["instant"],
  movesByWorld: {
    flat: "One real input lies over the cells, invisible, so typing, paste and one-time-code autofill work as in any field; the cells are only drawn from its value. The cell the next character goes into takes an ink ring and a still bar, and nothing blinks. Each typed figure arrives in its cell on the expressive spring, growing from nine tenths, and the ring moves to the next on the instant tier. The last figure runs onComplete once. An error turns every figure the danger colour. Reduced motion puts each figure in its cell at once.",
  },
  mechanism:
    "One real input lies over the cells, invisible, so typing, paste and one-time-code autofill work as in any field; the cells are only drawn from its value. The cell the next character goes into takes the focus edge and a still caret, and nothing blinks. Each digit fills a cell and the edge moves to the next, fading on the instant tier, 100ms. The last digit runs onComplete once. An error puts the danger edge on every cell. Reduced motion has nothing to remove: the edges change at once.",
};

export const docs: PageDocs = {
  components: ["code-input"],
  exports: ["CodeInput"],
  usage: `import { CodeInput } from "@/components/code-input";

<CodeInput
  label="Sign-in code"
  help="We sent six digits to ines@halo.studio. They last 10 minutes."
  error={wrong ? "That code is not right. Check it, or send a new one." : undefined}
  onComplete={(code) => verify(code)}
/>`,
  use: [
    "A one-time code someone copies from an email, a text message or an authenticator app: sign in, two-step verification, confirming an email address.",
    "A short code read off another screen, such as a pairing code on a TV (type=\"alphanumeric\").",
  ],
  skip: [
    "A password or anything longer than about eight characters. Use a TextField.",
    "A number someone chooses, such as a quantity or a PIN they set. Use a TextField, which says what it is in words.",
  ],
  keyboard: [
    [["Tab"], "Moves focus into the code. The cell the next character goes into lights up."],
    [["0-9"], "Fills the next cell. Letters and spaces are dropped from a numeric code."],
    [["Backspace"], "Clears the last character."],
    [["⌘V", "Ctrl+V"], "Pastes a whole code at once. Spaces and dashes in it are dropped."],
  ],
  a11y: [
    "One real input, named by the label, with autocomplete=\"one-time-code\", so the browser and password managers can fill it, and a screen reader hears one field, not six.",
    "The cells are drawn from its value and hidden from assistive tech.",
    "The hint or the error is linked with aria-describedby, and an error sets aria-invalid.",
    "Numeric codes bring up the number pad (inputMode numeric). The field's text is 16px, so iOS never zooms in on it.",
    "The caller checks the code in onComplete and says the result: an error under the cells, or the next screen.",
  ],
};

const RIGHT = "246810";

/* The study draws its objects unfocused, so the current cell and its caret would never show. A focusin on the field
   is what React's onFocus listens to, so it lights them without moving the real focus off the page. */
function Lit({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector("input")?.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  }, []);
  return <div ref={box}>{children}</div>;
}

/** Types 135790 into the field one digit at a time, so the Replay shows the edge move cell by cell. */
function TypeIn() {
  const { reduced } = useMotionDial();
  const [code, setCode] = useState(reduced ? "135790" : "");
  useEffect(() => {
    if (reduced) return;
    let n = 0;
    const timer = window.setInterval(() => {
      n += 1;
      setCode("135790".slice(0, n));
      if (n >= 6) window.clearInterval(timer);
    }, 220);
    return () => window.clearInterval(timer);
  }, [reduced]);
  return (
    <Lit>
      <CodeInput label="Sign-in code" value={code} help="We sent six digits to ines@halo.studio." />
    </Lit>
  );
}

export const study: PageStudy = {
  object: (
    <Lit>
      <CodeInput label="Sign-in code" defaultValue="135" />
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
        <CodeInput label="Sign-in code" defaultValue="135" />
      </Lit>
    ),
    disabled: <CodeInput label="Sign-in code" defaultValue="135790" disabled />,
    error: <CodeInput label="Sign-in code" defaultValue="135790" error="That code is not right." />,
    empty: (
      <Lit>
        <CodeInput label="Sign-in code" />
      </Lit>
    ),
  },
  replay: {
    label: "Type the code",
    caption: "Watch the focus edge and the caret move on one cell at a time as each digit lands.",
    run: () => <TypeIn />,
  },
};

function VerifyDemo() {
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<"idle" | "checking" | "wrong" | "right">("idle");
  return (
    <div className="grid w-full max-w-sm gap-6">
      <CodeInput
        key={round}
        label="Sign-in code"
        help={`We sent six digits to ines@halo.studio. Try ${RIGHT}.`}
        error={result === "wrong" ? "That code is not right. Check it, or send a new one." : undefined}
        onValueChange={() => result === "wrong" && setResult("idle")}
        onComplete={(code) => {
          setResult("checking");
          window.setTimeout(() => setResult(code === RIGHT ? "right" : "wrong"), 500);
        }}
      />
      <div className="flex items-center justify-between gap-4">
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {result === "checking" ? "Checking the code…" : result === "right" ? "Signed in." : ""}
        </p>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setRound((r) => r + 1);
            setResult("idle");
          }}
        >
          Send a new code
        </Button>
      </div>
    </div>
  );
}

function StatesDemo() {
  return (
    <div className="grid w-full max-w-md gap-8">
      <CodeInput label="Pairing code" type="alphanumeric" length={4} size="lg" defaultValue="k7q" help="Shown on the TV. Letters land in capitals." />
      <CodeInput label="Sign-in code" defaultValue="135790" error="That code has expired. Send a new one." />
      <CodeInput label="Sign-in code" defaultValue="2468" disabled help="Wait 30 seconds to send another code." />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): pairing the recorder with the app on a phone ---------- */

function PairRecorderDemo() {
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<"idle" | "checking" | "wrong" | "right">("idle");
  return (
    <div className="grid w-full max-w-sm gap-6">
      <CodeInput
        key={round}
        label="Pairing code"
        help={`Shown on the recorder's screen for 2 minutes. Try ${RIGHT}.`}
        error={result === "wrong" ? "That is not the code on the recorder. Check its screen, or show a new one." : undefined}
        onValueChange={() => result === "wrong" && setResult("idle")}
        onComplete={(code) => {
          setResult("checking");
          window.setTimeout(() => setResult(code === RIGHT ? "right" : "wrong"), 500);
        }}
      />
      <div className="flex items-center justify-between gap-4">
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {result === "checking" ? "Pairing…" : result === "right" ? "Paired with the recorder." : ""}
        </p>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setRound((r) => r + 1);
            setResult("idle");
          }}
        >
          Show a new code
        </Button>
      </div>
    </div>
  );
}

function PairingStatesDemo() {
  return (
    <div className="grid w-full max-w-md gap-8">
      <CodeInput label="Card code" type="alphanumeric" length={4} size="lg" defaultValue="k7q" help="Printed on the card's label. Letters land in capitals." />
      <CodeInput label="Pairing code" defaultValue="135790" error="That code has expired. Show a new one on the recorder." />
      <CodeInput label="Pairing code" defaultValue="2468" disabled help="Wait 30 s to show another code." />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a reader confirms their email ---------- */

/**
 * On Flat's wall the code types itself, a digit a beat, is checked and lands, then clears for the next reader, until a
 * hand arrives: one round is SUBSCRIBE_ROUND beats.
 */
const SUBSCRIBE_ROUND = 22;

function ConfirmSubscribeDemo() {
  const [round, setRound] = useState(0);
  const [code, setCode] = useState("");
  const [result, setResult] = useState<"idle" | "checking" | "wrong" | "right">("idle");
  const check = (next: string) => {
    setResult("checking");
    window.setTimeout(() => setResult(next === RIGHT ? "right" : "wrong"), 500);
  };
  const run = useSelfRun(
    (n) => {
      const beat = n % SUBSCRIBE_ROUND;
      if (beat < RIGHT.length) setCode(RIGHT.slice(0, beat + 1));
      if (beat === RIGHT.length - 1) check(RIGHT);
      if (beat === SUBSCRIBE_ROUND - 1) {
        setCode("");
        setResult("idle");
      }
    },
    { every: 280, first: 800 },
  );
  return (
    <div ref={run.ref} className="grid w-full max-w-sm justify-items-center gap-4">
      <CodeInput
        key={round}
        size="lg"
        label={
          <span className="grid justify-items-center gap-0.5 text-center">
            <span className="text-h2 font-label text-fg">Check your email</span>
            <span className="text-small font-normal text-fg-muted">Enter the code we sent you.</span>
          </span>
        }
        help={
          result === "checking"
            ? "Checking…"
            : result === "right"
              ? "You're signed in"
              : "It's in your inbox for 10 minutes"
        }
        error={result === "wrong" ? "That code didn't work" : undefined}
        value={code}
        onValueChange={(next) => {
          setCode(next);
          if (result === "wrong") setResult("idle");
        }}
        onComplete={check}
        className="w-full [&>div]:justify-self-center [&>label]:justify-self-center [&>p]:justify-self-center [&>p]:text-center"
      />
      <p role={run.running ? undefined : "status"} className="sr-only">
        {result === "checking" ? "Checking the code…" : result === "right" ? "You're signed in" : ""}
      </p>
      <Button
        size="sm"
        variant="secondary"
        className="in-[.flat-stage]:hidden"
        onClick={() => {
          setRound((r) => r + 1);
          setCode("");
          setResult("idle");
        }}
      >
        Send a new code
      </Button>
    </div>
  );
}

export default function CodeInputPage() {
  return (
    <Page meta={meta} docs={docs} study={study}>
      <Stage
        title="Sign in with a code"
        tier="instant"
        align="start"
        code="VerifyDemo"
        caption={`Type or paste six digits; "246 810" pastes as 246810, because spaces and dashes are dropped. The cell the next digit goes into has the focus edge and a still caret. The sixth digit runs onComplete, which checks the code: ${RIGHT} signs in, anything else shows the error under the cells, and typing again clears it.`}
        byWorld={{
          flat: {
            demo: <ConfirmSubscribeDemo />,
            title: "Confirm a subscription",
            code: "ConfirmSubscribeDemo",
            caption: `A new reader confirms their email before the first letter. Type or paste six digits; "246 810" pastes as 246810, because spaces and dashes are dropped. Each figure arrives in its white square on the expressive spring, and the square the next one goes into has an ink ring and a still bar. The sixth digit runs onComplete, which checks the code: ${RIGHT} subscribes, anything else shows the error under the cells, and typing again clears it.`,
          },
          device: {
            demo: <PairRecorderDemo />,
            title: "Pair the recorder",
            code: "PairRecorderDemo",
            caption: `The app on a phone pairs with the recorder: type or paste the six digits on the recorder's screen; "246 810" pastes as 246810. Each digit lights in segments on the glass. The sixth runs onComplete, which checks the code: ${RIGHT} pairs, anything else shows the fault under the cells, and typing again clears it.`,
          },
        }}
      >
        <VerifyDemo />
      </Stage>

      <Stage
        title="Sizes and states"
        tier="instant"
        align="start"
        code="StatesDemo"
        caption="An alphanumeric code of four at lg, with letters in capitals; six cells split three and three, shorter codes do not. An error puts the danger edge on every cell. Disabled is flat and muted, as the Input."
        byWorld={{
          flat: {
            demo: <StatesDemo />,
            code: "StatesDemo",
            caption: "An alphanumeric code of four at lg, with letters in capitals. An error turns every figure the danger colour and the line under the squares says what to do. Disabled squares are the light grey with quiet figures.",
          },
          device: { demo: <PairingStatesDemo />, code: "PairingStatesDemo" },
        }}
      >
        <StatesDemo />
      </Stage>

      <TryIt of="CodeInput" component={CodeInput} props={{ label: "Sign-in code", help: "We sent six digits to ines@halo.studio.", error: "" }} controls={["label", "length", "type", "size", "help", "error", "disabled"]} />
    </Page>
  );
}
