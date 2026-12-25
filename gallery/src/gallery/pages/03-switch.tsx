import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { Checkbox } from "@/components/checkbox";
import { Switch } from "@/components/switch";
import { useMotionDial } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta, type PageStudy } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "switch",
  title: "Switch",
  lede: "A setting that is on or off, with the word to say which.",
  ledeByWorld: {
    heat: "Off and On as two square cells, the live one in brackets.",
    device: "A toggle key that flips in a well, its word on the body beside it.",
    rack: "A key that reads On or Off, lit when on.",
    press: "A block thrown along a tray, uncovering On or Off.",
    flat: "A setting that is on or off: a pill you can tap, drag or flick.",
  },
  order: 3.02,
  group: "Selection",
  verbs: ["press"],
  summary:
    "An on or off setting you can feel. Click, tap or drag it, and it says On or Off in a word as well as by where it stands. The setting's name is the loud thing, and the switch sits at the end of its row.",
  summaryByWorld: {
    flat: "An on or off setting in a list, its label saying what it does and its description what that means. The switch is a pill, an outline when off and the ink when on, with a circle you can tap, drag or flick over its centre: under a finger it lags toward the middle, snaps through and lands while you still hold it. Where the circle stands and whether the pill is filled say the state, never colour alone. The name is the loud thing, in ink, and the switch sits at the end of its row.",
    heat: "An on or off setting as two flat square cells in a black slab, Off and On, the live one filled and framed by four corner brackets: ink brackets for Off, amber for On. Click, tap or drag it, and it cuts to the other side at once. The name is the loud thing, and the switch sits at the end of its row.",
    device: "An on or off setting you can feel: a toggle key in a well that flips with a detent, and its word on the body beside it, with a lamp that lights when on. Press it and the key sinks its 2px; click, tap or drag it across. The name is the loud thing, and the switch sits at the end of its row.",
    rack: "An on or off setting as a toggle key, its word on its face. Off is a key in the panel's grey; on, it lights yellow. Click or tap it, or drag across it and it flips by the side you end on. The key never moves or changes width. The name is the loud thing, and the switch sits at the end of its row.",
    press: "An on or off setting you can feel. A raised block rides a sunken tray with On and Off set in its floor, and the block's travel uncovers the one that is true. Press it and it presses down; click, tap or drag it across. The block crosses on the responsive tier, and the tray never moves. The name is the loud thing, and the switch sits at the end of its row.",
  },
  fun: "Flip a switch: the block springs across and meets the far wall with a little life.",
  tiers: ["responsive", "instant"],
  mechanism:
    "Press the row and the block presses down, its cast tightening at once. A click, a tap or Space sends it across the tray on the responsive tier, 200ms with no bounce. Or take the block and drag it: it follows the finger one to one and lands on the nearer side. Its fill and cast change on the instant tier, 100ms, and the tray never moves. Under Press the block is weight: it presses down and is thrown along the tray, uncovering the word set in the floor. Under Depth it is a small ink pill with a canvas knob when on and an outline when off, the word in type beside it. Under Device it is a toggle key: it sinks its 2px under the finger and flips across its well in three steps with a detent, and its word stands beside it with a lamp. Reduced motion drops the crossing.",
  movesByWorld: {
    heat: "A click, a tap or Space cuts the fill and the brackets to the other cell at once, on the frame, and nothing slides or sinks. A drag across it lands on the side it ends on, as in every world. Reduced motion changes nothing, since the cut is already instant.",
    press: "Press the row and the block presses down, its cast tightening at once. A click, a tap or Space throws it along the tray on the responsive tier, 200ms with no bounce, uncovering the word set in the floor. Or take the block and drag it: it follows the finger one to one and lands on the nearer side. Its fill and cast change on the instant tier, 100ms, and the tray never moves. Reduced motion drops the crossing.",
    device: "Press and the key sinks the whole 2px into its well. A click, a tap or Space flips it across in three even steps on the instant tier, 100ms, a detent and never a spring, and with sound on it clicks. Or take the key and drag it: it follows the finger one to one and lands on the nearer side. The word changes on the body and the lamp lights when on. Reduced motion flips it at once.",
    rack: "A press darkens the key's outline and fill on the frame, and the key stays where it is. A click, a tap or Space flips it: the word and the fill change at once on the instant tier, and nothing slides across. A drag over it flips it by the side it ends on. Reduced motion changes nothing, since nothing travels.",
    flat: "A click, a tap, Space or Enter throws the circle over on an over-centre spring: it speeds up through the middle and lands against its stop, and the ink grows behind it as it goes on, or drains back to the outline as it goes off. Take the circle and drag it, and it lags toward the middle, snaps through and changes the switch while you still hold it; let go short and it falls back, unless you flicked it, and the flick carries it over. Only transforms and the ink's opacity move, and nothing sinks or casts. Reduced motion puts it on its side at once.",
  },
};

export const docs: PageDocs = {
  components: ["switch"],
  exports: ["Switch"],
  usage: `import { Switch } from "@/components/switch";

<Switch label="Email me when a build finishes" defaultChecked />

// One grey line, only when it changes what the switch means.
<Switch
  label="Preview deploys for every branch"
  description="Each pushed branch gets its own link."
  checked={previews}
  onCheckedChange={setPreviews}
/>

// A disabled switch says why, in its description.
<Switch disabled label="Password protection" description="Part of the Studio plan." />

// In a form, name sends "on" while the switch is on and nothing while it is off.
<form onSubmit={save}>
  <Switch name="digest" label="Weekly digest" />
</form>`,
  use: [
    "A setting that is on or off and takes effect as a setting: an email when a build finishes, preview deploys, a weekly digest.",
    "A settings list. The name comes first and the switch sits at the end of the row, so the switches line up in one column.",
    "A description only when it changes what the switch means, such as what a setting does while it is on.",
    "A switch that cannot be changed. Set disabled and say why in the description, so the row is never faded with no reason.",
    "A form field that is either sent or not. A form gets the value (\"on\" unless you set value) while the switch is on, and nothing while it is off.",
  ],
  skip: [
    "A choice that can be wrong, such as accepting terms or confirming a launch. Use Checkbox. A switch has no error state.",
    "Picking one of several options. Use Segmented for two to five short options, or a RadioGroup when each needs a description.",
    "An action, such as Publish. Use Button.",
    "A choice that waits for a Save button. A switch looks like it applies at once, so use Checkbox there.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the switch. A disabled switch is skipped."],
    [["Space"], "Toggles the focused switch."],
    [["Enter"], "Also toggles it, because the switch is a button. In a form it does not submit."],
    [["Drag"], "Takes the block across. It follows the finger, says the side it is over, and lands on the nearer side when let go."],
  ],
  a11y: [
    "The switch is a <button> with role=\"switch\" and aria-checked, from Radix. A screen reader says the label, then switch, then on or off.",
    "The label is a real <label for> stretched over the whole row, so a click or tap anywhere in it toggles the switch. The accessible name is only the label text, and the description is linked with aria-describedby.",
    "On and off differ in the block's position and the word it uncovers, so color is never the only signal. The word is hidden from screen readers, which hear on or off from aria-checked instead, and it reaches 4.5:1 in both themes.",
    "In a form, Radix adds a hidden checkbox that carries the name and value. It is hidden from screen readers, so the setting is not read twice.",
    "A switch changes at once, and nothing tells a screen reader that it saved. If the change is saved, confirm it somewhere, such as a status line or a toast.",
    "Every row is 44px tall at least. A sideways drag that starts on the switch flips it; a vertical one still scrolls the page.",
    "Dragging is never the only way: a click, a tap, Space or Enter does the same, and a screen reader's activate flips it.",
    "Keyboard focus draws a 2px outline at a 2px offset around the switch. Mouse and touch presses do not show it.",
    "In forced colors mode the switch keeps real borders and the on state uses the system highlight.",
    "A disabled switch is muted, skipped by Tab, left out of a form, and exempt from contrast rules. Its description says why it is disabled.",
  ],
};

function ReplayFlip({ label = "Email me about new deploys" }: { label?: string }) {
  const { reduced } = useMotionDial();
  const [on, setOn] = useState(reduced);
  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setOn(true), 300);
    return () => clearTimeout(t);
  }, [reduced]);
  return <Switch label={label} checked={on} onCheckedChange={setOn} />;
}

/* Under Device the study speaks the recorder, as its lead stage does (RecordingSettingsDemo). */
const SAFETY = "Record a safety track at −12 dB";

export const study: PageStudy = {
  object: <Switch label="Email me about new deploys" defaultChecked />,
  parts: [
    { name: "The tray", selector: "[role=switch]" },
    { name: "The block", selector: "[role=switch] [data-state]" },
    { name: "The word", selector: "[role=switch] span[aria-hidden]:not(:empty)" },
    { name: "The label", selector: "label" },
  ],
  partsByWorld: {
    heat: [
      { name: "The cells", selector: "[role=switch]" },
      { name: "The words", selector: "[role=switch] span[aria-hidden]:not(:empty)" },
      { name: "The label", selector: "label" },
    ],
    device: [
      { name: "The well", selector: "[data-part=well]" },
      { name: "The key", selector: "[data-part=key]" },
      { name: "The word", selector: "[role=switch] > span:last-of-type" },
      { name: "The lamp", selector: "[data-part=light]" },
      { name: "The label", selector: "label" },
    ],
    rack: [
      { name: "The key", selector: "[role=switch]" },
      { name: "The word", selector: "[role=switch] span[aria-hidden]:not(:empty)" },
      { name: "The label", selector: "label" },
    ],
    flat: [
      { name: "The pill", selector: "[role=switch]" },
      { name: "The circle", selector: "[role=switch] [data-state]" },
      { name: "The label", selector: "label" },
    ],
  },
  states: {
    default: <Switch label="Email me about new deploys" defaultChecked />,
    disabled: <Switch label="Email me about new deploys" defaultChecked disabled description="Your workspace admin turned this off." />,
  },
  replay: {
    label: "Replay the flip",
    caption: "Watch it go from Off to On, and the word change with it.",
    run: () => <ReplayFlip />,
  },
  byWorld: {
    device: {
      object: <Switch label={SAFETY} defaultChecked />,
      states: {
        default: <Switch label={SAFETY} defaultChecked />,
        disabled: <Switch label={SAFETY} defaultChecked disabled description="Set by the scene." />,
      },
      replay: {
        label: "Replay the flip",
        caption: "Watch the key cross its well in three steps, the lamp light, and the word beside it turn to On.",
        run: () => <ReplayFlip label={SAFETY} />,
      },
    },
  },
};


function SettingsListDemo() {
  const [saved, setSaved] = useState("");
  const note = (setting: string) => (on: boolean) => setSaved(`Saved. ${setting} is ${on ? "on" : "off"}.`);

  return (
    <div className="grid w-full max-w-lg gap-3">
      <p className="text-small font-title text-fg">Notifications for matterui.dev</p>
      <ul className="divide-y divide-line border-y border-line">
        <li>
          <Switch label="Email me when a build finishes" defaultChecked onCheckedChange={note("Build email")} />
        </li>
        <li>
          <Switch label="Weekly digest" onCheckedChange={note("The weekly digest")} />
        </li>
        <li>
          <Switch
            label="Preview deploys for every branch"
            description="Each pushed branch gets its own link, so a client can review it before it merges."
            defaultChecked
            onCheckedChange={note("Preview deploys")}
          />
        </li>
      </ul>
      <p role="status" className="min-h-5 text-small text-fg-subtle">
        {saved}
      </p>
    </div>
  );
}

function DigestFormDemo() {
  const [result, setResult] = useState("");

  return (
    <form
      className="grid w-full max-w-sm gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const sent = [data.has("digest") && "the weekly digest", data.has("approved") && "the approval"].filter(Boolean);
        setResult(sent.length ? `Saved with ${sent.join(" and ")}.` : "Saved with both off.");
      }}
    >
      <div className="grid justify-items-start">
        <Switch name="digest" label="Weekly digest" description="A Monday email with visits and deploys for Kiln." />
        <Checkbox name="approved" label="Halden Studio approved the launch" />
      </div>
      <div className="grid gap-3">
        <Button type="submit" variant="primary" className="w-full">
          Save
        </Button>
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {result}
        </p>
      </div>
    </form>
  );
}

function LiveDemo() {
  const [live, setLive] = useState(true);

  return (
    <div className="grid w-full max-w-sm gap-3">
      <Switch
        label="Kiln is live"
        description={live ? "Anyone with the link can see kiln.studio." : "Only the team can see kiln.studio."}
        checked={live}
        onCheckedChange={setLive}
      />
    </div>
  );
}

function DisabledDemo() {
  return (
    <div className="grid w-full max-w-xl gap-x-12 gap-y-6 sm:grid-cols-2">
      <div className="grid content-start gap-2">
        <p className="text-small text-fg-subtle">Off and disabled</p>
        <Switch disabled label="Password protection" description="Part of the Studio plan." />
      </div>
      <div className="grid content-start gap-2">
        <p className="text-small text-fg-subtle">On and disabled</p>
        <Switch disabled defaultChecked label="Remove the Framer badge" description="Set by the Studio plan." />
      </div>
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a field recorder's settings ---------- */

function RecordingSettingsDemo() {
  const [saved, setSaved] = useState("");
  const note = (setting: string) => (on: boolean) => setSaved(`Saved. ${setting} is ${on ? "on" : "off"}.`);

  return (
    <div className="grid w-full max-w-lg gap-3">
      <p className="text-small font-title text-fg">Recording</p>
      <ul className="divide-y divide-line border-y border-line">
        <li>
          <Switch label="Record a safety track at −12 dB" defaultChecked onCheckedChange={note("The safety track")} />
        </li>
        <li>
          <Switch label="Split takes at 4 GB" onCheckedChange={note("Splitting")} />
        </li>
        <li>
          <Switch
            label="Pre-roll"
            description="Keeps the 2 s before you press REC, so a first word is never lost."
            defaultChecked
            onCheckedChange={note("Pre-roll")}
          />
        </li>
      </ul>
      <p role="status" className="min-h-5 text-small text-fg-subtle">
        {saved}
      </p>
    </div>
  );
}

function PhantomFormDemo() {
  const [result, setResult] = useState("");

  return (
    <form
      className="grid w-full max-w-sm gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const sent = [data.has("phantom") && "phantom power", data.has("checked") && "the 48 V check"].filter(Boolean);
        setResult(sent.length ? `Saved with ${sent.join(" and ")}.` : "Saved with both off.");
      }}
    >
      <div className="grid justify-items-start">
        <Switch name="phantom" label="Phantom power" description="48 V on inputs 1 and 2, for condenser mics." />
        <Checkbox name="checked" label="The mics on inputs 1 and 2 take 48 V" />
      </div>
      <div className="grid gap-3">
        <Button type="submit" variant="primary" className="w-full">
          Save
        </Button>
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {result}
        </p>
      </div>
    </form>
  );
}

function ArmDemo() {
  const [armed, setArmed] = useState(true);

  return (
    <div className="grid w-full max-w-sm gap-3">
      <Switch
        label="Input 1 armed"
        description={armed ? "The next take records input 1." : "Input 1 is monitored, not recorded."}
        checked={armed}
        onCheckedChange={setArmed}
      />
    </div>
  );
}

function RecorderLockedDemo() {
  return (
    <div className="grid w-full max-w-xl gap-x-12 gap-y-6 sm:grid-cols-2">
      <div className="grid content-start gap-2">
        <p className="text-small text-fg-subtle">Off and disabled</p>
        <Switch disabled label="Wi-Fi transfer" description="Needs firmware 2.1." />
      </div>
      <div className="grid content-start gap-2">
        <p className="text-small text-fg-subtle">On and disabled</p>
        <Switch disabled defaultChecked label="Limiter on input 1" description="Set by the scene." />
      </div>
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a small site and its letter ---------- */

const LETTER_SETTINGS = [
  { key: "welcome", label: "Welcome letter", on: "Sent to every new reader", off: "New readers get nothing yet", start: true },
  { key: "replies", label: "Reply emails", on: "You hear when a reader replies", off: "Replies wait in your inbox", start: true },
  { key: "count", label: "Reader count", on: "Shown on your site", off: "Kept to yourself", start: false },
] as const;

/** On Flat's wall, one row changes its mind every so often until a hand arrives, and four steps come back to the start. */
const LETTER_RUN = [
  ["count", true],
  ["replies", false],
  ["count", false],
  ["replies", true],
] as const;

/** A newsletter's settings on one paper: each row says what it does, and its line says what that means now. */
function LetterSettingsDemo() {
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(LETTER_SETTINGS.map((s) => [s.key, s.start])));
  const count = LETTER_SETTINGS.filter((s) => on[s.key]).length;
  const run = useSelfRun((n) => {
    const [key, next] = LETTER_RUN[n % LETTER_RUN.length];
    setOn((was) => ({ ...was, [key]: next }));
  }, { every: 1900 });

  return (
    <div ref={run.ref} className="matter-paper grid w-full max-w-sm gap-2 rounded-surface bg-surface-1 px-5 pt-5 pb-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 id="letter-settings" aria-label="Newsletter" className="text-display text-fg">
          News&shy;letter
        </h3>
        <p className="text-small text-fg-subtle tabular-nums">
          {count} of {LETTER_SETTINGS.length} on
        </p>
      </div>
      <ul aria-labelledby="letter-settings" className="grid">
        {LETTER_SETTINGS.map((s) => (
          <li key={s.key}>
            <Switch
              label={s.label}
              description={on[s.key] ? s.on : s.off}
              checked={on[s.key]}
              onCheckedChange={(next) => setOn((was) => ({ ...was, [s.key]: next }))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function SubscribeFormDemo() {
  const [result, setResult] = useState("");

  return (
    <form
      className="grid w-full max-w-sm gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const sent = [data.has("letter") && "the weekly letter", data.has("agreed") && "your consent"].filter(Boolean);
        setResult(sent.length ? `Saved with ${sent.join(" and ")}.` : "Saved with both off.");
      }}
    >
      <div className="grid justify-items-start">
        <Switch name="letter" label="The weekly letter" description="One email on Friday morning with the week's posts." />
        <Checkbox name="agreed" label="I agree to get the letter by email" />
      </div>
      <div className="grid gap-3">
        <Button type="submit" variant="primary" className="w-full">
          Save
        </Button>
        <p role="status" className="min-h-5 text-small text-fg-subtle">
          {result}
        </p>
      </div>
    </form>
  );
}

function SiteLiveDemo() {
  const [live, setLive] = useState(true);

  return (
    <div className="grid w-full max-w-sm gap-3">
      <Switch
        label="Your site is public"
        description={live ? "Anyone can read it." : "Only you can see it."}
        checked={live}
        onCheckedChange={setLive}
      />
    </div>
  );
}

function SiteLockedDemo() {
  return (
    <div className="grid w-full max-w-xl gap-x-12 gap-y-6 sm:grid-cols-2">
      <div className="grid content-start gap-2">
        <p className="text-small text-fg-subtle">Off and disabled</p>
        <Switch disabled label="Paid posts" description="Comes with a paid plan." />
      </div>
      <div className="grid content-start gap-2">
        <p className="text-small text-fg-subtle">On and disabled</p>
        <Switch disabled defaultChecked label="Unsubscribe link" description="Every letter carries one." />
      </div>
    </div>
  );
}

/* ---------- Rack's own (proposals/rack.md): transport & track routing switches ---------- */

function SessionSwitchesDemo() {
  const [saved, setSaved] = useState("");
  const note = (setting: string) => (on: boolean) => setSaved(`${setting} ${on ? "on" : "off"}.`);

  return (
    <div className="grid w-full max-w-lg gap-3">
      <p className="text-small font-title text-fg">Session transport</p>
      <ul className="divide-y divide-line border-y border-line">
        <li>
          <Switch label="Metronome click" defaultChecked onCheckedChange={note("Metronome")} />
        </li>
        <li>
          <Switch label="Loop brace (Bars 25–33)" defaultChecked onCheckedChange={note("Loop brace")} />
        </li>
        <li>
          <Switch
            label="Overdub MIDI"
            description="Layers new notes onto the active clip without erasing previous takes."
            onCheckedChange={note("MIDI overdub")}
          />
        </li>
      </ul>
      <p role="status" className="min-h-5 text-small text-fg-subtle">
        {saved}
      </p>
    </div>
  );
}

function TrackArmDemo() {
  const [armed, setArmed] = useState(true);

  return (
    <div className="grid w-full max-w-sm gap-3">
      <Switch
        label="Device active · Dub Echo"
        description={armed ? "Processing Return A in real time." : "Bypassed; signal passes dry."}
        checked={armed}
        onCheckedChange={setArmed}
      />
    </div>
  );
}

/* ---------- Press's own (plans/024, Press): deploy settings ---------- */

function DeploySettingsDemo() {
  const [autoDeploy, setAutoDeploy] = useState(true);
  const [previews, setPreviews] = useState(true);
  const [purge, setPurge] = useState(false);

  return (
    <div className="grid w-full max-w-md gap-4">
      <Switch
        label="Auto-deploy main"
        description="Build and promote every commit pushed to harbor-web main."
        checked={autoDeploy}
        onCheckedChange={setAutoDeploy}
      />
      <Switch
        label="Preview URLs"
        description="Spin up an isolated fra1 preview for each open pull request."
        checked={previews}
        onCheckedChange={setPreviews}
      />
      <Switch
        label="Purge edge cache on release"
        description="Invalidate static assets across every edge region after promote."
        checked={purge}
        onCheckedChange={setPurge}
      />
    </div>
  );
}

export default function SwitchPage() {
  return (
    <Page meta={meta} docs={docs} study={study}>
      <Stage
        title="Settings list"
        tier="responsive"
        caption="Click anywhere on a row, press Space on the switch, or take a block and drag it across. Pressing presses the block down, and it crosses on the responsive tier. The switches sit at the row's end, so they line up in one column."
        code="SettingsListDemo"
        byWorld={{
          press: {
            demo: <DeploySettingsDemo />,
            title: "Deploy settings",
            code: "DeploySettingsDemo",
            caption:
              "Project settings for harbor-web. Each switch is a raised block crossing a recessed tray — one in each row.",
          },
          flat: {
            demo: <LetterSettingsDemo />,
            title: "Letter settings",
            code: "LetterSettingsDemo",
            caption:
              "A newsletter's settings on one paper. Tap anywhere on a row or press Space, and the circle is thrown over its centre; or take it and drag it, and it snaps through under your finger, or flick it and let go. Off is an outline, on is the ink, and each row's line says what the setting means now. The switches sit at the row's end, so they line up in one column.",
          },
          device: {
            demo: <RecordingSettingsDemo />,
            title: "Recording settings",
            code: "RecordingSettingsDemo",
            caption:
              "Press anywhere on a row, press Space on the switch, or take the cap and drag it across. It snaps through where it stands, and a switch that is on lights its lamp. The switches sit at the row's end, so they line up in one column.",
          },
          rack: {
            demo: <SessionSwitchesDemo />,
            title: "Session transport",
            code: "SessionSwitchesDemo",
            caption:
              "Under Rack, Switch is a compact flat toggle key that cuts on and off in place on the frame — Metronome, Loop brace, and MIDI overdub.",
          },
        }}
      >
        <SettingsListDemo />
      </Stage>

      <Stage
        title="In a short form"
        tier="responsive"
        caption="Press Save: the form sends the switch only while it is on. The checkbox is for the consent, because that choice can be wrong."
        code="DigestFormDemo"
        byWorld={{
          flat: {
            demo: <SubscribeFormDemo />,
            code: "SubscribeFormDemo",
            caption:
              "Press Save: a form sends the switch as letter=on while it is on and sends nothing while it is off. The checkbox is for the consent, because that choice can be wrong.",
          },
          device: {
            demo: <PhantomFormDemo />,
            code: "PhantomFormDemo",
            caption:
              "Press Save: a form sends the switch as phantom=on while it is on and sends nothing while it is off. The checkbox is for the check, because that choice can be wrong: 48 V can harm a mic that does not take it.",
          },
        }}
      >
        <DigestFormDemo />
      </Stage>

      <Stage
        title="A line that follows the switch"
        tier="responsive"
        caption="The description earns its place when it changes what the switch means. Turn it off and the line says what that does now."
        code="LiveDemo"
        byWorld={{
          flat: { demo: <SiteLiveDemo />, code: "SiteLiveDemo" },
          device: {
            demo: <ArmDemo />,
            title: "Armed",
            code: "ArmDemo",
            caption: "A line that says what armed means now. On Device its lamp lights orange when it is on: a hand set it.",
          },
          rack: {
            demo: <TrackArmDemo />,
            title: "Device active",
            code: "TrackArmDemo",
            caption: "Under Rack, a switch that is on lights in Live's warm yellow (--accent) inside its crisp 1px key outline.",
          },
        }}
      >
        <LiveDemo />
      </Stage>

      <Stage
        title="Disabled"
        tier="instant"
        caption="A disabled switch is muted, skipped by Tab and left out of a form, and its description says why. The tray goes flat to surface-2 with a hairline, and the block lies flat in it with no cast. The block stays on its side and uncovers its word, so the state still reads."
        code="DisabledDemo"
        byWorld={{
          flat: {
            demo: <SiteLockedDemo />,
            code: "SiteLockedDemo",
            caption: "A disabled switch is muted, skipped by Tab and left out of a form, and its description says why. The pill and its circle fade back, and the circle stays on its side, so the state still reads.",
          },
          device: { demo: <RecorderLockedDemo />, code: "RecorderLockedDemo" },
        }}
      >
        <DisabledDemo />
      </Stage>

      <TryIt of="Switch" component={Switch} props={{ label: "Email me when a build finishes", description: "One email per build, never a digest.", defaultChecked: true }} />
    </Page>
  );
}
