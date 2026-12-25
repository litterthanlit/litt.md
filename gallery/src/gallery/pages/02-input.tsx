import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { Input, TextField, Textarea, FieldErrorWords } from "@/components/input";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "input",
  title: "Input",
  lede: "A roomy field that answers in color, not motion.",
  ledeByWorld: { heat: "A square field cut into the slab, in a 1px line." },
  order: 2.01,
  group: "Inputs",
  verbs: ["type"],
  summary:
    "A roomy, slightly rounded field cut a hair into the page, on the same 32, 44 and 56 scale as Button: a white floor in light, a step below the surfaces in dark, the control line and the top wall's shade. Focus turns the line to the focus color and adds a ring, and an error turns it to danger, both on the instant tier, so the field answers without ever moving its box.",
  summaryByWorld: {
    matte: "A roomy, rounded field, on the same 32, 44 and 56 scale as Button. By day it is white with a fine edge, which darkens under the pointer and when you ask for more contrast. At night it sits a step below the surfaces. Focus adds a blue ring, an error turns it to danger and a disabled field is grey, so the field answers without ever moving its box.",
    heat: "A square field cut into the slab, on the same 32, 44 and 56 scale as Button, in the control line. Hover turns the line to the ink, focus adds the focus outline, and an error turns the line to danger, all on the instant tier, so the field answers without ever moving its box.",
  },
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["input"],
  exports: ["TextField", "Input", "Textarea"],
  usage: `import { Input, TextField, Textarea } from "@/components/input";
import { Button } from "@/components/button";

<TextField label="Project name" hint="Shown in the dashboard." value={name} onValueChange={setName} />
<TextField label="Work email" type="email" error="Enter a full address, like nina@halo.studio." />

// An inline form: no visible label, so the input gets an aria-label.
<form className="grid gap-2 sm:grid-cols-[1fr_auto]" onSubmit={send}>
  <Input type="email" aria-label="Work email" placeholder="you@studio.com" />
  <Button variant="primary" type="submit">Get the template</Button>
</form>

<Textarea label="Project brief" rows={5} hint="What you are building, and when it ships." />`,
  use: [
    "One line of text: a name, an email, a slug, a domain. Use TextField, which carries the label, the hint and the error.",
    "A field beside its submit button, such as an email signup. Use the bare Input, with an aria-label.",
    "A filter or search in a table or toolbar. Use the bare Input.",
    "Longer text, such as a brief or a note. Use Textarea.",
    "A field that needs a wider box, such as a domain. Pass className with a width.",
  ],
  skip: [
    "A choice from a few fixed options. Use Segmented for two to five, or radios for more.",
    "A yes or no. Use a Checkbox.",
    "A search that jumps to pages and actions. Use the Command menu.",
    "A placeholder that stands in for a label. It vanishes while you type, so every field needs a real label.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the field. A disabled field is skipped."],
    [["Shift+Tab"], "Moves focus to the previous control."],
    [["Enter"], "In a single-line field inside a form, submits the form. In a Textarea it starts a new line."],
  ],
  a11y: [
    "TextField and Textarea use a real <label for>, so clicking the label focuses the field and a screen reader reads it. The bare Input has no label, so give it an aria-label or aria-labelledby.",
    "The hint and the error are linked with aria-describedby, so they are read after the label when focus lands. An error also sets aria-invalid.",
    "An error is not announced when it appears. After a failed submit, move focus to the first invalid field, and it reads the label and the message together.",
    "The error edge is never alone: the message under the field says what is wrong and how to fix it, in words.",
    "Focus turns the edge to the focus color and draws a ring. The ring is the only focus cue, so it is never removed without being replaced.",
    "Text is 16px on touch screens so iOS does not zoom, and the field stays 44px tall. Set type, inputMode and autoComplete so phones show the right keyboard and password managers can help.",
    "A disabled field is muted, skipped by Tab and exempt from contrast rules. If the reason is not obvious, say it in the hint.",
  ],
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const SCENE = /^[a-z0-9_]+$/i;

/** A field that starts wrong, and drops its error the moment the value is right. */
function CheckedField({ label, start, rule, message }: { label: string; start: string; rule: RegExp; message: string }) {
  const [value, setValue] = useState(start);
  /* The error goes the moment the value is right; a new one waits until the field is left. */
  const [told, setTold] = useState(() => !rule.test(start));
  return (
    <TextField
      label={label}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        if (rule.test(next)) setTold(false);
      }}
      onBlur={() => setTold(!rule.test(value))}
      spellCheck={false}
      error={told ? message : undefined}
    />
  );
}

function StatesDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-x-6 gap-y-8 sm:grid-cols-2">
      <TextField label="Project name" defaultValue="Halo site" hint="Shown in the dashboard and the browser tab." />
      <CheckedField label="Custom domain" start="halo studio" rule={DOMAIN} message="Use letters, numbers and dots only, like halo.studio." />
      <TextField label="Client email" type="email" inputMode="email" placeholder="name@studio.com" hint="The invoice goes here." />
      <TextField label="Framer project" defaultValue="halo-site" disabled hint="Linked at kickoff, so it cannot change." />
    </div>
  );
}

function BesideDemo() {
  return (
    <div className="grid w-full max-w-xl gap-6">
      <Input aria-label="Filter deploys" placeholder="Filter deploys" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Input aria-label="Project name" defaultValue="Halo site" />
        </div>
        <Button size="md">Rename</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Input aria-label="Work email" placeholder="you@studio.com" />
        </div>
        <Button variant="primary">
          Invite
        </Button>
      </div>
    </div>
  );
}

function InlineFormDemo() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const noteId = useId();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setSent(null);
      setError("Enter a full address, like nina@halo.studio.");
      input.current?.focus(); // the field reads its label and its error together
      return;
    }
    setError(null);
    setSent(`Sent. The Framer template is on its way to ${email.trim()}.`);
  };

  return (
    <form onSubmit={submit} noValidate aria-label="Get the Framer template" className="grid w-full max-w-xl gap-2">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <Input
          ref={input}
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-label="Work email"
          aria-describedby={error ? noteId : undefined}
          placeholder="you@studio.com"
          value={email}
          aria-invalid={!!error}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error && EMAIL.test(e.target.value.trim())) setError(null);
          }}
        />
        <Button variant="primary" type="submit">
          Get the template
        </Button>
      </div>
      <p id={noteId} role="status" className={"min-h-5 text-small " + (error ? "text-danger" : "text-fg-subtle")}>
        {error ? <FieldErrorWords>{error}</FieldErrorWords> : sent}
      </p>
    </form>
  );
}

function BriefDemo() {
  const [brief, setBrief] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (brief.trim().length < 40) {
      setSent(false);
      setError("Add a little more: what it is, who it is for and when it ships.");
      e.currentTarget.querySelector("textarea")?.focus();
      return;
    }
    setError(null);
    setSent(true);
  };

  return (
    <form onSubmit={submit} noValidate className="grid w-full max-w-lg gap-6">
      <Textarea
        label="Project brief"
        rows={5}
        placeholder="A portfolio site for a small architecture studio, launching in March."
        hint="What you are building, who it is for and when it ships."
        value={brief}
        error={error}
        onChange={(e) => {
          setBrief(e.target.value);
          if (error && e.target.value.trim().length >= 40) setError(null);
        }}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="primary" type="submit">
          Send brief
        </Button>
        <p role="status" className="text-small text-fg-subtle">
          {sent ? "Thanks. You will hear back within a day." : ""}
        </p>
      </div>
    </form>
  );
}

/* ---------- the overview's tile ---------- */

function ProjectNameTile() {
  return (
    <div className="w-full max-w-xs">
      <TextField label="Project name" defaultValue="Halo site" hint="Shown in the dashboard and the browser tab." />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): the fields of a field recorder's take ---------- */

function TakeFieldsDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-x-6 gap-y-8 sm:grid-cols-2">
      <TextField label="Take name" defaultValue="take_04" spellCheck={false} hint="Saved to the card as take_04.wav." />
      <CheckedField label="Scene" start="scene a" rule={SCENE} message="Use letters, numbers and underscores only, like scene_a." />
      <TextField label="Send takes to" type="email" inputMode="email" placeholder="name@studio.com" hint="A link to each take goes here." />
      <TextField label="Recorder" defaultValue="FR-2 · 0418" disabled hint="Read from the recorder, so it cannot change." />
    </div>
  );
}

function TakeBesideDemo() {
  return (
    <div className="grid w-full max-w-xl gap-6">
      <Input aria-label="Filter takes" placeholder="Filter takes" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Input aria-label="Take name" defaultValue="take_04" />
        </div>
        <Button size="md">Rename</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Input type="email" aria-label="Email" placeholder="you@studio.com" />
        </div>
        <Button variant="primary">
          Send take
        </Button>
      </div>
    </div>
  );
}

function ManualFormDemo() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const noteId = useId();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setSent(null);
      setError("Enter a full address, like nina@studio.com.");
      input.current?.focus(); // the field reads its label and its error together
      return;
    }
    setError(null);
    setSent(`Sent. The field manual is on its way to ${email.trim()}.`);
  };

  return (
    <form onSubmit={submit} noValidate aria-label="Get the field manual" className="grid w-full max-w-xl gap-2">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <Input
          ref={input}
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-label="Email"
          aria-describedby={error ? noteId : undefined}
          placeholder="you@studio.com"
          value={email}
          aria-invalid={!!error}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error && EMAIL.test(e.target.value.trim())) setError(null);
          }}
        />
        <Button variant="primary" type="submit">
          Get the manual
        </Button>
      </div>
      <p id={noteId} role="status" className={"min-h-5 text-small " + (error ? "text-danger" : "text-fg-subtle")}>
        {error ? <FieldErrorWords>{error}</FieldErrorWords> : sent}
      </p>
    </form>
  );
}

function TakeNotesDemo() {
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (notes.trim().length < 40) {
      setSaved(false);
      setError("Add a little more: what you recorded, where, and what to fix in the mix.");
      e.currentTarget.querySelector("textarea")?.focus();
      return;
    }
    setError(null);
    setSaved(true);
  };

  return (
    <form onSubmit={submit} noValidate className="grid w-full max-w-lg gap-6">
      <Textarea
        label="Take notes"
        rows={5}
        placeholder="Room tone in the kitchen, mic 2 m from the window. Fridge off, a car at 00M 41S."
        hint="What you recorded, where, and what to fix in the mix."
        value={notes}
        error={error}
        onChange={(e) => {
          setNotes(e.target.value);
          if (error) setError(null);
        }}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="primary" type="submit">
          Save notes
        </Button>
        <p role="status" className="text-small text-fg-subtle">
          {saved ? "Saved with take_04.wav." : ""}
        </p>
      </div>
    </form>
  );
}

function TakeNameTile() {
  return (
    <div className="w-full max-w-xs">
      <TextField label="Take name" defaultValue="take_04" spellCheck={false} hint="Saved to the card as take_04.wav." />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a small site's settings, and the letter's sign-up ---------- */

function SiteFieldsDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-x-6 gap-y-8 sm:grid-cols-2">
      <TextField label="Site name" defaultValue="Notes from the coast" hint="Shown at the top of every page and in the browser tab." />
      <CheckedField label="Address" start="notes from the coast" rule={DOMAIN} message="Use letters, numbers and dots only, like example.com." />
      <TextField label="Your email" type="email" inputMode="email" placeholder="name@example.com" hint="Replies from readers come here." />
      <TextField label="Letter sender" defaultValue="letter@example.com" disabled hint="Set when you made the site, so it cannot change." />
    </div>
  );
}

function SiteNameTile() {
  return (
    <div className="w-full max-w-xs">
      <TextField label="Site name" defaultValue="Notes from the coast" hint="Shown at the top of every page and in the browser tab." />
    </div>
  );
}

function SubscribeFormDemo() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const noteId = useId();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setSent(null);
      setError("Enter a full address, like mara@example.com.");
      input.current?.focus(); // the field reads its label and its error together
      return;
    }
    setError(null);
    setSent(`Thank you. The next letter goes to ${email.trim()} on Friday.`);
  };

  return (
    <form onSubmit={submit} noValidate aria-label="Subscribe to the letter" className="grid w-full max-w-xl gap-2">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <Input
          ref={input}
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-label="Your email"
          aria-describedby={error ? noteId : undefined}
          placeholder="you@example.com"
          value={email}
          aria-invalid={!!error}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error && EMAIL.test(e.target.value.trim())) setError(null);
          }}
        />
        <Button variant="primary" type="submit">
          Subscribe
        </Button>
      </div>
      <p id={noteId} role="status" className={"min-h-5 text-small " + (error ? "text-danger" : "text-fg-subtle")}>
        {error ? <FieldErrorWords>{error}</FieldErrorWords> : sent}
      </p>
    </form>
  );
}

/* ---------- Press's own (plans/024, Press): deploy project fields ---------- */

function DeployNameTile() {
  return (
    <div className="w-full max-w-xs">
      <TextField label="Project slug" defaultValue="harbor-web" hint="Serves harbor.app from fra1." />
    </div>
  );
}

function DeployFieldsDemo() {
  return (
    <div className="grid w-full max-w-md gap-5">
      <TextField label="Project slug" defaultValue="harbor-web" hint="Used in preview URLs and deploy logs." />
      <TextField label="Production domain" defaultValue="harbor.app" error="Verify the TXT record before routing live traffic." />
      <TextField label="Region" defaultValue="fra1 · Frankfurt" disabled hint="Set at project creation." />
    </div>
  );
}

export default function InputPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ProjectNameTile />} tileByWorld={{ press: <DeployNameTile />, device: <TakeNameTile />, flat: <SiteNameTile /> }}>
      <Stage
        title="Fields"
        tier="instant"
        caption="Label above, hint below. Each field is the cut: a floor a hair below the page, the control line around it and the shade of its top wall, never a grey floor. Click into a field and the line turns to the focus color with a ring. The error turns the line to danger and says how to fix it. The disabled field lies flat on surface-2, muted and skipped by Tab. Each change fades on the instant tier, and the box never moves."
        code="StatesDemo"
        byWorld={{
          press: {
            demo: <DeployFieldsDemo />,
            title: "Project settings fields",
            code: "DeployFieldsDemo",
            caption:
              "Cut-in fields for harbor-web: shallow recess below the painted body with a 3:1 edge, focus ring in Blue 4, and read-only region lying flat on surface-2.",
          },
          flat: {
            demo: <SiteFieldsDemo />,
            title: "A site's fields",
            code: "SiteFieldsDemo",
            caption:
              "Label above, hint below. Fields catch light along their lower edge. Focus adds a blue rim. An error adds a red rim and a message. Disabled fields show muted text on frost. Tab skips them. Each change fades on the instant tier, and the box never moves.",
          },
          device: {
            demo: <TakeFieldsDemo />,
            title: "A take's fields",
            code: "TakeFieldsDemo",
            caption:
              "The fields a recorder asks for when you name a take. The label is engraved on the plate above, and each field is an outlined box that you type in, the take's name in the mono. The hint is a dim line under it. Focus rings the well, and an error rings it in red, lights a lamp and says how to fix it in words. The recorder's serial is read from the hardware, so the field lies flat and Tab skips it. Each change steps on the instant tier, and the box never moves.",
          },
        }}
      >
        <StatesDemo />
      </Stage>

      <Stage
        title="Beside a button"
        tier="instant"
        caption="A field is 44px tall, the control scale Button shares, so a field and a medium button sit flush. On a touch screen every field uses 16px text, so iOS does not zoom."
        code="BesideDemo"
        byWorld={{ device: { demo: <TakeBesideDemo />, code: "TakeBesideDemo" } }}
      >
        <BesideDemo />
      </Stage>

      <Stage
        title="Inline form"
        tier="instant"
        caption="An input and a primary button, side by side from 640px and stacked full width below it. No label shows, because the button says what the field is for; a screen reader still hears one. Try sending an invalid address: the line turns to danger, the message is linked to the field and focus returns to it."
        code="InlineFormDemo"
        byWorld={{ flat: { demo: <SubscribeFormDemo />, code: "SubscribeFormDemo" }, device: { demo: <ManualFormDemo />, code: "ManualFormDemo" } }}
      >
        <InlineFormDemo />
      </Stage>

      <Stage
        title="Textarea"
        tier="instant"
        caption="For longer text. The spec has no textarea, so this one reuses the Input rules exactly: the same cut, focus ring, error and label. The height comes from rows, and you can drag the corner to make it taller."
        code="BriefDemo"
        byWorld={{ device: { demo: <TakeNotesDemo />, code: "TakeNotesDemo" } }}
      >
        <BriefDemo />
      </Stage>

      <TryIt of="TextField" component={TextField} props={{ label: "Site name", hint: "Shown in the browser tab.", defaultValue: "Atelier Nord", placeholder: "Your site" }} controls={["label", "hint", { name: "placeholder", type: "text" }, { name: "disabled", type: "boolean" }]} />
    </Page>
  );
}
