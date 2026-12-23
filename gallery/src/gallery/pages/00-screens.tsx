/**
 * Screens index (/<world>/screens): the whole pages you start from (sections.ts), one or two to a row, each a scaled,
 * inert preview in the world you are in. A screen that world does not have shows in one that does, and a tag says which.
 */
import { Suspense, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Framed } from "@/components/framed";
import { Tag } from "@/components/tag";
import { Toaster } from "@/components/toast";
import { MaterialProvider, StillMotion } from "@/motion";
import { catalogSectionGroups } from "../catalog";
import { useDark } from "../customize-state";
import { lineIn, PreviewContext, WorldContext, type PageMeta } from "../kit";
import { lookAttributes, materialOf, type Material } from "../look";
import { prefetchPage, worldFor, type PageEntry } from "../registry";
import { routeHref } from "../route";
import { SCREEN_RULE } from "../sections";
import { useNear } from "../wall-tile";

export const meta: PageMeta = {
  id: "screens",
  title: "Screens",
  lede: "A screen is a whole page you start from.",
  order: 0.82,
  wall: true,
  summary:
    "A screen is a whole page you start from: an agent, a dashboard, projects, a team, settings, sign-in, a store and a case study, built from Matter UI components.",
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

const STAGE_WIDTH = 1200;
const STAGE_HEIGHT = 750;

/** Scales a desktop-width (1200x750) screen smoothly to fit the preview frame with zero overflow or focus leakage. */
function ScreenPreviewFrame({ page, world, dark }: { page: PageEntry; world: Material; dark: boolean }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const near = useNear(frameRef);
  const [scale, setScale] = useState(0.45);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const update = () => {
      const width = el.clientWidth;
      if (width > 0) setScale(Math.min(1, width / STAGE_WIDTH));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const resetRadii = world === "press" || world === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "";

  return (
    <div
      ref={frameRef}
      aria-hidden="true"
      inert
      /* The edge is drawn over the screen, as a white rail at the side would hide one under it. */
      className="relative aspect-[16/10] w-full overflow-hidden rounded-surface bg-well after:absolute after:inset-0 after:rounded-surface after:border after:border-line in-[[data-material=matte]]:shadow-(--block-lift) in-[[data-material=matte]]:after:border-line-strong"
    >
      {near ? (
        <div
          {...lookAttributes({ accent: "world", material: world }, dark)}
          /* The preview is the screen's one frame: a window inside it fills the stage and draws no edge of its own. */
          className={"pointer-events-none absolute top-0 left-0 origin-top-left overflow-hidden bg-canvas font-sans text-fg [&_[data-screen-frame]]:h-[750px] [&_[data-screen-frame]]:rounded-none [&_[data-screen-frame]]:shadow-none [&_[data-screen-frame]]:outline-0" + resetRadii}
          style={{
            width: STAGE_WIDTH,
            height: STAGE_HEIGHT,
            transform: `scale(${scale})`,
          }}
        >
          <MaterialProvider material={world}>
            <WorldContext.Provider value={world}>
              <PreviewContext.Provider value="tile">
                <StillMotion active>
                  <Framed>
                    <Suspense fallback={<div className="h-full w-full bg-well" />}>
                      <page.Component />
                    </Suspense>
                  </Framed>
                </StillMotion>
              </PreviewContext.Provider>
            </WorldContext.Provider>
          </MaterialProvider>
        </div>
      ) : (
        <div className="h-full w-full bg-well" />
      )}
    </div>
  );
}

export default function ScreensPage() {
  const dark = useDark();
  const here = useContext(WorldContext) ?? "matte";
  const [category, setCategory] = useState<string>("All");

  const allGroups = useMemo(() => catalogSectionGroups("screens"), []);
  const categories = useMemo(() => ["All", ...allGroups.map((g) => g.category)], [allGroups]);
  const totalCount = useMemo(
    () => allGroups.reduce((sum, g) => sum + g.items.length, 0),
    [allGroups],
  );

  const groups = useMemo(
    () => allGroups.filter((g) => category === "All" || g.category === category),
    [allGroups, category],
  );

  const visibleCount = useMemo(
    () => groups.reduce((sum, g) => sum + g.items.length, 0),
    [groups],
  );

  const resetFilters = () => {
    setCategory("All");
  };

  return (
    <article aria-labelledby="page-screens" className="grid gap-10 pb-24">
      <header className="grid gap-6">
        <div className="grid gap-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 id="page-screens" tabIndex={-1} className="text-h1 text-balance text-fg outline-none">
              Screens
            </h1>
            <span
              role="status"
              aria-atomic="true"
              className="inline-flex h-6 items-center rounded-control bg-surface-2 px-2 text-caption font-normal text-fg-muted tabular-nums in-[[data-material=flat],[data-material=matte]]:rounded-pill in-[[data-material=flat],[data-material=matte]]:bg-surface-3"
            >
              {visibleCount === totalCount ? totalCount : `${visibleCount} of ${totalCount}`}
              <span className="sr-only"> {visibleCount === 1 ? "screen" : "screens"} shown</span>
            </span>
          </div>
          <p className="max-w-(--measure) text-reading text-fg-muted">{SCREEN_RULE}</p>
        </div>

        <div role="group" aria-label="Filter screens by category" className="flex flex-wrap items-center gap-1.5">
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
      </header>

      <Toaster>
        {visibleCount === 0 ? (
          <section
            aria-label="No matching screens"
            className="grid justify-items-start gap-4 rounded-surface bg-surface-1 p-8 outline-1 -outline-offset-1 outline-line in-[[data-material=flat],[data-material=matte]]:outline-0"
          >
            <div className="grid gap-1">
              <h2 className="text-h3 text-fg">No screens match this filter</h2>
              <p className="text-body text-fg-muted">
                Clear the active filter to browse all screens.
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={resetFilters}>
              Reset filters
            </Button>
          </section>
        ) : (
          <div className="grid gap-12">
            {groups.map((group) => {
              const headingId = `screens-group-${group.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
              return (
                <section key={group.category} aria-labelledby={headingId} className="grid gap-5">
                  <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3 in-[[data-material=flat],[data-material=matte]]:border-b-0 in-[[data-material=flat],[data-material=matte]]:pb-0">
                    <h2 id={headingId} className="text-h3 text-fg">
                      {group.category}
                    </h2>
                    <span className="text-caption font-normal text-fg-subtle tabular-nums">
                      {group.items.length}
                    </span>
                  </div>

                  <ul className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                    {group.items.map((page) => {
                      const world = worldFor(page, here);
                      const href = routeHref(`${world}/${page.id}`);
                      const desc = lineIn(page, "lede", world);

                      return (
                        <li
                          key={page.id}
                          onPointerEnter={() => prefetchPage(page)}
                          onFocus={() => prefetchPage(page)}
                          className="relative grid min-w-0 content-start gap-4"
                        >
                          <ScreenPreviewFrame page={page} world={world} dark={dark} />
                          <div className="grid gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-h4 text-fg">
                                {/* The link covers the preview too, so the whole tile opens the page. */}
                                <a
                                  href={href}
                                  className="inline-flex min-h-6 items-center rounded-control text-fg transition-colors duration-(--dur-instant) ease-matter after:absolute after:inset-0 hover:text-accent-text focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                                >
                                  {page.title}
                                </a>
                              </h3>
                              {world !== here && <Tag>{materialOf(world).name}</Tag>}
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
      </Toaster>
    </article>
  );
}
