import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { RetryIcon } from "@/components/icons";
import {
  Timeline,
  TimelineBar,
  TimelinePhase,
  TimelineResult,
  TimelineStep,
  type TimelineHue,
  type TimelineStatus,
} from "@/components/timeline";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "timeline",
  title: "Timeline",
  lede: "The steps of a run, in order.",
  order: 9.06,
  group: "Data",
  worlds: ["press", "device", "plain", "rack", "heat"],
  verbs: ["hover"],
  summary:
    "The steps of a run in order: when each started, a status icon on a hairline rail, a label and how long it took, grouped into phases. In a proportional timeline a long step draws its time as a bar on the rail in its phase's color, with the last run beside it. A strip shows the whole run at a glance. Nothing moves.",
  fun: "Steps pop as they change, checks draw in, a failure shakes once, and a run that goes live celebrates.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["timeline"],
  exports: ["Timeline", "TimelinePhase", "TimelineStep", "TimelineResult", "TimelineBar"],
  usage: `import { Timeline, TimelinePhase, TimelineStep, TimelineResult, TimelineBar } from "@/components/timeline";

// The list: phases hold steps. "at" is the step's start on the run's clock.
// A phase's hue says which phase it is, here and in the strip.
<Timeline label="Update pricing page, deploy steps" proportional>
  <TimelinePhase label="Build" duration={24} hue="blue">
    <TimelineStep at="00:00" label="Clone repository" status="done" seconds={2} />
    <TimelineStep at="00:02" label="Restore build cache" status="skipped" />
    <TimelineStep at="00:02" label="Run build commands" status="done" seconds={19} previousSeconds={31} />
  </TimelinePhase>
  <TimelinePhase label="Deploy" duration={18} hue="teal">
    <TimelineStep at="00:24" label="Upload build output" status="done" seconds={12} previousSeconds={21} />
  </TimelinePhase>
  <TimelineResult tone="success" label="Live on atelier-nord.com" total={42} />
</Timeline>

// The strip takes data, not children. Feed it the same array as the list.
<TimelineBar
  label="Update pricing page"
  phases={[
    { label: "Build", hue: "blue", steps: [{ label: "Run build commands", seconds: 19, status: "done" }] },
    { label: "Deploy", hue: "teal", steps: [{ label: "Upload build output", seconds: 12, status: "done" }] },
  ]}
/>`,
  use: [
    "A run has steps in order and people want to know how long each took: a deploy, a build, an import, a publish. The list says what happened and when, and the result says how it ended.",
    "Where the time went matters. Turn on `proportional` and the long steps draw themselves as bars on the rail, so the eye lands on the slow one.",
    "You have last run's numbers. Give a step `previousSeconds` and a pale bar shows how it compared, with \"was 31s\" under it.",
    "The whole run should read in one glance, beside the list or on a card of its own. TimelineBar draws it as a strip, and a phase's hue says which part is which.",
    "The run is still going. A running step is a half-filled circle that stays still, and the steps after it are pending.",
  ],
  skip: [
    "The steps are a checklist the person ticks off. Use a Checkbox group, because nothing here takes input.",
    "The events happen over days or months and each has a long description. Use a List, which has room for a title and a line.",
    "You need to compare many runs, or see the trend of one number over time. Use a Chart, or a Table when the numbers matter more than the shape.",
    "You want a step to animate while it works: a spinner, a pulse, a bar that fills. Matter does not animate a status. A running step is a half-filled circle and the words say the rest.",
    "More than five phases. The hues are five and never repeat, so a longer run groups its phases or leaves some without a hue.",
  ],
  a11y: [
    "The timeline is an ordered list with its own name, and each phase has a nested list named by its heading. A step reads in order: \"00:02, Run build commands, done, 19 seconds\". The visual \"19s\" is hidden from screen readers and replaced by the spoken form.",
    "Status is never color alone. Each icon has its own shape (a check, a half circle, an empty circle, a dashed circle, an x), and a hidden word says the same: done, running, pending, skipped or failed. A skipped step also says \"skipped\" at the end of its row.",
    "A result is read with its tone, as \"Live on atelier-nord.com, success\" or \"Build failed, error\", so the green and the red are never the only news.",
    "The rail, the bars and the ghost bar are decoration and hidden from screen readers. The seconds are in the text, so the bars add nothing a person has to see.",
    "TimelineBar is a picture. It is role=\"img\" with a summary, such as \"Update pricing page: Build 24 seconds, Deploy 18 seconds, 42 seconds in all\", and a failed run adds where it failed. Its segments are not focusable, because it always sits beside a Timeline or a table that lists the same steps, and those are where a keyboard and a screen reader get each one. Do not use the strip on its own.",
    "Hovering a segment shows its label and time in the tooltip, Esc hides it, and a touch pins it until the next touch elsewhere. The tooltip repeats the list, so it is hidden from screen readers.",
    "A failed segment is danger and the other segments take their phase's hue. Neither is the only signal: the list beside the strip shows the failed icon and says \"failed\".",
    "Text is the small size or the caption in fg, fg-muted or fg-subtle, which pass 4.5:1 on a card in both themes. Nothing here moves, so there is nothing to reduce under reduced motion.",
    "The columns measure the list, not the window. On a narrow container the start column shrinks and the labels wrap, so nothing scrolls sideways.",
  ],
};

/* ---------------------------------------------------------------- data

   One array per demo feeds the strip and the list, so they cannot disagree. A skipped step has no seconds and
   a step that has not run has none either. "was" is the last run's time. */

type DemoStep = { label: string; seconds: number; status: TimelineStatus; was?: number };
type DemoPhase = { label: string; hue: TimelineHue; steps: DemoStep[] };

const DEPLOY: DemoPhase[] = [
  {
    label: "Build",
    hue: "blue",
    steps: [
      { label: "Clone repository", seconds: 2, status: "done" },
      { label: "Restore build cache", seconds: 0, status: "skipped" },
      { label: "Run build commands", seconds: 19, status: "done", was: 31 },
      { label: "Collect build output", seconds: 3, status: "done" },
    ],
  },
  {
    label: "Deploy",
    hue: "teal",
    steps: [
      { label: "Upload build output", seconds: 12, status: "done", was: 21 },
      { label: "Assign atelier-nord.com", seconds: 3, status: "done" },
      { label: "Warm the cache", seconds: 3, status: "done" },
    ],
  },
];

const HALO: DemoPhase[] = [
  {
    label: "Build",
    hue: "blue",
    steps: [
      { label: "Clone repository", seconds: 2, status: "done" },
      { label: "Restore build cache", seconds: 4, status: "done" },
      { label: "Run build commands", seconds: 27, status: "done" },
    ],
  },
  {
    label: "Deploy",
    hue: "teal",
    steps: [
      { label: "Upload build output", seconds: 11, status: "done" },
      { label: "Assign halo.studio", seconds: 2, status: "done" },
      { label: "Warm the cache", seconds: 4, status: "done" },
    ],
  },
];

const FAILED: DemoPhase[] = [
  {
    label: "Build",
    hue: "blue",
    steps: [
      { label: "Clone repository", seconds: 2, status: "done" },
      { label: "Restore build cache", seconds: 0, status: "skipped" },
      { label: "Install dependencies", seconds: 9, status: "done" },
      { label: "Run build commands", seconds: 14, status: "failed" },
      { label: "Collect build output", seconds: 0, status: "pending" },
    ],
  },
  {
    label: "Deploy",
    hue: "teal",
    steps: [
      { label: "Upload build output", seconds: 0, status: "pending" },
      { label: "Assign northwind.co", seconds: 0, status: "pending" },
    ],
  },
];

const PUBLISH: DemoPhase[] = [
  {
    label: "Build",
    hue: "blue",
    steps: [
      { label: "Clone repository", seconds: 2, status: "done" },
      { label: "Restore build cache", seconds: 0, status: "skipped" },
      { label: "Install dependencies", seconds: 9, status: "done" },
      { label: "Run build commands", seconds: 7, status: "running" },
      { label: "Collect build output", seconds: 0, status: "pending" },
    ],
  },
  {
    label: "Deploy",
    hue: "teal",
    steps: [
      { label: "Upload build output", seconds: 0, status: "pending" },
      { label: "Assign atlas.studio", seconds: 0, status: "pending" },
    ],
  },
];

/** Seconds a skipped step or one that has not run adds: none. */
const spent = (step: DemoStep) => (step.status === "skipped" || step.status === "pending" ? 0 : step.seconds);
const total = (steps: DemoStep[]) => steps.reduce((t, s) => t + spent(s), 0);
const runTotal = (phases: DemoPhase[]) => phases.reduce((t, p) => t + total(p.steps), 0);

/** 24 becomes "00:24". */
function clock(seconds: number) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(seconds / 60))}:${p(seconds % 60)}`;
}

/** Each step starts when the steps before it have finished. A step that has not started has no time yet. */
function withStarts(phases: DemoPhase[]) {
  let t = 0;
  return phases.map((phase) => ({
    ...phase,
    steps: phase.steps.map((step) => {
      const at = step.status === "pending" ? undefined : clock(t);
      t += spent(step);
      return { ...step, at };
    }),
  }));
}

/* ---------------------------------------------------------------- demos */

function DeployDemo() {
  return (
    <div className="grid w-full max-w-xl gap-6">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Update pricing page</p>
        <p className="font-mono text-caption font-normal text-fg-subtle">Ines · main / a3f91c2</p>
      </div>
      <Timeline label="Update pricing page, deploy steps" proportional>
        {withStarts(DEPLOY).map((phase) => (
          <TimelinePhase key={phase.label} label={phase.label} duration={total(phase.steps)} hue={phase.hue}>
            {phase.steps.map((step) => (
              <TimelineStep
                key={step.label}
                at={step.at}
                label={step.label}
                status={step.status}
                seconds={step.seconds}
                previousSeconds={step.was}
              />
            ))}
          </TimelinePhase>
        ))}
        <TimelineResult tone="success" label="Live on atelier-nord.com" total={runTotal(DEPLOY)} />
      </Timeline>
    </div>
  );
}

function GlanceDemo() {
  return (
    <div className="grid w-full max-w-xl gap-8">
      <div className="flex items-end justify-between gap-6">
        <div className="grid gap-1">
          <p className="text-body font-title text-fg">Publish Halo case study</p>
          <p className="font-mono text-caption font-normal text-fg-subtle">Maya · main / 7be04d1</p>
        </div>
        <p className="text-h1 tabular-nums text-fg">
          <span aria-hidden="true">{runTotal(HALO)}s</span>
          <span className="sr-only">{runTotal(HALO)} seconds in all</span>
        </p>
      </div>
      <TimelineBar label="Publish Halo case study" phases={HALO} />
      <Timeline label="Publish Halo case study, steps">
        {withStarts(HALO).map((phase) => (
          <TimelinePhase key={phase.label} label={phase.label} duration={total(phase.steps)} hue={phase.hue}>
            {phase.steps.map((step) => (
              <TimelineStep key={step.label} at={step.at} label={step.label} status={step.status} seconds={step.seconds} />
            ))}
          </TimelinePhase>
        ))}
      </Timeline>
    </div>
  );
}

function FailedDemo() {
  return (
    <div className="grid w-full max-w-xl gap-8">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Update hero copy</p>
        <p className="font-mono text-caption font-normal text-fg-subtle">Priya · main / e41c7d0</p>
      </div>
      <TimelineBar label="Update hero copy" phases={FAILED} />
      <Timeline label="Update hero copy, steps">
        {withStarts(FAILED).map((phase) => (
          <TimelinePhase
            key={phase.label}
            label={phase.label}
            duration={total(phase.steps) || undefined}
            hue={phase.hue}
          >
            {phase.steps.map((step) => (
              <TimelineStep key={step.label} at={step.at} label={step.label} status={step.status} seconds={step.seconds} />
            ))}
          </TimelinePhase>
        ))}
        <TimelineResult tone="danger" label="Build failed" total={runTotal(FAILED)} />
      </Timeline>
    </div>
  );
}

/* A live run: the same deploy, played from its own clock five run seconds to the real one. A run's ending is fixed
   when it starts, so turning Fail the build afterwards never rewrites a run that already happened. */
const LIVE = [
  { label: "Build", hue: "blue" as const, steps: [{ label: "Clone repository", seconds: 2 }, { label: "Install dependencies", seconds: 9 }, { label: "Run build commands", seconds: 19 }] },
  { label: "Deploy", hue: "teal" as const, steps: [{ label: "Upload output", seconds: 6 }, { label: "Assign atelier-nord.com", seconds: 2 }] },
];
const LIVE_SPEED = 5;

function LiveDemo() {
  const [run, setRun] = useState(0);
  const [failNext, setFailNext] = useState(false);
  const [fails, setFails] = useState(false);
  const flat = LIVE.flatMap((p, pi) => p.steps.map((s) => ({ ...s, phase: pi })));
  let at = 0;
  const steps = flat.map((s) => ({ ...s, start: (at += s.seconds) - s.seconds, end: at }));
  const end = at;
  const failStep = LIVE[0]!.steps.length - 1;
  const failAt = Math.floor(steps[failStep]!.start + steps[failStep]!.seconds * 0.7);
  const stop = fails ? failAt : end;
  const [t, setT] = useState(end);
  useEffect(() => {
    if (run === 0) return;
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const next = Math.min(stop, Math.floor(((now - began) / 1000) * LIVE_SPEED));
      setT(next);
      if (next < stop) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, stop]);
  const statusOf = (i: number): TimelineStatus => {
    const s = steps[i]!;
    if (fails && t >= failAt && i === failStep) return "failed";
    if (fails && t >= failAt && i > failStep) return "skipped";
    if (t >= s.end) return "done";
    if (t >= s.start) return "running";
    return "pending";
  };
  const over = t >= stop;
  return (
    <div className="grid w-full max-w-xl gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          icon={<RetryIcon />}
          onClick={() => {
            setFails(failNext);
            setT(0);
            setRun((n) => n + 1);
          }}
        >
          Run deploy
        </Button>
        <Button size="sm" variant={failNext ? "secondary" : "ghost"} aria-pressed={failNext} onClick={() => setFailNext((v) => !v)}>
          Fail the build
        </Button>
      </div>
      <Timeline label="Update pricing page, live deploy steps">
        {LIVE.map((phase, pi) => {
          const mine = steps.map((s, i) => ({ ...s, i })).filter((s) => s.phase === pi);
          const finished = mine.every((s) => statusOf(s.i) === "done");
          return (
            <TimelinePhase key={phase.label} label={phase.label} hue={phase.hue} duration={finished ? mine.reduce((sum, s) => sum + s.seconds, 0) : undefined}>
              {mine.map((s) => {
                const status = statusOf(s.i);
                const ran = status === "done" || status === "running" || status === "failed";
                const took = status === "running" ? t - s.start : status === "failed" ? failAt - s.start : s.seconds;
                return <TimelineStep key={s.label} at={ran ? clock(s.start) : undefined} label={s.label} status={status} seconds={ran ? took : undefined} />;
              })}
            </TimelinePhase>
          );
        })}
        {over && (fails ? <TimelineResult tone="danger" label="Build failed" total={failAt} /> : <TimelineResult tone="success" label="Live on atelier-nord.com" total={end} />)}
      </Timeline>
    </div>
  );
}

function RunningDemo() {
  return (
    <div className="w-full max-w-[22.375rem]">
      <Timeline label="Publish Atlas portfolio, steps">
        {withStarts(PUBLISH).map((phase) => (
          <TimelinePhase
            key={phase.label}
            label={phase.label}
            duration={total(phase.steps) ? `${total(phase.steps)}s so far` : undefined}
            hue={phase.hue}
          >
            {phase.steps.map((step) => (
              <TimelineStep key={step.label} at={step.at} label={step.label} status={step.status} seconds={step.seconds} />
            ))}
          </TimelinePhase>
        ))}
      </Timeline>
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): a card offloaded and a mix exported, step by step ---------- */

const OFFLOAD: DemoPhase[] = [
  {
    label: "Copy",
    hue: "blue",
    steps: [
      { label: "Mount Card A", seconds: 2, status: "done" },
      { label: "Restore the last index", seconds: 0, status: "skipped" },
      { label: "Copy 24 takes", seconds: 19, status: "done", was: 31 },
      { label: "Verify checksums", seconds: 3, status: "done" },
    ],
  },
  {
    label: "Library",
    hue: "teal",
    steps: [
      { label: "Draw waveforms", seconds: 12, status: "done", was: 21 },
      { label: "Write the slate", seconds: 3, status: "done" },
      { label: "Sync to the studio", seconds: 3, status: "done" },
    ],
  },
];

const MIX: DemoPhase[] = [
  {
    label: "Render",
    hue: "blue",
    steps: [
      { label: "Read take_04.wav", seconds: 2, status: "done" },
      { label: "Restore the render cache", seconds: 4, status: "done" },
      { label: "Render the mix", seconds: 27, status: "done" },
    ],
  },
  {
    label: "Write",
    hue: "teal",
    steps: [
      { label: "Write take_04_mix.wav", seconds: 11, status: "done" },
      { label: "Verify the file", seconds: 2, status: "done" },
      { label: "Tag the slate", seconds: 4, status: "done" },
    ],
  },
];

const STEMS: DemoPhase[] = [
  {
    label: "Render",
    hue: "blue",
    steps: [
      { label: "Read 4 channels", seconds: 2, status: "done" },
      { label: "Restore the render cache", seconds: 0, status: "skipped" },
      { label: "Apply the mix", seconds: 9, status: "done" },
      { label: "Render stems", seconds: 14, status: "failed" },
      { label: "Normalize to −1 dB", seconds: 0, status: "pending" },
    ],
  },
  {
    label: "Write",
    hue: "teal",
    steps: [
      { label: "Write to Card B", seconds: 0, status: "pending" },
      { label: "Tag the slate", seconds: 0, status: "pending" },
    ],
  },
];

const CARD_C: DemoPhase[] = [
  {
    label: "Copy",
    hue: "blue",
    steps: [
      { label: "Mount Card C", seconds: 2, status: "done" },
      { label: "Restore the last index", seconds: 0, status: "skipped" },
      { label: "Read the card's index", seconds: 9, status: "done" },
      { label: "Copy 18 takes", seconds: 7, status: "running" },
      { label: "Verify checksums", seconds: 0, status: "pending" },
    ],
  },
  {
    label: "Library",
    hue: "teal",
    steps: [
      { label: "Draw waveforms", seconds: 0, status: "pending" },
      { label: "Sync to the studio", seconds: 0, status: "pending" },
    ],
  },
];

function OffloadDemo() {
  return (
    <div className="grid w-full max-w-xl gap-6">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Offload Card A</p>
        <p className="font-mono text-caption font-normal text-fg-subtle">Scene 12 · 24 takes · 18.6 GB</p>
      </div>
      <Timeline label="Offload Card A, steps" proportional>
        {withStarts(OFFLOAD).map((phase) => (
          <TimelinePhase key={phase.label} label={phase.label} duration={total(phase.steps)} hue={phase.hue}>
            {phase.steps.map((step) => (
              <TimelineStep
                key={step.label}
                at={step.at}
                label={step.label}
                status={step.status}
                seconds={step.seconds}
                previousSeconds={step.was}
              />
            ))}
          </TimelinePhase>
        ))}
        <TimelineResult tone="success" label="Card A is safe to format" total={runTotal(OFFLOAD)} />
      </Timeline>
    </div>
  );
}

function MixGlanceDemo() {
  return (
    <div className="grid w-full max-w-xl gap-8">
      <div className="flex items-end justify-between gap-6">
        <div className="grid gap-1">
          <p className="text-body font-title text-fg">Export Mix · take_04</p>
          <p className="font-mono text-caption font-normal text-fg-subtle">take_04.wav · 48 kHz · 24 bit</p>
        </div>
        <p className="text-h1 tabular-nums text-fg">
          <span aria-hidden="true">{runTotal(MIX)}s</span>
          <span className="sr-only">{runTotal(MIX)} seconds in all</span>
        </p>
      </div>
      <TimelineBar label="Export Mix · take_04" phases={MIX} />
      <Timeline label="Export Mix · take_04, steps">
        {withStarts(MIX).map((phase) => (
          <TimelinePhase key={phase.label} label={phase.label} duration={total(phase.steps)} hue={phase.hue}>
            {phase.steps.map((step) => (
              <TimelineStep key={step.label} at={step.at} label={step.label} status={step.status} seconds={step.seconds} />
            ))}
          </TimelinePhase>
        ))}
      </Timeline>
    </div>
  );
}

function StemsFailedDemo() {
  return (
    <div className="grid w-full max-w-xl gap-8">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Export Scene 12 stems</p>
        <p className="font-mono text-caption font-normal text-fg-subtle">4 channels · 48 kHz · 24 bit</p>
      </div>
      <TimelineBar label="Export Scene 12 stems" phases={STEMS} />
      <Timeline label="Export Scene 12 stems, steps">
        {withStarts(STEMS).map((phase) => (
          <TimelinePhase
            key={phase.label}
            label={phase.label}
            duration={total(phase.steps) || undefined}
            hue={phase.hue}
          >
            {phase.steps.map((step) => (
              <TimelineStep key={step.label} at={step.at} label={step.label} status={step.status} seconds={step.seconds} />
            ))}
          </TimelinePhase>
        ))}
        <TimelineResult tone="danger" label="Export failed" total={runTotal(STEMS)} />
      </Timeline>
    </div>
  );
}

/* A live offload, played from its own clock five run seconds to the real one. Its ending is fixed when it starts. */
const LIVE_OFFLOAD = [
  { label: "Copy", hue: "blue" as const, steps: [{ label: "Mount Card B", seconds: 2 }, { label: "Read the card's index", seconds: 9 }, { label: "Copy 12 takes", seconds: 19 }] },
  { label: "Library", hue: "teal" as const, steps: [{ label: "Draw waveforms", seconds: 6 }, { label: "Sync to the studio", seconds: 2 }] },
];

function LiveOffloadDemo() {
  const [run, setRun] = useState(0);
  const [failNext, setFailNext] = useState(false);
  const [fails, setFails] = useState(false);
  const flat = LIVE_OFFLOAD.flatMap((p, pi) => p.steps.map((s) => ({ ...s, phase: pi })));
  let at = 0;
  const steps = flat.map((s) => ({ ...s, start: (at += s.seconds) - s.seconds, end: at }));
  const end = at;
  const failStep = LIVE_OFFLOAD[0]!.steps.length - 1;
  const failAt = Math.floor(steps[failStep]!.start + steps[failStep]!.seconds * 0.7);
  const stop = fails ? failAt : end;
  const [t, setT] = useState(end);
  useEffect(() => {
    if (run === 0) return;
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const next = Math.min(stop, Math.floor(((now - began) / 1000) * LIVE_SPEED));
      setT(next);
      if (next < stop) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, stop]);
  const statusOf = (i: number): TimelineStatus => {
    const s = steps[i]!;
    if (fails && t >= failAt && i === failStep) return "failed";
    if (fails && t >= failAt && i > failStep) return "skipped";
    if (t >= s.end) return "done";
    if (t >= s.start) return "running";
    return "pending";
  };
  const over = t >= stop;
  return (
    <div className="grid w-full max-w-xl gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          icon={<RetryIcon />}
          onClick={() => {
            setFails(failNext);
            setT(0);
            setRun((n) => n + 1);
          }}
        >
          Offload card
        </Button>
        <Button size="sm" variant={failNext ? "secondary" : "ghost"} aria-pressed={failNext} onClick={() => setFailNext((v) => !v)}>
          Fail the copy
        </Button>
      </div>
      <Timeline label="Offload Card B, live steps">
        {LIVE_OFFLOAD.map((phase, pi) => {
          const mine = steps.map((s, i) => ({ ...s, i })).filter((s) => s.phase === pi);
          const finished = mine.every((s) => statusOf(s.i) === "done");
          return (
            <TimelinePhase key={phase.label} label={phase.label} hue={phase.hue} duration={finished ? mine.reduce((sum, s) => sum + s.seconds, 0) : undefined}>
              {mine.map((s) => {
                const status = statusOf(s.i);
                const ran = status === "done" || status === "running" || status === "failed";
                const took = status === "running" ? t - s.start : status === "failed" ? failAt - s.start : s.seconds;
                return <TimelineStep key={s.label} at={ran ? clock(s.start) : undefined} label={s.label} status={status} seconds={ran ? took : undefined} />;
              })}
            </TimelinePhase>
          );
        })}
        {over && (fails ? <TimelineResult tone="danger" label="Copy failed" total={failAt} /> : <TimelineResult tone="success" label="Card B is safe to format" total={end} />)}
      </Timeline>
    </div>
  );
}

function CardRunningDemo() {
  return (
    <div className="w-full max-w-[22.375rem]">
      <Timeline label="Offload Card C, steps">
        {withStarts(CARD_C).map((phase) => (
          <TimelinePhase
            key={phase.label}
            label={phase.label}
            duration={total(phase.steps) ? `${total(phase.steps)}s so far` : undefined}
            hue={phase.hue}
          >
            {phase.steps.map((step) => (
              <TimelineStep key={step.label} at={step.at} label={step.label} status={step.status} seconds={step.seconds} />
            ))}
          </TimelinePhase>
        ))}
      </Timeline>
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): an issue going out ---------- */

const SEND: DemoPhase[] = [
  {
    label: "Get ready",
    hue: "blue",
    steps: [
      { label: "Check the links", seconds: 2, status: "done" },
      { label: "Make the web copy", seconds: 1, status: "done" },
      { label: "Make the pictures smaller", seconds: 6, status: "done", was: 14 },
      { label: "Add a reply line", seconds: 0, status: "skipped" },
    ],
  },
  {
    label: "Send",
    hue: "teal",
    steps: [
      { label: "Send to 412 subscribers", seconds: 22, status: "done", was: 31 },
      { label: "Post it under Letter", seconds: 2, status: "done" },
      { label: "Let readers know on the site", seconds: 1, status: "done" },
    ],
  },
];

function SendIssueDemo() {
  return (
    <div className="grid w-full max-w-xl gap-6">
      <div className="grid gap-1">
        <p className="text-body font-title text-fg">Issue 14, the last of the spring series</p>
        <p className="text-caption font-normal text-fg-subtle">Friday at 9:00 · 6 pictures · 4 min read</p>
      </div>
      <Timeline label="Issue 14, sending steps" proportional>
        {withStarts(SEND).map((phase) => (
          <TimelinePhase key={phase.label} label={phase.label} duration={total(phase.steps)} hue={phase.hue}>
            {phase.steps.map((step) => (
              <TimelineStep key={step.label} at={step.at} label={step.label} status={step.status} seconds={step.seconds} previousSeconds={step.was} />
            ))}
          </TimelinePhase>
        ))}
        <TimelineResult tone="success" label="Sent to 409 readers" total={runTotal(SEND)} />
      </Timeline>
    </div>
  );
}

export default function TimelinePage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="A deploy"
        size="lg"
        code="DeployDemo"
        byWorld={{
          flat: {
            demo: <SendIssueDemo />,
            title: "An issue going out",
            code: "SendIssueDemo",
            caption:
              "A send drawn to scale. Each step's row is as tall as its time, and a long step draws that time as a bar on the rail, in the color of its phase: blue for getting ready, teal for the send. The pale bar beside it is the last issue's, with its length at its foot, so a faster step reads as shorter at a glance. Short steps keep the thin line, a skipped step says so in words, and the result closes the send with its word after a status circle. Nothing on the page moves.",
          },
          device: {
            demo: <OffloadDemo />,
            title: "An offload",
            code: "OffloadDemo",
            caption:
              "A card's offload drawn to scale. Each step's row is as tall as its time, and a long step draws that time as a bar on the rail, in its phase's ink: one for the copy, one for the library. The pale bar beside it is the last offload, with its length at its foot, so a faster step reads as shorter at a glance. Short steps keep the thin line, a skipped step says so in words, and the result closes the run. Nothing on the page moves.",
          },
        }}
        caption="A run drawn to scale. Each step's row is as tall as its time, and a long step draws that time as a bar on the rail, in the color of its phase: blue for the build, teal for the deploy. The pale bar beside it is the last run, with its length at its foot, so a faster step reads as shorter at a glance. Short steps keep the thin line, a skipped step says so in words, and the result closes the run. Nothing on the page moves."
      >
        <DeployDemo />
      </Stage>

      <Stage
        title="At a glance"
        tier="responsive"
        size="lg"
        code="GlanceDemo"
        byWorld={{ device: { demo: <MixGlanceDemo />, code: "MixGlanceDemo" } }}
        caption="The whole run as one strip, over the same steps as a plain list. A segment is as wide as its step, the phases are labeled above their spans, and the times at the phase boundaries sit below. The big total is composed here on the page, at the largest heading size. Hover or touch a segment and the tooltip names the step and its time. The strip is a picture, so the list beside it is where the keyboard and a screen reader go."
      >
        <GlanceDemo />
      </Stage>

      <Stage
        title="A failed run"
        tier="instant"
        size="lg"
        code="FailedDemo"
        byWorld={{
          device: {
            demo: <StemsFailedDemo />,
            title: "A failed export",
            code: "StemsFailedDemo",
            caption:
              "The render stopped at a step, so that step has an x in danger and the steps after it are pending: an empty circle, no time and no start. The write never began, so its phase has no total and takes no room in the strip. The failed segment is the one place a mark takes danger. The result says it in words, in danger, with the time it took to fail.",
          },
        }}
        caption="The build stopped at a step, so that step has an x in danger and the steps after it are pending: an empty circle, no time and no start. The deploy never began, so its phase has no total and takes no room in the strip. The failed segment is the one place a mark takes danger. The result says it in words, in danger, with the time it took to fail."
      >
        <FailedDemo />
      </Stage>

      <Stage
        title="A run as it happens"
        tier="instant"
        size="lg"
        align="start"
        code="LiveDemo"
        byWorld={{
          device: {
            demo: <LiveOffloadDemo />,
            code: "LiveOffloadDemo",
            caption:
              "Press Offload card and the same timeline follows the offload, five seconds of it to each real one: the running step is a half-filled circle, its time ticks, finished steps take their check, and each phase gets its total as it ends. Each state simply replaces the last; nothing animates a status. Turn on Fail the copy first and the copy stops with an x in danger and the library skipped.",
          },
        }}
        caption="Press Run deploy and the same timeline follows the run, five seconds of it to each real one: the running step is a half-filled circle, its time ticks, finished steps take their check, and each phase gets its total as it ends. Each state simply replaces the last; nothing animates a status. Turn on Fail the build first and the build stops with an x in danger and the deploy skipped. With fun mode on (Customize, Motion), the icons pop, the checks draw, the failure shakes once, the totals and the result arrive, and a run that went live scatters a few dots in its phases' colors."
      >
        <LiveDemo />
      </Stage>

      <Stage
        title="A run in progress, on a phone"
        tier="instant"
        align="start"
        code="RunningDemo"
        byWorld={{ device: { demo: <CardRunningDemo />, code: "CardRunningDemo" } }}
        caption="The list measures its own width, so in a phone-wide column the start column shrinks and the labels wrap. The step that is running is a half-filled circle in the foreground. It does not spin or pulse, and the steps after it wait as empty circles. The phase total says it is so far."
      >
        <RunningDemo />
      </Stage>
    </Page>
  );
}
