/**
 * Blocks directory (/blocks): the pieces you drop into your own page (sections.ts), ready to install with the shadcn CLI.
 * Full-width wall layout with category filters (only when there is more than one), grouped 2-column live WallTile previews, and full viewer expansion.
 */
import { useMemo, useState } from "react";
import { Button } from "@/components/button";
import { Tag } from "@/components/tag";
import { Toaster } from "@/components/toast";
import { MaterialProvider } from "@/motion";
import { catalogSectionGroups, itemMeta } from "../catalog";
import { useDark } from "../customize-state";
import { openViewer, ViewerHost } from "../viewer";
import { lineIn, WorldContext, type PageMeta } from "../kit";
import { lookAttributes, materialOf, type Material } from "../look";
import { inWorld, prefetchPage, type PageEntry, type WallEntry } from "../registry";
import { routeHref } from "../route";
import { WallTile } from "../wall-tile";

export const meta: PageMeta = {
  id: "blocks",
  title: "Blocks",
  lede: "A block is a piece you drop into your own page.",
  order: 0.81,
  wall: true,
  summary:
    "A block is a piece you drop into your own page: usage, a deploy and an activity feed, built from Matter UI components and ready to install with the shadcn CLI.",
  tiers: ["instant"],
};

const PILL_BASE =
  "matter-target relative inline-flex h-control-sm cursor-pointer items-center rounded-control px-3 text-small font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
  "in-[[data-material=flat],[data-material=matte]]:rounded-pill pointer-coarse:h-control-md ";
const PILL_IDLE =
  "text-fg-muted hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] hover:text-fg";
const PILL_ACTIVE =
  "bg-block text-fg shadow-(--block-lift) in-[[data-material=flat],[data-material=matte]]:bg-surface-3 in-[[data-material=flat],[data-material=matte]]:shadow-none forced-colors:border";

function targetWorldOf(page: Pick<PageEntry, "worlds">): Material {
  return inWorld(page, "flat") ? "flat" : (page.worlds?.[0] ?? "press");
}

function hrefOf(page: WallEntry): string {
  const world: Material = "study" in page ? "flat" : targetWorldOf(page);
  return routeHref(`${world}/${page.id}`);
}

export default function BlocksPage() {
  const dark = useDark();
  const [category, setCategory] = useState<string>("All");

  const allGroups = useMemo(() => catalogSectionGroups("blocks"), []);
  const categories = useMemo(() => ["All", ...allGroups.map((g) => g.category)], [allGroups]);
  const totalCount = useMemo(
    () => allGroups.reduce((sum, g) => sum + g.items.length, 0),
    [allGroups],
  );

  const groups = useMemo(
    () => allGroups.filter((g) => category === "All" || g.category === category),
    [allGroups, category],
  );

  const visibleItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const indexById = useMemo(
    () => new Map(visibleItems.map((item, idx) => [item.id, idx])),
    [visibleItems],
  );

  const resetFilters = () => {
    setCategory("All");
  };

  return (
    <article aria-labelledby="page-blocks" className="grid gap-10 pb-24">
      <header className="grid gap-6">
        <div className="grid gap-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 id="page-blocks" tabIndex={-1} className="text-h1 text-balance text-fg outline-none">
              Blocks
            </h1>
            <span
              role="status"
              aria-atomic="true"
              className="inline-flex h-6 items-center rounded-control bg-surface-2 px-2 text-caption font-normal text-fg-muted tabular-nums in-[[data-material=flat],[data-material=matte]]:rounded-pill in-[[data-material=flat],[data-material=matte]]:bg-surface-3"
            >
              {visibleItems.length === totalCount ? totalCount : `${visibleItems.length} of ${totalCount}`}
              <span className="sr-only"> {visibleItems.length === 1 ? "block" : "blocks"} shown</span>
            </span>
          </div>
          <p className="max-w-(--measure) text-reading text-fg-muted">{meta.lede}</p>
        </div>

        {allGroups.length > 1 && (
        <div role="group" aria-label="Filter blocks by category" className="flex flex-wrap items-center gap-1.5">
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
        )}
      </header>

      <WorldContext.Provider value="flat">
        <Toaster>
          {visibleItems.length === 0 ? (
            <section
              aria-label="No matching blocks"
              className="grid justify-items-start gap-4 rounded-surface bg-surface-1 p-8 outline-1 -outline-offset-1 outline-line in-[[data-material=flat],[data-material=matte]]:outline-0"
            >
              <div className="grid gap-1">
                <h2 className="text-h3 text-fg">No blocks match this filter</h2>
                <p className="text-body text-fg-muted">
                  Choose another category or reset the filter to browse all blocks.
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={resetFilters}>
                Reset filters
              </Button>
            </section>
          ) : (
            <div className="grid gap-12">
              {groups.map((group) => {
                const headingId = `blocks-group-${group.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                return (
                  <section key={group.category} aria-labelledby={headingId} className="grid gap-5">
                    {/* One group needs no line of its own on screen; it stays in the outline. */}
                    <div className={allGroups.length > 1 ? "flex items-baseline justify-between gap-4 border-b border-line pb-3 in-[[data-material=flat],[data-material=matte]]:border-b-0 in-[[data-material=flat],[data-material=matte]]:pb-0" : "sr-only"}>
                      <h2 id={headingId} className="text-h3 text-fg">
                        {group.category}
                      </h2>
                      <span className="text-caption font-normal text-fg-subtle tabular-nums">
                        {group.items.length}
                      </span>
                    </div>

                    <ul className="grid grid-cols-1 gap-8 md:grid-cols-2">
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
                            className="grid min-w-0 content-start gap-2.5"
                          >
                            {needsWorldScope ? (
                              <div {...lookAttributes({ accent: "world", material: world }, dark)} className="min-w-0">
                                <MaterialProvider material={world}>{tile}</MaterialProvider>
                              </div>
                            ) : (
                              tile
                            )}

                            <div className="grid gap-1.5 px-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {allGroups.length > 1 && <Tag>{info.category}</Tag>}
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
