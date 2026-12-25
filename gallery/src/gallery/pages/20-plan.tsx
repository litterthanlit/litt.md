import { useEffect, useState } from "react";
import type { StepStatus } from "@/components/icons";
import { Plan, type PlanStep } from "@/components/plan";
import { DeviceProvider } from "@/motion";
import { ToolCall } from "@/components/tool-call";
import { Page, Stage, useReplay, type PageDocs, type PageMeta } from "../kit";
import { useLoop } from "../tile";

export const meta: PageMeta = {
  id: "plan",
  title: "Plan",
  lede: "An agent's steps, ticked off as it works.",
  order: 11.07,
  group: "Agents",
  verbs: ["watch", "open"],
  summary:
    "An agent's steps for a task, on the page with no card and no rail. One grey line says how far it has got in words (\"Three of seven done\"), and under it the step that is running stands in ink at weight. Press the line to open every step: done steps are grey with a tick, waiting steps are grey with an empty ring, and a failed or skipped step says so in a word. There are no times.",
  tiers: ["instant"],
  mechanism: "A status swaps at once and only its color fades. Nothing arrives on its own: the list opens when you press the line.",
};

export const docs: PageDocs = {
  components: ["plan"],
  exports: ["Plan"],
  usage: `import { useState } from "react";
import { Plan, type PlanStep } from "@/components/plan";

// Hold the steps in state and change a status in place as the agent works.
const [steps, setSteps] = useState<PlanStep[]>([
  { label: "Read the layout of the Northwind site", status: "done" },
  { label: "Run the build", status: "running", detail: "Building 12 pages" },
  { label: "Publish a preview", status: "pending" },
]);

<Plan label="Move the Northwind site to the new grid" steps={steps} />

// A detail is one grey line under a step, shown while it runs or fails.
{ label: "Run the build", status: "failed", detail: "Build failed: font file missing" }
// A step the agent will not run is skipped.
{ label: "Compress the case study videos", status: "skipped" }`,
  use: [
    "An agent has a list of steps for a task and the person wants to see where it is. It sits on the page in the agent's turn, or in a panel you draw beside the chat.",
    "The plan changes while the agent works. Add a step to the array and it is there; nothing slides in.",
    "A step can fail or be skipped. Each says so in a word, and the detail line gives the reason while it runs or fails.",
    "The count is the steps that are done over all the steps, said once in words above the list. A failed or a skipped step does not count, so a plan with a skipped step ends one short, and the step says Skipped.",
    "A screen reader user should hear the plan move. A polite live region says which step started, which one failed and when the plan is done, and it stays quiet when the plan first appears.",
  ],
  skip: [
    "The steps are a checklist the person ticks off. Use a Checkbox group, because nothing here takes input.",
    "You need times, bars sized by how long each step took or filters over a long log. A plan is a list of intentions and keeps no clock.",
    "It is one number filling toward a limit, such as storage. Use Meter.",
    "You want the running step to spin, pulse or shimmer. Matter does not animate a status. The running step is a half-filled circle and the words say the rest.",
    "You want to show what a step did, with its input and output. Use Tool call, and let the plan stay a list of intentions.",
  ],
  keyboard: [
    [["Tab"], "Moves to the grey line above the list. The steps are not controls."],
    [["Enter", "Space"], "Opens or closes the whole list."],
  ],
  a11y: [
    "The grey line is a button with aria-expanded that points to the list. Its words read as a sentence: \"Move the Northwind site to the new grid, Three of seven done\".",
    "The steps are an ordered list named by the label. The list keeps role=\"list\", because Safari drops the semantics of a list without bullets.",
    "Each step reads its label, then its status from hidden text: \"Run the build, failed\". The visible \"Failed\" and \"Skipped\" are hidden from assistive tech, so the status is said once.",
    "The running step has aria-current=\"step\", so it is the one a screen reader's \"current\" jump lands on.",
    "A polite status region says \"Step 4 of 7: Run the build\" when the running step changes, \"Step 4 of 7 failed: Run the build\" when a step fails, and \"Plan done\" when every step is done or skipped. It never speaks on the first render, so a plan loaded from history is silent, and it never reads a detail line.",
    "Status is never color alone. Each mark has its own shape (an empty circle, a half circle, a check, an x, a dashed circle), and failed and skipped are also words. Only the failed icon takes a status color.",
    "Text is the small size in fg, fg-muted or fg-subtle and the caption in fg-subtle, which pass 4.5:1 on the canvas and on a panel in both themes. A done step steps back to grey and is never struck through, so it stays easy to read.",
    "The line grows to 44px on a coarse pointer. Under reduced motion the color fades are instant.",
  ],
};

/* ---------------------------------------------------------------- the demos' clock

   A demo is a list of frames, and a frame is what every step looks like at one moment. The clock moves to the next
   frame on a timer and stops on the last one. A Replay remounts the demo, so the clock starts again. A demo that
   leads its page rests on one readable moment (`rest`) and plays only when it is replayed. */

function useFrame(count: number, ms: number, rest?: number) {
  const [frame, setFrame] = useState(rest ?? 0);
  useEffect(() => {
    if (rest !== undefined || frame >= count - 1) return;
    const timer = setTimeout(() => setFrame((f) => f + 1), ms);
    return () => clearTimeout(timer);
  }, [frame, count, ms, rest]);
  return frame;
}

/* ---------------------------------------------------------------- data */

const MOVE = [
  { id: "read", label: "Read the layout of the Northwind site" },
  { id: "map", label: "Map its sections to the 12-column grid" },
  { id: "rebuild", label: "Rebuild the hero and the project pages" },
  { id: "build", label: "Run the build" },
  { id: "check", label: "Check the pages at 390 and 1440 wide" },
  { id: "preview", label: "Publish a preview" },
  { id: "send", label: "Send the link to Priya" },
];

/** Frame 0 has the first step running, and each frame after finishes one more. The last frame has every step done. */
function moveSteps(frame: number): PlanStep[] {
  return MOVE.map((step, i) => ({ ...step, status: i < frame ? "done" : i === frame ? "running" : "pending", detail: step.id === "build" ? "Building 12 pages" : undefined }));
}

const ATLAS = [
  { id: "read", label: "Read the layout of the Atlas portfolio" },
  { id: "map", label: "Map its sections to the 12-column grid" },
  { id: "video", label: "Compress the case study videos" },
  { id: "build", label: "Run the build" },
  { id: "preview", label: "Publish a preview" },
  { id: "send", label: "Send the link to Maya" },
];

/** What every Atlas step looks like at each moment: the videos are skipped, then the build fails. */
const ATLAS_FRAMES: StepStatus[][] = [
  ["running", "pending", "pending", "pending", "pending", "pending"],
  ["done", "running", "pending", "pending", "pending", "pending"],
  ["done", "done", "running", "pending", "pending", "pending"],
  ["done", "done", "skipped", "running", "pending", "pending"],
  ["done", "done", "skipped", "failed", "pending", "pending"],
];

function atlasSteps(frame: number): PlanStep[] {
  return ATLAS.map((step, i) => ({
    ...step,
    status: ATLAS_FRAMES[frame][i],
    detail: step.id === "build" && ATLAS_FRAMES[frame][i] === "failed" ? "Build failed: font file missing" : undefined,
  }));
}

/** The Halo plan, with the step Matter adds last. */
const HALO = [
  { id: "read", label: "Read the Halo case study" },
  { id: "images", label: "Swap in the new hero images" },
  { id: "build", label: "Run the build" },
  { id: "preview", label: "Publish a preview" },
  { id: "send", label: "Send the preview to Ines" },
];

/** Four steps at first. In the fifth moment Matter adds a last one while the preview publishes. */
const HALO_FRAMES: StepStatus[][] = [
  ["running", "pending", "pending", "pending"],
  ["done", "running", "pending", "pending"],
  ["done", "done", "running", "pending"],
  ["done", "done", "done", "running"],
  ["done", "done", "done", "running", "pending"],
  ["done", "done", "done", "done", "running"],
  ["done", "done", "done", "done", "done"],
];

function haloSteps(frame: number): PlanStep[] {
  return HALO_FRAMES[frame].map((status, i) => ({ ...HALO[i], status }));
}

/* ---------------------------------------------------------------- demos */

function MoveDemo({ replayed = false }: { replayed?: boolean }) {
  const frame = useFrame(MOVE.length + 1, 1400, replayed ? undefined : 3);
  return (
    <div className="min-h-72 w-fit max-w-full min-w-0">
      <Plan label="Move the Northwind site to the new grid" steps={moveSteps(frame)} defaultOpen />
    </div>
  );
}

function FailedDemo() {
  const frame = useFrame(ATLAS_FRAMES.length, 1400);
  return (
    <div className="w-full max-w-md">
      <Plan label="Move the Atlas portfolio to the new grid" steps={atlasSteps(frame)} />
    </div>
  );
}

function PanelDemo() {
  const frame = useFrame(HALO_FRAMES.length, 1600);
  return (
    <div className="@container w-full">
      <div className="grid grid-cols-1 items-start gap-8 @2xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid grid-cols-1 content-start gap-6">
          <p className="matter-raised ml-auto max-w-[80%] rounded-surface px-4 py-3 text-body text-fg in-[[data-material=flat]]:rounded-surface in-[[data-material=flat]]:bg-(--flat-bubble) in-[[data-material=flat]]:shadow-none in-[[data-material=matte]]:bg-fg in-[[data-material=matte]]:text-canvas in-[[data-material=matte]]:shadow-none">
            Halo wants the case study live today. Swap in the new hero images and publish a preview.
          </p>
          <p className="max-w-[68ch] text-body text-fg-muted in-[[data-material=matte]]:text-fg">
            On it. The steps are in the panel. If the build needs another one, I will add it there.
          </p>
        </div>
        <div>
          <Plan label="Update the Halo case study" steps={haloSteps(frame)} />
        </div>
      </div>
    </div>
  );
}

function PhoneDemo() {
  return (
    <div className="mx-auto w-full max-w-[22.375rem]">
      <div className="rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0 in-[[data-material=matte]]:bg-surface-1">
        <DeviceProvider mode="phone">
          <div className="grid gap-6">
            <p className="matter-raised ml-auto max-w-[85%] rounded-surface px-4 py-3 text-body text-fg in-[[data-material=flat]]:rounded-surface in-[[data-material=flat]]:bg-(--flat-bubble) in-[[data-material=flat]]:shadow-none in-[[data-material=matte]]:bg-fg in-[[data-material=matte]]:text-canvas in-[[data-material=matte]]:shadow-none">Move the Northwind site to the new grid.</p>
            <div className="grid gap-3">
              <p className="text-body text-fg-muted in-[[data-material=matte]]:text-fg">Here is the plan. I am on the build.</p>
              <Plan
                label="Move the Northwind site to the new grid"
                steps={[
                  { label: "Read the layout of the Northwind site", status: "done" },
                  { label: "Map its sections to the 12-column grid", status: "done" },
                  { label: "Rebuild the hero and the project pages for the new grid", status: "done", detail: "Hero and 6 project pages" },
                  { label: "Run the build", status: "running", detail: "Building 12 pages" },
                  { label: "Check the pages at 390 and 1440 wide", status: "pending" },
                  { label: "Publish a preview", status: "pending" },
                  { label: "Send the link to Priya", status: "pending" },
                ]}
              />
            </div>
          </div>
        </DeviceProvider>
      </div>
    </div>
  );
}

/** A finished deploy read as a history: each step done, with how long it took, and the one that failed with its reason. */
const DEPLOY_RUN: PlanStep[] = [
  { label: "Clone the repository", status: "done" },
  { label: "Restore the build cache", status: "done" },
  { label: "Run the build commands", status: "done" },
  { label: "Upload the build output", status: "done" },
  { label: "Assign atelier-nord.com", status: "failed", detail: "The domain points at another project" },
];

function HistoryDemo() {
  return (
    <div className="w-full max-w-md">
      <Plan label="Publish the Halo case study" steps={DEPLOY_RUN} />
    </div>
  );
}

/* ---------- the overview's tile ---------- */

const RUN: ({ id: string; label: string; doing: string; did: string; target: string; seconds: number })[] = [
  { id: "read", label: "Read the layout of the Northwind site", doing: "Reading", did: "Read", target: "src/app/layout.tsx", seconds: 0.2 },
  { id: "grid", label: "Move the case studies to the new grid", doing: "Editing", did: "Edited", target: "src/pages/work.tsx", seconds: 1.4 },
  { id: "build", label: "Run the build", doing: "Running", did: "Ran", target: "npm run build", seconds: 31 },
  { id: "preview", label: "Publish a preview", doing: "Publishing", did: "Published", target: "northwind-git-grid-halo-studio.vercel.app", seconds: 4 },
];

/** While the pointer rests on the tile, the plan works through its steps with a tool call for each, holds the finished
    turn, then starts again. At rest it shows the finished plan. */
function PlanTile() {
  const total = RUN.length + 2; // each step, then two beats on the finished plan
  const [ref, step] = useLoop<HTMLDivElement>(total, 1400, RUN.length);
  const steps: PlanStep[] = RUN.map(({ label }, i) => ({ label, status: i < step ? "done" : i === step ? "running" : "pending" }));
  return (
    <div ref={ref} className="grid w-full max-w-md gap-6">
      <Plan label="Move the Northwind site to the new grid" steps={steps} />
      <div className="grid min-h-44 content-start gap-1 border-t border-line pt-4">
        {RUN.slice(0, step + 1).map((s, i) =>
          i < step ? (
            <ToolCall key={s.id} status="done" action={s.did} target={s.target} />
          ) : (
            <ToolCall key={s.id} status="running" action={s.doing} target={s.target} />
          ),
        )}
      </div>
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): Matter cleans up a card, exports a scene and mixes a take ---------- */

const CARD_A = [
  { id: "read", label: "Read the takes on Card A" },
  { id: "peaks", label: "Find the peaks over −1 dBFS" },
  { id: "normalize", label: "Normalize take_02, take_04 and take_06" },
  { id: "check", label: "Check them against the boom" },
  { id: "slate", label: "Write the slate" },
  { id: "offload", label: "Offload to the library" },
  { id: "send", label: "Send the sound report to Tom" },
];

/** Frame 0 has the first step running, and each frame after finishes one more. The last frame has every step done. */
function cardSteps(frame: number): PlanStep[] {
  return CARD_A.map((step, i) => ({ ...step, status: i < frame ? "done" : i === frame ? "running" : "pending" }));
}

const SCENE_12 = [
  { id: "read", label: "Read the takes of Scene 12" },
  { id: "lay", label: "Lay up the circled takes" },
  { id: "denoise", label: "Denoise the room tone" },
  { id: "render", label: "Render the stems" },
  { id: "write", label: "Write them to Card B" },
  { id: "send", label: "Send the stems to Tom" },
];

/** Scene 12's export uses the same moments as Atlas's: the room tone is skipped, then the render fails. */
function sceneSteps(frame: number): PlanStep[] {
  return SCENE_12.map((step, i) => ({
    ...step,
    status: ATLAS_FRAMES[frame][i],
    detail: step.id === "render" && ATLAS_FRAMES[frame][i] === "failed" ? "Export failed: Card B is full" : undefined,
  }));
}

/** The mix plan, with the step Matter adds last. It runs on the Halo frames. */
const MIX = [
  { id: "read", label: "Read take_04.wav" },
  { id: "level", label: "Level the boom and the lavs" },
  { id: "render", label: "Render the mix" },
  { id: "export", label: "Export Mix · take_04" },
  { id: "send", label: "Send the mix to Ines" },
];

function mixSteps(frame: number): PlanStep[] {
  return HALO_FRAMES[frame].map((status, i) => ({ ...MIX[i], status }));
}

function CardDemo({ replayed = false }: { replayed?: boolean }) {
  const frame = useFrame(CARD_A.length + 1, 1400, replayed ? undefined : 2);
  return (
    <div className="min-h-72 w-fit max-w-full min-w-0">
      <Plan label="Clean up the takes on Card A" steps={cardSteps(frame)} defaultOpen />
    </div>
  );
}

function SceneFailedDemo() {
  const frame = useFrame(ATLAS_FRAMES.length, 1400);
  return (
    <div className="w-full max-w-md">
      <Plan label="Export Scene 12 for the edit" steps={sceneSteps(frame)} />
    </div>
  );
}

function MixPanelDemo() {
  const frame = useFrame(HALO_FRAMES.length, 1600);
  return (
    <div className="@container w-full">
      <div className="grid grid-cols-1 items-start gap-8 @2xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid grid-cols-1 content-start gap-6">
          <p className="matter-raised ml-auto max-w-[80%] rounded-surface px-4 py-3 text-body text-fg in-[[data-material=flat]]:rounded-surface in-[[data-material=flat]]:bg-(--flat-bubble) in-[[data-material=flat]]:shadow-none">
            The director wants take_04 tonight. Level the boom and the lavs and export a mix.
          </p>
          <p className="max-w-[68ch] text-body text-fg-muted">
            On it. The steps are in the panel. If the export needs another one, I will add it there.
          </p>
        </div>
        <div>
          <Plan label="Mix take_04 for the director" steps={mixSteps(frame)} />
        </div>
      </div>
    </div>
  );
}

function CardPhoneDemo() {
  return (
    <div className="mx-auto w-full max-w-[22.375rem]">
      <div className="rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0">
        <DeviceProvider mode="phone">
          <div className="grid gap-6">
            <p className="matter-raised ml-auto max-w-[85%] rounded-surface px-4 py-3 text-body text-fg in-[[data-material=flat]]:rounded-surface in-[[data-material=flat]]:bg-(--flat-bubble) in-[[data-material=flat]]:shadow-none">Clean up the takes on Card A.</p>
            <div className="grid gap-3">
              <p className="text-body text-fg-muted">Here is the plan. I am on the normalize.</p>
              <Plan
                label="Clean up the takes on Card A"
                steps={[
                  { label: "Read the takes on Card A", status: "done" },
                  { label: "Find the peaks over −1 dBFS", status: "done", detail: "3 takes clip" },
                  { label: "Normalize take_02, take_04 and take_06 to −1 dBFS", status: "running", detail: "3 takes, 06M 12S" },
                  { label: "Check them against the boom", status: "pending" },
                  { label: "Write the slate", status: "pending" },
                  { label: "Offload to the library", status: "pending" },
                  { label: "Send the sound report to Tom", status: "pending" },
                ]}
              />
            </div>
          </div>
        </DeviceProvider>
      </div>
    </div>
  );
}

const CARD_RUN: ({ id: string; label: string; doing: string; did: string; target: string; seconds: number })[] = [
  { id: "read", label: "Read the takes on Card A", doing: "Reading", did: "Read", target: "take_04.wav", seconds: 0.2 },
  { id: "peaks", label: "Find the peaks over −1 dBFS", doing: "Searching", did: "Searched", target: "peaks over −1 dBFS", seconds: 1.4 },
  { id: "normalize", label: "Normalize the takes that clip", doing: "Running", did: "Ran", target: "rec normalize --card A", seconds: 4.2 },
  { id: "offload", label: "Offload to the library", doing: "Offloading", did: "Offloaded", target: "Card A to the library", seconds: 31 },
];

/** While the pointer rests on the tile, the plan works through its steps with a tool call for each, holds the finished
    turn, then starts again. At rest it shows the finished plan. */
function CardPlanTile() {
  const total = CARD_RUN.length + 2; // each step, then two beats on the finished plan
  const [ref, step] = useLoop<HTMLDivElement>(total, 1400, CARD_RUN.length);
  const steps: PlanStep[] = CARD_RUN.map(({ label }, i) => ({ label, status: i < step ? "done" : i === step ? "running" : "pending" }));
  return (
    <div ref={ref} className="grid w-full max-w-md gap-6">
      <Plan label="Clean up the takes on Card A" steps={steps} />
      <div className="grid min-h-44 content-start gap-1 border-t border-line pt-4">
        {CARD_RUN.slice(0, step + 1).map((s, i) =>
          i < step ? (
            <ToolCall key={s.id} status="done" action={s.did} target={s.target} />
          ) : (
            <ToolCall key={s.id} status="running" action={s.doing} target={s.target} />
          ),
        )}
      </div>
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): getting this week's issue ready ---------- */

const ISSUE_STEPS = [
  { id: "posts", label: "Gather the week's posts" },
  { id: "outtake", label: "Pick a picture that did not make it" },
  { id: "opening", label: "Draft the opening lines for you to change" },
  { id: "smaller", label: "Make the pictures smaller for email" },
  { id: "links", label: "Check every link" },
  { id: "test", label: "Send a test to you" },
  { id: "schedule", label: "Schedule it for Friday at 9:00" },
];

function issueSteps(frame: number): PlanStep[] {
  return ISSUE_STEPS.map((step, i) => ({ ...step, status: i < frame ? "done" : i === frame ? "running" : "pending" }));
}

function IssueReadyDemo({ replayed = false }: { replayed?: boolean }) {
  const frame = useFrame(ISSUE_STEPS.length + 1, 1400, replayed ? undefined : 2);
  return (
    <div className="min-h-72 w-fit max-w-full min-w-0">
      <Plan label="Get issue 14 ready" steps={issueSteps(frame)} defaultOpen />
    </div>
  );
}

const ISSUE_RUN: ({ id: string; label: string; doing: string; did: string; target: string; seconds: number })[] = [
  { id: "posts", label: "Gather the week's posts", doing: "Reading", did: "Read", target: "posts/spring", seconds: 0.4 },
  { id: "opening", label: "Draft the opening lines", doing: "Writing", did: "Wrote", target: "letter/issue-14.md", seconds: 2.1 },
  { id: "smaller", label: "Make the pictures smaller", doing: "Resizing", did: "Resized", target: "6 pictures", seconds: 6 },
  { id: "test", label: "Send a test to you", doing: "Sending", did: "Sent", target: "hello@example.com", seconds: 3 },
];

function IssuePlanTile() {
  const total = ISSUE_RUN.length + 2; // each step, then two beats on the finished plan
  const [ref, step] = useLoop<HTMLDivElement>(total, 1400, ISSUE_RUN.length);
  const steps: PlanStep[] = ISSUE_RUN.map(({ label }, i) => ({ label, status: i < step ? "done" : i === step ? "running" : "pending" }));
  return (
    <div ref={ref} className="grid w-full max-w-md gap-6">
      <Plan label="Get issue 14 ready" steps={steps} />
      <div className="grid min-h-44 content-start gap-1 border-t border-line pt-4">
        {ISSUE_RUN.slice(0, step + 1).map((s, i) =>
          i < step ? (
            <ToolCall key={s.id} status="done" action={s.did} target={s.target} />
          ) : (
            <ToolCall key={s.id} status="running" action={s.doing} target={s.target} />
          ),
        )}
      </div>
    </div>
  );
}

export default function PlanPage() {
  const [moveKey, replayMove] = useReplay();
  const [failedKey, replayFailed] = useReplay();
  const [panelKey, replayPanel] = useReplay();
  return (
    <Page meta={meta} docs={docs} tile={<PlanTile />} tileByWorld={{ device: <CardPlanTile />, flat: <IssuePlanTile /> }}>
      <Stage
        title="Moving a site, step by step"
        tier="instant"
        size="lg"
        code="MoveDemo"
        onReplay={replayMove}
        byWorld={{
          flat: {
            demo: (
              <div key={moveKey} className="grid w-full grid-cols-[minmax(0,1fr)] justify-items-center">
                <IssueReadyDemo replayed={moveKey > 0} />
              </div>
            ),
            title: "Getting an issue ready, step by step",
            code: "IssueReadyDemo",
            caption:
              "Matter gets issue 14 ready one step at a time; press Replay to watch it from the start. The line above the list says how far it has got in words, and the step that is running stands in ink at weight. The list is open here; press the line to fold it to the running step: done steps are grey with a tick and waiting steps are grey with an empty ring. When a status changes, the mark swaps at once and only its colors fade. A screen reader hears the step as it starts.",
          },
          device: {
            demo: (
              <div key={moveKey} className="grid w-full grid-cols-[minmax(0,1fr)] justify-items-center">
                <CardDemo replayed={moveKey > 0} />
              </div>
            ),
            title: "Cleaning up a card, step by step",
            code: "CardDemo",
            caption:
              "Matter works through Card A one step at a time; press Replay to watch it from the start. The line above the list says how far it has got in words, and the step that is running stands in full ink with a half-filled circle that never spins. The list is open here; press the line to fold it to the running step: done steps are muted with a check, and none is struck through. When a status changes, the mark swaps at once and only its tones fade. A screen reader hears the step as it starts.",
          },
        }}
        caption="Matter works through the Northwind move one step at a time; press Replay to watch it from the start. The line above the list says how far it has got in words, and the step that is running stands in ink at weight with a half-filled circle that never spins. The list is open here; press the line to fold it to the running step: done steps are grey with a tick, waiting steps are grey with an empty ring, and none is struck through. When a status changes, the mark swaps at once and only its colors fade. A screen reader hears the step as it starts."
      >
        <div key={moveKey} className="grid w-full grid-cols-[minmax(0,1fr)] justify-items-center">
          <MoveDemo replayed={moveKey > 0} />
        </div>
      </Stage>

      <Stage
        title="A skipped step and a failed one"
        tier="instant"
        size="lg"
        code="FailedDemo"
        onReplay={replayFailed}
        byWorld={{
          device: {
            demo: (
              <div key={failedKey} className="w-full">
                <SceneFailedDemo />
              </div>
            ),
            code: "SceneFailedDemo",
            caption:
              "Matter skips the room tone because Scene 12 has none, then the render fails. A skipped step is a dashed circle with Skipped in a word. A failed step has the x in red, the one place Device lets a fault show, keeps its label in ink and says Failed, with the reason on a grey detail line under it. Neither counts as done, so the line says Two of six done. A screen reader hears the failure when it happens.",
          },
        }}
        caption="Matter skips the video step because the site has none, then the build fails. A skipped step is a dashed circle with Skipped in a word. A failed step has the x in danger, keeps its label in ink and says Failed, with the reason on a grey detail line under it. A failure stays on the page even while the list is closed. Neither counts as done, so the line says Two of six done. A screen reader hears the failure when it happens."
      >
        <div key={failedKey} className="w-full">
          <FailedDemo />
        </div>
      </Stage>

      <Stage
        title="A finished run"
        tier="instant"
        size="lg"
        code="HistoryDemo"
        caption="A finished run reads as the same list. The line says Four of five done, and the step that failed stays on the page with its reason on a grey detail line. There are no times, no bars and no phases: the order and the words are the record. Press the line to read every step."
      >
        <HistoryDemo />
      </Stage>

      <Stage
        title="A plan that grows, beside the chat"
        tier="instant"
        size="lg"
        align="start"
        code="PanelDemo"
        onReplay={replayPanel}
        byWorld={{
          device: {
            demo: (
              <div key={panelKey} className="w-full">
                <MixPanelDemo />
              </div>
            ),
            code: "MixPanelDemo",
            caption:
              "The plan sits in a panel next to the chat. The panel is the caller's, and the plan inside it is the same list. While the mix exports, Matter adds a last step, so the line goes from Three of four done to Three of five done, in words. The new step is simply there: nothing slides in, and the steps above it do not move.",
          },
        }}
        caption="The plan sits in a panel next to the chat. The panel is the caller's, and the plan inside it is the same list. While the preview publishes, Matter adds a last step, so the line goes from Three of four done to Three of five done, in words. The new step is simply there: nothing slides in, and the steps above it do not move."
      >
        <div key={panelKey} className="w-full">
          <PanelDemo />
        </div>
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        align="start"
        code="PhoneDemo"
        byWorld={{ device: { demo: <CardPhoneDemo />, code: "CardPhoneDemo" } }}
        caption="On a phone the plan sits on the page in the agent's turn, with no card of its own. The line truncates, a long step label wraps under its first line, and a detail line stays in the label's column. The line grows to 44px on a finger."
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
