import { useId, useState } from "react";
import { Compare } from "@/components/compare";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "compare",
  title: "Compare",
  lede: "Scrub between before and after on one paper.",
  order: 1.0002,
  group: "Selection",
  verbs: ["drag"],
  worlds: ["flat"],
  summary:
    "A before-and-after comparison on one white Depth paper: two layered frames separated by a crisp seam and a scrubbable ink handle. Quiet corner pills name each side and step out of the way before the divider reaches them. It belongs to Depth.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. Dragging tracks the pointer 1:1 across the frame; clicking a spot, using arrow keys or double-clicking to center glides the divider on Depth's responsive spring. Pressing the handle shrinks it to 0.96. Under reduced motion every move lands at once.",
};

export const docs: PageDocs = {
  components: ["compare"],
  exports: ["Compare"],
  usage: `import { Compare } from "@/components/compare";

<Compare
  beforeLabel="Wireframe"
  afterLabel="Final"
  before={<img src="/draft.png" alt="" className="size-full object-cover" />}
  after={<img src="/final.png" alt="" className="size-full object-cover" />}
/>`,
  use: [
    "Portfolio case studies, design reviews or photo grading where scrubbing across the exact same frame tells the whole story.",
    "Comparing a monochrome draft, wireframe or raw exposure against its finished render.",
  ],
  skip: [
    "Another world's page. Compare belongs to Depth's white paper on the grey ground, and needs data-material=\"flat\" on <html>.",
    "Two frames with different crops or aspect ratios — misaligned edges make scrubbing noisy.",
    "Comparing three or more states at once. Use a segmented control or cover picker instead.",
  ],
  keyboard: [
    [["Tab"], "Moves focus directly onto the divider handle."],
    [["←", "→"], "Moves the divider 5% left or right (hold Shift for 1% steps)."],
    [["Page Up", "Page Down"], "Moves the divider 10% at a time."],
    [["Home", "End"], "Reveals 100% of one side or the other."],
  ],
  a11y: [
    "The divider handle is a native slider (role=\"slider\", 0 to 100) with spoken proportions (\"50% Sketch, 50% Studio\").",
    "The comparison frames are decorative inside the slider; name the comparison with the `label` prop and pass descriptive `beforeLabel` and `afterLabel`.",
    "Touch dragging uses touch-action: pan-y so vertical page scrolling never gets trapped.",
    "Under reduced motion every movement lands immediately.",
  ],
};

/* ---------- Artwork: a crisp editorial study in two passes (wireframe blueprint vs sunlit finish) ---------- */

function StudioDraftFrame() {
  return (
    <div className="relative size-full bg-block text-fg">
      <svg viewBox="0 0 640 400" className="block size-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {/* Subtle drafting grid */}
        <g stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" fill="none">
          {[80, 160, 240, 320, 400, 480, 560].map((x) => (
            <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="400" />
          ))}
          {[80, 160, 240, 320].map((y) => (
            <line key={`h-${y}`} x1="0" y1={y} x2="640" y2={y} />
          ))}
        </g>
        {/* Architectural arch & sunlit hills in clean drafting contours */}
        <g stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.75" fill="none" strokeDasharray="5 5">
          <circle cx="430" cy="128" r="52" />
          <path d="M 0 310 Q 175 180 315 268 T 640 226" />
          <path d="M 0 348 Q 220 245 415 318 T 640 296" />
        </g>
        <g stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" fill="none">
          <path d="M 192 330 V 188 A 88 88 0 0 1 368 188 V 330 Z" />
          <path d="M 224 330 V 196 A 56 56 0 0 1 336 196 V 330" />
          <line x1="156" y1="330" x2="484" y2="330" />
        </g>
        {/* Dimension ticks */}
        <g stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.25">
          <line x1="192" y1="74" x2="368" y2="74" />
          <line x1="192" y1="68" x2="192" y2="80" />
          <line x1="368" y1="68" x2="368" y2="80" />
        </g>
      </svg>
    </div>
  );
}

function StudioFinalFrame() {
  const uid = useId().replace(/[^\w-]/g, "");
  return (
    <div
      className="relative size-full"
      style={{ background: "linear-gradient(155deg, #efe7da 0%, #d8cbb6 52%, #b9a489 100%)" }} // matter-allow: artwork, warm paper print backdrop
    >
      <svg viewBox="0 0 640 400" className="block size-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-hill-back`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b6e4e" /* matter-allow: artwork, bamboo hill */ />
            <stop offset="100%" stopColor="#234330" /* matter-allow: artwork, deep bamboo */ />
          </linearGradient>
          <linearGradient id={`${uid}-hill-front`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e3529" /* matter-allow: artwork, foreground ridge */ />
            <stop offset="100%" stopColor="#13211a" /* matter-allow: artwork, shadow ridge */ />
          </linearGradient>
          <linearGradient id={`${uid}-arch`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#faf6ef" /* matter-allow: artwork, sunlit plaster */ />
            <stop offset="100%" stopColor="#e3d7c3" /* matter-allow: artwork, shaded plaster */ />
          </linearGradient>
          <linearGradient id={`${uid}-inner`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#27476e" /* matter-allow: artwork, twilight indigo */ />
            <stop offset="100%" stopColor="#6993b2" /* matter-allow: artwork, horizon sky */ />
          </linearGradient>
        </defs>
        {/* Warm sun disc */}
        <circle cx="430" cy="128" r="52" fill="#e58f4e" /* matter-allow: artwork, warm sun */ />
        {/* Layered hills */}
        <path d="M 0 310 Q 175 180 315 268 T 640 226 L 640 400 L 0 400 Z" fill={`url(#${uid}-hill-back)`} />
        <path d="M 0 348 Q 220 245 415 318 T 640 296 L 640 400 L 0 400 Z" fill={`url(#${uid}-hill-front)`} />
        {/* Sunlit architectural arch */}
        <path d="M 192 330 V 188 A 88 88 0 0 1 368 188 V 330 Z" fill={`url(#${uid}-arch)`} />
        <path d="M 224 330 V 196 A 56 56 0 0 1 336 196 V 330 Z" fill={`url(#${uid}-inner)`} />
        {/* Ground shadow bar */}
        <rect x="156" y="330" width="328" height="6" rx="3" fill="#13211a" fillOpacity="0.28" /* matter-allow: artwork, ground line */ />
      </svg>
    </div>
  );
}

/* ---------- Second demo: Wireframe UI vs Finished Flat UI ---------- */

function UiSkeletonFrame() {
  return (
    <div className="flex size-full items-center justify-center bg-canvas p-6">
      <div className="grid w-full max-w-xs gap-3 rounded-surface bg-surface-1 p-5">
        <div className="flex h-5 items-center justify-between gap-3">
          <div className="h-3.5 w-24 rounded-pill bg-block" />
          <div className="h-3.5 w-14 rounded-pill bg-block" />
        </div>
        <div className="flex h-11 items-center">
          <div className="h-9 w-28 rounded-pill bg-block" />
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="h-8 rounded-pill bg-block" />
          <div className="h-8 rounded-pill bg-block" />
          <div className="h-8 rounded-pill bg-block" />
        </div>
      </div>
    </div>
  );
}

function UiFinishedFrame() {
  return (
    <div className="flex size-full items-center justify-center bg-canvas p-6">
      <div className="grid w-full max-w-xs gap-3 rounded-surface bg-surface-1 p-5 text-fg">
        <div className="flex h-5 items-center justify-between gap-3">
          <span className="text-small font-label text-fg">Reads this week</span>
          <span className="text-caption font-normal text-fg-muted">Up 18%</span>
        </div>
        <div className="flex h-11 items-center">
          <p className="text-figure-lg leading-none tabular-nums text-fg">1,204</p>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1 text-center text-caption font-label">
          <span className="flex h-8 items-center justify-center rounded-pill bg-fg text-canvas">Week</span>
          <span className="flex h-8 items-center justify-center rounded-pill bg-block text-fg">Month</span>
          <span className="flex h-8 items-center justify-center rounded-pill bg-block text-fg">Year</span>
        </div>
      </div>
    </div>
  );
}

function CompareDemo() {
  return <Compare beforeLabel="Sketch" afterLabel="Final" before={<StudioDraftFrame />} after={<StudioFinalFrame />} label="Compare sketch and final print" />;
}

/** Self-running tile: sweeps cleanly across the seam until a hand arrives. */
const RUN_STOPS = [50, 74, 28, 56] as const;

function CompareTile() {
  const [pct, setPct] = useState<number>(RUN_STOPS[0]);
  const run = useSelfRun((n) => setPct(RUN_STOPS[(n + 1) % RUN_STOPS.length]!), { every: 1900, first: 900 });
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <Compare
        beforeLabel="Sketch"
        afterLabel="Final"
        before={<StudioDraftFrame />}
        after={<StudioFinalFrame />}
        value={pct}
        onValueChange={setPct}
        label="Compare sketch and final print"
      />
    </div>
  );
}

function UiCompareDemo() {
  return (
    <Compare
      beforeLabel="Wireframe"
      afterLabel="Finished"
      defaultValue={46}
      before={<UiSkeletonFrame />}
      after={<UiFinishedFrame />}
      label="Compare wireframe and finished card"
    />
  );
}

export default function ComparePage() {
  return (
    <Page meta={meta} docs={docs} tile={<CompareTile />}>
      <Stage
        title="Sketch to final"
        tier="responsive"
        code="CompareDemo"
        caption="Drag the ink handle, click anywhere across the frame, or use the arrow keys. Double-click to return to center. Corner labels step out of the way before the divider reaches them."
      >
        <CompareDemo />
      </Stage>

      <Stage
        title="Wireframe to interface"
        tier="responsive"
        code="UiCompareDemo"
        caption="Pass any React nodes — two images, two canvases, or a wireframe beside the rendered component."
      >
        <UiCompareDemo />
      </Stage>

      <TryIt
        of="Compare"
        component={Compare}
        props={{ beforeLabel: "Sketch", afterLabel: "Final", before: <StudioDraftFrame />, after: <StudioFinalFrame /> }}
        controls={["beforeLabel", "afterLabel", "aspect"]}
      />
    </Page>
  );
}
