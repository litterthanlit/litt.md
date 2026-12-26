/**
 * A part's page is one layout in every world: its name and one sentence, the live part, Install, when to use it and
 * when not, props, then the rest one link away (jump-row.tsx). The lead stage holds the knobs where a page has a TryIt, or a Try it button that opens them (Button); Variants sit under it, closed.
 * A page's stage or tile can draw a different demo per world (`byWorld` on Stage, `tileByWorld` on Page): the same
 * component and contract props in the world's words; a world without one draws the shared demo.
 * Text spacing follows foundations.md (Type, Text spacing).
 */
import { Children, cloneElement, createContext, Fragment, isValidElement, lazy, Suspense, useContext, useEffect, useId, useState, type MouseEvent, type ReactElement, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { DeviceProvider, StillMotion, useFun, useMaterial, useMotionDial, type Tier } from "@/motion";
import { Button } from "@/components/button";
import { Framed } from "@/components/framed";
import { ChevronDownIcon, ExpandIcon, SparkleIcon, StatusDot } from "@/components/icons";
import type { Material } from "./look";
import { routeHref, takeAddress } from "./route";
import { UsedIn } from "./used-in";
import { isScreen } from "./sections";
import { Segmented } from "@/components/segmented";
import "./part-doc.css";
import { JumpRow } from "./jump-row";

/** The names list's groups, in the order they appear. */
/** Blocks come last: the screens and blocks built from the components in the groups above them (sections.ts). */
/** Worlds first: the materials as pages you arrive on (proposals/worlds.md). The nav and the menu draw that group as the way in, not as a group of components. */
/* Finer groups, about four to eleven parts each, after design.how's systems (Nick, 2026-11-15): a person chooses a
   group, then a part, instead of passing ninety in a row. */
export const PAGE_GROUPS = ["Worlds", "Actions", "Inputs", "Selection", "Tools", "Overlays", "Navigation", "Layout", "Feedback", "Data", "Charts", "Agents", "Commerce", "Blocks"] as const;
export type PageGroup = (typeof PAGE_GROUPS)[number];

/**
 * How a component is used, for the overview's filter: what a person does to it, or Watch for what moves on its own.
 * A page lists the ones its component answers to; a static piece (a tag, a stat) lists none and shows under All.
 */
export const VERBS = ["press", "type", "select", "drag", "hover", "open", "watch"] as const;
export type Verb = (typeof VERBS)[number];

export type PageMeta = {
  /** URL hash and nav id: letters, digits and dashes only. */
  id: string;
  title: string;
  /**
   * One short line under the title, set in the grey beside it as one sentence: what the
   * component is, in plain words. The page shows it; the summary is for the docs, the
   * agents and the About section under the demos.
   */
  lede: string;
  /**
   * The lede in a world's own words, by world: what the part is in that world's body, where the shared line names
   * another world's material (plans/audits/heat-fixes.md, Track B). The player's Home and Details read it through
   * `lineIn`; a world without one reads `lede`. The generators read only `lede`.
   */
  ledeByWorld?: Partial<Record<Material, string>>;
  /** Sidebar order. 0 is the overview. */
  order: number;
  /** The group in the names list. Overview and Playground have none. */
  group?: PageGroup;
  /** What a person does with the component, for the overview's filter. Leave it out for a static piece. */
  verbs?: Verb[];
  /** One sentence: what the component is and what its motion does. */
  summary: string;
  /** The summary in a world's own words, by world, as `ledeByWorld` is for the lede: About on a part's page reads it through `lineIn`. */
  summaryByWorld?: Partial<Record<Material, string>>;
  /**
   * What fun mode changes here, as something to try: "Throw the thumb: it coasts to the end and confirms." Set it on
   * every page whose component moves differently in fun mode. With fun mode on, the gallery leads with these pages:
   * a Fun group at the top of the nav, a Fun filter first on the overview, and this line under the page's title.
   */
  fun?: string;
  tiers: Tier[];
  /**
   * The registry block this page shows: the name of a file in src/blocks, which is also this page's id. The header
   * then offers the block's install command and its source, and a Code tab whose demo imports it shows the block too.
   */
  block?: string;
  /**
   * The page runs the whole width with nothing beside it, because it is its own way in: the overview, whose tiles are the
   * components and link to their pages. It links the site's own pages (the ones with no group) itself.
   */
  wall?: boolean;
  /**
   * The page is a world: the material it shows (proposals/worlds.md). Its id is the material's id, its group is Worlds,
   * and it runs the whole width (wall) with the hero block live under the name. Opening it sets the gallery's material.
   */
  world?: Material;
  /**
   * The worlds this part belongs to (proposals/worlds.md, Depth, decision 12). Leave it out for a part that makes sense
   * in every world, which is nearly all of them. A world-only part names its worlds (`["device"]`): the wall, the
   * names list, the phone menu and the other world pages hide it, and its world page lists it under Only here. A shared
   * part never forks per world; a world goes deeper by parts and abilities that exist in it alone.
   */
  worlds?: Material[];
  /**
   * The mechanism, one paragraph in the studies' voice (proposals/worlds.md, unit 2): what the hand does, what springs
   * on which tier, what each material changes, what reduced motion does. The page shows it under Anatomy, and
   * gen-llms.mjs ships it to agents. Set it with `study`.
   */
  mechanism?: string;
  /** How it moves in a world's own body, by world, as `ledeByWorld` is for the lede: a study's How it moves reads it through `lineIn`. */
  movesByWorld?: Partial<Record<Material, string>>;
  /**
   * The page may override the locked tokens with the motion dial. Every page
   * leaves this off except the Playground; the dial's CSS variables exist only
   * while a page with `tune` is open.
   */
  tune?: boolean;
};

/** The R1 states, in the order every States row shows them. */
export const STATES = ["default", "hover", "pressed", "focus", "disabled", "empty", "loading", "error"] as const;
export type StateName = (typeof STATES)[number];

/**
 * A study (proposals/worlds.md, unit 2): what makes a component page read like one of Nick's studies. Anatomy, the
 * part at rest with callouts naming its parts; States, every R1 state it has in one row; the mechanism (meta.mechanism)
 * in a paragraph; Replay, which runs the mechanism; Source, the registry file inline with its version; and Under each
 * material, the same object under Press, Flat and Device. All of it is page data, and the kit draws it (study.tsx), so
 * nothing in src/components changes for a study. <Page study={study}>.
 */
export type PageStudy = {
  /**
   * The part at rest, one object, as `tile` is: still, deterministic, at real size, and no accent fill unless it is the
   * page's one (R6). It is drawn for Anatomy and once per material, so it must render the same each time.
   */
  object: ReactNode;
  /**
   * The anatomy callouts, in reading order: a part's name and a CSS selector the kit resolves inside the object's box
   * (the first match). Name the parts Matter UI names: the tray, the block, the cap, the slot, the words, the line.
   */
  parts: { name: string; selector: string }[];
  /**
   * The callouts in a world's own words, by world, as `ledeByWorld` is for the lede: name the parts of the body that
   * world draws (Device's key and well, not Press's block and tray). Anatomy reads them through `partsIn`; a world
   * without its own reads `parts`.
   */
  partsByWorld?: Partial<Record<Material, { name: string; selector: string }[]>>;
  /**
   * The part in each R1 state it has, by name; the kit lays them out in STATES order and leaves out the rest. Each is
   * a still rendering through a prop the component has (disabled, loading, error, an empty value); a state the
   * component can only reach under a pointer (hover, pressed) is left out rather than faked.
   */
  states: Partial<Record<StateName, ReactNode>>;
  /**
   * Replay: until the first press the stage holds `object` at rest (nothing moves on its own, R4). Each press mounts
   * `run(n)` afresh (n from 1), and what mounts plays the mechanism from its start and ends at its end state; under
   * reduced motion it mounts at the end state. The caption says what to watch.
   */
  replay?: { label: string; caption: string; run: (n: number) => ReactNode };
  /**
   * The study in a world's own demo, as a Stage's `byWorld` is: the same part with the same contract props, in the
   * copy that world's audience ships (Device's recorder: "Export take", not "View work"). Whatever a world leaves out
   * is the shared study's, so `parts` stays shared while the object's markup does.
   */
  byWorld?: Partial<Record<Material, Partial<Pick<PageStudy, "object" | "parts" | "states" | "replay">>>>;
};

/**
 * What a component page says about its component, under the stages. <Page docs={docs}>
 * renders it as Use when and Skip when, Usage, Props, Keyboard and Accessibility, and
 * builds the Copy prompt text from it. Write plain words, short sentences, and say why.
 * The props tables are not written here: scripts/gen-docs.mjs reads them from the
 * component source (types, defaults and the JSDoc on each prop).
 */
export type PageDocs = {
  /** Stems of files in src/components, in order: ["button"]. The first one is the Source link. */
  components: string[];
  /** Exports to document, in order. Default: every exported component and hook in those files. */
  exports?: string[];
  /** A short snippet someone can paste. Leave the import line out and it is added for the exports the snippet uses. */
  usage: string;
  /** "Use when" bullets. */
  use: string[];
  /** "Skip when" bullets. Name the alternative where there is one. */
  skip: string[];
  /** Each row is the keys (any one of them does it) and what happens. Optional. */
  keyboard?: [keys: string[], does: string][];
  /** What the component guarantees, and what the caller must still do. */
  a11y: string[];
  /**
   * Use when, Skip when and Accessibility in a world's own words, by world, as `ledeByWorld` is for the lede: each
   * replaces that world's whole list. The page reads them through `listIn`; the Copy prompt and the generators read
   * only the shared lists.
   */
  useByWorld?: Partial<Record<Material, string[]>>;
  skipByWorld?: Partial<Record<Material, string[]>>;
  a11yByWorld?: Partial<Record<Material, string[]>>;
  /** The Keyboard rows in a world's own words, for a body whose parts go by other names. Read through `keyboardIn`. */
  keyboardByWorld?: Partial<Record<Material, PageDocs["keyboard"]>>;
};

/**
 * The world a page is drawn in: set by a world's site (world-site.tsx) around everything under #<world>, so a page at
 * #device/gauge, and its tile in Device's gallery view and player, read "device". Null on the gallery's own pages (the
 * overview's wall), which draw the shared demos.
 */
export const WorldContext = createContext<Material | null>(null);

/**
 * A page's line in a world: its lede, its summary, or How it moves (`mechanism`), in that world's own words where meta
 * gives them (`ledeByWorld`, `summaryByWorld`, `movesByWorld`), and the shared line where it does not or where there is
 * no world.
 */
type Lines = Pick<PageMeta, "lede" | "ledeByWorld" | "summary" | "summaryByWorld" | "mechanism" | "movesByWorld">;
export function lineIn(meta: Lines, line: "lede" | "summary", world: Material | null): string;
export function lineIn(meta: Lines, line: "moves", world: Material | null): string | undefined;
export function lineIn(meta: Lines, line: "lede" | "summary" | "moves", world: Material | null): string | undefined {
  if (line === "lede") return inWorld(meta.ledeByWorld, world) || meta.lede;
  if (line === "summary") return inWorld(meta.summaryByWorld, world) || meta.summary;
  return inWorld(meta.movesByWorld, world) || meta.mechanism;
}

/* A world's own words, or Depth's for Quiet and Matte, which draw Depth's body where they have none (byWorld). */
function inWorld<T>(byWorld: Partial<Record<Material, T>> | undefined, world: Material | null): T | undefined {
  if (!world || !byWorld) return undefined;
  return byWorld[world] ?? (world === "matte" ? byWorld.flat : undefined);
}

/** A page's docs list in a world (Use when, Skip when, Accessibility), as `lineIn` is for a line: the world's own list, or the shared one. */
type Lists = Pick<PageDocs, "use" | "skip" | "a11y" | "useByWorld" | "skipByWorld" | "a11yByWorld">;
export function listIn(docs: Lists, list: "use" | "skip" | "a11y", world: Material | null): string[] {
  return inWorld(docs[`${list}ByWorld`], world) || docs[list];
}

/** A page's Keyboard rows in a world, as `listIn` is for a list. */
export function keyboardIn(docs: Pick<PageDocs, "keyboard" | "keyboardByWorld">, world: Material | null): PageDocs["keyboard"] {
  return inWorld(docs.keyboardByWorld, world) || docs.keyboard;
}

/** A study's Anatomy callouts in a world, as `lineIn` is for a line: the world's own (`partsByWorld`), or the shared ones. */
export function partsIn(study: Pick<PageStudy, "parts" | "partsByWorld">, world: Material | null): PageStudy["parts"] {
  return inWorld(study.partsByWorld, world) || study.parts;
}

/**
 * Device's plate (plans/024, phase 2): under Device a stage and a wall tile are a part's plate, not a dark screen and
 * not a flat well. The plate's gradient and its lit edge (--plate-face, --plate-edge), its grain behind what stands on it
 * (--plate-grain) and its em corner (--radius-plate, R9's exception), marked `data-part="plate"` for test:materials.
 */
export const DEVICE_PLATE =
  "matter-grain isolate after:-z-10 [--grain-opacity:var(--plate-grain)] in-[[data-material=device]]:rounded-plate [background:var(--plate-face)] shadow-(--plate-edge)";

/**
 * The ground a part is shown on, one for the home page's tiles and a part's own page, so the box you press at home is
 * the box that opens. Each world's fill is in app.css (.stage-ground).
 */
export const stageGround = (world: Material | null) => (world === "device" ? DEVICE_PLATE : "rounded-surface stage-ground");

/**
 * A stage's demo in one world (Stage's `byWorld`): the same component with the same contract props, in the world's own
 * words. `title` and `caption` replace the stage's where the demo says something else, and `code` names its function
 * in the page file for the Code view, as Stage's `code` does. Whatever is left out is the shared stage's.
 */
export type WorldDemo = { demo: ReactNode; title?: string; caption?: ReactNode; code?: string };

/** A stage's props with its world's demo laid over them, or as they are in a world without one. */
function inWorldOf(props: StageProps, world: Material | null): StageProps {
  const alt = world ? props.byWorld?.[world] : undefined;
  if (!alt) return props;
  return { ...props, children: alt.demo, title: alt.title ?? props.title, caption: alt.caption ?? props.caption, code: alt.code ?? props.code };
}

/* The docs layer loads only for pages that pass `docs`: it carries the generated docs
   data, the highlighter and the prompt builder, which no other page needs. */
const loadDocs = () => import("./docs/page-docs");
const DocsActions = lazy(() => loadDocs().then((m) => ({ default: m.DocsActions })));
const DocsSections = lazy(() => loadDocs().then((m) => ({ default: m.DocsSections })));
/* A block page's actions need no docs data, so they are a small chunk of their own. */
const BlockActions = lazy(() => import("./docs/block-actions"));
/* The study layer loads only for pages that pass `study`: the callouts, the source and the material frames. */
const StudySections = lazy(() => import("./study").then((m) => ({ default: m.StudySections })));

/**
 * True, a page draws only its first
 * stage's demo, with no title, caption or docs, so every page has a preview without a line of its own. The overview's
 * wall sets "tile": a page that has a `tile` draws that instead, and any other page its first demo. The overview's
 * mosaic (mosaic.tsx) sets "mosaic": the page draws every stage as a piece, its demo and its title, and nothing else.
 */
export const PreviewContext = createContext<boolean | "tile" | "mosaic">(false);

/**
 * The first <Stage>'s demo among a page's children, for preview mode. It looks through fragments and through any
 * wrapper (a page may wrap its stages in a <Toaster>), and keeps the wrapper around the demo, because the demo may
 * need what it provides. Null when the page has no stage.
 */
function firstDemo(children: ReactNode, world: Material | null): ReactNode | null {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === Stage) return inWorldOf((child as ReactElement<StageProps>).props, world).children;
    if (child.props.children === undefined) continue;
    const found = firstDemo(child.props.children, world);
    if (found === null) continue;
    return child.type === Fragment ? found : cloneElement(child, undefined, found);
  }
  return null;
}

/**
 * Only the <Stage>s among a page's children, for the mosaic. It looks through fragments and wrappers as firstDemo
 * does, and keeps each wrapper (a Toaster) around the stages it holds.
 */
function onlyStages(children: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === Stage) {
      out.push(child);
      continue;
    }
    if (child.props.children === undefined) continue;
    const inner = onlyStages(child.props.children);
    if (!inner.length) continue;
    out.push(child.type === Fragment ? inner : cloneElement(child, undefined, ...inner));
  }
  return out;
}

/**
 * What the viewer (viewer.tsx) reads off a page to offer Customize, Code and Install: the page's docs, and
 * the props of its <TryIt>, which is where a page declares its controls. No second place to declare them.
 */
export type Inspected = { docs?: PageDocs; tryIt?: import("./docs/try-it").TryItProps };
/** Set by the viewer around the tile it draws: a page under it reports what it declares once, as it mounts. */
export const InspectContext = createContext<((found: Inspected) => void) | null>(null);

/** The props of the first <TryIt> among a page's children, through fragments and wrappers as firstDemo looks. */
function findTryIt(children: ReactNode): Inspected["tryIt"] {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === TryIt) return child.props as Inspected["tryIt"];
    if (child.props.children === undefined) continue;
    const found = findTryIt(child.props.children);
    if (found) return found;
  }
  return undefined;
}

/** Which page a Stage sits in, so its Code tab can find the page file. */
const PageIdContext = createContext<string | null>(null);

/**
 * Variants: whether it is open, the id each slot's region takes, and how many slots and
 * stages the page has. The lead stage (slot 0) draws the button; later stages start hidden. `tryIt` is set on a page
 * whose own demo leads with the knobs one press away (TryIt's `lead` is "button"): the lead draws its button, and its panel opens right under the lead.
 */
type VariantsState = {
  open: boolean;
  toggle: () => void;
  idOf: (slot: number) => string;
  slots: number;
  stages: number;
  tryIt?: { id: string; open: boolean; toggle: () => void; props: import("./docs/try-it").TryItProps };
};
const VariantsContext = createContext<VariantsState | null>(null);

/** Internal: where a Stage sits on its page, set by Page (withSlots). 0 is the lead. */
type Slotted = { slot?: number };
type SlotCount = { slot: number; stages: number; knobs?: Inspected["tryIt"] };

/**
 * The page's children with each Stage numbered in reading order (the first is 0, the lead), through fragments and
 * wrappers (a Toaster) as firstDemo looks. The tree keeps its shape, so a wrapper still mounts once. With a TryIt
 * on the page, the lead is its KnobStage, the first Stage's own demo follows as the first variant, and the TryIt
 * itself leaves where it stood.
 */
function withSlots(children: ReactNode, next: SlotCount): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return child;
    if (child.type === TryIt) return null;
    if (child.type === Stage) {
      const lead =
        next.stages === 0 && next.knobs ? (
          <KnobStage title={(child.props as unknown as StageProps).title} knobs={next.knobs} />
        ) : null;
      if (lead) {
        next.slot++;
        next.stages++;
      }
      next.stages++;
      const stage = cloneElement(child as ReactElement<Slotted>, { slot: next.slot++ });
      return lead ? <>{lead}{stage}</> : stage;
    }
    if (child.props.children === undefined) return child;
    const inner = withSlots(child.props.children, next);
    return child.type === Fragment ? <>{inner}</> : cloneElement(child, undefined, inner);
  });
}

/** With fun mode on (and only then, so never under reduced motion), what to try on this page. */
function FunHint({ text }: { text?: string }) {
  const fun = useFun();
  if (!fun || !text) return null;
  return (
    <p data-fun-cue="" className="-mt-3 flex max-w-(--measure) items-start gap-2 text-small text-fg-muted">
      <SparkleIcon className="mt-0.5 shrink-0 text-fg-subtle" />
      <span>
        <span className="font-title text-fg">Fun mode.</span> {text}
      </span>
    </p>
  );
}

export function Page({
  meta,
  docs,
  usage,
  study,
  tile,
  tileByWorld,
  children,
}: {
  meta: PageMeta;
  docs?: PageDocs;
  /** A screen's import and one line of use, under its install command. A part page has its own in `docs`. */
  usage?: string;
  /** The study treatment (PageStudy): Anatomy, States, the mechanism, Replay, Source and Under each material, after the stages. */
  study?: PageStudy;
  /**
   * The component as one object, for its tile on the overview's wall: what to draw when the first demo is more than
   * a tile should hold (a form around the field, a set of states, a page's worth). Real size, live, one thing to
   * touch, and no accent fill: the Button tile carries the wall's one. Leave it out and the tile is the first demo.
   */
  tile?: ReactNode;
  /**
   * The tile in a world's own words, by world: the same component and contract props as `tile`. A world without one
   * draws `tile`, or with no `tile` the first stage's demo in that world, so a lead stage's `byWorld` reaches the tile.
   */
  tileByWorld?: Partial<Record<Material, ReactNode>>;
  children: ReactNode;
}) {
  const preview = useContext(PreviewContext);
  const world = useContext(WorldContext);
  const [open, setOpen] = useState(false);
  const [trying, setTrying] = useState(false);
  const base = useId();
  const inspect = useContext(InspectContext);
  /* The viewer's tile asks what the page declares, once. The page's own children are the source, so nothing is declared twice. */
  useEffect(() => {
    if (inspect && preview === "tile") inspect({ docs, tryIt: findTryIt(children) });
  }, []);
  if (preview === "mosaic") return <>{onlyStages(children)}</>;
  if (preview === "tile") {
    const own = world ? tileByWorld?.[world] : undefined;
    if (own !== undefined) return <>{own}</>;
    if (tile !== undefined) return <>{tile}</>;
  }
  if (preview) return <>{firstDemo(children, world)}</>;
  const knobs = findTryIt(children);
  const count: SlotCount = { slot: 0, stages: 0, knobs: knobs?.lead === undefined || knobs.lead === true ? knobs : undefined };
  const slotted = withSlots(children, count);
  const idOf = (slot: number) => `${base}-slot-${slot}`;
  const variants: VariantsState = {
    open, toggle: () => setOpen(o => !o), idOf, slots: count.slot, stages: count.stages,
    tryIt: knobs?.lead === "button" ? { id: `${base}-try`, open: trying, toggle: () => setTrying(o => !o), props: knobs } : undefined,
  };
  const later = (node: ReactNode, room = "h-control-sm") => <Suspense fallback={<div aria-hidden="true" className={room} />}>{node}</Suspense>;
  return (
    <PageIdContext.Provider value={meta.id}>
      <VariantsContext.Provider value={variants}>
        <article aria-labelledby={`page-${meta.id}`} className="part-doc" data-screen={isScreen(meta.id) || undefined} data-block={(meta.block && !isScreen(meta.id)) || undefined}>
          <header data-arrive="head">
            <div>
              {/* A title that is one long compound can break at its joint: at 200% text "Checkpoints" is wider than a phone. Its name stays the plain word. */}
              <h1 id={`page-${meta.id}`} tabIndex={-1} aria-label={meta.title === "Checkpoints" ? meta.title : undefined} className="text-h1 text-balance text-fg outline-none">
                {meta.title === "Checkpoints" ? "Check\u00ADpoints" : meta.title}
              </h1>
              {world && meta.group && meta.group !== "Worlds" && !meta.world && (
                <a
                  href={takeAddress(world, meta.id)}
                  className={
                    "matter-target relative -ms-2 inline-flex h-control-sm shrink-0 items-center gap-2 rounded-control px-2 text-small font-title text-fg-muted select-none [-webkit-tap-highlight-color:transparent] " +
                    "transition-colors duration-(--dur-instant) ease-matter hover:text-fg pointer-coarse:h-control-md " +
                    "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                  }
                >
                  <ExpandIcon />
                  Fullscreen
                </a>
              )}
              {docs && later(<DocsActions meta={meta} docs={docs} primaryOnly />, "doc-install-placeholder")}
              {meta.block && later(<BlockActions block={meta.block} show="copy" />, "doc-install-placeholder")}
            </div>
            <p className="doc-lede">{lineIn(meta, "lede", world)}</p>
            {world && <UsedIn material={world} id={meta.id} />}
            <FunHint text={meta.fun} />
          </header>
          {/* A jump to each docs section, so a phone is not fifteen screens with no way down (jump-row.tsx). */}
          {docs && <JumpRow docs={docs} />}
          {/* The stages hold demos with headings of their own (a card's title is an h3), so they sit under an h2 and the outline never skips from the h1. */}
          <h2 className="sr-only">Examples</h2>
          {slotted}
          {docs && later(<DocsSections docs={docs} />, "min-h-[60svh]")}
          {meta.block && later(<BlockActions block={meta.block} show="command" usage={usage} />, "min-h-32")}
          {study && later(<StudySections meta={meta} docs={docs} study={study} />, "min-h-[40svh]")}
          <section aria-labelledby={`about-${meta.id}`} className="grid content-start gap-4">
            <h2 id={`about-${meta.id}`} className={QUIET_HEADING}>
              About
            </h2>
            <p className="max-w-(--measure) text-small text-fg-muted">{lineIn(meta, "summary", world)}</p>
            {docs && later(<DocsActions meta={meta} docs={docs} />)}
            {meta.block && later(<BlockActions block={meta.block} show="source" />)}
          </section>
        </article>
      </VariantsContext.Provider>
    </PageIdContext.Provider>
  );
}

/** A section's title under the stage, as quiet as the components repo's Source label: small, muted, the title weight. */
export const QUIET_HEADING = "-mb-3 text-small font-title text-fg-muted text-balance";

/**
 * A page's title and lede as one sentence in two inks, at the title size: the name in
 * --fg at the title weight, then the lede in the grey at the text weight (R8). The h1
 * stays the name alone, so the page's landmark is still called "Button". The gallery's
 * own pages (Systems, AI, Changelog) use it; a component page is stripped to the name.
 */
export function PageTitle({ id, title, lede, className = "" }: { id: string; title: string; lede: string; className?: string }) {
  return (
    <div className={"flex max-w-(--measure) flex-wrap items-baseline gap-x-2 text-h1 text-balance " + className}>
      <h1 id={id} tabIndex={-1} className="text-fg outline-none">{title}</h1>
      <p className="text-fg-subtle">{lede}</p>
    </div>
  );
}

/** Where a demo's own link goes: a real page of the current world, since a bare "#id" names nothing and opens nothing. */
export function useDemoHref(id: string): string {
  const world = useContext(WorldContext);
  return routeHref(world ? `${world}/${id}` : id);
}

/** A block's links point at an app's routes. In the gallery they go nowhere, and must not move its own hash. */
const stayPut = (e: MouseEvent) => {
  if (e.target instanceof Element && e.target.closest("a[href]")) e.preventDefault();
};

/* Matte sets an app as a white window on a grey mat: the mat, then the window on it, whose corner is the mat's less the gap. */
export const MAT = "rounded-surface bg-canvas outline-1 -outline-offset-1 outline-line in-[[data-material=matte]]:p-2 sm:in-[[data-material=matte]]:p-3";
export const MAT_WINDOW =
  "in-[[data-material=matte]]:rounded-well in-[[data-material=matte]]:shadow-[0_0_0_1px_var(--line)] " +
  "sm:in-[[data-material=matte]]:rounded-[calc(var(--radius-surface)-0.75rem)]"; // matter-allow: the mat's corner less its 12px gap, so the two share one centre

/**
 * A window onto an app: the canvas with a hairline (in Plain the hairline alone, the page's own white by day, app.css; under Device the screen sits straight on the plate), scrolling inside itself, at a fixed height so a
 * stage stays one size. On a screen's page it is drawn large and is the preview's one frame, and on a block's page it
 * is as tall as what it holds (part-doc.css, data-screen and data-block). `phone` makes it phone wide and tells the components inside they are on a phone. `bare`
 * drops the padding, for a block that brings its own (a full page, an app shell). The block inside is Framed, so the
 * page keeps its one main and h1. `window` is for a screen that paints its own white: under Matte it sits on the
 * mat instead.
 */
export function AppFrame({ label, phone = false, bare = false, window = false, className = "", children }: { label: string; phone?: boolean; bare?: boolean; window?: boolean; className?: string; children: ReactNode }) {
  const inset = useMaterial() === "matte" && window;
  const frame = inset ? (
    <div data-screen-frame={phone ? "phone" : ""} className={MAT + " flex h-176 w-full flex-col " + className}>
      <div
        role="region"
        aria-label={label}
        tabIndex={0}
        onClickCapture={stayPut}
        className={MAT_WINDOW + " min-h-0 w-full flex-1 overflow-y-auto overscroll-contain bg-surface-1 focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"}
      >
        <Framed>{children}</Framed>
      </div>
    </div>
  ) : (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      data-screen-frame={phone ? "phone" : ""}
      onClickCapture={stayPut}
      className={
        "relative h-176 w-full overflow-y-auto overscroll-contain rounded-surface bg-canvas outline-1 -outline-offset-1 outline-line in-[[data-material=matte]]:outline-offset-0 in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0 in-[[data-material=plain]]:outline-transparent in-[[data-material=plain]]:border in-[[data-material=plain]]:border-line " +
        "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
        "[&>*]:mx-auto " + // a column narrower than the window sits in its middle, as it would in an app
        (bare ? "" : phone ? "p-4 " : "p-4 sm:p-8 ") +
        className
      }
    >
      <Framed>{children}</Framed>
    </div>
  );
  if (!phone) return frame;
  return (
    <div className="mx-auto w-full max-w-sm">
      <DeviceProvider mode="phone">{frame}</DeviceProvider>
    </div>
  );
}

/** Remount children to replay an entrance. */
export function useReplay(): [number, () => void] {
  const [key, setKey] = useState(0);
  return [key, () => setKey((k) => k + 1)];
}

type StageProps = {
  title: string;
  /** What moves, how, and why. Plain words. */
  caption: ReactNode;
  /** The tier the demo moves on. Not drawn since plans/024 phase 0; the page's Motion docs (meta.tiers) say it. */
  tier?: Tier;
  onReplay?: () => void;
  replayLabel?: string;
  /** Stage height. Airy by default. */
  size?: "md" | "lg";
  /** Where the demo sits inside the stage. */
  align?: "center" | "start" | "end";
  /**
   * The name of the demo function in this page file, for example "LoadingDemo". It adds
   * a Preview and Code switch, and Code shows that function's source: the imports it
   * uses, the page's own helpers and constants it names, then the function. The function
   * must be declared at the top level of the page file.
   */
  code?: string;
  /**
   * The demo in a world's own words, by world (WorldDemo): the same component with the same contract props. A world
   * without one draws `children`, the shared demo. On the lead stage it reaches the tile too, unless the page has a
   * `tile` (then give the page `tileByWorld`).
   */
  byWorld?: Partial<Record<Material, WorldDemo>>;
  children: ReactNode;
} & Slotted;

/* Try it reads the generated docs data, so it loads with the docs layer, not with every page. */
const LazyTryIt = lazy(() => import("./docs/try-it").then((m) => ({ default: m.TryIt })));

/**
 * The component beside controls for its props, and the JSX for what you set (docs/try-it.tsx). Put it after a
 * page's stages. Page moves it into the first stage's place and puts that stage's own demo under Variants. With
 * `lead` "button" the page's own demo leads and Try it, under it, opens this; with `lead` false only the viewer shows it. The
 * controls come from the prop types in the generated docs, so name the export (`of`), pass the component, and pass
 * the props it always needs (`props`), such as its children or a label.
 */
export function TryIt(props: import("./docs/try-it").TryItProps) {
  const world = useContext(WorldContext);
  /* The stage's own ground at about its size, so the page under it does not jump as the knobs load. */
  return (
    <Suspense fallback={<div aria-hidden="true" data-demo-box="" data-part={world === "device" ? "plate" : undefined} className={stageGround(world) + " order-1 min-h-140 w-full sm:min-h-80"} />}>
      <LazyTryIt {...props} />
    </Suspense>
  );
}

/** The lead stage of a part that has a TryIt: the part with its knobs, and Variants under it. */
function KnobStage({ title, knobs }: { title: string; knobs: import("./docs/try-it").TryItProps }) {
  const variants = useContext(VariantsContext)!;
  return (
    <section data-arrive="stage" data-knobs="" aria-label={`${title}, example`} className={STAGE_ROWS}>
      <TryIt {...knobs} />
      <div className="order-2 flex min-w-0 flex-[1_1_6rem] items-center" data-demo-tools="">
        <VariantsButton variants={variants} />
      </div>
      <div id={variants.idOf(0)} hidden={!variants.open} />
    </section>
  );
}

const loadStageCode = () => import("./docs/stage-code");
const StageCode = lazy(loadStageCode);

type View = "preview" | "code";

/**
 * A stage as one piece of the overview's mosaic (mosaic.tsx): its demo on the well, as a tile's, with no line, and
 * its title under it.
 * The figure holds the piece's place in the grid and never moves; the face inside it is what the mosaic deals out
 * and gathers back. A large stage takes both columns, and so does one whose demo is wider than a column (data-wide,
 * set by the mosaic as it opens). Like a tile, it is held still until the pointer, a press or focus reaches it.
 */
function MosaicPiece({ title, size, place, onReplay, replayLabel, children }: { title: string; size: "md" | "lg"; place: string; onReplay?: () => void; replayLabel: string; children: ReactNode }) {
  const [awake, setAwake] = useState(false);
  const wake = () => setAwake(true);
  return (
    <figure data-piece className={"m-0 grid min-w-0 md:data-wide:col-span-2 " + (size === "lg" ? "md:col-span-2" : "")}>
      <div
        data-piece-face
        onPointerEnter={wake}
        onPointerDown={wake}
        onFocus={wake}
        className="grid min-w-0 grid-rows-[minmax(0,1fr)_auto] rounded-surface bg-well"
      >
        <div className={"grid min-h-64 min-w-0 p-4 sm:p-8 " + place}>
          <StillMotion active={!awake}>
            <div className={"grid w-full min-w-0 [&>*]:min-w-0 " + place}>{children}</div>
          </StillMotion>
        </div>
        <figcaption className="flex min-h-control-md items-center justify-between gap-3 px-4 pb-2 text-small text-fg-muted">
          <span className="min-w-0">{title}</span>
          {onReplay && (
            <Button size="sm" variant="ghost" onClick={onReplay}>
              {replayLabel}
            </Button>
          )}
        </figcaption>
      </div>
    </figure>
  );
}

/** How much of what a button opened has to be on screen for the click to have visibly done something. */
const ENOUGH = 240;

/**
 * Opens what a button shows and brings it into view, and moves nothing when enough of it already is. The button stays
 * on screen under the header, so a second press closes it again. Instant under reduced motion.
 *
 * Opening and moving are one frame. An instant scroll a frame or two later lands while Chromium is still painting what
 * opened, and now and then it then waits for that paint for good and the tab draws nothing more (4 tabs in 258 on a
 * busy machine, none in 268 without the scroll).
 */
function useReveal() {
  const { reduced } = useMotionDial();
  return (from: HTMLElement, id: string, open: () => void) => {
    flushSync(open);
    const box = document.getElementById(id)?.getBoundingClientRect();
    if (!box || box.top + Math.min(box.height, ENOUGH) <= innerHeight) return;
    const by = Math.min(box.bottom - innerHeight + 16, from.getBoundingClientRect().top - 72);
    if (by > 0) window.scrollBy({ top: by, behavior: reduced ? "instant" : "smooth" });
  };
}

const DISCLOSE =
  "group/notes matter-target relative -mx-2 flex h-control-sm items-center gap-1 justify-self-start rounded-control px-2 text-small text-fg-subtle select-none [-webkit-tap-highlight-color:transparent] hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:h-control-md";
const DISCLOSE_TURN = "transition-[rotate] duration-(--dur-responsive) ease-responsive group-aria-expanded/notes:rotate-180";

/**
 * The quiet disclosure under the lead stage: one real button with aria-expanded, controlling the lead's caption and
 * every later Stage on the page. "Variants" when there are other stages, "Notes" when there is only the
 * caption. The chevron turns half a turn on the responsive tier, as the Accordion's does; what it opens appears at once.
 */
function VariantsButton({ variants }: { variants: VariantsState }) {
  const ids = Array.from({ length: variants.slots }, (_, k) => variants.idOf(k));
  const controls = ids.join(" ");
  const more = variants.stages - 1;
  const reveal = useReveal();
  return (
    <button
      type="button"
      data-variants=""
      aria-expanded={variants.open}
      aria-controls={controls}
      onClick={(e) => {
        /* The first variant, or with none the caption. */
        if (variants.open) variants.toggle();
        else reveal(e.currentTarget, ids[1] ?? ids[0]!, variants.toggle);
      }}
      className={DISCLOSE}
    >
      {more > 0 ? "Variants" : "Notes"}
      <ChevronDownIcon className={DISCLOSE_TURN} />
    </button>
  );
}

/** Try it beside Variants, on a page whose own demo leads. The two open on their own. */
function TryItButton({ tryIt }: { tryIt: NonNullable<VariantsState["tryIt"]> }) {
  const reveal = useReveal();
  return (
    <button
      type="button"
      data-try-toggle=""
      aria-expanded={tryIt.open}
      aria-controls={tryIt.id}
      onClick={(e) => {
        if (tryIt.open) tryIt.toggle();
        else reveal(e.currentTarget, tryIt.id, tryIt.toggle);
      }}
      className={DISCLOSE}
    >
      Try it
      <ChevronDownIcon className={DISCLOSE_TURN} />
    </button>
  );
}

/* A stage and what goes under it, a wrapping row: the demo, then its tools or words at the start and Preview, Code and
   Replay at the end, which take a line of their own when large text leaves no room beside. */
const STAGE_ROWS = "flex flex-wrap items-center gap-x-4 gap-y-3";
const STAGE_FOOT = "order-3 ms-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2";

export function Stage(props: StageProps) {
  const preview = useContext(PreviewContext);
  const pageId = useContext(PageIdContext);
  const world = useContext(WorldContext);
  const variants = useContext(VariantsContext);
  const [view, setView] = useState<View>("preview");
  const { title, caption, onReplay, replayLabel = "Replay", size = "md", align = "center", code, children, slot } = inWorldOf(props, world);
  const place = align === "center" ? "place-items-center" : align === "start" ? "items-start justify-items-center" : "place-items-end";
  const height = size === "lg" ? "min-h-112" : "min-h-80";
  if (preview === "mosaic") return <MosaicPiece title={title} size={size} place={place} onReplay={onReplay} replayLabel={replayLabel}>{children}</MosaicPiece>;

  /* The lead (slot 0, or a Stage outside a Page) is the page's one stage: no title on screen, its name on the region.
     A later stage is a variant, inside the disclosure, with its title and caption in the open. */
  const lead = !variants || slot === undefined || slot === 0;
  const id = variants && slot !== undefined ? variants.idOf(slot) : undefined;
  const open = variants?.open ?? false;

  const replay = onReplay && (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => {
        setView("preview"); // a replay of something you cannot see would do nothing
        onReplay();
      }}
    >
      {replayLabel}
    </Button>
  );

  const box = (body: ReactNode, padded: boolean) => (
    <div
      data-demo-box=""
      data-part={world === "device" ? "plate" : undefined}
      className={
        stageGround(world) +
        " relative order-1 grid w-full min-w-0 overflow-visible text-fg " +
        (padded ? "p-4 min-[24rem]:p-[min(2rem,8.5vw)] sm:p-12 " + place + " " : "") +
        height
      }
    >
      {body}
    </div>
  );

  const views = code !== undefined && (
    /* Start fetching the code view as soon as someone reaches for it. */
    <div data-stage-switch onPointerEnter={() => void loadStageCode()} onFocus={() => void loadStageCode()}>
      <Segmented
        label={`${title} view`}
        value={view}
        onValueChange={setView}
        options={[
          { value: "preview", label: "Preview" },
          { value: "code", label: "Code" },
        ]}
      />
    </div>
  );

  const panel =
    view === "preview" ? (
      /* The preview remounts when you come back to it, so a replay always starts clean. */
      <div key="preview" data-stage-panel role="group" aria-label={`${title}, preview`} className={"grid min-w-0 grid-cols-[minmax(0,1fr)] p-4 min-[24rem]:p-[min(2rem,8.5vw)] sm:p-12 " + place}>
        {children}
      </div>
    ) : (
      <div key="code" data-stage-panel role="group" aria-label={`${title}, code`} className="min-w-0">
        <Suspense fallback={<div aria-hidden="true" className="min-h-40" />}>
          {pageId && code ? (
            <StageCode pageId={pageId} name={code} title={title} />
          ) : (
            <p role="alert" className="flex items-center gap-1.5 p-2 text-small text-fg">
              <StatusDot tone="danger" />
              A Stage with a code prop must sit inside a Page.
            </p>
          )}
        </Suspense>
      </div>
    );

  /* The stage, its switch and Replay. With a code view the switch comes first in the DOM, last on screen: after you pick
     Code with the arrow keys, Tab lands in the code, and a screen reader hears the switch, then the demo. */
  const stage =
    code === undefined ? (
      <>
        {box(children, true)}
        {replay && <div className={STAGE_FOOT}>{replay}</div>}
      </>
    ) : (
      <>
        <div className={STAGE_FOOT}>
          {views}
          {replay}
        </div>
        {box(<div className="grid min-w-0 grid-cols-[minmax(0,1fr)]">{panel}</div>, false)}
      </>
    );

  if (lead) {
    return (
      <section data-arrive="stage" aria-label={`${title}, example`} className={STAGE_ROWS}>
        {stage}
        {variants && (
          <div className="order-2 flex min-w-0 flex-[1_1_6rem] items-center gap-6" data-demo-tools="">
            <VariantsButton variants={variants} />
            {variants.tryIt && <TryItButton tryIt={variants.tryIt} />}
          </div>
        )}
        {/* The full row is the wrapper's, so the caption never stands beside the tools; its own measure is inside. */}
        {variants && id && (
          <div id={id} hidden={!open} className="order-4 w-full">
            <p className="max-w-[65ch] text-small text-fg-subtle">{caption}</p>
          </div>
        )}
        {variants?.tryIt && (
          <div id={variants.tryIt.id} hidden={!variants.tryIt.open} className="order-5 w-full">
            {variants.tryIt.open && (
              <div className={STAGE_ROWS + " pt-3"}>
                <TryIt {...variants.tryIt.props} />
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <section id={id} hidden={!open} data-arrive="stage" aria-label={`${title}, example`} className={STAGE_ROWS}>
      {open && (
        <>
          {stage}
          <div className="order-2 grid max-w-[65ch] flex-[1_1_8rem] content-start gap-1 max-sm:basis-full">
            <h2 className="text-small font-title text-fg">{title}</h2>
            <p className="text-small text-fg-subtle">{caption}</p>
          </div>
        </>
      )}
    </section>
  );
}
