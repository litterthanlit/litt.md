import { useEffect, useState } from "react";
import { RunList, type AgentRun, type RunAction } from "@/components/run-list";
import { DeviceProvider } from "@/motion";
import { Page, Stage, TryIt, useReplay, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "run-list",
  title: "Run list",
  lede: "An agent's runs, the ones that need you first.",
  order: 11.09,
  group: "Agents",
  verbs: ["press", "select", "watch"],
  summary:
    "An agent's runs for a sidebar or an inbox: a mark, the title in ink and one grey line for each. The run that needs you comes first, its title at the title weight, and says so in a word; a failed run says Failed. A running run has a thin line under its row, and its percent shows when you point at it. Stop or Archive shows on hover or focus, and the open run is lifted. The filter is All or Needs you, with no counts and no times.",
  tiers: ["instant"],
  mechanism: "Nothing here moves on its own: a run the agent changes takes its new place at once. Colors fade on the instant tier, and the lifted row and the progress line change without gliding.",
};

export const docs: PageDocs = {
  components: ["run-list"],
  exports: ["RunList"],
  usage: `import { useState } from "react";
import { RunList, type AgentRun } from "@/components/run-list";

// Your runs, in your order. The list reads no clock and shows no times.
const [runs, setRuns] = useState<AgentRun[]>([
  { id: "halo", title: "Fix the Halo build", status: "needs-you", detail: "Approve npm run deploy", href: "/runs/halo" },
  { id: "world", title: "Creating your world", status: "running", detail: "Step 2 of 3", progress: 0.45, href: "/runs/world" },
  { id: "cosmos", title: "Import the Cosmos catalog", status: "done", detail: "1,240 products", href: "/runs/cosmos" },
]);
const [runId, setRunId] = useState("world");

<RunList
  runs={runs}
  selectedId={runId}
  onSelect={(run) => setRunId(run.id)}  // a row with an href is a link and calls this too
  onAction={(run, action) => (action === "stop" ? agent.stop(run.id) : setRuns((all) => all.filter((r) => r.id !== run.id)))}
/>`,
  use: [
    "An app runs agents in the background and the person needs to see them all: in a sidebar beside the chat, or as an inbox of their own.",
    "Some runs wait on the person, for an approval or a question. The list lifts them above the rest, in your order, and says Needs you in words.",
    "One run is open beside the list. Pass its id as selectedId and its row is lifted, and moves to the next row the person presses.",
    "A deploy history is the same list: each release is a run, and the build waiting to go live is the one that needs you.",
    "Runs can be stopped or put away. Pass onAction, and Stop shows on running rows and Archive on finished ones, as a button on hover or focus.",
  ],
  skip: [
    "You are showing one run and its steps. Use Run card, which a row here can open.",
    "The agent's steps for one task, ticked off as it works. Use Plan.",
    "The list is projects or pages, not runs. Use List.",
    "You want times on the rows, or rows sorted by time or re-sorted live. The list keeps your order and moves a run only when its status lifts it or drops it, and when something happened belongs to the run's own history.",
  ],
  keyboard: [
    [["Tab"], "Moves into the rows at the run you were last on, else the open run, else the first, then on past the list. The filter is its own stop before it."],
    [["ArrowDown", "ArrowUp"], "Moves to the next or the previous run."],
    [["Home", "End"], "Moves to the first or the last run."],
    [["ArrowRight", "ArrowLeft"], "Moves to the row's Stop or Archive, and back to the row."],
    [["Enter", "Space"], "Opens the run: calls onSelect, and follows its href when it has one."],
  ],
  a11y: [
    "The rows are a list named by the label. Each row is a button, or a link with an href, named by its title, its status line and its status: \"Fix the Halo build, Needs you, Approve npm run deploy\". A running, done or stopped run says its status in hidden text after the title.",
    "The open run's row has aria-current=\"true\". The lifted block behind it is decorative.",
    "A running run's percent is the row's description (\"40 percent\"), so a screen reader hears it with the row. The thin line is decorative, and the visible percent shows on hover or focus.",
    "Status is never color alone: the mark has its own shape, and needs you and failed are also words. Only the failed mark takes a status color.",
    "The rows are one Tab stop with a roving focus, so a long list costs one press to cross. Stop and Archive are named with the run (\"Stop Creating your world\"), reached with the right arrow, and shown while their row has focus.",
    "One polite status says \"Fix the Halo build needs you\", \"Move the Northwind site failed\" or \"Import the Cosmos catalog is done\" when a run changes into one of those. It never speaks on the first render, so a list loaded from history is quiet, and never for a run that only appears.",
    "When Stop or Archive had focus and its row leaves, focus moves to the row that takes its place. The filter is a Segmented group named \"Filter runs\", and an empty list says so in one line.",
    "Text is the small and caption sizes in fg, fg-muted and fg-subtle, which pass 4.5:1 on the page and on the lifted row in both themes. Rows are at least 56px, and Stop and Archive grow to 44px on a finger.",
  ],
};

/* ---------------------------------------------------------------- data */

const STUDIO: AgentRun[] = [
  { id: "world", title: "Creating your world", status: "running", detail: "Step 2 of 3", progress: 0.45 },
  { id: "halo", title: "Fix the Halo build", status: "needs-you", detail: "Approve npm run deploy" },
  { id: "framer", title: "Compress the Framer site images", status: "running", detail: "Step 3 of 5", progress: 0.62 },
  { id: "northwind", title: "Move the Northwind site", status: "failed", detail: "Step 4: font file missing" },
  { id: "cosmos", title: "Import the Cosmos catalog", status: "done", detail: "1,240 products" },
  { id: "atelier", title: "Rename the Atelier Nord pages", status: "stopped", detail: "At step 2 of 4" },
];

/** Stop and Archive, as an app would answer them: a stopped run says where it stopped, an archived one leaves. */
function useStudio(start: AgentRun[]) {
  const [runs, setRuns] = useState(start);
  const act = (run: AgentRun, action: RunAction) =>
    setRuns((all) =>
      action === "archive"
        ? all.filter((r) => r.id !== run.id)
        : all.map((r) => (r.id === run.id ? { ...r, status: "stopped", detail: r.detail && `At ${r.detail[0].toLowerCase()}${r.detail.slice(1)}`, progress: undefined } : r)),
    );
  return { runs, act };
}

/* What the agent does on its own, one frame at a time: the Halo build comes to need you, the Northwind move fails,
   the Cosmos import finishes, the world moves on a step, and the Halo deploy, once approved, runs. */
const LIVE: AgentRun[][] = [
  [
    { id: "world", title: "Creating your world", status: "running", detail: "Step 1 of 3", progress: 0.12 },
    { id: "framer", title: "Compress the Framer site images", status: "running", detail: "Step 3 of 5", progress: 0.62 },
    { id: "halo", title: "Fix the Halo build", status: "running", detail: "Step 3 of 4", progress: 0.7 },
    { id: "northwind", title: "Move the Northwind site", status: "running", detail: "Step 4 of 6", progress: 0.5 },
    { id: "cosmos", title: "Import the Cosmos catalog", status: "running", detail: "Step 2 of 2", progress: 0.86 },
  ],
];
const change = (frame: AgentRun[], id: string, next: Partial<AgentRun>) => frame.map((r) => (r.id === id ? { ...r, ...next } : r));
LIVE.push(change(LIVE[0], "halo", { status: "needs-you", detail: "Approve npm run deploy", progress: undefined }));
LIVE.push(change(LIVE[1], "northwind", { status: "failed", detail: "Step 4: font file missing", progress: undefined }));
LIVE.push(change(LIVE[2], "cosmos", { status: "done", detail: "1,240 products", progress: undefined }));
LIVE.push(change(LIVE[3], "world", { detail: "Step 2 of 3", progress: 0.45 }));
LIVE.push(change(LIVE[4], "halo", { status: "running", detail: "Step 4 of 4", progress: 0.9 }));

/** The frame the agent is on: it moves on by itself every `ms` and holds the last. A Replay remounts it from the first. */
function useFrame(count: number, ms: number) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (frame >= count - 1) return;
    const timer = setTimeout(() => setFrame((f) => f + 1), ms);
    return () => clearTimeout(timer);
  }, [frame, count, ms]);
  return frame;
}

const INBOX: AgentRun[] = [
  { id: "case", title: "Write the Halo case study from the launch notes", status: "needs-you", detail: "Pick one of three intros" },
  { id: "framer", title: "Compress every image on the Framer portfolio site", status: "running", detail: "Step 3 of 5, the project pages", progress: 0.62 },
  { id: "northwind", title: "Move the Northwind site to the new grid", status: "failed", detail: "Step 4: the build could not find Geist Mono" },
  { id: "cosmos", title: "Import the Cosmos catalog into the shop", status: "done", detail: "1,240 products, 3 skipped" },
  { id: "atelier", title: "Rename the Atelier Nord pages to the new names", status: "stopped", detail: "At step 2 of 4" },
];

/* ---------------------------------------------------------------- demos */

function SidebarDemo() {
  const { runs, act } = useStudio(STUDIO);
  const [runId, setRunId] = useState("world");
  const open = runs.find((r) => r.id === runId);
  return (
    <div className="grid w-full max-w-3xl grid-cols-1 items-start gap-8 md:grid-cols-[18rem_minmax(0,1fr)]">
      <RunList runs={runs} selectedId={runId} onSelect={(run) => setRunId(run.id)} onAction={act} />
      <div className="grid min-h-64 content-start gap-1 rounded-surface p-6 shadow-[inset_0_0_0_1px_var(--line)] max-md:hidden">
        {open ? (
          <>
            <p className="text-body font-title text-fg">{open.title}</p>
            <p className="text-small text-fg-muted">{open.detail}</p>
          </>
        ) : (
          <p className="text-small text-fg-muted">Pick a run to open it here.</p>
        )}
      </div>
    </div>
  );
}

function LiveDemo() {
  const frame = useFrame(LIVE.length, 1400);
  return (
    <div className="w-full max-w-72">
      <RunList runs={LIVE[frame]} selectedId="halo" />
    </div>
  );
}

function InboxDemo() {
  const { runs, act } = useStudio(INBOX);
  const [runId, setRunId] = useState("case");
  return (
    <div className="w-full max-w-64">
      <RunList label="Inbox" runs={runs} selectedId={runId} onSelect={(run) => setRunId(run.id)} onAction={act} />
    </div>
  );
}

const RELEASES: AgentRun[] = [
  { id: "4f9c2e1", title: "Add pricing page", status: "needs-you", detail: "4f9c2e1 · built in 1m 25s · Promote to live" },
  { id: "9a2b810", title: "Tighten cache headers", status: "done", detail: "9a2b810 · live" },
  { id: "c71d044", title: "Fix OAuth callback", status: "done", detail: "c71d044 · built in 1m 31s" },
  { id: "3e8f129", title: "Upgrade edge runtime", status: "failed", detail: "3e8f129 · build failed" },
];

function ReleasesDemo() {
  const [id, setId] = useState("9a2b810");
  return (
    <div className="w-full max-w-72">
      <RunList label="Releases" runs={RELEASES} selectedId={id} onSelect={(run) => setId(run.id)} />
    </div>
  );
}

function PhoneDemo() {
  const { runs, act } = useStudio(STUDIO);
  const [runId, setRunId] = useState("halo");
  return (
    <div className="mx-auto w-full max-w-[22.375rem]">
      <div className="rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line">
        <DeviceProvider mode="phone">
          <RunList runs={runs} selectedId={runId} onSelect={(run) => setRunId(run.id)} onAction={act} />
        </DeviceProvider>
      </div>
    </div>
  );
}

/** Try it holds the selection, so pressing a row opens it. */
function TryRunList(props: { label?: string }) {
  const [runId, setRunId] = useState("world");
  return (
    <div className="w-full max-w-72">
      <RunList {...props} runs={STUDIO} selectedId={runId} onSelect={(run) => setRunId(run.id)} onAction={() => {}} />
    </div>
  );
}

/* ---------- the overview's tile ---------- */

function RunTile() {
  const [runId, setRunId] = useState("world");
  return (
    <div className="w-full max-w-72">
      <RunList runs={STUDIO.slice(0, 2).concat(STUDIO[3])} selectedId={runId} onSelect={(run) => setRunId(run.id)} />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): Matter's runs on a shoot's takes and cards ---------- */

const SHOOT: AgentRun[] = [
  { id: "mix", title: "Mixing take_04", status: "running", detail: "Step 2 of 3", progress: 0.45 },
  { id: "lavs", title: "Fix the lavs that clip", status: "needs-you", detail: "Approve rec normalize --card A" },
  { id: "offload", title: "Offload Card A to the library", status: "running", detail: "Step 3 of 5", progress: 0.62 },
  { id: "stems", title: "Export the Scene 12 stems", status: "failed", detail: "Step 2: Card B is full" },
  { id: "report", title: "Write the sound report for day 4", status: "done", detail: "24 takes, 3 circled" },
  { id: "rename", title: "Rename the Scene 9 takes", status: "stopped", detail: "At step 2 of 4" },
];

/* What the agent does on its own: the lavs come to need you, the stems fail, the report finishes, the mix moves on a
   step, and the lavs, once approved, run. */
const SHOOT_LIVE: AgentRun[][] = [
  [
    { id: "mix", title: "Mixing take_04", status: "running", detail: "Step 1 of 3", progress: 0.12 },
    { id: "offload", title: "Offload Card A to the library", status: "running", detail: "Step 3 of 5", progress: 0.62 },
    { id: "lavs", title: "Fix the lavs that clip", status: "running", detail: "Step 3 of 4", progress: 0.7 },
    { id: "stems", title: "Export the Scene 12 stems", status: "running", detail: "Step 2 of 3", progress: 0.5 },
    { id: "report", title: "Write the sound report for day 4", status: "running", detail: "Step 2 of 2", progress: 0.86 },
  ],
];
SHOOT_LIVE.push(change(SHOOT_LIVE[0], "lavs", { status: "needs-you", detail: "Approve rec normalize --card A", progress: undefined }));
SHOOT_LIVE.push(change(SHOOT_LIVE[1], "stems", { status: "failed", detail: "Step 2: Card B is full", progress: undefined }));
SHOOT_LIVE.push(change(SHOOT_LIVE[2], "report", { status: "done", detail: "24 takes, 3 circled", progress: undefined }));
SHOOT_LIVE.push(change(SHOOT_LIVE[3], "mix", { detail: "Step 2 of 3", progress: 0.45 }));
SHOOT_LIVE.push(change(SHOOT_LIVE[4], "lavs", { status: "running", detail: "Step 4 of 4", progress: 0.9 }));

const SHOOT_INBOX: AgentRun[] = [
  { id: "slate", title: "Write the slate notes from the script supervisor's log", status: "needs-you", detail: "Pick one of two scene numbers" },
  { id: "offload", title: "Offload every card from day 4 to the library", status: "running", detail: "Step 3 of 5, Card C", progress: 0.62 },
  { id: "stems", title: "Export the Scene 12 stems for the edit", status: "failed", detail: "Step 2: Card B is full, 0.4 GB free" },
  { id: "report", title: "Write the sound report for day 4", status: "done", detail: "24 takes, 3 circled, 1 clipped" },
  { id: "rename", title: "Rename the Scene 9 takes to the new slate", status: "stopped", detail: "At step 2 of 4" },
];

function ShootSidebarDemo() {
  const { runs, act } = useStudio(SHOOT);
  const [runId, setRunId] = useState("mix");
  const open = runs.find((r) => r.id === runId);
  return (
    <div className="grid w-full max-w-3xl grid-cols-1 items-start gap-8 md:grid-cols-[18rem_minmax(0,1fr)]">
      <RunList runs={runs} selectedId={runId} onSelect={(run) => setRunId(run.id)} onAction={act} />
      <div className="grid min-h-64 content-start gap-1 rounded-surface p-6 shadow-[inset_0_0_0_1px_var(--line)] max-md:hidden">
        {open ? (
          <>
            <p className="text-body font-title text-fg">{open.title}</p>
            <p className="text-small text-fg-muted">{open.detail}</p>
          </>
        ) : (
          <p className="text-small text-fg-muted">Pick a run to open it here.</p>
        )}
      </div>
    </div>
  );
}

function ShootLiveDemo() {
  const frame = useFrame(SHOOT_LIVE.length, 1400);
  return (
    <div className="w-full max-w-72">
      <RunList runs={SHOOT_LIVE[frame]} selectedId="lavs" />
    </div>
  );
}

function ShootInboxDemo() {
  const { runs, act } = useStudio(SHOOT_INBOX);
  const [runId, setRunId] = useState("slate");
  return (
    <div className="w-full max-w-64">
      <RunList label="Inbox" runs={runs} selectedId={runId} onSelect={(run) => setRunId(run.id)} onAction={act} />
    </div>
  );
}

function ShootPhoneDemo() {
  const { runs, act } = useStudio(SHOOT);
  const [runId, setRunId] = useState("lavs");
  return (
    <div className="mx-auto w-full max-w-[22.375rem]">
      <div className="rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line">
        <DeviceProvider mode="phone">
          <RunList runs={runs} selectedId={runId} onSelect={(run) => setRunId(run.id)} onAction={act} />
        </DeviceProvider>
      </div>
    </div>
  );
}

function ShootRunTile() {
  const [runId, setRunId] = useState("mix");
  return (
    <div className="w-full max-w-72">
      <RunList runs={SHOOT.slice(0, 2).concat(SHOOT[3])} selectedId={runId} onSelect={(run) => setRunId(run.id)} />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): what Matter is doing for a small site ---------- */

const SITE_RUNS: AgentRun[] = [
  { id: "series", title: "Making the spring series page", status: "running", detail: "Step 2 of 3", progress: 0.45 },
  { id: "issue", title: "Get issue 14 ready", status: "needs-you", detail: "Approve the opening lines" },
  { id: "pictures", title: "Make the pictures smaller", status: "running", detail: "Step 3 of 5", progress: 0.62 },
  { id: "links", title: "Mend the old picture links", status: "failed", detail: "Step 2: a picture is missing" },
  { id: "alt", title: "Describe every picture for readers", status: "done", detail: "38 pictures" },
  { id: "tags", title: "Tag the garden posts", status: "stopped", detail: "At step 2 of 4" },
];

function SiteSidebarDemo() {
  const { runs, act } = useStudio(SITE_RUNS);
  const [runId, setRunId] = useState("series");
  const open = runs.find((r) => r.id === runId);
  return (
    <div className="grid w-full max-w-3xl grid-cols-1 items-start gap-8 md:grid-cols-[18rem_minmax(0,1fr)]">
      <RunList runs={runs} selectedId={runId} onSelect={(run) => setRunId(run.id)} onAction={act} />
      <div className="grid min-h-64 content-start gap-1 rounded-surface p-6 shadow-[inset_0_0_0_1px_var(--line)] max-md:hidden">
        {open ? (
          <>
            <p className="text-body font-title text-fg">{open.title}</p>
            <p className="text-small text-fg-muted">{open.detail}</p>
          </>
        ) : (
          <p className="text-small text-fg-muted">Pick a run to open it here.</p>
        )}
      </div>
    </div>
  );
}

function SiteRunTile() {
  const [runId, setRunId] = useState("series");
  return (
    <div className="w-full max-w-72">
      <RunList runs={SITE_RUNS.slice(0, 2).concat(SITE_RUNS[3]!)} selectedId={runId} onSelect={(run) => setRunId(run.id)} />
    </div>
  );
}

export default function RunListPage() {
  const [sidebarKey, resetSidebar] = useReplay();
  const [liveKey, replayLive] = useReplay();
  const [inboxKey, resetInbox] = useReplay();
  return (
    <Page meta={meta} docs={docs} tile={<RunTile />} tileByWorld={{ device: <ShootRunTile />, flat: <SiteRunTile /> }}>
      <Stage
        title="Runs in a sidebar"
        tier="instant"
        size="lg"
        align="start"
        code="SidebarDemo"
        onReplay={resetSidebar}
        replayLabel="Reset"
        byWorld={{
          flat: {
            demo: (
              <div key={sidebarKey} className="w-full">
                <SiteSidebarDemo />
              </div>
            ),
            title: "A site's runs in a sidebar",
            code: "SiteSidebarDemo",
            caption:
              "Six runs for a small site. This week's issue waits for your approval, so it sits first, its title at the title weight, with Needs you in a word. The others keep the order they came in and are grey. The open run is lifted, and the picture-links run says Failed. The pictures run, which is running, has a thin line under its row, and its percent shows when you point at it. Stop and Archive show when you point at a row or move to it. All and Needs you filter the list.",
          },
          device: {
            demo: (
              <div key={sidebarKey} className="w-full">
                <ShootSidebarDemo />
              </div>
            ),
            code: "ShootSidebarDemo",
            caption:
              "Six runs from the shoot. The lavs that clip wait for your approval, so that run sits first, with Needs you in a word, and the others keep the order they came in. The open run is lifted, and the stems run says Failed. A running run has a thin line under its row, and its percent shows when you point at it. Stop and Archive show when you point at a row or move to it. All and Needs you filter the list.",
          },
        }}
        caption="Six runs from the studio. The Halo build waits for your approval, so it sits first, its title at the title weight, with Needs you in a word, and the others keep the order they came in. The open run is lifted, and the Northwind move says Failed. A running run has a thin line under its row, and its percent shows when you point at it. Stop and Archive show when you point at a row or move to it. All and Needs you filter the list, and Needs you with nothing to answer says so in one grey line."
      >
        <div key={sidebarKey} className="w-full">
          <SidebarDemo />
        </div>
      </Stage>

      <Stage
        title="The agent moves the runs"
        tier="instant"
        size="lg"
        align="start"
        code="LiveDemo"
        onReplay={replayLive}
        byWorld={{
          device: {
            demo: (
              <div key={liveKey} className="w-full">
                <ShootLiveDemo />
              </div>
            ),
            code: "ShootLiveDemo",
            caption:
              "Here nobody touches the list. The lavs come to need you and jump to the top, the Scene 12 stems fail, the sound report finishes, and once the normalize is approved the lavs drop back among the rest. Each run moves to its new place at once, because motion answers a hand and no hand asked. Marks and words swap at once, tones fade on the instant tier, and a polite status says each run that needs you, failed or is done.",
          },
        }}
        caption="Here nobody touches the list. The Halo build comes to need you and jumps to the top, the Northwind move fails, the Cosmos import finishes, and once its deploy is approved the Halo build drops back among the rest. Each run moves to its new place at once, because motion answers a hand and no hand asked. Marks and words swap at once, colors fade on the instant tier, and a polite status says each run that needs you, failed or is done."
      >
        <div key={liveKey} className="w-full">
          <LiveDemo />
        </div>
      </Stage>

      <Stage
        title="A narrow inbox"
        tier="instant"
        align="start"
        code="InboxDemo"
        onReplay={resetInbox}
        replayLabel="Reset"
        byWorld={{
          device: {
            demo: (
              <div key={inboxKey} className="w-full">
                <ShootInboxDemo />
              </div>
            ),
            code: "ShootInboxDemo",
          },
        }}
        caption="The same list at 16rem, as an inbox. Long titles and grey lines are cut at the end. Stop a running run and it says where it stopped. Archive a finished one and it leaves at once, and if the button had focus, focus moves to the row that takes its place. The actions keep a column of their own, so nothing shifts when one shows."
      >
        <div key={inboxKey} className="w-full">
          <InboxDemo />
        </div>
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        align="start"
        code="PhoneDemo"
        byWorld={{ device: { demo: <ShootPhoneDemo />, code: "ShootPhoneDemo" } }}
        caption="On a touch screen there is no hover, so Stop and Archive always show, and they grow to 44px with the filter. A pressed row takes its hover fill, and a tap never leaves a highlight behind. The rows stay at least 56px, and Archive is a button, not a swipe."
      >
        <PhoneDemo />
      </Stage>

      <Stage
        title="Releases"
        tier="instant"
        align="start"
        code="ReleasesDemo"
        caption="A release is a run: its commit and build are the grey line, and the one waiting to be promoted to live is the one that needs you, so it comes first."
      >
        <ReleasesDemo />
      </Stage>

      <TryIt of="RunList" component={TryRunList} props={{ label: "Runs" }} controls={["label"]} />
    </Page>
  );
}
