/**
 * Blocks index (/<world>/blocks): the pieces you drop into your own page (sections.ts), live and at their own size, each
 * on the ground its own page shows it on (stageGround), in the world you are in. The name opens the block's page.
 */
import { Suspense, useContext, useId, useMemo, useRef, useState } from "react";
import { Toaster } from "@/components/toast";
import { StillMotion } from "@/motion";
import { catalogSectionGroups } from "../catalog";
import { lineIn, PreviewContext, stageGround, WorldContext, type PageMeta } from "../kit";
import type { Material } from "../look";
import { inWorld, pages, prefetchPage, type PageEntry } from "../registry";
import { routeHref } from "../route";
import { BLOCK_RULE } from "../sections";
import { useNear } from "../wall-tile";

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

/** A feed is as tall as two cards, so on a wide screen it stands beside them. */
const TALL = new Set(["activity"]);

function BlockTile({ page, world }: { page: PageEntry; world: Material }) {
  const id = useId();
  const ref = useRef<HTMLLIElement>(null);
  const near = useNear(ref);
  const [awake, setAwake] = useState(false);
  const wake = () => setAwake(true);
  return (
    <li
      ref={ref}
      onPointerEnter={() => prefetchPage(page)}
      onFocus={() => prefetchPage(page)}
      className={"grid min-w-0 grid-rows-[1fr_auto] gap-4" + (TALL.has(page.id) ? " lg:row-span-2" : "")}
    >
      {/* The name comes first in the page's order, so what follows it has a name, and is drawn under the block. */}
      <div className="row-start-2 grid gap-1">
        <h2 id={id} className="text-h4 text-fg">
          <a
            href={routeHref(`${world}/${page.id}`)}
            className="matter-target relative inline-flex min-h-6 items-center rounded-control text-fg transition-colors duration-(--dur-instant) ease-matter hover:text-accent-text focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
          >
            {page.title}
          </a>
        </h2>
        <p className="text-small text-fg-muted">{lineIn(page, "lede", world)}</p>
      </div>
      {/* Still until someone reaches it, so nothing plays off to the side. */}
      <div
        role="group"
        aria-labelledby={id}
        data-block-ground=""
        data-part={world === "device" ? "plate" : undefined}
        onPointerEnter={wake}
        onPointerDown={wake}
        onFocus={wake}
        className={stageGround(world) + " row-start-1 grid min-h-80 min-w-0 grid-cols-[minmax(0,1fr)] place-items-center p-4 text-fg min-[24rem]:p-[min(2rem,8.5vw)]"}
      >
        {near && (
          <StillMotion active={!awake}>
            <PreviewContext.Provider value={true}>
              <Suspense fallback={null}>
                <page.Component />
              </Suspense>
            </PreviewContext.Provider>
          </StillMotion>
        )}
      </div>
    </li>
  );
}

export default function BlocksPage() {
  const world = useContext(WorldContext) ?? "matte";
  const blocks = useMemo(
    () => catalogSectionGroups("blocks", pages.filter((p) => inWorld(p, world))).flatMap((g) => g.items),
    [world],
  );
  return (
    <article aria-labelledby="page-blocks" className="grid gap-10 pb-24">
      <header className="grid gap-3">
        <h1 id="page-blocks" tabIndex={-1} className="text-h1 text-balance text-fg outline-none">
          Blocks
        </h1>
        <p className="max-w-(--measure) text-reading text-fg-muted">{BLOCK_RULE}</p>
      </header>
      <Toaster>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
          {blocks.map((page) => (
            <BlockTile key={page.id} page={page} world={world} />
          ))}
        </ul>
      </Toaster>
    </article>
  );
}
