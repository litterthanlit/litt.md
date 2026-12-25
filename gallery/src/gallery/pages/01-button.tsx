import { useEffect, useState } from "react";
import { Button, CopyButton } from "@/components/button";
import { ArrowUpRightIcon, CopyIcon, MoreIcon, PlusIcon, SettingsIcon, TrashIcon } from "@/components/icons";
import { motion } from "motion/react";
import { Avatar, AvatarGroup } from "@/components/avatar";
import { useMotionDial, useTransition } from "@/motion";
import { useSelfRun } from "../self-run";
import { Page, Stage, TryIt, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "button",
  title: "Button",
  lede: "The action, answered without moving its box.",
  ledeByWorld: { flat: "Press Subscribe to join the mailing list. Press again to leave.", matte: "A raised key whose shadow closes under the hand.", heat: "A square key whose corner brackets snap on under the hand." },
  order: 1.01, group: "Actions",
  verbs: ["press"],
  summary: "Roomy, with the label at the title weight. Primary is the view's one strong fill, secondary and ghost are quieter, and danger says the loss in red words. Hover changes the fill on the instant tier, and a press answers under the hand without the button ever changing its size.",
  summaryByWorld: {
    press: "Roomy and slightly rounded, with the label at the title weight. Under Press, secondary is a block raised once by its cast, with no outline, and danger is the same block with red words. Hover changes the fill on the instant tier, a press sends the key down, and a key that is working stays down until the work ends, so the button answers without ever changing its size.",
    heat: "A square key with the label at the title weight. Primary is the one accent fill; secondary is a flat cell in a 1px line, and danger the same cell with red words. Hover steps the fill and four corner brackets snap on, on the instant tier, and a press draws the key in a touch on the frame, so the button answers without ever changing its size.",
  },
  fun: "Press and let go: the button goes deeper and springs back with a little life.",
  tiers: ["instant"],
  mechanism:
    "Hover swaps the fill on the instant tier, 100ms. A press sinks the block half a pixel and tightens its cast at once, with no fade, so the hand feels it land. The box never changes size. While pending, Press's key stays down until the work ends, and in other worlds a spinner takes the key hint's place, or the words' when there is none. Reduced motion sets the sink to 0 and the fill still answers. Each world has its own body, so the hand feels each differently. In Press the hand meets a block standing on the surface: its cast tightens and the label drops half a pixel. In Depth the pill gives to 94% under the hand and springs home, the rim of a primary or secondary pill catches the light as your pointer comes near, and a ghost is words alone. In Device the hand meets a key: the face sinks the whole 2px onto its skirt, which is the travel of a real key, and a ghost button sinks into a well.",
  movesByWorld: {
    press: "Hover swaps the fill on the instant tier, 100ms. The hand meets a key standing on the surface: a press sends it down its whole wall at once, with no fade, and it rises slowly. While pending the key stays down, with no spinner and the same words, and rises when the work ends. Forced colors can't draw a sunk key, so there a spinner shows. Reduced motion takes the held look at once, with no travel.",
    device: "Hover lightens the key on the instant tier. A press sinks the face and its label the whole 2px onto the skirt, the travel of a real key, and the lit edge gives way to the shade of a key that is down; with sound on it clicks going down and coming up. A ghost button is a label with no key, and pressed it sinks into a well. While pending a spinner takes the key hint's place, or the words' when there is none, so the width holds. Reduced motion sets the travel to 0, and the face still darkens.",
    rack: "Hover steps the fill on the instant tier, 100ms. A press answers on the frame: the outline darkens and the fill takes a step, and the label stays where it is. The key never travels or sinks. The box keeps its size: while pending a spinner takes the key hint's place, or the words' when there is none. Reduced motion changes nothing, since nothing moves.",
    flat: "A button gives to 94% under the hand and springs home once. Come near a primary or secondary pill and the nearest rim of the glass catches the light, and a secondary takes a faint sheen under the pointer too. A dialog's footer buttons are flat and take none. The light says nothing, so touch, reduced motion, reduced transparency and forced colours go without it. Reduced motion keeps the pressed shading and skips the movement.",
    matte: "Hover brightens or shades a primary or secondary key at once, with no fade. A press closes the key's shadow onto the paper at once, and it opens again slowly; the key does not shrink. A ghost button is words alone, with no shadow to close, so it gives a little. The box keeps its size: while pending a spinner takes the key hint's place, or the words' when there is none. Reduced motion holds the ghost still, and the shadow still closes.",
    heat: "Hover steps the fill and snaps four corner brackets onto the key on the instant tier, 100ms, and keyboard focus brings the brackets too. A press answers on the frame: the key draws in to 98% of its size, with no depth to push into. The box keeps its size: while pending a spinner takes the key hint's place, or the words' when there is none. Reduced motion holds the key at full size, and the fill and the brackets still answer.",
  },
};

export const docs: PageDocs = {
  components: ["button", "icons"],
  exports: ["Button", "Spinner", "CopyButton"],
  usage: `import { Button } from "@/components/button";
import { PlusIcon, SettingsIcon } from "@/components/icons";

<Button variant="primary" onClick={save}>Save changes</Button>
<Button icon={<PlusIcon />}>New project</Button>
<Button><PlusIcon /> New project</Button> {/* the same: an icon child sits beside the label */}
<Button variant="ghost" aria-label="Settings" icon={<SettingsIcon />} /> {/* an icon and no words: an icon-only button */}
<Button pending={saving}>Export</Button>
<Button variant="primary" keys="⌘↵" onClick={save}>Save changes</Button>

// A destructive action is a block with red words. In a dialog's footer the same variant is the confirm,
// the one red fill, and it stays flat while it is disabled (see Dialog).
<Button variant="danger" icon={<TrashIcon />}>Delete project</Button>

// A key that copies a command, beside the line that shows it. Press it and the line says Copied.
<CopyButton text="npx shadcn@latest add https://matterui.dev/r/button.json" />
<CopyButton text={"curl -H 'Authorization: Bearer $KEY' https://api.halden.studio/v1/projects"} command="curl api.halden.studio/v1/projects" />`,
  use: [
    "A person does something: save, create, send, start a project.",
    "The main action in a view. Make it primary, because one action per view takes the primary fill.",
    "Other important actions (secondary), and quiet ones like Cancel or a toolbar action (ghost).",
    "An action that destroys something, such as Delete project or Revoke key. Use danger: the button says it in red words. The confirm in the dialog that asks is the same variant, and only there does it fill red.",
    "A page form's submit and its paired Cancel. Keep both md, like the fields, in a page form and in a dialog. lg is for a hero CTA.",
    "A command or snippet someone will paste into a terminal, an install line or a curl call: CopyButton, a key beside the line it copies.",
    "A compact, familiar action such as copy, settings or more. Pass icon and no children, and give it an aria-label.",
  ],
  skip: [
    "A value in a row of details, such as a domain or an id. Use the copy icon button the Details row carries. A long block of code has its own copy action.",
    "The click goes to another page. Use a link (<a>), because Button always renders a <button>.",
    "A second main action in the same view. Keep one primary and make the rest secondary.",
    "Danger for an action that can be undone, such as Remove from list. Red words are for loss, so keep them rare.",
    "Switching between views or filters. Use Tabs.",
    "Several related actions behind one control. Use Menu.",
    "A setting that is on or off. Use Switch, or Checkbox when the choice can be wrong, such as accepting terms.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the button. A disabled button is skipped; a pending one keeps its place."],
    [["Enter", "Space"], "Activates the button."],
  ],
  a11y: [
    "It is a real <button>, so the role, Enter and Space need no extra code. The type defaults to button, so inside a form it does not submit unless you pass type=\"submit\".",
    "An icon-only button has no visible text, so always pass an aria-label. The icons themselves are hidden from screen readers.",
    "Pending sets aria-busy and aria-disabled and ignores presses, so it cannot be pressed twice, and a submit does not send the form again. It is not disabled, so it keeps focus and its place in the tab order while it waits. Where the wait shows as shade alone, forced colors shows a spinner instead.",
    "A disabled button leaves the tab order, so say why somewhere else, such as a status line next to it.",
    "Keyboard focus draws a 2px outline at a 2px offset. Mouse and touch presses do not show it.",
    "A press shows by mouse or finger, and the OS tap flash is off so a touch press does not show two things. Touch has no hover, so a pressed button also takes its hover fill. Under reduced motion nothing moves, and the fill still shows the press.",
    "Small is 32px tall and medium is 44px. Use medium or large for primary actions on touch screens.",
    "A disabled button is muted and exempt from contrast rules. If the reason is not obvious, say it in text next to the button.",
    "Danger says it in words, not only in red: the label names the loss (Delete project, not OK). The red words reach 4.5:1 on the button, and the confirm's words reach it on the red fill, in light and dark.",
  ],
};

function ReplayLoading({ label = "View work" }: { label?: string }) {
  const { reduced } = useMotionDial();
  const [loading, setLoading] = useState(!reduced);
  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, [reduced]);
  return <Button pending={loading}>{label}</Button>;
}

export const study: PageStudy = {
  object: <Button>View work</Button>,
  parts: [
    { name: "The button", selector: "button" },
    { name: "The row", selector: "button > span" },
    { name: "The label", selector: "button .matter-trim" },
  ],
  states: {
    default: <Button>View work</Button>,
    disabled: <Button disabled>View work</Button>,
    loading: <Button pending>View work</Button>,
  },
  replay: {
    label: "Replay loading",
    caption: "Watch the width: the label fades out under the spinner, and the button keeps its size.",
    run: () => <ReplayLoading />,
  },
  /* Under Device the study speaks the recorder, as its lead stage does (ExportTakeDemo). */
  byWorld: {
    press: {
      replay: {
        label: "Replay loading",
        caption: "The key stays down while it works, then rises. Its words and width hold.",
        run: () => <ReplayLoading />,
      },
    },
    device: {
      object: <Button>Add marker</Button>,
      states: {
        default: <Button>Add marker</Button>,
        disabled: <Button disabled>Add marker</Button>,
        loading: <Button pending>Add marker</Button>,
      },
      replay: {
        label: "Replay loading",
        caption: "Watch the width: the label goes out under the spinner, and the key does not move.",
        run: () => <ReplayLoading label="Add marker" />,
      },
    },
  },
};

function VariantsDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button variant="primary">Start a project</Button>
      <Button variant="secondary">View work</Button>
      <Button variant="ghost">Cancel</Button>
      <Button disabled>Disabled</Button>
    </div>
  );
}

function DangerDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="danger" icon={<TrashIcon />}>Delete project</Button>
      <Button variant="danger" size="sm">Revoke key</Button>
      <Button variant="danger" disabled>Delete project</Button>
    </div>
  );
}

function SizesDemo() {
  return (
    <div className="flex flex-wrap items-end gap-6">
      <Button size="sm">Small</Button>
      <Button size="md">Medium</Button>
      <Button size="lg" variant="primary">Large</Button>
    </div>
  );
}

function LoadingDemo() {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(t);
  }, [loading]);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary" keys="⌘↵" pending={loading} onClick={() => setLoading(true)}>Save changes</Button>
      <Button pending={loading} onClick={() => setLoading(true)}>Export</Button>
    </div>
  );
}

function IconsDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button icon={<PlusIcon />}>New project</Button>
      <Button><CopyIcon /> Copy link</Button>
      <Button variant="ghost" className="h-auto min-h-control-md max-w-full whitespace-normal py-2">Open in Framer
<ArrowUpRightIcon />
</Button>
      <Button icon={<CopyIcon />} aria-label="Copy link" />
      <Button icon={<SettingsIcon />} variant="ghost" aria-label="Settings" />
      <Button icon={<MoreIcon />} variant="ghost" aria-label="More actions" />
      <Button icon={<TrashIcon />} variant="ghost" size="sm" aria-label="Delete" />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): the same keys on a field recorder's export sheet ---------- */

function ExportTakeDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button variant="primary">Export take</Button>
      <Button variant="secondary">Add marker</Button>
      <Button variant="ghost">Cancel</Button>
      <Button disabled>Arm track</Button>
    </div>
  );
}

function DeleteTakeDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="danger" icon={<TrashIcon />}>Delete take</Button>
      <Button variant="danger" size="sm">Erase card</Button>
      <Button variant="danger" disabled>Delete take</Button>
    </div>
  );
}

function SaveSceneDemo() {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(t);
  }, [loading]);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary" pending={loading} onClick={() => setLoading(true)}>Save scene</Button>
      <Button pending={loading} onClick={() => setLoading(true)}>Export</Button>
    </div>
  );
}

function TakeIconsDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button icon={<PlusIcon />}>New take</Button>
      <Button><CopyIcon /> Copy file name</Button>
      <Button variant="ghost">Open the manual
<ArrowUpRightIcon />
</Button>
      <Button icon={<CopyIcon />} aria-label="Copy file name" />
      <Button icon={<SettingsIcon />} variant="ghost" aria-label="Settings" />
      <Button icon={<MoreIcon />} variant="ghost" aria-label="More actions" />
      <Button icon={<TrashIcon />} variant="ghost" size="sm" aria-label="Delete take" />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a small site and its letter ---------- */

/* The letter's readers. */
const READERS = ["Maya Lindqvist", "Theo Okafor", "Ines Duarte", "Ravi Menon"];

/** A letter's sign-up row, live: Subscribe welcomes you into the readers, your avatar arriving at the front on Flat's
    expressive spring (its 0.28 bounce, the view's one moment, on a hand only; at once under reduced motion). */
function SubscribeDemo() {
  const [joined, setJoined] = useState(false);
  const spring = useTransition("expressive");
  const count = joined ? 1205 : 1204;
  return (
    <div className="grid justify-items-start gap-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="primary" aria-pressed={joined} onClick={() => setJoined((j) => !j)}>
          {joined ? "Subscribed" : "Subscribe"}
        </Button>
        <Button variant="secondary">Read the letter</Button>
        <Button variant="ghost">Not now</Button>
        <Button disabled>Send issue 14</Button>
      </div>
      <div className="flex items-center gap-3">
        <AvatarGroup size="sm" total={count}>
          {joined && (
            <motion.span key="you" className="inline-flex" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring}>
              <Avatar name="You" size="sm" />
            </motion.span>
          )}
          {READERS.map((r) => (
            <Avatar key={r} name={r} size="sm" />
          ))}
        </AvatarGroup>
        <p className="text-small text-fg-muted" aria-live="polite">
          {joined ? "You're reader 1,205. Issue 14 comes Friday." : "1,204 readers get the letter."}
        </p>
      </div>
    </div>
  );
}

function DeletePostDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="danger" icon={<TrashIcon />}>Delete post</Button>
      <Button variant="danger" size="sm">Remove reader</Button>
      <Button variant="danger" disabled>Delete post</Button>
    </div>
  );
}

function SaveDraftDemo() {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(t);
  }, [loading]);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary" pending={loading} onClick={() => setLoading(true)}>Save draft</Button>
      <Button pending={loading} onClick={() => setLoading(true)}>Send a test</Button>
    </div>
  );
}

function PostIconsDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button icon={<PlusIcon />}>New post</Button>
      <Button><CopyIcon /> Copy link</Button>
      <Button variant="ghost">View the site
<ArrowUpRightIcon />
</Button>
      <Button icon={<CopyIcon />} aria-label="Copy link" />
      <Button icon={<SettingsIcon />} variant="ghost" aria-label="Settings" />
      <Button icon={<MoreIcon />} variant="ghost" aria-label="More actions" />
      <Button icon={<TrashIcon />} variant="ghost" size="sm" aria-label="Delete post" />
    </div>
  );
}

/* ---------- Heat's own (proposals/heat.md): street-racing menu keys ---------- */

function RaceActionDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button variant="primary">Start race</Button>
      <Button variant="secondary">Tune car</Button>
      <Button variant="ghost">Back</Button>
      <Button disabled>Event locked</Button>
    </div>
  );
}

function SellCarDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="danger" icon={<TrashIcon />}>Sell vehicle</Button>
      <Button variant="danger" size="sm">Clear record</Button>
      <Button variant="danger" disabled>Sell vehicle</Button>
    </div>
  );
}

function SaveTuneDemo() {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(t);
  }, [loading]);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary" pending={loading} onClick={() => setLoading(true)}>Save tune</Button>
      <Button pending={loading} onClick={() => setLoading(true)}>Export replay</Button>
    </div>
  );
}

function GarageIconsDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button icon={<PlusIcon />}>New preset</Button>
      <Button><CopyIcon /> Copy tune code</Button>
      <Button variant="ghost">Open standings
<ArrowUpRightIcon />
</Button>
      <Button icon={<CopyIcon />} aria-label="Copy tune code" />
      <Button icon={<SettingsIcon />} variant="ghost" aria-label="Tuning settings" />
      <Button icon={<MoreIcon />} variant="ghost" aria-label="More actions" />
      <Button icon={<TrashIcon />} variant="ghost" size="sm" aria-label="Sell vehicle" />
    </div>
  );
}

/* ---------- Rack's own (proposals/rack.md): DAW transport, freeze, and stem export keys ---------- */

function StudioActionDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button variant="primary">Export mix</Button>
      <Button variant="secondary">Freeze track</Button>
      <Button variant="ghost">Bypass</Button>
      <Button disabled>Flatten</Button>
    </div>
  );
}

function DeleteTrackDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="danger" icon={<TrashIcon />}>Delete track</Button>
      <Button variant="danger" size="sm">Clear automation</Button>
      <Button variant="danger" disabled>Delete track</Button>
    </div>
  );
}

function RenderMixDemo() {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(t);
  }, [loading]);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary" pending={loading} onClick={() => setLoading(true)}>Bounce master</Button>
      <Button pending={loading} onClick={() => setLoading(true)}>Freeze stems</Button>
    </div>
  );
}

function TrackIconsDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button icon={<PlusIcon />}>Add track</Button>
      <Button><CopyIcon /> Duplicate clip</Button>
      <Button variant="ghost">Open in browser
<ArrowUpRightIcon />
</Button>
      <Button icon={<CopyIcon />} aria-label="Duplicate clip" />
      <Button icon={<SettingsIcon />} variant="ghost" aria-label="Device settings" />
      <Button icon={<MoreIcon />} variant="ghost" aria-label="Track options" />
      <Button icon={<TrashIcon />} variant="ghost" size="sm" aria-label="Delete track" />
    </div>
  );
}

/* ---------- Press's own (plans/024, Press): deploy dashboard actions ---------- */

function DeployActionDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button variant="primary">Deploy to production</Button>
      <Button variant="secondary">View logs</Button>
      <Button variant="ghost">Cancel</Button>
      <Button disabled>Promote</Button>
    </div>
  );
}

function RollbackDangerDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="danger">Rollback release</Button>
      <Button variant="danger" disabled>
        Delete project
      </Button>
    </div>
  );
}

/* ---------------------------------------------------------------- copy a command */

const INSTALL = "npx shadcn@latest add https://matterui.dev/r/button.json";

function InstallDemo() {
  return <CopyButton text={INSTALL} />;
}

function ShortLineDemo() {
  return (
    <div className="grid w-full max-w-lg gap-6">
      <CopyButton
        text={"curl -H 'Authorization: Bearer $HALDEN_KEY' https://api.halden.studio/v1/projects"}
        command="curl api.halden.studio/v1/projects"
        label="Copy the projects call"
      />
      <CopyButton text="vercel deploy --prod --yes" label="Copy the deploy command" />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): the commands that move a take off the card ---------- */

function TakeCommandsDemo() {
  return (
    <div className="grid w-full max-w-lg gap-6">
      <CopyButton
        text="ffmpeg -i take_04.wav -ar 48000 -c:a pcm_s24le take_04_48k.wav"
        command="ffmpeg -i take_04.wav … take_04_48k.wav"
        label="Copy the convert command"
      />
      <CopyButton text="rec export --card A --format wav" label="Copy the export command" />
    </div>
  );
}

/* ---------- Flat's own: a small site's commands ---------- */

/* Flat's lead: InstallDemo on Flat's wall and in its viewer, where the copy plays itself every few seconds, with nothing put on the clipboard. */
function FlatInstallRun() {
  const [rehearse, setRehearse] = useState(0);
  const run = useSelfRun((n) => setRehearse(n + 1), { every: 3200, first: 1200 });
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <CopyButton text={INSTALL} command="npx shadcn add button" rehearse={rehearse} />
    </div>
  );
}

function PostCommandsDemo() {
  return (
    <div className="grid w-full max-w-md gap-4">
      <CopyButton text="npx create-site@latest spring-letters" label="Copy the new site command" />
      <CopyButton text="git push origin main" label="Copy the publish command" />
    </div>
  );
}


export default function ButtonPage() {
  return (
    <Page meta={meta} docs={docs} study={study}>
      <Stage
        title="Variants"
        tier="instant"
        caption="Primary is the one accent fill in a view and carries the glow. Secondary is a block raised once by its cast, with no outline. Ghost and a disabled button lie flat: nothing to push. Hover swaps the fill over the instant duration; a press sinks the block at once: the cast tightens and the label drops half a pixel. To feel other durations, open the Playground."
        code="VariantsDemo"
        byWorld={{
          press: {
            demo: <DeployActionDemo />,
            code: "DeployActionDemo",
            caption:
              "Deploy-dashboard actions under Press. Deploy to production is the one Blue 4 fill in the view. View logs is a white block raised once by its cast with no outline. Cancel and Promote (disabled) lie flat until ready.",
          },
          flat: {
            demo: <SubscribeDemo />,
            code: "SubscribeDemo",
            caption:
              "Subscribe is the blue primary action. Read the letter is secondary. Not now keeps a plain label. Press Subscribe to join the readers, then press again to leave. Reduced motion shows the new state immediately.",
          },
          device: {
            demo: <ExportTakeDemo />,
            code: "ExportTakeDemo",
            caption:
              "The keys of a recorder's export sheet. Export take is the primary, the ink key: on Device orange is a hand on it, never a key's fill. Add marker is a key in the body's grey, Cancel lies flat on the plate until a press sinks it into a well, and Arm track, disabled, lies flat with no skirt. A press sinks the whole face 2px onto its skirt at once.",
          },
          rack: {
            demo: <StudioActionDemo />,
            code: "StudioActionDemo",
            caption:
              "Ableton-style tool keys: Export mix takes Live's warm yellow inside a crisp 1px key outline; Freeze track is a flat outlined block; Bypass is quiet ghost text; Flatten is disabled until a track is frozen.",
          },
          heat: {
            demo: <RaceActionDemo />,
            code: "RaceActionDemo",
            caption:
              "Street-racing menu keys. Start race is the one amber fill in the view, framed in ink corner brackets under the hand. Tune car is a flat dark cell whose four 8px amber corner brackets snap on under hover and focus. Back sits flat until targeted, and Event locked lies flat on surface-2 with no brackets.",
          },
        }}
      >
        <VariantsDemo />
      </Stage>

      <Stage
        title="Danger"
        tier="instant"
        caption="A destructive action is the secondary block with its words in the danger color, so the red word is the only loud thing. It is not filled red and has no glow. Disabled, it lies flat and loses the red. The one red fill is the confirm of the dialog that asks: the same variant, in the dialog's footer. Open the Dialog page to see it light up."
        code="DangerDemo"
        byWorld={{
          plain: {
            demo: <RollbackDangerDemo />,
            code: "RollbackDangerDemo",
            caption: "A destructive action is its words in the danger color, underlined, so the red word is the only loud thing. Disabled, it goes grey, loses the line and the red.",
          },
          press: {
            demo: <RollbackDangerDemo />,
            code: "RollbackDangerDemo",
            caption:
              "A destructive deploy action is a raised white block with red words — Rollback release, Delete project — never filled red outside a confirm dialog footer.",
          },
          flat: {
            demo: <DeletePostDemo />,
            code: "DeletePostDemo",
            caption:
              "A destructive action is the white pill with its words in red, so the word that names the loss is the only loud thing: Delete post, Remove reader. It is never filled red. Disabled, it fades back and loses the red. The one red fill is the confirm of the dialog that asks.",
          },
          device: {
            demo: <DeleteTakeDemo />,
            code: "DeleteTakeDemo",
            caption:
              "A destructive action is the grey key with its words in red, so the word that names the loss is the only loud thing: Delete take, Erase card. It is never filled red. Disabled, it lies flat and loses the red. The one red key is the confirm of the dialog that asks.",
          },
          rack: {
            demo: <DeleteTrackDemo />,
            code: "DeleteTrackDemo",
            caption:
              "A flat outlined Rack key with danger words: Delete track, Clear automation. Never filled red until confirmed inside a dialog.",
          },
          heat: {
            demo: <SellCarDemo />,
            code: "SellCarDemo",
            caption:
              "A destructive racing-menu key keeps the flat dark cell with brake-red words and danger corner brackets on hover: Sell vehicle, Clear record. Disabled, it lies flat and drops the red.",
          },
        }}
      >
        <DangerDemo />
      </Stage>

      <Stage title="Sizes" tier="instant" caption="32, 44 and 56 tall, shared with inputs. Labels are trimmed to the cap height, so the side padding equals the air around the label." code="SizesDemo">
        <SizesDemo />
      </Stage>

      <Stage title="Loading" tier="instant" caption="The button keeps its exact width. A spinner takes the key hint's place, or the words' when there is none. Press either button." code="LoadingDemo" byWorld={{ press: { demo: <LoadingDemo />, code: "LoadingDemo", caption: "Press either button. The key stays down while it works and rises when the work ends. There is no spinner, and the words and width hold." }, flat: { demo: <SaveDraftDemo />, code: "SaveDraftDemo" }, device: { demo: <SaveSceneDemo />, code: "SaveSceneDemo" }, rack: { demo: <RenderMixDemo />, code: "RenderMixDemo" }, heat: { demo: <SaveTuneDemo />, code: "SaveTuneDemo" } }}>
        <LoadingDemo />
      </Stage>

      <Stage title="Icons" tier="instant" caption="16px icons, 8px from the label. Pass one as the icon prop, or as a child before the label, as shadcn writes it: both sit the same. Icon-only buttons are round and labelled for screen readers. An arrow appears only when a button leaves the site." code="IconsDemo" byWorld={{ flat: { demo: <PostIconsDemo />, code: "PostIconsDemo" }, device: { demo: <TakeIconsDemo />, code: "TakeIconsDemo" }, rack: { demo: <TrackIconsDemo />, code: "TrackIconsDemo" }, heat: { demo: <GarageIconsDemo />, code: "GarageIconsDemo" } }}>
        <IconsDemo />
      </Stage>

      <Stage
        title="Copy a command"
        tier="responsive"
        align="start"
        code="InstallDemo"
        byWorld={{
          flat: {
            demo: <FlatInstallRun />,
            code: "InstallDemo",
            caption: "Press the circle. It gives a little, the glyph turns into a check that draws itself, and the line says Copied to clipboard while the command steps away, then gives it back. Press again before it does and it holds a little longer.",
          },
          matte: { demo: <InstallDemo />, code: "InstallDemo", caption: "Press the key. The icon turns into a check, the line says Copied, then the command comes back." },
        }}
        caption="Press the key. It sinks onto its skirt, the copy glyph gives way to a check that draws in, and the glass says Copied while the command scrambles away from the right, then decodes back in from the left. Press again mid-wave and it reverses from where it is."
      >
        <InstallDemo />
      </Stage>

      <Stage
        title="A shorter line"
        tier="responsive"
        align="start"
        code="ShortLineDemo"
        byWorld={{ device: { demo: <TakeCommandsDemo />, code: "TakeCommandsDemo" }, flat: { demo: <PostCommandsDemo />, code: "PostCommandsDemo" }, matte: { demo: <ShortLineDemo />, code: "ShortLineDemo", caption: "The line can show a shorter command than the one the key copies." } }}
        caption="The line can show less than the key copies: pass command for the glass and text for the clipboard. A hidden character keeps its width, so nothing shifts while the wave runs."
      >
        <ShortLineDemo />
      </Stage>

      <TryIt lead="button" of="Button" component={Button} props={{ children: "Deploy site", variant: "primary" }} controls={["variant", "size", "pending", { name: "disabled", type: "boolean" }]} />
    </Page>
  );
}
