import { useMemo, useState } from "react";
import { StatusDot, StatusIcon } from "@/components/icons";
import { byWorld, useMaterial } from "@/motion";
import { Table, type TableColumn, type TableSort } from "@/components/table";
import { TableFilter } from "@/components/table-filter";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "table",
  title: "Table",
  lede: "Rows and columns, with real table semantics.",
  ledeByWorld: { heat: "Rows and columns on a slab, under a striped header band." },
  order: 9.01, group: "Data",
  verbs: ["press"],
  summary:
    "Real table semantics, written as data: pass the columns and the rows. Each row's name is the loud thing, in ink at weight 500; every other cell is regular. Headers are small grey labels and the sorted one is in ink with its arrow. Numbers are right-aligned and tabular, a status is a mark and a word, and a hairline parts the rows, with no stripes and no vertical lines.",
  summaryByWorld: {
    heat: "Real table semantics on a square slab, under a striped header band: the row's name in ink at weight 500, hairline rows, tabular figures, and a sticky header. Rows cut in where they stand, and hover only lights the row.",
  },
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["table", "table-filter"],
  exports: ["Table", "TableFilter", "useUrlFilter", "useUrlParam"],
  usage: `import { StatusDot } from "@/components/icons";
import { Table, type TableSort } from "@/components/table";

const [sort, setSort] = useState<TableSort | null>({ column: "seconds", direction: "descending" });

// aria-label names the table. The first column is the row's name. You sort the rows; the Table reports the press.
// max-h-96 gives the header something to stick against while the rows scroll.
<Table
  aria-label="Deploy history"
  className="max-h-96"
  columns={[
    { id: "site", label: "Site", sortable: true },
    { id: "status", label: "Status", cell: (d) => (
      <span className="inline-flex items-center gap-2"><StatusDot tone={d.ok ? "success" : "danger"} />{d.ok ? "Ready" : "Failed"}</span>
    ) },
    { id: "env", label: "Environment" },
    { id: "seconds", label: "Build time", numeric: true, sortable: true, cell: (d) => \`\${d.seconds} s\` },
  ]}
  rows={sorted}
  sort={sort}
  onSortChange={setSort}
  onRowAction={(d) => open(d.id)}
/>

// A column filter sits in its header. Checkbox rows by default (none on is no filter), with counts.
import { TableFilter } from "@/components/table-filter";
{ id: "status", label: "Status", filter: <TableFilter column="Status" value={statuses} onValueChange={setStatuses}
  options={[{ value: "ready", label: "Ready" }, { value: "failed", label: "Failed" }]} /> }

// Filters in the page address: ?status=failed&q=main. A filtered view can be bookmarked, shared or reloaded.
import { useUrlFilter, useUrlParam } from "@/components/table-filter";
const [statuses, setStatuses] = useUrlFilter("status", { values: ["ready", "failed"] });
const [search, setSearch] = useUrlParam("q");`,
  use: [
    "People compare rows across the same few fields: deploys, invoices, clients, builds. A table lines the values up so the eye can run down a column.",
    "The numbers and dates matter. They are set in tabular figures, right-aligned, so figures line up by place.",
    "The list is long enough to scroll. The header stays in view once you give the Table a max height.",
    "People narrow a long table by a column's values: status, site, a range of build times. Give that column a `filter`.",
    "People come back to a filtered view, or send it to someone. Hold the filters and the search with useUrlFilter and useUrlParam, so they live in the page address.",
    "You need a table on a phone. It scrolls sideways inside its own labelled region and never widens the page.",
  ],
  skip: [
    "Each item is an independent object with a picture, such as a client site. Use Card, or List and cards.",
    "A short list of one field, such as actions or commands. Use Menu or the Command menu.",
    "Layout. A table is for data, so do not use it to place things in columns.",
    "Thousands of rows at once, or rows picked in bulk. Page the rows with Pagination, and act on one row at a time.",
    "State that is private or only for this visit, such as a draft. The page address is for what someone would want to send or reload.",
  ],
  keyboard: [
    [["Tab"], "Moves through the sortable headers and the row names (when the table has an action). When the table scrolls, it also stops once on the scroll region itself."],
    [["Enter", "Space"], "On a sortable header, asks for the next sort: ascending, descending, then none. On a row's name, calls the row action."],
    [["↑", "↓", "←", "→"], "On the focused scroll region, scrolls it. The region only takes focus when there is something to scroll."],
    [["Enter", "Space", "ArrowDown"], "On a column's filter button, opens its values. In the menu, Space toggles a value and keeps the menu open; Esc closes it."],
  ],
  a11y: [
    "It is a real <table> with a hidden <caption>, <th scope=\"col\"> headers and a <th scope=\"row\"> for each row's name, so a screen reader can read a value with its column and its row.",
    "A sortable header holds a button, and its <th> carries aria-sort. The arrow shows the direction as well as the ink, so the sort never rests on color. Nothing announces that the rows changed order, so add a polite live region if that matters.",
    "When the table is wider or taller than its space, the region becomes focusable and is labelled with the table's name, so a keyboard user can scroll it. When it fits, there is no extra tab stop.",
    "The page never scrolls sideways. A cell does not wrap, so a narrow screen scrolls the table inside its region.",
    "Color never carries a status alone: a status is a mark and its word.",
    "Hover is a fill and never reveals anything, so touch loses nothing. Rows are 44px tall, and a sortable header is 44px.",
    "With onRowAction the row's name is a real button, so the action is reachable by keyboard. The click on the rest of the row is a mouse convenience for the same action.",
    "A column's filter button is named for the column and what it holds (\"Filter status, 2 of 4 on\"), and its menu is named \"Filter status\". Say the result in a polite status, as the count above the table does.",
    "Filters kept in the page address are restored on reload and by Back and Forward, and each one still shows on its funnel button and in the count above the table.",
  ],
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-10-24" becomes "24 Oct": always six characters, so the dates line up in their column. */
function shortDate(iso: string) {
  const [, month, day] = iso.split("-");
  return `${day} ${MONTHS[Number(month) - 1]}`;
}

type Deploy = { id: string; site: string; env: string; ok: boolean; seconds: number; at: string };

const DEPLOYS: Deploy[] = [
  { id: "d1", site: "matterui.dev v3", env: "Production", ok: true, seconds: 38, at: "2026-10-10" },
  { id: "d2", site: "Studio site refresh", env: "Preview", ok: true, seconds: 41, at: "2026-10-10" },
  { id: "d3", site: "Halden Gallery", env: "Preview", ok: false, seconds: 12, at: "2026-10-09" },
  { id: "d4", site: "Founder landing", env: "Production", ok: true, seconds: 52, at: "2026-10-06" },
  { id: "d5", site: "Kassa dashboard", env: "Preview", ok: true, seconds: 84, at: "2026-10-04" },
  { id: "d6", site: "Framer template 14", env: "Production", ok: true, seconds: 47, at: "2026-09-22" },
  { id: "d7", site: "Grotta Type", env: "Preview", ok: false, seconds: 9, at: "2026-09-21" },
  { id: "d8", site: "Marlow Labs docs", env: "Production", ok: true, seconds: 63, at: "2026-09-19" },
  { id: "d9", site: "matterui.dev v3", env: "Preview", ok: true, seconds: 36, at: "2026-09-17" },
  { id: "d10", site: "Studio site refresh", env: "Production", ok: true, seconds: 44, at: "2026-09-15" },
];

const Dot = ({ ok }: { ok: boolean }) => <StatusDot tone={ok ? "success" : "danger"} />;
/* Matte uses one set of marks for every status. */
const SetMark = ({ ok }: { ok: boolean }) => <StatusIcon status={ok ? "done" : "failed"} size={14} className={"forced-colors:text-[CanvasText] " + (ok ? "text-done-mark" : "text-danger-mark")} />;

/** A status is a mark and a word: the mark is decoration, so the word says it. */
function Status({ ok }: { ok: boolean }) {
  const material = useMaterial();
  const Mark = byWorld(material, { press: Dot, matte: SetMark });
  return (
    /* An icon has no baseline, so Matte's sits by the middle of the line. */
    <span className={"inline-flex items-center gap-2" + (material === "matte" ? " align-middle" : "")}>
      <Mark ok={ok} />
      {ok ? "Ready" : "Failed"}
    </span>
  );
}

const COLUMNS: TableColumn<Deploy>[] = [
  { id: "site", label: "Site", sortable: true },
  { id: "status", label: "Status", cell: (d) => <Status ok={d.ok} /> },
  { id: "env", label: "Environment" },
  { id: "seconds", label: "Build time", numeric: true, sortable: true, cell: (d) => `${d.seconds} s` },
  { id: "at", label: "Deployed", numeric: true, sortable: true, cell: (d) => <time dateTime={d.at}>{shortDate(d.at)}</time> },
];

/** Sorts the rows the way the sort says. The Table reports the press; sorting is yours. */
function sortRows(rows: Deploy[], sort: TableSort | null): Deploy[] {
  if (!sort) return rows;
  const key = sort.column as keyof Deploy;
  const dir = sort.direction === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) => (a[key] < b[key] ? -dir : a[key] > b[key] ? dir : 0));
}

function DeployHistoryDemo() {
  const [sort, setSort] = useState<TableSort | null>({ column: "seconds", direction: "descending" });
  const [said, setSaid] = useState("Nothing opened yet");
  const rows = useMemo(() => sortRows(DEPLOYS, sort), [sort]);
  return (
    <div className="grid w-full max-w-3xl gap-3">
      <Table
        aria-label="Deploy history"
        className="max-h-96 in-[[data-material=plain]]:max-h-none"
        columns={COLUMNS}
        rows={rows}
        sort={sort}
        onSortChange={setSort}
        onRowAction={(d) => setSaid(`Opened ${d.site}, ${d.env.toLowerCase()}`)}
      />
      <p role="status" className={"text-small text-fg-subtle " + (said === "Nothing opened yet" ? "in-[[data-material=heat]]:sr-only" : "")}>
        {said}
      </p>
    </div>
  );
}

function FilteredDemo() {
  const [statuses, setStatuses] = useState<string[]>([]);
  const shown = DEPLOYS.filter((d) => statuses.length === 0 || statuses.includes(d.ok ? "ready" : "failed"));
  const columns: TableColumn<Deploy>[] = [
    { id: "site", label: "Site" },
    {
      id: "status",
      label: "Status",
      cell: (d) => <Status ok={d.ok} />,
      filter: (
        <TableFilter
          column="Status"
          value={statuses}
          onValueChange={setStatuses}
          options={[
            { value: "ready", label: "Ready", count: DEPLOYS.filter((d) => d.ok).length },
            { value: "failed", label: "Failed", count: DEPLOYS.filter((d) => !d.ok).length },
          ]}
        />
      ),
    },
    { id: "seconds", label: "Build time", numeric: true, cell: (d) => `${d.seconds} s` },
  ];
  return (
    <div className="grid w-full max-w-xl gap-3">
      <p role="status" className="text-small text-fg-subtle">
        {shown.length} of {DEPLOYS.length} deploys
      </p>
      <Table aria-label="Filtered deploys" className="max-h-80" columns={columns} rows={shown} />
    </div>
  );
}

function NarrowDemo() {
  return (
    <div className="w-full max-w-xs">
      <Table aria-label="Deploys on a narrow screen" columns={COLUMNS} rows={DEPLOYS.slice(0, 5)} />
    </div>
  );
}

export default function TablePage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Rows and a sort"
        tier="responsive"
        size="lg"
        align="start"
        code="DeployHistoryDemo"
        caption="Each row's name is the first column, in ink at weight 500; the other cells are regular. Press a sortable header to sort: the sorted one is in ink, and its arrow says which way. Status is a mark and a word, and the numbers are right-aligned and tabular. Press a row's name to act on the row."
      >
        <DeployHistoryDemo />
      </Stage>

      <Stage
        title="A filter in a header"
        tier="responsive"
        size="lg"
        align="start"
        code="FilteredDemo"
        caption="A column can carry a TableFilter. While it filters, its button is raised and says how many values are on; the count above the table says the result."
      >
        <FilteredDemo />
      </Stage>

      <Stage
        title="A narrow screen"
        tier="instant"
        align="start"
        code="NarrowDemo"
        caption="The table keeps the width its columns need and scrolls inside its own region, so the page never scrolls sideways. Tab to the region and the arrow keys scroll it. It only takes focus when there is something to scroll, and it adds no tab stop when everything fits."
      >
        <NarrowDemo />
      </Stage>
    </Page>
  );
}
