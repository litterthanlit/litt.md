/**
 * The landing page (litt.design/systems/, #systems; Nick, 2026-11-28: "make the Flat studies the landing page"): the
 * Flat studies as a wall, then the six worlds.
 *
 * - The wall is studies-wall.tsx, as Flat's home (#flat) draws it: the 23 studies in the studies page's order and its
 *   three-column grid, each Flat's own self-running tile, opening in Flat's viewer.
 * - The worlds follow, as before: each card is the system at work (its cover scene, live in its own world but out of
 *   reach), its name and its one line, opening the system's player. So every world's Home still lands on a page that
 *   shows all the worlds.
 * The page runs the whole width with no sidebar (meta.wall).
 */
import { Suspense, use } from "react";
import { MaterialProvider } from "@/motion";
import type { PageMeta } from "../kit";
import { StudiesWall } from "../studies-wall";
import { useCustomize, useDark } from "../customize-state";
import { lookAttributes, MATERIALS, type MaterialInfo } from "../look";
import { scenesOf } from "../systems";

export const meta: PageMeta = {
  id: "systems",
  title: "Flat",
  lede: "Small studies in motion, feedback and touch. Open one to use it; six worlds below.",
  order: 0,
  wall: true,
  summary:
    "Press, Flat, Device, Plain, Rack and Heat, each a design system of its own: its material, its type, its light and its motion, over the same components. Open one to see it at work and install it.",
  tiers: [],
};

/** A system's cover scene in its own world, its top on the stage. It is a picture of the system here: inert, hidden from a screen reader, which hears the card's name and line. */
function Cover({ world }: { world: MaterialInfo }) {
  const { scenes, cover } = use(scenesOf(world.id));
  const { look } = useCustomize();
  const dark = useDark();
  const scene = scenes.find((s) => s.id === cover) ?? scenes[0];
  if (!scene) return null;
  const { Render } = scene;
  return (
    <div
      {...lookAttributes({ accent: look.accent, material: world.id }, dark)}
      aria-hidden="true"
      inert
      className="h-88 min-w-0 overflow-hidden rounded-surface bg-canvas text-fg outline-1 -outline-offset-1 outline-line"
    >
      <MaterialProvider material={world.id}>
        {/* The top of the scene, as the top of a screen: it fades out into the stage where the card ends. */}
        <div className="grid h-full content-start justify-items-center px-4 pt-10 [mask-image:linear-gradient(to_bottom,black_75%,transparent)] sm:px-10">
          <div className="grid w-full max-w-md min-w-0">
            <Render />
          </div>
        </div>
      </MaterialProvider>
    </div>
  );
}

/* The card is its link, stretched over the cover from the row under it: the cover holds live parts, and a link may not
   hold interactive content, so the cover sits beside the link, not inside it. */
function Card({ world }: { world: MaterialInfo }) {
  return (
    <li className="group relative grid gap-3">
      <Suspense fallback={<div aria-hidden="true" className="h-88 rounded-surface bg-well" />}>
        <Cover world={world} />
      </Suspense>
      <a
        href={`#${world.id}`}
        className={
          "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 rounded-control select-none [-webkit-tap-highlight-color:transparent] " +
          "after:absolute after:inset-0 after:rounded-surface focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-focus"
        }
      >
        <span className="text-small font-title text-fg underline decoration-transparent underline-offset-4 transition-colors duration-(--dur-instant) ease-litt group-hover:decoration-line">
          {world.name}
        </span>
        <span className="text-small text-fg-muted">{world.line}</span>
      </a>
    </li>
  );
}

const QUICK_LINK =
  "litt-target relative inline-flex h-8 items-center rounded-control border border-line bg-surface-1 px-2.5 text-caption font-title text-fg " +
  "transition-colors duration-(--dur-instant) ease-litt hover:border-line-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const QUICK_SUB =
  "litt-target relative inline-flex h-8 items-center rounded-control px-2.5 text-caption font-title text-fg-muted " +
  "transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export default function SystemsPage() {
  return (
    <article aria-labelledby="page-systems" className="grid w-full gap-12 pt-8 pb-24">
      <header data-arrive="head" className="mx-auto grid w-full max-w-310 gap-5">
        <div className="grid gap-2">
          <h1 id="page-systems" tabIndex={-1} className="text-h1 text-fg outline-none">
            {meta.title}
          </h1>
          <p className="max-w-[52ch] text-body text-fg-muted">{meta.lede}</p>
        </div>

        <nav aria-label="Worlds and spaces" className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="pr-1 text-caption text-fg-subtle">Spaces</span>
            <a href="#flat/agent-workspace" className={QUICK_LINK}>
              Flat workspace
            </a>
            <a href="#flat/flat-analytics" className={QUICK_LINK}>
              Flat analytics
            </a>
            <a href="#flat/flat-settings" className={QUICK_LINK}>
              Flat settings
            </a>
            <a href="#press/press-agent-workspace" className={QUICK_LINK}>
              Press workspace
            </a>
            <a href="#device/device-agent-workspace" className={QUICK_LINK}>
              Device console
            </a>
          </div>
          <span aria-hidden="true" className="hidden h-4 w-px bg-line sm:inline-block" />
          <div className="flex flex-wrap items-center gap-1">
            <span className="pr-1 text-caption text-fg-subtle">Worlds</span>
            {MATERIALS.map((m) => (
              <a key={m.id} href={`#${m.id}`} className={QUICK_SUB}>
                {m.name}
              </a>
            ))}
          </div>
        </nav>
      </header>
      <StudiesWall />
      <section aria-labelledby="systems-worlds" className="mx-auto grid w-full max-w-184 gap-8 pt-6">
        <h2 id="systems-worlds" className="text-h2 text-fg">
          Six worlds, one set of parts
        </h2>
      <ul aria-label="Systems" className="grid gap-14">
        {MATERIALS.map((m) => (
          <Card key={m.id} world={m} />
        ))}
      </ul>
      </section>
    </article>
  );
}
