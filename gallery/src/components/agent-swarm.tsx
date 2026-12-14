/**
 * AgentSwarm, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): one question fanned out to parallel agents,
 * and what they find converging into one answer, on one white paper.
 *
 * - One figure leads (R11): how many agents agree on the strongest claim, of all of them, beside the tokens spent.
 * - One 14px line per agent: a mark (an open ring while it waits its turn, a turning ring while it works, a check once
 *   it has reported), its name, the tool call it is on and the tokens it has spent. A call that comes back the same
 *   again and again says `Looping` in crimson, with how many times, and a Stop pill.
 * - What the agents find sits under them, one line per finding with how many agents back it in words ("2 agree"). A
 *   report lifts off its agent's line (the one shadow in the part, only while it flies) and sets down on its finding:
 *   a new claim opens a line, a claim already there rolls its count up. Once two agents agree, the count turns
 *   emerald, the claim takes full ink and its line rises to the top as the answer, the part's one tinted line (R13).
 * - Pointing at a finding keeps the agents behind it in ink and turns the rest muted; pointing at an agent does the
 *   same to the findings. Nothing fades (R12).
 * - The header tells the run in a word: Searching, Converging once two agents agree, Answered.
 * - `Answer now` stops whoever is still working. Pointing at it (or focusing it) shows who that would be first: their
 *   rings turn to stops and their names strike through. The answer takes the action's place, with what it rests on.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { CheckIcon, WarningIcon } from "@/components/icons";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type SwarmAgent = {
  /** Stable id, as listed in a finding's `by`. */
  id: string;
  /** The agent's short name, e.g. "trace". */
  name: string;
  /** The tool call it is on, or the last one it made. */
  call: string;
  /** Tokens it has spent so far. */
  tokens: number;
  /**
   * `queued`: waiting its turn. `running`: working. `looping`: its call keeps coming back the same. `done`: it has
   * reported. `stopped`: stopped by a hand or by the answer.
   */
  state: "queued" | "running" | "looping" | "done" | "stopped";
  /** While `looping`: how many times the same call has come back. */
  repeats?: number;
};

export type SwarmFinding = {
  /** Stable id for the claim. */
  id: string;
  /** The claim, in a sentence without its full stop, e.g. "orders.session_id has no index". */
  claim: string;
  /** The ids of the agents that reported it, in the order they did. */
  by: string[];
};

export type AgentSwarmProps = {
  /** What the swarm was asked. */
  question?: string;
  /** The agents, in the order they were started. */
  agents?: SwarmAgent[];
  /** What they have found, in the order the claims first came in. */
  findings?: SwarmFinding[];
  /** The answer, once there is one. Setting it ends the swarm. Leave it out while the agents work. */
  answer?: string;
  /** Fires when a looping agent's Stop is pressed. The host stops it and reports it back as `stopped`. */
  onStop?: (agentId: string) => void;
  /** Fires when `Answer now` is pressed. The host stops whoever is still working and sets `answer`. */
  onAnswer?: () => void;
  className?: string;
};

export const SWARM_AGENTS: SwarmAgent[] = [
  { id: "trace", name: "trace", call: "read hooks/use-retry.ts", tokens: 10_200, state: "done" },
  { id: "profile", name: "profile", call: "read perf/flame-retry.json", tokens: 18_400, state: "done" },
  { id: "query", name: "query", call: "explain select * from orders", tokens: 7_600, state: "done" },
  { id: "bisect", name: "bisect", call: "git bisect run pnpm test", tokens: 15_300, state: "stopped" },
  { id: "logs", name: "logs", call: "read logs/db-slow-12-10.log", tokens: 16_900, state: "stopped" },
];

export const SWARM_FINDINGS: SwarmFinding[] = [
  { id: "p95", claim: "p95 checkout is 2.4s, up from 0.6s", by: ["profile"] },
  { id: "render", claim: "retry() re-renders PayForm on every attempt", by: ["trace", "profile"] },
  { id: "index", claim: "orders.session_id has no index", by: ["query", "logs"] },
];

export const SWARM_ANSWER = "Each retry re-renders PayForm, and every render looks up orders by session_id, which has no index.";

/** Under 1,000 it reads `840`, past it `12.4k`. */
export function formatTokens(n: number): string {
  return n < 1000 ? `${Math.round(n)}` : `${(n / 1000).toFixed(1)}k`;
}

const PRESSABLE =
  "matter-target relative [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

type Point = { x: number; y: number };
type Flyer = { key: string; findingId: string; agentId: string; claim: string; from: Point; to: Point };

/* Where `el` sits inside `root`, from layout offsets, so a scaled stage (the wall, Showcase) does not skew it. */
function offsetIn(el: HTMLElement, root: HTMLElement): Point {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

const pair = (findingId: string, agentId: string) => `${findingId}:${agentId}`;
const working = (a: SwarmAgent) => a.state === "queued" || a.state === "running" || a.state === "looping";

/** Flat's swarm of parallel agents on one question: live lines, findings that fly in and agree, and an answer. */
export function AgentSwarm({
  question = "Why is checkout slow on retry?",
  agents: given,
  findings: givenFindings,
  answer: givenAnswer,
  onStop,
  onAnswer,
  className = "",
}: AgentSwarmProps) {
  /* The sample run fills in only when no agents are passed: a host's run with no answer yet has none. */
  const agents = given ?? SWARM_AGENTS;
  const findings = givenFindings ?? (given ? [] : SWARM_FINDINGS);
  const answer = given ? givenAnswer : (givenAnswer ?? SWARM_ANSWER);
  const { reduced } = useMotionDial();
  const responsive = useTransition("responsive");
  const expressive = useTransition("expressive");
  const leave = useExit("instant");
  const titleId = useId();
  const hintId = useId();

  const root = useRef<HTMLElement | null>(null);
  const calls = useRef(new Map<string, HTMLElement>());
  const claims = useRef(new Map<string, HTMLElement>());
  const footer = useRef<HTMLDivElement | null>(null);

  const [live, setLive] = useState("");
  const [preview, setPreview] = useState(false);
  /* What the pointer is on: an agent lights its findings, a finding lights its agents. */
  const [hot, setHot] = useState<{ agent?: string; finding?: string } | null>(null);

  /* Reports already on the page. What is there on the first render was there before: nothing flies on load. */
  const seen = useRef<Set<string> | null>(null);
  if (seen.current === null) seen.current = new Set(findings.flatMap((f) => f.by.map((a) => pair(f.id, a))));
  const [flyers, setFlyers] = useState<Flyer[]>([]);

  const nameOf = useCallback((id: string) => agents.find((a) => a.id === id)?.name ?? id, [agents]);

  /* A new report: say it, and send it from its agent's line to its finding's, measured before the frame is painted. */
  useLayoutEffect(() => {
    const box = root.current;
    const fresh: Flyer[] = [];
    let said = "";
    for (const f of findings) {
      for (const agentId of f.by) {
        const key = pair(f.id, agentId);
        if (seen.current!.has(key)) continue;
        seen.current!.add(key);
        const n = f.by.indexOf(agentId) + 1;
        said = n === 1 ? `${nameOf(agentId)} found: ${f.claim}.` : `${nameOf(agentId)} agrees: ${f.claim}. ${n} agents.`;
        const from = calls.current.get(agentId);
        const to = claims.current.get(f.id);
        if (!reduced && box && from && to) {
          fresh.push({ key, findingId: f.id, agentId, claim: f.claim, from: offsetIn(from, box), to: offsetIn(to, box) });
        }
      }
    }
    if (said) setLive(said);
    if (fresh.length) setFlyers((all) => [...all, ...fresh]);
  }, [findings, nameOf, reduced]);

  const land = useCallback((key: string) => setFlyers((all) => all.filter((f) => f.key !== key)), []);
  const inFlight = new Set(flyers.map((f) => f.key));

  /* A line that starts looping says so once. */
  const looping = agents.filter((a) => a.state === "looping").map((a) => a.id).join(" ");
  const wasLooping = useRef(looping);
  useEffect(() => {
    const before = new Set(wasLooping.current.split(" "));
    const now = agents.find((a) => a.state === "looping" && !before.has(a.id));
    if (now) setLive(`${now.name} is looping on ${now.call}.`);
    wasLooping.current = looping;
    // Only a line that starts looping speaks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [looping]);

  const answered = Boolean(answer) && !agents.some((a) => a.state === "running" || a.state === "looping");
  const wasAnswered = useRef(answered);
  useEffect(() => {
    if (answered && !wasAnswered.current) setLive(`Answered from ${findings.length} ${findings.length === 1 ? "finding" : "findings"}.`);
    wasAnswered.current = answered;
  }, [answered, findings.length]);

  /* The footer steps down as a finding opens a line above it; it glides there instead of jumping. */
  const footerY = useMotionValue(0);
  const footerTop = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = footer.current;
    if (!el) return;
    const top = el.offsetTop;
    const before = footerTop.current;
    footerTop.current = top;
    if (before === null || before === top || reduced) return;
    footerY.set(footerY.get() + before - top);
    animate(footerY, 0, responsive);
  }, [findings.length, footerY, reduced, responsive]);

  const total = agents.reduce((sum, a) => sum + a.tokens, 0);
  const active = agents.filter(working);
  const canAnswer = !answered && findings.length > 0;
  const stopping = preview && canAnswer ? active.filter((a) => a.state !== "queued") : [];
  const stops = new Set(stopping.map((a) => a.id));

  /* Findings as they stand on the page: a report in flight has not landed yet. Agreement rises to the top. */
  const shown = findings
    .map((f, i) => ({ f, i, landed: f.by.filter((agentId) => !inFlight.has(pair(f.id, agentId))) }))
    .sort((a, b) => b.landed.length - a.landed.length || a.i - b.i);
  const agreed = shown.some((s) => s.landed.length > 1);
  const hotFinding = hot?.finding ? findings.find((f) => f.id === hot.finding) : undefined;

  const status = answered
    ? { word: "Answered", tone: "text-success" }
    : active.length
      ? agreed
        ? { word: "Converging", tone: "text-fg" }
        : { word: "Searching", tone: "text-fg-muted" }
      : { word: "Ready to answer", tone: "text-fg" };
  const tally = stopping.length
    ? `Stops ${stopping.length} ${stopping.length === 1 ? "agent" : "agents"}`
    : active.length
      ? `${active.length} still working`
      : "Every agent has reported";
  /* The figure (R11): the most agents behind one claim, of all of them. The top agreed claim is the answer (R13). */
  const most = shown.reduce((m, s) => Math.max(m, s.landed.length), 0);
  const answerId = agreed ? shown[0]!.f.id : undefined;

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        ref={root}
        aria-labelledby={titleId}
        data-body="flat"
        data-depth-part="agent-swarm"
        data-part="paper"
        className="matter-paper relative grid grid-cols-1 gap-3 rounded-surface bg-surface-1 p-5 text-fg select-none forced-colors:border"
      >
        <header className="flex min-w-0 items-baseline justify-between gap-3">
          <h3 id={titleId} className="min-w-0 text-small font-title text-fg">
            {question}
          </h3>
          <Swap id={status.word} className={"shrink-0 text-caption font-title tabular-nums " + status.tone} reduced={reduced}>
            {status.word}
          </Swap>
        </header>

        <div data-consensus="" className="flex min-w-0 items-end justify-between gap-4">
          <div className="grid min-w-0 gap-0.5">
            <span className="text-caption font-normal text-fg-muted">Agents agree</span>
            <Swap id={`m${most}`} className="text-figure tabular-nums text-fg" reduced={reduced}>
              {most}
              <span className="text-small font-normal text-fg-muted"> of {agents.length}</span>
            </Swap>
          </div>
          <div className="grid shrink-0 justify-items-end gap-0.5 text-right">
            <span className="text-caption font-normal text-fg-muted">Tokens</span>
            <span className="text-small font-title tabular-nums text-fg">{formatTokens(total)}</span>
          </div>
        </div>

        <ul aria-label="Agents" className="grid min-w-0 grid-cols-1">
          {agents.map((a, index) => (
            <AgentLine
              index={index}
              key={a.id}
              agent={a}
              stopping={stops.has(a.id)}
              dim={Boolean(hotFinding && !hotFinding.by.includes(a.id))}
              onPoint={(on) => setHot(on ? { agent: a.id } : null)}
              reduced={reduced}
              callRef={(el) => {
                if (el) calls.current.set(a.id, el);
                else calls.current.delete(a.id);
              }}
              onStop={() => {
                setLive(`Stopped ${a.name}.`);
                onStop?.(a.id);
              }}
            />
          ))}
        </ul>

        {findings.length > 0 && (
          <ul aria-label="Findings" className="grid min-w-0 grid-cols-1">
            {shown.map(({ f, landed }) => {
              return (
                <FindingLine
                  key={f.id}
                  finding={f}
                  count={landed.length}
                  names={landed.map(nameOf)}
                  dim={Boolean(hot?.agent && !f.by.includes(hot.agent))}
                  answer={f.id === answerId}
                  onPoint={(on) => setHot(on ? { finding: f.id } : null)}
                  reduced={reduced}
                  claimRef={(el) => {
                    if (el) claims.current.set(f.id, el);
                    else claims.current.delete(f.id);
                  }}
                />
              );
            })}
          </ul>
        )}

        <motion.div ref={footer} style={{ y: footerY }} className="grid min-w-0 grid-cols-1">
          <AnimatePresence initial={false} mode="popLayout">
            {answered ? (
              <motion.div
                key="answer"
                initial={reduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: expressive }}
                className="grid min-w-0 grid-cols-1 gap-1 rounded-[calc(var(--radius-surface)-4px)] bg-block px-3 py-2.5"
              >
                <p className="text-small text-fg">{answer}</p>
                <p className="text-caption font-normal text-fg-muted tabular-nums">
                  {findings.length} {findings.length === 1 ? "finding" : "findings"} · {agents.length} agents · {formatTokens(total)} tokens
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="act"
                exit={reduced ? undefined : { opacity: 0, transition: leave }}
                className="flex min-w-0 items-center justify-between gap-3"
              >
                <Swap id={tally} className="min-w-0 text-small font-normal text-fg-muted tabular-nums" reduced={reduced}>
                  {tally}
                </Swap>
                <button
                  type="button"
                  data-agent-action="primary"
                  aria-disabled={!canAnswer}
                  aria-describedby={hintId}
                  onPointerEnter={() => setPreview(true)}
                  onPointerLeave={() => setPreview(false)}
                  onFocus={() => setPreview(true)}
                  onBlur={() => setPreview(false)}
                  onClick={() => {
                    if (!canAnswer) return;
                    setPreview(false);
                    onAnswer?.();
                  }}
                  className={
                    PRESSABLE +
                    " inline-flex h-9 shrink-0 items-center rounded-pill px-4 text-small font-title transition-[background-color,color,transform] duration-(--dur-instant) ease-matter " +
                    (canAnswer
                      ? "cursor-pointer bg-fg text-canvas motion-safe:active:scale-[var(--press-scale)] forced-colors:bg-[ButtonText] forced-colors:text-[ButtonFace]"
                      : "cursor-default bg-block text-fg-muted")
                  }
                >
                  {active.length ? "Answer now" : "Answer"}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <span id={hintId} className="sr-only">
          {canAnswer
            ? active.length
              ? `Stops the ${active.length} ${active.length === 1 ? "agent" : "agents"} still working and answers from what is found.`
              : "Answers from what is found."
            : "Waiting on a first finding."}
        </span>
        <span role="status" aria-live="polite" className="sr-only">
          {live}
        </span>

        {/* Reports in flight: each leaves its agent's line and lands on its finding's. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
          <AnimatePresence>
            {flyers.map((f) => (
              <Report key={f.key} flyer={f} onLand={land} />
            ))}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}

/**
 * A report in flight: it leaves its agent's line and sets down on its finding on the expressive spring. Halfway there it
 * is lifted most (a touch larger, on the float shadow), so it reads as picked up and put down.
 */
function Report({ flyer: f, onLand }: { flyer: Flyer; onLand: (key: string) => void }) {
  const expressive = useTransition("expressive");
  const x = useMotionValue(f.from.x);
  const y = useMotionValue(f.from.y);
  const span = f.to.y - f.from.y || 1;
  const lift = useTransform(y, (v) => Math.sin(Math.PI * Math.min(1, Math.max(0, (v - f.from.y) / span))));
  const scale = useTransform(lift, (l) => 1 + 0.04 * l);
  const opacity = useMotionValue(0);
  useEffect(() => {
    const moves = [animate(x, f.to.x, expressive), animate(y, f.to.y, expressive), animate(opacity, 1, expressive)];
    let gone = false;
    Promise.all(moves.map((m) => m.finished)).then(() => !gone && onLand(f.key));
    return () => {
      gone = true;
      moves.forEach((m) => m.stop());
    };
    // One flight per report.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <motion.span
      style={{ x, y, scale, opacity }}
      exit={{ opacity: 0 }}
      className="absolute top-0 left-0 grid max-w-[calc(100%-5rem)] origin-left"
    >
      <motion.span aria-hidden="true" style={{ opacity: lift }} className="absolute inset-0 rounded-pill shadow-float" />
      <span className="relative truncate rounded-pill bg-block px-2 text-caption font-normal leading-6 text-fg">{f.claim}</span>
    </motion.span>
  );
}

const GLYPHS = [
  { color: "fill-data-blue", path: "M16 1a5 5 0 0 1 5 6 5 5 0 0 1 6 6 5 5 0 0 1 0 8 5 5 0 0 1-6 6 5 5 0 0 1-10 0 5 5 0 0 1-6-6 5 5 0 0 1 0-8 5 5 0 0 1 6-6 5 5 0 0 1 5-6M16 11a5 5 0 1 0 0 10 5 5 0 0 0 0-10" },
  { color: "fill-data-violet", path: "M1 9 16 1l15 8-15 8ZM1 16l4-2 11 6 11-6 4 2-15 8ZM1 23l4-2 11 6 11-6 4 2-15 8Z" },
  { color: "fill-data-teal", path: "M4 5h10v22H4a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3M18 5h10a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H18Z" },
  { color: "fill-data-amber", path: "M9 5h6L7 27H1Zm9 0h6l-8 22h-6Zm9 0h5l-8 22h-5Z" },
  { color: "fill-data-rose", path: "M2 5h28v6H2zm0 9h22v6H2zm0 9h15v6H2z" },
];

/** The glyph identifies the worker. Its separate state mark changes as each call settles. */
function AgentGlyph({ index, quiet }: { index: number; quiet: boolean }) {
  const glyph = GLYPHS[index % GLYPHS.length]!;
  return (
    <svg aria-hidden="true" className={"size-6 shrink-0 " + (quiet ? "fill-fg-muted" : glyph.color)} viewBox="0 0 32 32">
      <path d={glyph.path} fillRule="evenodd" />
    </svg>
  );
}

function AgentLine({
  index,
  agent: a,
  stopping,
  dim,
  onPoint,
  reduced,
  callRef,
  onStop,
}: {
  index: number;
  agent: SwarmAgent;
  stopping: boolean;
  dim: boolean;
  onPoint: (on: boolean) => void;
  reduced: boolean;
  callRef: (el: HTMLElement | null) => void;
  onStop: () => void;
}) {
  const shown = stopping ? "stopped" : a.state;
  const word = { queued: "Queued", running: "Working", looping: "Looping", done: "Reported", stopped: "Stopped" }[a.state];
  const quiet = a.state === "queued" || a.state === "stopped" || stopping || dim;
  return (
    <li data-agent-state={a.state} onPointerEnter={() => onPoint(true)} onPointerLeave={() => onPoint(false)} className="flex min-h-14 min-w-0 items-center gap-2 py-1 text-small font-normal">
      <AgentGlyph index={index} quiet={quiet} />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className={"truncate font-title " + (quiet ? "text-fg-muted" : "text-fg") + (stopping ? " line-through" : "")}>
          {a.name}
        </span>
        <span className="sr-only">, {word}, </span>
        <span ref={callRef} title={a.call} className="grid min-w-0 grid-cols-1">
          <Swap id={a.state === "queued" ? "queued" : a.call} truncate className="font-mono text-caption text-fg-muted" reduced={reduced}>
            {a.state === "queued" ? "Queued" : a.call}
          </Swap>
        </span>
      </div>
      <span aria-hidden="true" className="grid size-3.5 shrink-0 place-items-center">
        <SwapMark state={shown} reduced={reduced} />
      </span>
      {a.state === "looping" ? (
        <>
          <span aria-hidden="true" className="shrink-0 font-title text-danger">
            Looping
          </span>
          <span className="shrink-0 tabular-nums text-fg-muted">
            <span className="sr-only">, </span>
            <Swap id={`r${a.repeats ?? 0}`} reduced={reduced}>
              {a.repeats ?? 0}
            </Swap>
            <span className="hidden @sm:inline"> times</span>
            <span className="sr-only @sm:hidden"> times</span>
          </span>
          <button
            type="button"
            onClick={onStop}
            aria-label={`Stop ${a.name}`}
            className={
              PRESSABLE +
              " inline-flex h-7 shrink-0 cursor-pointer items-center rounded-pill bg-block px-2.5 font-title text-fg transition-[background-color,transform] duration-(--dur-instant) ease-matter hover:bg-surface-3 motion-safe:active:scale-[var(--press-scale)]"
            }
          >
            Stop
          </button>
        </>
      ) : (
        <span className="w-12 shrink-0 text-right tabular-nums text-fg-muted">
          {a.state === "queued" ? (
            <>
              <span aria-hidden="true" className="text-fg-subtle">—</span>
              <span className="sr-only">no tokens yet</span>
            </>
          ) : (
            formatTokens(a.tokens)
          )}
        </span>
      )}
    </li>
  );
}

/** One finding on one line: how many agents back it, the claim, and who. The top agreed claim is the answer, the
    part's one tinted line (R13); a claim not behind the agent pointed at turns muted, never faded (R12). */
function FindingLine({
  finding: f,
  count,
  names,
  dim,
  answer,
  onPoint,
  reduced,
  claimRef,
}: {
  finding: SwarmFinding;
  count: number;
  names: string[];
  dim: boolean;
  answer: boolean;
  onPoint: (on: boolean) => void;
  reduced: boolean;
  claimRef: (el: HTMLElement | null) => void;
}) {
  const responsive = useTransition("responsive");
  const expressive = useTransition("expressive");
  const agreed = count > 1;
  return (
    <motion.li
      layout={reduced ? false : "position"}
      animate={{ opacity: count ? 1 : 0, transition: responsive }}
      transition={expressive}
      initial={false}
      onPointerEnter={() => onPoint(true)}
      onPointerLeave={() => onPoint(false)}
      {...(answer ? { "data-answer": "" } : {})}
      className={
        "-mx-2 flex min-h-9 min-w-0 items-baseline gap-2.5 rounded-[calc(var(--radius-surface)-12px)] px-2 py-2 text-small font-normal transition-colors duration-(--dur-instant) ease-matter " +
        (answer ? "bg-surface-3" : "bg-transparent")
      }
    >
      <span className={"w-16 shrink-0 font-title tabular-nums " + (agreed && !dim ? "text-success" : "text-fg-muted")}>
        <Swap id={`n${count}`} reduced={reduced} rise>
          {count}
        </Swap>
        <span> {agreed ? "agree" : "agent"}</span>
        <span className="sr-only">:</span>
      </span>
      {answer && <span className="sr-only">Leading answer: </span>}
      <span
        ref={claimRef}
        className={"min-w-0 flex-1 break-words transition-colors duration-(--dur-instant) ease-matter " + (agreed && !dim ? "text-fg" : "text-fg-muted")}
      >
        {f.claim}
      </span>
      <span className="hidden shrink-0 text-fg-muted @sm:inline">{names.join(", ")}</span>
      <span className="sr-only @sm:hidden">, from {names.join(", ")}</span>
    </motion.li>
  );
}

type Mark = SwarmAgent["state"];

/** The mark swaps on a small blur spring: waiting, working, looping, reported or stopped. */
function SwapMark({ state, reduced }: { state: Mark; reduced: boolean }) {
  const enter = useTransition("expressive");
  const leave = useExit("instant");
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={state}
        initial={reduced ? false : { opacity: 0, scale: 0.5, filter: "blur(3px)" }} // matter-allow: the blur swap (Nick, 2026-12-10)
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: enter }} // matter-allow: the blur swap (Nick, 2026-12-10)
        exit={reduced ? undefined : { opacity: 0, scale: 0.6, filter: "blur(3px)", transition: leave }} // matter-allow: the blur swap (Nick, 2026-12-10)
        className="grid place-items-center"
      >
        {state === "running" ? (
          <svg width={12} height={12} viewBox="0 0 12 12" fill="none" className="animate-spin text-fg-muted motion-reduce:animate-none" /* matter-allow: the loading spinner */>
            <circle cx="6" cy="6" r="4.75" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
            <path d="M6 1.25a4.75 4.75 0 0 1 4.75 4.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        ) : state === "queued" ? (
          <svg width={12} height={12} viewBox="0 0 12 12" fill="none" className="text-fg-muted">
            <circle cx="6" cy="6" r="4.75" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="2 2.2" />
          </svg>
        ) : state === "looping" ? (
          <WarningIcon size={12} className="text-danger" />
        ) : state === "done" ? (
          <CheckIcon size={13} className="text-success" />
        ) : (
          <svg width={12} height={12} viewBox="0 0 12 12" className="text-fg-muted">
            <rect x="3" y="3" width="6" height="6" rx="1.5" fill="currentColor" />
          </svg>
        )}
      </motion.span>
    </AnimatePresence>
  );
}

/** Words that change cross on a small blur spring; `rise` rolls a count up instead, as a ticker does. */
function Swap({
  id,
  reduced,
  className = "",
  truncate = false,
  rise = false,
  children,
}: {
  id: string;
  reduced: boolean;
  className?: string;
  truncate?: boolean;
  rise?: boolean;
  children: ReactNode;
}) {
  const enter = useTransition(rise ? "expressive" : "responsive");
  const leave = useExit("instant");
  const d = rise ? 8 : 4;
  return (
    <span className={"relative inline-grid " + (truncate ? "min-w-0 overflow-hidden " : "") + className}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={id}
          initial={reduced ? false : { opacity: 0, y: d, filter: "blur(2px)" }} // matter-allow: the blur swap (Nick, 2026-12-10)
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: enter }} // matter-allow: the blur swap (Nick, 2026-12-10)
          exit={reduced ? undefined : { opacity: 0, y: -d, filter: "blur(2px)", transition: leave }} // matter-allow: the blur swap (Nick, 2026-12-10)
          className={truncate ? "min-w-0 truncate" : "whitespace-nowrap"}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
