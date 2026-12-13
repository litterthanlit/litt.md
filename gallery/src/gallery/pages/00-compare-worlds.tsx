/**
 * Compare worlds: Matter UI's signature piece, seven worlds and one interaction. One small interface (a slider, a switch, a
 * segmented choice, a primary button and the value they make) drawn by the same shared components in whichever world you
 * pick. The state lives here, above every world, so a swap changes the typography, geometry, material, feedback and
 * motion around your hand and keeps what your hand set.
 *
 * - Stage: one world at a time, crossfading in place (instant under reduced motion). Keys 1 to 7 pick the world.
 * - Side by side: all seven at once, each live and sharing the one state, so moving one moves all.
 * - The address carries the world, the view and the values (?world=heat&value=72&live=off&detail=high&view=all), written
 *   with replaceState as the hand moves and read on load, so a link reopens the same state. Any other parameter stays.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { MaterialProvider, useTransition } from "@/motion";
import { Button } from "@/components/button";
import { Segmented } from "@/components/segmented";
import { Slider } from "@/components/slider";
import { Switch } from "@/components/switch";
import { useDark } from "../customize-state";
import { DEVICE_PLATE, PageTitle, type PageMeta } from "../kit";
import { lookAttributes, materialOf, MATERIALS, type Material } from "../look";

export const meta: PageMeta = {
  id: "compare-worlds",
  title: "Compare worlds",
  lede: "Seven worlds, one interaction.",
  order: 0.6,
  summary:
    "One small interface in Press, Flat, Device, Plain, Rack, Heat and Quiet. Drag the slider, flip the switch, pick an option, then change the world: the value stays, and the type, shape, material, feedback and motion change around your hand.",
  tiers: [],
};

type Detail = "low" | "medium" | "high";
type View = "one" | "all";
type Shared = { value: number; live: boolean; detail: Detail; applied: number | null };
type Comparison = Shared & { world: Material; view: View };

const DETAILS: Detail[] = ["low", "medium", "high"];
const DETAIL_LABEL: Record<Detail, string> = { low: "Low", medium: "Medium", high: "High" };
const START: Comparison = { world: "flat", view: "one", value: 64, live: true, detail: "medium", applied: null };
const WORLD_IDS = MATERIALS.map((m) => m.id);

/** The state a link names, over the defaults. Anything it spells wrongly is ignored, never trusted. */
function readComparison(search: string): Comparison {
  const q = new URLSearchParams(search);
  const world = q.get("world");
  const value = Number(q.get("value"));
  const detail = q.get("detail");
  return {
    ...START,
    world: WORLD_IDS.find((w) => w === world) ?? START.world,
    view: q.get("view") === "all" ? "all" : "one",
    value: q.has("value") && Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : START.value,
    live: q.get("live") === "off" ? false : true,
    detail: DETAILS.find((d) => d === detail) ?? START.detail,
  };
}

/** The address for a state: what differs from the defaults, beside whatever else the address already carries. */
function writeComparison(state: Comparison, search = location.search): string {
  const q = new URLSearchParams(search);
  const set = (key: string, value: string | null) => (value === null ? q.delete(key) : q.set(key, value));
  set("world", state.world === START.world ? null : state.world);
  set("view", state.view === "all" ? "all" : null);
  set("value", state.value === START.value ? null : String(state.value));
  set("live", state.live ? null : "off");
  set("detail", state.detail === START.detail ? null : state.detail);
  const out = q.toString();
  return location.pathname + (out ? `?${out}` : "") + location.hash;
}

const TYPING = "input, textarea, select, [contenteditable=''], [contenteditable='true']";

/** One interface in one world. The shared components pick their bodies from the MaterialProvider; nothing here names a world's look. */
function Specimen({ world, state, patch }: { world: Material; state: Shared; patch: (next: Partial<Shared>) => void }) {
  const dark = useDark();
  const info = materialOf(world);
  /* Press and Device round their shared radii for the gallery; a specimen frame answers its own world's. */
  const radii = world === "press" || world === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "";
  const quiet = world === "quiet";
  /* Quiet is drawn on its painted ground, with the specimen on a glass card; the ground is local to the frame. */
  const ground = world === "device" ? DEVICE_PLATE : quiet ? "quiet-ground overflow-hidden [&::after]:absolute [&::before]:absolute" : "bg-canvas outline-1 -outline-offset-1 outline-line";
  return (
    <div
      {...lookAttributes({ accent: "world", material: world }, dark)}
      data-compare-world={world}
      className={"relative h-full min-w-0 rounded-surface p-5 font-sans text-fg sm:p-6 " + ground + radii}
    >
      <MaterialProvider material={world}>
        <div role="group" aria-label={`${info.name} body`} className={"grid content-start gap-6 " + (quiet ? "matter-paper rounded-surface p-5" : "")}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-small font-title text-fg">{info.name}</span>
            <span className="truncate text-caption font-normal text-fg-muted">{info.face}</span>
          </div>

          <div className="grid gap-1">
            <p className="text-figure text-fg tabular-nums" aria-live="off">
              {state.value}
              <span className="text-fg-muted">%</span>
            </p>
            <p className="text-caption font-normal text-fg-muted">
              {state.live ? "Live preview on" : "Live preview off"}, {DETAIL_LABEL[state.detail].toLowerCase()} detail.{" "}
              {state.applied === null ? "Not applied yet." : `Applied at ${state.applied}%.`}
            </p>
          </div>

          <Slider label="Intensity" value={state.value} onValueChange={(value) => patch({ value })} showValue={false} min={0} max={100} step={1} />
          <Switch label="Live preview" checked={state.live} onCheckedChange={(live) => patch({ live })} />
          <Segmented
            legend="Detail"
            size="sm"
            block
            value={state.detail}
            onValueChange={(detail) => patch({ detail })}
            options={DETAILS.map((d) => ({ value: d, label: DETAIL_LABEL[d] }))}
          />
          <div>
            <Button variant="primary" onClick={() => patch({ applied: state.value })}>
              Apply
            </Button>
          </div>
        </div>
      </MaterialProvider>
    </div>
  );
}

/**
 * The stage: the chosen world's specimen. A swap mounts the new world on top of the old one, in the same cell, and fades
 * it in over a world that holds still underneath until it is covered, so the frame never changes size and no frame
 * is ever half transparent. Under reduced motion the swap is one frame.
 */
function Stage({ world, state, patch }: { world: Material; state: Shared; patch: (next: Partial<Shared>) => void }) {
  const enter = useTransition("responsive");
  const still = "duration" in enter && enter.duration === 0;
  const [shown, setShown] = useState(world);
  const [leaving, setLeaving] = useState<Material | null>(null);
  if (shown !== world) {
    setShown(world);
    setLeaving(still ? null : shown);
  }
  /* The first mount is the page arriving, not a swap: it does not fade. */
  const first = useRef(true);
  useEffect(() => {
    first.current = false;
  }, []);
  return (
    <div className="grid min-h-104 [&>*]:col-start-1 [&>*]:row-start-1">
      {leaving && (
        <div key={`under-${leaving}`} inert aria-hidden="true" className="min-w-0">
          <Specimen world={leaving} state={state} patch={patch} />
        </div>
      )}
      <motion.div
        key={shown}
        className="min-w-0"
        initial={{ opacity: first.current || still ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={enter}
        onAnimationComplete={() => setLeaving(null)}
      >
        <Specimen world={shown} state={state} patch={patch} />
      </motion.div>
    </div>
  );
}

/** Sentence for assistive tech when the world or view changes: the value it kept is the point. */
function announce(state: Comparison): string {
  return state.view === "all" ? `Showing all seven worlds at ${state.value} percent.` : `Showing ${materialOf(state.world).name} at ${state.value} percent.`;
}

export default function CompareWorldsPage() {
  const [state, setState] = useState<Comparison>(() => readComparison(location.search));
  const [copied, setCopied] = useState(false);
  const [said, setSaid] = useState("");

  const patch = useCallback((next: Partial<Comparison>) => setState((s) => ({ ...s, ...next })), []);

  /* The address follows the hand, a moment behind it (browsers cap how often history may be written). */
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const href = writeComparison(state);
        if (href !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", href);
      } catch {
        /* A sandboxed frame may refuse history writes; the page works the same without a link. */
      }
    }, 150);
    return () => clearTimeout(id);
  }, [state]);

  /* Say what changed when the world or view changes, not on every nudge of the slider. */
  const mount = useRef(true);
  useEffect(() => {
    if (mount.current) {
      mount.current = false;
      return;
    }
    setSaid(announce({ ...state }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- announces on a change of world or view only
  }, [state.world, state.view]);

  /* 1 to 7 pick the world; the keys are the page's own, so they step aside for typing and for any chord. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > WORLD_IDS.length) return;
      if (e.target instanceof Element && e.target.closest(TYPING)) return;
      if (document.querySelector("[role=dialog], [role=alertdialog]")) return;
      setState((s) => ({ ...s, world: WORLD_IDS[n - 1]! }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const shared: Shared = { value: state.value, live: state.live, detail: state.detail, applied: state.applied };

  const copy = () => {
    const url = location.origin + writeComparison(state, location.search);
    void navigator.clipboard
      ?.writeText(url)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => setSaid("The link could not be copied. It is in the address bar."));
  };

  return (
    <article aria-labelledby="page-compare-worlds" className="grid gap-8 pb-24">
      <PageTitle id="page-compare-worlds" title={meta.title} lede={meta.lede} />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="grid min-w-0 gap-2">
          <div className="w-full sm:w-fit">
            <Segmented
              legend="World"
              size="md"
              block
              value={state.world}
              onValueChange={(world) => patch({ world })}
              options={MATERIALS.map((m, i) => ({ value: m.id, label: <span aria-label={`${m.name}, key ${i + 1}`}>{m.name}</span> }))}
            />
          </div>
          <p className="text-caption font-normal text-fg-muted">
            {state.view === "all" ? "Side by side shows all seven. Pick a world for the stage." : `${materialOf(state.world).tagline} Keys 1 to 7 switch the world.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            legend="Layout"
            showLegend={false}
            size="md"
            value={state.view}
            onValueChange={(view) => patch({ view })}
            options={[
              { value: "one", label: "Stage" },
              { value: "all", label: "Side by side" },
            ]}
          />
          <Button variant="secondary" onClick={copy}>
            {copied ? "Link copied" : "Copy link"}
          </Button>
        </div>
      </div>

      {state.view === "one" ? (
        <Stage world={state.world} state={shared} patch={patch} />
      ) : (
        <ul aria-label="All seven worlds" className="grid list-none gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {MATERIALS.map((m) => (
            <li key={m.id} className="grid min-w-0">
              <Specimen world={m.id} state={shared} patch={patch} />
            </li>
          ))}
        </ul>
      )}

      <p role="status" className="sr-only">
        {said}
      </p>
    </article>
  );
}
