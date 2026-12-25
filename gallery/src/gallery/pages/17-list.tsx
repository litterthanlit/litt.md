import { useState } from "react";
import { Button } from "@/components/button";
import { PlusIcon } from "@/components/icons";
import {
  List,
  ProjectFilters,
  ProjectGrid,
  matchesFilter,
  projectItem,
  type Project,
  type ProjectFilter,
} from "@/components/list";
import { PROJECTS } from "../fixtures";
import { Page, Stage, useReplay, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "list",
  title: "List",
  lede: "One row per item, and the row is its own edge.",
  order: 9.02, group: "Data",
  verbs: ["press", "watch"],
  summary:
    "A title in ink, one grey line under it and one grey value at the end. No cards and no lines between rows: the hover fill shows the row. A row's own action shows on hover or focus. Project cards, with filtering and inserting, are on this page too.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["list", "list-cover"],
  exports: ["List", "projectItem", "ProjectGrid", "ProjectCard", "ProjectFilters", "ProjectsEmpty", "StatusTag", "ProjectCover", "matchesFilter"],
  usage: `import { List } from "@/components/list";

// Each row has a title, and optionally a grey line, a grey value, a link and an action of its own.
<List
  label="Recent projects"
  items={[
    { id: "matter-v3", title: "matterui.dev v3", line: "Matter Studio · Live", value: "10 Oct" },
    {
      id: "pitch",
      title: "Pitch deck site",
      line: "Kassa · Draft",
      value: "09 Oct",
      action: { label: "Archive", onClick: () => archive("pitch") },
    },
  ]}
  onOpen={(item) => openProject(item.id)}
  empty="No projects yet."
/>

// A row with an href is a link, and onOpen is not called for it.
// The cards below take the Project shape from the same file:
import { ProjectFilters, ProjectGrid, projectItem, type Project, type ProjectFilter } from "@/components/list";

const projects: Project[] = [
  {
    id: "matter-design-v3", // unique: the React key, and what selection tracks
    name: "matterui.dev v3",
    client: "Matter Studio",
    deploy: "Deployed 2 days ago", // optional: last deploy, in words
    status: "live", // "live" | "review" | "draft" | "idea"
    updated: "2026-10-10", // an ISO date shows as "10 Oct"; any other label ("2024") shows as written
    description: "The studio site on Matter UI.", // optional: one line on the card
    tags: ["Framer", "Site"], // optional
    image: { src: "/work/matterui.webp", alt: "" }, // optional: the card's picture, cropped to 8:5
    // cover: "system", // or a drawn cover (see list-cover.tsx); with neither the card has no cover
  },
];

// projectItem(p) turns a Project into a row. The grid applies its filter itself, so it can animate the change.
<List label="Projects" items={projects.map(projectItem)} onOpen={(item) => openProject(item.id)} />
const [filter, setFilter] = useState<ProjectFilter>("all");
<ProjectFilters value={filter} onChange={setFilter} />
<ProjectGrid
  projects={projects}
  filter={filter}
  onClearFilter={() => setFilter("all")}
  onOpen={(p) => openProject(p.id)}
/>`,
  use: [
    "A work list people scan and open: a name, one line under it and one value, such as a date or a count.",
    "Rows that each have one quiet action, such as Archive or Retry. It shows on hover or focus, and always on a touch screen.",
    "A list that can come up empty. Pass empty and it says so in one grey line.",
    "A visual overview people filter and select from: use ProjectGrid and ProjectFilters, which take the Project shape.",
  ],
  skip: [
    "You need columns, sorting or a dense table. Use Table, because these rows have a fixed layout.",
    "A short list of actions or commands. Use Menu or the Command menu, because they move a highlight with the arrow keys.",
    "Switching between views rather than filtering a collection. Use Tabs.",
    "A row that needs a status tag, a picture or a second line of detail. Put the status in the grey line, and show the rest on the item's own page.",
    "Thousands of rows. Nothing here is virtualised, so reach for a virtualised table.",
  ],
  keyboard: [
    [["Tab"], "Moves through the rows, then to each row's own action, or on cards through each checkbox and then the card's open button, and through the filter chips."],
    [["Enter"], "Opens the focused row or card, follows a row that is a link, runs a row's action, and picks a filter chip."],
    [["Space"], "On a button, does what Enter does. On a card's checkbox, it selects or clears the card. A row that is a link answers to Enter only."],
  ],
  a11y: [
    "List is a list named by its label, and every row is one button or one link, so the whole row is the target and is 56px tall. Give each list on a page its own label.",
    "A row's action is its own button after the row's, so a screen reader reads the row and then the action, and the row never nests one button in another. It is invisible until you hover or focus the row, but it stays in the tab order, so the keyboard can always reach it. Focus brings it into view.",
    "On a touch screen there is no hover, so a row's action is always shown, and a row held down gets a fill, on the instant tier. The OS tap flash is off.",
    "An empty list is a role=\"status\", so it is announced.",
    "The date at the end of a project row is plain text in tabular figures, so dates line up.",
    "A card is an article with one stretched button, named Open plus the project's name. Its checkbox is named Select plus the name, and its target grows from 32px to 44px on touch.",
    "Selection is the checkbox's checked state. The ring that turns to the focus color only echoes it, so it never carries the meaning alone.",
    "The filter chips are a group named Filter projects, and each is a button with aria-pressed.",
    "ProjectsEmpty is a role=\"status\", so an empty result is announced. Nothing announces how many projects match a filter. If that matters, add a polite live region, like the selected count in the demo.",
    "Hover only changes a fill or a hairline. Under reduced motion cards appear and move at once.",
  ],
};

/** What "New project" inserts, in turn. */
const FRESH: Pick<Project, "name" | "client" | "description" | "tags">[] = [
  { name: "Exhibition site", client: "Halden Gallery", description: "One show at a time.", tags: ["Site"] },
  { name: "Launch page", client: "Marlow Labs", description: "One page for a dev tool.", tags: ["Landing"] },
  { name: "Newsletter site", client: "Sidebar Weekly", description: "Every issue, easy to find.", tags: ["Site"] },
  { name: "Type specimens", client: "Grotta Type", description: "A page for each typeface.", tags: ["Type"] },
];

function RowsDemo() {
  const [last, setLast] = useState("");
  const [archived, setArchived] = useState<string[]>([]);
  const items = PROJECTS.slice(0, 5).filter((p) => !archived.includes(p.id)).map((p) => ({
    ...projectItem(p),
    action: { label: "Archive", onClick: () => { setArchived((a) => [...a, p.id]); setLast(`Archived ${p.name}`); } },
  }));
  return (
    <div className="relative w-full max-w-xl">
      <List label="Projects" items={items} onOpen={(item) => setLast(`Opened ${item.title}`)} empty="Everything is archived." />
      <p role="status" className="absolute inset-x-0 top-full mt-3 px-4 text-caption font-normal text-fg-subtle">{last}</p>
    </div>
  );
}

function CardsDemo() {
  const [projects, setProjects] = useState<Project[]>(PROJECTS);
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [selected, setSelected] = useState<string[]>([]);

  const added = projects.length - PROJECTS.length;
  const visibleSelected = selected.filter((id) => {
    const p = projects.find((x) => x.id === id);
    return p ? matchesFilter(p, filter) : false;
  });

  const insert = () => {
    const base = FRESH[added % FRESH.length];
    const round = Math.floor(added / FRESH.length);
    const fresh: Project = {
      ...base,
      id: `new-${added + 1}`,
      name: round ? `${base.name} ${round + 1}` : base.name,
      deploy: "No deploy yet",
      status: "draft",
      updated: "2026-10-11",
      cover: "blank",
    };
    setProjects((ps) => [fresh, ...ps]);
    // A new draft would be hidden by Live or Review, so show everything.
    if (filter === "live" || filter === "review") setFilter("all");
  };

  return (
    <div className="grid w-full gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ProjectFilters value={filter} onChange={setFilter} />
        <div className="flex items-center">
          <span aria-live="polite" className="text-small tabular-nums text-fg-subtle not-empty:mr-4">
            {visibleSelected.length ? `${visibleSelected.length} selected` : ""}
          </span>
          <Button variant="primary" size="sm" icon={<PlusIcon />} onClick={insert}>
            New project
          </Button>
        </div>
      </div>
      <ProjectGrid
        projects={projects}
        filter={filter}
        selectedIds={selected}
        onSelectedChange={(id, on) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)))}
        onClearFilter={() => setFilter("all")}
      />
    </div>
  );
}

/** The three live projects, so Review and Draft are empty. */
const LIVE_ONLY = PROJECTS.filter((p) => p.status === "live");

function EmptyDemo() {
  const [filter, setFilter] = useState<ProjectFilter>("review");
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <div className="grid w-full gap-8">
      <ProjectFilters value={filter} onChange={setFilter} />
      <ProjectGrid
        projects={LIVE_ONLY}
        filter={filter}
        selectedIds={selected}
        onSelectedChange={(id, on) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)))}
        onClearFilter={() => setFilter("all")}
      />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): recording projects in the library ---------- */

const RECORDINGS: Project[] = [
  { id: "harbour", name: "Harbour at dawn", client: "Podcast · episode 12", deploy: "Exported 2 days ago", status: "live", updated: "2026-10-10", description: "A walk along the harbour at 48 kHz · 24 bit.", tags: ["Mix", "Podcast"] },
  { id: "dawn", name: "Dawn chorus", client: "Field · Hana Ito", deploy: "Not exported yet", status: "review", updated: "2026-10-09", description: "12M 40S at 96 kHz for the slowed passages.", tags: ["Field"] },
  { id: "scene-12", name: "Scene 12", client: "Short film · day 4", deploy: "Exported 3 days ago", status: "live", updated: "2026-10-08", description: "Kitchen dialogue, two lavaliers and a boom.", tags: ["Dialogue"] },
  { id: "room-tone", name: "Room tone library", client: "Short film · every room", deploy: "Preview ready", status: "review", updated: "2026-10-06", description: "A minute of every room.", tags: ["Library"] },
  { id: "foley", name: "Foley, Scene 9", client: "Short film · day 2", deploy: "Not exported yet", status: "draft", updated: "2026-10-04", description: "Footsteps on gravel and a door.", tags: ["Foley"] },
  { id: "market", name: "Market ambience", client: "Sound library", deploy: "Exported last week", status: "live", updated: "2026-09-28", description: "Two hours of a Saturday market in stereo.", tags: ["Ambience", "Library"] },
  { id: "wind", name: "Wind test", client: "Field · Nick", deploy: "Not exported yet", status: "draft", updated: "2026-09-21", description: "Three windshields at 6 m/s.", tags: ["Test"] },
  { id: "interview", name: "Interview, Ines Duarte", client: "Podcast · episode 13", deploy: "Not exported yet", status: "draft", updated: "2026-09-15", description: "Two lavaliers and a room mic.", tags: ["Podcast"] },
];

const FRESH_RECORDINGS: Pick<Project, "name" | "client" | "description" | "tags">[] = [
  { name: "Scene 13", client: "Short film · day 5", description: "Stairwell dialogue, one boom.", tags: ["Dialogue"] },
  { name: "Rain on the roof", client: "Sound library", description: "An hour of rain at 96 kHz.", tags: ["Ambience"] },
  { name: "Interview, Tomas Berg", client: "Podcast · episode 14", description: "Two lavaliers in a quiet room.", tags: ["Podcast"] },
  { name: "Foley, Scene 13", client: "Short film · day 5", description: "Keys, a coat and a door.", tags: ["Foley"] },
];

function RecordingsRowsDemo() {
  const [last, setLast] = useState("");
  return (
    <div className="relative w-full max-w-xl">
      <List label="Recordings" items={RECORDINGS.slice(0, 5).map(projectItem)} onOpen={(item) => setLast(`Opened ${item.title}`)} />
      <p role="status" className="absolute inset-x-0 top-full mt-3 px-4 text-caption font-normal text-fg-subtle">{last}</p>
    </div>
  );
}

function RecordingsCardsDemo() {
  const [projects, setProjects] = useState<Project[]>(RECORDINGS);
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [selected, setSelected] = useState<string[]>([]);

  const added = projects.length - RECORDINGS.length;
  const visibleSelected = selected.filter((id) => {
    const p = projects.find((x) => x.id === id);
    return p ? matchesFilter(p, filter) : false;
  });

  const insert = () => {
    const base = FRESH_RECORDINGS[added % FRESH_RECORDINGS.length];
    const round = Math.floor(added / FRESH_RECORDINGS.length);
    const fresh: Project = {
      ...base,
      id: `new-${added + 1}`,
      name: round ? `${base.name} ${round + 1}` : base.name,
      deploy: "Not exported yet",
      status: "draft",
      updated: "2026-10-11",
    };
    setProjects((ps) => [fresh, ...ps]);
    if (filter === "live" || filter === "review") setFilter("all");
  };

  return (
    <div className="grid w-full gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ProjectFilters value={filter} onChange={setFilter} />
        <div className="flex items-center">
          <span aria-live="polite" className="text-small tabular-nums text-fg-subtle not-empty:mr-4">
            {visibleSelected.length ? `${visibleSelected.length} selected` : ""}
          </span>
          <Button variant="primary" size="sm" icon={<PlusIcon />} onClick={insert}>
            New project
          </Button>
        </div>
      </div>
      <ProjectGrid
        projects={projects}
        filter={filter}
        selectedIds={selected}
        onSelectedChange={(id, on) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)))}
        onClearFilter={() => setFilter("all")}
      />
    </div>
  );
}

const LIVE_RECORDINGS = RECORDINGS.filter((p) => p.status === "live");

function RecordingsEmptyDemo() {
  const [filter, setFilter] = useState<ProjectFilter>("review");
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <div className="grid w-full gap-8">
      <ProjectFilters value={filter} onChange={setFilter} />
      <ProjectGrid
        projects={LIVE_RECORDINGS}
        filter={filter}
        selectedIds={selected}
        onSelectedChange={(id, on) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)))}
        onClearFilter={() => setFilter("all")}
      />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): the posts of a small site ---------- */

const POSTS: Project[] = [
  { id: "open-water", name: "Open water", client: "Spring series", deploy: "Published 2 days ago", status: "live", updated: "2026-11-16", description: "The first of the spring series. 4 min read.", tags: ["Coast", "Water"] },
  { id: "silk", name: "Notes on a slow brush", client: "No series yet", deploy: "Not published", status: "draft", updated: "2026-11-17", description: "How the water turns to silk. 6 min read.", tags: ["Notes"] },
  { id: "dusk-tide", name: "Dusk tide", client: "Spring series", deploy: "Published last week", status: "live", updated: "2026-11-09", description: "Twenty minutes after sunset. 3 min read.", tags: ["Coast"] },
  { id: "garden", name: "What the garden did", client: "The garden", deploy: "Published in October", status: "live", updated: "2026-10-18", description: "Buds, rust and rain. 5 min read.", tags: ["Garden"] },
  { id: "red-sun", name: "A red sun in March", client: "Spring series", deploy: "Not published", status: "draft", updated: "2026-11-12", description: "One picture and a short letter.", tags: ["Coast"] },
  { id: "tide-line", name: "Drawing the tide line", client: "Pencil studies", deploy: "Published in October", status: "live", updated: "2026-10-04", description: "Studies before the series. 4 min read.", tags: ["Drawing"] },
  { id: "rain", name: "A week of rain", client: "The garden", deploy: "Published in September", status: "live", updated: "2026-09-26", description: "Seven mornings from the back door. 3 min read.", tags: ["Garden", "Rain"] },
  { id: "winter", name: "A winter series", client: "No series yet", deploy: "Not started", status: "idea", updated: "Winter", description: "The same pier, in the cold.", tags: ["Coast"] },
];

function PostsRowsDemo() {
  const [last, setLast] = useState("");
  return (
    <div className="relative w-full max-w-xl">
      <List label="Posts" items={POSTS.slice(0, 5).map(projectItem)} onOpen={(item) => setLast(`Opened ${item.title}`)} />
      <p role="status" className="absolute inset-x-0 top-full mt-3 px-4 text-caption font-normal text-fg-subtle">{last}</p>
    </div>
  );
}

export default function ListPage() {
  const [listKey, replayList] = useReplay();
  const [cardsKey, resetCards] = useReplay();
  const [emptyKey, resetEmpty] = useReplay();
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Rows"
        tier="instant"
        code="RowsDemo"
        byWorld={{ flat: { demo: <PostsRowsDemo key={listKey} />, title: "Posts", code: "PostsRowsDemo" }, device: { demo: <RecordingsRowsDemo key={listKey} />, title: "Recordings", code: "RecordingsRowsDemo" } }}
        onReplay={replayList}
        replayLabel="Reset"
        caption="A title in ink, one grey line under it and one grey value at the end. There are no cards and no lines between the rows: hover one and its fill shows where it starts and stops. Press a row to open it. Archive is the row's own action; it appears on hover or focus and is always there on a touch screen. Hover only changes the fill and a row never moves."
      >
        <RowsDemo key={listKey} />
      </Stage>

      <Stage
        title="Filter, insert and select"
        tier="responsive"
        size="lg"
        align="start"
        code="CardsDemo"
        byWorld={{
          flat: {
            demo: <CardsDemo key={cardsKey} />,
            caption:
              "Pick a filter and the grid re-flows. Cards that stay slide to their new place on the responsive tier, as position only so text never stretches. Cards that leave fade and shrink to 0.98 with no travel. New project adds a card at the start on the same tier, on the same tier as the filter. Hover steps the paper fill one tone. The checkbox turns the card's ring blue.",
          },
          device: { demo: <RecordingsCardsDemo key={cardsKey} />, code: "RecordingsCardsDemo" },
        }}
        onReplay={resetCards}
        replayLabel="Reset"
        caption="Pick a filter and the grid re-flows. Cards that stay slide to their new place on the responsive tier, as position only so text never stretches. Cards that leave fade and shrink to 0.98 with no travel. New project adds a card at the start on the same tier, on the same tier as the filter. Hover firms the hairline. The checkbox only turns the ring to the focus color."
      >
        <CardsDemo key={cardsKey} />
      </Stage>

      <Stage
        title="Empty state"
        tier="responsive"
        align="start"
        code="EmptyDemo"
        byWorld={{ device: { demo: <RecordingsEmptyDemo key={emptyKey} />, code: "RecordingsEmptyDemo" } }}
        onReplay={resetEmpty}
        replayLabel="Reset"
        caption="A filter with no results says so in one line, gives a hint, and offers the way out. It waits for the leaving cards to fade before it appears. Clear filter brings the cards back on the responsive tier. Switch between Live and Review to see both."
      >
        <EmptyDemo key={emptyKey} />
      </Stage>
    </Page>
  );
}
