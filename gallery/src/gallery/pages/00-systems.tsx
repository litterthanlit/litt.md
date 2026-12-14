/**
 * The landing page (matterui.dev/systems/, /): "Every [part] has a world view." on a screen of its own, then nine parts
 * in motion cut from world to world (MotionGrid), then the eight world cover cards. Depth's studies wall lives on /depth, not here.
 *
 * - The slot in the headline holds a real part from a real world and rotates through LINEUP over and over. It holds
 *   still under a hand or focus, behind the Pause button, off screen or in a hidden tab (R4, WCAG 2.2.2), and never
 *   rotates under reduced motion, where "Next part" steps it by hand.
 * - The page runs the whole width with no sidebar (meta.wall).
 */
import { Suspense, use, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { MaterialProvider, useMotionDial } from "@/motion";
import { GROW, useDealMotion, type Timing } from "@/motion/deal";
import { Button } from "@/components/button";
import { Checkbox, Radio, RadioGroup } from "@/components/checkbox";
import { Input, TextField } from "@/components/input";
import { Segmented } from "@/components/segmented";
import { SelectField } from "@/components/select";
import { Slider } from "@/components/slider";
import { Switch } from "@/components/switch";
import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTrigger } from "@/components/tabs";
import { ArrowRightIcon } from "@/components/icons";
import type { PageMeta } from "../kit";
import { useCustomize, useDark } from "../customize-state";
import { lookAttributes, MATERIALS, type Material, type MaterialInfo } from "../look";
import { canonical, routeHref } from "../route";
import { scenesOf } from "../systems";

export const meta: PageMeta = {
  id: "systems",
  title: "Every part has a world view",
  lede: "Six design systems over the same React components. The part in the headline is real: try it.",
  order: 0,
  wall: true,
  summary:
    "Press, Depth, Device, Plain, Rack, Heat and Quiet, each a design system of its own: its material, its type, its light and its motion, over the same components. Open one to see it at work and install it.",
  tiers: ["instant"],
};

/* The slot's lineup: one compact part per world, each the one that world is known by, so every part reads as a single
   object on a line of display type. Plain's is a field with a word in it: "Every page has a world view." */
type Specimen = { world: Material; part: string; Render: () => ReactNode };
const LINEUP: readonly Specimen[] = [
  { world: "calm", part: "Button", Render: () => <Button size="lg" variant="primary">Merge</Button> },
  { world: "flat", part: "Switch", Render: () => <Switch label={<span className="sr-only">Sample switch</span>} defaultChecked /> },
  { world: "press", part: "Button", Render: () => <Button size="lg" variant="primary">Deploy</Button> },
  { world: "plain", part: "Input", Render: () => <Input size="lg" aria-label="Sample field" defaultValue="page" className="w-[4.5ch]! text-display!" /> },
  { world: "device", part: "Button", Render: () => <Button size="lg">Record</Button> },
  {
    world: "rack",
    part: "Segmented",
    Render: () => (
      <Segmented legend="Sample view" showLegend={false} defaultValue="clip" options={[{ value: "clip", label: "Clip" }, { value: "scene", label: "Scene" }]} />
    ),
  },
  { world: "heat", part: "Button", Render: () => <Button size="lg" variant="primary">Order</Button> },
];
const worldOf = (id: Material) => MATERIALS.find((m) => m.id === id)!;
const STEP_MS = 2400;

const WORLD_TAB =
  "matter-target relative inline-flex items-center rounded-control text-small font-title select-none cursor-pointer " +
  "[-webkit-tap-highlight-color:transparent] transition-colors duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/* The hero's foot: its words take the foot's colour, faint at rest. */
const FOOT_LINK =
  "matter-target relative inline-flex items-center rounded-control font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "underline decoration-transparent underline-offset-4 transition-colors duration-(--dur-instant) ease-matter hover:text-fg hover:decoration-line " +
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

/**
 * A rotation through `length` steps, one every `stepMs`, over and over. It stops for any reason a person could have:
 * a hand or focus on the thing (spread `hold` on it), the Pause button (`paused`), the thing off screen or in a hidden
 * tab, and reduced motion, under which it never runs. `ref` goes on the element whose visibility counts.
 */
function useCycle<E extends HTMLElement>(length: number, stepMs: number) {
  const { reduced } = useMotionDial();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [away, setAway] = useState(false);
  const ref = useRef<E>(null);

  useEffect(() => {
    if (reduced || paused || held || away) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % length), stepMs);
    return () => window.clearTimeout(id);
  }, [reduced, paused, held, away, index, length, stepMs]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let offscreen = false;
    const sync = () => setAway(offscreen || document.hidden);
    const io = new IntersectionObserver(([e]) => { offscreen = !e!.isIntersecting; sync(); });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, []);

  const hold = {
    onPointerEnter: () => setHeld(true),
    onPointerLeave: () => setHeld(false),
    onFocus: () => setHeld(true),
    onBlur: (e: FocusEvent<HTMLElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false); },
  };
  return { ref, index, setIndex, next: () => setIndex((i) => (i + 1) % length), paused, setPaused, held, hold, reduced, away };
}

function Hero() {
  const { ref: stage, index, next, paused, setPaused, hold, reduced } = useCycle<HTMLSpanElement>(LINEUP.length, STEP_MS);
  const spec = LINEUP[index]!;
  const world = worldOf(spec.world);

  /* The part that leaves stays drawn over the slot until its own world has taken it away; the one that comes is
     drawn at once and arrives in its own world's way (Arrive). */
  const [leaving, setLeaving] = useState<{ at: number; key: number } | null>(null);
  const [shown, setShown] = useState({ at: index, swaps: 0 });
  if (shown.at !== index) {
    setShown({ at: index, swaps: shown.swaps + 1 });
    setLeaving({ at: shown.at, key: shown.swaps + 1 });
  }

  return (
    <header data-arrive="head" className="mx-auto grid min-h-[calc(100svh-5rem)] w-full max-w-184 grid-rows-[1fr_auto] gap-8 pb-6">
      <h1 id="page-systems" tabIndex={-1} aria-label="Every part has a world view." className="grid gap-2 self-center text-display text-fg outline-none">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <span>Every</span>
          {/* One height, so the line under it never moves. A hand on the part holds the rotation until it lets go. */}
          <span ref={stage} {...hold} className="relative inline-flex h-16 items-center">
            {leaving && (
              <Specimen key={`out-${leaving.key}`} spec={LINEUP[leaving.at]!} phase="out" onDone={() => setLeaving(null)} className="absolute top-1/2 left-0 -translate-y-1/2" />
            )}
            <Specimen key={`in-${index}`} spec={spec} phase={reduced ? "rest" : "in"} />
          </span>
        </span>
        <span>has a world view.</span>
      </h1>

      {/* The foot: faint by colour (R12: --fg-subtle, never opacity), and full again under a hand or focus. */}
      <div className="grid gap-3 text-small text-fg-subtle transition-colors duration-(--dur-instant) ease-matter focus-within:text-fg-muted hover:text-fg-muted">
        {/* Every caption sits in one stacked cell, as tall as the longest, so the controls under it never move. */}
        <div className="grid max-w-[60ch]" aria-live={paused || reduced ? "polite" : "off"}>
          {LINEUP.map((item, i) => (
            <p key={i} aria-hidden={i !== index} className={"[grid-area:1/1]" + (i === index ? "" : " invisible")}>
              <span className="font-title">{item.part}</span>, in {worldOf(item.world).name} · {worldOf(item.world).tagline}
            </p>
          ))}
        </div>
        <div className="flex items-center gap-5">
          {reduced ? (
            <button type="button" onClick={next} className={FOOT_LINK}>Next part</button>
          ) : (
            <button type="button" aria-pressed={paused} onClick={() => setPaused((v) => !v)} className={FOOT_LINK}>
              {paused ? "Play" : "Pause"}
            </button>
          )}
          <a href={routeHref(world.id)} className={FOOT_LINK + " gap-1"}>
            <span>Open {world.name}</span>
            <ArrowRightIcon aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}

/** One part in the slot, drawn in its own world, arriving or leaving in that world's way. */
function Specimen({ spec, phase, onDone, className = "" }: { spec: Specimen; phase: Phase; onDone?: () => void; className?: string }) {
  const { look } = useCustomize();
  const dark = useDark();
  return (
    <span
      {...lookAttributes({ accent: look.accent, material: spec.world }, dark)}
      aria-hidden={phase === "out" || undefined}
      inert={phase === "out"}
      className={"inline-flex font-sans text-body" + radiiOf(spec.world) + (className ? " " + className : "")}
    >
      <MaterialProvider material={spec.world}>
        <Arrive phase={phase} onDone={onDone}>
          <spec.Render />
        </Arrive>
      </MaterialProvider>
    </span>
  );
}

type Phase = "in" | "out" | "rest";

/**
 * Moves its child in or out the way the world it sits in moves things (motion/deal.ts, "Each material moves its own
 * way"), on that world's own tokens through useDealMotion:
 *   Depth    grows out of the line from GROW and goes back into it.
 *   Press   has weight: settles from half of --travel above on the expressive spring, and sinks away on the exit.
 *   Device  switches on in place in three steps on the instant tier, like segments lighting, and off the same way.
 *   Plain   nothing moves: it is there, and then it is gone.
 *   Rack    cuts in on the beat and stops at once, quicker than it came.
 *   Heat    whips in from the left over --travel on the responsive spring, and leaves to the right, quicker.
 * Web Animations of transform and opacity only, so the swap keeps its frames.
 */
function Arrive({ phase, onDone, children }: { phase: Phase; onDone?: () => void; children: ReactNode }) {
  const m = useDealMotion();
  const el = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const node = el.current;
    if (!node || phase === "rest") return;
    const t = m.travel;
    const inn = phase === "in";
    const plan: Record<Material, [Keyframe[], Timing][]> = {
      flat: [[[{ transform: `scale(${GROW})` }, { transform: "none" }], inn ? m.spring : m.exit], [[{ opacity: 0 }, { opacity: 1 }], inn ? m.appear : m.exit]],
      press: [[[{ transform: `translateY(${-t / 2}px)` }, { transform: "none" }], inn ? m.spring : m.exit], [[{ opacity: 0 }, { opacity: 1 }], inn ? m.appear : m.exit]],
      device: [[[{ opacity: 0 }, { opacity: 1 }], { duration: m.appear.duration, easing: "steps(3, end)" }]],
      plain: [],
      rack: inn ? [] : [[[{ opacity: 0 }, { opacity: 1 }], m.stop]],
      heat: [[[{ transform: `translateX(${inn ? -t : t}px)` }, { transform: "none" }], inn ? m.settle : m.exit], [[{ opacity: 0 }, { opacity: 1 }], inn ? m.appear : m.exit]],
      quiet: [[[{ transform: `scale(${GROW})` }, { transform: "none" }], inn ? m.spring : m.exit], [[{ opacity: 0 }, { opacity: 1 }], inn ? m.appear : m.exit]],
      calm: [[[{ transform: `scale(${GROW})` }, { transform: "none" }], inn ? m.spring : m.exit], [[{ opacity: 0 }, { opacity: 1 }], inn ? m.appear : m.exit]],
    };
    const runs = plan[m.material].map(([frames, timing]) =>
      node.animate(inn ? frames : [...frames].reverse(), { ...timing, fill: "both" }),
    );
    if (!inn) {
      if (!runs.length) onDone?.();
      else void Promise.all(runs.map((a) => a.finished)).then(() => onDone?.(), () => {});
    }
    return () => runs.forEach((a) => a.cancel());
    // A part arrives or leaves once, when it mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span ref={el} className="inline-flex origin-left">
      {children}
    </span>
  );
}

/* Press and Device take the gallery's own radii here, as the cover cards do. */
const radiiOf = (id: Material) => (id === "press" || id === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "");

/**
 * A part's own little script: it steps through `steps`, one every `ms`, while `running`. The first time a hand sets a
 * value the script stops for good (R4: the hand always wins) and the part is simply the hand's.
 */
function useScript<T>(steps: readonly T[], ms: number, running: boolean) {
  const [at, setAt] = useState(0);
  const [own, setOwn] = useState<{ value: T } | null>(null);
  useEffect(() => {
    if (!running || own) return;
    const id = window.setTimeout(() => setAt((i) => (i + 1) % steps.length), ms);
    return () => window.clearTimeout(id);
  }, [running, own, at, steps.length, ms]);
  return [own ? own.value : steps[at]!, (value: T) => setOwn({ value })] as const;
}

const TYPED = "checkout-fixer";
const TYPING: readonly string[] = [
  ...Array<string>(10).fill(TYPED),
  ...Array.from({ length: TYPED.length + 1 }, (_, n) => TYPED.slice(0, n)),
];

/** One figure: its label over it, in the world's figure type. */
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <p className="grid justify-items-center gap-1 text-center">
      <span className="text-small text-fg-muted">{label}</span>
      <span className="text-figure text-fg tabular-nums">{value}</span>
    </p>
  );
}

/* The nine parts, each with the script it plays at rest. Every one is a part each world draws in its own body, except
   Slider, which Plain draws with Press's body in Plain's tokens. */
function useDemos(run: boolean) {
  const [on, setOn] = useScript([true, false], 1400, run);
  const [range, setRange] = useScript(["day", "week", "month"], 1200, run);
  const [tab, setTab] = useScript(["overview", "runs", "budget"], 1700, run);
  const [done, setDone] = useScript([0, 1, 2, 3, 3], 900, run);
  const [deploy, setDeploy] = useScript(["idle", "busy", "busy", "done", "idle"] as const, 900, run);
  const [typed, setTyped] = useScript(TYPING, 110, run);
  const [level, setLevel] = useScript([24, 64, 88, 48], 1300, run);
  const [model, setModel] = useScript(["fast", "smart", "max"], 1500, run);
  const [region, setRegion] = useScript(["fra1", "iad1", "sfo1"], 1600, run);
  const tasks = ["Read the failing test", "Patch retry", "Run the suite"];

  return [
    { name: "Switch", node: <Switch label="Retry on failure" checked={on} onCheckedChange={setOn} /> },
    {
      name: "Segmented",
      node: (
        <Segmented
          legend="Range"
          showLegend={false}
          value={range}
          onValueChange={setRange}
          options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]}
        />
      ),
    },
    {
      name: "Tabs",
      node: (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList aria-label="Spend">
            <TabsTrigger value="overview">Today</TabsTrigger>
            <TabsTrigger value="runs">Runs</TabsTrigger>
            <TabsTrigger value="budget">Budget</TabsTrigger>
          </TabsList>
          <TabsPanels className="pt-4">
            <TabsPanel value="overview" tabIndex={-1}><Figure label="Spent today" value="$4.38" /></TabsPanel>
            <TabsPanel value="runs" tabIndex={-1}><Figure label="Runs today" value="12" /></TabsPanel>
            <TabsPanel value="budget" tabIndex={-1}><Figure label="Daily budget" value="$20" /></TabsPanel>
          </TabsPanels>
        </Tabs>
      ),
    },
    {
      name: "Checkbox",
      node: (
        <div className="grid gap-1">
          {tasks.map((t, i) => (
            <Checkbox key={t} label={t} checked={done > i} onChange={(e) => setDone(e.currentTarget.checked ? i + 1 : i)} />
          ))}
        </div>
      ),
    },
    {
      name: "Button",
      node: (
        <Button variant="primary" loading={run && deploy === "busy"} onClick={() => setDeploy("done")}>
          {deploy === "done" ? "Deployed" : "Deploy"}
        </Button>
      ),
    },
    { name: "Input", node: <TextField label="Agent" value={typed} onChange={(e) => setTyped(e.currentTarget.value)} className="w-56 max-w-full" /> },
    { name: "Slider", node: <Slider label="Effort" value={level} onValueChange={setLevel} showValue className="w-56 max-w-full" /> },
    {
      name: "Radio",
      node: (
        <RadioGroup legend="Model" value={model} onValueChange={setModel}>
          <Radio label="Fast" value="fast" />
          <Radio label="Smart" value="smart" />
          <Radio label="Max" value="max" />
        </RadioGroup>
      ),
    },
    {
      name: "Select",
      node: (
        <SelectField
          label="Region"
          value={region}
          onValueChange={setRegion}
          options={[{ value: "fra1", label: "Frankfurt" }, { value: "iad1", label: "Washington" }, { value: "sfo1", label: "San Francisco" }]}
          className="w-56 max-w-full"
        />
      ),
    },
  ];
}

/* The grid's order: the hero's, so a reader meets the worlds in the same order twice. A world holds for 4s, long
   enough for every part to play a step or two in it. */
const GRID_ORDER: readonly Material[] = ["calm", "flat", "press", "plain", "device", "rack", "heat"];
const GRID_STEP_MS = 4000;

/**
 * Nine parts in motion, three by three, after bencho.dev: each tile holds one part playing its own script, and the
 * whole grid cuts from world to world. The parts keep their state across a cut (the scripts live above the
 * MaterialProvider), so the motion carries on and only the skin changes. Tiles are a shared minimum height, so a cut never
 * moves the page. A hand on a tile holds the cut; setting a part stops its script. Off screen, in a hidden tab and
 * under reduced motion nothing plays. One cut per 4s is far under three flashes a second (WCAG 2.3.1).
 */
function MotionGrid() {
  const { look } = useCustomize();
  const dark = useDark();
  const { ref, index, setIndex, paused, setPaused, held, hold, reduced, away } = useCycle<HTMLElement>(GRID_ORDER.length, GRID_STEP_MS);
  const id = GRID_ORDER[index]!;
  const world = worldOf(id);
  // Depth has no Slider page. Use the gallery's canonical destination for each Depth part.
  const hrefOf = (name: string) => {
    const page = name === "Radio" ? "checkbox" : name.toLowerCase();
    return routeHref(id === "flat" ? canonical(page) : `${id}/${page}`);
  };
  const demos = useDemos(!reduced && !away && !paused && !held);

  const tile = id === "flat" ? "bg-well" : "bg-surface-1 outline outline-line -outline-offset-1";

  return (
    <section aria-labelledby="systems-grid" ref={ref} className="mx-auto grid w-full max-w-310 gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
        <h2 id="systems-grid" className="text-h2 text-fg">
          Nine parts, <span className="text-fg-muted">in {world.name}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div role="group" aria-label="Show the parts in" className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {GRID_ORDER.map((w, i) => (
              <button
                key={w}
                type="button"
                aria-pressed={i === index}
                onClick={() => { setIndex(i); setPaused(true); }}
                className={WORLD_TAB + (i === index ? " text-fg underline decoration-fg underline-offset-4" : " text-fg-muted hover:text-fg")}
              >
                {worldOf(w).name}
              </button>
            ))}
          </div>
          {!reduced && (
            <button type="button" aria-pressed={paused} onClick={() => setPaused((v) => !v)} className={WORLD_TAB + " text-fg-muted hover:text-fg"}>
              {paused ? "Play" : "Pause"}
            </button>
          )}
        </div>
      </div>

      {/* The band is the world: its ground, type and radii come from lookAttributes, so a cut takes all of it. Quiet Flat's
          band has no margin, so its cards' corners meet the band's. */}
      <div {...hold} {...lookAttributes({ accent: look.accent, material: id }, dark)} className={(id === "calm" ? "" : "-mx-3 p-3 ") + "rounded-surface font-sans text-fg" + (id === "flat" ? "" : " bg-canvas") + radiiOf(id)}>
        <MaterialProvider material={id}>
          <ul aria-label={`Parts in ${world.name}`} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {demos.map((d) => (
              <li key={d.name} className={"grid min-w-0 grid-rows-[1fr_auto] rounded-surface p-4 " + tile}>
                <div className="grid min-h-44 min-w-0 place-items-center [&>*]:min-w-0">{d.node}</div>
                <a
                  href={hrefOf(d.name)}
                  className={FOOT_LINK + " h-6 justify-self-start gap-1 text-small text-fg-muted hover:text-fg"}
                >
                  {d.name}
                  <ArrowRightIcon aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </MaterialProvider>
      </div>
    </section>
  );
}

export default function SystemsPage() {
  return (
    <article aria-labelledby="page-systems" className="grid w-full gap-10 pb-24">
      <Hero />
      <MotionGrid />
      <section aria-labelledby="systems-worlds" className="mx-auto grid w-full max-w-184 gap-8 pt-6">
        <h2 id="systems-worlds" className="text-h2 text-fg">
          Eight worlds, one set of parts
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
