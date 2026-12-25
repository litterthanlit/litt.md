import { XCircleIcon } from "@/components/icons";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { TextField, FieldErrorWords } from "@/components/input";
import { Select, type SelectOption } from "@/components/select";
import { DeviceProvider, useMaterial } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "select",
  title: "Select",
  lede: "One value from a short list.",
  ledeByWorld: { heat: "One value from a striped slab, the row under the keys in brackets." },
  order: 2.06,
  group: "Inputs",
  verbs: ["select", "open"],
  summary:
    "One value from a short list. You press the trigger, so it looks like the secondary Button, and it stays pressed while its list is open. Each row is 44px, one highlight follows the keys and the pointer, and the current row carries a check. The list opens from the trigger and closes again, and on a phone it stays anchored beside it.",
  summaryByWorld: {
    heat: "One value from a short list. The trigger is a square cell in a 1px line, and corner brackets snap onto it while it is hovered, focused or open. The list is a square slab banded with stripes at its top and foot. The row under the keys or the pointer takes a darker cell, brackets and lit words, and the current value carries a check.",
  },
  fun: "Move through the options: the highlight reaches for the next row, then gathers itself there.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["select"],
  exports: ["Select"],
  usage: `import { Select } from "@/components/select";

const ROLES = [
  { value: "designer", label: "Designer" },
  { value: "developer", label: "Developer" },
  { value: "producer", label: "Producer" },
  { value: "studio-lead", label: "Studio lead" },
];

// A form field: the label is wired up for you. Pass name and a form sends the value.
<Select label="Role" name="role" options={ROLES} defaultValue="designer" />
<Select label="Hosting region" options={REGIONS} placeholder="Choose a region" aria-invalid aria-describedby="region-note" />

// In a toolbar, leave the label out and give it an aria-label. Set the width on a wrapper.
<div className="w-[min(11rem,100%)]">
  <Select aria-label="Sort by" options={SORTS} value={sort} onValueChange={setSort} />
</div>

// Past seven options it is a Combobox. Inside a dialog, a sheet or the header, the list turns solid by itself.`,
  use: [
    "One value from a short list: a role, a region, a plan, a Framer site. Give it a label, which sits above it in grey.",
    "A sort or a filter in a toolbar. Leave the label out, give it an aria-label, and set a width on a wrapper. It is the height of a Button beside it.",
    "Inside a dialog or on a phone, with no change from you. The list stays solid over another overlay, and on a phone it stays anchored beside the trigger.",
    "A form that submits natively. Pass name and the value travels in a hidden native field.",
  ],
  skip: [
    "A long list, or one a person needs to search. Use the Command menu.",
    "Two to four options that should stay visible. Use Segmented, or radios if each needs a sentence.",
    "A list of actions, such as rename and delete. Use Menu, which runs a command and keeps no current value.",
    "Several values at once. A select picks exactly one.",
    "A label that lives in the placeholder. The placeholder goes away once a value is picked, so every select needs a real label.",
  ],
  keyboard: [
    [["Enter", "Space", "ArrowDown", "ArrowUp"], "On the trigger: opens the list with focus on the current option, or on the first option when nothing is picked. The highlight shows a focus ring."],
    [["a-z"], "On the closed trigger: picks the next option that starts with the letters, without opening the list."],
    [["ArrowDown", "ArrowUp"], "In the list: moves the highlight to the next or previous option. Disabled options are skipped. It does not wrap."],
    [["Home", "End"], "In the list: moves to the first or last option."],
    [["a-z"], "In the list: jumps to the next option that starts with the letters you type."],
    [["Enter", "Space"], "In the list: picks the highlighted option, closes the list and returns focus to the trigger."],
    [["Esc"], "Closes the list, keeps the value and returns focus to the trigger."],
    [["Tab"], "Does nothing while the list is open. Pick an option or press Esc first."],
  ],
  a11y: [
    "Radix supplies the semantics. The trigger is role=\"combobox\" with aria-expanded and aria-controls, the list is role=\"listbox\" and each row is role=\"option\".",
    "The label names the trigger and its list. Clicking the label moves focus to the trigger and does not open the list. Without a label, give the select an aria-label or aria-labelledby, which also names its list. An error is aria-invalid plus text you draw and link with aria-describedby.",
    "While the list is open the rest of the page is hidden from screen readers, cannot be clicked and cannot scroll. A click outside or Esc closes it. Focus returns to the trigger as soon as it closes.",
    "A form reads the value from a hidden native select, which carries name and required. It sits out of sight, so do not rely on the browser's own message: validate on submit yourself and draw the message under the field.",
    "The check marks the current option, and the word in the trigger says the same, so the check is never the only signal. The error edge is never alone either: the message under the field says how to fix it.",
    "Opened with the pointer, no row is lit until the pointer moves or a key is pressed. Opened with a key, the highlight carries a 1px focus ring, because a faint fill alone is not enough.",
    "On touch the trigger text is 16px so iOS does not zoom, the trigger and the rows are 44px. A pressed row fills, and a tap opens the list without picking the row under the finger.",
    "Where the list is see-through it turns solid when the trigger sits inside another overlay, such as a dialog, a sheet, the header or a popover, so its rows keep their contrast.",
    "Under reduced motion the list appears and leaves at once, with no travel.",
  ],
};

const ROLES: SelectOption[] = [
  { value: "designer", label: "Designer" },
  { value: "developer", label: "Developer" },
  { value: "producer", label: "Producer" },
  { value: "studio-lead", label: "Studio lead" },
];

const SITES: SelectOption[] = [
  { value: "atelier-nord", label: "atelier-nord.com" },
  { value: "kiln", label: "Kiln" },
  { value: "halden-studio", label: "Halden Studio" },
];

const SORTS: SelectOption[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A to Z" },
  { value: "slowest", label: "Slowest build" },
];

const TARGETS: SelectOption[] = [
  { value: "preview", label: "Preview" },
  { value: "staging", label: "Staging" },
  { value: "production", label: "Production" },
];

const REGIONS: SelectOption[] = [
  { value: "fra", label: "Frankfurt" },
  { value: "arn", label: "Stockholm" },
  { value: "lhr", label: "London" },
  { value: "iad", label: "Washington, D.C." },
  { value: "sfo", label: "San Francisco" },
  { value: "syd", label: "Sydney", disabled: true },
];

const PAGES: SelectOption[] = [
  { value: "home", label: "Home" },
  { value: "press", label: "Halden Studio, press kit and annual report 2026 (draft for review)" },
  { value: "work", label: "Work" },
];

/** A quiet status line beside a trigger, so each stage shows what the select did. */
function Status({ children }: { children: string }) {
  return (
    <p role="status" className="min-h-5 text-caption font-normal text-fg-subtle">
      {children}
    </p>
  );
}

/* ------------------------------------------------------------ a form field */

function AccountFormDemo() {
  const [sent, setSent] = useState("");
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSent(`Sent with the role ${ROLES.find((o) => o.value === data.get("role"))?.label}.`);
  };
  return (
    <form onSubmit={send} className="grid w-full max-w-sm gap-6">
      <Select label="Role" name="role" options={ROLES} defaultValue="designer" />
      <TextField label="Full name" name="name" autoComplete="name" defaultValue="Mara Lindqvist" />
      <TextField label="Work email" name="email" type="email" autoComplete="email" defaultValue="mara@matterui.dev" />
      <div className="grid gap-3">
        <Button variant="primary" type="submit" className="w-full">
          Save account
        </Button>
        <Status>{sent}</Status>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------------- toolbar */

function ToolbarDemo() {
  const [sort, setSort] = useState("newest");
  const [site, setSite] = useState("atelier-nord");
  return (
    <div className="grid w-full max-w-xl grid-cols-[minmax(0,1fr)] gap-8">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Select aria-label="Sort by" options={SORTS} value={sort} onValueChange={setSort} />
        </div>
        <Button>Export CSV</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Select aria-label="Framer site" options={SITES} value={site} onValueChange={setSite} />
        </div>
        <Button>Open site</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Select aria-label="Deploy to" options={TARGETS} defaultValue="preview" />
        </div>
        <Button variant="primary">Deploy</Button>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- states */

function StatesDemo() {
  const [region, setRegion] = useState("");
  const [error, setError] = useState<string | null>("Choose a region for the deploy.");
  return (
    <div className="grid w-full max-w-2xl gap-x-6 gap-y-8 sm:grid-cols-2">
      <Select
        label="Framer site"
        options={SITES}
        defaultValue="atelier-nord"
      />
      <div className="grid content-start gap-2">
        <Select
          label="Hosting region"
          options={REGIONS}
          placeholder="Choose a region"
          value={region}
          aria-invalid={error != null}
          aria-describedby={error ? "region-note" : undefined}
          onValueChange={(next) => {
            setRegion(next);
            setError(null);
          }}
        />
        {error && (
          <DotError id="region-note">{error}</DotError>
        )}
      </div>
      <Select
        label="Framer project"
        options={SITES}
        defaultValue="kiln"
        disabled
      />
      <Select label="Page to redirect to" options={PAGES} defaultValue="press" />
    </div>
  );
}

/* --------------------------------------------------------------- in a dialog */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function InviteDemo() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("designer");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setError("Enter a full address, like nina@halden.studio.");
      e.currentTarget.querySelector("input")?.focus();
      return;
    }
    setOpen(false);
    setStatus(`Invite sent to ${email.trim()} as ${ROLES.find((r) => r.value === role)?.label}.`);
  };

  const changeOpen = (next: boolean) => {
          if (next) {
            setEmail("");
            setRole("designer");
            setError(null);
          }
          setOpen(next);
        };
  return (
    <div className="flex items-center gap-4">
      <Button onClick={() => changeOpen(true)}>Invite a teammate</Button>
      <Dialog
        open={open}
        onOpenChange={changeOpen}
        title="Invite a teammate"
        actions={<>
            <Button onClick={() => changeOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="invite-form">
              Send invite
            </Button>
          </>}
      >
        They get an email with a link to the matterui.dev workspace.
        <form id="invite-form" onSubmit={submit} noValidate className="grid gap-6">
          <TextField
            label="Work email"
            type="email"
            autoComplete="off"
            placeholder="nina@halden.studio"
            value={email}
            error={error}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error && EMAIL.test(e.target.value.trim())) setError(null);
            }}
          />
          <Select label="Role" options={ROLES} value={role} onValueChange={setRole} />
        </form>
      </Dialog>
      <Status>{status}</Status>
    </div>
  );
}

/* ----------------------------------------------------------------- on a phone */

/** The same select forced to the phone path, so a desktop can preview it. A real phone needs no wrapper. */
function PhoneDemo() {
  const [site, setSite] = useState("kiln");
  return (
    <DeviceProvider mode="phone">
      <div className="w-full max-w-sm">
        <Select
          label="Framer site"
          name="site"
          options={SITES}
          value={site}
          onValueChange={setSite}
        />
      </div>
    </DeviceProvider>
  );
}

/* ---------- the overview's tile ---------- */

function RoleDemo() {
  return (
    <div className="w-full max-w-xs">
      <Select label="Role" name="role" options={ROLES} defaultValue="designer" />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a field recorder's settings, inputs and shared card ---------- */

const RATES: SelectOption[] = [
  { value: "44.1", label: "44.1 kHz" },
  { value: "48", label: "48 kHz" },
  { value: "96", label: "96 kHz" },
  { value: "192", label: "192 kHz" },
];

const INPUTS: SelectOption[] = [
  { value: "in-1", label: "Input 1" },
  { value: "in-2", label: "Input 2" },
  { value: "pair-1-2", label: "Inputs 1 and 2, stereo" },
];

const TAKE_SORTS: SelectOption[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A to Z" },
  { value: "longest", label: "Longest take" },
];

const EXPORT_TO: SelectOption[] = [
  { value: "card", label: "Card A" },
  { value: "phone", label: "Phone" },
  { value: "drive", label: "Studio drive" },
];

const FORMATS: SelectOption[] = [
  { value: "wav", label: "WAV, 24 bit" },
  { value: "bwf", label: "Broadcast WAV, with timecode" },
  { value: "flac", label: "FLAC" },
  { value: "mp3", label: "MP3, 320 kbps", disabled: true },
];

const CLOCKS: SelectOption[] = [
  { value: "internal", label: "Internal" },
  { value: "timecode", label: "Timecode in" },
];

const FOLDERS: SelectOption[] = [
  { value: "today", label: "Today" },
  { value: "scene-12", label: "Mossgrove Hotel, lobby, night ambience and room tone for scene 12 (second pass)" },
  { value: "archive", label: "Archive" },
];

const ACCESS: SelectOption[] = [
  { value: "listen", label: "Listen only" },
  { value: "tag", label: "Listen and tag" },
  { value: "export", label: "Edit and export" },
];

function RecorderSettingsDemo() {
  const [sent, setSent] = useState("");
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSent(`Saved at ${RATES.find((o) => o.value === data.get("rate"))?.label}.`);
  };
  return (
    <form onSubmit={send} className="grid w-full max-w-sm gap-6">
      <Select label="Sample rate" name="rate" options={RATES} defaultValue="48" />
      <TextField label="Recorder name" name="name" defaultValue="Mara’s FR-2" />
      <TextField label="File prefix" name="prefix" spellCheck={false} defaultValue="take_" />
      <div className="grid gap-3">
        <Button variant="primary" type="submit" className="w-full">
          Save settings
        </Button>
        <Status>{sent}</Status>
      </div>
    </form>
  );
}

function TakeListToolbarDemo() {
  const [sort, setSort] = useState("newest");
  const [input, setInput] = useState("pair-1-2");
  return (
    <div className="grid w-full max-w-xl grid-cols-[minmax(0,1fr)] gap-8">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Select aria-label="Sort takes by" options={TAKE_SORTS} value={sort} onValueChange={setSort} />
        </div>
        <Button>Export list</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Select aria-label="Input" options={INPUTS} value={input} onValueChange={setInput} />
        </div>
        <Button>Arm track</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-[1_1_8rem]">
          <Select aria-label="Export to" options={EXPORT_TO} defaultValue="card" />
        </div>
        <Button variant="primary">Export</Button>
      </div>
    </div>
  );
}

/** The note under a field that needs attention. Press draws the error line its text fields do. */
function DotError({ id, children }: { id: string; children: string }) {
  const press = useMaterial() === "press";
  /* status-ok: a field's validation note, in red where Input's is */
  return (
    <p id={id} className={"flex items-center gap-2 text-small " + (press ? "text-danger" : "text-fg in-[[data-material=rack]]:text-danger")}>
      {press ? (
        <>
          <XCircleIcon size={16} aria-hidden="true" className="shrink-0 text-danger-mark" />
          {children}
        </>
      ) : (
        <FieldErrorWords mark={<span aria-hidden="true" className="size-2 shrink-0 rounded-pill bg-danger-mark in-[[data-material=rack]]:hidden" />}>{children}</FieldErrorWords>
      )}
    </p>
  );
}

function RecorderStatesDemo() {
  const [format, setFormat] = useState("");
  const [error, setError] = useState<string | null>("Choose a format for the export.");
  return (
    <div className="grid w-full max-w-2xl gap-x-6 gap-y-8 sm:grid-cols-2">
      <Select label="Input" options={INPUTS} defaultValue="pair-1-2" />
      <div className="grid content-start gap-2">
        <Select
          label="File format"
          options={FORMATS}
          placeholder="Choose a format"
          value={format}
          aria-invalid={error != null}
          aria-describedby={error ? "format-note" : undefined}
          onValueChange={(next) => {
            setFormat(next);
            setError(null);
          }}
        />
        {error && (
          <DotError id="format-note">{error}</DotError>
        )}
      </div>
      <Select label="Clock" options={CLOCKS} defaultValue="timecode" disabled />
      <Select label="Folder" options={FOLDERS} defaultValue="scene-12" />
    </div>
  );
}

function ShareCardDemo() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [access, setAccess] = useState("listen");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setError("Enter a full address, like nina@studio.com.");
      e.currentTarget.querySelector("input")?.focus();
      return;
    }
    setOpen(false);
    setStatus(`Card A shared with ${email.trim()} (${ACCESS.find((a) => a.value === access)?.label}).`);
  };

  const change2Open = (next: boolean) => {
          if (next) {
            setEmail("");
            setAccess("listen");
            setError(null);
          }
          setOpen(next);
        };
  return (
    <div className="flex items-center gap-4">
      <Button onClick={() => change2Open(true)}>Share the card</Button>
      <Dialog
        open={open}
        onOpenChange={change2Open}
        title="Share the card"
        actions={<>
            <Button onClick={() => change2Open(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="share-card-form">
              Send invite
            </Button>
          </>}
      >
        They get an email with a link to every take on card A.
        <form id="share-card-form" onSubmit={submit} noValidate className="grid gap-6">
          <TextField
            label="Email"
            type="email"
            autoComplete="off"
            placeholder="nina@studio.com"
            value={email}
            error={error}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error && EMAIL.test(e.target.value.trim())) setError(null);
            }}
          />
          <Select label="Access" options={ACCESS} value={access} onValueChange={setAccess} />
        </form>
      </Dialog>
      <Status>{status}</Status>
    </div>
  );
}

function InputPhoneDemo() {
  const [input, setInput] = useState("pair-1-2");
  return (
    <DeviceProvider mode="phone">
      <div className="w-full max-w-sm">
        <Select
          label="Input"
          name="input"
          options={INPUTS}
          value={input}
          onValueChange={setInput}
        />
      </div>
    </DeviceProvider>
  );
}

function SampleRateDemo() {
  return (
    <div className="w-full max-w-xs">
      <Select label="Sample rate" name="rate" options={RATES} defaultValue="48" />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): how often the letter goes out ---------- */

const EVERY: SelectOption[] = [
  { value: "week", label: "Every week" },
  { value: "two-weeks", label: "Every two weeks" },
  { value: "month", label: "Every month" },
  { value: "post", label: "When I post", description: "The day a letter goes live" },
];

function LetterFormDemo() {
  const [sent, setSent] = useState("");
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSent(`Saved. The letter goes: ${EVERY.find((o) => o.value === data.get("every"))?.label}.`);
  };
  return (
    <form onSubmit={send} className="grid w-full max-w-sm gap-6">
      <Select label="Send the letter" name="every" options={EVERY} defaultValue="week" />
      <TextField label="From" name="from" defaultValue="Your name" />
      <TextField label="Replies go to" name="reply" type="email" autoComplete="email" defaultValue="hello@example.com" />
      <div className="grid gap-3">
        <Button variant="primary" type="submit" className="w-full">
          Save letter
        </Button>
        <Status>{sent}</Status>
      </div>
    </form>
  );
}

function LetterDemo() {
  return (
    <div className="w-full max-w-xs">
      <Select label="Send the letter" name="every" options={EVERY} defaultValue="week" />
    </div>
  );
}

/* ---------- Heat's own (proposals/heat.md): event circuit and tune preset picker ---------- */

const HEAT_TRACKS: SelectOption[] = [
  { value: "camden", label: "Camden Beach sprint" },
  { value: "rosewood", label: "Rosewood circuit" },
  { value: "rockport", label: "Rockport tollbooth" },
  { value: "downtown", label: "Downtown loop" },
];

function RaceEventFormDemo() {
  const [sent, setSent] = useState("");
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSent(`Locked the grid for ${HEAT_TRACKS.find((o) => o.value === data.get("track"))?.label}.`);
  };
  return (
    <form onSubmit={send} className="grid w-full max-w-sm gap-6">
      <Select label="Event track" name="track" options={HEAT_TRACKS} defaultValue="camden" />
      <TextField label="Driver handle" name="driver" defaultValue="Rin Vale" />
      <TextField label="Vehicle" name="vehicle" defaultValue="Skyline GT-R · Blacklist #4" />
      <div className="grid gap-3">
        <Button variant="primary" type="submit" className="w-full">
          Enter event
        </Button>
        <Status>{sent}</Status>
      </div>
    </form>
  );
}

function TrackDemo() {
  return (
    <div className="w-full max-w-xs">
      <Select label="Event track" options={HEAT_TRACKS} defaultValue="camden" />
    </div>
  );
}

/* ---------- Press's own (plans/024, Press): primary deploy region ---------- */

const PRESS_REGIONS = [
  { value: "fra1", label: "Frankfurt · fra1", detail: "18 ms median" },
  { value: "iad1", label: "Washington · iad1", detail: "31 ms median" },
  { value: "hnd1", label: "Tokyo · hnd1", detail: "44 ms median" },
  { value: "sfo1", label: "San Francisco · sfo1", detail: "39 ms median" },
];

function RegionDemo() {
  return (
    <div className="w-full max-w-xs">
      <Select label="Primary region" options={PRESS_REGIONS} defaultValue="fra1" />
    </div>
  );
}

function DeployRegionFormDemo() {
  const [region, setRegion] = useState("fra1");
  const [saved, setSaved] = useState("Serving harbor-web from Frankfurt (fra1).");

  return (
    <form
      className="grid w-full max-w-md gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const found = PRESS_REGIONS.find((r) => r.value === region);
        setSaved(`Saved primary region: ${found?.label ?? region}.`);
      }}
    >
      <Select
        label="Primary region"
        name="region"
        options={PRESS_REGIONS}
        value={region}
        onValueChange={setRegion}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary">
          Save region
        </Button>
        <p role="status" className="text-small text-fg-subtle">
          {saved}
        </p>
      </div>
    </form>
  );
}

export default function SelectPage() {
  return (
    <Page meta={meta} docs={docs} tile={<RoleDemo />} tileByWorld={{ press: <RegionDemo />, device: <SampleRateDemo />, flat: <LetterDemo />, heat: <TrackDemo /> }}>
      <Stage
        title="A role"
        tier="responsive"
        size="lg"
        code="RoleDemo"
        byWorld={{
          press: {
            demo: <RegionDemo />,
            title: "Primary region",
            code: "RegionDemo",
            caption:
              "Select a deploy region for harbor-web. Because you press a select rather than type into it, its trigger stands raised like a white key while the list opens as a floating glass sheet.",
          },
          flat: {
            demo: <LetterDemo />,
            title: "How often the letter goes out",
            code: "LetterDemo",
            caption:
              "A white pill on the grey ground, its label above. Click it, or press Space, and the list grows out of the trigger and slides a quarter of the travel token from the side it opens on, on the responsive tier. The check marks Every week.",
          },
          device: {
            demo: <SampleRateDemo />,
            title: "A sample rate",
            code: "SampleRateDemo",
            caption:
              "Its label is engraved above and the value sits plain in one well, with two small keys at its end that step the rate without opening the list. Press the readout, or press Space, and the list switches on where it stands, a plate of rows in the mono. The chosen row has a lamp lit at its start, and the row under the keyboard sits on the one blue.",
          },
          heat: {
            demo: <TrackDemo />,
            title: "Event track",
            code: "TrackDemo",
            caption:
              "Under Heat, the trigger is a flat square key that opens a hazard-striped black dropdown slab where the highlighted circuit snaps into four 8px amber corner brackets.",
          },
        }}
        caption="The label sits above, at the inputs' height. You type into an input, so it is cut into the page; you press the select, so it is raised, like a button. Click it, or press Space, and the list grows out of the trigger and slides a quarter of the travel token from the side it opens on, on the responsive tier. The check marks Designer."
      >
        <RoleDemo />
      </Stage>

      <Stage
        title="In a form"
        tier="responsive"
        size="lg"
        code="AccountFormDemo"
        byWorld={{
          press: { demo: <DeployRegionFormDemo />, code: "DeployRegionFormDemo" },
          flat: { demo: <LetterFormDemo />, code: "LetterFormDemo" },
          device: { demo: <RecorderSettingsDemo />, code: "RecorderSettingsDemo" },
          heat: { demo: <RaceEventFormDemo />, code: "RaceEventFormDemo" },
        }}
        caption="The select sits in a form like any other field, and sends its value through the field's name."
      >
        <AccountFormDemo />
      </Stage>

      <Stage
        title="Beside a button"
        tier="responsive"
        caption="A select is one height, the same as a button, so the two sit flush in a toolbar or a row. Leave the label off the screen and a screen reader still hears its name. The list is at least as wide as the trigger, and one highlight glides between the rows."
        code="ToolbarDemo"
        byWorld={{
          device: {
            demo: <TakeListToolbarDemo />,
            code: "TakeListToolbarDemo",
            caption:
              "A select is one height, the same as a key, so the two sit flush over the list of takes. The list is at least as wide as the readout.",
          },
        }}
      >
        <ToolbarDemo />
      </Stage>

      <Stage
        title="Error, disabled and long values"
        tier="instant"
        caption="Focus draws the 2px focus ring around the block, as on a button. An error draws a danger edge inside it and the block keeps its cast. The error is text you draw under the field and say how to fix it. Pick a region and it clears. The disabled select lies flat, muted and skipped by Tab, and a long value ends in an ellipsis. The up and down mark never turns."
        code="StatesDemo"
        byWorld={{
          device: {
            demo: <RecorderStatesDemo />,
            code: "RecorderStatesDemo",
            caption:
              "Focus draws the 2px focus ring around the well. An error rings it in red, and the words under it say how to fix it; pick a format and it clears. MP3 needs a firmware update, so its row is disabled and the arrows skip it. The clock is set by the timecode box, so its select lies flat, muted and skipped by Tab, and a long folder name ends in an ellipsis.",
          },
        }}
      >
        <StatesDemo />
      </Stage>

      <Stage
        title="Inside a dialog"
        tier="responsive"
        code="InviteDemo"
        byWorld={{ device: { demo: <ShareCardDemo />, code: "ShareCardDemo" } }}
        caption="Glass never sits on glass. The dialog is glass, so the list opens solid: surface 2 with the float shadow. It finds that out from its trigger when it opens. Esc closes only the list, and a second Esc closes the dialog. The dialog's fields are medium."
      >
        <InviteDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="responsive"
        code="PhoneDemo"
        byWorld={{ device: { demo: <InputPhoneDemo />, code: "InputPhoneDemo" } }}
        caption="On a phone the list stays anchored, as a dropdown menu does. The trigger is full width, so the list is too, and its rows are already 44px. It is not a sheet, so nothing else has to be learned. A tap opens it without picking the row under the finger, and a pressed row fills."
      >
        <PhoneDemo />
      </Stage>

    </Page>
  );
}
