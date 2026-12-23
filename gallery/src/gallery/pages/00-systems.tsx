/**
 * The home page (/, and matterui.dev/systems/), in the world you were in last (Matte on a first visit): a headline whose
 * one word is a real part, changing for the next (home-headline.tsx); a row of worlds, in reach while you scroll; and a
 * wall led by one large scene from the world, with small parts round it. The scene changes with the world. The small
 * parts keep their places, so what you see change is the world. Every part's name and a search follow (parts-list.tsx).
 */
import { useEffect, useRef } from "react";
import { Toaster } from "@/components/toast";
import { MaterialProvider } from "@/motion";
import { inWords } from "@/motion/words";
import { SoundProvider } from "@/motion/sound";
import { useCustomize } from "../customize-state";
import { WorldContext, type PageMeta } from "../kit";
import { materialOf, MATERIALS } from "../look";
import { PartsList } from "../parts-list";
import { inWorld, pages } from "../registry";
import { routeHref } from "../route";
import { HomeHeadline } from "../home-headline";
import { HomeLead, HomeTile } from "../home-tile";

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

const WORLD_NAME =
  "matter-target relative inline-flex min-h-7 items-center rounded-control text-small font-title text-fg underline decoration-line underline-offset-4 " +
  "select-none [-webkit-tap-highlight-color:transparent] pointer-coarse:min-h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

const WORLD =
  "matter-target relative inline-flex h-control-sm shrink-0 -scroll-mt-48 cursor-pointer items-center justify-center rounded-control px-1.5 text-small sm:px-3 font-title whitespace-nowrap " +
  "select-none [-webkit-tap-highlight-color:transparent] pointer-coarse:h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus ";

export default function HomePage() {
  const { look, chooseWorld } = useCustomize();
  const material = look.material;
  const world = materialOf(material);
  const wall = WALL.flatMap((id) => pages.find((p) => p.id === id && inWorld(p, material)) ?? []);
  const count = inWords(MATERIALS.length);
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
  return (
    <WorldContext.Provider value={material}>
    <MaterialProvider material={material}>
    {/* No sound outside a world's own pages: Device's keys stay silent here. */}
    <SoundProvider muted>
    <article aria-labelledby="page-systems" className="grid w-full gap-6 pb-16">
      <HomeHeadline />

      {/* Stays in reach as the wall scrolls: under the header where it sticks, at the top on a phone. */}
      <div
        ref={row}
        role="group"
        aria-label="World"
        data-world-row=""
        className="sticky top-0 z-20 -mx-gutter flex gap-0 overflow-x-auto overscroll-x-contain border-b border-line bg-canvas px-gutter py-2 sm:gap-1 min-[760px]:top-14"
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

      <Toaster>
        <ul data-home-wall="" aria-label={`Live parts in ${world.name}`} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <li className="grid min-w-0 sm:col-span-2 lg:row-span-2">
            <HomeLead world={material} href={routeHref(material)} />
          </li>
          {wall.map((p) => (
            <li key={p.id} className="grid min-w-0">
              <HomeTile page={p} href={routeHref(`${material}/${p.id}`)} />
            </li>
          ))}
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

      <section aria-labelledby="systems-worlds" className="grid gap-4 pt-12">
        <h2 id="systems-worlds" className="text-h2 text-fg">
          {count.charAt(0).toUpperCase() + count.slice(1)} worlds, one set of parts
        </h2>
        <ul aria-label="Worlds" className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {MATERIALS.map((m) => (
            <li key={m.id} className="border-t border-line py-4">
              <a href={routeHref(`${m.id}/about`)} className={WORLD_NAME}>
                {m.name}
              </a>
              <p className="text-small text-fg-muted">{m.line}</p>
            </li>
          ))}
        </ul>
        <p>
          <a href={routeHref("compare-worlds")} className={WORLD_NAME}>
            Compare worlds
          </a>
        </p>
      </section>
    </article>
    </SoundProvider>
    </MaterialProvider>
    </WorldContext.Provider>
  );
}
