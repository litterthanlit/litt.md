import { useState, type ReactNode } from "react";
import { Kbd } from "@/components/kbd";
import { Tabs, type TabItem } from "@/components/tabs";
import { Tag } from "@/components/tag";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { useLoop } from "../tile";

export const meta: PageMeta = {
  id: "tabs",
  title: "Tabs",
  lede: "Views of one thing, one open at a time.",
  ledeByWorld: { heat: "Views in a strip of square cells, the open one in brackets." },
  order: 3.07, group: "Selection",
  verbs: ["select"],
  summary:
    "One row of words over one panel. The open tab is in ink with a rule under it, the others are grey, and the panel shows the tab you picked. When the tabs do not fit the row scrolls, and past six it is a Select.",
  summaryByWorld: {
    heat: "Each tab is a square cell, and the open one is lit and framed in corner brackets with ‹ › beside its label. Nothing slides between tabs: the label changes color on the instant tier, and the panel fades in from the side of the tab you picked.",
  },
  fun: "Pick a tab far away: the standing tab, or the rule, glides over on a looser spring.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["tabs"],
  exports: ["Tabs"],
  usage: `import { Tabs } from "@/components/tabs";

// Each tab has a value, its words and its panel. Pass value and onValueChange to control it;
// left alone, the first tab starts open.
<Tabs
  label="Atelier Nord"
  tabs={[
    { value: "overview", label: "Overview", panel: <p>Four pages, live since Monday.</p> },
    { value: "activity", label: "Activity", panel: <p>Ines changed the home page.</p> },
    { value: "deploys", label: "Deploys", panel: <p>The last deploy took 41 seconds.</p> },
  ]}
/>`,
  use: [
    "Views of one thing that belong together, such as a project's Overview, Activity, Deploys and Settings.",
    "Two to six sections with short labels. When they do not fit in one row the row scrolls, and past six it becomes a Select.",
    "Content people read one panel at a time, because only the open panel is on the page.",
  ],
  skip: [
    "A switch between ways to look at the same content, such as List, Grid and Timeline. Use Segmented, which has no panels.",
    "Each section is its own page with its own address. Use links, because tabs do not change the URL.",
    "Steps that must happen in order. Show them as a numbered list on one page.",
    "Choosing a value in a form, such as a plan or a unit. Use Segmented or radio inputs.",
    "People need to compare panels or see them together. Use headings on one page, because hidden panels are not in the page at all.",
  ],
  keyboard: [
    [["Tab"], "Moves focus into the tab list, onto the open tab. Press it again to reach the panel."],
    [["←", "→"], "Moves to the previous or next tab and opens it. At either end it wraps around."],
    [["Home", "PageUp"], "Jumps to the first tab and opens it."],
    [["End", "PageDown"], "Jumps to the last tab and opens it."],
    [["Enter", "Space"], "Opens the focused tab. Focus already opens it, so you rarely need it."],
  ],
  a11y: [
    "Radix supplies the ARIA tabs pattern: tablist, tab and tabpanel roles, aria-selected, and each tab and panel pointing at the other.",
    "Only the open tab is in the tab order, and the arrow keys move between tabs. Tab then moves on to the panel, which can take focus so a keyboard user can always reach it.",
    "The row is named by the label prop, because a group of tabs with no name is announced without context. Past six tabs the Select carries the same name and the panel is a region with it.",
    "The open tab is marked by the rule and by aria-selected, not by color alone. The rule is hidden from screen readers.",
    "Keyboard focus draws a 2px outline inside the tab, so the scrolling list does not clip it. The panel gets the usual 2px outline at a 2px offset.",
    "Every tab is 44px tall, so no touch target is smaller.",
    "Touch has no hover, so on a touch screen a tab held down fills and takes the stronger text color, on the instant tier. The OS tap flash is off, and the tab never moves.",
    "Under reduced motion the rule jumps and the panel appears without sliding.",
  ],
};

/* ---------- shared panels ---------- */

function Rows({ children }: { children: ReactNode }) {
  return <ul className="min-h-56 px-control-pad-md in-[[data-material=plain]]:px-0">{children}</ul>;
}

/** A panel of big figures under grey names. */
function Figures({ items, mono = false }: { items: [string, string][]; mono?: boolean }) {
  return (
    <dl className="grid min-h-56 grid-cols-2 content-start gap-x-6 gap-y-8 px-control-pad-md in-[[data-material=plain]]:px-0">
      {items.map(([label, value]) => (
        <div key={label} className="grid gap-1">
          <dt className="text-small text-fg-subtle">{label}</dt>
          <dd className={"text-h3 text-fg" + (mono ? " font-mono tabular-nums in-[[data-material=heat]]:font-sans" : "")}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A panel of one line per fact: the words in ink, the value at the end. */
function Facts({ items, grey = false }: { items: [string, string][]; grey?: boolean }) {
  return (
    <Rows>
      {items.map(([what, value]) => (
        <li key={what} className="flex min-h-control-md items-center justify-between gap-4 py-2 text-small">
          <span className={grey ? "text-fg-subtle" : "text-fg"}>{what}</span>
          <span className={"shrink-0 tabular-nums " + (grey ? "text-fg" : "text-fg-subtle")}>{value}</span>
        </li>
      ))}
    </Rows>
  );
}

/** A panel that is one grey sentence. */
function Line({ children }: { children: ReactNode }) {
  return <p className="min-h-16 px-control-pad-md in-[[data-material=plain]]:px-0 text-small text-fg-muted">{children}</p>;
}

/* ---------- (a) Project tabs ---------- */

/** A deploy's result as a status Tag in a fixed column, so the hashes line up: the live one, an earlier one that is ready, or a failure. */
function Result({ tone }: { tone: "success" | "danger" | "muted" }) {
  return (
    <span className="flex w-16 shrink-0 in-[[data-material=matte]]:w-21">
      {tone === "success" ? <Tag status="success">Live</Tag> : tone === "danger" ? <Tag status="danger">Failed</Tag> : <Tag status="neutral">Ready</Tag>}
    </span>
  );
}


const STATS: [string, string][] = [
  ["Visits, last 7 days", "12,480"],
  ["Pages", "18"],
  ["Published", "4 min ago"],
  ["Build time", "42s"],
];

const ACTIVITY: [string, string][] = [
  ["Published to production", "4 min ago"],
  ["Updated pricing copy on /services", "2 h ago"],
  ["Added the Case studies collection", "Yesterday"],
  ["Connected atelier-nord.com", "3 days ago"],
];

const DEPLOYS: { hash: string; message: string; time: string; tone: "success" | "danger" | "muted" }[] = [
  { hash: "5f2e9c1", message: "Tighten hero spacing", time: "42s", tone: "success" },
  { hash: "c81d0a7", message: "Swap in new case study images", time: "1m 08s", tone: "muted" },
  { hash: "3d19b8e", message: "Add testimonials section", time: "12s", tone: "danger" },
  { hash: "9b4e6d3", message: "Fix mobile nav overflow", time: "38s", tone: "muted" },
  { hash: "e07a52f", message: "Update footer links", time: "35s", tone: "muted" },
];

const SETTINGS: [string, string][] = [
  ["Domain", "atelier-nord.com"],
  ["Region", "Frankfurt"],
  ["Visibility", "Public"],
  ["Password", "Off"],
];


function ExportResult({ tone }: { tone: "success" | "danger" | "muted" }) {
  return (
    <span className="flex w-16 shrink-0 in-[[data-material=matte]]:w-21">
      {tone === "success" ? <Tag status="success">Done</Tag> : tone === "danger" ? <Tag status="danger">Failed</Tag> : <Tag status="neutral">Queued</Tag>}
    </span>
  );
}


const TAKE_STATS: [string, string][] = [
  ["Length", "00M 47S 08F"],
  ["Format", "48 kHz · 24 bit"],
  ["Peak", "−1.2 dB"],
  ["Size", "13 MB"],
];

const TAKE_MARKERS: [string, string][] = [
  ["Marker 3: room tone", "00M 39S"],
  ["Input 1 clipped at 0 dB", "00M 31S"],
  ["Marker 2: the answer", "00M 18S"],
  ["Marker 1: first question", "00M 06S"],
];

const TAKE_EXPORTS: { id: string; format: string; to: string; time: string; tone: "success" | "danger" | "muted" }[] = [
  { id: "exp-5", format: "WAV", to: "To card A, 48 kHz · 24 bit", time: "4s", tone: "success" },
  { id: "exp-4", format: "MP3", to: "To the phone, 320 kbps", time: "—", tone: "muted" },
  { id: "exp-3", format: "WAV", to: "To card B, not in the slot", time: "0s", tone: "danger" },
  { id: "exp-2", format: "FLAC", to: "To the computer, over USB-C", time: "6s", tone: "success" },
  { id: "exp-1", format: "WAV", to: "To card A, the first cut", time: "4s", tone: "success" },
];

const TAKE_SETTINGS: [string, string][] = [
  ["Scene", "Scene A"],
  ["Location", "By the road"],
  ["Input", "Input 1, lavalier"],
  ["Safety track", "On, 12 dB lower"],
];


function IssueResult({ tone }: { tone: "success" | "warning" | "muted" }) {
  return (
    <span className="flex w-20 shrink-0 in-[[data-material=matte]]:w-22">
      {tone === "success" ? <Tag status="success">Sent</Tag> : tone === "warning" ? <Tag status="warning">Friday</Tag> : <Tag status="neutral">Draft</Tag>}
    </span>
  );
}


const SITE_STATS: [string, string][] = [
  ["Readers, last 7 days", "1,204"],
  ["Subscribers", "412"],
  ["Last post", "2 days ago"],
  ["Posts", "38"],
];

const SITE_ACTIVITY: [string, string][] = [
  ["Mara Lindqvist subscribed", "5 h ago"],
  ["Published Open water", "2 days ago"],
  ["Issue 13 sent to 408 readers", "Friday"],
  ["Started the spring series", "March"],
];

const ISSUES: { n: number; title: string; when: string; tone: "success" | "warning" | "muted" }[] = [
  { n: 15, title: "A new series, maybe", when: "No date", tone: "muted" },
  { n: 14, title: "The last of the spring series", when: "Fri 9:00", tone: "warning" },
  { n: 13, title: "A red sun in March", when: "14 Nov", tone: "success" },
  { n: 12, title: "What the garden did", when: "7 Nov", tone: "success" },
  { n: 11, title: "Notes on a slow brush", when: "31 Oct", tone: "success" },
];

const SITE_SETTINGS: [string, string][] = [
  ["Address", "example.com"],
  ["Letter", "Fridays at 9:00"],
  ["Visibility", "Public"],
  ["Replies", "On"],
];


const GARAGE_STATS: [string, string][] = [
  ["Best lap", "1:14.382"],
  ["Top speed", "318 km/h"],
  ["Bounty", "142,500"],
  ["Heat level", "×3"],
];

const GARAGE_SPLITS: [string, string][] = [
  ["Camden Beach · S1", "24.118 s"],
  ["Camden Beach · S2", "26.804 s"],
  ["Camden Beach · S3", "23.460 s"],
  ["Rosewood circuit · Best", "1:12.348"],
];

const GARAGE_RUNS: { code: string; event: string; time: string; tone: "success" | "danger" | "muted" }[] = [
  { code: "R-14", event: "Camden Beach sprint", time: "1:14.382", tone: "success" },
  { code: "R-13", event: "Rockport tollbooth", time: "2:08.910", tone: "muted" },
  { code: "R-12", event: "Downtown pursuit", time: "0:49.200", tone: "danger" },
  { code: "R-11", event: "Rosewood circuit", time: "1:12.348", tone: "success" },
];

const GARAGE_SETUP: [string, string][] = [
  ["Chassis", "Skyline GT-R"],
  ["Transmission", "Manual · 6-speed"],
  ["Nitrous", "Power"],
  ["Tire compound", "Soft"],
];


const PHASES: [string, string][] = [
  ["brief", "Scope agreed. Two Framer pages and a CMS collection."],
  ["design", "Frames signed off. Breakpoints are next."],
  ["build", "Home and services are built. Case studies are in progress."],
  ["review", "Two rounds of comments. One open on the footer."],
  ["ship", "Domain connected. Publish when the copy is final."],
];


const TAKE_STEPS: [string, string][] = [
  ["slate", "Scene A, take 4, by the road."],
  ["record", "00M 47S 08F at 48 kHz · 24 bit."],
  ["review", "Three markers, and one clip at 00M 31S."],
  ["mix", "Input 1 at −3 dB, with the safety track under the clip."],
  ["export", "take_04.wav to card A and the phone."],
];


const ISSUE_PHASES: [string, string][] = [
  ["draft", "The opening lines are written. Two posts and one picture to add."],
  ["pictures", "Six pictures picked. Each gets a line saying what it shows."],
  ["read", "Read it aloud once. One sentence in the second post is too long."],
  ["test", "A test went to you. The links all work on a phone."],
  ["send", "Goes out Friday at 9:00 to 412 subscribers."],
];


function ProjectTabs() {
  return (
    <Tabs
      label="Atelier Nord"
      className="w-full max-w-xl"
      tabs={[
        { value: "overview", label: "Overview", panel: <Figures items={STATS} /> },
        { value: "activity", label: "Activity", panel: <Facts items={ACTIVITY} /> },
        {
          value: "deploys",
          label: "Deploys",
          panel: (
            <Rows>
              {DEPLOYS.map((d) => (
                <li key={d.hash} className="flex min-h-control-md items-center gap-3 py-2 text-small">
                  <Result tone={d.tone} />
                  <span className="font-mono tabular-nums in-[[data-material=heat]]:font-sans text-caption font-normal text-fg-subtle">{d.hash}</span>
                  <span className="min-w-0 flex-1 truncate text-fg">{d.message}</span>
                  <span className="shrink-0 tabular-nums text-caption font-normal text-fg-subtle">{d.time}</span>
                </li>
              ))}
            </Rows>
          ),
        },
        { value: "settings", label: "Settings", panel: <Facts items={SETTINGS} grey /> },
      ]}
    />
  );
}

/* ---------- (b) When they do not fit ---------- */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August"];

/** Eight tabs is past six, so the row is a Select and the panel stays under it. */
function ManyTabs() {
  return (
    <Tabs
      label="Month"
      className="w-full max-w-xs"
      tabs={MONTHS.map((m, i) => ({ value: m.toLowerCase(), label: m, panel: <Line>{`${m}: ${12 + i * 3} deploys.`}</Line> }))}
    />
  );
}

/** Five tabs in a narrow box: the row scrolls sideways, and there is no More menu. */
function NarrowTabs() {
  return (
    <Tabs
      label="Project phase"
      className="w-full max-w-60"
      tabs={PHASES.map(([id, text]) => ({ value: id, label: id[0].toUpperCase() + id.slice(1), panel: <Line>{text}</Line> }))}
    />
  );
}

/* ---------- (c) Keyboard ---------- */

/** The keys a tab list answers to, in grey words with their keycaps. */
function Keys() {
  return (
    <dl className="grid gap-3 text-small text-fg-subtle">
      {(
        [
          [["←", "→"], "Move to the previous or next tab"],
          [["Home", "End"], "Jump to the first or last tab"],
          [["Tab"], "Leave the list for the panel"],
        ] as [string[], string][]
      ).map(([keys, label]) => (
        <div key={label} className="flex items-center gap-3">
          <dt className="flex min-w-24 gap-1">
            {keys.map((k) => (
              <Kbd key={k}>{k}</Kbd>
            ))}
          </dt>
          <dd>{label}</dd>
        </div>
      ))}
    </dl>
  );
}

function stepTabs(steps: [string, string][]): TabItem[] {
  return steps.map(([id, text]) => ({ value: id, label: id[0].toUpperCase() + id.slice(1), panel: <Line>{text}</Line> }));
}

function KeyboardDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-8">
      <Tabs label="Project phase" tabs={stepTabs(PHASES)} />
      <Keys />
    </div>
  );
}

/* ---------- the overview's tile ---------- */

/** While the pointer rests on the tile, the rule glides from tab to tab on the responsive tier, until someone picks one. */
function LoopTile({ label, names, text }: { label: string; names: string[]; text: string[] }) {
  const [ref, step] = useLoop<HTMLDivElement>(names.length, 2200, 0);
  const [own, setOwn] = useState<string | null>(null);
  const value = own ?? names[step]!;
  return (
    <div ref={ref} className="w-full max-w-sm">
      <Tabs label={label} value={value} onValueChange={setOwn} tabs={names.map((t, i) => ({ value: t, label: t, panel: <Line>{text[i]}</Line> }))} />
    </div>
  );
}

const TILE_TABS = ["Overview", "Activity", "Deploys"];
const TILE_TEXT = ["12,480 visits in the last 7 days.", "Published to production 4 minutes ago.", "Build 5f2e9c1 finished in 42 seconds."];
const TabsTile = () => <LoopTile label="Atelier Nord" names={TILE_TABS} text={TILE_TEXT} />;

/* ---------- Device's own (plans/024, phase 3): a take's tabs and a take's steps ---------- */

function TakeTabs() {
  return (
    <Tabs
      label="take_04.wav"
      className="w-full max-w-xl"
      tabs={[
        { value: "overview", label: "Overview", panel: <Figures items={TAKE_STATS} /> },
        { value: "markers", label: "Markers", panel: <Facts items={TAKE_MARKERS} /> },
        {
          value: "exports",
          label: "Exports",
          panel: (
            <Rows>
              {TAKE_EXPORTS.map((x) => (
                <li key={x.id} className="flex min-h-control-md items-center gap-3 py-2 text-small">
                  <ExportResult tone={x.tone} />
                  <span className="font-mono tabular-nums in-[[data-material=heat]]:font-sans text-caption font-normal text-fg-subtle">{x.format}</span>
                  <span className="min-w-0 flex-1 truncate text-fg">{x.to}</span>
                  <span className="shrink-0 tabular-nums text-caption font-normal text-fg-subtle">{x.time}</span>
                </li>
              ))}
            </Rows>
          ),
        },
        { value: "settings", label: "Settings", panel: <Facts items={TAKE_SETTINGS} grey /> },
      ]}
    />
  );
}

function TakeStepsDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-8">
      <Tabs label="Take step" tabs={stepTabs(TAKE_STEPS)} />
      <Keys />
    </div>
  );
}

const TAKE_TILE_TABS = ["Overview", "Markers", "Exports"];
const TAKE_TILE_TEXT = ["take_04.wav · 48 kHz · 24 bit, 00M 47S.", "Marker 3, room tone, at 00M 39S.", "Exported to card A in 4 seconds."];
const TakeTabsTile = () => <LoopTile label="take_04.wav" names={TAKE_TILE_TABS} text={TAKE_TILE_TEXT} />;

/* ---------- Flat's own (plans/024, phase 3): a small site's dashboard ---------- */

function SiteTabs() {
  return (
    <Tabs
      label="Your site"
      className="w-full max-w-xl"
      tabs={[
        { value: "overview", label: "Overview", panel: <Figures items={SITE_STATS} /> },
        { value: "activity", label: "Activity", panel: <Facts items={SITE_ACTIVITY} /> },
        {
          value: "letter",
          label: "Letter",
          panel: (
            <Rows>
              {ISSUES.map((issue) => (
                <li key={issue.n} className="flex min-h-control-md items-center gap-3 py-2 text-small">
                  <IssueResult tone={issue.tone} />
                  <span className="tabular-nums text-caption font-normal text-fg-subtle">Issue {issue.n}</span>
                  <span className="min-w-0 flex-1 truncate text-fg">{issue.title}</span>
                  <span className="shrink-0 tabular-nums text-caption font-normal text-fg-subtle">{issue.when}</span>
                </li>
              ))}
            </Rows>
          ),
        },
        { value: "settings", label: "Settings", panel: <Facts items={SITE_SETTINGS} grey /> },
      ]}
    />
  );
}

function IssueStepsDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-8">
      <Tabs label="Issue 14" tabs={stepTabs(ISSUE_PHASES)} />
      <Keys />
    </div>
  );
}

const SITE_TILE_TABS = ["Overview", "Readers", "Letter"];
const SITE_TILE_TEXT = ["1,204 readers in the last 7 days.", "Mara Lindqvist subscribed 5 hours ago.", "Issue 14 goes out Friday at 9:00."];
const SiteTabsTile = () => <LoopTile label="Your site" names={SITE_TILE_TABS} text={SITE_TILE_TEXT} />;

/* ---------- Heat's own (proposals/heat.md): a garage car sheet ---------- */

function GarageTabs() {
  return (
    <Tabs
      label="Skyline GT-R"
      className="w-full max-w-xl"
      tabs={[
        { value: "overview", label: "Overview", panel: <Figures items={GARAGE_STATS} mono /> },
        {
          value: "splits",
          label: "Splits",
          panel: (
            <Rows>
              {GARAGE_SPLITS.map(([what, when]) => (
                <li key={what} className="flex min-h-control-md items-center justify-between gap-4 py-2 text-small">
                  <span className="text-fg">{what}</span>
                  <span className="shrink-0 font-mono in-[[data-material=heat]]:font-sans tabular-nums text-accent-text">{when}</span>
                </li>
              ))}
            </Rows>
          ),
        },
        {
          value: "runs",
          label: "Runs",
          panel: (
            <Rows>
              {GARAGE_RUNS.map((r) => (
                <li key={r.code} className="flex min-h-control-md items-center gap-3 py-2 text-small">
                  <span className="flex w-20 shrink-0 in-[[data-material=matte]]:w-22">
                    {r.tone === "success" ? <Tag status="success">Win</Tag> : r.tone === "danger" ? <Tag status="danger">Busted</Tag> : <Tag status="neutral">Clean</Tag>}
                  </span>
                  <span className="font-mono tabular-nums in-[[data-material=heat]]:font-sans text-caption font-normal text-fg-subtle">{r.code}</span>
                  <span className="min-w-0 flex-1 truncate text-fg">{r.event}</span>
                  <span className="shrink-0 font-mono in-[[data-material=heat]]:font-sans tabular-nums text-caption font-normal text-fg-subtle">{r.time}</span>
                </li>
              ))}
            </Rows>
          ),
        },
        { value: "setup", label: "Setup", panel: <Facts items={GARAGE_SETUP} grey /> },
      ]}
    />
  );
}

const HEAT_TILE_TABS = ["Garage", "Splits", "Heat"];
const HEAT_TILE_TEXT = ["Skyline GT-R · 318 km/h top speed.", "Best lap 1:14.382 · −0.248 s delta.", "Condition ×3 · 142,500 bounty."];
const GarageTabsTile = () => <LoopTile label="Garage" names={HEAT_TILE_TABS} text={HEAT_TILE_TEXT} />;

export default function TabsPage() {
  return (
    <Page meta={meta} docs={docs} tile={<TabsTile />} tileByWorld={{ device: <TakeTabsTile />, flat: <SiteTabsTile />, heat: <GarageTabsTile /> }}>
      <Stage
        title="Project tabs"
        tier="responsive"
        size="lg"
        caption="Pick a tab. The open tab's face (a tab standing on the plate in Press, a rule under the word in Depth) slides to it on the responsive tier while the label only changes color, on the instant tier. The new panel fades in from the side you chose, about half the travel distance, and the old one fades out the other way."
        code="ProjectTabs"
        byWorld={{
          flat: {
            demo: <SiteTabs />,
            title: "A site's tabs",
            code: "SiteTabs",
            caption:
              "A small site's dashboard: its overview, what happened, its letter and its settings. Pick a tab. The rule slides to it on the responsive tier while the label only changes color, on the instant tier. The new panel fades in from the side you chose, about half the travel distance, and the old one fades out the other way.",
          },
          device: {
            demo: <TakeTabs />,
            title: "A take's tabs",
            code: "TakeTabs",
            caption:
              "A take's page in a recorder's app: its overview, its markers, its exports and its settings. Pick a tab. The lamp switches to it on the instant tier. The new panel fades in from the side you chose, about half the travel distance, and the old one fades out the other way.",
          },
          heat: {
            demo: <GarageTabs />,
            title: "Garage tabs",
            code: "GarageTabs",
            caption:
              "A street-racing garage sheet: Overview, Splits, Runs and Setup. The active tab snaps into four amber corner brackets with ‹ › chevrons, and the panel cuts in sideways at speed.",
          },
        }}
      >
        <ProjectTabs />
      </Stage>

      <Stage
        title="Past six"
        tier="responsive"
        align="start"
        caption="Eight months do not make a row of tabs, so the row is a Select and the panel stays under it. Pick a month from the list; the panel changes the same way it does for a tab."
        code="ManyTabs"
      >
        <ManyTabs />
      </Stage>

      <Stage
        title="When they do not fit"
        tier="responsive"
        align="start"
        caption="Five tabs in a box that holds three: the row scrolls sideways under your finger or with the arrow keys, and the open tab scrolls into view. There is no More menu, and nothing is cut off silently."
        code="NarrowTabs"
      >
        <NarrowTabs />
      </Stage>

      <Stage
        title="Keyboard navigation"
        tier="responsive"
        caption="Arrow keys move between tabs and open them, Home and End jump to the first and last, and Tab leaves the list for the panel. The rule and the panel move the same way they do for a click."
        code="KeyboardDemo"
        byWorld={{ flat: { demo: <IssueStepsDemo />, code: "IssueStepsDemo" }, device: { demo: <TakeStepsDemo />, code: "TakeStepsDemo" } }}
      >
        <KeyboardDemo />
      </Stage>
    </Page>
  );
}
