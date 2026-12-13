/**
 * A world's curated wall (adapted from Flat's studies wall): draws a world's curated set (`shelvesOf(material)[0]`,
 * which is `SET[material]`) in the 3-column grid (columns of at least 340px that fill the row, 16px apart, centred at
 * up to 1240px). Each tile is the component alone in a box of that world's material, its name kept for the keyboard and
 * a screen reader, and opens large in the focus viewer (flat-viewer.tsx) with Previous, Next and Open page.
 *
 * All six worlds currently land on this wall while the players stay hidden in play-object/.
 * The landing page (/) also draws Flat's wall above the six worlds.
 */
import { Toaster } from "@/components/toast";
import { WorldContext } from "./kit";
import { ViewerHost, openViewer } from "./flat-viewer";
import { materialOf, type Material } from "./look";
import { shelvesOf } from "./play-object/takes";
import { routeHref } from "./route";
import { WallTile } from "./wall-tile";

const setOf = (material: Material) => shelvesOf(material)[0]?.pages ?? [];

/** A box's height on the bento wall, from the part's own height at rest: a one-line part (status, pill, ticker) takes
 * one row, an app-sized part (a run, a swarm, a merge) three, every other part two. Every box is one column wide: the
 * parts stop growing at about 440px, so a wider box only leaves them small in its middle. Flat only, for now (a mock). */
type Size = "line" | "card" | "app";
const FLAT_SIZE: Record<string, Size> = {
  "checkpoint-rewind": "app",
  "agent-swarm": "app",
  "worktree-merge": "app",
  "assistant-status": "line",
  "subscribe-pill": "line",
  ticker: "line",
};
/* From two columns up; in one column (a phone) each box is its part's own height. */
const SPAN: Record<Size, string> = {
  line: "sm:row-span-1",
  card: "sm:row-span-2",
  app: "sm:row-span-3",
};

/** Flat's wall is a bento (the mock): the full width of the page, its boxes sized to their parts. */
export const BENTO_WIDE = "max-w-none";

/** A world's curated set as a 3-column wall of live tiles opening in the focus viewer. */
export function WorldWall({ material, heading = "h2" }: { material: Material; heading?: "h2" | "h3" }) {
  const all = setOf(material);
  const hrefOf = (p: { id: string }) => routeHref(`${material}/${p.id}`);
  const world = materialOf(material);
  const bento = material === "flat";
  return (
    <WorldContext.Provider value={material}>
      <Toaster>
        <ul
          aria-label={material === "flat" ? "Studies" : `${world.name} set`}
          className={
            "mx-auto grid w-full min-w-0 " +
            (bento
              ? /* As many columns of at least 400px as the page holds (three at 1440px, four at 1728px, six at 2560px), rows of
                   180px; a box spans one to three, and dense flow lets the short boxes fill the holes the tall ones
                   leave. */
                BENTO_WIDE + " grid-flow-row-dense grid-cols-[repeat(auto-fill,minmax(min(100%,400px),1fr))] gap-4 sm:auto-rows-[180px] sm:gap-5"
              : /* Bare, after bencho.dev: each component alone in its box, nothing under it, so the boxes sit close. */
                "max-w-310 grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-3 sm:gap-4")
          }
        >
          {all.map((p, i) => (
            <li key={p.id} className={"grid min-w-0" + (bento ? " " + SPAN[FLAT_SIZE[p.id] ?? "card"] : "")}>
              <WallTile
                page={p}
                href={hrefOf(p)}
                heading={heading}
                layout="wall"
                bare
                fill={bento}
                onOpen={(tile, button) => openViewer({ pages: all, at: i, hrefOf, tile, returnTo: button ?? tile })}
              />
            </li>
          ))}
        </ul>
        <ViewerHost />
      </Toaster>
    </WorldContext.Provider>
  );
}

/** Backwards-compatible Flat studies wall used on the landing page (/). */
export function StudiesWall({ heading = "h2" }: { heading?: "h2" | "h3" }) {
  return <WorldWall material="flat" heading={heading} />;
}

const SPACE_LINK =
  "litt-target relative inline-flex h-8 items-center rounded-control border border-line bg-surface-1 px-2.5 text-caption font-title text-fg " +
  "transition-colors duration-(--dur-instant) ease-litt hover:border-line-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const WORLD_LEDES: Record<Material, string> = {
  flat: "Small studies in motion, feedback and touch. Each runs by itself until you touch it; open one to use it.",
  press: "Lit from above, objects you can hold. Open any piece to try it larger, or browse every component.",
  device: "Keys, wells and LCD glass in monochrome and orange lamps. Open any piece to test it larger.",
  plain: "Paper, ink and native controls with zero decoration. Open any piece to inspect it larger.",
  rack: "Dense instrument modules, clips and values in reach. Open any piece to dial it larger.",
  heat: "Night menus in dark slabs, cream type and amber brackets. Open any piece to run it larger.",
};

const WORLD_SPACES: Partial<Record<Material, { label: string; route: string }[]>> = {
  flat: [
    { label: "Agent workspace", route: "flat/agent-workspace" },
    { label: "Usage & analytics", route: "flat/flat-analytics" },
    { label: "Studio settings", route: "flat/flat-settings" },
  ],
  press: [{ label: "Agent workspace", route: "press/press-agent-workspace" }],
};

/** A world's landing page: title, concise world line, quick links into its spaces & catalog, and its 3-column wall. */
export function WorldWallHome({ material }: { material: Material }) {
  const world = materialOf(material);
  const spaces = WORLD_SPACES[material] ?? [];
  const titleId = `${material}-wall-title`;
  return (
    <article aria-labelledby={titleId} className="grid gap-10 pb-24">
      <header className={"mx-auto grid w-full gap-4 " + (material === "flat" ? BENTO_WIDE : "max-w-310")}>
        <div className="grid gap-2">
          <h1 id={titleId} tabIndex={-1} className="text-h1 text-fg outline-none">
            {world.name}
          </h1>
          <p className="max-w-[54ch] text-body text-fg-muted">{WORLD_LEDES[material]}</p>
        </div>
        {spaces.length > 0 && (
          <nav aria-label={`${world.name} spaces`} className="flex flex-wrap items-center gap-2">
            {spaces.map((s) => (
              <a key={s.route} href={routeHref(s.route)} className={SPACE_LINK}>
                {s.label}
              </a>
            ))}
          </nav>
        )}
      </header>
      <WorldWall material={material} />
    </article>
  );
}

/** Backwards-compatible alias for Flat's wall home. */
export function FlatStudiesHome() {
  return <WorldWallHome material="flat" />;
}
