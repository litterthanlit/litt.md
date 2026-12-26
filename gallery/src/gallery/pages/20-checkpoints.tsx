import { useCallback, useRef, useState } from "react";
import { Checkpoints } from "@/components/checkpoints";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "checkpoints",
  title: "Checkpoints",
  lede: "An agent's turns as checkpoints, and a Now line you pull back up through them to undo what came after.",
  ledeByWorld: {
    flat: "Drag Now up past the last good run, or use the arrow keys, to preview which changes will be undone.",
    device: "Pick the turn to go back to on a tape, then Rewind.",
  },
  order: 1.0000003,
  group: "Agents",
  verbs: ["drag", "press", "watch"],
  worlds: ["flat", "device"],
  summary:
    "Seven turns of an agent fixing checkout, a line each on the page: what it did, the file in ink, and what it changed or what the tests said. The tests passed, then the agent rewrote the database file and deleted the cache. Pull Now up past those two turns and the footer says in words what Rewind undoes; Rewind does it and Redo takes it back. There are no times and no figure: the Now line leads. It belongs to Depth.",
  summaryByWorld: {
    device: "Seven turns of an agent fixing checkout on a tape with a red HEAD needle, and a list under it: what it did, and what it changed or what the tests said. Pick the turn to go back to and the footer says in words how many turns a rewind undoes; the turns it would undo are muted and struck through. Rewind moves HEAD there and Redo brings the turns back.",
  },
  movesByWorld: {
    device: "Nothing moves at rest. Picking a turn moves the selection bar to its row and a blue marker along the tape; Rewind steps the needle to that turn in one move on the instant tier, with Device's key voice, and Redo steps it back to the newest. Under reduced motion every move is at once.",
  },
  tiers: ["instant", "responsive", "expressive"],
  mechanism:
    "Now is an ink line under the newest turn with its grip over the rows. Dragged, it follows the hand 1:1; each turn it passes turns grey and struck through (never faded) and its mark turns back a full circle in step with it, and the footer says what Rewind undoes. Let go and the line springs to the nearest turn on the expressive spring. Rewind fades the undone turns out and the footer glides up after them; Redo brings them back. Under reduced motion the line lands at once and the marks stay still.",
};

export const docs: PageDocs = {
  components: ["checkpoints"],
  exports: ["Checkpoints"],
  usage: `import { Checkpoints } from "@/components/checkpoints";

<Checkpoints
  label="Fix checkout retry"
  checkpoints={[
    { id: "1", kind: "edit", target: "checkout/pay.tsx", added: 14, removed: 3 },
    { id: "2", kind: "run", target: "pnpm test checkout", added: 0, removed: 0 },
  ]}
  onRewind={(turns) => console.log("restore", turns)}
  onRedo={(turns) => console.log("reapply", turns)}
/>`,
  use: [
    "Undoing the last few turns of an agent's session, with what that undoes said in words before you commit to it.",
    "Going back to the last checkpoint where the tests passed.",
  ],
  skip: [
    "Another world's page. Checkpoints belongs to Depth and needs data-material=\"flat\" on <html>.",
    "A git history with branches. Use a commit graph.",
    "A single undo. An undo button is enough.",
  ],
  skipByWorld: {
    device: ["A git history with branches. Use a commit graph.", "A single undo. An undo button is enough."],
  },
  keyboard: [
    [["Tab"], "Moves to Now, then to Rewind or Redo once they show: Rewind after Now has moved back, Redo after a rewind."],
    [["↑", "↓"], "On Now: moves it a turn up (undo one more) or down."],
    [["Page Up", "Page Down"], "On Now: moves it three turns."],
    [["Home", "End"], "On Now: back to the latest turn, or all the way to the start."],
    [["Enter"], "On Now: rewinds to it."],
  ],
  a11yByWorld: {
    device: [
      "The turns are a listbox with one tab stop; Up and Down move the pick, Home and End go to the ends, Enter rewinds.",
      "A turn a rewind would undo is struck through and grey; the footer says how many in words.",
      "Rewind is disabled with nothing to undo. Picking, rewinding and redoing each announce once in a polite status region.",
    ],
  },
  a11y: [
    "Now is a native slider whose value is the number of turns to undo, and whose value text names the turn it goes back to.",
    "Each turn says it is to be undone in words to a screen reader, never by its dimming alone.",
    "At rest there is only the list and Now. Once Now moves back the footer says what Rewind undoes in words (\"Undoes three turns\"), and after a rewind it says what was undone and offers Redo. Redo returns focus to Now.",
    "The section and its list are named by `label`, which Depth does not draw.",
    "Moving Now, rewinding and redoing each announce once in a polite status region.",
  ],
};

/* The ghost hand: real pointer coordinates, so the drag runs through the part's own handlers. Not trusted, so a real
   hand stops it. */
function ghost(target: EventTarget, type: string, x: number, y: number) {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, clientX: x, clientY: y }));
}
const ROW = 36;

/** The take, in steps of 100ms: grab Now, pull it up past three turns, ease back to two, let go, rewind, redo. */
function RewindTake() {
  const [run, setRun] = useState(0);
  const root = useRef<HTMLDivElement | null>(null);
  const grip = useRef<{ x: number; y: number; scale: number } | null>(null);

  const self = useSelfRun(
    (n) => {
      const el = root.current;
      if (!el) return;
      const t = n % 120;
      const pill = el.querySelector<HTMLElement>('[role="slider"]');
      const list = pill?.parentElement?.parentElement; /* the Now line, then the list it runs across */
      if (t === 10 && pill && list) {
        const r = pill.getBoundingClientRect();
        const scale = list.getBoundingClientRect().height / list.offsetHeight || 1;
        grip.current = { x: r.left + r.width / 2, y: r.top + r.height / 2, scale };
        ghost(pill, "pointerdown", grip.current.x, grip.current.y);
      }
      const g = grip.current;
      /* 11–30: up three and a half turns, ease out; 31–38: back down to two. */
      if (g && t > 10 && t <= 38) {
        const p = t <= 30 ? 1 - (1 - (t - 10) / 20) ** 2 : 1;
        const back = t > 30 ? ((t - 30) / 8) * 1.4 : 0;
        ghost(window, "pointermove", g.x, g.y - (3.4 * p - back) * ROW * g.scale);
      }
      if (g && t === 40) {
        ghost(window, "pointerup", g.x, g.y - 2 * ROW * g.scale);
        grip.current = null;
      }
      if (!pill && t === 20) el.querySelectorAll<HTMLElement>('[role="option"]')[4]?.click();
      if (t === 58) [...el.querySelectorAll("button")].find((b) => b.textContent === "Rewind")?.click();
      if (t === 92) [...el.querySelectorAll("button")].find((b) => b.textContent === "Redo")?.click();
      if (t === 119) setRun((r) => r + 1);
    },
    { every: 100, first: 100 },
  );
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      root.current = el;
      self.ref(el);
    },
    [self],
  );

  return (
    <div ref={ref} className="grid w-full justify-items-center">
      <RewindDemo key={run} />
    </div>
  );
}

function RewindDemo() {
  return <Checkpoints />;
}

export default function CheckpointsPage() {
  const [take, setTake] = useState(0);
  return (
    <Page meta={meta} docs={docs} tile={<RewindTake />}>
      <Stage
        title="Rewind past the last good run"
        tier="expressive"
        caption="The tests passed, then the agent kept going. Pull Now up two turns, then Rewind."
        code="RewindDemo"
        onReplay={() => setTake((n) => n + 1)}
      >
        <RewindTake key={take} />
      </Stage>
    </Page>
  );
}
