/**
 * The home page's headline, on two lines: "Every [part]" over "has a world view.", with a real part standing in for the
 * word. Every few seconds the next part takes its place in the next world, so the parts and the worlds mix, and each
 * leaves and arrives in its own world's way. It starts in the world the page is in, and again when that changes. The words
 * stay in the page's world. It waits under a pointer or focus, stops for good at the first press (the part you use is
 * yours) and at Pause, and never moves by itself under reduced motion, where Next part steps through instead.
 */
import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { Button } from "@/components/button";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { Input } from "@/components/input";
import { Segmented } from "@/components/segmented";
import { Select } from "@/components/select";
import { MaterialProvider, OverlayRoot } from "@/motion";
import { GROW, useDealMotion, type Timing } from "@/motion/deal";
import { inWords } from "@/motion/words";
import { useDark } from "./customize-state";
import { CopyStatus, useCopy } from "./docs/copy";
import { installCommand } from "./docs/copy-prompt";
import { MATERIALS, type Material } from "./look";
import { navigate } from "./route";
import { worldScope } from "./specimen";

/* The slot's lineup: parts that read as one word in a line of display type, at the height of its letters. Nothing follows
   the slot on its line, so the button is as wide as its word and the rest stand whole at WORD's width in every world. */
const LINEUP: readonly { part: string; Render: () => ReactNode }[] = [
  { part: "Button", Render: () => <Merge /> },
  { part: "Select", Render: () => <Select aria-label="Sample choice" defaultValue="list" options={[{ value: "list", label: "List" }, { value: "grid", label: "Grid" }]} /> },
  { part: "Input", Render: () => <Input aria-label="Sample field" defaultValue="page" /> },
  { part: "Segmented", Render: () => <Segmented className="w-full" label="Sample half of the day" defaultValue="am" options={[{ value: "am", label: "AM" }, { value: "pm", label: "PM" }]} /> },
];
/* Narrower, Device's Select cuts its word, Heat's Segmented its second one and Depth's stacks. */
const WORD = "flex w-32 items-center *:w-full";
const STEP_MS = 3200;

function Merge() {
  const [done, setDone] = useState(false);
  return (
    <Button variant="primary" className="justify-self-start" onClick={() => setDone((v) => !v)}>
      {done ? "Merged" : "Merge"}
    </Button>
  );
}

const QUIET =
  "matter-target relative inline-flex min-h-7 items-center rounded-control text-small text-fg-muted underline decoration-line underline-offset-4 cursor-pointer " +
  "select-none [-webkit-tap-highlight-color:transparent] hover:text-fg pointer-coarse:min-h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/** One part in one world, whatever world the page is in. What it opens is drawn in that world too. */
function InWorld({ world, children }: { world: Material; children: ReactNode }) {
  const [overlays, setOverlays] = useState<HTMLElement | null>(null);
  const { attributes, className } = worldScope(world, useDark());
  return (
    <MaterialProvider material={world}>
      <OverlayRoot container={overlays}>
        <span {...attributes} className={`${WORD} text-body ${className}`}>
          {children}
        </span>
        {createPortal(<div ref={setOverlays} {...attributes} className={className} />, document.body)}
      </OverlayRoot>
    </MaterialProvider>
  );
}

/** Four parts and seven worlds share no factor, so one step in each goes through all 28 pairs before one comes back. */
const worldAt = (start: Material, steps: number) =>
  MATERIALS[(MATERIALS.findIndex((m) => m.id === start) + steps) % MATERIALS.length]!.id;

export function HomeHeadline({ world: page }: { world: Material }) {
  const { ref, step, next, paused, setPaused, hold, reduced } = useCycle<HTMLSpanElement>(STEP_MS);

  /* The part that leaves stays drawn over the slot until its world has taken it away. The first one is simply there. */
  const [leaving, setLeaving] = useState<{ part: number; world: Material; key: number } | null>(null);
  const [from, setFrom] = useState({ page, step });
  const [shown, setShown] = useState({ step, world: page });
  const start = from.page === page ? from : { page, step };
  if (start !== from) setFrom(start);
  const world = worldAt(page, step - start.step);
  const part = step % LINEUP.length;
  if (shown.step !== step || shown.world !== world) {
    setShown({ step, world });
    setLeaving(reduced || shown.step === step ? null : { part: shown.step % LINEUP.length, world: shown.world, key: step });
  }
  const Part = LINEUP[part]!.Render;
  const Gone = leaving && LINEUP[leaving.part]!.Render;

  return (
    /* Not a <header>: the page has one, the bar above, and this is the top of its content. */
    <div className="pt-12 pb-21 sm:pt-26 sm:pb-32 lg:pt-36 lg:pb-42">
      {/* Pause stands at the end of the headline's second line. On a phone it takes the room beside the part, so it never
          takes a row of its own. */}
      <div className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3 max-sm:[&>button]:absolute max-sm:[&>button]:right-0 max-sm:[&>button]:top-4">
        <h1 id="page-systems" tabIndex={-1} aria-label="Every part has a world view." className="home-headline grid gap-y-1.5 text-fg outline-none">
          {/* "Every" is cut to its capital, so the part centers on the letters whatever the world's face puts round them.
              The word is low letters and a tail after that, so by eye the middle is a little under the capital's. */}
          <span className="flex min-h-[1.15em] flex-wrap items-center gap-x-[0.28em]">
            <span className="[text-box:trim-both_cap_alphabetic]">Every</span>
            <span ref={ref} data-headline-part={LINEUP[part]!.part} data-headline-world={world} {...hold} onPointerDown={() => setPaused(true)} className="relative top-0.5 inline-flex h-12 items-center lg:top-0.75 text-body tracking-normal">
              {Gone && (
                <span key={`out-${leaving.key}`} aria-hidden="true" inert className="absolute inset-0 flex items-center">
                  <InWorld world={leaving.world}>
                    <Arrive phase="out" onDone={() => setLeaving(null)}>
                      <Gone />
                    </Arrive>
                  </InWorld>
                </span>
              )}
              <InWorld key={step} world={world}>
                <Arrive phase={reduced || step === 0 ? "rest" : "in"}>
                  <Part />
                </Arrive>
              </InWorld>
            </span>
          </span>
          <span>has a world view.</span>
        </h1>
        {reduced ? (
          <button type="button" onClick={next} className={QUIET}>
            Next part
          </button>
        ) : (
          <button type="button" onClick={() => setPaused((v) => !v)} className={QUIET}>
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * What this is, the one command that adds a part in the world shown, and the way to the rest, all at the small size. The
 * page puts it at the end of the worlds' row, or on its own line above that row where the two do not fit side by side.
 * On one line the command is what gives: it fades out, scrolls, and Copy takes the whole of it.
 */
export function HomeInstall({ world, className }: { world: Material; className: string }) {
  const command = installCommand("button", world);
  const [state, copy] = useCopy(command);
  return (
    <div className={`min-w-0 items-center gap-2 sm:gap-3 ${className}`}>
      <p className="mr-auto text-small text-fg-muted max-lg:basis-full lg:shrink-0">
        React and Tailwind components in {inWords(MATERIALS.length)} worlds
      </p>
      <div className="flex h-control-sm min-w-0 items-center gap-1 rounded-control bg-[color-mix(in_oklab,var(--fg)_5.5%,transparent)] pl-3 max-lg:flex-1 pointer-coarse:h-control-md has-[pre:focus-visible]:outline-(length:--focus-width) has-[pre:focus-visible]:outline-offset-(--focus-gap) has-[pre:focus-visible]:outline-focus">
        <pre
          tabIndex={0}
          role="group"
          aria-label="Add a component"
          className="min-w-0 flex-1 overflow-x-auto font-mono text-caption text-fg [scrollbar-width:none] focus-visible:outline-none [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)] [&>code]:pr-6"
        >
          <code>{command}</code>
        </pre>
        <Button icon={state === "copied" ? <CheckIcon /> : <CopyIcon />} variant="ghost" size="sm" aria-label="Copy the whole command" className="text-fg-muted" onClick={() => copy(command)} />
        <CopyStatus state={state} />
      </div>
      <Button variant="primary" size="sm" onClick={() => navigate(`${world}/components`)}>
        Browse components
      </Button>
    </div>
  );
}

/**
 * A count that goes up by one every `stepMs`, for a rotation. It stops for any reason a person could have:
 * a hand or focus on the thing (spread `hold` on it), the Pause button (`paused`), the thing off screen or in a hidden
 * tab, and reduced motion, under which it never runs. `ref` goes on the element whose visibility counts.
 */
function useCycle<E extends HTMLElement>(stepMs: number) {
  /* The visitor's own setting, not the world's: Plain moves nothing, but its parts still change, with a plain cut. */
  const reduced = useReducedMotion() ?? false;
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [away, setAway] = useState(false);
  const ref = useRef<E>(null);

  useEffect(() => {
    if (reduced || paused || held || away) return;
    const id = window.setTimeout(() => setStep((n) => n + 1), stepMs);
    return () => window.clearTimeout(id);
  }, [reduced, paused, held, away, step, stepMs]);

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
  return { ref, step, next: () => setStep((n) => n + 1), paused, setPaused, hold, reduced };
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
      matte: [[[{ transform: `scale(${GROW})` }, { transform: "none" }], inn ? m.spring : m.exit], [[{ opacity: 0 }, { opacity: 1 }], inn ? m.appear : m.exit]],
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
    <span ref={el} className="inline-grid origin-left">
      {children}
    </span>
  );
}
