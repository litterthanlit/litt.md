/**
 * Unified library sidebar: live filter ("/" to focus, Esc to clear), four collapsible
 * sections (Docs, Components, Blocks, Screens) with localStorage persistence, group subheads
 * with counts, active 2px blue leading bar, and automatic scroll-into-view.
 *
 * Used identically in the sticky desktop rail (>= 760px) and inside the phone navigation
 * sheet (< 760px). Exports `sidebarOrder` so page breadcrumbs and Prev/Next cards always
 * follow the exact sidebar order.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import { ChevronDownIcon, SearchIcon, XIcon } from "@/components/icons";
import { catalogSectionGroups, DEPTH_STUDIES } from "./catalog";
import { materialOf, type Material } from "./look";
import { NavPreview } from "./nav-preview";
import { inWorld, pages, prefetchPage, type PageEntry } from "./registry";
import { routeHref } from "./route";
import "./library-sidebar.css";

export type SidebarSectionId = "docs" | "components" | "blocks" | "screens";

export type SidebarItem = {
  /** Matches `currentId` passed by WorldSite/Shell ("about", "sound", "button", "depth-permission", "ai", ...). */
  id: string;
  title: string;
  route: string;
  section: SidebarSectionId;
  sectionLabel: string;
  category?: string;
  page?: PageEntry;
};

export type SidebarGroup = {
  category?: string;
  items: SidebarItem[];
};

export type SidebarSection = {
  id: SidebarSectionId;
  label: string;
  groups: SidebarGroup[];
  total: number;
};

const STORAGE_KEY = "matter-gallery:sidebar-sections";
const DEFAULT_OPEN: Record<SidebarSectionId, boolean> = {
  docs: true,
  components: true,
  blocks: true,
  screens: true,
};

function loadOpenState(): Record<SidebarSectionId, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_OPEN;
    const parsed = JSON.parse(raw) as Partial<Record<SidebarSectionId, unknown>>;
    return {
      docs: typeof parsed.docs === "boolean" ? parsed.docs : true,
      components: typeof parsed.components === "boolean" ? parsed.components : true,
      blocks: typeof parsed.blocks === "boolean" ? parsed.blocks : true,
      screens: typeof parsed.screens === "boolean" ? parsed.screens : true,
    };
  } catch {
    return DEFAULT_OPEN;
  }
}

function saveOpenState(next: Record<SidebarSectionId, boolean>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage may be unavailable (private mode / sandboxed iframe) */
  }
}

const sectionCache = new Map<Material, SidebarSection[]>();
const orderCache = new Map<Material, SidebarItem[]>();

/** Builds (and caches) the four sidebar sections (Docs, Components, Blocks, Screens) for a world. */
export function buildSidebarSections(material: Material): SidebarSection[] {
  const cached = sectionCache.get(material);
  if (cached) return cached;

  const worldName = materialOf(material).name;

  const docsItems: SidebarItem[] = [
    { id: "about", title: `About ${worldName}`, route: `${material}/about`, section: "docs", sectionLabel: "Docs" },
    ...(material === "device"
      ? [{ id: "sound", title: "Sound", route: "device/sound", section: "docs" as const, sectionLabel: "Docs" }]
      : []),
    { id: "ai", title: "AI & MCP", route: "ai", section: "docs", sectionLabel: "Docs" },
    { id: "changelog", title: "Changelog", route: "changelog", section: "docs", sectionLabel: "Docs" },
  ];

  const worldPages = pages.filter((page) =>
    Boolean(page.group && page.group !== "Worlds" && !page.world && !page.wall && inWorld(page, material)),
  );

  const toItem = (page: PageEntry, section: SidebarSectionId, sectionLabel: string, category: string): SidebarItem => ({
    id: page.id,
    title: page.title,
    route: `${material}/${page.id}`,
    section,
    sectionLabel,
    category,
    page,
  });

  const componentGroups: SidebarGroup[] = [
    ...catalogSectionGroups("components", worldPages).map((g) => ({
      category: g.category,
      items: g.items.map((p) => toItem(p, "components", "Components", g.category)),
    })),
    ...(material === "flat" && DEPTH_STUDIES.length > 0
      ? [
          {
            category: "Interactive Studies",
            items: DEPTH_STUDIES.map((study) => ({
              id: `depth-${study.id}`,
              title: study.title,
              route: `flat/study/${study.id}`,
              section: "components" as const,
              sectionLabel: "Components",
              category: "Interactive Studies",
            })),
          },
        ]
      : []),
    ...catalogSectionGroups("instruments", worldPages).map((g) => ({
      category: g.category,
      items: g.items.map((p) => toItem(p, "components", "Components", g.category)),
    })),
  ];

  const blockGroups: SidebarGroup[] = catalogSectionGroups("blocks", worldPages).map((g) => ({
    category: g.category,
    items: g.items.map((p) => toItem(p, "blocks", "Blocks", g.category)),
  }));

  const screenGroups: SidebarGroup[] = catalogSectionGroups("screens", worldPages).map((g) => ({
    category: g.category,
    items: g.items.map((p) => toItem(p, "screens", "Screens", g.category)),
  }));

  const raw: SidebarSection[] = [
    { id: "docs", label: "Docs", groups: [{ items: docsItems }], total: docsItems.length },
    {
      id: "components",
      label: "Components",
      groups: componentGroups,
      total: componentGroups.reduce((n, g) => n + g.items.length, 0),
    },
    {
      id: "blocks",
      label: "Blocks",
      groups: blockGroups,
      total: blockGroups.reduce((n, g) => n + g.items.length, 0),
    },
    {
      id: "screens",
      label: "Screens",
      groups: screenGroups,
      total: screenGroups.reduce((n, g) => n + g.items.length, 0),
    },
  ];

  const result = raw.filter((s) => s.total > 0);
  sectionCache.set(material, result);
  return result;
}

/** Flat ordered list of every sidebar item for a world, matching sidebar DOM order (for Prev/Next & Breadcrumb). */
export function sidebarOrder(material: Material): SidebarItem[] {
  const cached = orderCache.get(material);
  if (cached) return cached;
  const result = buildSidebarSections(material).flatMap((s) => s.groups.flatMap((g) => g.items));
  orderCache.set(material, result);
  return result;
}

const SECTION_BTN =
  "matter-target relative flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-control px-2.5 text-left " +
  "text-small font-title text-fg select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] " +
  "in-[[data-material=plain]]:rounded-none in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline in-[[data-material=plain]]:hover:underline-offset-4 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ";

const LINK_BASE =
  "relative flex items-center justify-between gap-2 rounded-control pl-3 pr-2.5 text-small select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-[background-color,color] duration-(--dur-instant) ease-matter " +
  "in-[[data-material=plain]]:rounded-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ";

const LINK_IDLE =
  "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg " +
  "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:hover:underline in-[[data-material=plain]]:hover:underline-offset-4";

const LINK_ACTIVE =
  "bg-block font-title text-fg shadow-(--block-lift) " +
  "in-[[data-material=flat]]:bg-(--flat-study-well) in-[[data-material=flat]]:shadow-none " +
  "in-[[data-material=matte]]:bg-surface-3 in-[[data-material=matte]]:shadow-none " +
  "in-[[data-material=device],[data-material=rack],[data-material=heat]]:bg-surface-2 in-[[data-material=device],[data-material=rack],[data-material=heat]]:shadow-none " +
  "in-[[data-material=plain]]:bg-transparent in-[[data-material=plain]]:shadow-none in-[[data-material=plain]]:underline in-[[data-material=plain]]:underline-offset-4 " +
  "before:content-[''] before:absolute before:inset-y-1 before:left-0 before:w-0.5 before:rounded-pill before:bg-(--focus-blue) " +
  "forced-colors:border forced-colors:before:bg-[Highlight]";

export function SidebarContent({
  currentId,
  material,
  touch = false,
  onPick,
  scrollContainerRef,
}: {
  currentId?: string;
  material: Material;
  touch?: boolean;
  onPick?: () => void;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}): ReactElement {
  const [query, setQuery] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [openSections, setOpenSections] = useState<Record<SidebarSectionId, boolean>>(loadOpenState);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRootRef = useRef<HTMLDivElement>(null);
  const baseId = useId();

  const sections = useMemo(() => buildSidebarSections(material), [material]);
  const needle = query.trim().toLowerCase();
  const filtering = needle.length > 0;

  const visibleSections = useMemo(() => {
    if (!filtering) return sections;
    return sections
      .map((sec) => {
        const secMatch = sec.label.toLowerCase().includes(needle);
        const groups = sec.groups
          .map((g) => {
            const catMatch = Boolean(g.category && g.category.toLowerCase().includes(needle));
            const items = g.items.filter(
              (item) =>
                secMatch ||
                catMatch ||
                item.title.toLowerCase().includes(needle) ||
                item.id.toLowerCase().includes(needle),
            );
            return { ...g, items };
          })
          .filter((g) => g.items.length > 0);
        const total = groups.reduce((n, g) => n + g.items.length, 0);
        return { ...sec, groups, total };
      })
      .filter((sec) => sec.total > 0);
  }, [sections, filtering, needle]);

  const totalMatches = useMemo(
    () => visibleSections.reduce((n, s) => n + s.total, 0),
    [visibleSections],
  );

  /* Debounced polite announcement of filter match count. */
  useEffect(() => {
    if (!filtering) {
      setAnnouncement("");
      return;
    }
    const timer = setTimeout(() => {
      if (totalMatches === 0) setAnnouncement(`No matches for ${query.trim()}`);
      else if (totalMatches === 1) setAnnouncement(`1 match for ${query.trim()}`);
      else setAnnouncement(`${totalMatches} matches for ${query.trim()}`);
    }, 250);
    return () => clearTimeout(timer);
  }, [filtering, totalMatches, query]);

  /* Scroll the active item into view within the sidebar's own scroller on load / navigation. */
  useEffect(() => {
    if (!currentId || filtering) return;
    const root = listRootRef.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>('a[aria-current="page"]');
    const scroller = scrollContainerRef?.current ?? root.closest<HTMLElement>(".library-sidebar-scroll");
    if (!active || !scroller) return;
    const activeRect = active.getBoundingClientRect();
    const scrollerRect = scroller.getBoundingClientRect();
    if (activeRect.top < scrollerRect.top + 48 || activeRect.bottom > scrollerRect.bottom - 24) {
      const targetTop = active.offsetTop - scroller.clientHeight / 2 + active.clientHeight / 2;
      scroller.scrollTop = Math.max(0, targetTop);
    }
  }, [currentId, material, filtering, scrollContainerRef]);

  const toggleSection = useCallback((id: SidebarSectionId) => {
    setOpenSections((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      saveOpenState(next);
      return next;
    });
  }, []);

  const clearFilter = useCallback(() => {
    setQuery("");
    inputRef.current?.focus();
  }, []);

  const onFilterKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (query.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        setQuery("");
      }
    }
  };

  const rowSize = touch ? "min-h-11 " : "h-8 pointer-coarse:min-h-11 ";

  return (
    <div ref={listRootRef} className="grid w-full min-w-0 content-start gap-2">
      {/* Sticky filter input at the top of the sidebar */}
      <div
        className={
          touch
            ? "min-w-0 pt-0.5 pb-1"
            : "sticky top-0 z-10 min-w-0 bg-canvas pt-0.5 pb-2 in-[[data-material=flat]]:bg-(--flat-study-ground)"
        }
      >
        <div
          className={
            "relative flex w-full min-w-0 items-center rounded-control bg-surface-1 outline-1 -outline-offset-1 outline-line-control " +
            "focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-focus " +
            "in-[[data-material=flat]]:bg-(--flat-study-paper) in-[[data-material=flat]]:outline-(--flat-control-edge) " +
            "in-[[data-material=plain]]:rounded-none in-[[data-material=plain]]:bg-canvas " +
            (touch ? "min-h-11" : "h-control-sm pointer-coarse:min-h-11")
          }
        >
          <SearchIcon
            size={14}
            aria-hidden="true"
            className="pointer-events-none ml-2.5 shrink-0 text-fg-subtle"
          />
          <input
            ref={inputRef}
            type="search"
            size={1}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onFilterKeyDown}
            placeholder="Filter"
            aria-label="Filter"
            aria-keyshortcuts="/"
            autoComplete="off"
            spellCheck={false}
            data-sidebar-filter=""
            className="library-sidebar-filter w-full min-w-0 flex-1 bg-transparent px-2 text-small text-fg placeholder:text-fg-subtle outline-none"
          />
          {query.length > 0 ? (
            <button
              type="button"
              onClick={clearFilter}
              aria-label="Clear filter"
              className="matter-target relative mr-1 grid size-6 shrink-0 cursor-pointer place-items-center rounded-control text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus"
            >
              <XIcon size={12} aria-hidden="true" />
            </button>
          ) : (
            !touch && (
              <kbd
                aria-hidden="true"
                className="pointer-events-none mr-2 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-control px-1 font-mono text-caption font-normal text-fg-subtle outline-1 -outline-offset-1 outline-line"
              >
                /
              </kbd>
            )
          )}
        </div>
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </div>
      </div>

      {/* Empty filter state */}
      {filtering && visibleSections.length === 0 ? (
        <div className="grid justify-items-start gap-2 px-2.5 py-4 text-small text-fg-muted">
          <p>No matches</p>
          <button
            type="button"
            onClick={clearFilter}
            className="matter-target relative inline-flex h-control-sm cursor-pointer items-center rounded-control px-2.5 text-caption font-title text-fg outline-1 -outline-offset-1 outline-line-control transition-colors duration-(--dur-instant) ease-matter hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <div className="grid content-start gap-1">
          {visibleSections.map((sec, secIdx) => {
            const isOpen = filtering ? true : openSections[sec.id];
            const panelId = `${baseId}-sec-${sec.id}`;
            return (
              <div
                key={sec.id}
                className={
                  "grid gap-1.5 py-2 " +
                  (secIdx > 0
                    ? "border-t border-line in-[[data-material=flat],[data-material=matte]]:border-t-0"
                    : "pt-0")
                }
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleSection(sec.id)}
                  className={SECTION_BTN + (touch ? "min-h-11" : "h-8 pointer-coarse:min-h-11")}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <ChevronDownIcon
                      size={12}
                      aria-hidden="true"
                      className={
                        "shrink-0 text-fg-subtle transition-transform duration-(--dur-instant) ease-matter motion-reduce:transition-none " +
                        (isOpen ? "rotate-0" : "-rotate-90")
                      }
                    />
                    <span className="truncate">{sec.label}</span>
                  </span>
                  <span className="shrink-0 text-caption font-normal text-fg-subtle tabular-nums">
                    {sec.total}
                  </span>
                </button>

                {isOpen && (
                  <div id={panelId} className="grid gap-3 pb-1">
                    {sec.groups.map((group, gIdx) => {
                      const headingId = group.category
                        ? `${baseId}-cat-${sec.id}-${group.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
                        : undefined;
                      return (
                        <div
                          key={group.category ?? `g-${gIdx}`}
                          role={headingId ? "group" : undefined}
                          aria-labelledby={headingId}
                          className="grid gap-0.5"
                        >
                          {group.category && (
                            <p className="flex items-baseline justify-between px-2.5 pb-1 text-caption">
                              <span id={headingId} className="font-normal text-fg-muted">
                                {group.category}
                              </span>
                              <span aria-hidden="true" className="font-normal text-fg-subtle tabular-nums">
                                {group.items.length}
                              </span>
                            </p>
                          )}
                          <ul className="grid gap-0.5">
                            {group.items.map((item) => {
                              const active = item.id === currentId;
                              return (
                                <li key={`${item.section}-${item.id}`}>
                                  <a
                                    href={routeHref(item.route)}
                                    aria-current={active ? "page" : undefined}
                                    data-preview={touch || !item.page ? undefined : item.page.id}
                                    onPointerEnter={item.page ? () => prefetchPage(item.page!) : undefined}
                                    onFocus={item.page ? () => prefetchPage(item.page!) : undefined}
                                    onClick={onPick}
                                    className={LINK_BASE + rowSize + (active ? LINK_ACTIVE : LINK_IDLE)}
                                  >
                                    <span className="min-w-0 truncate">{item.title}</span>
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

/** Persistent sticky desktop sidebar rail (>= 760px). On phones (< 760px), SiteHeader renders SidebarContent in its sheet. */
export function LibrarySidebar({
  currentId,
  material,
}: {
  currentId?: string;
  material: Material;
}): ReactElement {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <nav aria-label="Components" className="hidden min-w-0 min-[760px]:block">
      <NavPreview className="h-full">
        <div
          ref={scrollRef}
          className="library-sidebar-scroll sticky top-18 max-h-[calc(100svh-5.5rem)] overflow-x-hidden overflow-y-auto overscroll-contain pr-2 pb-12"
        >
          <SidebarContent currentId={currentId} material={material} scrollContainerRef={scrollRef} />
        </div>
      </NavPreview>
    </nav>
  );
}
