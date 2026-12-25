/**
 * A tile of the home wall and of a world's components wall (world-gallery.tsx): one real part, small enough to stand whole,
 * with its name in the corner linking to its page. HomeLead is the one large tile, a scene from the world's own page. Both stand on the ground a part's page uses (stageGround). It is apart
 * from the showcase's WallTile so the home page does not load what that one saves and compares.
 *
 * - At home every tile has the same least height, which holds its part in every world, so changing world changes only the
 *   material. A part that needs more (larger text) makes its row taller and is never cut off.
 * - On the components wall (`fit`) every tile is one height: a tall part is drawn smaller or, where the page's own demo
 *   is far too big, as a small version with less in it (home-small.tsx).
 * - The part is held still until a pointer, a press or focus reaches it, and nothing runs by itself. Far off screen its
 *   effects are torn down (Activity) and its state kept.
 */
import { Activity, Fragment, lazy, Suspense, use, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Progress } from "@/components/progress";
import { Segmented } from "@/components/segmented";
import { Switch } from "@/components/switch";
import { StillMotion } from "@/motion";
import { PreviewContext, stageGround, WorldContext } from "./kit";
import { materialOf, type Material } from "./look";
import type { PageEntry } from "./registry";
import { scenesOf } from "./systems";

/* The wall's small versions of tall and wide parts (home-small.tsx), loaded when one comes near. */
const Small = lazy(() => import("./home-small"));
const Still = lazy(() => import("./overlay-stills"));
/* The one switch: on the components wall the parts below are drawn open, not as the button that opens them. Set it
   to false to get every button back. Each id needs a drawing in overlay-stills.tsx. */
const OVERLAYS_OPEN = true;
const OPEN_OVERLAYS = ["dialog", "toast", "command-menu", "tooltip", "menu", "popover", "hover-card"];
const SMALL = ["accordion", "app-shell", "checkpoints", "cohort-grid", "composer", "details", "file-changes", "form", "funnel", "header", "kbd", "legend", "list", "log-view", "message", "parallel-agents", "price", "product-card", "range-chart", "resizable", "rule-builder", "scroll-area", "shopify", "sparkline", "table", "thinking", "time-scrubber", "tree"];

/* Where a page's own demo is more than a tile holds, or shows nothing at rest, the wall draws the part itself. */
const OWN: Record<string, ReactNode> = {
  ...Object.fromEntries(SMALL.map((id) => [id, <Suspense fallback={null}><Small id={id} /></Suspense>])),
  button: (
    <div className="flex flex-wrap justify-center gap-3">
      <Button variant="primary">Save changes</Button>
      <Button>Preview</Button>
    </div>
  ),
  switch: (
    <div className="grid w-full max-w-64 gap-2">
      <Switch label="Alerts" defaultChecked />
      <Switch label="Digest" />
    </div>
  ),
  segmented: (
    <Segmented
      label="Range"
      defaultValue="week"
      options={[
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
      ]}
    />
  ),
  progress: <Progress label="Uploading brief.pdf" value={3.2} max={8} format={(v, max) => `${v} of ${max} MB`} className="w-full max-w-64" />,
};

const TILE = "relative grid min-w-0 grid-rows-[1fr_auto] ";

/** Whether the element is within half a screen of the viewport, now, and the height it had as it last left. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>): [boolean, number] {
  const [on, setOn] = useState(false);
  const [held, setHeld] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const next = entries.at(-1)!.isIntersecting;
        /* A tile that had grown keeps its height while its part is hidden, so nothing below it moves. */
        if (!next) setHeld(el.offsetHeight);
        setOn(next);
      },
      { rootMargin: "50% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return [on, held];
}

/* A part taller than its box is drawn smaller to stand whole. Past three fifths its words stop reading, so the tallest (and
   any part at large text) show their top instead. A part cut like that is a picture, out of reach of the keyboard and a
   screen reader, because what is cut off must not take focus: its name opens it. */
function FitTile({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, pull: 0, cut: false });
  useEffect(() => {
    const el = ref.current;
    const stage = el?.closest<HTMLElement>("[data-tile-stage]");
    if (!el || !stage) return;
    const measure = () => {
      /* Hidden far off screen (Activity), where everything measures nothing: keep what was read. */
      if (!el.offsetHeight) return;
      const pad = getComputedStyle(stage);
      const room = stage.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
      const tall = el.offsetHeight;
      const scale = tall > room ? Math.max(0.62, room / tall) : 1;
      const cut = tall * scale > room + 1;
      setFit({ scale, cut, pull: cut ? tall - room : tall * (1 - scale) });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} inert={fit.cut} className="w-full min-w-0 origin-top" style={fit.scale < 1 ? { transform: `scale(${fit.scale})`, marginBottom: -fit.pull } : undefined}>
      {children}
    </div>
  );
}

export function HomeTile({ page, href, fit }: { page: PageEntry; href: string; /** Every tile one height: a part too tall for it is drawn smaller, whole. */ fit?: boolean }) {
  const Fit = fit ? FitTile : Fragment;
  const ref = useRef<HTMLDivElement>(null);
  const [on, held] = useOnScreen(ref);
  const [mounted, setMounted] = useState(false);
  const [awake, setAwake] = useState(false);
  const world = useContext(WorldContext);
  useEffect(() => {
    if (on) setMounted(true);
  }, [on]);
  /* The side margin gives way to large text (16px, 8px at 200%), so a row that cannot wrap still fits a phone. */
  const room = "px-[clamp(8px,24px-0.5rem,16px)] pt-5 pb-1";
  const open = OVERLAYS_OPEN && fit && OPEN_OVERLAYS.includes(page.id);
  const name = (
    <h2 className={"flex min-w-0 " + (fit ? "row-start-2" : "")}>
      <TileName href={href} covers={open}>{page.title}</TileName>
    </h2>
  );
  return (
    <div data-tile={page.id} data-part={world === "device" ? "plate" : undefined} className={TILE + stageGround(world)}>
      {/* On the wall the name comes first in the document, so the headings inside a part sit under it. */}
      {fit && name}
      <div
        ref={ref}
        data-tile-stage=""
        data-flat-study={world === "flat" ? page.id : undefined}
        onPointerEnter={(e) => e.pointerType !== "touch" && setAwake(true)}
        onPointerDown={() => setAwake(true)}
        onFocus={() => setAwake(true)}
        style={!on && held ? { minHeight: held } : undefined}
        className={"@container grid min-w-0 place-items-center " + (fit ? "row-start-1 h-60 overflow-clip " : "min-h-48 ") + (open ? "[overflow-clip-margin:2.5rem] " : "") + room}
      >
        {mounted && (
          <Activity mode={on ? "visible" : "hidden"}>
            <StillMotion active={!awake}>
              <Fit><div data-tile-part="" className="grid w-full min-w-0 place-items-center [&>*]:min-w-0 [&>*]:max-w-[min(100%,20rem)]">
                {open ? (
                  /* A dialog's shadow is made to fall over a whole page. In a tile it greys the ground and the name, so it takes a popover's. */
                  <div aria-hidden="true" inert data-overlay-still="" className="[--matte-modal-shadow:var(--matte-pop-shadow)] [--shadow-modal:var(--shadow-float)] pointer-events-none grid w-full min-w-0 justify-items-center">
                    <Suspense fallback={null}><Still id={page.id} /></Suspense>
                  </div>
                ) : OWN[page.id] ?? (
                  <PreviewContext.Provider value="tile">
                    <Suspense fallback={null}>
                      <page.Component />
                    </Suspense>
                  </PreviewContext.Provider>
                )}
              </div></Fit>
            </StillMotion>
          </Activity>
        )}
      </div>
      {!fit && name}
    </div>
  );
}

function TileName({ href, covers, children }: { href: string; /** The whole tile presses it, where there is nothing else in it to press. */ covers?: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      className={(covers ? "after:absolute after:inset-0 after:rounded-surface " : "matter-target relative ") + "mx-4 mb-2 flex min-h-8 items-center justify-self-start rounded-control text-small font-normal text-fg-muted select-none [-webkit-tap-highlight-color:transparent] hover:text-fg hover:underline underline-offset-4 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:min-h-11"}
    >
      {children}
    </a>
  );
}

/* The scene each world leads its home with: the one that says what the world is for. */
const LEAD: Record<Material, string> = {
  press: "a-deploy",
  flat: "this-week",
  device: "run",
  plain: "request",
  rack: "clips",
  heat: "audio",
  matte: "limit-order",
};

/**
 * The one large tile: a piece of a product in this world, live, linking to the world's own page. It holds the tallest
 * world's scene, so changing world changes what is in it and moves nothing round it.
 */
export function HomeLead({ world, href, fit }: { world: Material; href: string; /** As tall as two of the wall's tiles and the gap between them. */ fit?: boolean }) {
  const [awake, setAwake] = useState(false);
  return (
    <div data-tile="scene" data-part={world === "device" ? "plate" : undefined} className={TILE + "h-full " + stageGround(world)}>
      {/* The scene's own title is an h3, so its tile is named first, for a screen reader. */}
      <h2 className="sr-only">{materialOf(world).name} in use</h2>
      <div
        data-tile-stage=""
        onPointerEnter={(e) => e.pointerType !== "touch" && setAwake(true)}
        onPointerDown={() => setAwake(true)}
        onFocus={() => setAwake(true)}
        className={"@container grid min-w-0 place-items-center px-4 max-[360px]:px-[clamp(8px,24px-0.5rem,16px)] " + (fit ? "min-h-134 pt-3 pb-1" : "min-h-133 pt-3 pb-2 sm:min-h-140 sm:pt-7")}
      >
        <StillMotion active={!awake}>
          <div data-tile-part="" className="grid w-full max-w-md min-w-0 [&>*]:w-full [&>*]:justify-self-center">
            <Suspense fallback={null}>
              <Scene key={world} world={world} />
            </Suspense>
          </div>
        </StillMotion>
      </div>
      <Suspense fallback={<TileName href={href}>{materialOf(world).name}</TileName>}>
        <LeadName world={world} href={href} />
      </Suspense>
    </div>
  );
}

function useLead(world: Material) {
  const { scenes } = use(scenesOf(world));
  return scenes.find((s) => s.id === LEAD[world]) ?? scenes[0]!;
}

function Scene({ world }: { world: Material }) {
  const { Render } = useLead(world);
  return <Render />;
}

function LeadName({ world, href }: { world: Material; href: string }) {
  const { title } = useLead(world);
  return (
    <TileName href={href}>
      {materialOf(world).name}, {title.charAt(0).toLowerCase() + title.slice(1)}
    </TileName>
  );
}
