import { useState } from "react";
import { ActionBar } from "@/components/action-bar";
import { Button } from "@/components/button";
import { ArchiveIcon, ShareIcon } from "@/components/icons";
import { ProjectGrid, type Project } from "@/components/list";
import { DUSK_TIDE, GRAPHITE, OPEN_WATER, RED_SUN, SILK, SPRIG, type Plate } from "@/gallery/plates";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "action-bar",
  title: "Action bar",
  lede: "What to do with what you selected.",
  order: 6.06,
  group: "Navigation",
  worlds: ["press", "device", "plain", "rack", "heat"],
  verbs: ["select", "press"],
  summary:
    "A bar at the bottom of the view while something is selected: the count in words, the actions as small buttons, and Clear. It rises by the travel token on the responsive tier when the selection starts and drops away when it ends. It is a toolbar: one Tab stop, the arrow keys between its buttons, and Esc clears.",
  tiers: ["responsive"],
};

export const docs: PageDocs = {
  components: ["action-bar"],
  exports: ["ActionBar"],
  usage: `import { ActionBar } from "@/components/action-bar";

const [selected, setSelected] = useState<string[]>([]);

// After the list, inside the same scrolling area. It shows while something is selected.
<ProjectGrid projects={projects} selectedIds={selected} onSelectedChange={…} />
<ActionBar count={selected.length} noun="projects" onClear={() => setSelected([])}>
  <Button size="sm" icon={<ArchiveIcon />} onClick={archive}>Archive</Button>
  <Button size="sm" variant="ghost">Export</Button>
</ActionBar>`,
  use: [
    "Rows or cards people select to act on together: archive projects, export invoices, move files.",
    "Actions that only make sense with a selection, so they need not take room in the toolbar the rest of the time.",
  ],
  skip: [
    "Actions on one item. Put them on the item, in a Menu on its row.",
    "A page's own actions, such as New project. Those sit in the page's header.",
    "A message after the action. That is a Toast, with Undo.",
  ],
  keyboard: [
    [["Tab"], "Enters the bar once, on the action used last, and leaves it."],
    [["ArrowLeft", "ArrowRight"], "Move between the bar's buttons, wrapping at the ends."],
    [["Home", "End"], "The first or the last button."],
    [["Escape"], "Clears the selection, and the bar goes."],
  ],
  a11y: [
    "role=\"toolbar\", named for what it acts on (\"Actions for the selected projects\"), with one Tab stop and the arrow keys inside.",
    "The count is said once in a polite status as it changes (\"3 projects selected\"), so a screen reader hears each box it ticks.",
    "Clear is a round ghost button named \"Clear selection\", 44px on a touch screen; so are the actions.",
    "When the bar goes while focus is in it, focus goes back to where it came from, such as the last box ticked.",
    "Under reduced motion it appears and goes without moving.",
  ],
};

const PROJECTS: Project[] = [
  { id: "halo", name: "Halo site", client: "Halo Studio", deploy: "Deployed 2 hours ago", status: "live", updated: "2026-10-20", description: "The studio site, on Framer.", tags: ["Site"], cover: "landing" },
  { id: "northwind", name: "Northwind rebrand", client: "Northwind", deploy: "Deployed 3 days ago", status: "live", updated: "2025-11-04", description: "A new identity and its site.", tags: ["Identity"], cover: "identity" },
  { id: "atlas", name: "Atlas portfolio", client: "Ines Ortega", deploy: "Preview ready", status: "review", updated: "2026-10-18", description: "A photographer's portfolio.", tags: ["Site"], cover: "type" },
  { id: "lumen", name: "Lumen docs", client: "Marlow Labs", deploy: "Preview ready", status: "review", updated: "2026-10-15", description: "Docs with search.", tags: ["Docs"], cover: "system" },
  { id: "kassa", name: "Kassa pitch deck", client: "Kassa", deploy: "No deploy yet", status: "draft", updated: "2025-09-12", description: "A seed deck.", tags: ["Deck"], cover: "motion" },
  { id: "template", name: "Case study template", client: "Matter Templates", deploy: "No deploy yet", status: "draft", updated: "2026-10-02", description: "For long case studies.", tags: ["Template"], cover: "template" },
];

function SelectDemo() {
  const [projects, setProjects] = useState(PROJECTS);
  const [selected, setSelected] = useState<string[]>([]);
  const archive = () => {
    setProjects((all) => all.filter((p) => !selected.includes(p.id)));
    setSelected([]);
  };
  return (
    <div className="grid w-full gap-6">
      <ProjectGrid
        projects={projects}
        filter="all"
        selectedIds={selected}
        onSelectedChange={(id, on) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)))}
        onClearFilter={() => {}}
      />
      <ActionBar count={selected.length} noun="projects" onClear={() => setSelected([])}>
        <Button size="sm" icon={<ArchiveIcon />} onClick={archive}>
          Archive
        </Button>
        <Button size="sm" variant="ghost" icon={<ShareIcon />}>
          Share
        </Button>
      </ActionBar>
      {projects.length < PROJECTS.length && (
        <Button size="sm" variant="ghost" className="justify-self-start" onClick={() => setProjects(PROJECTS)}>
          Bring them back
        </Button>
      )}
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): recording projects in the library ---------- */

const RECORDINGS: Project[] = [
  { id: "harbour", name: "Harbour at dawn", client: "Podcast · episode 12", deploy: "Exported 2 hours ago", status: "live", updated: "2026-10-20", description: "A walk along the harbour at 48 kHz · 24 bit.", tags: ["Mix"] },
  { id: "scene-12", name: "Scene 12", client: "Short film · day 4", deploy: "Exported 3 days ago", status: "live", updated: "2025-11-04", description: "Kitchen dialogue, two lavaliers and a boom.", tags: ["Dialogue"] },
  { id: "dawn", name: "Dawn chorus", client: "Field · Hana Ito", deploy: "Preview ready", status: "review", updated: "2026-10-18", description: "12M 40S at 96 kHz for the slowed passages.", tags: ["Field"] },
  { id: "room-tone", name: "Room tone library", client: "Short film · every room", deploy: "Preview ready", status: "review", updated: "2026-10-15", description: "A minute of every room.", tags: ["Library"] },
  { id: "foley", name: "Foley, Scene 9", client: "Short film · day 2", deploy: "Not exported yet", status: "draft", updated: "2025-09-12", description: "Footsteps on gravel and a door.", tags: ["Foley"] },
  { id: "wind", name: "Wind test", client: "Field · Nick", deploy: "Not exported yet", status: "draft", updated: "2026-10-02", description: "Three windshields at 6 m/s.", tags: ["Test"] },
];

function SelectRecordingsDemo() {
  const [projects, setProjects] = useState(RECORDINGS);
  const [selected, setSelected] = useState<string[]>([]);
  const archive = () => {
    setProjects((all) => all.filter((p) => !selected.includes(p.id)));
    setSelected([]);
  };
  return (
    <div className="grid w-full gap-6">
      <ProjectGrid
        projects={projects}
        filter="all"
        selectedIds={selected}
        onSelectedChange={(id, on) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)))}
        onClearFilter={() => {}}
      />
      <ActionBar count={selected.length} noun="projects" onClear={() => setSelected([])}>
        <Button size="sm" icon={<ArchiveIcon />} onClick={archive}>
          Archive
        </Button>
        <Button size="sm" variant="ghost" icon={<ShareIcon />}>
          Export
        </Button>
      </ActionBar>
      {projects.length < RECORDINGS.length && (
        <Button size="sm" variant="ghost" className="justify-self-start" onClick={() => setProjects(RECORDINGS)}>
          Bring them back
        </Button>
      )}
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): the posts of a small site ---------- */

/** A post's picture as its card's cover: the gallery's plates, not drawn wireframes (Flat's call 3). */
const cover = (p: Plate): Project["image"] => ({ src: p.src, srcSet: p.srcSet, alt: p.alt });

const POSTS: Project[] = [
  { id: "open-water", name: "Open water", client: "Spring series", deploy: "Published 2 days ago", status: "live", updated: "2026-11-16", description: "The first of the spring series. 4 min read.", tags: ["Coast"], image: cover(OPEN_WATER) },
  { id: "dusk-tide", name: "Dusk tide", client: "Spring series", deploy: "Published last week", status: "live", updated: "2026-11-09", description: "Twenty minutes after sunset. 3 min read.", tags: ["Coast"], image: cover(DUSK_TIDE) },
  { id: "garden", name: "What the garden did", client: "The garden", deploy: "Published in October", status: "live", updated: "2026-10-18", description: "Buds, rust and rain. 5 min read.", tags: ["Garden"], image: cover(SPRIG) },
  { id: "tide-line", name: "Drawing the tide line", client: "Pencil studies", deploy: "Published in October", status: "live", updated: "2026-10-04", description: "Studies before the series. 4 min read.", tags: ["Drawing"], image: cover(GRAPHITE) },
  { id: "silk", name: "Notes on a slow shutter", client: "No series yet", deploy: "Not published", status: "draft", updated: "2026-11-17", description: "How the water turns to silk. 6 min read.", tags: ["Notes"], image: cover(SILK) },
  { id: "red-sun", name: "A red sun in March", client: "Spring series", deploy: "Not published", status: "draft", updated: "2026-11-12", description: "One picture and a short letter.", tags: ["Coast"], image: cover(RED_SUN) },
];

function SelectPostsDemo() {
  const [posts, setPosts] = useState(POSTS);
  const [selected, setSelected] = useState<string[]>([]);
  const hide = () => {
    setPosts((all) => all.filter((p) => !selected.includes(p.id)));
    setSelected([]);
  };
  return (
    <div className="grid w-full gap-6">
      <ProjectGrid
        projects={posts}
        filter="all"
        selectedIds={selected}
        onSelectedChange={(id, on) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)))}
        onClearFilter={() => {}}
      />
      <ActionBar count={selected.length} noun="posts" onClear={() => setSelected([])}>
        <Button size="sm" icon={<ArchiveIcon />} onClick={hide}>
          Hide from the site
        </Button>
        <Button size="sm" variant="ghost" icon={<ShareIcon />}>
          Share
        </Button>
      </ActionBar>
      {posts.length < POSTS.length && (
        <Button size="sm" variant="ghost" className="justify-self-start" onClick={() => setPosts(POSTS)}>
          Bring them back
        </Button>
      )}
    </div>
  );
}

export default function ActionBarPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="A selection of projects"
        tier="responsive"
        size="lg"
        align="start"
        code="SelectDemo"
        byWorld={{
          flat: {
            demo: <SelectPostsDemo />,
            title: "A selection of posts",
            code: "SelectPostsDemo",
            caption:
              "Check a post's box. The bar rises by the travel token on the responsive tier and sticks 16px above the bottom of the view while the grid scrolls; at the end of the grid it rests under it, so it never covers a post. Check more and the count changes in place. Hide from the site acts on all of them, then the selection ends and the bar drops away. Esc in the bar clears it too.",
          },
          device: { demo: <SelectRecordingsDemo />, title: "A selection of recordings", code: "SelectRecordingsDemo" },
        }}
        caption="Tick a card's box. The bar rises by the travel token on the responsive tier and sticks 16px above the bottom of the view while the grid scrolls; at the end of the grid it rests under it, so it never covers a card. Tick more and the count changes in place. Archive acts on all of them, then the selection ends and the bar drops away. Esc in the bar clears it too."
      >
        <SelectDemo />
      </Stage>
    </Page>
  );
}
