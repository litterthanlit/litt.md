/**
 * The home page's headline: "Every [part] has a world view.", with a real part standing in for the word. The part changes
 * for the next one every few seconds, always in the world the page is in, and leaves and arrives in that world's own way.
 * It waits under a pointer or focus, stops for good at the first press (the part you use is yours) and at Pause, and
 * never moves by itself under reduced motion, where Next part steps through instead.
 */
import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode, type RefObject } from "react";
import { useReducedMotion } from "motion/react";
import { Button } from "@/components/button";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { Input } from "@/components/input";
import { Segmented } from "@/components/segmented";
import { Switch } from "@/components/switch";
import { GROW, useDealMotion, type Timing } from "@/motion/deal";
import { inWords } from "@/motion/words";
import { CopyStatus, useCopy } from "./docs/copy";
import { installCommand } from "./docs/copy-prompt";
import { MATERIALS, type Material } from "./look";
import { navigate } from "./route";

/* The slot's lineup: parts small enough to read as one word in a line of display type. */
/* `zoom` draws a part at the headline's size on a wide screen; the wider parts take less, so all four fit one slot. */
const LINEUP: readonly { part: string; zoom: string; Render: () => ReactNode }[] = [
  { part: "Button", zoom: "lg:[zoom:1.25] xl:[zoom:1.62]", Render: () => <Merge /> },
  { part: "Switch", zoom: "lg:[zoom:1.25] xl:[zoom:1.62]", Render: () => <Switch className="w-max! [&>div]:gap-x-0" label={<span className="sr-only">Sample switch</span>} defaultChecked /> },
  { part: "Input", zoom: "lg:[zoom:1.25] xl:[zoom:1.5]", Render: () => <Input aria-label="Sample field" defaultValue="page" className="w-28!" /> },
  { part: "Segmented", zoom: "lg:[zoom:1.2] xl:[zoom:1.3]", Render: () => <Segmented label="Sample view" defaultValue="day" options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }]} /> },
];
const STEP_MS = 3200;

function Merge() {
  const [done, setDone] = useState(false);
  return (
    <Button size="lg" variant="primary" onClick={() => setDone((v) => !v)}>
      {done ? "Merged" : "Merge"}
    </Button>
  );
}

const QUIET =
  "matter-target relative inline-flex min-h-7 items-center rounded-control text-small text-fg-muted underline decoration-line underline-offset-4 cursor-pointer " +
  "select-none [-webkit-tap-highlight-color:transparent] hover:text-fg pointer-coarse:min-h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

export function HomeHeadline({ world }: { world: Material }) {
  const { ref, index, next, paused, setPaused, hold, reduced } = useCycle<HTMLSpanElement>(LINEUP.length, STEP_MS);

  /* The part that leaves stays drawn over the slot until its world has taken it away. The first one is simply there. */
  const [leaving, setLeaving] = useState<{ at: number; key: number } | null>(null);
  const [shown, setShown] = useState({ at: index, swaps: 0 });
  if (shown.at !== index) {
    setShown({ at: index, swaps: shown.swaps + 1 });
    setLeaving(reduced ? null : { at: shown.at, key: shown.swaps + 1 });
  }
  const { word, rest } = useCloseUp(ref, index);
  const Part = LINEUP[index]!.Render;
  const zoom = LINEUP[index]!.zoom;
  const Gone = leaving && LINEUP[leaving.at]!.Render;

  return (
    /* Not a <header>: the page has one, the bar above, and this is the top of its content. */
    <div className="grid grid-cols-[minmax(0,1fr)] gap-y-4 sm:gap-y-8 sm:pt-10 sm:pb-2 lg:pt-12">
      {/* Pause stands on the headline's line where there is room. On a phone it takes the room beside the part, and between
          the two it sits above the line's end, so it never takes a row of its own. */}
      <div className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3 max-xl:[&>button]:absolute max-xl:[&>button]:right-0 max-sm:[&>button]:top-4 sm:max-xl:[&>button]:-top-8">
        <h1 id="page-systems" tabIndex={-1} aria-label="Every part has a world view." className="home-headline flex flex-wrap items-center gap-x-[0.28em] gap-y-1.5 text-fg outline-none">
          <span className="flex items-center gap-x-[0.28em]">
            <span>Every</span>
            {/* One size, wider than any part, so no line breaks anew as the parts change; useCloseUp closes what a part leaves. */}
            <span ref={ref} data-headline-part={LINEUP[index]!.part} {...hold} onPointerDown={() => setPaused(true)} className="relative inline-flex h-14 w-36 items-center justify-start font-sans text-body tracking-normal sm:w-44 xl:h-24 xl:w-42">
              {Gone && (
                <span key={`out-${leaving.key}`} aria-hidden="true" inert className={"absolute inset-0 flex items-center justify-start " + LINEUP[leaving.at]!.zoom}>
                  <Arrive phase="out" onDone={() => setLeaving(null)}>
                    <Gone />
                  </Arrive>
                </span>
              )}
              <span ref={word} className={"flex " + zoom}>
                <Arrive key={`in-${shown.swaps}`} phase={reduced || shown.swaps === 0 ? "rest" : "in"}>
                  <Part />
                </Arrive>
              </span>
            </span>
          </span>
          <span ref={rest} className="data-ready:transition-[translate] duration-(--dur-responsive) ease-responsive motion-reduce:transition-none">
            has a world view.
          </span>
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
      <Get world={world} />
    </div>
  );
}

/**
 * The words after the part close up to the part shown: they are drawn back over the room its slot has spare, when they
 * share its line. They are moved, not laid out again, so no line breaks anew while someone reads; they glide on the
 * world's responsive tier, which is nothing under Plain.
 */
function useCloseUp(slot: RefObject<HTMLElement | null>, part: number) {
  const word = useRef<HTMLSpanElement>(null);
  const rest = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const [box, shown, after] = [slot.current, word.current, rest.current];
    if (!box || !shown || !after) return;
    let frame = 0;
    const close = () => {
      const a = box.getBoundingClientRect();
      const spare = after.getBoundingClientRect().top < a.bottom ? Math.max(0, a.width - shown.getBoundingClientRect().width) : 0;
      after.style.translate = `${-spare}px`;
    };
    const ro = new ResizeObserver(() => {
      close();
      /* The first place is taken at once: only a change after it glides. */
      frame = requestAnimationFrame(() => after.setAttribute("data-ready", ""));
    });
    close();
    ro.observe(box);
    ro.observe(shown);
    ro.observe(box.closest("h1")!);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [slot, part]);
  return { word, rest };
}

/* What this is, the one command that adds a part in the world shown, and the way to the rest. */
function Get({ world }: { world: Material }) {
  const command = installCommand("button", world);
  const [state, copy] = useCopy(command);
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <p className="mr-auto basis-full text-body text-fg-muted sm:text-[1.25rem] sm:leading-7 sm:tracking-[-0.012em] lg:basis-auto">
        React and Tailwind components in {inWords(MATERIALS.length)} worlds
      </p>
      <div className="flex h-control-md max-w-full min-w-0 items-center gap-2.5 rounded-control bg-[color-mix(in_oklab,var(--fg)_5.5%,transparent)] pr-1 pl-4 max-sm:basis-full has-[pre:focus-visible]:outline-(length:--focus-width) has-[pre:focus-visible]:outline-offset-(--focus-gap) has-[pre:focus-visible]:outline-focus">
        {/* Where the command is wider than the row it fades out, and scrolls: its end clears the fade. */}
        <pre
          tabIndex={0}
          role="group"
          aria-label="Add a component"
          className="min-w-0 flex-1 overflow-x-auto font-mono text-small text-fg focus-visible:outline-none max-sm:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] max-sm:[&>code]:pr-8"
        >
          <code>{command}</code>
        </pre>
        <Button icon={state === "copied" ? <CheckIcon /> : <CopyIcon />} variant="ghost" size="sm" aria-label="Copy the whole command" className="text-fg-muted" onClick={() => copy(command)} />
        <CopyStatus state={state} />
      </div>
      <Button variant="primary" onClick={() => navigate(`${world}/components`)}>
        Browse components
      </Button>
    </div>
  );
}

/**
 * A rotation through `length` steps, one every `stepMs`, over and over. It stops for any reason a person could have:
 * a hand or focus on the thing (spread `hold` on it), the Pause button (`paused`), the thing off screen or in a hidden
 * tab, and reduced motion, under which it never runs. `ref` goes on the element whose visibility counts.
 */
function useCycle<E extends HTMLElement>(length: number, stepMs: number) {
  /* The visitor's own setting, not the world's: Plain moves nothing, but its parts still change, with a plain cut. */
  const reduced = useReducedMotion() ?? false;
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
  return { ref, index, next: () => setIndex((i) => (i + 1) % length), paused, setPaused, hold, reduced };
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
    <span ref={el} className="inline-flex origin-left">
      {children}
    </span>
  );
}
