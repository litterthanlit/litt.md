import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import {
  CommandMenu,
  CommandPanel,
  useCommandShortcut,
  type CommandGroup,
  type CommandItem,
} from "@/components/command-menu";
import {
  ArrowUpRightIcon,
  CopyIcon,
  FolderIcon,
  SearchIcon,
  SettingsIcon,
} from "@/components/icons";
/* Device's own glyphs, apart, so the shared demo's imports stay as they are. */
import { ActivityIcon, ClockIcon, DownloadIcon, FlagIcon, PlayIcon } from "@/components/icons";
/* Matte's kinds: each row starts with what it is. */
import { CloudIcon, FileIcon, LinkIcon, MoonIcon, PlusIcon, UserIcon, UsersIcon } from "@/components/icons";
import { DeviceProvider, useMaterial, useMotionDial } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta, type PageStudy } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "command-menu",
  title: "Command menu",
  lede: "Every page and action, from the keyboard.",
  order: 5.06, group: "Overlays",
  verbs: ["type", "open"],
  summary:
    "Search every page, project and action from the keyboard. One field and one list: what you type leads, then the first match, lit with a soft fill. Groups have grey labels and shortcuts sit grey on the right. Recent items show before you type, and a search that finds nothing says so in one line and offers the nearest thing. On a phone it sits at the top edge and follows the keyboard.",
  fun: "Move through the results: the highlight reaches for each row, then gathers itself there.",
  tiers: ["instant", "responsive"],
  mechanism:
    "The hand opens it with a press or the shortcut, then types. The field keeps focus the whole time, and the rows only light. One highlight moves to the row you point at or arrow to, and a keyboard move adds a focus ring. Opened by the shortcut or a key, it appears and leaves at once, because something opened hundreds of times a day must not make you wait; the menu tells from the last key or press on the page. Opened by a click, it opens on the responsive tier, 200ms with no bounce, the way its world's body opens a panel. Typing is instant, and the list never animates its height. Under reduced motion the panel appears at once and the highlight jumps to the row.",
  movesByWorld: {
    device: "The hand opens it with a press or the shortcut, then types. The field keeps focus the whole time, and the rows only light. One highlight jumps to the row you point at or arrow to, and a keyboard move adds a focus ring. Opened by the shortcut, it appears and leaves at once. Opened by a click, it switches on where it stands, in steps, with no slide. The search and the rows are set in the mono. Typing is instant, and the list never animates its height. Under reduced motion the panel appears at once.",
  },
};

export const docs: PageDocs = {
  components: ["command-menu", "icons", "button"],
  exports: ["CommandMenu", "useCommandShortcut", "CommandPanel"],
  usage: `import { useState } from "react";
import { Button } from "@/components/button";
import { CommandMenu, CommandPanel, useCommandShortcut, type CommandGroup } from "@/components/command-menu";
import { SearchIcon } from "@/components/icons";

/* A group is { id, heading, items, kind? }. An item is { id, label, icon?, shortcut?, disabled? }.
   kind "recent" shows only before you type; kind "fallback" only when nothing matches, with the query after it. */
const groups: CommandGroup[] = [
  { id: "recent", heading: "Recent", kind: "recent", items: [{ id: "billing", label: "Open billing settings" }] },
  { id: "go", heading: "Go to", items: [{ id: "invoices", label: "Invoices", shortcut: "G I" }] },
  { id: "actions", heading: "Actions", items: [{ id: "new", label: "New project", shortcut: "N" }] },
  { id: "docs", heading: "Docs", kind: "fallback", items: [{ id: "search-docs", label: "Search the docs for" }] },
];

function Search() {
  const [open, setOpen] = useState(false);
  /* A shortcut or a key opens it at once; a click animates it. The menu tells which by itself. */
  useCommandShortcut(() => setOpen((o) => !o));
  return (
    <>
      <Button icon={<SearchIcon />} keys="⌘K" onClick={() => setOpen(true)}>
        Search
      </Button>
      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        groups={groups}
        placeholder="Search commands"
        onSelect={(item, query) => (item.id === "search-docs" ? searchDocs(query) : run(item.id))}
      />
    </>
  );
}

{/* Without the dialog: CommandPanel inside a surface you provide. */}
<CommandPanel groups={groups} query={query} onQueryChange={setQuery} onSelect={(item) => run(item.id)} />`,
  use: [
    "Jumping to any page, project or action from the keyboard, when a nav cannot hold them all.",
    "A phone layout that hides the nav. The command menu can hold those pages.",
    "Long lists where typing is faster than scrolling: projects, templates, settings.",
    "Actions that have no place on the page, such as Switch theme or Invite a teammate.",
    "Always with a visible Search button that shows the ⌘K hint, so people can find it without knowing the shortcut. On a phone the hint is hidden, and the button still opens it.",
  ],
  skip: [
    "A few actions on one thing. Use a Menu.",
    "Filtering a list that is already on the page. Use a search field above that list, because the command menu jumps somewhere and does not filter a view.",
    "Switching between views of the same content. Use Tabs.",
    "Ranked or fuzzy results. It matches a piece of the label, ignoring case, and keeps the original order, so use a real search for content.",
    "A form or a confirmation. Use a Dialog.",
    "A list you want to drag away on a phone. The command menu is not draggable, because its list scrolls. It closes with Cancel, Esc or a tap outside.",
  ],
  keyboard: [
    [["⌘K", "Ctrl+K"], "Opens the menu, or closes it when it is open. useCommandShortcut listens for it while the page that calls it is mounted."],
    [["Type"], "Filters the rows by label, ignoring case, and hides the recent ones. The order stays the same, the letters you typed show at the title weight, and the first enabled row is lit. With no match, the nearest thing (a fallback row) is lit."],
    [["ArrowDown"], "Lights the next enabled row. It wraps from the last row to the first and skips disabled rows."],
    [["ArrowUp"], "Lights the previous enabled row, the same way."],
    [["Enter"], "Chooses the lit row and closes the menu. With no match and no fallback row, nothing happens."],
    [["Escape"], "Clears the query first. With an empty field it closes the menu and returns focus to where it was."],
    [["Tab"], "Stays in the search field, because it is the only thing in the dialog that takes focus. On a touch screen it also reaches the Cancel button."],
  ],
  a11y: [
    "The field is a combobox and the rows are options in a listbox. Focus never leaves the field, and aria-activedescendant names the lit row, so a screen reader reads the row while you keep typing. Clicking a row does not steal focus either.",
    "In the dialog form, Radix Dialog traps focus, hides the page behind from screen readers and closes on Esc. The dialog is named Command menu, and focus goes back to whatever had it before the menu opened.",
    "The field is named by its placeholder, and the Results list and each group have a label; the group label is its heading. The other words are written in English inside the component, so edit them in the file for another language.",
    "The lit row is a soft fill, and aria-activedescendant tells a screen reader which row it is while focus stays in the field.",
    "A disabled row is marked aria-disabled, is never lit, and Enter and clicks skip it. If the reason is not obvious, say it in text elsewhere.",
    "When nothing matches, one line says so (\"Nothing called teel\") in a status region, so a screen reader hears it, and a fallback row offers the nearest thing with the query in it.",
    "Rows are 44px and the field is 52px. On touch screens the field uses 16px text, so iOS does not zoom in when it is focused.",
    "While an input method is composing a word, Enter, Esc, the arrows and the shortcut do nothing to the menu.",
    "Give every item an id that is unique across all groups, because the ids name the rows for screen readers. The shortcut text on a row is a hint and does not bind the key.",
    "Under reduced motion the dialog appears and leaves at once, with no travel, and the highlight jumps to the row.",
    "On a narrow screen the panel sits at the top edge and its list is as tall as the visible screen less the on-screen keyboard (read from the visual viewport), so no row hides behind the keyboard. The list scrolls inside the panel.",
    "On a touch screen the field keeps focus when the menu opens, because typing is the point. The row shortcuts are not rendered, since a finger has no keys, and a Cancel button (44px tall) sits beside the field. Cancel is also the visible way to close, as a phone has no Esc.",
  ],
};

const GROUPS: CommandGroup[] = [
  {
    id: "recent",
    heading: "Recent",
    kind: "recent",
    items: [
      { id: "billing", label: "Open billing settings", shortcut: "G B" },
      { id: "invite", label: "Invite a teammate" },
    ],
  },
  {
    id: "go",
    heading: "Go to",
    items: [
      { id: "invoices", label: "Invoices", shortcut: "G I" },
      { id: "deploys", label: "Deploys", shortcut: "G D" },
      { id: "team", label: "Team", shortcut: "G T" },
    ],
  },
  {
    id: "actions",
    heading: "Actions",
    items: [
      { id: "new", label: "New project", shortcut: "N" },
      { id: "link", label: "Copy link", shortcut: "⌘L" },
      { id: "theme", label: "Toggle dark mode", shortcut: "⌘⇧D" },
      { id: "export", label: "Export build", disabled: true },
    ],
  },
  { id: "docs", heading: "Docs", kind: "fallback", items: [{ id: "search-docs", label: "Search the docs for" }] },
];

/* In Matte each row starts with an icon of what it is: a new thing is a plus, a page its own icon, a command its verb's. */
const KINDS: Record<string, ReactNode> = {
  billing: <SettingsIcon />,
  invite: <UserIcon />,
  invoices: <FileIcon />,
  deploys: <CloudIcon />,
  team: <UsersIcon />,
  new: <PlusIcon />,
  link: <LinkIcon />,
  theme: <MoonIcon />,
  export: <DownloadIcon />,
  "search-docs": <SearchIcon />,
};
const MATTE_GROUPS: CommandGroup[] = GROUPS.map((group) => ({ ...group, items: group.items.map((item) => ({ ...item, icon: KINDS[item.id] })) }));
const useGroups = () => (useMaterial() === "matte" ? MATTE_GROUPS : GROUPS);

function OpenDemo() {
  const groups = useGroups();
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState("");

  useCommandShortcut(() => setOpen((o) => !o));

  return (
    <div className="grid justify-items-center">
      <Button icon={<SearchIcon />} keys="⌘K" onClick={() => setOpen(true)}>
        Search
      </Button>
      <p className={last ? "pt-4 text-caption font-normal text-fg-subtle" : "sr-only"} role="status">{last}</p>
      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        groups={groups}
        onSelect={(item: CommandItem, query) => setLast(`Picked ${item.label}${query && item.id.startsWith("search") ? ` ${query}` : ""}`)}
      />
    </div>
  );
}

/* The same panel body, without the dialog. A solid surface: it is not floating here. */
function PanelDemo({ initialQuery = "" }: { initialQuery?: string }) {
  const groups = useGroups();
  const [query, setQuery] = useState(initialQuery);
  const [last, setLast] = useState("");
  return (
    <div className="grid w-full justify-items-center">
      <div className="w-full min-w-0 max-w-140 rounded-surface bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=matte]]:bg-surface-1 in-[[data-material=matte]]:shadow-none in-[[data-material=plain]]:bg-canvas in-[[data-material=plain]]:shadow-[inset_0_0_0_1px_var(--line-control)]">
        <CommandPanel groups={groups} query={query} onQueryChange={setQuery} onSelect={(item) => setLast(`Picked ${item.label}`)} initialSource="pointer" />
      </div>
      <p className={last ? "pt-4 text-caption font-normal text-fg-subtle" : "sr-only"} role="status">{last}</p>
    </div>
  );
}

/* The study's object is the panel at rest, inline in its frame, with the first row lit. "export" leaves only the disabled row. */
const FILTERED_DISABLED = "export";

/* Replay: the real dialog, opened 300ms after it mounts and closed 1.5s later. Under reduced motion it opens at once. */
function ReplayDemo() {
  const groups = useGroups();
  const { reduced } = useMotionDial();
  const [open, setOpen] = useState(reduced);
  useEffect(() => {
    if (reduced) return;
    const opens = setTimeout(() => setOpen(true), 300);
    const closes = setTimeout(() => setOpen(false), 1800);
    return () => {
      clearTimeout(opens);
      clearTimeout(closes);
    };
  }, [reduced]);
  return (
    <div className="grid justify-items-center">
      <Button icon={<SearchIcon />} keys="⌘K" onClick={() => setOpen(true)}>
        Search
      </Button>
      <CommandMenu open={open} onOpenChange={setOpen} groups={groups} onSelect={() => {}} />
    </div>
  );
}

export const study: PageStudy = {
  object: <PanelDemo />,
  parts: [
    { name: "The search", selector: "[role=combobox]" },
    { name: "The group label", selector: "[role=group] > div" },
    { name: "The highlight", selector: "[data-ring]" },
    { name: "The row", selector: "[role=option]" },
    { name: "A disabled row", selector: "[aria-disabled=true]" },
  ],
  states: {
    default: <PanelDemo />,
    disabled: <PanelDemo initialQuery={FILTERED_DISABLED} />,
    empty: <EmptyDemo />,
  },
  replay: {
    label: "Replay",
    caption: "Watch the panel arrive from the Search button, then leave. It opens 300ms after it mounts.",
    run: () => <ReplayDemo />,
  },
};

function EmptyDemo() {
  return <PanelDemo initialQuery="teel" />;
}

/* A phone in a frame: the touch layout of the panel, and the real dialog at the top edge of the screen. */
function PhoneDemo() {
  const groups = useGroups();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [last, setLast] = useState("");
  return (
    <DeviceProvider mode="phone">
      <div className="grid w-full justify-items-center gap-6">
        <Button icon={<SearchIcon />} onClick={() => setOpen(true)}>
          Search
        </Button>
        <p className={last ? "text-caption font-normal text-fg-subtle" : "sr-only"} role="status">{last}</p>
        <div className="w-full min-w-0 max-w-sm rounded-surface bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=matte]]:bg-surface-1 in-[[data-material=matte]]:shadow-none">
          <CommandPanel
            groups={groups}
            query={query}
            onQueryChange={setQuery}
            onSelect={(item) => setLast(`Picked ${item.label}`)}
            onCancel={() => setQuery("")}
            initialSource="pointer"
          />
        </div>
        <CommandMenu
          open={open}
          onOpenChange={setOpen}
          groups={groups}
          onSelect={(item: CommandItem, query) => setLast(`Picked ${item.label}${query && item.id.startsWith("search") ? ` ${query}` : ""}`)}
        />
      </div>
    </DeviceProvider>
  );
}

/* ---------- Device's own (plans/024, phase 3): the recorder's commands, places and takes ---------- */

const TAKE_GROUPS: CommandGroup[] = [
  {
    id: "go",
    heading: "Go to",
    items: [
      { id: "library", label: "Library", icon: <FolderIcon /> },
      { id: "recent", label: "Recent takes", icon: <ClockIcon /> },
      { id: "exports", label: "Exports", icon: <FolderIcon /> },
      { id: "settings", label: "Settings", icon: <SettingsIcon />, shortcut: "⌘," },
    ],
  },
  {
    id: "takes",
    heading: "Takes",
    items: [
      { id: "take-04", label: "take_04.wav", icon: <ActivityIcon /> },
      { id: "take-03", label: "take_03.wav", icon: <ActivityIcon /> },
      { id: "take-02", label: "take_02.wav", icon: <ActivityIcon /> },
      { id: "room-tone", label: "room_tone_kitchen.wav", icon: <ActivityIcon /> },
    ],
  },
  {
    id: "actions",
    heading: "Actions",
    items: [
      { id: "play", label: "Play last take", icon: <PlayIcon />, shortcut: "Space" },
      { id: "export", label: "Export take", icon: <DownloadIcon />, shortcut: "⌘E" },
      { id: "marker", label: "Add marker", icon: <FlagIcon />, shortcut: "M" },
      { id: "copy", label: "Copy file name", icon: <CopyIcon />, shortcut: "⌘C" },
      { id: "stems", label: "Export stems", icon: <ArrowUpRightIcon />, disabled: true },
    ],
  },
];

function RecorderOpenDemo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState("");

  useCommandShortcut(() => setOpen((o) => !o));

  return (
    <div className="grid justify-items-center">
      <Button icon={<SearchIcon />} keys="⌘K" onClick={() => setOpen(true)}>
        Search
      </Button>
      <p className="sr-only" role="status">{last}</p>
      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        groups={TAKE_GROUPS}
        onSelect={(item: CommandItem, query) => setLast(`Picked ${item.label}${query && item.id.startsWith("search") ? ` ${query}` : ""}`)}
      />
    </div>
  );
}

/* The same panel body, without the dialog: a plate of the body with its count along the foot. */
function RecorderPanelDemo({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState<{ text: string; detail?: string } | null>(null);
  return (
    <div
      className="w-full min-w-0 max-w-140 overflow-hidden rounded-surface text-fg [background:var(--plate-face)] shadow-[var(--plate-edge),var(--shadow-float)] forced-colors:border"
    >
      <CommandPanel
        groups={TAKE_GROUPS}
        query={query}
        onQueryChange={(q) => {
          setQuery(q);
          setStatus(null);
        }}
        onSelect={(item) => setStatus({ text: "Ran", detail: item.label })}
        status={status}
        initialSource="pointer"
      />
    </div>
  );
}

function RecorderEmptyDemo() {
  return <RecorderPanelDemo initialQuery="tuba" />;
}

function RecorderPhoneDemo() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [last, setLast] = useState("");
  return (
    <DeviceProvider mode="phone">
      <div className="grid w-full justify-items-center gap-6">
        <Button icon={<SearchIcon />} onClick={() => setOpen(true)}>
          Search
        </Button>
        <p className={last ? "text-caption font-normal text-fg-subtle" : "sr-only"} role="status">{last}</p>
        <div className="w-full min-w-0 max-w-sm rounded-surface bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=matte]]:bg-surface-1 in-[[data-material=matte]]:shadow-none">
          <CommandPanel
            groups={TAKE_GROUPS}
            query={query}
            onQueryChange={setQuery}
            onSelect={(item) => setLast(`Picked ${item.label}`)}
            onCancel={() => setQuery("")}
            initialSource="pointer"
          />
        </div>
        <CommandMenu
          open={open}
          onOpenChange={setOpen}
          groups={TAKE_GROUPS}
          onSelect={(item: CommandItem, query) => setLast(`Picked ${item.label}${query && item.id.startsWith("search") ? ` ${query}` : ""}`)}
        />
      </div>
    </DeviceProvider>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a small site's posts, pages and actions ---------- */

const SITE_GROUPS: CommandGroup[] = [
  {
    id: "recent",
    heading: "Recent",
    kind: "recent",
    items: [
      { id: "open-water", label: "Open water" },
      { id: "letter", label: "Letter", shortcut: "G L" },
    ],
  },
  {
    id: "pages",
    heading: "Go to",
    items: [
      { id: "posts", label: "Posts", shortcut: "G P" },
      { id: "series", label: "Series" },
      { id: "settings", label: "Settings", shortcut: "⌘," },
    ],
  },
  {
    id: "posts",
    heading: "Posts",
    items: [
      { id: "dusk-tide", label: "Dusk tide" },
      { id: "silk", label: "Notes on a slow shutter" },
      { id: "garden", label: "What the garden did" },
    ],
  },
  {
    id: "actions",
    heading: "Actions",
    items: [
      { id: "new", label: "New post", shortcut: "N" },
      { id: "link", label: "Copy the site's link", shortcut: "⌘L" },
      { id: "theme", label: "Switch theme" },
      { id: "reader", label: "Add a reader" },
      { id: "send", label: "Send issue 14 now", disabled: true },
    ],
  },
  { id: "search", heading: "Search", kind: "fallback", items: [{ id: "search-posts", label: "Search the posts for" }] },
];

function SiteOpenDemo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState("");

  useCommandShortcut(() => setOpen((o) => !o));

  return (
    <div className="grid justify-items-center">
      <Button icon={<SearchIcon />} keys="⌘K" onClick={() => setOpen(true)}>
        Search
      </Button>
      <p className="sr-only" role="status">{last}</p>
      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        groups={SITE_GROUPS}
        onSelect={(item: CommandItem, query) => setLast(`Picked ${item.label}${query && item.id.startsWith("search") ? ` ${query}` : ""}`)}
      />
    </div>
  );
}

/* Flat's tile: the panel on the page, typing a search, a letter at a time, then the next, until a hand arrives. */
const SEARCHES = ["open", "send", "theme"];

function SiteTypingTile() {
  const [query, setQuery] = useState("");
  const run = useSelfRun((n) => {
    /* Each search: its letters one by one, a beat held, then cleared. */
    const per = SEARCHES.map((w) => w.length + 9);
    const cycle = per.reduce((a, b) => a + b, 0);
    let at = n % cycle;
    for (const [i, word] of SEARCHES.entries()) {
      if (at < per[i]!) {
        setQuery(word.slice(0, Math.min(word.length, at)));
        return;
      }
      at -= per[i]!;
    }
  }, { every: 180, first: 900 });
  return (
    <div ref={run.ref} className="grid w-full min-w-0 justify-items-center">
      <div className="matter-paper w-full min-w-0 max-w-md rounded-surface bg-surface-1 [--cmd-list-max:9.5rem] forced-colors:border">
        <CommandPanel groups={SITE_GROUPS} query={query} onQueryChange={setQuery} initialSource="pointer" onSelect={() => setQuery("")} />
      </div>
    </div>
  );
}

function RecorderPanelTile() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<{ text: string; detail?: string } | null>(null);
  return (
    <div
      className="w-full min-w-0 max-w-md overflow-hidden rounded-surface text-fg [background:var(--plate-face)] shadow-[var(--plate-edge),var(--shadow-float)] [--cmd-list-max:10rem] forced-colors:border"
    >
      <CommandPanel
        groups={TAKE_GROUPS}
        query={query}
        onQueryChange={(q) => {
          setQuery(q);
          setStatus(null);
        }}
        onSelect={(item) => setStatus({ text: "Ran", detail: item.label })}
        status={status}
        initialSource="pointer"
      />
    </div>
  );
}

export default function CommandMenuPage() {
  return (
    <Page meta={meta} docs={docs} study={study} tileByWorld={{ flat: <SiteTypingTile />, device: <RecorderPanelTile /> }}>
      <Stage
        title="Open it"
        tier="responsive"
        caption="⌘K or Ctrl+K opens it while this page is open, at once and with no animation, and closes it the same way. Before you type it shows the recent items. A click on Search animates it: the overlay fades on opacity only, the panel arrives in the material's way on the responsive tier and leaves with the quicker exit."
        code="OpenDemo"
        byWorld={{ flat: { demo: <SiteOpenDemo />, code: "SiteOpenDemo" }, device: { demo: <RecorderOpenDemo />, code: "RecorderOpenDemo" } }}
      >
        <OpenDemo />
      </Stage>

      <Stage
        title="Keyboard and glide"
        tier="responsive"
        size="lg"
        caption="The first enabled row is always lit, a soft fill, and the letters you typed show at the title weight. Arrows move and wrap, skipping disabled rows, and Enter fires only on the lit row. Esc clears the query first, then closes. The highlight glides to the row nearest the pointer or follows the arrow keys. Typing changes the list instantly and the panel never animates its height."
        code="PanelDemo"
        byWorld={{ device: { demo: <RecorderPanelDemo />, code: "RecorderPanelDemo" } }}
      >
        <PanelDemo />
      </Stage>

      <Stage
        title="Empty state"
        tier="instant"
        caption="Filtering keeps the original order and hides the recent items. When nothing matches, one grey line says so, Nothing called teel, and the nearest thing is offered with the query in it: Search the docs for teel."
        code="EmptyDemo"
        byWorld={{ device: { demo: <RecorderEmptyDemo />, code: "RecorderEmptyDemo" } }}
      >
        <EmptyDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="responsive"
        size="lg"
        caption="The panel moves to the top edge and follows the visible screen, so the keyboard never covers a row. The row shortcuts go, a Cancel button sits beside the field, and the field keeps focus because typing is the point. Opened by a tap, it drops in from the top and is not draggable, because its list scrolls. This stage forces the phone layout on a desktop."
        code="PhoneDemo"
        byWorld={{ device: { demo: <RecorderPhoneDemo />, code: "RecorderPhoneDemo" } }}
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
