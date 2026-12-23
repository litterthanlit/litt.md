import { useId, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { TextField } from "@/components/input";
import {
  ArchiveIcon,
  ChevronDownIcon,
  CopyIcon,
  EditIcon,
  FileIcon,
  FolderIcon,
  MoreIcon,
  PlayIcon,
  ShareIcon,
  SlidersIcon,
  TrashIcon,
} from "@/components/icons";
import { StatusTag, type ProjectStatus } from "@/components/list";
import { Tag, type TagStatus } from "@/components/tag";
import { Toaster, useToast } from "@/components/toast";
import { DeviceProvider } from "@/motion";
import {
  ContextMenu,
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
} from "@/components/menu";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "menu",
  title: "Menu",
  lede: "A dropdown of actions with one gliding highlight, from a button or where you clicked.",
  ledeByWorld: {
    heat: "A slab of actions, with brackets on the row under the keys or the pointer.",
    device: "A dropdown of actions with one highlight that keeps up with you, from a button or where you clicked.",
    rack: "A dropdown of actions with one highlight on the row in hand, from a button or where you clicked.",
    plain: "A dropdown of actions, from a button or where you clicked.",
  },
  order: 5.04, group: "Overlays",
  verbs: ["open", "select"],
  summary:
    "A dropdown of actions with one highlight that follows the keys and the pointer. It opens from its trigger, on the side it really opens on. On a phone a submenu replaces the list in the same panel. A ContextMenu is the same menu opened where you clicked: a right-click, Shift+F10 or a press and hold on touch. Every action in it is also somewhere else.",
  summaryByWorld: {
    heat: "A square slab of actions in a 1px line. The row under the keys or the pointer takes a darker cell, corner brackets and lit words, and nothing glides between rows. It slides out from the side it really opens on and never grows. On a phone a submenu replaces the list in the same slab.",
  },
  fun: "Move down the rows: the highlight reaches for each one, then gathers itself there.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["menu", "icons", "button", "toast"],
  exports: ["Menu", "ContextMenu", "MenuItem", "MenuSub", "MenuCheckboxItem", "MenuRadioGroup", "MenuRadioItem", "MenuLabel", "MenuGroup", "MenuSeparator"],
  usage: `import { Button } from "@/components/button";
import { CopyIcon, FolderIcon, MoreIcon, TrashIcon } from "@/components/icons";
import {
  ContextMenu,
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
} from "@/components/menu";

<Menu
  aria-label="Project actions"
  trigger={
    <Button variant="ghost" aria-label="Project actions" icon={<MoreIcon />} />
  }
>
  <MenuItem icon={<CopyIcon />} keys="⌘D" onSelect={duplicate}>Duplicate</MenuItem>
  <MenuSub icon={<FolderIcon />} label="Move to">
    <MenuItem icon={<FolderIcon />} onSelect={() => move("Templates")}>Templates</MenuItem>
    <MenuItem icon={<FolderIcon />} onSelect={() => move("Archive 2025")}>Archive 2025</MenuItem>
  </MenuSub>
  <MenuSeparator />
  <MenuItem icon={<TrashIcon />} danger onSelect={remove}>Delete</MenuItem>
</Menu>

{/* Options go inside a Menu too. It stays open while they change. */}
<MenuRadioGroup value={density} onValueChange={setDensity}>
  <MenuRadioItem value="comfortable">Comfortable</MenuRadioItem>
  <MenuRadioItem value="compact">Compact</MenuRadioItem>
</MenuRadioGroup>
<MenuCheckboxItem checked={thumbs} onCheckedChange={setThumbs}>Thumbnails</MenuCheckboxItem>

// Where you clicked: the same rows, opened at the pointer from a target. Put the actions somewhere else too.
<ContextMenu aria-label="Founder landing actions" trigger={<li><button type="button" onClick={open}>Founder landing</button></li>}>
  <MenuItem icon={<FileIcon />} onSelect={open}>Open</MenuItem>
  <MenuSeparator />
  <MenuItem icon={<TrashIcon />} danger onSelect={remove}>Delete</MenuItem>
</ContextMenu>`,
  use: [
    "Several related actions behind one control, such as Open, Duplicate, Move and Delete on a project.",
    "A more-actions button on a row or a card. It keeps the row quiet until someone needs the rest.",
    "View options that change in one visit. Checkbox and radio rows keep the menu open, so several can change at once.",
    "A destructive action. Put it last, after a separator, and mark it danger so it takes the danger color.",
    "Actions on the thing under the pointer, a project row, a file or a card: a ContextMenu opens the same rows where you right-clicked. It is a shortcut for people who right-click out of habit, never the only way.",
    "Submenus that must also work on a phone. Below 640px a submenu replaces the list inside the same panel, with a Back row first, so it can never land off the screen.",
  ],
  skip: [
    "The only way to an action is a right-click. A pointer menu is a shortcut that touch and keyboard users may never find, so put the actions on a ⋯ Menu, a toolbar or a shortcut first.",
    "The click goes to another page. Use a link (<a>), because a menu row cannot open in a new tab.",
    "There is only one action. Use a Button.",
    "Switching between views of the same content. Use Tabs.",
    "Searching across many pages, projects and actions. Use the Command menu.",
    "The choice needs a form, a longer explanation or a confirmation. Use a Dialog.",
  ],
  keyboard: [
    [["Enter", "Space", "ArrowDown"], "On the trigger: opens the menu and moves focus to the first row, which lights with a focus ring."],
    [["ArrowDown"], "Moves to the next row. It wraps from the last row to the first and skips disabled rows."],
    [["ArrowUp"], "Moves to the previous row, the same way."],
    [["Home", "End"], "Moves to the first or last row. PageUp and PageDown do the same."],
    [["Type"], "Typeahead: jumps to the next row whose label starts with what you type."],
    [["Enter", "Space"], "Chooses the row. The menu closes and focus returns to the trigger. Checkbox and radio rows toggle and stay open."],
    [["ArrowRight", "Enter", "Space"], "On a row that opens a submenu: opens it and moves focus into it. On a phone the list is replaced in place and focus lands on the Back row."],
    [["ArrowLeft"], "In a submenu: closes it and returns to the row that opened it. On a phone it does what the Back row does."],
    [["Enter", "Space"], "On the Back row of a phone submenu: returns to the list and puts focus on the row that opened the submenu."],
    [["Escape"], "Closes the menu and returns focus to the trigger. From a submenu it closes the whole menu."],
    [["Shift+F10", "Menu key"], "With a ContextMenu, on something focused inside the target: opens the menu at that element's bottom-left corner and lights the first row."],
    [["Tab"], "Does nothing while the menu is open. Focus stays inside it until it closes."],
  ],
  a11y: [
    "Radix supplies the roles: menu, menuitem, menuitemcheckbox, menuitemradio and separator. Checkbox and radio rows set aria-checked, and the check mark shows it too, so the state is never color alone.",
    "The menu takes its name from aria-label, or from its trigger when there is none. An icon-only trigger needs its own aria-label either way.",
    "The menu is modal. Focus stays inside it, the rest of the page is inert and hidden from screen readers, and Esc or a choice returns focus to the trigger.",
    "Rows keep real DOM focus, and the highlight is aria-hidden, so a screen reader hears the row and never the highlight. A pointer open lights nothing until the pointer moves. A keyboard open lights the first row with an inset 1px focus ring, because a faint fill alone is too weak to see.",
    "Rows are 44px tall. The icon or check sits in a fixed 16px cell, so toggling an option never shifts a label.",
    "The keys prop is text only. It does not bind the key, so wire the real shortcut yourself. A screen reader reads the hint after the label. On touch screens the hint is hidden, so a shortcut must never be the only way to reach an action.",
    "A disabled row is skipped by the arrow keys. If the reason is not obvious, say it in text elsewhere.",
    "Name a destructive row with a verb, such as Delete or Stop sharing. The danger color only backs the word up.",
    "On a phone a submenu is a list inside the same menu, not a second menu. Its first row is Back, a real menu item that takes the same keys as any other. The list that is not showing is hidden and its rows are disabled, so the arrow keys, Home, End and typeahead only reach what is on screen. After a keyboard move focus rests on a row (Back going in, the opening row going back). After a tap focus rests on the menu itself, so no row is lit.",
    "Rows are 44px on every screen. On touch screens a row fills while it is pressed, which is the only feedback a finger gets, because there is no hover.",
    "A ContextMenu has no trigger name to lend it, so aria-label is required. Nothing tells a screen reader a target has one, which is why every action must also be reachable another way. On touch it opens after a 500ms press and hold; lifting early, moving or scrolling cancels it and the tap the hold leaves behind is swallowed. A target inside another opens its own menu, never both.",
    "Under reduced motion the menu appears and leaves at once, with no travel, and the highlight jumps to the row. On a phone the two lists swap in place with no slide.",
  ],
};

const FOLDERS = ["Client work", "Templates", "Experiments", "Archive 2025"];

function ProjectMenu() {
  const [last, setLast] = useState("Nothing picked yet");
  const pick = (what: string) => () => setLast(what);
  /* A whole project cannot go on one press: the row asks, and the dialog waits for the name. */
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState("");
  const field = useId();
  const form = useId();
  const card = useRef<HTMLDivElement>(null);
  const ready = typed.trim().toLowerCase() === "northwind site";
  const ask = () => {
    setTyped("");
    /* The dialog returns focus to what had it as it opened, and the menu's row is about to leave: a frame later, the
       menu's button takes focus first. */
    requestAnimationFrame(() => {
      card.current?.querySelector("button")?.focus({ preventScroll: true });
      setAsking(true);
    });
  };
  return (
    <div className="grid w-full max-w-md gap-4">
      <div ref={card} className="flex items-center justify-between gap-4 bg-surface-2 p-4 pl-6 shadow-[inset_0_0_0_1px_var(--line)] rounded-surface">
        <div className="grid min-w-0 gap-1">
          <span className="truncate text-body font-title text-fg">Northwind site</span>
          <span className="truncate text-small text-fg-subtle">Framer · published 2 days ago</span>
        </div>
        <Menu
          aria-label="Project actions"
          trigger={
            <Button icon={<MoreIcon />} variant="ghost" aria-label="More actions" />
          }
        >
          <MenuItem icon={<FileIcon />} keys="↵" onSelect={pick("Opened Northwind site")}>Open</MenuItem>
          <MenuItem icon={<CopyIcon />} keys="⌘D" onSelect={pick("Duplicated Northwind site")}>Duplicate</MenuItem>
          <MenuItem icon={<ShareIcon />} keys="⌘L" onSelect={pick("Copied the share link")}>Share link</MenuItem>
          <MenuSub icon={<FolderIcon />} label="Move to">
            {FOLDERS.map((f) => (
              <MenuItem key={f} icon={<FolderIcon />} onSelect={pick(`Moved to ${f}`)}>{f}</MenuItem>
            ))}
          </MenuSub>
          <MenuItem icon={<ArchiveIcon />} onSelect={pick("Archived Northwind site")}>Archive</MenuItem>
          <MenuSeparator />
          <MenuItem icon={<TrashIcon />} danger onSelect={ask}>Delete…</MenuItem>
        </Menu>
      </div>
      <Dialog
        open={asking}
        onOpenChange={setAsking}
        title="Delete Northwind site?"
        actions={<>
          <Button onClick={() => setAsking(false)}>Cancel</Button>
          <Button variant="danger" type="submit" form={form} disabled={!ready} aria-describedby={ready ? undefined : `${field}-label`}>
            Delete project
          </Button>
        </>}
      >
        This permanently deletes the project and its published versions. It cannot be undone.
        <form
          id={form}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!ready) return;
            setAsking(false);
            setLast("Deleted Northwind site");
          }}
        >
          <TextField
            id={field}
            label={<>Type <bdi>Northwind site</bdi> to delete it</>}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            data-autofocus=""
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </form>
      </Dialog>
      <p className="text-caption font-normal text-fg-subtle" role="status">{last}</p>
    </div>
  );
}

function ViewMenu() {
  const [density, setDensity] = useState("comfortable");
  const [thumbs, setThumbs] = useState(true);
  const [status, setStatus] = useState(true);
  const [archived, setArchived] = useState(false);
  const shown = [thumbs && "thumbnails", status && "status", archived && "archived"].filter(Boolean).join(", ") || "nothing extra";
  return (
    <div className="grid justify-items-start gap-4">
      <Menu
        aria-label="View options"
        trigger={
          <Button icon={<SlidersIcon />}>
            View
          
<ChevronDownIcon />
</Button>
        }
      >
        <MenuLabel>Density</MenuLabel>
        <MenuRadioGroup value={density} onValueChange={setDensity}>
          <MenuRadioItem value="comfortable">Comfortable</MenuRadioItem>
          <MenuRadioItem value="compact">Compact</MenuRadioItem>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuLabel>Show</MenuLabel>
        <MenuCheckboxItem checked={thumbs} onCheckedChange={setThumbs}>Thumbnails</MenuCheckboxItem>
        <MenuCheckboxItem checked={status} onCheckedChange={setStatus}>Publish status</MenuCheckboxItem>
        <MenuCheckboxItem checked={archived} onCheckedChange={setArchived}>Archived projects</MenuCheckboxItem>
      </Menu>
      <p className="text-caption font-normal text-fg-subtle" role="status">
        {density} · {shown}
      </p>
    </div>
  );
}

function FlipMenu() {
  return (
    <div>
      <Menu
        aria-label="Share"
        trigger={
          <Button icon={<ShareIcon />}>
            Share
          
<ChevronDownIcon />
</Button>
        }
      >
        <MenuItem icon={<CopyIcon />} keys="⌘L">Copy link</MenuItem>
        <MenuItem icon={<FileIcon />}>Open preview</MenuItem>
        <MenuItem icon={<FolderIcon />}>Add to a folder</MenuItem>
        <MenuSeparator />
        <MenuItem icon={<TrashIcon />} danger>Stop sharing</MenuItem>
      </Menu>
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a take's actions on the recorder ---------- */

const TAKE_FOLDERS = ["Scene 12", "Room tone", "Foley", "Archive 2025"];

/** A delete that happens at once, with Undo in a toast. `gone` holds what is deleted, so Undo puts a row back where it was. */
function useDelete(say: (note: string) => void) {
  const { toast } = useToast(); // needs a <Toaster> above it
  const [gone, setGone] = useState<string[]>([]);
  const root = useRef<HTMLDivElement>(null);
  /* The menu's button goes with what it deleted, and Undo goes with its toast, so focus moves to the first thing here rather than to the top of the page. */
  const land = () =>
    requestAnimationFrame(() => {
      if (document.activeElement === document.body || document.activeElement?.closest("[data-toast-id]")) root.current?.querySelector<HTMLElement>("button, [role=status]")?.focus({ preventScroll: true });
    });
  const remove = (name: string) => {
    setGone((all) => [...all, name]);
    land();
    say("Nothing picked yet");
    toast({
      message: `Deleted ${name}`,
      action: {
        label: "Undo",
        keys: "⌘Z",
        onClick: () => {
          setGone((all) => all.filter((x) => x !== name));
          say(`${name} is back.`);
          land();
        },
      },
    });
  };
  return { gone, remove, root };
}

/** Where the one card was, once it is deleted. */
const NOTHING = "grid min-h-19 place-items-center rounded-surface p-4 text-small text-fg-subtle shadow-[inset_0_0_0_1px_var(--line)]";

function TakeMenu() {
  const [last, setLast] = useState("Nothing picked yet");
  const pick = (what: string) => () => setLast(what);
  const { gone, remove, root } = useDelete(setLast);
  return (
    <div ref={root} className="grid w-full max-w-md gap-4">
      {gone.length ? (
        <div className={NOTHING}>No takes left</div>
      ) : (
        <div className="flex items-center justify-between gap-4 bg-surface-2 p-4 pl-6 shadow-[inset_0_0_0_1px_var(--line)] rounded-surface">
          <div className="grid min-w-0 gap-1">
            <span className="truncate text-body font-title text-fg">take_04.wav</span>
            <span className="truncate text-small tabular-nums text-fg-subtle">48 kHz · 24 bit · 00M 14S 06F</span>
          </div>
          <Menu
            aria-label="Take actions"
            trigger={
              <Button icon={<MoreIcon />} variant="ghost" aria-label="More actions" />
            }
          >
            <MenuItem icon={<FileIcon />} keys="↵" onSelect={pick("Playing take_04.wav")}>Play</MenuItem>
            <MenuItem icon={<CopyIcon />} keys="⌘D" onSelect={pick("Duplicated take_04.wav")}>Duplicate</MenuItem>
            <MenuItem icon={<ShareIcon />} keys="⌘E" onSelect={pick("Exported take_04.wav")}>Export</MenuItem>
            <MenuSub icon={<FolderIcon />} label="Move to">
              {TAKE_FOLDERS.map((f) => (
                <MenuItem key={f} icon={<FolderIcon />} onSelect={pick(`Moved to ${f}`)}>{f}</MenuItem>
              ))}
            </MenuSub>
            <MenuItem icon={<ArchiveIcon />} onSelect={pick("Archived take_04.wav")}>Archive</MenuItem>
            <MenuSeparator />
            <MenuItem icon={<TrashIcon />} danger onSelect={() => remove("take_04.wav")}>Delete take</MenuItem>
          </Menu>
        </div>
      )}
      <p className="text-caption font-normal text-fg-subtle" tabIndex={-1} role="status">{last}</p>
    </div>
  );
}

function TakeListViewMenu() {
  const [density, setDensity] = useState("comfortable");
  const [waveforms, setWaveforms] = useState(true);
  const [markers, setMarkers] = useState(true);
  const [archived, setArchived] = useState(false);
  const shown = [waveforms && "waveforms", markers && "markers", archived && "archived takes"].filter(Boolean).join(", ") || "nothing extra";
  return (
    <div className="grid justify-items-start gap-4">
      <Menu
        aria-label="View options"
        trigger={
          <Button icon={<SlidersIcon />}>
            View
          
<ChevronDownIcon />
</Button>
        }
      >
        <MenuLabel>Density</MenuLabel>
        <MenuRadioGroup value={density} onValueChange={setDensity}>
          <MenuRadioItem value="comfortable">Comfortable</MenuRadioItem>
          <MenuRadioItem value="compact">Compact</MenuRadioItem>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuLabel>Show</MenuLabel>
        <MenuCheckboxItem checked={waveforms} onCheckedChange={setWaveforms}>Waveforms</MenuCheckboxItem>
        <MenuCheckboxItem checked={markers} onCheckedChange={setMarkers}>Markers</MenuCheckboxItem>
        <MenuCheckboxItem checked={archived} onCheckedChange={setArchived}>Archived takes</MenuCheckboxItem>
      </Menu>
      <p className="text-caption font-normal text-fg-subtle" role="status">
        {density} · {shown}
      </p>
    </div>
  );
}

function ShareTakeMenu() {
  return (
    <div>
      <Menu
        aria-label="Share"
        trigger={
          <Button icon={<ShareIcon />}>
            Share
          
<ChevronDownIcon />
</Button>
        }
      >
        <MenuItem icon={<CopyIcon />} keys="⌘L">Copy link to take</MenuItem>
        <MenuItem icon={<FileIcon />}>Play a preview</MenuItem>
        <MenuItem icon={<FolderIcon />}>Add to a folder</MenuItem>
        <MenuSeparator />
        <MenuItem icon={<TrashIcon />} danger>Stop sharing</MenuItem>
      </Menu>
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a post's actions ---------- */

const SERIES_NAMES = ["Spring series", "The garden", "Pencil studies", "No series"];

function PostMenu() {
  const [last, setLast] = useState("Nothing picked yet");
  const pick = (what: string) => () => setLast(what);
  const { gone, remove, root } = useDelete(setLast);
  return (
    <div ref={root} className="grid w-full max-w-md gap-4">
      {gone.length ? (
        <div className={NOTHING}>No posts left</div>
      ) : (
        <div className="flex items-center justify-between gap-4 bg-surface-2 p-4 pl-6 shadow-[inset_0_0_0_1px_var(--line)] rounded-surface">
          <div className="grid min-w-0 gap-1">
            <span className="truncate text-body font-title text-fg">Open water</span>
            <span className="truncate text-small text-fg-subtle">Spring series · published 2 days ago</span>
          </div>
          <Menu
            aria-label="Post actions"
            trigger={
              <Button icon={<MoreIcon />} variant="ghost" aria-label="More actions" />
            }
          >
            <MenuItem icon={<FileIcon />} keys="↵" onSelect={pick("Opened Open water")}>Open</MenuItem>
            <MenuItem icon={<CopyIcon />} keys="⌘D" onSelect={pick("Duplicated Open water")}>Duplicate</MenuItem>
            <MenuItem icon={<ShareIcon />} keys="⌘L" onSelect={pick("Copied the link to the post")}>Copy link</MenuItem>
            <MenuSub icon={<FolderIcon />} label="Move to">
              {SERIES_NAMES.map((s) => (
                <MenuItem key={s} icon={<FolderIcon />} onSelect={pick(`Moved to ${s}`)}>{s}</MenuItem>
              ))}
            </MenuSub>
            <MenuItem icon={<ArchiveIcon />} onSelect={pick("Hid Open water from the site")}>Hide from the site</MenuItem>
            <MenuSeparator />
            <MenuItem icon={<TrashIcon />} danger onSelect={() => remove("Open water")}>Delete post</MenuItem>
          </Menu>
        </div>
      )}
      <p className="text-caption font-normal text-fg-subtle" tabIndex={-1} role="status">{last}</p>
    </div>
  );
}

/* ---------- Heat's own (proposals/heat.md): garage vehicle actions and HUD menu ---------- */

const GARAGE_BAYS = ["Street", "Track", "Pursuit", "Storage"];

function GarageCarMenu() {
  const [last, setLast] = useState("Nothing picked yet");
  const pick = (what: string) => () => setLast(what);
  return (
    <div className="grid w-full max-w-md gap-4">
      <div className="flex items-center justify-between gap-4 border border-line-strong bg-canvas p-4 pl-5">
        <div className="grid min-w-0 gap-1">
          <span className="truncate text-body font-title text-fg">Skyline GT-R · Blacklist #4</span>
          <span className="truncate text-small text-fg-subtle">Rosewood Garage · tuned 14 min ago</span>
        </div>
        <Menu
          aria-label="Vehicle actions"
          trigger={
            <Button icon={<MoreIcon />} variant="ghost" aria-label="Vehicle actions" />
          }
        >
          <MenuItem icon={<FileIcon />} keys="↵" onSelect={pick("Selected Skyline GT-R for free roam")}>Drive</MenuItem>
          <MenuItem icon={<CopyIcon />} keys="D" onSelect={pick("Duplicated street tune preset")}>Duplicate tune</MenuItem>
          <MenuItem icon={<ShareIcon />} keys="L" onSelect={pick("Copied tune share code")}>Copy tune code</MenuItem>
          <MenuSub icon={<FolderIcon />} label="Move to bay">
            {GARAGE_BAYS.map((b) => (
              <MenuItem key={b} icon={<FolderIcon />} onSelect={pick(`Moved to ${b} bay`)}>{b}</MenuItem>
            ))}
          </MenuSub>
          <MenuItem icon={<ArchiveIcon />} onSelect={pick("Moved Skyline GT-R to storage")}>Send to storage</MenuItem>
          <MenuSeparator />
          <MenuItem icon={<TrashIcon />} danger onSelect={pick("Sold Skyline GT-R")}>Sell vehicle</MenuItem>
        </Menu>
      </div>
      <p className="text-caption font-normal text-fg-subtle" role="status">{last}</p>
    </div>
  );
}

function HudOptionsMenu() {
  const [layout, setLayout] = useState("minimal");
  const [minimap, setMinimap] = useState(true);
  const [splits, setSplits] = useState(true);
  const [heatBar, setHeatBar] = useState(true);
  const shown = [minimap && "minimap", splits && "sector splits", heatBar && "pursuit heat"].filter(Boolean).join(", ") || "HUD clear";
  return (
    <div className="grid justify-items-start gap-4">
      <Menu
        aria-label="HUD options"
        trigger={
          <Button icon={<SlidersIcon />}>
            HUD
          
<ChevronDownIcon />
</Button>
        }
      >
        <MenuLabel>Layout</MenuLabel>
        <MenuRadioGroup value={layout} onValueChange={setLayout}>
          <MenuRadioItem value="minimal">Minimal</MenuRadioItem>
          <MenuRadioItem value="full">Full telemetry</MenuRadioItem>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuLabel>Show on screen</MenuLabel>
        <MenuCheckboxItem checked={minimap} onCheckedChange={setMinimap}>Minimap</MenuCheckboxItem>
        <MenuCheckboxItem checked={splits} onCheckedChange={setSplits}>Sector splits</MenuCheckboxItem>
        <MenuCheckboxItem checked={heatBar} onCheckedChange={setHeatBar}>Pursuit heat</MenuCheckboxItem>
      </Menu>
      <p className="text-caption font-normal text-fg-subtle" role="status">
        {layout} · {shown}
      </p>
    </div>
  );
}

/* ---------- Press's own (plans/024, Press): deploy row actions ---------- */

function DeployRowMenu() {
  const [said, setSaid] = useState("harbor-web · main · 4f9c2e1");
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Menu
        trigger={
          <Button variant="secondary">
            Release actions
          
<MoreIcon />
</Button>
        }
      >
        <MenuLabel>harbor-web · 4f9c2e1</MenuLabel>
        <MenuItem onSelect={() => setSaid("Opened build log for 4f9c2e1.")}>Inspect build</MenuItem>
        <MenuItem onSelect={() => setSaid("Promoted 4f9c2e1 to production.")}>Promote to live</MenuItem>
        <MenuItem onSelect={() => setSaid("Copied preview URL for 4f9c2e1.")}>Copy preview URL</MenuItem>
        <MenuSeparator />
        <MenuItem danger onSelect={() => setSaid("Queued rollback to 9a2b810.")}>
          Rollback release
        </MenuItem>
      </Menu>
      <p role="status" className="font-mono text-caption text-fg-subtle">
        {said}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- at the pointer */

const PROJECTS: { id: string; name: string; client: string; status: ProjectStatus }[] = [
  { id: "founder", name: "Founder landing", client: "Marlow Labs", status: "live" },
  { id: "foundry", name: "Type foundry site", client: "Grotta Type", status: "review" },
  { id: "archive", name: "Newsletter archive", client: "Sidebar Weekly", status: "draft" },
  { id: "identity", name: "Gallery identity", client: "Halden Gallery", status: "live" },
];

/** One set of rows for both ways in: the context menu and the row's ⋯ Menu. */
function ProjectActions({ name, pick }: { name: string; pick: (what: string) => void }) {
  return (
    <>
      <MenuItem icon={<FileIcon />} keys="↵" onSelect={() => pick(`Opened ${name}`)}>
        Open
      </MenuItem>
      <MenuItem icon={<EditIcon />} onSelect={() => pick(`Renaming ${name}`)}>
        Rename
      </MenuItem>
      <MenuItem icon={<CopyIcon />} keys="⌘D" onSelect={() => pick(`Duplicated ${name}`)}>
        Duplicate
      </MenuItem>
      <MenuSub icon={<FolderIcon />} label="Move to">
        {FOLDERS.map((f) => (
          <MenuItem key={f} icon={<FolderIcon />} onSelect={() => pick(`Moved ${name} to ${f}`)}>
            {f}
          </MenuItem>
        ))}
      </MenuSub>
      <MenuItem icon={<ArchiveIcon />} onSelect={() => pick(`Archived ${name}`)}>
        Archive
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<TrashIcon />} danger onSelect={() => pick(`Deleted ${name}`)}>
        Delete
      </MenuItem>
    </>
  );
}

/* The row fills on hover, while it is pressed on a touch screen, and while its context menu is open
   (the target carries data-state="open"), so you can see which row the menu belongs to. */
const rowFill =
  "flex size-full items-center gap-2 rounded-control pr-2 transition-[background-color] duration-(--dur-instant) ease-matter " +
  "group-hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] group-data-[state=open]:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] " +
  "pointer-coarse:group-active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]";
const rowButton =
  "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-control pl-4 text-left [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

/* ----------------------------------------------------------------------- demos */

function ProjectRowsDemo() {
  const [last, setLast] = useState("Nothing picked yet");
  return (
    <div className="grid w-full max-w-xl gap-4">
      <ul aria-label="Projects" className="matter-paper w-full rounded-surface p-1 shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=flat],[data-material=matte]]:shadow-none">
        {PROJECTS.map((p) => (
          <ContextMenu
            key={p.id}
            aria-label={`${p.name} actions`}
            trigger={
              <li className="group h-16 border-b border-line in-[[data-material=flat],[data-material=matte]]:border-transparent last:border-b-0">
                <div className={rowFill}>
                  <button type="button" className={rowButton} onClick={() => setLast(`Opened ${p.name}`)}>
                    <span className="grid min-w-0 flex-1 gap-1">
                      <span className="truncate text-body font-title text-fg">{p.name}</span>
                      <span className="truncate text-caption text-fg-subtle">{p.client}</span>
                    </span>
                    <StatusTag status={p.status} className="shrink-0" />
                  </button>
                  <Menu
                    aria-label={`${p.name} actions`}
                    trigger={
                      <Button icon={<MoreIcon />} variant="ghost" aria-label={`More actions for ${p.name}`} />
                    }
                  >
                    <ProjectActions name={p.name} pick={setLast} />
                  </Menu>
                </div>
              </li>
            }
          >
            <ProjectActions name={p.name} pick={setLast} />
          </ContextMenu>
        ))}
      </ul>
      <p role="status" className="text-caption font-normal text-fg-subtle">
        {last}
      </p>
    </div>
  );
}

function PhoneRowsDemo() {
  return (
    <DeviceProvider mode="phone">
      <div className="mx-auto w-full max-w-sm">
        <ProjectRowsDemo />
      </div>
    </DeviceProvider>
  );
}

type Sort = "name" | "edited" | "size";
type AssetFile = { name: string; ext: string; kb: number; edited: string; hidden?: boolean };

const ASSETS: AssetFile[] = [
  { name: "hero", ext: "png", kb: 1240, edited: "2026-10-16" },
  { name: "og-image", ext: "png", kb: 312, edited: "2026-10-12" },
  { name: "logo", ext: "svg", kb: 8, edited: "2026-09-30" },
  { name: "brand-guide", ext: "pdf", kb: 4810, edited: "2026-09-21" },
  { name: "launch-copy", ext: "md", kb: 6, edited: "2026-10-18" },
  { name: "type-specimen", ext: "pdf", kb: 2210, edited: "2026-10-02" },
  { name: ".env", ext: "local", kb: 1, edited: "2026-10-01", hidden: true },
  { name: ".DS_Store", ext: "", kb: 6, edited: "2026-10-18", hidden: true },
];

const size = (kb: number) => (kb >= 1000 ? `${(kb / 1000).toFixed(1)} MB` : `${kb} KB`);
const ORDER: Record<Sort, (a: AssetFile, b: AssetFile) => number> = {
  name: (a, b) => a.name.replace(/^\./, "").localeCompare(b.name.replace(/^\./, "")),
  edited: (a, b) => b.edited.localeCompare(a.edited),
  size: (a, b) => b.kb - a.kb,
};

/** The folder's view options: the same rows in the context menu and in the toolbar's View menu. */
function FolderOptions({
  hidden,
  onHidden,
  extensions,
  onExtensions,
  sort,
  onSort,
}: {
  hidden: boolean;
  onHidden: (on: boolean) => void;
  extensions: boolean;
  onExtensions: (on: boolean) => void;
  sort: Sort;
  onSort: (sort: Sort) => void;
}) {
  return (
    <>
      <MenuCheckboxItem checked={hidden} onCheckedChange={onHidden}>
        Show hidden files
      </MenuCheckboxItem>
      <MenuCheckboxItem checked={extensions} onCheckedChange={onExtensions}>
        Show file extensions
      </MenuCheckboxItem>
      <MenuSeparator />
      <MenuLabel>Sort by</MenuLabel>
      <MenuRadioGroup value={sort} onValueChange={(v) => onSort(v as Sort)}>
        <MenuRadioItem value="name">Name</MenuRadioItem>
        <MenuRadioItem value="edited">Last edited</MenuRadioItem>
        <MenuRadioItem value="size">Size</MenuRadioItem>
      </MenuRadioGroup>
    </>
  );
}

function FileGridDemo() {
  const [hidden, setHidden] = useState(false);
  const [extensions, setExtensions] = useState(true);
  const [sort, setSort] = useState<Sort>("name");
  const [last, setLast] = useState("Nothing opened yet");
  const options = (
    <FolderOptions hidden={hidden} onHidden={setHidden} extensions={extensions} onExtensions={setExtensions} sort={sort} onSort={setSort} />
  );
  const files = ASSETS.filter((f) => hidden || !f.hidden).sort(ORDER[sort]);
  const fileName = (f: AssetFile) => (extensions && f.ext ? `${f.name}.${f.ext}` : f.name);
  return (
    <div className="grid w-full max-w-2xl gap-4">
      <ContextMenu
        aria-label="Assets folder options"
        trigger={
          <section aria-label="Assets folder" className="matter-paper grid gap-4 rounded-surface p-4 shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=flat],[data-material=matte]]:shadow-none">
            <div className="flex items-center justify-between gap-4">
              <div className="grid min-w-0 gap-1">
                <h3 className="truncate text-body text-fg">Assets</h3>
                <p className="truncate text-caption text-fg-subtle">Marlow Labs · {files.length} files</p>
              </div>
              <Menu
                aria-label="View options"
                trigger={
                  <Button size="sm" icon={<SlidersIcon />}>
                    View
                  
<ChevronDownIcon />
</Button>
                }
              >
                {options}
              </Menu>
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {files.map((f) => (
                <li key={f.name}>
                  <button
                    type="button"
                    onClick={() => setLast(`Opened ${f.name}${f.ext ? "." + f.ext : ""}`)}
                    className={
                      "grid w-full cursor-pointer gap-3 rounded-control p-3 text-left [-webkit-tap-highlight-color:transparent] " +
                      "transition-[background-color] duration-(--dur-instant) ease-matter hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] " +
                      "pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
                      "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
                    }
                  >
                    <span className="grid size-10 place-items-center rounded-control bg-surface-2 text-fg-muted">
                      <FileIcon />
                    </span>
                    <span className="grid min-w-0 gap-1">
                      <span className="truncate text-small font-title text-fg">{fileName(f)}</span>
                      <span className="tabular-nums text-caption font-normal text-fg-subtle">{size(f.kb)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        }
      >
        {options}
      </ContextMenu>
      <p role="status" className="text-caption font-normal text-fg-subtle">
        {last} · {hidden ? "hidden files shown" : "hidden files hidden"} · by {sort === "edited" ? "last edited" : sort}
      </p>
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a card's takes, and the card's own folder ---------- */

const TAKES: { id: string; name: string; scene: string; status: TagStatus; word: string }[] = [
  { id: "take_04", name: "take_04.wav", scene: "Scene A · interview", status: "success", word: "Saved" },
  { id: "take_05", name: "take_05.wav", scene: "Scene A · room tone", status: "warning", word: "Copying" },
  { id: "take_06", name: "take_06.wav", scene: "Scene B · scratch", status: "neutral", word: "Scratch" },
  { id: "take_07", name: "take_07.wav", scene: "Scene B · the marsh", status: "success", word: "Saved" },
];
const SCENES = ["Scene A", "Scene B", "Scene C", "Archive 2026"];

/** One set of rows for both ways in: the context menu and the row's ⋯ Menu. */
function TakeActions({ name, pick, remove }: { name: string; pick: (what: string) => void; remove: (name: string) => void }) {
  return (
    <>
      <MenuItem icon={<PlayIcon />} keys="↵" onSelect={() => pick(`Playing ${name}`)}>
        Play
      </MenuItem>
      <MenuItem icon={<EditIcon />} onSelect={() => pick(`Renaming ${name}`)}>
        Rename
      </MenuItem>
      <MenuItem icon={<CopyIcon />} keys="⌘D" onSelect={() => pick(`Duplicated ${name}`)}>
        Duplicate
      </MenuItem>
      <MenuSub icon={<FolderIcon />} label="Move to">
        {SCENES.map((s) => (
          <MenuItem key={s} icon={<FolderIcon />} onSelect={() => pick(`Moved ${name} to ${s}`)}>
            {s}
          </MenuItem>
        ))}
      </MenuSub>
      <MenuItem icon={<ArchiveIcon />} onSelect={() => pick(`Archived ${name}`)}>
        Archive
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<TrashIcon />} danger onSelect={() => remove(name)}>
        Delete take
      </MenuItem>
    </>
  );
}

function TakeRowsDemo() {
  const [last, setLast] = useState("Nothing picked yet");
  const { gone, remove, root } = useDelete(setLast);
  const rows = TAKES.filter((t) => !gone.includes(t.name));
  return (
    <div ref={root} className="grid w-full max-w-xl gap-4">
      {rows.length > 0 && (
        <ul aria-label="Takes on card A" className="matter-paper w-full rounded-surface p-1 shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=flat],[data-material=matte]]:shadow-none">
          {rows.map((t) => (
            <ContextMenu
              key={t.id}
              aria-label={`${t.name} actions`}
              trigger={
                <li className="group h-16 border-b border-line in-[[data-material=flat],[data-material=matte]]:border-transparent last:border-b-0">
                  <div className={rowFill}>
                    <button type="button" className={rowButton} onClick={() => setLast(`Playing ${t.name}`)}>
                      <span className="grid min-w-0 flex-1 gap-1">
                        <span className="truncate text-body font-title text-fg">{t.name}</span>
                        <span className="truncate text-caption text-fg-subtle">{t.scene}</span>
                      </span>
                      <Tag status={t.status} className="shrink-0">{t.word}</Tag>
                    </button>
                    <Menu
                      aria-label={`${t.name} actions`}
                      trigger={
                        <Button icon={<MoreIcon />} variant="ghost" aria-label={`More actions for ${t.name}`} />
                      }
                    >
                      <TakeActions name={t.name} pick={setLast} remove={remove} />
                    </Menu>
                  </div>
                </li>
              }
            >
              <TakeActions name={t.name} pick={setLast} remove={remove} />
            </ContextMenu>
          ))}
        </ul>
      )}
      <p tabIndex={-1} role="status" className="text-caption font-normal text-fg-subtle">
        {rows.length ? last : "No takes left"}
      </p>
    </div>
  );
}

function PhoneTakeRowsDemo() {
  return (
    <DeviceProvider mode="phone">
      <div className="mx-auto w-full max-w-sm">
        <TakeRowsDemo />
      </div>
    </DeviceProvider>
  );
}

const CARD_FILES: AssetFile[] = [
  { name: "take_04", ext: "wav", kb: 13000, edited: "2026-10-18" },
  { name: "take_03", ext: "wav", kb: 9200, edited: "2026-10-18" },
  { name: "take_02", ext: "wav", kb: 345600, edited: "2026-10-16" },
  { name: "take_01", ext: "wav", kb: 2100, edited: "2026-10-12" },
  { name: "take_04_mix", ext: "mp3", kb: 1880, edited: "2026-10-18" },
  { name: "slate", ext: "jpg", kb: 412, edited: "2026-10-12" },
  { name: ".index", ext: "db", kb: 88, edited: "2026-10-18", hidden: true },
  { name: ".trashes", ext: "", kb: 1, edited: "2026-10-01", hidden: true },
];

function CardFolderDemo() {
  const [hidden, setHidden] = useState(false);
  const [extensions, setExtensions] = useState(true);
  const [sort, setSort] = useState<Sort>("name");
  const [last, setLast] = useState("Nothing opened yet");
  const options = (
    <FolderOptions hidden={hidden} onHidden={setHidden} extensions={extensions} onExtensions={setExtensions} sort={sort} onSort={setSort} />
  );
  const files = CARD_FILES.filter((f) => hidden || !f.hidden).sort(ORDER[sort]);
  const fileName = (f: AssetFile) => (extensions && f.ext ? `${f.name}.${f.ext}` : f.name);
  return (
    <div className="grid w-full max-w-2xl gap-4">
      <ContextMenu
        aria-label="Card A folder options"
        trigger={
          <section aria-label="Card A folder" className="matter-paper grid gap-4 rounded-surface p-4 shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=flat],[data-material=matte]]:shadow-none">
            <div className="flex items-center justify-between gap-4">
              <div className="grid min-w-0 gap-1">
                <h3 className="truncate text-body text-fg">Card A</h3>
                <p className="truncate text-caption text-fg-subtle">Scene A · {files.length} files</p>
              </div>
              <Menu
                aria-label="View options"
                trigger={
                  <Button size="sm" icon={<SlidersIcon />}>
                    View
                  
<ChevronDownIcon />
</Button>
                }
              >
                {options}
              </Menu>
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {files.map((f) => (
                <li key={f.name}>
                  <button
                    type="button"
                    onClick={() => setLast(`Opened ${f.name}${f.ext ? "." + f.ext : ""}`)}
                    className={
                      "grid w-full cursor-pointer gap-3 rounded-control p-3 text-left [-webkit-tap-highlight-color:transparent] " +
                      "transition-[background-color] duration-(--dur-instant) ease-matter hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] " +
                      "pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
                      "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
                    }
                  >
                    <span className="grid size-10 place-items-center rounded-control bg-surface-2 text-fg-muted">
                      <FileIcon />
                    </span>
                    <span className="grid min-w-0 gap-1">
                      <span className="truncate text-small font-title text-fg">{fileName(f)}</span>
                      <span className="tabular-nums text-caption font-normal text-fg-subtle">{size(f.kb)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        }
      >
        {options}
      </ContextMenu>
      <p role="status" className="text-caption font-normal text-fg-subtle">
        {last} · {hidden ? "hidden files shown" : "hidden files hidden"} · by {sort === "edited" ? "last edited" : sort}
      </p>
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): the posts of a small site ---------- */

const SITE_POSTS: { id: string; name: string; note: string; status: TagStatus; word: string }[] = [
  { id: "open-water", name: "Open water", note: "Spring series · 4 min read", status: "success", word: "Published" },
  { id: "dusk-tide", name: "Dusk tide", note: "Spring series · 3 min read", status: "warning", word: "Friday" },
  { id: "silk", name: "Notes on a slow shutter", note: "No series yet · 6 min read", status: "neutral", word: "Draft" },
  { id: "garden", name: "What the garden did", note: "The garden · 5 min read", status: "success", word: "Published" },
];

function PostActions({ name, pick, remove }: { name: string; pick: (what: string) => void; remove: (name: string) => void }) {
  return (
    <>
      <MenuItem icon={<FileIcon />} keys="↵" onSelect={() => pick(`Opened ${name}`)}>
        Open
      </MenuItem>
      <MenuItem icon={<EditIcon />} onSelect={() => pick(`Renaming ${name}`)}>
        Rename
      </MenuItem>
      <MenuItem icon={<CopyIcon />} keys="⌘D" onSelect={() => pick(`Duplicated ${name}`)}>
        Duplicate
      </MenuItem>
      <MenuSub icon={<FolderIcon />} label="Move to">
        {SERIES_NAMES.map((s) => (
          <MenuItem key={s} icon={<FolderIcon />} onSelect={() => pick(`Moved ${name} to ${s}`)}>
            {s}
          </MenuItem>
        ))}
      </MenuSub>
      <MenuItem icon={<ArchiveIcon />} onSelect={() => pick(`Hid ${name} from the site`)}>
        Hide from the site
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<TrashIcon />} danger onSelect={() => remove(name)}>
        Delete post
      </MenuItem>
    </>
  );
}

function PostRowsDemo() {
  const [last, setLast] = useState("Nothing picked yet");
  const { gone, remove, root } = useDelete(setLast);
  const rows = SITE_POSTS.filter((p) => !gone.includes(p.name));
  return (
    <div ref={root} className="grid w-full max-w-xl gap-4">
      {rows.length > 0 && (
        <ul aria-label="Posts" className="matter-paper w-full rounded-surface p-1 shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=flat],[data-material=matte]]:bg-surface-1 in-[[data-material=flat],[data-material=matte]]:shadow-none">
          {rows.map((p) => (
            <ContextMenu
              key={p.id}
              aria-label={`${p.name} actions`}
              trigger={
                <li className="group h-16 border-b border-line in-[[data-material=flat],[data-material=matte]]:border-transparent last:border-b-0">
                  <div className={rowFill}>
                    <button type="button" className={rowButton} onClick={() => setLast(`Opened ${p.name}`)}>
                      <span className="grid min-w-0 flex-1 gap-1">
                        <span className="truncate text-body font-title text-fg">{p.name}</span>
                        <span className="truncate text-caption text-fg-subtle">{p.note}</span>
                      </span>
                      <Tag status={p.status} className="shrink-0">{p.word}</Tag>
                    </button>
                    <Menu
                      aria-label={`${p.name} actions`}
                      trigger={
                        <Button icon={<MoreIcon />} variant="ghost" aria-label={`More actions for ${p.name}`} />
                      }
                    >
                      <PostActions name={p.name} pick={setLast} remove={remove} />
                    </Menu>
                  </div>
                </li>
              }
            >
              <PostActions name={p.name} pick={setLast} remove={remove} />
            </ContextMenu>
          ))}
        </ul>
      )}
      <p tabIndex={-1} role="status" className="text-caption font-normal text-fg-subtle">
        {rows.length ? last : "No posts left"}
      </p>
    </div>
  );
}

export default function MenuPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Toaster>
      <Stage
        title="Project actions"
        tier="responsive"
        size="lg"
        align="start"
        code="ProjectMenu"
        byWorld={{
          press: {
            demo: <DeployRowMenu />,
            title: "Release actions",
            code: "DeployRowMenu",
            caption:
              "Deploy actions for harbor-web · 4f9c2e1. The trigger stands raised on the mist blue body; the menu opens on Press's glass surface with a single gliding highlight.",
          },
          flat: { demo: <PostMenu />, title: "Post actions", code: "PostMenu" },
          device: { demo: <TakeMenu />, title: "Take actions", code: "TakeMenu" },
          heat: {
            demo: <GarageCarMenu />,
            title: "Garage actions",
            code: "GarageCarMenu",
            caption:
              "Under Heat, the menu opens as an opaque square black slab in a 1px strong edge. Moving down the rows snaps four 8px amber corner brackets onto the active item and turns its label amber.",
          },
        }}
        caption="The panel fades and scales from 0.98 out of the trigger's corner, and slides a quarter of the travel. One highlight glides between rows on the responsive tier. Open it with the pointer and nothing is lit until you move; open it with Enter or ArrowDown and the first row lights with a focus ring. Hover Move to for the submenu: it is solid, because glass never sits on glass."
      >
        <ProjectMenu />
      </Stage>

      <Stage
        title="On a phone"
        tier="responsive"
        size="lg"
        align="start"
        code="ProjectMenu"
        caption="On a narrow screen the menu still opens beside its button, but a submenu does not fly out sideways, where it would land off the screen. Open Move to: the list is replaced inside the same panel, with a Back row first. The two lists cross-fade and slide the way Tabs panels do, and the panel snaps to the height of the new list. On a touch screen a row also fills while it is pressed and the shortcut hints go. This stage forces the phone behavior, so a mouse can try it."
        byWorld={{
          device: {
            demo: (
              <DeviceProvider mode="phone">
                <TakeMenu />
              </DeviceProvider>
            ),
            code: "TakeMenu",
          },
          heat: {
            demo: (
              <DeviceProvider mode="phone">
                <GarageCarMenu />
              </DeviceProvider>
            ),
            code: "GarageCarMenu",
          },
        }}
      >
        <DeviceProvider mode="phone">
          <ProjectMenu />
        </DeviceProvider>
      </Stage>

      <Stage
        title="Checkbox and radio"
        tier="responsive"
        align="start"
        code="ViewMenu"
        byWorld={{
          device: { demo: <TakeListViewMenu />, code: "TakeListViewMenu" },
          heat: { demo: <HudOptionsMenu />, code: "HudOptionsMenu" },
        }}
        caption="The check lives in a fixed 16px cell, so toggling an option never shifts a label. The menu stays open while you change several options, and the highlight keeps gliding."
      >
        <ViewMenu />
      </Stage>

      <Stage
        title="Opens upward"
        tier="responsive"
        size="lg"
        align="end"
        code="FlipMenu"
        byWorld={{ device: { demo: <ShareTakeMenu />, code: "ShareTakeMenu" } }}
        caption="This trigger sits in the bottom-right corner, so the menu flips up. The entrance follows the side it opens on: it rises out of the trigger instead of sinking, and the scale grows from the bottom-right corner."
      >
        <FlipMenu />
      </Stage>

      <Stage
        title="Right-click a project"
        tier="responsive"
        size="lg"
        align="start"
        code="ProjectRowsDemo"
        caption="Right-click a row, or focus one and press Shift+F10. It is the Menu, opened at the pointer: the same glass and rows, and one highlight that glides between them. It grows from the pointer's corner and slides a quarter of the travel from the side it opens on. Move to opens a solid submenu. The row keeps its fill while its menu is open. Every action is also on the row's ⋯ button, because a context menu is a shortcut that touch and keyboard users may never find."
        byWorld={{
          flat: {
            demo: <PostRowsDemo />,
            title: "Right-click a post",
            code: "PostRowsDemo",
            caption:
              "A small site's posts. Right-click a row, or focus one and press Shift+F10. It is the Menu, opened at the pointer, and one highlight glides between its rows. It grows from the pointer's corner and slides a quarter of the travel from the side it opens on. Move to opens a submenu of series. The row keeps its fill while its menu is open. Every action is also on the row's ⋯ button, because a context menu is a shortcut that touch and keyboard users may never find.",
          },
          device: {
            demo: <TakeRowsDemo />,
            title: "Right-click a take",
            code: "TakeRowsDemo",
            caption:
              "The takes on a recorder's card. Right-click a row, or focus one and press Shift+F10. It is the Menu, opened at the pointer: the same glass and rows, and the chosen row lit. It grows from the pointer's corner and slides a quarter of the travel from the side it opens on. Move to opens a submenu of scenes. The row keeps its fill while its menu is open. Every action is also on the row's ⋯ button, because a context menu is a shortcut that touch and keyboard users may never find.",
          },
        }}
      >
        <ProjectRowsDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="responsive"
        size="lg"
        align="start"
        code="PhoneRowsDemo"
        caption="On a touch screen a press and hold opens it at the finger, the same hold that opens a tooltip, and the tap that follows does not also open the project. The browser's callout and text selection stay off on the row. The menu stays beside the finger, and Move to replaces the list in place with a Back row first. This stage forces the phone behavior, so a mouse press and hold stands in for the finger."
        byWorld={{
          device: {
            demo: <PhoneTakeRowsDemo />,
            code: "PhoneTakeRowsDemo",
            caption:
              "On a touch screen a press and hold opens it at the finger, the same hold that opens a tooltip, and the tap that follows does not also play the take. The browser's callout and text selection stay off on the row. The menu stays beside the finger, and Move to replaces the list in place with a Back row first. This stage forces the phone behaviour, so a mouse press and hold stands in for the finger.",
          },
        }}
      >
        <PhoneRowsDemo />
      </Stage>

      <Stage
        title="View options on a folder"
        tier="responsive"
        size="lg"
        align="start"
        code="FileGridDemo"
        caption="Right-click anywhere in the folder. The checks sit in a fixed 16px cell, so a label never shifts, and the menu stays open while you change several options. The grid follows at once. The View button holds the same rows, so nothing lives only in the context menu."
        byWorld={{
          device: {
            demo: <CardFolderDemo />,
            title: "View options on a card",
            code: "CardFolderDemo",
            caption:
              "Right-click anywhere on the card's folder. The checks sit in a fixed 16px cell, so a label never shifts, and the menu stays open while you change several options. The grid follows at once. The View button holds the same rows, so nothing lives only in the context menu.",
          },
        }}
      >
        <FileGridDemo />
      </Stage>
    </Toaster>
    </Page>
  );
}
