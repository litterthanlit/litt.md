import { useCallback, useEffect, useRef, useState } from "react";
import { WorktreeMerge, type Worktree, type WorktreeOverlap } from "@/components/worktree-merge";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { heldStill, useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "worktree-merge",
  title: "Worktree merge",
  lede: "Parallel agent worktrees landing on one branch, held together to merge.",
  order: 1.000001,
  group: "Agents",
  verbs: ["press", "hover", "watch"],
  worlds: ["flat"],
  summary:
    "Three agents work in their own worktrees of one branch, a line each on one white paper: the file, its additions and removals, and how long the agent took. One worktree changes a line main changed too; its row opens on a two-line diff and the ways to settle it. Settled and re-run, every row turns ready, and holding the merge pulls them together into one stacked commit. It belongs to Depth.",
  tiers: ["instant", "responsive", "expressive"],
  mechanism:
    "While an agent runs, its row turns a small ring and counts its time. A finished row swaps the ring for a check, and an overlapping one for the warning, on a small blur spring. The overlap opens its row on the responsive transition; pointing at a way crosses the diff's + line over to the line that way would write. Holding the merge fills the pill with ink from the left while the outer rows travel toward the middle one, 1:1 with the hold. Let go early and they spring back apart; hold to the end and the rows fold into one commit card with two layers peeking under it. Pressing the card fans the worktrees back out. Under reduced motion every change lands at once and a single press merges.",
};

export const docs: PageDocs = {
  components: ["worktree-merge"],
  exports: ["WorktreeMerge", "formatElapsed"],
  usage: `import { WorktreeMerge } from "@/components/worktree-merge";

<WorktreeMerge
  branch="fix/session-refresh"
  target="main"
  commit="9c2d4a1"
  worktrees={worktrees}
  onResolve={(id, choice) => rerun(id, choice)}
  onMerge={() => merge()}
/>`,
  use: [
    "Reviewing the work of several agents that ran in parallel on one branch, before it lands.",
    "Settling a line two changes both touched, with the result shown before it is chosen.",
  ],
  skip: [
    "Another world's page. WorktreeMerge belongs to Depth's grey ground, white paper and ink pill, and needs data-material=\"flat\" on <html>.",
    "A single agent's file changes. Use Agent diff.",
    "A full code review with many hunks per file. Link out to the review instead.",
  ],
  keyboard: [
    [["Tab"], "Moves through the overlapping row, its ways to settle it, and the merge pill."],
    [["Space", "Enter"], "Opens or closes the overlapping row, chooses a way, or, held on the pill, merges. Under reduced motion a single press merges."],
  ],
  a11y: [
    "Each row says its state in words to a screen reader (Running, Overlap, Ready), never by its mark alone.",
    "The overlapping row is a native disclosure button; focusing a way previews its line just as pointing at it does.",
    "The merge pill stays focusable while it waits, marked aria-disabled and described by what it waits on.",
    "A new overlap, every worktree turning ready, letting go early and the merge each announce once in a polite status region.",
  ],
};

/* The simulated agents: one real second is twenty on the clock, so a 41s run takes about two. */
const SPEED = 20;
const OVERLAP: WorktreeOverlap = {
  line: 21,
  base: "if (stale(s)) return renew(s);",
  choices: [
    { id: "rebase", label: "Rebase", line: "if (stale(s, 30)) return renew(s);" },
    { id: "keep", label: "Keep current", line: "if (stale(s, 30)) return refresh(s);" },
  ],
};

type Sim = { t: number; resolved: { at: number; choice: string } | null };

/** Where each worktree stands `t` ms into the run. */
function worktreesAt({ t, resolved }: Sim): Worktree[] {
  const run = (from: number, until: number) => Math.min(Math.max(t - from, 0), until - from) * SPEED;
  const sessionRun = resolved ? { from: resolved.at, until: resolved.at + 900 } : null;
  const specRun = resolved ? { from: resolved.at, until: resolved.at + 1300 } : null;
  const kept = resolved?.choice === "keep";
  return [
    {
      id: "session",
      path: "auth/session.ts",
      added: resolved && !kept ? 15 : 14,
      removed: resolved && !kept ? 7 : 6,
      elapsed: run(0, 2050) + (sessionRun ? run(sessionRun.from, sessionRun.until) : 0),
      state: t < 2050 || (sessionRun && t < sessionRun.until) ? "running" : resolved ? "ready" : "overlap",
      overlap: OVERLAP,
    },
    { id: "pay", path: "checkout/pay.tsx", added: 22, removed: 9, elapsed: run(0, 3600), state: t < 3600 ? "running" : "ready" },
    {
      id: "spec",
      path: "checkout.spec.ts",
      added: 31,
      removed: 2,
      elapsed: specRun ? run(specRun.from, specRun.until) : run(0, 1400),
      state: t < 1400 || (specRun && t < specRun.until) ? "running" : "ready",
    },
  ];
}

/** The agents' run as a clock: it ticks until every worktree has stopped, stands still while a page check holds the wall, and starts over on `restart`. */
function useMergeSim() {
  const [sim, setSim] = useState<Sim>({ t: 0, resolved: null });
  const [run, setRun] = useState(0);
  const start = useRef(0);
  useEffect(() => {
    start.current = performance.now();
    setSim({ t: 0, resolved: null });
    const id = window.setInterval(() => {
      if (heldStill()) {
        start.current += 100;
        return;
      }
      setSim((s) => {
        const t = performance.now() - start.current;
        const end = Math.max(3600, s.resolved ? s.resolved.at + 1300 : 0);
        return s.t > end + 200 ? s : { ...s, t };
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [run]);
  const resolve = useCallback((choice: string) => setSim((s) => (s.resolved ? s : { ...s, resolved: { at: s.t, choice } })), []);
  const restart = useCallback(() => setRun((n) => n + 1), []);
  return { worktrees: worktreesAt(sim), resolve, restart, run };
}

/* The ghost hand: pointer events dispatched on the part's own buttons. They are not trusted, so a real hand stops it. */
const fire = (el: Element | null | undefined, type: string, related: Element | null = null) =>
  el?.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, relatedTarget: related }));
const byText = (root: HTMLElement, text: string) => [...root.querySelectorAll("button")].find((b) => b.textContent?.trim().startsWith(text));

type Phase = "running" | "overlap" | "ready" | "merged";

/** Each phase's cues, in ms after it begins: the hand that the take shows, from the overlap to the fold and back. */
const CUES: Record<Phase, [number, (root: HTMLElement, next: () => void) => void][]> = {
  running: [],
  overlap: [
    [800, (r) => fire(byText(r, "Keep current"), "pointerover")],
    /* React reads a move between two of its own nodes from the pointerout alone. */
    [1700, (r) => fire(byText(r, "Keep current"), "pointerout", byText(r, "Rebase") ?? null)],
    [2300, (r) => byText(r, "Rebase")?.click()],
  ],
  ready: [
    [600, (r) => fire(r.querySelector("[data-part=pill]"), "pointerdown")],
    [1100, (r) => fire(r.querySelector("[data-part=pill]"), "pointerup")],
    [1800, (r) => fire(r.querySelector("[data-part=pill]"), "pointerdown")],
    [3500, (r) => fire(r.querySelector("[data-part=pill]"), "pointerup")],
  ],
  merged: [
    [1100, (r) => r.querySelector<HTMLButtonElement>("[aria-expanded]")?.click()],
    [2700, (r) => r.querySelector<HTMLButtonElement>("[aria-expanded]")?.click()],
    [4000, (_, next) => next()],
  ],
};

/** The take: the simulated agents, and on the wall and in Showcase Mode, the ghost hand playing them. */
function MergeTake() {
  const { worktrees, resolve, restart, run } = useMergeSim();
  const [merged, setMerged] = useState(false);
  const phase: Phase = merged
    ? "merged"
    : worktrees.some((w) => w.state === "overlap")
      ? "overlap"
      : worktrees.every((w) => w.state === "ready")
        ? "ready"
        : "running";

  const root = useRef<HTMLDivElement | null>(null);
  const since = useRef({ phase, at: performance.now(), fired: 0 });
  if (since.current.phase !== phase) since.current = { phase, at: performance.now(), fired: 0 };

  const again = useCallback(() => {
    setMerged(false);
    restart();
  }, [restart]);

  const self = useSelfRun(
    () => {
      const el = root.current;
      const now = since.current;
      const cues = CUES[now.phase];
      while (el && now.fired < cues.length && performance.now() - now.at >= cues[now.fired]![0]) cues[now.fired++]![1](el, again);
    },
    { every: 100, first: 100 },
  );
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      root.current = el;
      self.ref(el);
    },
    [self],
  );

  return (
    <div ref={ref} className="grid w-full justify-items-center">
      <WorktreeMerge key={run} worktrees={worktrees} onResolve={(_, choice) => resolve(choice)} onMerge={() => setMerged(true)} />
    </div>
  );
}

function MergeDemo() {
  return <MergeTake />;
}

export default function WorktreeMergePage() {
  const [take, setTake] = useState(0);
  return (
    <Page meta={meta} docs={docs} tile={<MergeTake />}>
      <Stage
        title="Merge three worktrees"
        tier="expressive"
        caption="The agents run; one overlaps main at line 21. Point at a way to preview its line, choose it, then hold the pill to merge."
        code="MergeDemo"
        onReplay={() => setTake((n) => n + 1)}
      >
        <MergeDemo key={take} />
      </Stage>
    </Page>
  );
}
