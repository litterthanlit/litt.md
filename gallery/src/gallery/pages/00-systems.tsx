/**
 * The landing page (matterui.dev/systems/, /): an open typographic statement whose inline "component" button shifts live
 * across all six worlds, followed by the Flat studies wall and the six world cover cards.
 *
 * - Clicking the inline component button or picking a world stops auto-cycling permanently (R4: the hand always wins).
 * - Under prefers-reduced-motion, auto-cycling never starts and every transition resolves at rest.
 * - The page runs the whole width with no sidebar (meta.wall).
 */
import { Suspense, use, useCallback, useEffect, useState } from "react";
import { MaterialProvider, useMotionDial } from "@/motion";
import { Button } from "@/components/button";
import { ArrowUpRightIcon } from "@/components/icons";
import type { PageMeta } from "../kit";
import { StudiesWall } from "../studies-wall";
import { useCustomize, useDark } from "../customize-state";
import { lookAttributes, MATERIALS, type Material, type MaterialInfo } from "../look";
import { routeHref } from "../route";
import { scenesOf } from "../systems";

export const meta: PageMeta = {
  id: "systems",
  title: "One gallery, different component",
  lede: "Six design systems over the same React components. Click the component to switch worlds.",
  order: 0,
  wall: true,
  summary:
    "Press, Flat, Device, Plain, Rack and Heat, each a design system of its own: its material, its type, its light and its motion, over the same components. Open one to see it at work and install it.",
  tiers: ["instant"],
};

/* Lead with Flat, then Device, Press, Plain, Rack and Heat for the hero cycle. */
const HERO_ORDER: readonly Material[] = ["flat", "device", "press", "plain", "rack", "heat"];
const HERO_WORLDS: readonly MaterialInfo[] = HERO_ORDER.map((id) => MATERIALS.find((m) => m.id === id)!);
const CYCLE_MS = 2200;

const WORLD_TAB =
  "matter-target relative inline-flex items-center rounded-control text-small font-title select-none cursor-pointer " +
  "[-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const OPEN_LINK =
  "matter-target relative inline-flex items-center gap-1 rounded-control text-small font-title text-fg select-none " +
  "[-webkit-tap-highlight-color:transparent] underline decoration-line underline-offset-4 " +
  "transition-colors duration-(--dur-instant) ease-matter hover:decoration-fg " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** A system's cover scene in its own world, its top on the stage. It is a picture of the system here: inert, hidden from a screen reader, which hears the card's name and line. */
function Cover({ world }: { world: MaterialInfo }) {
  const { scenes, cover } = use(scenesOf(world.id));
  const { look } = useCustomize();
  const dark = useDark();
  const scene = scenes.find((s) => s.id === cover) ?? scenes[0];
  if (!scene) return null;
  const { Render } = scene;
  const resetRadii = world.id === "press" || world.id === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "";
  return (
    <div
      {...lookAttributes({ accent: look.accent, material: world.id }, dark)}
      aria-hidden="true"
      inert
      className={"h-88 min-w-0 overflow-hidden rounded-surface bg-canvas font-sans text-fg outline-1 -outline-offset-1 outline-line" + resetRadii}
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
        href={routeHref(world.id)}
        className={
          "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 rounded-control select-none [-webkit-tap-highlight-color:transparent] " +
          "after:absolute after:inset-0 after:rounded-surface focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-focus"
        }
      >
        <span className="text-small font-title text-fg underline decoration-transparent underline-offset-4 transition-colors duration-(--dur-instant) ease-matter group-hover:decoration-line">
          {world.name}
        </span>
        <span className="text-small text-fg-muted">{world.line}</span>
      </a>
    </li>
  );
}

function Hero() {
  const { look } = useCustomize();
  const dark = useDark();
  const { reduced } = useMotionDial();
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const active = HERO_WORLDS[index]!;
  const resetRadii = active.id === "press" || active.id === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "";

  const pick = useCallback((nextIndex: number) => {
    const wrapped = (nextIndex + HERO_WORLDS.length) % HERO_WORLDS.length;
    setTouched(true);
    setIndex(wrapped);
    setAnnouncement(`Showing ${HERO_WORLDS[wrapped]!.name} world.`);
  }, []);

  useEffect(() => {
    if (reduced || touched) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % HERO_WORLDS.length);
    }, CYCLE_MS);
    return () => window.clearInterval(id);
  }, [reduced, touched]);

  return (
    <header data-arrive="head" className="mx-auto grid w-full max-w-184 gap-8 py-10 sm:py-20">
      <h1 id="page-systems" tabIndex={-1} className="grid gap-2 text-display text-fg outline-none">
        <span>One gallery,</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-3">
          <span>different</span>
          <span
            {...lookAttributes({ accent: look.accent, material: active.id }, dark)}
            className={"inline-flex items-center font-sans" + resetRadii}
          >
            <MaterialProvider material={active.id}>
              <Button
                size="lg"
                variant="primary"
                onClick={() => pick(index + 1)}
                aria-label={`Component button in ${active.name}. Activate to switch world.`}
              >
                component
              </Button>
            </MaterialProvider>
          </span>
        </span>
      </h1>

      <div className="grid gap-5">
        <p className="max-w-[54ch] text-body text-fg-muted">
          <span className="font-title text-fg">{active.name}</span> · {active.tagline}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div role="group" aria-label="Preview a world" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {HERO_WORLDS.map((w, i) => {
              const on = i === index;
              return (
                <button
                  key={w.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(i)}
                  className={
                    WORLD_TAB +
                    (on ? " text-fg underline decoration-fg underline-offset-4" : " text-fg-muted hover:text-fg")
                  }
                >
                  {w.name}
                </button>
              );
            })}
          </div>

          <a href={routeHref(active.id)} className={OPEN_LINK}>
            <span>Open {active.name}</span>
            <ArrowUpRightIcon aria-hidden="true" />
          </a>
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </header>
  );
}

export default function SystemsPage() {
  return (
    <article aria-labelledby="page-systems" className="grid w-full gap-10 pb-24">
      <Hero />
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
