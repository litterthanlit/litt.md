/**
 * Special Components directory (/special): high-craft AI agent instruments, tactile hardware controls, and signature
 * motion surfaces. Category filter tabs, All / Free / Pro pills, live search, and interactive WallTile previews.
 */
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/button";
import { SearchIcon, XIcon } from "@/components/icons";
import { Input } from "@/components/input";
import { Tag } from "@/components/tag";
import { Toaster } from "@/components/toast";
import { MaterialProvider } from "@/motion";
import { catalogSectionGroups, itemMeta, type CatalogTier } from "../catalog";
import { useDark } from "../customize-state";
import { openViewer, ViewerHost } from "../flat-viewer";
import { lineIn, WorldContext, type PageMeta } from "../kit";
import { lookAttributes, materialOf, type Material } from "../look";
import { inWorld, prefetchPage, type PageEntry, type WallEntry } from "../registry";
import { routeHref } from "../route";
import { WallTile } from "../wall-tile";

export const meta: PageMeta = {
  id: "special",
  title: "Special Components",
  lede: "High-craft agent instruments, tactile hardware controls, and signature motion pieces.",
  order: 0.83,
  wall: true,
  summary:
    "High-craft AI agent instruments, tactile hardware and audio controls, and signature motion surfaces built for Matter UI.",
  tiers: ["instant"],
};

type TierFilter = "all" | CatalogTier;

const TIERS: readonly { id: TierFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "free", label: "Free" },
  { id: "pro", label: "Pro" },
];

const PREFERRED_CATEGORIES = ["AI & Agents", "Hardware & Audio", "Surfaces & Motion"];

const PILL_BASE =
  "matter-target relative inline-flex h-control-sm cursor-pointer items-center rounded-control px-3 text-small font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "in-[[data-material=flat]]:rounded-pill pointer-coarse:h-control-md ";
const PILL_IDLE =
  "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg";
const PILL_ACTIVE =
  "bg-block text-fg shadow-(--block-lift) in-[[data-material=flat]]:bg-surface-3 in-[[data-material=flat]]:shadow-none forced-colors:border";

const normalize = (value: string) => value.toLowerCase().replace(/[-_]/g, " ");

function targetWorldOf(page: Pick<PageEntry, "worlds">): Material {
  return inWorld(page, "flat") ? "flat" : (page.worlds?.[0] ?? "device");
}

function hrefOf(page: WallEntry): string {
  const world: Material = "study" in page ? "flat" : targetWorldOf(page);
  return routeHref(`${world}/${page.id}`);
}

export default function SpecialComponentsPage() {
  const dark = useDark();
  const searchRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<string>("All");
  const [tier, setTier] = useState<TierFilter>("all");
  const [query, setQuery] = useState("");

  const allGroups = useMemo(() => catalogSectionGroups("special"), []);
  const totalCount = useMemo(
    () => allGroups.reduce((sum, g) => sum + g.items.length, 0),
    [allGroups],
  );

  const categories = useMemo(() => {
    const present = new Set(allGroups.map((g) => g.category));
    const ordered = PREFERRED_CATEGORIES.filter((c) => present.has(c));
    for (const g of allGroups) {
      if (!ordered.includes(g.category)) ordered.push(g.category);
    }
    return ["All", ...ordered];
  }, [allGroups]);

  const terms = useMemo(() => normalize(query).trim().split(/\s+/).filter(Boolean), [query]);

  const groups = useMemo(() => {
    return catalogSectionGroups("special", undefined, { tier })
      .filter((g) => category === "All" || g.category === category)
      .map((g) => ({
        ...g,
        items: terms.length
          ? g.items.filter((page) => {
              const world = targetWorldOf(page);
              const hay = normalize(
                [page.title, page.id, g.category, materialOf(world).name, lineIn(page, "lede", world), ...(page.verbs ?? [])].join(" "),
              );
              return terms.every((t) => hay.includes(t));
            })
          : g.items,
      }))
      .filter((g) => g.items.length > 0);
  }, [tier, category, terms]);

  const visibleItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const indexById = useMemo(
    () => new Map(visibleItems.map((item, idx) => [item.id, idx])),
    [visibleItems],
  );

  const clearAll = () => {
    setCategory("All");
    setTier("all");
    setQuery("");
    searchRef.current?.focus();
  };

  return (
    <article aria-labelledby="page-special" className="grid gap-10 pb-24">
      <header className="grid gap-6">
        <div className="grid gap-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 id="page-special" tabIndex={-1} className="text-h1 text-balance text-fg outline-none">
              Special Components
            </h1>
            <span
              role="status"
              aria-atomic="true"
              className="inline-flex h-6 items-center rounded-control bg-surface-2 px-2 text-caption font-normal text-fg-muted tabular-nums in-[[data-material=flat]]:rounded-pill in-[[data-material=flat]]:bg-surface-3"
            >
              {visibleItems.length === totalCount ? totalCount : `${visibleItems.length} of ${totalCount}`}
              <span className="sr-only"> {visibleItems.length === 1 ? "component" : "components"} shown</span>
            </span>
          </div>
          <p className="max-w-(--measure) text-reading text-fg-muted">{meta.lede}</p>
        </div>

        <div className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div role="group" aria-label="Filter special components by category" className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(cat)}
                    className={PILL_BASE + (active ? PILL_ACTIVE : PILL_IDLE)}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div role="group" aria-label="Filter special components by license tier" className="flex flex-wrap items-center gap-1.5">
              {TIERS.map((t) => {
                const active = tier === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTier(t.id)}
                    className={PILL_BASE + (active ? PILL_ACTIVE : PILL_IDLE)}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative w-full max-w-sm">
            <SearchIcon
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-subtle"
            />
            <Input
              ref={searchRef}
              type="search"
              size="sm"
              aria-label="Search special components"
              placeholder="Search agent, audio, motion..."
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9! pr-9!"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
                className="matter-target absolute top-1/2 right-1.5 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-control text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <XIcon size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      <WorldContext.Provider value="flat">
        <Toaster>
          {visibleItems.length === 0 ? (
            <section
              aria-label="No matching special components"
              className="grid justify-items-start gap-4 rounded-surface bg-surface-1 p-8 outline-1 -outline-offset-1 outline-line in-[[data-material=flat]]:outline-0"
            >
              <div className="grid gap-1">
                <h2 className="text-h3 text-fg">No special components found</h2>
                <p className="text-body text-fg-muted">
                  Try another search term, switch tiers, or view all categories.
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={clearAll}>
                Clear filters
              </Button>
            </section>
          ) : (
            <div className="grid gap-12">
              {groups.map((group) => {
                const headingId = `special-group-${group.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                return (
                  <section key={group.category} aria-labelledby={headingId} className="grid gap-5">
                    <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3 in-[[data-material=flat]]:border-b-0 in-[[data-material=flat]]:pb-0">
                      <h2 id={headingId} className="text-h3 text-fg">
                        {group.category}
                      </h2>
                      <span className="text-caption font-normal text-fg-subtle tabular-nums">
                        {group.items.length}
                      </span>
                    </div>

                    <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                      {group.items.map((page) => {
                        const info = itemMeta(page);
                        const world = targetWorldOf(page);
                        const href = routeHref(`${world}/${page.id}`);
                        const at = indexById.get(page.id) ?? 0;
                        const desc = lineIn(page, "lede", world);
                        const needsWorldScope = world !== "flat";
                        const tile = (
                          <WorldContext.Provider value={world}>
                            <WallTile
                              page={page}
                              href={href}
                              heading="h3"
                              layout="catalog"
                              onOpen={(el, button) =>
                                openViewer({
                                  pages: visibleItems,
                                  at,
                                  hrefOf,
                                  tile: el,
                                  returnTo: button ?? el,
                                })
                              }
                            />
                          </WorldContext.Provider>
                        );

                        return (
                          <li
                            key={page.id}
                            onPointerEnter={() => prefetchPage(page)}
                            onFocus={() => prefetchPage(page)}
                            className="grid min-w-0 content-start gap-2"
                          >
                            {needsWorldScope ? (
                              <div {...lookAttributes({ accent: "world", material: world }, dark)} className="min-w-0">
                                <MaterialProvider material={world}>{tile}</MaterialProvider>
                              </div>
                            ) : (
                              tile
                            )}

                            <div className="grid gap-1 px-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Tag status={info.tier === "free" ? "neutral" : undefined}>
                                  {info.tier === "pro" ? "Pro" : "Free"}
                                </Tag>
                                {needsWorldScope && (
                                  <span className="text-caption font-normal text-fg-subtle">
                                    {materialOf(world).name}
                                  </span>
                                )}
                              </div>
                              <p className="text-small text-fg-muted">{desc}</p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
          <ViewerHost />
        </Toaster>
      </WorldContext.Provider>
    </article>
  );
}
