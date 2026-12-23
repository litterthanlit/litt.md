import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Confirm } from "@/components/confirm";
import { useMaterial, useMotionDial } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "confirm",
  title: "Confirm",
  lede: "A deliberate yes to something that cannot be undone, by sliding or by holding.",
  order: 0.41,
  group: "Selection",
  verbs: ["drag", "press"],
  summary:
    "A deliberate yes for an action that cannot be undone, such as deleting a project. The track's words name the thing, and that is all it shows. By default a thumb to slide to the end, made for a phone; with method=\"hold\" a button that fills while it is pressed, made for a mouse. Let go early and it slides back; reach the end and it fills in red and says Done. The keyboard reaches the end with the right arrow or End, and Enter, Space or a screen reader's activate confirms too.",
  ledeByWorld: { matte: "A deliberate yes: slide the white slab to the end, or hold a button until it fills." },
  summaryByWorld: {
    matte: "A deliberate yes for an action that is hard to take back, such as publishing to a client's live domain. The Slider's white slab sits in its tray with the words beside it, and they name the thing. Slide it to the end and it rests there with a check and the words say Done. With method=\"hold\" a button fills while it is pressed. Let go early and it goes back. The keyboard reaches the end with the right arrow or End, and Enter, Space or a screen reader's activate confirms too.",
  },
  movesByWorld: {
    matte: "Press the slab and it follows the finger one to one, with no easing. Let go early and it goes home; reach the end and it confirms once, and the words change. The right arrow, End, Enter and Space confirm too. Reduced motion sends the slab home at once. With method=\"hold\" the ink fills the button for 1.2 seconds while it is pressed, and a single press confirms under reduced motion.",
  },
  fun: "Throw it: with enough speed it coasts to the end, squashes against it and confirms.",
  tiers: ["responsive"],
  mechanism:
    "Press the thumb and it follows the finger one to one, with no easing. Let go early and it goes home; reach the end and it confirms once, and the words change. The right arrow, End, Enter and Space confirm too. Reduced motion sends the thumb home at once. With method=\"hold\" the ink fills the button for 1.2 seconds while it is pressed, and a single press confirms under reduced motion.",
};

export const docs: PageDocs = {
  components: ["confirm"],
  exports: ["Confirm"],
  usage: `import { Confirm } from "@/components/confirm";

<Confirm label="Slide to delete Atelier Nord" onConfirm={() => deleteProject("atelier-nord")} />

// Hold the button until it fills, on a desktop.
<Confirm method="hold" label="Hold to delete Atelier Nord" onConfirm={…} />`,
  use: [
    "An action that cannot be undone, on a screen people use with a finger: deleting a project, cancelling a plan, publishing to a client's live domain.",
    "A confirmation inside a sheet or a card, where a second dialog would stack one surface on another.",
    "A place where a stray tap is likely, such as a phone in a pocket or a crowded toolbar.",
    "A desktop, where a held button is easier than a drag: method=\"hold\".",
  ],
  skip: [
    "Anything that can be undone. Do it at once and offer Undo in a toast.",
    "Something that needs a typed name or a reason. Use a Dialog.",
    "The primary action of a view. It is a safeguard, not a call to action, so it never takes the accent.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the thumb."],
    [["→", "End"], "Takes the thumb to the end and confirms. A key press is already deliberate."],
    [["Enter", "Space"], "Confirms the same way."],
    [["Esc"], "While dragging, sends the thumb back to the start."],
    [["Space", "Enter"], "Hold method: hold to fill the button and confirm; release early to cancel. Under reduced motion, a single press confirms."],
  ],
  a11y: [
    "The thumb is a real button named by the label, described by \"Drag the thumb to the end, or press the right arrow, End or Enter.\" A screen reader's activate confirms, because sliding is not a gesture it can make.",
    "A mouse click on the thumb does nothing on its own: only reaching the end, a key or assistive tech confirms, so the slide still guards against a stray press.",
    "method=\"hold\" needs no drag at all: a held pointer, Space or Enter fills the button, so a mouse, a pen or a switch has a way that is not a path gesture (WCAG 2.5.7).",
    "Once it confirms, the thumb is aria-disabled rather than disabled, so focus stays on it, and a polite status says Done.",
    "The words in the track are hidden from screen readers, because the thumb's name already says them.",
    "Under reduced motion the thumb goes back at once.",
    "The held button is a native button described by how to use it. Pointer capture and the keyboard share one hold, letting go early says so in a polite status, and confirming says Done.",
  ],
  keyboardByWorld: {
    matte: [
      [["Tab"], "Moves focus to the slab."],
      [["→", "End"], "Takes the slab to the end and confirms. A key press is already deliberate."],
      [["Enter", "Space"], "Confirms the same way."],
      [["Esc"], "While dragging, sends the slab back to the start."],
      [["Space", "Enter"], "Hold method: hold to fill the button and confirm; release early to cancel. Under reduced motion, a single press confirms."],
    ],
  },
  a11yByWorld: {
    matte: [
      "The slab is a real button named by the label, described by \"Drag the slab to the end, or press the right arrow, End or Enter.\" A screen reader's activate confirms, because sliding is not a gesture it can make.",
      "A mouse click on the slab does nothing on its own: only reaching the end, a key or assistive tech confirms, so the slide still guards against a stray press.",
      "method=\"hold\" needs no drag at all: a held pointer, Space or Enter fills the button, so a mouse, a pen or a switch has a way that is not a path gesture (WCAG 2.5.7).",
      "Once it confirms, the slab is aria-disabled rather than disabled, so focus stays on it, and a polite status says Done.",
      "The words are hidden from screen readers, because the slab's name already says them.",
      "Under reduced motion the slab goes back at once.",
      "The held button is a native button described by how to use it. Pointer capture and the keyboard share one hold, letting go early says so in a polite status, and confirming says Done.",
    ],
  },
};

const PUBLISH = "Slide to publish to marlowlabs.com";

function ReplayConfirm({ label = "Slide to delete Atelier Nord" }: { label?: string }) {
  const { reduced } = useMotionDial();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const click = () => box.current?.querySelector("button")?.click();
    if (reduced) {
      click();
      return;
    }
    const t = setTimeout(click, 300);
    return () => clearTimeout(t);
  }, [reduced]);
  return (
    <div ref={box} className="w-full max-w-sm">
      <Confirm label={label} />
    </div>
  );
}

export const study: PageStudy = {
  object: (
    <div className="w-full max-w-sm">
      <Confirm label="Slide to delete Atelier Nord" />
    </div>
  ),
  parts: [
    { name: "The track", selector: "[data-no-drag]" },
    { name: "The slot", selector: "[data-no-drag] > span:first-child" },
    { name: "The words", selector: "[data-no-drag] > span:nth-child(2)" },
    { name: "The thumb", selector: "[data-no-drag] > button" },
    { name: "The grip", selector: "[data-no-drag] > button > span" },
  ],
  states: {
    default: (
      <div className="w-full max-w-sm">
        <Confirm label="Slide to delete Atelier Nord" />
      </div>
    ),
    disabled: (
      <div className="w-full max-w-sm">
        <Confirm label="Slide to delete Atelier Nord" disabled />
      </div>
    ),
  },
  partsByWorld: {
    matte: [
      { name: "The tray", selector: "[data-no-drag]" },
      { name: "The words", selector: "[data-no-drag] > span:nth-child(2)" },
      { name: "The slab and its grip", selector: "[data-no-drag] > button" },
    ],
  },
  byWorld: {
    matte: {
      object: (
        <div className="w-full max-w-sm">
          <Confirm label={PUBLISH} />
        </div>
      ),
      states: {
        default: (
          <div className="w-full max-w-sm">
            <Confirm label={PUBLISH} />
          </div>
        ),
        disabled: (
          <div className="w-full max-w-sm">
            <Confirm label={PUBLISH} disabled />
          </div>
        ),
      },
      replay: {
        label: "Replay the confirm",
        caption: "The track cannot be driven from outside, so it confirms by its keyboard path: the slab jumps to the end with its check and the words change. Drag the slab above to see the slide itself.",
        run: () => <ReplayConfirm label={PUBLISH} />,
      },
    },
  },
  replay: {
    label: "Replay the confirm",
    caption: "The track cannot be driven from outside, so it confirms by its keyboard path: the thumb jumps to the end with its check and the words change. Drag the thumb above to see the slide itself.",
    run: () => <ReplayConfirm />,
  },
};

/** A quiet status line beside a control, so each stage shows what it did. */
function Status({ children }: { children: string }) {
  return (
    <p role="status" className="min-h-5 text-caption font-normal text-fg-subtle">
      {children}
    </p>
  );
}

function DeleteProjectDemo() {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Delete Atelier Nord</p>
        <p className="text-small text-fg-muted">The site, its 41 deploys and the atelier-nord.com domain go for good.</p>
      </div>
      <Confirm
        key={round}
        label="Slide to delete Atelier Nord"
        onConfirm={() => setSaid("onConfirm ran: deleting atelier-nord")}
      />
      <div className="flex items-center justify-between gap-4">
        <Status>{said}</Status>
        <Button
          size="sm"
          variant="ghost"
          disabled={!said}
          onClick={() => {
            setRound((r) => r + 1);
            setSaid("");
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}

function PublishDemo() {
  return (
    <div className="grid w-full max-w-sm gap-6">
      <Confirm label="Slide to publish to marlowlabs.com" />
      <Confirm label="Slide to cancel the Studio plan" disabled />
    </div>
  );
}

/* ---------- Matte's: publishing, a yes that deletes nothing ---------- */

function PublishSiteDemo({ method = "slide" }: { method?: "slide" | "hold" }) {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Publish Marlow Labs</p>
        <p className="text-small text-fg-muted">The new site goes live for everyone who visits marlowlabs.com.</p>
      </div>
      <Confirm
        key={round}
        method={method}
        label={method === "hold" ? "Hold to publish to marlowlabs.com" : PUBLISH}
        onConfirm={() => setSaid("onConfirm ran: publishing marlowlabs.com")}
      />
      <div className="flex items-center justify-between gap-4">
        <Status>{said}</Status>
        <Button
          size="sm"
          variant="ghost"
          disabled={!said}
          onClick={() => {
            setRound((r) => r + 1);
            setSaid("");
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}

function HoldPublishDemo() {
  return <PublishSiteDemo method="hold" />;
}

/* ---------- Device's own (plans/024, phase 3): erasing a card, deleting a scene, updating the firmware ---------- */

function EraseCardDemo() {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Erase card A</p>
        <p className="text-small text-fg-muted">All 38 takes on the card, 41.2 GB, go for good.</p>
      </div>
      <Confirm
        key={round}
        label="Slide to erase card A"
        onConfirm={() => setSaid("onConfirm ran: erasing card A")}
      />
      <div className="flex items-center justify-between gap-4">
        <Status>{said}</Status>
        <Button
          size="sm"
          variant="ghost"
          disabled={!said}
          onClick={() => {
            setRound((r) => r + 1);
            setSaid("");
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}

function FirmwareDemo() {
  return (
    <div className="grid w-full max-w-sm gap-6">
      <Confirm label="Slide to update the firmware to 2.4.1" />
      <Confirm label="Slide to erase card B" disabled />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): delete a series from the site ---------- */

function DeleteSeriesDemo() {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Delete the spring series</p>
        <p className="text-small text-fg-muted">Its 6 posts, their 214 replies and the series page go for good. Past letters keep their copy.</p>
      </div>
      <Confirm
        key={round}
        label="Slide to delete the spring series"
        onConfirm={() => setSaid("onConfirm ran: deleting spring-series")}
      />
      <div className="flex items-center justify-between gap-4">
        <Status>{said}</Status>
        <Button
          size="sm"
          variant="ghost"
          disabled={!said}
          onClick={() => {
            setRound((r) => r + 1);
            setSaid("");
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}

function HoldDemo() {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Delete the draft</p>
        <p className="text-small text-fg-muted">Spring issue, 412 words, edited Tuesday.</p>
      </div>
      <Confirm
        key={round}
        method="hold"
        label="Hold to delete the draft"
        onConfirm={() => setSaid("onConfirm ran: deleting spring-issue")}
      />
      <div className="flex items-center justify-between gap-4">
        <Status>{said}</Status>
        <Button
          size="sm"
          variant="ghost"
          disabled={!said}
          onClick={() => {
            setRound((r) => r + 1);
            setSaid("");
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}

export default function ConfirmPage() {
  const tried = useMaterial() === "matte" ? PUBLISH : "Slide to delete Atelier Nord";
  return (
    <Page meta={meta} docs={docs} study={study}>
      <Stage
        title="Delete a project"
        tier="responsive"
        align="start"
        code="DeleteProjectDemo"
        caption="Drag the thumb. It follows the pointer one to one and the words fade as it goes; the part it has passed is not drawn, the thumb says it. Let go before the end and it springs back on the responsive tier, with no bounce. Reach the end and the track fills in red and says Done, and onConfirm runs once. Tab to the thumb and press the right arrow or End to confirm by key; a mouse click alone does nothing."
        byWorld={{
          matte: {
            demo: <PublishSiteDemo />,
            title: "Publish a site",
            code: "PublishSiteDemo",
            caption:
              "Drag the slab. It follows the pointer one to one and the words fade as it goes. Let go before the end and it springs back on the responsive tier, with no bounce. Reach the end and it rests there with a check, the words say Done, and onConfirm runs once. Tab to the slab and press the right arrow or End to confirm by key; a mouse click alone does nothing.",
          },
          flat: { demo: <DeleteSeriesDemo />, title: "Delete a series", code: "DeleteSeriesDemo" },
          device: {
            demo: <EraseCardDemo />,
            title: "Erase a card",
            code: "EraseCardDemo",
            caption:
              "Erasing a recorder's card takes a slide, not a press. Drag the cap: it follows the pointer one to one and the words fade as it goes. Let go before the end and it springs back on the responsive tier, with no bounce. Reach the end and it stays there with a check, and onConfirm runs once. Tab to the cap and press Enter to confirm by key; a mouse click alone does nothing.",
          },
        }}
      >
        <DeleteProjectDemo />
      </Stage>


      <Stage
        title="Disabled"
        tier="responsive"
        align="start"
        code="PublishDemo"
        caption="It is 44 tall, and grows to 56 on a coarse pointer, because a finger does the sliding. Disabled is flat, skipped by Tab and ignores the pointer; its words stay readable, because they still say what it would do."
        byWorld={{ device: { demo: <FirmwareDemo />, code: "FirmwareDemo" } }}
      >
        <PublishDemo />
      </Stage>

      <Stage
        title="Hold to confirm"
        tier="responsive"
        align="start"
        code="HoldDemo"
        byWorld={{ matte: { demo: <HoldPublishDemo />, code: "HoldPublishDemo" } }}
        caption="method=&quot;hold&quot; swaps the track for a button. Press and hold it, with a mouse, a finger, or Space or Enter: the ink fills it from the left, its words turning to paper as it passes. Let go early and the ink runs back, with nothing changed. Full, it confirms once and says Done. Under reduced motion a single press confirms."
      >
        <HoldDemo />
      </Stage>

      <TryIt of="Confirm" component={Confirm} key={tried} props={{ label: tried, className: "max-w-sm" }} controls={["label", "method", "disabled"]} />
    </Page>
  );
}
