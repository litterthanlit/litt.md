/**
 * The home page's headline, on two lines: "Every [part]" over "has a world view.", with a real part standing in for the
 * word. Every few seconds the next part takes its place in the next world, two parts to a world, and each leaves and
 * arrives in its own world's way. It starts with the first part of the world the page is in, and again when that changes.
 * The words stay in the page's world. It waits under a pointer or focus, stops for good at the first press (the part you use is
 * yours) and at Pause, and never moves by itself under reduced motion, where Next part steps through instead.
 */
import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { Avatar, AvatarGroup } from "@/components/avatar";
import { Button } from "@/components/button";
import { Checkbox } from "@/components/checkbox";
import { CodeInput } from "@/components/code-input";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { NumberField } from "@/components/number-field";
import { Segmented } from "@/components/segmented";
import { SevenSegment } from "@/components/seven-segment";
import { Slider } from "@/components/slider";
import { Sparkline } from "@/components/sparkline";
import { Switch } from "@/components/switch";
import { MaterialProvider, OverlayRoot } from "@/motion";
import { GROW, useDealMotion, type Timing } from "@/motion/deal";
import { inWords } from "@/motion/words";
import { useDark } from "./customize-state";
import { CopyStatus, useCopy } from "./docs/copy";
import { installCommand } from "./docs/copy-prompt";
import { MATERIALS, type Material } from "./look";
import { navigate } from "./route";
import { worldScope } from "./specimen";

type Entry = { part: string; world: Material; Render: () => ReactNode };

/* The slider's own label row is left to a screen reader: the line has room for the track alone. */
const TRACK = "w-40 [&>div>div:first-child]:hidden";
/* So is the code's label, and the empty line it keeps for an error is taken back, so its cells center. */
const CODE = "-mb-6.5 w-40 [&_label]:sr-only";
const TREND = [12, 18, 14, 22, 19, 28, 24, 31, 27, 38, 33, 42];

/* The slot's lineup: the worlds in the row's order, twice, each time with a part that world draws like no other. Two
   that follow each other differ in kind, shape and color. Each is at most 10rem wide, which a phone has room for. */
const LINEUP: readonly Entry[] = [
  { world: "matte", part: "Button", Render: () => <Press idle="Merge" done="Merged" /> },
  { world: "press", part: "Switch", Render: () => <div className="w-max [&>div]:gap-x-0 [&_label]:sr-only"><Switch label="Sample switch" defaultChecked /></div> },
  { world: "flat", part: "Slider", Render: () => <div className={TRACK}><Slider label="Sample level" defaultValue={64} /></div> },
  { world: "device", part: "SevenSegment", Render: () => <SevenSegment value={64} digits={3} label="Sample reading" /> },
  { world: "plain", part: "Checkbox", Render: () => <Checkbox label="Done" defaultChecked /> },
  { world: "rack", part: "Button", Render: () => <Press idle="Play" done="Stop" /> },
  { world: "heat", part: "Sparkline", Render: () => <div className="w-40"><Sparkline label="Sample trend" values={TREND} height={44} /></div> },
  { world: "matte", part: "AvatarGroup", Render: () => <AvatarGroup size="lg"><Avatar name="Ana Ruiz" /><Avatar name="Tom Bell" /><Avatar name="Mia Koh" /></AvatarGroup> },
  { world: "press", part: "Button", Render: () => <Press idle="Publish" done="Published" /> },
  { world: "flat", part: "Segmented", Render: () => <Segmented className="w-max" label="Sample half of the day" defaultValue="am" options={[{ value: "am", label: "AM" }, { value: "pm", label: "PM" }]} /> },
  { world: "device", part: "NumberField", Render: () => <NumberField aria-label="Sample count" defaultValue={12} className="w-36" /> },
  { world: "plain", part: "Slider", Render: () => <div className={TRACK}><Slider label="Sample level" defaultValue={64} /></div> },
  { world: "rack", part: "Sparkline", Render: () => <div className="w-36"><Sparkline label="Sample trend" values={TREND} height={44} /></div> },
  { world: "heat", part: "CodeInput", Render: () => <CodeInput className={CODE} label="Sample code" length={4} defaultValue="424" /> },
];
const STEP_MS = 3200;

/** A button that does what it says, and says so. */
function Press({ idle, done }: { idle: string; done: string }) {
  const [on, setOn] = useState(false);
  return (
    <Button variant="primary" className="justify-self-start" onClick={() => setOn((v) => !v)}>
      {on ? done : idle}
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
        <span {...attributes} className={`flex items-center text-body ${className}`}>
          {children}
        </span>
        {createPortal(<div ref={setOverlays} {...attributes} className={className} />, document.body)}
      </OverlayRoot>
    </MaterialProvider>
  );
}

/** Where the lineup stands after so many steps from a world's first part. */
const entryAt = (start: Material, steps: number) => LINEUP[(LINEUP.findIndex((e) => e.world === start) + steps) % LINEUP.length]!;

export function HomeHeadline({ world: page }: { world: Material }) {
  const { ref, step, next, paused, setPaused, hold, reduced } = useCycle<HTMLSpanElement>(STEP_MS);

  /* The part that leaves stays drawn over the slot until its world has taken it away. The first one is simply there. */
  const [leaving, setLeaving] = useState<{ entry: Entry; key: number } | null>(null);
  const [from, setFrom] = useState({ page, step });
  const [shown, setShown] = useState({ step, entry: entryAt(page, 0) });
  const start = from.page === page ? from : { page, step };
  if (start !== from) setFrom(start);
  const entry = entryAt(page, step - start.step);
  if (shown.step !== step || shown.entry !== entry) {
    setShown({ step, entry });
    setLeaving(reduced || shown.step === step ? null : { entry: shown.entry, key: step });
  }
  const { part, world, Render: Part } = entry;
  const Gone = leaving?.entry.Render;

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
            <span ref={ref} data-headline-part={part} data-headline-world={world} {...hold} onPointerDown={() => setPaused(true)} className="relative top-0.5 inline-flex h-12 items-center lg:top-0.75 text-body tracking-normal">
              {leaving && Gone && (
                <span key={`out-${leaving.key}`} aria-hidden="true" inert className="absolute inset-0 flex items-center">
                  <InWorld world={leaving.entry.world}>
                    <Arrive phase="out" onDone={() => setLeaving(null)}>
                      <Gone />
                    </Arrive>
                  </InWorld>
                </span>
              )}
              <InWorld key={`${step} ${LINEUP.indexOf(entry)}`} world={world}>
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
