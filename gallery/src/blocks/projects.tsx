/**
 * Projects: a studio's projects, as rows or cards, filtered by status. A block: a whole screen built from the matter
 * parts, to copy and make your own. Swap the sample projects at the top for yours (the Project shape is the list's);
 * the toolbar, the views and the empty states stay.
 *
 * A title with the count, then one toolbar: the status filters, a search field and a list or grid switch. It opens on the
 * grid, so the pictures show first. The rows are a
 * List: a title, one grey line and one grey value, with no lines between them. A project needs only a name, so the last
 * row makes one (AddRow), and with no projects yet it is the only thing under the toolbar. Every empty result says why
 * and offers the way back: a search with no match clears the search, and an empty status shows everything.
 * Cards ticked in the grid bring up the action bar at the bottom of the view, which says how many in words, with Archive for all of them at once.
 * Render it inside your app's shell (the dashboard block's AppShell, for one), and mount the Toaster once near your root
 * for Matte's Undo.
 *
 * Under Matte it is a page of its own (worlds/matte/projects.tsx): the count in words over one white card with a
 * picture on each row. The data, the search, what adding does and archiving are the ones here.
 */
import { useState } from "react";
import { ActionBar } from "@/components/action-bar";
import { AddRow } from "@/components/add-row";
import { Button } from "@/components/button";
import { ArchiveIcon } from "@/components/icons";
import { Input } from "@/components/input";
import { List, ProjectFilters, ProjectGrid, ProjectsEmpty, matchesFilter, projectItem, type Project, type ProjectFilter } from "@/components/list";
import { Segmented } from "@/components/segmented";
import { Empty } from "@/components/states";
import { Heading } from "@/components/framed";
import { byWorld, useMaterial } from "@/motion";
import { inWords, sentence } from "@/motion/words";
import { ProjectsMatteBody } from "@/worlds/matte/projects";

/* ----------------------------------------------------------------- data */

/** The studio's projects. Load yours; `href` makes each row a link to the project. */
const PROJECTS: Project[] = [
  { id: "halo", name: "Halo site", client: "Halo Studio", deploy: "Deployed 2 hours ago", status: "live", updated: "2026-10-20", description: "The studio site, with its own CMS.", tags: ["Site", "CMS"], cover: "landing" },
  { id: "northwind", name: "Northwind rebrand", client: "Northwind", deploy: "Deployed last November", status: "live", updated: "2025-11-04", description: "A new identity, and its site.", tags: ["Identity"], cover: "identity" },
  { id: "atlas", name: "Atlas portfolio", client: "Ines Ortega", deploy: "Preview ready", status: "review", updated: "2026-10-18", description: "A painter's portfolio on a tight grid.", tags: ["Site"], cover: "type" },
  { id: "lumen", name: "Lumen docs", client: "Marlow Labs", deploy: "Preview ready", status: "review", updated: "2026-10-15", description: "Docs with search and versioned pages.", tags: ["Docs"], cover: "system" },
  { id: "kassa", name: "Kassa pitch deck", client: "Kassa", deploy: "No deploy yet", status: "draft", updated: "2025-09-12", description: "A seed deck, and a demo in motion.", tags: ["Deck", "Motion"], cover: "motion" },
  { id: "template", name: "Case study template", client: "Matter Templates", deploy: "No deploy yet", status: "draft", updated: "2026-10-02", description: "A template for long case studies.", tags: ["Template"], cover: "template" },
];

/** "One project", "Six projects": the number in words, and the noun that goes with it. */
export const count = (n: number, one: string, many = `${one}s`) => `${sentence(inWords(n))} ${n === 1 ? one : many}`;

/** Does a project match what was typed? Its name, its client or a tag. */
const matchesQuery = (p: Project, query: string) => {
  const q = query.trim().toLowerCase();
  return !q || [p.name, p.client, ...(p.tags ?? [])].some((s) => s.toLowerCase().includes(q));
};

/* ----------------------------------------------------------------- the studio */

/** The projects and what can be done to them. Your requests go here. */
export function useProjects() {
  const [projects, setProjects] = useState(PROJECTS);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  const found = projects.filter((p) => matchesQuery(p, query));

  /* Archiving takes the selected projects off the screen and ends the selection. */
  const archive = () => {
    setProjects((all) => all.filter((p) => !selected.includes(p.id)));
    setSelected([]);
  };

  /* A new project is a draft at the foot. A search would hide it, so the search clears. A refused name says why. */
  const add = (name: string) => {
    if (projects.some((p) => p.name.toLowerCase() === name.toLowerCase())) return `There is already a project called ${name}.`;
    setProjects((all) => [...all, { id: `new-${name.toLowerCase()}`, name, client: "Halo Studio", deploy: "No deploy yet", status: "draft", updated: "2026-10-21", cover: "blank" }]);
    setQuery("");
  };

  return { projects, setProjects, found, query, setQuery, selected, setSelected, archive, add };
}

/** What every empty search says, and the way back. */
export function NoMatch({ query, onClear, bare }: { query: string; onClear: () => void; bare?: boolean }) {
  return (
    <Empty search bare={bare} title={`No project matches “${query.trim()}”.`} action={<Button size="sm" onClick={onClear}>Clear search</Button>}>
      Search looks at names, clients and tags.
    </Empty>
  );
}

/* ----------------------------------------------------------------- the screen */

function ProjectsViews({ pictures }: ProjectsProps) {
  const { projects, found, query, setQuery, selected, setSelected, archive, add } = useProjects();
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [view, setView] = useState("grid");
  /* Rack draws every project's cover in tiles, from its name. A project's own `image` still comes first. */
  const tiled = useMaterial() === "rack";

  const shown = found.filter((p) => matchesFilter(p, filter));
  const live = projects.filter((p) => p.status === "live").length;

  /* Live and Review would hide a new draft, so the filter goes back to All. */
  const create = (name: string) => {
    const refused = add(name);
    if (refused) return refused;
    if (filter === "live" || filter === "review") setFilter("all");
  };

  return (
    <div className="@container mx-auto grid w-full max-w-5xl grid-cols-1 gap-8">
      <header className="grid gap-1">
        <Heading level={1} className="text-h1 text-fg in-[[data-material=device],[data-material=rack]]:text-figure in-[[data-material=device],[data-material=rack]]:leading-tight">Projects</Heading>
        <p className="text-body text-fg-muted">
          {count(projects.length, "project")}, {count(live, "live", "live").toLowerCase()}.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-4">
        <ProjectFilters value={filter} onChange={setFilter} />
        {/* Beside the filters while the search keeps 128px; narrower, on a row of its own. */}
        <div className="flex flex-1 basis-74 flex-wrap items-center justify-end gap-3">
          <Input
            type="search"
            aria-label="Search projects"
            placeholder="Search projects"
            value={query}
            onValueChange={setQuery}
            className="flex-1 basis-40 @min-[28rem]:basis-32 @min-[40rem]:w-56 @min-[40rem]:flex-none"
          />
          <Segmented
            label="View"
            value={view}
            onValueChange={setView}
            options={[
              { value: "list", label: "List" },
              { value: "grid", label: "Grid" },
            ]}
          />
        </div>
      </div>

      {/* One group, so the row that makes a project sits at the foot of whichever view is showing. */}
      <div className="grid gap-2">
        {!projects.length ? null : query.trim() && !found.length ? (
          <NoMatch query={query} onClear={() => setQuery("")} />
        ) : view === "grid" ? (
          <ProjectGrid
            projects={found.map((p) => ({ ...p, image: p.image ?? (tiled ? undefined : pictures?.[p.id]) }))}
            filter={filter}
            selectedIds={selected}
            onSelectedChange={(id, on) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)))}
            onClearFilter={() => setFilter("all")}
          />
        ) : shown.length ? (
          <List items={shown.map(projectItem)} label="Projects" />
        ) : (
          <ProjectsEmpty filter={filter} onClearFilter={() => setFilter("all")} />
        )}

        <ul className="grid w-full">
          <AddRow label="New project" first="Make your first project" empty={!projects.length} hint="A new project starts as a draft." onAdd={create} />
        </ul>
      </div>

      {/* The grid's selection: what to do with the cards ticked. The list has no boxes, so the bar waits for the grid. */}
      {view === "grid" && (
        <ActionBar count={selected.length} noun="projects" onClear={() => setSelected([])}>
          <Button variant="ghost" icon={<ArchiveIcon />} onClick={archive}>
            Archive
          </Button>
        </ActionBar>
      )}
    </div>
  );
}

export type ProjectPictures = Partial<Record<string, NonNullable<Project["image"]>>>;

export type ProjectsProps = {
  /** A picture for each row, by project id, in place of its drawn cover. A project's own `image` comes first. The grid's cards show them, and Matte's rows; Rack draws its covers in tiles. */
  pictures?: ProjectPictures;
};

/** The studio's projects: cards or rows, or under Matte one list of rows with pictures. */
export function Projects({ pictures }: ProjectsProps) {
  const Body = byWorld(useMaterial(), { press: ProjectsViews, matte: ProjectsMatteBody });
  return <Body pictures={pictures} />;
}
