import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Button } from "@/components/button";
import { Confirm } from "@/components/confirm";
import { useMaterial, useMotionDial } from "@/motion";
import { Page, Stage, TryIt, useReplay, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "confirm",
  title: "Confirm",
  lede: "A deliberate yes to a weighty action, by sliding or by holding.",
  order: 0.41,
  group: "Selection",
  verbs: ["drag", "press"],
  summary:
    "A deliberate yes for a weighty action, such as publishing a site or sending a letter. The track's words name the thing, and that is all it shows. By default a thumb to slide to the end, made for a phone; with method=\"hold\" a button that fills while it is pressed, made for a mouse. Let go early and it slides back; reach the end and it says Done. The keyboard reaches the end with the right arrow or End, and Enter, Space or a screen reader's activate confirms too.",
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
  usage: `import { useState } from "react";
import { Confirm } from "@/components/confirm";

const [published, setPublished] = useState(false);

<Confirm label="Slide to publish Atelier Nord" onConfirm={() => setPublished(true)} />
<p className="text-small text-fg-muted">{published ? "Published." : "Not published yet."}</p>

// method="hold" is a button you hold until it fills, on a desktop.`,
  use: [
    "A weighty action, on a screen people use with a finger: publishing to a client's live domain, sending a letter, accepting a quote, cancelling a plan, updating firmware.",
    "A confirmation inside a sheet or a card, where a second dialog would stack one surface on another.",
    "A place where a stray tap is likely, such as a phone in a pocket or a crowded toolbar.",
    "A desktop, where a held button is easier than a drag: method=\"hold\".",
  ],
  skip: [
    "Deleting something for good. Use a Dialog that asks the person to type the thing's name.",
    "Anything that can be undone, a small deletion included. Do it at once and offer Undo in a toast.",
    "Something that needs a reason typed. Use a Dialog.",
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

function ReplayConfirm({ label = "Slide to publish Atelier Nord" }: { label?: string }) {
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
      <Confirm label="Slide to publish Atelier Nord" />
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
        <Confirm label="Slide to publish Atelier Nord" />
      </div>
    ),
    disabled: (
      <div className="w-full max-w-sm">
        <Confirm label="Slide to publish Atelier Nord" disabled />
      </div>
    ),
  },
  partsByWorld: {
    press: [
      { name: "The block", selector: "[data-no-drag]" },
      { name: "The slot", selector: "[data-no-drag] > span:first-child > span:nth-child(3)" },
      { name: "The words", selector: "[data-no-drag] > span:nth-child(2) > span" },
      { name: "The key and its grip", selector: "[data-no-drag] > button > span > span:nth-child(2)" },
    ],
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

/** The track alone. What it did is said to a screen reader; on screen the track says it. */
function Alone({ label }: { label: ComponentProps<typeof Confirm>["label"] }) {
  const [said, setSaid] = useState("");
  return (
    <div className="w-full max-w-sm">
      <Confirm label={label} onConfirm={() => setSaid("Done.")} />
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

function SlidePublishDemo() {
  return <Alone label={["Slide to publish Kiln", "Kiln is live"]} />;
}

function SlideSiteDemo() {
  return <Alone label="Slide to publish to marlowlabs.com" />;
}

function SlideLetterDemo() {
  return <Alone label="Slide to send issue 14" />;
}

function SlideFirmwareDemo() {
  return <Alone label="Slide to update to 2.4.1" />;
}

function PublishProjectDemo() {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Publish Atelier Nord</p>
        <p className="text-small text-fg-muted">All 41 pages go live on atelier-nord.com for everyone to see.</p>
      </div>
      <Confirm
        key={round}
        label={["Slide to publish Atelier Nord", "Atelier Nord is live"]}
        onConfirm={() => setSaid("Publishing atelier-nord.")}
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

/* ---------- Matte's: publishing, a site going live ---------- */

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
        onConfirm={() => setSaid("Publishing marlowlabs.com.")}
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

function DeleteDemo() {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Delete the old Kiln site</p>
        <p className="text-small text-fg-muted">Its 12 pages and their files go for good.</p>
      </div>
      <Confirm key={round} danger label="Slide to delete Kiln" onConfirm={() => setSaid("Kiln deleted.")} />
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

/* ---------- Device's own (plans/024, phase 3): updating the firmware, sending takes ---------- */

function FirmwareDemo() {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Update the firmware</p>
        <p className="text-small text-fg-muted">The recorder restarts on 2.4.1 and is away for about two minutes.</p>
      </div>
      <Confirm
        key={round}
        label="Slide to update the firmware to 2.4.1"
        onConfirm={() => setSaid("Updating to 2.4.1.")}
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

function SendTakesDemo() {
  return (
    <div className="grid w-full max-w-sm gap-6">
      <Confirm label="Slide to send take 04 to Nina" />
      <Confirm label="Slide to accept the house scene" disabled />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): send this week's letter ---------- */

function SendLetterDemo() {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Send issue 14</p>
        <p className="text-small text-fg-muted">It goes to 412 subscribers. A sent letter cannot be called back.</p>
      </div>
      <Confirm
        key={round}
        label="Slide to send issue 14"
        onConfirm={() => setSaid("Sending issue 14.")}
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
        <p className="text-body font-title text-fg">Accept the quote</p>
        <p className="text-small text-fg-muted">Marlow Labs, $4,800 for the spring site, good until Friday.</p>
      </div>
      <Confirm
        key={round}
        method="hold"
        label="Hold to accept the quote"
        onConfirm={() => setSaid("Accepting the quote.")}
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

function CoveredDeleteDemo() {
  const [round, setRound] = useState(0);
  const [gone, setGone] = useState(false);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid gap-1">
          <p className="text-body font-title text-fg">take_20.wav</p>
          <p className="text-small text-fg-muted">{gone ? "Gone from Card A" : "47 seconds long"}</p>
        </div>
        <Confirm key={round} method="cover" label={["Delete take", "Deleted"]} className="w-36! max-w-full" onConfirm={() => setGone(true)} />
      </div>
      <Button
        size="sm"
        variant="ghost"
        className="justify-self-end"
        disabled={!gone}
        onClick={() => {
          setRound((r) => r + 1);
          setGone(false);
        }}
      >
        Reset
      </Button>
    </div>
  );
}

export default function ConfirmPage() {
  const [round, reset] = useReplay();
  const material = useMaterial();
  const matte = material === "matte";
  const tried = matte ? PUBLISH : "Slide to publish Atelier Nord";
  return (
    <Page meta={meta} docs={docs} study={study}>
      <Stage
        title="Publish a site"
        tier="responsive"
        code="SlidePublishDemo"
        onReplay={reset}
        replayLabel="Reset"
        caption="Drag the thumb. It follows the pointer one to one and the words fade as it goes; the part it has passed is not drawn, the thumb says it. Let go before the end and it springs back on the responsive tier, with no bounce. Reach the end and the thumb stays there with a check, the track says Done, and onConfirm runs once. Tab to the thumb and press the right arrow or End to confirm by key; a mouse click alone does nothing."
        byWorld={{
          press: {
            demo: <SlidePublishDemo key={round} />,
            caption:
              "Drag the key. It follows the pointer one to one and comes down as the slot gets deeper, and the words stay clear of it. Let go before the end and it springs back on the responsive tier, with no bounce. Reach the end and the whole block is one key down that says what happened, and onConfirm runs once. Tab to the key and press the right arrow or End to confirm by key; a mouse click alone does nothing.",
          },
          matte: {
            demo: <SlideSiteDemo key={round} />,
            title: "Publish a site",
            code: "SlideSiteDemo",
            caption:
              "Drag the slab. It follows the pointer one to one and passes under the words, so you can read them the whole way. Let go before the end and it springs back on the responsive tier, with no bounce. Reach the end and it rests there with a check, the words say Done, and onConfirm runs once. Tab to the slab and press the right arrow or End to confirm by key; a mouse click alone does nothing.",
          },
          flat: { demo: <SlideLetterDemo key={round} />, title: "Send a letter", code: "SlideLetterDemo" },
          device: {
            demo: <SlideFirmwareDemo key={round} />,
            title: "Update the firmware",
            code: "SlideFirmwareDemo",
            caption:
              "Updating a recorder's firmware takes a slide, not a press. Drag the cap: it follows the pointer one to one and the words fade as it goes. Let go before the end and it springs back on the responsive tier, with no bounce. Reach the end and it stays there with a check, and onConfirm runs once. Tab to the cap and press Enter to confirm by key; a mouse click alone does nothing.",
          },
        }}
      >
        <SlidePublishDemo key={round} />
      </Stage>

      <Stage
        title="With what it does"
        tier="responsive"
        code="PublishProjectDemo"
        byWorld={{
          matte: { demo: <PublishSiteDemo />, code: "PublishSiteDemo" },
          flat: { demo: <SendLetterDemo />, code: "SendLetterDemo" },
          device: { demo: <FirmwareDemo />, code: "FirmwareDemo" },
        }}
        caption="Where the track's words are not enough, say what follows above it."
      >
        <PublishProjectDemo />
      </Stage>

      <Stage
        title="Disabled"
        tier="responsive"
        code="PublishDemo"
        caption="It is 44 tall, and grows to 56 on a coarse pointer, because a finger does the sliding. Disabled is flat, skipped by Tab and ignores the pointer; its words stay readable, because they still say what it would do."
        byWorld={{
          press: { demo: <PublishDemo />, caption: "Disabled is flat, skipped by Tab and ignores the pointer. Its words stay readable, because they still say what it would do." },
          device: { demo: <SendTakesDemo />, code: "SendTakesDemo" },
        }}
      >
        <PublishDemo />
      </Stage>

      {matte && (
        <Stage
          title="Delete"
          tier="responsive"
          code="DeleteDemo"
          caption="A slide that deletes says so with danger: the slab is red and pulls the red across the track, and the words over it turn white, so they read the whole way. Every other slide stays as it was."
        >
          <DeleteDemo />
        </Stage>
      )}

      {material === "device" && (
        <Stage
          title="Delete, under a cover"
          tier="responsive"
          code="CoveredDeleteDemo"
          caption="method=&quot;cover&quot; keeps a red key under a clear cover. The first press lifts the cover, the second one deletes. Do nothing and the cover falls shut after four seconds; Escape shuts it at once, and so does moving focus away. A double click only opens it. The words on the key say which press comes next."
        >
          <CoveredDeleteDemo />
        </Stage>
      )}

      <Stage
        title="Hold to confirm"
        tier="responsive"
        code="HoldDemo"
        byWorld={{ matte: { demo: <HoldPublishDemo />, code: "HoldPublishDemo" } }}
        caption="method=&quot;hold&quot; swaps the track for a button. Press and hold it, with a mouse, a finger, or Space or Enter: the ink fills it from the left, its words turning to paper as it passes. Let go early and the ink runs back, with nothing changed. Full, it confirms once and says Done. Under reduced motion a single press confirms."
      >
        <HoldDemo />
      </Stage>

      <TryIt of="Confirm" component={Confirm} key={tried} props={{ label: tried, className: "max-w-sm" }} controls={[{ name: "label", type: "text" }, { name: "method", options: material === "device" ? ["slide", "hold", "cover"] : ["slide", "hold"] }, "disabled"]} />
    </Page>
  );
}
