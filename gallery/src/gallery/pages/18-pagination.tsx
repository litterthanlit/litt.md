import { useState } from "react";
import { StatusDot } from "@/components/icons";
import { useMaterial } from "@/motion";
import { Pagination } from "@/components/pagination";
import { Table } from "@/components/table";
import { Tag, type TagStatus } from "@/components/tag";
import { Page, Stage, useReplay, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "pagination",
  title: "Pagination",
  lede: "Previous and next, for one page of many.",
  order: 6.07, group: "Navigation",
  verbs: ["press"],
  summary:
    "Previous and next for a table that shows one page of many. Where you are is the loud thing, said in words: \"21 to 40 of 312 orders\". Previous and Next are quiet buttons, and at either end the button stays in place, disabled, so nothing shifts. There is no row of page numbers. Nothing about it moves; the rows it pages are the table's job.",
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["pagination"],
  exports: ["Pagination"],
  usage: `import { useState } from "react";
import { Pagination } from "@/components/pagination";

const deploys = Array.from({ length: 57 }, (_, i) => \`Deploy \${57 - i}\`);
// You hold the page. Pagination shows the range and reports where to go next.
const [page, setPage] = useState(1);
const rows = deploys.slice((page - 1) * 10, page * 10);

<ul>{rows.map((name) => <li key={name}>{name}</li>)}</ul>
<Pagination className="mt-4" label="deploys" page={page} pageSize={10} total={deploys.length} onPageChange={setPage} />`,
  use: [
    "A table or list has more rows than fit: deploys, invoices, clients. Show one page and say how many there are in all.",
    "Rows come from a server and each page is a request. Pagination only reports the next page, so you fetch it.",
    "The reader needs to know where they are. \"21 to 40 of 143 deploys\" says it better than a row of numbers.",
    "The same bar must work on a phone. The words and two buttons fit, and wrap under each other on a narrow row.",
  ],
  skip: [
    "The rows are few enough to scroll. Use a Table with a max height, and let the header stick.",
    "A feed that keeps loading more, such as an activity log. Use a Button that says \"Load more\".",
    "The pages are separate screens a person moves between, such as an app's sections. Use the App shell's nav.",
    "The reader should jump straight to a row by name. Use the Command menu.",
  ],
  keyboard: [
    [["Tab"], "Moves to Previous, then Next. A disabled button is skipped."],
    [["Enter", "Space"], "Press the focused button."],
  ],
  a11y: [
    "It is a nav named for what it pages (\"Pages of deploys\"), so a page with two tables can have two paginations and a screen reader tells them apart.",
    "Where you are is a polite live region: after a page change a screen reader hears \"21 to 40 of 143 deploys\" without moving focus. Where a world draws the range another way, the same words are in the live region.",
    "An end button that is pressed and becomes disabled hands its focus to the other one, so focus never drops to the page. A disabled button stays where it was, so nothing under the pointer moves.",
    "Previous and Next are 32px tall, and 44px on a touch screen. In forced colors every button keeps its edge.",
    "Under reduced motion nothing changes: pagination has no motion of its own.",
  ],
};

const SITES = ["Halo site", "Northwind rebrand", "Atlas portfolio", "Lumen docs", "Kassa pitch deck", "Case study template"];
const BRANCHES = ["main", "redesign/nav", "main", "fix/search", "main", "content/q4", "main"];

function ago(i: number) {
  const m = Math.round(2 * 1.55 ** i);
  const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return say(Math.round(m / 60), "hour");
  return say(Math.round(m / 1440), "day");
}

type Deploy = { id: number; site: string; branch: string; status: "ready" | "building" | "failed"; at: string };
const DEPLOYS: Deploy[] = Array.from({ length: 23 }, (_, i) => ({
  id: i,
  site: SITES[i % SITES.length]!,
  branch: BRANCHES[(i * 3) % BRANCHES.length]!,
  status: i === 1 ? "building" : i % 7 === 3 ? "failed" : "ready",
  at: ago(i),
}));
const TONE: Record<Deploy["status"], TagStatus> = { ready: "success", building: "neutral", failed: "danger" };

function DeploysDemo() {
  const material = useMaterial();
  const plain = material === "plain";
  const press = material === "press";
  const [page, setPage] = useState(1);
  const size = 5;
  const rows = DEPLOYS.slice((page - 1) * size, page * size);
  return (
    <div className="w-full min-w-0 max-w-3xl">
      <Table aria-label="Recent deploys"
    columns={[
      { id: "project", label: "Project", cell: (d) => d.site },
      { id: "status", label: "Status", cell: (d) =>
        plain ? (
          <span className="inline-flex items-center gap-2 capitalize">
            <StatusDot tone={d.status === "building" ? "info" : TONE[d.status]} />
            {d.status}
          </span>
        ) : (
          <Tag status={TONE[d.status]}>{press ? d.status[0]!.toUpperCase() + d.status.slice(1) : d.status}</Tag>
        ) },
      { id: "branch", label: "Branch", cell: (d) => d.branch },
      { id: "time", label: "Time", numeric: true, cell: (d) => d.at },
    ]}
    rows={rows.map((d) => ({ ...d, id: String(d.id) }))}
  />
      <Pagination className="mt-4" label="deploys" page={page} pageSize={size} total={DEPLOYS.length} onPageChange={setPage} />
    </div>
  );
}

function LongRunDemo() {
  const [page, setPage] = useState(31);
  return (
    <div className="w-full max-w-3xl">
      <Pagination label="deploys" page={page} pageSize={20} total={1240} onPageChange={setPage} />
    </div>
  );
}

function NarrowDemo() {
  const [page, setPage] = useState(2);
  return (
    <div className="w-full max-w-sm">
      <Pagination label="clients" page={page} pageSize={20} total={143} onPageChange={setPage} />
    </div>
  );
}

/* ---------- the overview's tile ---------- */

/** The control alone: where you are among the clients, and the way to the next page. */
function PagesTile() {
  const [page, setPage] = useState(1);
  return (
    <div className="w-full max-w-sm">
      <Pagination label="clients" page={page} pageSize={20} total={143} onPageChange={setPage} />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): the takes on a card, a page at a time ---------- */

const SCENES = ["Scene 12", "Scene 12", "Scene 12A", "Wild lines", "Scene 11", "Room tone"];

type Take = { id: number; name: string; scene: string; status: "kept" | "offloading" | "clipped"; at: string };
const TAKES: Take[] = Array.from({ length: 23 }, (_, i) => ({
  id: i,
  name: `take_${String(23 - i).padStart(2, "0")}.wav`,
  scene: SCENES[i % SCENES.length]!,
  status: i === 1 ? "offloading" : i % 7 === 3 ? "clipped" : "kept",
  at: ago(i),
}));
const TAKE_TONE: Record<Take["status"], TagStatus> = { kept: "success", offloading: "neutral", clipped: "danger" };

function TakesDemo() {
  const [page, setPage] = useState(1);
  const size = 5;
  const rows = TAKES.slice((page - 1) * size, page * size);
  return (
    <div className="w-full min-w-0 max-w-3xl">
      <Table aria-label="Takes on Card A"
    columns={[
      { id: "take", label: "Take", cell: (t) => t.name },
      { id: "status", label: "Status", cell: (t) => <Tag status={TAKE_TONE[t.status]}>{t.status}</Tag> },
      { id: "scene", label: "Scene", cell: (t) => t.scene },
      { id: "recorded", label: "Recorded", numeric: true, cell: (t) => t.at },
    ]}
    rows={rows.map((t) => ({ ...t, id: String(t.id) }))}
  />
      <Pagination className="mt-4" label="takes" page={page} pageSize={size} total={TAKES.length} onPageChange={setPage} />
    </div>
  );
}

function LibraryRunDemo() {
  const [page, setPage] = useState(31);
  return (
    <div className="w-full max-w-3xl">
      <Pagination label="takes" page={page} pageSize={20} total={1240} onPageChange={setPage} />
    </div>
  );
}

function TakesNarrowDemo() {
  const [page, setPage] = useState(2);
  return (
    <div className="w-full max-w-sm">
      <Pagination label="takes" page={page} pageSize={20} total={143} onPageChange={setPage} />
    </div>
  );
}

/** The control alone: where you are among the takes, and the way to the next page. */
function TakesPagesTile() {
  const [page, setPage] = useState(1);
  return (
    <div className="w-full max-w-sm">
      <Pagination label="takes" page={page} pageSize={20} total={143} onPageChange={setPage} />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): every post on a small site ---------- */

const POST_NAMES = ["Open water", "Dusk tide", "Notes on a slow brush", "What the garden did", "Drawing the tide line", "A week of rain"];
const SERIES_OF = ["Spring series", "Spring series", "No series", "The garden", "Pencil studies", "The garden"];
type Post = { id: number; name: string; series: string; status: "published" | "draft" | "hidden"; read: number };
const POSTS: Post[] = Array.from({ length: 23 }, (_, i) => ({
  id: i,
  name: POST_NAMES[i % POST_NAMES.length]! + (i >= POST_NAMES.length ? `, part ${Math.floor(i / POST_NAMES.length) + 1}` : ""),
  series: SERIES_OF[i % SERIES_OF.length]!,
  status: i === 2 ? "draft" : i % 9 === 7 ? "hidden" : "published",
  read: Math.round(612 / (1 + i * 0.6)),
}));
const POST_TONE: Record<Post["status"], TagStatus> = { published: "success", draft: "neutral", hidden: "neutral" };
const POST_WORD: Record<Post["status"], string> = { published: "Published", draft: "Draft", hidden: "Hidden" };

function PostsDemo() {
  const [page, setPage] = useState(1);
  const size = 5;
  const rows = POSTS.slice((page - 1) * size, page * size);
  return (
    <div className="w-full min-w-0 max-w-3xl">
      <Table aria-label="Every post"
    columns={[
      { id: "post", label: "Post", cell: (p) => p.name },
      { id: "status", label: "Status", cell: (p) => <Tag status={POST_TONE[p.status]}>{POST_WORD[p.status]}</Tag> },
      { id: "series", label: "Series", cell: (p) => p.series },
      { id: "readers", label: "Readers", numeric: true, cell: (p) => p.status === "draft" ? "Not yet" : `${p.read} readers` },
    ]}
    rows={rows.map((p) => ({ ...p, id: String(p.id) }))}
  />
      <Pagination className="mt-4" label="posts" page={page} pageSize={size} total={POSTS.length} onPageChange={setPage} />
    </div>
  );
}

function ReadersPagesTile() {
  const [page, setPage] = useState(1);
  return (
    <div className="w-full max-w-sm">
      <Pagination label="readers" page={page} pageSize={20} total={412} onPageChange={setPage} />
    </div>
  );
}

export default function PaginationPage() {
  const [key, reset] = useReplay();
  return (
    <Page meta={meta} docs={docs} tile={<PagesTile />} tileByWorld={{ device: <TakesPagesTile />, flat: <ReadersPagesTile /> }}>
      <Stage
        title="Under a table"
        tier="instant"
        size="lg"
        align="start"
        code="DeploysDemo"
        onReplay={reset}
        replayLabel="Reset"
        byWorld={{
          flat: {
            demo: <PostsDemo key={key} />,
            title: "Under a list of posts",
            code: "PostsDemo",
            caption:
              "Five posts to a page. Where you are is said in words, and Previous is disabled on the first page, where it stands. Press Next to the end and Next is disabled while focus moves to Previous, so a keyboard user is never dropped.",
          },
          device: {
            demo: <TakesDemo key={key} />,
            code: "TakesDemo",
            caption:
              "Five takes to a page. Where you are is said in seven segments and, for a screen reader, in words, and Previous is disabled on the first page, where it stands. Press Next to the end and Next is disabled while focus moves to Previous, so a keyboard user is never dropped.",
          },
        }}
        caption="Five rows to a page. Where you are is said in words, and Previous is disabled on the first page, where it stands. Press Next to the end and Next is disabled while focus moves to Previous, so a keyboard user is never dropped."
      >
        <DeploysDemo key={key} />
      </Stage>

      <Stage
        title="A long list"
        tier="instant"
        code="LongRunDemo"
        byWorld={{ device: { demo: <LibraryRunDemo />, code: "LibraryRunDemo" } }}
        caption="Many pages need no row of numbers: the words say where you are in all of them, with the figures grouped in thousands. Previous and Next step one page."
      >
        <LongRunDemo />
      </Stage>

      <Stage
        title="A narrow row"
        tier="instant"
        code="NarrowDemo"
        byWorld={{ device: { demo: <TakesNarrowDemo />, code: "TakesNarrowDemo" } }}
        caption="When the row is too narrow for the words and both buttons, the buttons wrap under the words. That is the phone layout, and a narrow column on a desktop gets it too."
      >
        <NarrowDemo />
      </Stage>

    </Page>
  );
}
