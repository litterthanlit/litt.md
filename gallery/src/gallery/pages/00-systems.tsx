/**
 * The home page (/, and matterui.dev/systems/), in the world you were in last (Matte on a first visit): a headline whose
 * one word is a real part, changing for the next part in the next world (home-headline.tsx); a row of worlds, in reach while you scroll; and a
 * wall led by one large scene from the world, with small parts round it. The scene changes with the world. The small
 * parts keep their places, so what you see change is the world. Under the first view, every world at once on one shared
 * value (seven-worlds.tsx). Every part's name and a search end the page (parts-list.tsx).
 */
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Toaster } from "@/components/toast";
import { MaterialProvider } from "@/motion";
import { SoundProvider } from "@/motion/sound";
import { useCustomize } from "../customize-state";
import { WorldContext, type PageMeta } from "../kit";
import { materialOf, MATERIALS } from "../look";
import { PartsList } from "../parts-list";
import { inWorld, pages } from "../registry";
import { routeHref } from "../route";
import { HomeHeadline, HomeInstall } from "../home-headline";
import { HomeLead, HomeTile } from "../home-tile";

/* All seven worlds' panels load as they near the screen, so the first view does not wait for them. */
const SevenWorlds = lazy(() => import("../seven-worlds"));

export const meta: PageMeta = {
  id: "systems",
  title: "Home",
  lede: "Live parts, one set of them, in every world.",
  order: 0,
  wall: true,
  summary:
    "Real parts to press on the first screen, each world's own material a press away, every part's name under them with a search, and the way to install.",
  tiers: ["instant"],
};

/* Parts every world has, each one small enough to stand whole in a tile. Their order is the wall's, in every world. */
const WALL = ["button", "switch", "slider", "segmented", "input", "select", "checkbox", "tabs", "progress", "number-field", "menu"];

const WORLD =
  "matter-target relative inline-flex h-control-sm shrink-0 -scroll-mt-48 cursor-pointer items-center justify-center rounded-control px-1.5 text-small sm:px-3 font-title whitespace-nowrap " +
  "select-none [-webkit-tap-highlight-color:transparent] pointer-coarse:h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus ";

const WALL_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";
/* The small parts that stand beside the large tile, before the seven worlds. */
const FIRST_VIEW = 2;

/** The seven panels, mounted once within a screen of the reader. Their room is held until then. */
function Seven() {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return (
    <section ref={ref} aria-labelledby="seven-worlds" className="grid min-h-156 sm:min-h-141 grid-cols-[minmax(0,1fr)] content-start gap-6 py-10">
      {near && (
        <Suspense fallback={null}>
          <SevenWorlds />
        </Suspense>
      )}
    </section>
  );
}

export default function HomePage() {
  const { look, chooseWorld } = useCustomize();
  const material = look.material;
  const world = materialOf(material);
  const wall = WALL.flatMap((id) => pages.find((p) => p.id === id && inWorld(p, material)) ?? []);
  /* Where the row is too narrow for every world it starts at its left edge, unless the world you are in is past the
     right one: then it starts at the first name that leaves room for it. Never the page. */
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !on) return;
    const end = on.offsetLeft + on.offsetWidth + parseFloat(getComputedStyle(el).paddingRight);
    const first = end <= el.clientWidth ? undefined : ([...el.children] as HTMLElement[]).find((c) => end - c.offsetLeft <= el.clientWidth);
    el.scrollLeft = first?.offsetLeft ?? 0;
  }, [material]);
  const tiles = (list: typeof wall) =>
    list.map((p) => (
      <li key={p.id} className="grid min-w-0">
        <HomeTile page={p} href={routeHref(`${material}/${p.id}`)} />
      </li>
    ));
  return (
    <WorldContext.Provider value={material}>
    <MaterialProvider material={material}>
    {/* No sound outside a world's own pages: Device's keys stay silent here. */}
    <SoundProvider muted>
    <article aria-labelledby="page-systems" className="grid w-full grid-cols-[minmax(0,1fr)] gap-4 pb-16 sm:gap-6">
      <HomeHeadline world={material} />
      <HomeInstall world={material} className="flex flex-wrap lg:flex-nowrap xl:hidden" />

      {/* Stays in reach as the wall scrolls: under the header where it sticks, at the top on a phone. */}
      <div className="sticky top-0 z-20 -mx-gutter flex items-center border-b border-line bg-canvas min-[760px]:top-14">
        <div
          ref={row}
          role="group"
          aria-label="World"
          data-world-row=""
          className="relative flex min-w-0 gap-0 overflow-x-auto overscroll-x-contain px-gutter py-2 sm:gap-1 xl:shrink-0"
        >
          {MATERIALS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={m.id === material}
              onClick={() => chooseWorld(m.id)}
              className={WORLD + (m.id === material ? "bg-surface-2 text-fg underline underline-offset-4 forced-colors:border" : "text-fg-muted hover:text-fg")}
            >
              {m.name}
            </button>
          ))}
        </div>
        <HomeInstall world={material} className="hidden flex-1 justify-end pr-gutter pl-4 xl:flex" />
      </div>

      <Toaster>
        <ul data-home-wall="" aria-label={`Live parts in ${world.name}`} className={WALL_GRID}>
          <li className="grid min-w-0 sm:col-span-2 lg:row-span-2">
            <HomeLead world={material} href={routeHref(material)} />
          </li>
          {tiles(wall.slice(0, FIRST_VIEW))}
        </ul>
        <Seven />
        <ul data-home-wall="" aria-label={`More live parts in ${world.name}`} className={WALL_GRID}>
          {tiles(wall.slice(FIRST_VIEW))}
        </ul>
      </Toaster>

      <section aria-labelledby="all-parts" className="grid gap-6 pt-12">
        <h2 id="all-parts" className="text-h2 text-fg">
          All parts
        </h2>
        <nav aria-label="All parts">
          <PartsList material={material} />
        </nav>
      </section>

    </article>
    </SoundProvider>
    </MaterialProvider>
    </WorldContext.Provider>
  );
}
