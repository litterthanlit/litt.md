import { useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { ArchiveIcon, CopyIcon, SettingsIcon, ShareIcon, TrashIcon } from "@/components/icons";
import { Tooltip, TooltipProvider } from "@/components/tooltip";
import { DeviceProvider } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "tooltip",
  title: "Tooltip",
  lede: "A small label beside its trigger.",
  order: 5.01, group: "Overlays",
  verbs: ["hover", "open"],
  summary:
    "One short line, with its key in grey after it. It opens after half a second of hover, then grows from its trigger. On focus, or within 300ms of another closing, it opens at once and appears in place. On touch it opens on a press and hold, so a tap only does what the button does.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["tooltip", "button", "icons"],
  exports: ["Tooltip", "TooltipProvider"],
  usage: `import { Button } from "@/components/button";
import { CopyIcon } from "@/components/icons";
import { Tooltip, TooltipProvider } from "@/components/tooltip";

// Once, near the root of the app, so a neighbouring tooltip opens at once:
<TooltipProvider>
  <App />
</TooltipProvider>

// Anywhere inside it. content is one line, keys is its shortcut, and the child is one focusable element:
<Tooltip content="Copy link" keys="⇧⌘C">
  <Button variant="ghost" aria-label="Copy link" icon={<CopyIcon />} />
</Tooltip>

// Text that is cut off with an ellipsis gets its full words:
<Tooltip content="atelier-nord-case-study-spring-2027-final-v3.pdf">
  <button type="button" className="truncate">atelier-nord-case-study-spring-2027-final-v3.pdf</button>
</Tooltip>`,
  use: [
    "An icon-only button needs a name people can see, such as Copy link or Archive project. Also give the button an aria-label, because the tooltip describes it but does not name it.",
    "Text that is cut off with an ellipsis. The tooltip finishes it.",
    "Anything a tooltip says must also be on the trigger as its aria-label or visible text. On a phone most people never press and hold, so the label that matters cannot live only here.",
    "A shortcut is worth showing next to an action. Pass a real one as keys.",
  ],
  skip: [
    "The control already has words, such as a button labelled Save. The tooltip would only repeat it.",
    "The content has a title, a picture, a link, a button or a field. A tooltip never takes focus, so the keyboard cannot reach them. Use Popover.",
    "People need the text to finish the task. Put it on the page, because a tooltip stays hidden until someone hovers, focuses or, on touch, presses and holds.",
    "You are telling someone what just happened, such as saved or failed. Use Toast.",
    "The control is disabled. A disabled control cannot take focus, and some browsers send it no hover either, so its tooltip is not reliable. Say why in text next to it.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the trigger and opens its tooltip at once, with no hover wait and no entrance. Moving focus on closes it."],
    [["Esc"], "Closes the open tooltip. Focus stays on the trigger."],
    [["Enter", "Space"], "Uses the trigger as usual, and its tooltip closes."],
    [["Press and hold"], "On touch, opens the tooltip after a short hold. A tap does only what the trigger does. The next touch anywhere closes it."],
  ],
  a11y: [
    "While it is open the tooltip has role=\"tooltip\" and the trigger's aria-describedby points at it, so a screen reader reads it as the trigger's description.",
    "A tooltip describes; it does not name. An icon-only trigger still needs its own aria-label.",
    "The trigger must be focusable, such as a button or a link, because the keyboard opens the tooltip on focus. A plain div or span gets no tooltip from the keyboard.",
    "You can move the pointer onto the tooltip without it closing, and Escape closes it, so the text can be read and dismissed.",
    "On touch, a tooltip opens on a press and hold of 500ms, not on a tap, so a tap only does what the trigger does. Lifting early, moving the finger or scrolling cancels the hold. The click a hold may leave behind is swallowed, so reading a label never runs the action. The next touch anywhere closes it. Hover and focus work as before on desktop.",
    "The key is not shown on touch screens, where a finger has no shortcuts. The words themselves still are.",
    "A press and hold is hard to find and hard to do for some people. That is why the label that matters must also be the trigger's aria-label or visible text.",
    "Under reduced motion the tooltip appears and leaves at once, without the small nudge.",
  ],
};

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />;
}

/* The demo toolbars' row: whatever is pressed says it ran underneath. */
function Actions({ label, children }: { label: string; children: ReactNode }) {
  const [last, setLast] = useState("");
  return (
    <div className="grid justify-items-center gap-4">
      <div
        role="group"
        aria-label={label}
        className="flex flex-wrap items-center justify-center gap-1"
        onClick={(e) => {
          const name = (e.target as Element).closest("button")?.getAttribute("aria-label");
          if (name) setLast(`${name} ran`);
        }}
      >
        {children}
      </div>
      <p className="min-h-lh text-caption font-normal text-fg-subtle" role="status">{last}</p>
    </div>
  );
}

function Toolbar() {
  // Mount <TooltipProvider> once near the root, so the next tooltip opens at once while you sweep across.
  return (
    <Actions label="Project actions">
      <Tooltip content="Copy link" keys="⇧⌘C">
        <Button icon={<CopyIcon />} variant="ghost" aria-label="Copy link" />
      </Tooltip>
      <Tooltip content="Share" keys="⇧⌘S">
        <Button icon={<ShareIcon />} variant="ghost" aria-label="Share" />
      </Tooltip>
      <Divider />
      <Tooltip content="Archive project" keys="E">
        <Button icon={<ArchiveIcon />} variant="ghost" aria-label="Archive project" />
      </Tooltip>
      <Tooltip content="Project settings" keys="⌘,">
        <Button icon={<SettingsIcon />} variant="ghost" aria-label="Project settings" />
      </Tooltip>
      <Divider />
      <Tooltip content="Delete project" keys="⌫">
        <Button icon={<TrashIcon />} variant="ghost" aria-label="Delete project" />
      </Tooltip>
    </Actions>
  );
}

/* The toolbar with the phone behavior forced: a tap runs the action, a press and hold reads the label. */
function PhoneDemo() {
  const [last, setLast] = useState("Tap a button, or press and hold it");
  const actions = [
    { name: "Copy link", keys: "⇧⌘C", icon: <CopyIcon /> },
    { name: "Share", keys: "⇧⌘S", icon: <ShareIcon /> },
    { name: "Archive project", keys: "E", icon: <ArchiveIcon /> },
  ];
  return (
    <DeviceProvider mode="phone">
      <div className="grid justify-items-center gap-6">
        <div role="group" aria-label="Project actions" className="flex items-center gap-1">
          {actions.map((a) => (
            <Tooltip key={a.name} content={a.name} keys={a.keys}>
              <Button icon={a.icon} variant="ghost" aria-label={a.name} onClick={() => setLast(`${a.name} ran`)} />
            </Tooltip>
          ))}
        </div>
        <p className="text-caption font-normal text-fg-subtle" role="status">{last}</p>
      </div>
    </DeviceProvider>
  );
}

/** Cut-off text: the words are shortened to fit, and the tooltip finishes them. */
function CutOff() {
  const name = "atelier-nord-case-study-spring-2027-final-v3.pdf";
  return (
    <div className="grid w-full max-w-60 grid-cols-[minmax(0,1fr)] gap-3">
      <Tooltip content={name}>
        <Button variant="ghost" className="min-w-0 max-w-full justify-start [&_span]:min-w-0">
          <span className="-my-1 block truncate py-1">{name}</span>
        </Button>
      </Tooltip>
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a take's toolbar, its notes and the safety track ---------- */

function TakeToolbar() {
  return (
    <Actions label="Take actions">
      <Tooltip content="Copy file name" keys="⇧⌘C">
        <Button icon={<CopyIcon />} variant="ghost" aria-label="Copy file name" />
      </Tooltip>
      <Tooltip content="Share take" keys="⇧⌘S">
        <Button icon={<ShareIcon />} variant="ghost" aria-label="Share take" />
      </Tooltip>
      <Divider />
      <Tooltip content="Archive take" keys="E">
        <Button icon={<ArchiveIcon />} variant="ghost" aria-label="Archive take" />
      </Tooltip>
      <Tooltip content="Take settings" keys="⌘,">
        <Button icon={<SettingsIcon />} variant="ghost" aria-label="Take settings" />
      </Tooltip>
      <Divider />
      <Tooltip content="Delete take" keys="⌫">
        <Button icon={<TrashIcon />} variant="ghost" aria-label="Delete take" />
      </Tooltip>
    </Actions>
  );
}

function TakeCutOff() {
  const name = "take_04_interview_by_the_road_card_a_backup.wav";
  return (
    <div className="grid w-full max-w-60 grid-cols-[minmax(0,1fr)] gap-3">
      <Tooltip content={name}>
        <Button variant="ghost" className="min-w-0 max-w-full justify-start [&_span]:min-w-0">
          <span className="-my-1 block truncate py-1">{name}</span>
        </Button>
      </Tooltip>
    </div>
  );
}

function TakePhoneDemo() {
  const [last, setLast] = useState("Tap a button, or press and hold it");
  const actions = [
    { name: "Copy file name", keys: "⇧⌘C", icon: <CopyIcon /> },
    { name: "Share take", keys: "⇧⌘S", icon: <ShareIcon /> },
    { name: "Archive take", keys: "E", icon: <ArchiveIcon /> },
  ];
  return (
    <DeviceProvider mode="phone">
      <div className="grid justify-items-center gap-6">
        <div role="group" aria-label="Take actions" className="flex items-center gap-1">
          {actions.map((a) => (
            <Tooltip key={a.name} content={a.name} keys={a.keys}>
              <Button icon={a.icon} variant="ghost" aria-label={a.name} onClick={() => setLast(`${a.name} ran`)} />
            </Tooltip>
          ))}
        </div>
        <p className="text-caption font-normal text-fg-subtle" role="status">{last}</p>
      </div>
    </DeviceProvider>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a post's toolbar ---------- */

function PostToolbar() {
  return (
    <Actions label="Post actions">
      <Tooltip content="Copy link" keys="⇧⌘C">
        <Button icon={<CopyIcon />} variant="ghost" aria-label="Copy link" />
      </Tooltip>
      <Tooltip content="Share" keys="⇧⌘S">
        <Button icon={<ShareIcon />} variant="ghost" aria-label="Share" />
      </Tooltip>
      <Divider />
      <Tooltip content="Hide from the site" keys="E">
        <Button icon={<ArchiveIcon />} variant="ghost" aria-label="Hide from the site" />
      </Tooltip>
      <Tooltip content="Post settings" keys="⌘,">
        <Button icon={<SettingsIcon />} variant="ghost" aria-label="Post settings" />
      </Tooltip>
      <Divider />
      <Tooltip content="Delete post" keys="⌫">
        <Button icon={<TrashIcon />} variant="ghost" aria-label="Delete post" />
      </Tooltip>
    </Actions>
  );
}

export default function TooltipPage() {
    return (
    <TooltipProvider>
      <Page meta={meta} docs={docs}>
        <Stage
          title="Toolbar"
          tier="responsive"
          caption="Rest on an icon and its tooltip opens after half a second. Once one has shown, sweep across the bar: the next opens at once, for 300ms after the last one closes. Keyboard focus opens it instantly too. Only the first one fades and scales in from its trigger; the ones you sweep onto, and the ones focus opens, appear in place."
          code="Toolbar"
          byWorld={{
            flat: { demo: <PostToolbar />, title: "A post's toolbar", code: "PostToolbar" },
            device: {
              demo: <TakeToolbar />,
              title: "A take's toolbar",
              code: "TakeToolbar",
            },
          }}
        >
          <Toolbar />
        </Stage>

        <Stage
          title="Cut-off text"
          tier="responsive"
          align="start"
          caption="Text that is shortened to fit gets its full words in a tooltip. One line, nothing to click: a trigger with words of its own, a link or a picture to show would be a Popover. On touch, press and hold to read it."
          code="CutOff"
          byWorld={{ device: { demo: <TakeCutOff />, code: "TakeCutOff" } }}
        >
          <CutOff />
        </Stage>

        <Stage
          title="On a phone"
          tier="responsive"
          caption="A tap only does what the button does, so no label is left behind. Press and hold to read it, and touch anywhere else to close it. The keys go, because a finger has no shortcuts. This stage forces the phone behavior on a desktop, where a mouse press and hold stands in for the finger."
          code="PhoneDemo"
          byWorld={{ device: { demo: <TakePhoneDemo />, code: "TakePhoneDemo" } }}
        >
          <PhoneDemo />
        </Stage>
      </Page>
    </TooltipProvider>
  );
}
