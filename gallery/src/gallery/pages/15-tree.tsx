import { useState } from "react";
import { Tree, type TreeNode } from "@/components/tree";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "tree",
  title: "Tree",
  lede: "Things inside things, a level at a time.",
  order: 6.05,
  group: "Navigation",
  verbs: ["select", "press"],
  summary:
    "Things inside things, opened a level at a time: a project's files, a docs site's pages. The selected row is the one that stands out; the rest are words in ink, set in by level. A row's detail waits until you reach for it, and it has the keys of a file tree.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["tree"],
  exports: ["Tree"],
  usage: `import { Tree, type TreeNode } from "@/components/tree";

// An item with children (even none yet) is a branch. detail shows when the row is reached for.
const files: TreeNode[] = [
  { id: "src", label: "src", children: [
    { id: "src/components", label: "components", children: [
      { id: "src/components/tree.tsx", label: "tree.tsx", detail: "5 kB" },
    ] },
  ] },
  { id: "package.json", label: "package.json" },
];

<Tree label="Project files" items={files} defaultExpanded={["src", "src/components"]} onSelect={(id) => open(id)} />

// One kind of thing needs no icons.
const pages: TreeNode[] = [{ id: "install", label: "Install", icon: null }];`,
  use: [
    "A hierarchy people move through and open parts of: a project's files, a docs site's pages, nested folders of assets.",
    "A side panel that picks what the main area shows, such as the file a diff is about.",
  ],
  skip: [
    "One or two levels that always show. Use a list with headings, or SidebarNav in the app shell.",
    "Rows people compare by their fields. That is a Table.",
    "Sections of one page that open in place. That is an Accordion.",
  ],
  keyboard: [
    [["ArrowDown", "ArrowUp"], "The next or previous row that shows."],
    [["ArrowRight"], "Opens a closed branch, or moves to the first item inside an open one."],
    [["ArrowLeft"], "Closes an open branch, or moves to the parent."],
    [["Home", "End"], "The first or the last row that shows."],
    [["Enter", "Space"], "Selects the row, and opens or closes a branch."],
    [["*"], "Opens every branch beside the focused one."],
    [["a–z"], "Jumps to the next row whose name starts with what was typed."],
  ],
  a11y: [
    "role=\"tree\" named by the label; each row is a treeitem with its level, its place among its siblings, aria-expanded on a branch and aria-selected.",
    "One Tab stop, on the selected row (or the first), and the arrow keys inside, as in a file manager.",
    "A row's detail is always read out. On screen it shows on hover or focus, and always on a touch screen and in forced colors.",
    "The selected row is set at weight as well as filled, so color is not the only sign. Rows are 44px tall on a touch screen.",
    "The chevron's turn is the only motion. A key, or reduced motion, turns it at once.",
  ],
};

const FILES: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "src/components",
        label: "components",
        children: [
          { id: "src/components/button.tsx", label: "button.tsx", detail: "4 kB" },
          { id: "src/components/field.tsx", label: "field.tsx", detail: "7 kB" },
          { id: "src/components/tree.tsx", label: "tree.tsx", detail: "5 kB" },
        ],
      },
      { id: "src/styles", label: "styles", children: [{ id: "src/styles/tokens.css", label: "tokens.css", detail: "12 kB" }] },
      { id: "src/main.tsx", label: "main.tsx", detail: "1 kB" },
    ],
  },
  { id: "public", label: "public", children: [{ id: "public/icon.svg", label: "icon.svg", detail: "2 kB" }] },
  { id: "package.json", label: "package.json", detail: "2 kB" },
];

function FilesDemo() {
  const [selected, setSelected] = useState("src/components/tree.tsx");
  return (
    <Tree
      label="Project files"
      className="w-full max-w-xs"
      items={FILES}
      defaultExpanded={["src", "src/components"]}
      selected={selected}
      onSelect={(id, node) => !node.children && setSelected(id)}
    />
  );
}

/* One kind of thing: every row is a page, so an icon would say nothing. */
const page = (id: string, label: string, detail?: string): TreeNode => ({ id, label, detail, icon: null });

const PAGES: TreeNode[] = [
  { ...page("start", "Getting started"), children: [page("install", "Install"), page("first-site", "Your first site")] },
  { ...page("guides", "Guides"), children: [page("domains", "Domains", "Updated Tuesday"), page("previews", "Preview links"), page("cms", "The CMS", "Draft")] },
  { ...page("reference", "Reference"), children: [page("cli", "CLI"), page("api", "API")] },
];

function PagesDemo() {
  return <Tree label="Documentation" className="w-full max-w-xs" items={PAGES} defaultExpanded={["guides"]} defaultSelected="previews" />;
}

export default function TreePage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="A project's files"
        tier="responsive"
        align="start"
        code="FilesDemo"
        caption="Press a folder to open it, and a file to choose it. Tab in and try the arrows: right opens and goes in, left closes and goes out. Type a letter to jump to a name. A file's size shows when you reach for its row."
      >
        <FilesDemo />
      </Stage>

      <Stage
        title="Pages, with no icons"
        tier="responsive"
        align="start"
        code="PagesDemo"
        caption="Every row is a page, so icon is null and depth is the indent alone."
      >
        <PagesDemo />
      </Stage>
    </Page>
  );
}
