/**
 * Discovery: how someone finds a component in a world's gallery view and wall (world-gallery.tsx, studies-wall.tsx),
 * kept to one quiet row of words.
 *
 * - The row: Search, a category, the five interactions (Drag, Press, Swipe, Type, Scroll), Recently added, Saved, and
 *   Random. On a phone it is Search and one Filter button that opens the rest.
 * - Filters live in the address (?cat=Inputs&does=drag&new=1&saved=1), written with replaceState so Back never fills
 *   with filter steps, so a filtered view can be shared. Saved is the exception to sharing: it is this browser's own.
 * - The interactions are written by hand (interactions.ts). Recently added is read from the changelog the build already
 *   parses (generated/changelog.json): the parts named by an "added" entry in the newest releases that added anything.
 * - Favorites are a heart on a tile's caption row, kept in localStorage; storage that throws leaves a session-only list.
 * - Random opens one of the parts on screen: in Flat's viewer (flat-viewer.tsx), and in every other world on its page.
 * - Related, on a component's page: three other parts from its group or sharing one of its interactions.
 */
import { useCallback, useId, useMemo, useState, useSyncExternalStore } from "react";
import { Kbd } from "@/components/kbd";
import { SearchIcon } from "@/components/icons";
import changelog from "../generated/changelog.json";
import { openViewer } from "./flat-viewer";
import { INTERACTIONS, INTERACTIONS_BY_PAGE, type Interaction } from "./interactions";
import { PAGE_GROUPS } from "./kit";
import { flatLike, type Material } from "./look";
import { inWorld, pages, type PageEntry } from "./registry";
import { navigate, routeHref } from "./route";
import { useOpenSearch } from "./search";

/* ---------------------------------------------------------------- the address */

const QUERY_EVENT = "matter:discovery";
const WORLD_PREFIXES = ["press-", "flat-", "device-", "plain-", "rack-", "heat-", "matte-"];

export type Discovery = {
  /** One of PAGE_GROUPS, or null for All. */
  group: string | null;
  does: Interaction | null;
  /** Only the parts the newest releases added. */
  fresh: boolean;
  /** Only the parts hearted in this browser. */
  saved: boolean;
};

const subscribeQuery = (change: () => void) => {
  window.addEventListener("popstate", change);
  window.addEventListener(QUERY_EVENT, change);
  window.addEventListener("matter:navigate", change);
  return () => {
    window.removeEventListener("popstate", change);
    window.removeEventListener(QUERY_EVENT, change);
    window.removeEventListener("matter:navigate", change);
  };
};
const readSearch = () => location.search;

/** Changes the discovery keys in the address and leaves every other (the look) as it is. */
function writeQuery(patch: Partial<Record<"cat" | "does" | "new" | "saved", string | null>>) {
  const q = new URLSearchParams(location.search);
  for (const [k, v] of Object.entries(patch)) {
    if (v == null) q.delete(k);
    else q.set(k, v);
  }
  const s = q.toString();
  history.replaceState(history.state, "", location.pathname + (s ? `?${s}` : "") + location.hash);
  window.dispatchEvent(new Event(QUERY_EVENT));
}

/** The filters the address names. `groups` are the categories this view has, so an address naming another reads as All. */
function parse(search: string, groups: readonly string[]): Discovery {
  const q = new URLSearchParams(search);
  const cat = q.get("cat");
  const does = q.get("does");
  return {
    group: cat && groups.includes(cat) ? cat : null,
    does: INTERACTIONS.find((i) => i.toLowerCase() === does) ?? null,
    fresh: q.get("new") === "1",
    saved: q.get("saved") === "1",
  };
}

/* ---------------------------------------------------------------- favorites */

const SAVED_KEY = "matter-gallery:saved";
let kept: string[] | null = null;
const keptListeners = new Set<() => void>();

function readKept(): string[] {
  if (kept) return kept;
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
    kept = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    kept = [];
  }
  return kept;
}

function toggleSaved(id: string) {
  const now = readKept();
  kept = now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(kept));
  } catch {
    /* Private mode or a full disk: it stays saved until the page closes. */
  }
  keptListeners.forEach((l) => l());
}

const subscribeKept = (change: () => void) => {
  keptListeners.add(change);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== SAVED_KEY) return;
    kept = null;
    change();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    keptListeners.delete(change);
    window.removeEventListener("storage", onStorage);
  };
};

/** The ids this browser has saved. */
export function useSaved(): readonly string[] {
  return useSyncExternalStore(subscribeKept, readKept, () => []);
}

/* ---------------------------------------------------------------- recently added */

/** How many releases that added something count as recent. */
const RECENT_RELEASES = 5;

/** The page ids the newest releases added: a changelog name is a page id, or a world's install of one ("flat-run"). */
const RECENT: ReadonlySet<string> = (() => {
  const known = new Set(pages.map((p) => p.id));
  const out = new Set<string>();
  let seen = 0;
  for (const release of changelog.releases) {
    const added = release.entries.filter((e) => e.kind === "added");
    if (!added.length) continue;
    for (const name of added.flatMap((e) => e.items)) {
      const bare = WORLD_PREFIXES.reduce((n, pre) => (known.has(n) ? n : n.startsWith(pre) ? n.slice(pre.length) : n), name);
      if (known.has(bare)) out.add(bare);
    }
    if (++seen >= RECENT_RELEASES) break;
  }
  return out;
})();

/* ---------------------------------------------------------------- filtering */

/** The parts that pass every filter that is on. A part with no interactions written down passes only All. */
export function applyDiscovery(list: PageEntry[], d: Discovery, saved: readonly string[]): PageEntry[] {
  return list.filter(
    (p) =>
      (!d.group || p.group === d.group) &&
      (!d.does || INTERACTIONS_BY_PAGE[p.id]?.includes(d.does)) &&
      (!d.fresh || RECENT.has(p.id)) &&
      (!d.saved || saved.includes(p.id)),
  );
}

/** The filters this view is under, and what to do with them. `groups` are the categories the view holds, in gallery order. */
export function useDiscovery(list: PageEntry[]) {
  const search = useSyncExternalStore(subscribeQuery, readSearch, () => "");
  const saved = useSaved();
  const groups = useMemo(() => PAGE_GROUPS.filter((g) => list.some((p) => p.group === g)) as string[], [list]);
  const d = useMemo(() => parse(search, groups), [search, groups]);
  const on = (d.group ? 1 : 0) + (d.does ? 1 : 0) + (d.fresh ? 1 : 0) + (d.saved ? 1 : 0);
  return {
    d,
    on,
    groups,
    saved,
    /** The parts of `list` that pass. */
    pass: useCallback((l: PageEntry[]) => applyDiscovery(l, d, saved), [d, saved]),
    set: {
      group: (g: string | null) => writeQuery({ cat: g }),
      does: (i: Interaction | null) => writeQuery({ does: i ? i.toLowerCase() : null }),
      fresh: (v: boolean) => writeQuery({ new: v ? "1" : null }),
      saved: (v: boolean) => writeQuery({ saved: v ? "1" : null }),
      clear: () => writeQuery({ cat: null, does: null, new: null, saved: null }),
    },
  };
}

/** Opens a random part of `list`: Flat's viewer on its tile, and every other world on its page. */
export function openRandom({ material, list, hrefOf, from }: { material: Material; list: PageEntry[]; hrefOf: (p: { id: string }) => string; from: HTMLElement | null }) {
  if (!list.length) return;
  const at = Math.floor(Math.random() * list.length);
  const page = list[at]!;
  if (!flatLike(material)) {
    navigate(`${material}/${page.id}`);
    return;
  }
  const tile = document.querySelector<HTMLElement>(`[data-tile="${CSS.escape(page.id)}"]`);
  if (!tile) {
    navigate(`${material}/${page.id}`);
    return;
  }
  tile.scrollIntoView({ block: "center" });
  requestAnimationFrame(() => openViewer({ pages: list, at, hrefOf, tile, returnTo: from ?? tile }));
}

/* ---------------------------------------------------------------- the row */

const WORD =
  "flex min-h-7 items-center rounded-control px-3 py-1 text-small select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter pointer-coarse:min-h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";
const WORD_OFF = " text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg";
const WORD_ON = " bg-[color-mix(in_oklab,var(--fg)_10%,transparent)] text-fg";

function Word({ on, onClick, children, className = "" }: { on: boolean; onClick: (e: React.MouseEvent<HTMLButtonElement>) => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={WORD + (on ? WORD_ON : WORD_OFF) + className}>
      {children}
    </button>
  );
}

const RULE = <span aria-hidden="true" className="mx-1 hidden h-4 w-px bg-line sm:block" />;

/**
 * The discovery row. `groups` are the categories to offer, `on` how many filters are on, `shown` how many parts pass.
 * It is a view's own state (useDiscovery) and sits above the view.
 */
export function DiscoveryBar({
  discovery,
  shown,
  onRandom,
}: {
  discovery: ReturnType<typeof useDiscovery>;
  shown: number;
  onRandom: (button: HTMLElement) => void;
}) {
  const { d, on, groups, set } = discovery;
  const openSearch = useOpenSearch();
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <div role="group" aria-label="Find a component" className="-mx-3 flex flex-wrap items-center gap-x-1 gap-y-1">
      <button
        type="button"
        aria-keyshortcuts="/ Meta+K Control+K"
        onClick={() => openSearch()}
        className={WORD + WORD_OFF + " gap-2"}
      >
        <SearchIcon />
        Search
        <span aria-hidden="true" className="hidden sm:inline-flex pointer-coarse:hidden">
          <Kbd>/</Kbd>
        </span>
      </button>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((o) => !o)}
        className={WORD + (on ? WORD_ON : WORD_OFF) + " sm:hidden"}
      >
        {on ? `Filter · ${on}` : "Filter"}
      </button>
      <div id={panel} className={open ? "flex basis-full flex-wrap items-center gap-1 sm:contents" : "hidden sm:contents"}>
        {RULE}
        <label className="flex items-center">
          <span className="sr-only">Category</span>
          <select
            value={d.group ?? ""}
            onChange={(e) => set.group(e.target.value || null)}
            className={WORD + " cursor-pointer appearance-none bg-transparent pr-3 " + (d.group ? "text-fg" : "text-fg-muted") + " hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]"}
          >
            <option value="">All categories</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        {RULE}
        <div role="group" aria-label="Interaction" className="flex flex-wrap items-center gap-1">
          {INTERACTIONS.map((i) => (
            <Word key={i} on={d.does === i} onClick={() => set.does(d.does === i ? null : i)}>
              {i}
            </Word>
          ))}
        </div>
        {RULE}
        <Word on={d.fresh} onClick={() => set.fresh(!d.fresh)}>
          Recently added
        </Word>
        <Word on={d.saved} onClick={() => set.saved(!d.saved)}>
          Saved
        </Word>
        {on > 0 && (
          <button type="button" onClick={set.clear} className={WORD + WORD_OFF}>
            Clear
          </button>
        )}
        <button type="button" onClick={(e) => onRandom(e.currentTarget)} className={WORD + WORD_OFF + " sm:ml-auto"}>
          Random
        </button>
      </div>
      <p role="status" className="sr-only">
        {on > 0 ? `${shown} ${shown === 1 ? "component" : "components"}` : ""}
      </p>
    </div>
  );
}

/** What a view says when every filter together leaves nothing, with the way out. */
export function NoMatches({ discovery }: { discovery: ReturnType<typeof useDiscovery> }) {
  const { d, set } = discovery;
  return (
    <div className="grid justify-items-start gap-2 py-12">
      <p className="text-body text-fg-muted">
        {d.saved && !d.group && !d.does && !d.fresh ? "Nothing saved yet. The heart under a tile keeps it here." : "No component matches these filters."}
      </p>
      <button
        type="button"
        onClick={set.clear}
        className="-mx-2 rounded-control px-2 py-1 text-small text-fg underline underline-offset-4 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
      >
        Show everything
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- the heart */

/** The heart on a tile's caption row: saves the part to this browser's collection (Saved, in the row). */
export function FavoriteButton({ page }: { page: Pick<PageEntry, "id" | "title"> }) {
  const on = useSaved().includes(page.id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${page.title} from saved` : `Save ${page.title}`}
      onClick={() => toggleSaved(page.id)}
      className={
        "matter-target relative inline-grid size-8 shrink-0 place-items-center rounded-control select-none [-webkit-tap-highlight-color:transparent] " +
        "pointer-coarse:size-11 " +
        "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
        (on ? "text-fg" : "text-fg-subtle hover:text-fg")
      }
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M8 13.4S2.4 10 2.4 6.1a2.9 2.9 0 0 1 5.6-1.1 2.9 2.9 0 0 1 5.6 1.1C13.6 10 8 13.4 8 13.4Z" />
      </svg>
    </button>
  );
}

/* ---------------------------------------------------------------- related */

/**
 * Three other parts of the world, from the page's group or sharing one of its interactions, as small links under the
 * page. A part that shares an interaction and the group comes first, then the nearer in the gallery's order.
 */
export function Related({ page, material }: { page: PageEntry; material: Material }) {
  const id = useId();
  const own = INTERACTIONS_BY_PAGE[page.id] ?? [];
  const parts = pages.filter((p) => p.group && p.group !== "Blocks" && p.group !== "Worlds" && !p.world && inWorld(p, material));
  const here = parts.indexOf(page);
  const near = parts
    .filter((p) => p.id !== page.id)
    .map((p) => ({
      p,
      score: (INTERACTIONS_BY_PAGE[p.id] ?? []).filter((i) => own.includes(i)).length * 2 + (p.group === page.group ? 1 : 0),
      gap: Math.abs(parts.indexOf(p) - here),
    }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score || a.gap - b.gap)
    .slice(0, 3);
  if (!near.length) return null;
  return (
    <nav aria-labelledby={id} className="mt-16 grid gap-1">
      <h2 id={id} className="text-small font-title text-fg-muted">
        Related
      </h2>
      <ul className="-mx-2 flex flex-wrap">
        {near.map(({ p }) => (
          <li key={p.id}>
            <a
              href={routeHref(`${material}/${p.id}`)}
              className="flex min-h-7 items-center rounded-control px-2 py-1 text-small text-fg underline-offset-4 hover:underline pointer-coarse:min-h-control-md focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
            >
              {p.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
