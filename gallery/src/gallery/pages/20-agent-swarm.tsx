import { useCallback, useEffect, useRef, useState } from "react";
import { AgentSwarm, SWARM_ANSWER, type SwarmAgent, type SwarmFinding } from "@/components/agent-swarm";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";
import { heldStill, useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "agent-swarm",
  title: "Agent swarm",
  lede: "One question fanned out to parallel agents, their findings converging into one answer.",
  order: 1.0000005,
  group: "Agents",
  verbs: ["press", "hover", "watch"],
  worlds: ["flat"],
  summary:
    "Five agents take one question, a line each on one white paper: the agent, the tool call it is on and the tokens it has spent. What they find gathers under them, each claim with how many agents back it; once two agree, the claim rises to the top in full ink and the header turns from Searching to Converging. One agent keeps making the same call; its line says Looping and offers Stop. Pointing at a finding lights the agents behind it. Answer now stops whoever is still working and answers from the findings. It belongs to Depth.",
  tiers: ["instant", "responsive", "expressive"],
  mechanism:
    "Queued agents start in turn, their open rings swapping for turning ones on a small blur spring, and each call crosses to the next as the agent moves on. A report lifts off its agent's line onto the float shadow, a touch larger at the top of its arc, and sets down flat on its finding on the expressive spring: a new claim opens a line and the action glides down under it, and a claim already there rolls its count up. At two the count turns emerald, the claim takes full ink and its line glides to the top. The leading claim takes the one quiet tint as the answer. Pointing at a finding turns the agents that did not back it muted, and pointing at an agent does the same to the findings it did not report; nothing fades. Pointing at Answer now turns the rings it would stop into stops and strikes their names through; pressing it lands the answer in the action's place. Under reduced motion nothing flies and every change lands at once.",
};

export const docs: PageDocs = {
  components: ["agent-swarm"],
  exports: ["AgentSwarm", "formatTokens"],
  usage: `import { AgentSwarm } from "@/components/agent-swarm";

<AgentSwarm
  question="Why is checkout slow on retry?"
  agents={agents}
  findings={findings}
  answer={answer}
  onStop={(id) => stop(id)}
  onAnswer={() => answerNow()}
/>`,
  use: [
    "Watching several agents work one question in parallel, and calling it once what they found is enough.",
    "Showing which claims more than one agent backs before an answer rests on them.",
    "Catching an agent that repeats itself, and stopping it, without leaving the run.",
  ],
  skip: [
    "Another world's page. AgentSwarm belongs to Depth's grey ground, white paper and ink pill, and needs data-material=\"flat\" on <html>.",
    "One agent's turn. Use Agent run.",
    "Agents that hand work to one another in a chain. Use Agent chain.",
  ],
  keyboard: [
    [["Tab"], "Moves to a looping agent's Stop, then to Answer now."],
    [["Space", "Enter"], "Stops the looping agent, or answers now. Focusing Answer now shows which agents it would stop."],
  ],
  a11y: [
    "Each agent's line says its state in words to a screen reader (Queued, Working, Looping, Reported, Stopped), never by its mark alone.",
    "Each finding says how many agents back it and which, in words; lighting agents by pointing adds nothing a screen reader does not already hear.",
    "Answer now stays focusable before the first finding, marked aria-disabled and described by what it waits on.",
    "A new finding, an agreement, an agent starting to loop, a stop and the answer each announce once in a polite status region.",
  ],
};

/* The simulated run, in ms from the start. Every agent waits its turn, then works through its calls. */
type Script = { id: string; start: number; rate: number; calls: [number, string][]; reports: [number, string][]; done?: number; loop?: number };
const SCRIPT: Script[] = [
  {
    id: "trace",
    start: 300,
    rate: 3.1,
    calls: [[300, "rg -n 'retry(' src/checkout"], [1400, "read checkout/pay.tsx:40-88"], [2500, "read hooks/use-retry.ts"]],
    reports: [[3300, "render"]],
    done: 3500,
  },
  {
    id: "profile",
    start: 480,
    rate: 4.2,
    calls: [[480, "pnpm perf checkout --runs 5"], [1900, "read perf/flame-retry.json"]],
    reports: [[2900, "p95"], [4600, "render"]],
    done: 4800,
  },
  {
    id: "query",
    start: 660,
    rate: 2.2,
    calls: [[660, "psql -c '\\d orders'"], [1800, "explain select * from orders"]],
    reports: [[3900, "index"]],
    done: 4100,
  },
  {
    id: "bisect",
    start: 840,
    rate: 3.6,
    calls: [[840, "git bisect start HEAD v2.14.0"], [1900, "git bisect run pnpm test"]],
    reports: [],
    loop: 3000,
  },
  {
    id: "logs",
    start: 1020,
    rate: 2.8,
    calls: [
      [1020, "rg 'timeout' logs/checkout-*.log"],
      [2300, "read logs/checkout-12-09.log"],
      [3600, "rg 'session_id' logs/db-slow.log"],
      [6100, "read logs/db-slow-12-10.log"],
    ],
    reports: [[5600, "index"]],
  },
];
const CLAIMS: Record<string, string> = {
  p95: "p95 checkout is 2.4s, up from 0.6s",
  render: "retry() re-renders PayForm on every attempt",
  index: "orders.session_id has no index",
};
const LOOP_EVERY = 700;
const END = 20_000;

type Sim = { t: number; stopped: Record<string, number>; answeredAt: number | null };

/** Where the swarm stands at `sim.t`. */
function swarmAt({ t, stopped, answeredAt }: Sim): { agents: SwarmAgent[]; findings: SwarmFinding[] } {
  const agents = SCRIPT.map((s): SwarmAgent => {
    const halt = Math.min(stopped[s.id] ?? Infinity, answeredAt ?? Infinity, s.done ?? Infinity);
    const now = Math.min(t, halt);
    const call = [...s.calls].reverse().find(([at]) => at <= now)?.[1] ?? s.calls[0]![1];
    const tokens = Math.max(0, now - s.start) * s.rate;
    const base = { id: s.id, name: s.id, call, tokens };
    if (t < s.start) return { ...base, state: "queued" };
    if (s.done !== undefined && t >= s.done) return { ...base, state: "done" };
    if (t >= halt) return { ...base, state: "stopped" };
    if (s.loop !== undefined && t >= s.loop) return { ...base, state: "looping", repeats: 2 + Math.floor((t - s.loop) / LOOP_EVERY) };
    return { ...base, state: "running" };
  });
  const reports = SCRIPT.flatMap((s) =>
    s.reports.filter(([at]) => at <= Math.min(t, stopped[s.id] ?? Infinity, answeredAt ?? Infinity)).map(([at, claim]) => ({ at, claim, by: s.id })),
  ).sort((a, b) => a.at - b.at);
  const findings: SwarmFinding[] = [];
  for (const r of reports) {
    const f = findings.find((x) => x.id === r.claim);
    if (f) f.by.push(r.by);
    else findings.push({ id: r.claim, claim: CLAIMS[r.claim]!, by: [r.by] });
  }
  return { agents, findings };
}

/** The run as a clock that stands still while a page check holds the wall, and starts over on `restart`. */
function useSwarmSim() {
  const [sim, setSim] = useState<Sim>({ t: 0, stopped: {}, answeredAt: null });
  const [run, setRun] = useState(0);
  const start = useRef(0);
  useEffect(() => {
    start.current = performance.now();
    setSim({ t: 0, stopped: {}, answeredAt: null });
    const id = window.setInterval(() => {
      if (heldStill()) {
        start.current += 100;
        return;
      }
      setSim((s) => (s.t > END || (s.answeredAt !== null && s.t > s.answeredAt + 6000) ? s : { ...s, t: performance.now() - start.current }));
    }, 100);
    return () => window.clearInterval(id);
  }, [run]);
  const stop = useCallback((id: string) => setSim((s) => ({ ...s, stopped: { ...s.stopped, [id]: s.t } })), []);
  const answer = useCallback(() => setSim((s) => (s.answeredAt === null ? { ...s, answeredAt: s.t } : s)), []);
  const restart = useCallback(() => setRun((n) => n + 1), []);
  return { ...swarmAt(sim), answered: sim.answeredAt !== null, t: sim.t, answeredAt: sim.answeredAt, stop, answer, restart, run };
}

/* The ghost hand: pointer events on the part's own buttons. They are not trusted, so a real hand stops it. */
const fire = (el: Element | null | undefined, type: string) =>
  el?.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, relatedTarget: null }));
const byText = (root: HTMLElement, text: string) => [...root.querySelectorAll("button")].find((b) => b.textContent?.trim() === text);

/** The hand's cues, in ms on the run's clock: stop the loop, point at a finding, point at Answer now, press it. */
const byClaim = (root: HTMLElement, text: string) => [...root.querySelectorAll("li")].find((li) => li.textContent?.includes(text));
const CUES: [number, (root: HTMLElement) => void][] = [
  [6400, (r) => byText(r, "Stop")?.click()],
  [7000, (r) => fire(byClaim(r, "has no index"), "pointerover")],
  [8000, (r) => fire(byClaim(r, "has no index"), "pointerout")],
  [8400, (r) => fire(byText(r, "Answer now"), "pointerover")],
  [9600, (r) => byText(r, "Answer now")?.click()],
];

/** The take: the simulated swarm, and on the wall and in Showcase Mode, the ghost hand playing it. */
function SwarmTake() {
  const sim = useSwarmSim();
  const root = useRef<HTMLDivElement | null>(null);
  const fired = useRef(0);
  const clock = useRef(sim);
  clock.current = sim;
  useEffect(() => {
    fired.current = 0;
  }, [sim.run]);

  const self = useSelfRun(
    () => {
      const el = root.current;
      const { t, answeredAt, restart } = clock.current;
      if (!el) return;
      while (fired.current < CUES.length && t >= CUES[fired.current]![0]) CUES[fired.current++]![1](el);
      if (answeredAt !== null && t >= answeredAt + 4500) restart();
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
      <AgentSwarm
        key={sim.run}
        agents={sim.agents}
        findings={sim.findings}
        answer={sim.answered ? SWARM_ANSWER : undefined}
        onStop={sim.stop}
        onAnswer={sim.answer}
      />
    </div>
  );
}

function SwarmDemo() {
  return <SwarmTake />;
}

export default function AgentSwarmPage() {
  const [take, setTake] = useState(0);
  return (
    <Page meta={meta} docs={docs} tile={<SwarmTake />}>
      <Stage
        title="Ask five agents"
        tier="expressive"
        caption="The agents start in turn and report into the findings; one loops. Stop it, point at Answer now to see who it stops, then press it."
        code="SwarmDemo"
        onReplay={() => setTake((n) => n + 1)}
      >
        <SwarmDemo key={take} />
      </Stage>
    </Page>
  );
}
