/**
 * A world's curated wall (adapted from Flat's studies wall): draws a world's curated set (`shelvesOf(material)[0]`,
 * which is `SET[material]`) in the 3-column grid (columns of at least 340px that fill the row, 24px across and 40px
 * down, centred at up to 1240px). Each tile wears that world's own material, carries its name and one-line lede in that
 * world's words, and opens large in the focus viewer (flat-viewer.tsx) with Previous, Next and Open page.
 *
 * All six worlds currently land on this wall while the players stay hidden in play-object/.
 * The landing page (/) also draws Flat's wall above the six worlds.
 */
import { Toaster } from "@/components/toast";
import { useMemo } from "react";
import { DiscoveryBar, NoMatches, openRandom, useDiscovery } from "./discovery";
import { WorldContext } from "./kit";
import { ViewerHost, openViewer } from "./flat-viewer";
import { materialOf, type Material } from "./look";
import { shelvesOf } from "./play-object/takes";
import { routeHref } from "./route";
import type { PageEntry } from "./registry";
import { WallTile } from "./wall-tile";

const setOf = (material: Material) => shelvesOf(material)[0]?.pages ?? [];

/**
 * A world's curated set as a 3-column wall of live tiles opening in the focus viewer. `pages` is the part of the set to
 * draw (the discovery row's filters), and `saveable` gives each tile a heart.
 */
export function WorldWall({ material, heading = "h2", pages, saveable }: { material: Material; heading?: "h2" | "h3"; pages?: PageEntry[]; saveable?: boolean }) {
  const all = pages ?? setOf(material);
  const hrefOf = (p: { id: string }) => routeHref(`${material}/${p.id}`);
  const world = materialOf(material);
  return (
    <WorldContext.Provider value={material}>
      <Toaster>
        <ul
          aria-label={material === "flat" ? "Studies" : `${world.name} set`}
          className="mx-auto grid w-full max-w-310 min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-x-6 gap-y-10"
        >
          {all.map((p, i) => (
            <li key={p.id} className="grid min-w-0">
              <WallTile
                page={p}
                href={hrefOf(p)}
                heading={heading}
                layout="wall"
                saveable={saveable}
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
  "matter-target relative inline-flex h-8 items-center rounded-control border border-line bg-surface-1 px-2.5 text-caption font-title text-fg " +
  "transition-colors duration-(--dur-instant) ease-matter hover:border-line-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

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
  const set = useMemo(() => setOf(material), [material]);
  const discovery = useDiscovery(set);
  const shown = useMemo(() => discovery.pass(set), [discovery.pass, set]);
  const hrefOf = (p: { id: string }) => routeHref(`${material}/${p.id}`);
  const titleId = `${material}-wall-title`;
  return (
    <article aria-labelledby={titleId} className="grid gap-10 pb-24">
      <header className="mx-auto grid w-full max-w-310 gap-4">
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
        <DiscoveryBar discovery={discovery} shown={shown.length} onRandom={(button) => openRandom({ material, list: shown, hrefOf, from: button })} />
      </header>
      {shown.length ? <WorldWall material={material} pages={shown} saveable /> : <NoMatches discovery={discovery} />}
    </article>
  );
}

/** Backwards-compatible alias for Flat's wall home. */
export function FlatStudiesHome() {
  return <WorldWallHome material="flat" />;
}
