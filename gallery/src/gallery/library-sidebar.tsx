/**
 * Persistent 4-layer library sidebar (Components, Blocks, Screens, Instruments)
 * with instant quick-filter, All / Saved toggle, localStorage-backed bookmarks,
 * and top-level directory links for each section.
 *
 * Renders as a sticky 240px left rail on lg+ (with hover previews via NavPreview) and a compact
 * "Browse library" trigger opening a native DialogSheet on < lg viewports.
 */
import { useCallback, useMemo, useState, useSyncExternalStore, type ReactElement } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { Button } from "@/components/button";
import { DialogSheet } from "@/components/dialog";
import { ChevronDownIcon, SearchIcon, SidebarIcon, StarIcon, XIcon } from "@/components/icons";
import {
  catalogSectionGroups,
  DEPTH_STUDIES,
  itemMeta,
  SECTION_LABELS,
  SECTION_ORDER,
  type CatalogSection,
} from "./catalog";
import { materialOf, type Material } from "./look";
import { NavPreview } from "./nav-preview";
import { inWorld, pages, prefetchPage, type PageEntry } from "./registry";
import { routeHref } from "./route";
import "./library-sidebar.css";

const SAVED_KEY = "matter:saved-items";
const EMPTY_SAVED: ReadonlySet<string> = new Set<string>();
const savedListeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedSet: Set<string> = new Set<string>();
let memoryIds: string[] | null = null;

function parseIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function readSavedSnapshot(): Set<string> {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVED_KEY);
  } catch {
    raw = memoryIds ? JSON.stringify(memoryIds) : null;
  }
  if (raw === cachedRaw) return cachedSet;
  cachedRaw = raw;
  cachedSet = new Set(parseIds(raw));
  return cachedSet;
}

function subscribeSaved(listener: () => void): () => void {
  savedListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SAVED_KEY || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    savedListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function writeSaved(next: Set<string>): void {
  const list = [...next];
  const raw = JSON.stringify(list);
  cachedRaw = raw;
  cachedSet = next;
  try {
    localStorage.setItem(SAVED_KEY, raw);
  } catch {
    memoryIds = list;
  }
  for (const listener of [...savedListeners]) listener();
}

/** Persistent saved/bookmarked library item ids stored in localStorage under "matter:saved-items". */
export function useSavedItems(): {
  saved: Set<string>;
  toggle: (id: string) => void;
  isSaved: (id: string) => boolean;
} {
  const saved = useSyncExternalStore(subscribeSaved, readSavedSnapshot, () => EMPTY_SAVED as Set<string>);

  const toggle = useCallback((id: string) => {
    const next = new Set(readSavedSnapshot());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    writeSaved(next);
  }, []);

  const isSaved = useCallback((id: string) => saved.has(id), [saved]);

  return { saved, toggle, isSaved };
}

const SECTION_ROUTES: Record<CatalogSection, string> = {
  components: "flat/components",
  blocks: "blocks",
  screens: "screens",
  instruments: "instruments",
};

const normalize = (value: string) => value.toLowerCase().replace(/[-_]/g, " ");

const PILL_BASE =
  "matter-target relative inline-flex h-control-sm cursor-pointer items-center justify-center gap-1 rounded-control px-2.5 " +
  "text-caption font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "pointer-coarse:h-control-md ";

const PILL_IDLE =
  "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline";

const PILL_ACTIVE =
  "bg-block text-fg shadow-(--block-lift) in-[[data-material=flat]]:bg-surface-3 in-[[data-material=flat]]:shadow-none " +
  "in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:underline in-[[data-material=plain]]:shadow-none forced-colors:border";

const SECTION_TOGGLE =
  "matter-target relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-control text-fg-subtle " +
  "select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const SECTION_LINK =
  "matter-target relative flex min-w-0 flex-1 items-center justify-between gap-2 rounded-control px-2 py-1.5 text-left " +
  "text-small font-title text-fg select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const LINK_BASE =
  "flex items-center justify-between gap-2 rounded-control px-2.5 text-small select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-[background-color,color] duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ";

const LINK_IDLE =
  "text-fg-subtle hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline";

const LINK_ACTIVE =
  "bg-block font-title text-fg shadow-(--block-lift) in-[[data-material=flat]]:bg-surface-2 in-[[data-material=flat]]:shadow-none " +
  "in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:underline in-[[data-material=plain]]:shadow-none forced-colors:border";

const FLAT_SHEET =
  "in-[[data-material=flat]]:[--glass-bg:var(--surface-1)] in-[[data-material=flat]]:[--glass-border:transparent] " +
  "in-[[data-material=flat]]:[--highlight:0_0_0_0_transparent] in-[[data-material=flat]]:[--glass-blur:0px]";

function targetWorldOf(page: PageEntry, material: Material): Material {
  return inWorld(page, material) ? material : (page.worlds?.[0] ?? "flat");
}

function SidebarContent({
  currentId,
  material,
  query,
  setQuery,
  savedOnly,
  setSavedOnly,
  saved,
  toggleSaved,
  collapsed,
  toggleSection,
  touch = false,
  onPick,
}: {
  currentId?: string;
  material: Material;
  query: string;
  setQuery: (next: string) => void;
  savedOnly: boolean;
  setSavedOnly: (next: boolean) => void;
  saved: Set<string>;
  toggleSaved: (id: string) => void;
  collapsed: Partial<Record<CatalogSection, boolean>>;
  toggleSection: (section: CatalogSection) => void;
  touch?: boolean;
  onPick?: () => void;
}): ReactElement {
  const terms = useMemo(() => normalize(query).trim().split(/\s+/).filter(Boolean), [query]);

  const matchingPages = useMemo(() => {
    if (!terms.length) return pages;
    return pages.filter((page) => {
      if (!page.group || page.group === "Worlds" || page.world || page.wall) return false;
      const meta = itemMeta(page);
      const haystack = normalize([page.title, page.id, meta.category, SECTION_LABELS[meta.section]].join(" "));
      return terms.every((t) => haystack.includes(t));
    });
  }, [terms]);

  const matchingStudies = useMemo(() => {
    return DEPTH_STUDIES.filter((study) => {
      const studyKey = `depth-${study.id}`;
      if (savedOnly && !saved.has(studyKey)) return false;
      if (!terms.length) return true;
      const haystack = normalize(
        [study.title, study.id, studyKey, study.category, "Interactive Studies", "Instruments", "Depth"].join(" "),
      );
      return terms.every((t) => haystack.includes(t));
    });
  }, [terms, savedOnly, saved]);

  const sections = useMemo(() => {
    return SECTION_ORDER.map((section) => {
      const groups = catalogSectionGroups(section, matchingPages, {
        savedIds: saved,
        savedOnly,
      });
      const studiesCount = section === "instruments" ? matchingStudies.length : 0;
      const total = groups.reduce((acc, g) => acc + g.items.length, 0) + studiesCount;
      return { section, label: SECTION_LABELS[section], groups, total };
    });
  }, [matchingPages, matchingStudies.length, saved, savedOnly]);

  const isFiltered = Boolean(terms.length || savedOnly);
  const totalShown = sections.reduce((acc, s) => acc + s.total, 0);
  const currentSaved = currentId ? saved.has(currentId) : false;

  const clearFilters = () => {
    setQuery("");
    setSavedOnly(false);
  };

  return (
    <div className="grid content-start gap-3">
      {/* Quick filter input */}
      <div className="relative flex items-center">
        <SearchIcon
          size={14}
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 text-fg-subtle"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Filter library"
          placeholder="Filter library"
          className={
            "library-sidebar-input w-full rounded-control bg-surface-1 px-8 text-small text-fg " +
            "outline-1 -outline-offset-1 outline-line-control placeholder:text-fg-subtle " +
            "focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-focus " +
            "in-[[data-material=flat]]:bg-surface-2 in-[[data-material=flat]]:outline-0 " +
            "in-[[data-material=plain]]:rounded-none in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:outline-0 " +
            "in-[[data-material=plain]]:border-b in-[[data-material=plain]]:border-line-control " +
            (touch ? "h-control-md" : "h-control-sm")
          }
        />
        {query && (
          <button
            type="button"
            aria-label="Clear filter"
            onClick={() => setQuery("")}
            className="matter-target absolute right-1 inline-flex size-6 cursor-pointer items-center justify-center rounded-control text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"
          >
            <XIcon size={12} />
          </button>
        )}
      </div>

      {/* All | Saved toggle */}
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter library view">
        <button
          type="button"
          aria-pressed={!savedOnly}
          onClick={() => setSavedOnly(false)}
          className={PILL_BASE + (!savedOnly ? PILL_ACTIVE : PILL_IDLE)}
        >
          All
        </button>
        <button
          type="button"
          aria-pressed={savedOnly}
          onClick={() => setSavedOnly(true)}
          className={PILL_BASE + (savedOnly ? PILL_ACTIVE : PILL_IDLE)}
        >
          <StarIcon size={12} aria-hidden="true" />
          <span>Saved</span>
          {saved.size > 0 && <span className="font-normal text-fg-muted tabular-nums">{saved.size}</span>}
        </button>
      </div>

      {/* Current item bookmark action */}
      {currentId && (
        <div className="flex items-center justify-between gap-2 border-t border-line pt-2 in-[[data-material=flat]]:border-t-0">
          <span className="text-caption font-normal text-fg-muted">Bookmark this page</span>
          <button
            type="button"
            aria-pressed={currentSaved}
            onClick={() => toggleSaved(currentId)}
            className={PILL_BASE + (currentSaved ? PILL_ACTIVE : PILL_IDLE)}
          >
            <StarIcon size={12} aria-hidden="true" />
            <span>{currentSaved ? "Saved" : "Save"}</span>
          </button>
        </div>
      )}

      {/* 4 library sections */}
      {totalShown === 0 ? (
        <div className="grid gap-2 border-t border-line py-4 in-[[data-material=flat]]:border-t-0">
          <p className="text-small text-fg-muted">
            {savedOnly ? "No saved items match this filter." : "No library items match your filter."}
          </p>
          <div>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-1">
          {sections.map(({ section, label, groups, total }) => {
            if (isFiltered && total === 0) return null;
            const expanded = isFiltered || !collapsed[section];
            const panelId = `lib-section-${touch ? "m-" : ""}${section}`;
            return (
              <div
                key={section}
                className="grid border-t border-line py-3 first:border-t-0 first:pt-1 in-[[data-material=flat]]:border-t-0"
              >
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    aria-label={`${expanded ? "Collapse" : "Expand"} ${label}`}
                    onClick={() => toggleSection(section)}
                    className={SECTION_TOGGLE}
                  >
                    <ChevronDownIcon
                      size={12}
                      aria-hidden="true"
                      className={
                        "shrink-0 transition-transform duration-(--dur-instant) ease-matter " +
                        (expanded ? "rotate-0" : "-rotate-90")
                      }
                    />
                  </button>
                  <a
                    href={routeHref(SECTION_ROUTES[section])}
                    onClick={onPick}
                    className={SECTION_LINK}
                  >
                    <span className="truncate">{label}</span>
                    <span className="shrink-0 text-caption font-normal text-fg-muted tabular-nums">{total}</span>
                  </a>
                </div>

                {expanded && (
                  <div id={panelId} className="grid gap-3 pt-2">
                    {section === "instruments" && matchingStudies.length > 0 && (
                      <div
                        role="group"
                        aria-labelledby={`lib-cat-${touch ? "m-" : ""}instruments-interactive-studies`}
                        className="grid gap-0.5"
                      >
                        <p className="flex items-baseline justify-between px-2.5 pb-1 text-caption">
                          <span
                            id={`lib-cat-${touch ? "m-" : ""}instruments-interactive-studies`}
                            className="font-normal text-fg-muted"
                          >
                            Interactive Studies
                          </span>
                          <span aria-hidden="true" className="font-normal text-fg-subtle tabular-nums">
                            {matchingStudies.length}
                          </span>
                        </p>
                        <ul className="grid gap-0.5">
                          {matchingStudies.map((study) => {
                            const studyKey = `depth-${study.id}`;
                            const active = currentId === studyKey;
                            const externalWorld = material !== "flat" ? materialOf("flat").name : null;
                            return (
                              <li key={studyKey}>
                                <a
                                  href={routeHref(`flat/study/${study.id}`)}
                                  aria-current={active ? "page" : undefined}
                                  onClick={onPick}
                                  className={
                                    LINK_BASE +
                                    (touch ? "min-h-11 " : "h-8 ") +
                                    (active ? LINK_ACTIVE : LINK_IDLE)
                                  }
                                >
                                  <span className="min-w-0 truncate">{study.title}</span>
                                  {externalWorld && (
                                    <span
                                      data-world-source=""
                                      className="library-sidebar-world shrink-0 text-caption font-normal text-fg-subtle"
                                    >
                                      {externalWorld}
                                    </span>
                                  )}
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                    {groups.map((group) => {
                      const headingId = `lib-cat-${touch ? "m-" : ""}${section}-${group.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                      return (
                        <div key={group.category} role="group" aria-labelledby={headingId} className="grid gap-0.5">
                          <p className="flex items-baseline justify-between px-2.5 pb-1 text-caption">
                            <span id={headingId} className="font-normal text-fg-muted">
                              {group.category}
                            </span>
                            <span aria-hidden="true" className="font-normal text-fg-subtle tabular-nums">
                              {group.items.length}
                            </span>
                          </p>
                          <ul className="grid gap-0.5">
                            {group.items.map((page) => {
                              const active = page.id === currentId;
                              const targetWorld = targetWorldOf(page, material);
                              const externalWorld = inWorld(page, material) ? null : materialOf(targetWorld).name;
                              return (
                                <li key={page.id}>
                                  <a
                                    href={routeHref(`${targetWorld}/${page.id}`)}
                                    aria-current={active ? "page" : undefined}
                                    data-preview={touch ? undefined : page.id}
                                    onPointerEnter={() => prefetchPage(page)}
                                    onFocus={() => prefetchPage(page)}
                                    onClick={onPick}
                                    className={
                                      LINK_BASE +
                                      (touch ? "min-h-11 " : "h-8 ") +
                                      (active ? LINK_ACTIVE : LINK_IDLE)
                                    }
                                  >
                                    <span className="min-w-0 truncate">{page.title}</span>
                                    {externalWorld && (
                                      <span
                                        data-world-source=""
                                        className="library-sidebar-world shrink-0 text-caption font-normal text-fg-subtle"
                                      >
                                        {externalWorld}
                                      </span>
                                    )}
                                  </a>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function LibrarySidebar({
  currentId,
  material,
}: {
  currentId?: string;
  material: Material;
}): ReactElement {
  const { saved, toggle } = useSavedItems();
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [collapsed, setCollapsed] = useState<Partial<Record<CatalogSection, boolean>>>({});
  const [sheetOpen, setSheetOpen] = useState(false);

  const toggleSection = useCallback((section: CatalogSection) => {
    setCollapsed((prev) => ({ ...prev, [section]: !prev[section] }));
  }, []);

  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const shared = {
    currentId,
    material,
    query,
    setQuery,
    savedOnly,
    setSavedOnly,
    saved,
    toggleSaved: toggle,
    collapsed,
    toggleSection,
  };

  const currentSaved = currentId ? saved.has(currentId) : false;

  return (
    <aside aria-label="Library navigation" className="min-w-0">
      {/* Compact mobile/tablet trigger (< lg) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 lg:hidden">
        <RadixDialog.Root open={sheetOpen} onOpenChange={setSheetOpen}>
          <RadixDialog.Trigger asChild>
            <Button size="sm" variant="secondary" icon={<SidebarIcon />}>
              Browse library
            </Button>
          </RadixDialog.Trigger>
          <DialogSheet open={sheetOpen} onDismiss={closeSheet} described={false} className={FLAT_SHEET}>
            <div style={{ gridArea: "head" }} className="px-4 pt-5 pb-2">
              <RadixDialog.Title className="text-body font-title text-fg">Library</RadixDialog.Title>
            </div>
            <div style={{ gridArea: "close" }} className="px-3 pt-4 pb-2">
              <RadixDialog.Close asChild>
                <Button iconOnly size="sm" variant="ghost" aria-label="Close">
                  <XIcon />
                </Button>
              </RadixDialog.Close>
            </div>
            <div
              style={{ gridArea: "body" }}
              className="overflow-y-auto overscroll-contain px-4 pt-1 pb-(--sheet-foot)"
            >
              <SidebarContent {...shared} touch onPick={closeSheet} />
            </div>
          </DialogSheet>
        </RadixDialog.Root>

        {currentId && (
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={currentSaved}
            icon={<StarIcon />}
            onClick={() => toggle(currentId)}
          >
            {currentSaved ? "Saved" : "Save"}
          </Button>
        )}
      </div>

      {/* Persistent sticky desktop rail (lg+) */}
      <nav aria-label="Library" className="hidden lg:block">
        <NavPreview className="h-full">
          <div className="library-sidebar-scroll sticky top-6 max-h-[calc(100svh-3rem)] overflow-y-auto overscroll-contain pr-2 pb-12">
            <SidebarContent {...shared} />
          </div>
        </NavPreview>
      </nav>
    </aside>
  );
}
