/**
 * The landing page (litt.design/systems/, /): an open typographic statement whose inline "component" button shifts live
 * across all six worlds, followed by the Flat studies wall and the six world cover cards.
 *
 * - The slot in the headline holds a real part from a real world and rotates through LINEUP over and over. It holds
 *   still under a hand or focus, behind the Pause button, off screen or in a hidden tab (R4, WCAG 2.2.2), and never
 *   rotates under reduced motion, where "Next part" steps it by hand.
 * - The page runs the whole width with no sidebar (meta.wall).
 */
import { Suspense, use, useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { MaterialProvider, useMotionDial, useTransition } from "@/motion";
import { Button } from "@/components/button";
import { Segmented } from "@/components/segmented";
import { Slider } from "@/components/slider";
import { Switch } from "@/components/switch";
import { ArrowRightIcon } from "@/components/icons";
import type { PageMeta } from "../kit";
import { StudiesWall } from "../studies-wall";
import { useCustomize, useDark } from "../customize-state";
import { lookAttributes, MATERIALS, type Material, type MaterialInfo } from "../look";
import { routeHref } from "../route";
import { scenesOf } from "../systems";

export const meta: PageMeta = {
  id: "systems",
  title: "Every part has a world view",
  lede: "Six design systems over the same React components. The part in the headline is real: try it.",
  order: 0,
  wall: true,
  summary:
    "Press, Flat, Device, Plain, Rack and Heat, each a design system of its own: its material, its type, its light and its motion, over the same components. Open one to see it at work and install it.",
  tiers: ["instant"],
};

/* The slot's lineup: a different part in a different world each time, so the line shows both axes. A part repeats only
   across worlds (Button in Press and Plain, Switch in Flat and Heat), which is the point. */
type Specimen = { world: Material; part: string; Render: () => ReactNode };
const LINEUP: readonly Specimen[] = [
  { world: "flat", part: "Switch", Render: () => <Switch label={<span className="sr-only">Sample switch</span>} defaultChecked /> },
  { world: "press", part: "Button", Render: () => <Button size="lg" variant="primary">Deploy</Button> },
  { world: "plain", part: "Button", Render: () => <Button size="lg" variant="primary">Ship it</Button> },
  {
    world: "device",
    part: "Segmented",
    Render: () => (
      <Segmented
        legend="Sample range"
        showLegend={false}
        defaultValue="week"
        options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]}
      />
    ),
  },
  { world: "rack", part: "Slider", Render: () => <Slider label={<span className="sr-only">Sample level</span>} defaultValue={64} className="w-48" /> },
  { world: "heat", part: "Switch", Render: () => <Switch label={<span className="sr-only">Sample switch</span>} tone="accent" defaultChecked /> },
];
const worldOf = (id: Material) => MATERIALS.find((m) => m.id === id)!;
const STEP_MS = 2400;

const WORLD_TAB =
  "litt-target relative inline-flex items-center rounded-control text-small font-title select-none cursor-pointer " +
  "[-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-litt " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const OPEN_LINK =
  "litt-target relative inline-flex items-center gap-1 rounded-control text-small font-title text-fg select-none " +
  "[-webkit-tap-highlight-color:transparent] underline decoration-line underline-offset-4 " +
  "transition-colors duration-(--dur-instant) ease-litt hover:decoration-fg " +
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
        <span className="text-small font-title text-fg underline decoration-transparent underline-offset-4 transition-colors duration-(--dur-instant) ease-litt group-hover:decoration-line">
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
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [away, setAway] = useState(false);
  const stage = useRef<HTMLSpanElement>(null);

  const spec = LINEUP[index]!;
  const world = worldOf(spec.world);
  const resetRadii = spec.world === "press" || spec.world === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "";

  /* Rotation runs over and over, and stops for any reason a person could have: a hand on the part (held), the pause
     button, the page out of view or in a hidden tab, and reduced motion. */
  useEffect(() => {
    if (reduced || paused || held || away) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % LINEUP.length), STEP_MS);
    return () => window.clearTimeout(id);
  }, [reduced, paused, held, away, index]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let offscreen = false;
    const sync = () => setAway(offscreen || document.hidden);
    const io = new IntersectionObserver(([e]) => { offscreen = !e!.isIntersecting; sync(); });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, []);

  /* Each part arrives, fading up from a little below, on the responsive tier (nothing under reduced motion).
     Nothing leaves: the old part is simply gone, so the swap never doubles the line. */
  const enter = useTransition("responsive");

  const next = () => setIndex((i) => (i + 1) % LINEUP.length);

  return (
    <header data-arrive="head" className="mx-auto grid w-full max-w-184 gap-8 py-10 sm:py-20">
      <h1 id="page-systems" tabIndex={-1} aria-label="Every part has a world view." className="grid gap-2 text-display text-fg outline-none">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <span>Every</span>
          {/* The slot holds a real, working part, in a box of one height so the line under it never moves. A hand on
              it holds the rotation still until it lets go. */}
          <span
            ref={stage}
            onPointerEnter={() => setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false); }}
            {...lookAttributes({ accent: look.accent, material: spec.world }, dark)}
            className={"inline-flex h-16 items-center font-sans text-body" + resetRadii}
          >
            <motion.span
              key={index}
              className="inline-flex"
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={enter}
            >
              <MaterialProvider material={spec.world}>
                <spec.Render />
              </MaterialProvider>
            </motion.span>
          </span>
        </span>
        <span>has a world view.</span>
      </h1>

      <div className="grid gap-3">
        {/* Every caption sits in one stacked cell, as tall as the longest, so the controls beside it never move. */}
        <div className="grid max-w-[54ch] text-body text-fg-muted" aria-live={paused || reduced ? "polite" : "off"}>
          {LINEUP.map((item, i) => (
            <p key={i} aria-hidden={i !== index} className={"[grid-area:1/1]" + (i === index ? "" : " invisible")}>
              <span className="font-title text-fg">{item.part}</span>, in {worldOf(item.world).name} · {worldOf(item.world).tagline}
            </p>
          ))}
        </div>
        <div className="flex items-center gap-5">
          {reduced ? (
            <button type="button" onClick={next} className={WORLD_TAB + " text-fg-muted hover:text-fg"}>Next part</button>
          ) : (
            <button type="button" aria-pressed={paused} onClick={() => setPaused((v) => !v)} className={WORLD_TAB + " text-fg-muted hover:text-fg"}>
              {paused ? "Play" : "Pause"}
            </button>
          )}
          <a href={routeHref(world.id)} className={OPEN_LINK}>
            <span>Open {world.name}</span>
            <ArrowRightIcon aria-hidden="true" />
          </a>
        </div>
      </div>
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
