/**
 * The crew demos' shared task (the demo's app, not a part): three agents fix checkout's retry together. Every crew page
 * plays the same script, so a hue means the same agent on every page. Nothing runs until `start` is called, and the
 * clock ticks only while the run is live.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { CrewAgent, CrewState } from "@/components/crew-status";
import type { CrewMember } from "@/components/crew-swarm";
import type { CrewSource } from "@/components/crew-context";
import type { CrewFile } from "@/components/crew-changes";
import type { CrewStep } from "@/components/crew-run";

export const SCOUT: CrewAgent = { name: "Scout", hue: "sky", agent: "crocus" };
export const BUILDER: CrewAgent = { name: "Builder", hue: "violet", agent: "oriel" };
export const TESTER: CrewAgent = { name: "Tester", hue: "bubblegum", agent: "equinox" };
export const DOCS: CrewAgent = { name: "Docs", hue: "amber", agent: "dawn" };

export const TASK = "Fix checkout retry";
export const PHASES = ["Plan", "Read", "Edit", "Test"];
export const END = 11;

const STEPS: (CrewStep & { at: number; phase: number })[] = [
  { id: "plan", at: 1, phase: 0, text: "Split into 3 jobs for the swarm", detail: "3 jobs" },
  { id: "read-pay", at: 2.5, phase: 1, text: "Read checkout/pay.tsx", detail: "212 lines" },
  { id: "read-docs", at: 4, phase: 1, text: "Read the Stripe retry docs", detail: "4 pages" },
  { id: "edit-pay", at: 5.5, phase: 2, text: "Edited pay.tsx", detail: "+12 −3" },
  { id: "test-new", at: 7, phase: 2, text: "Wrote retry.test.ts", detail: "+41" },
  { id: "test-run", at: 9, phase: 3, text: "Ran 14 tests", detail: "14 passed" },
];

const FILES: (CrewFile & { at: number })[] = [
  { at: 5.5, path: "checkout/pay.tsx", added: 12, removed: 3, agent: BUILDER },
  { at: 7, path: "checkout/retry.test.ts", added: 41, removed: 0, agent: TESTER },
  { at: 8, path: "lib/backoff.ts", added: 7, removed: 1, agent: BUILDER },
];

const CREW: { agent: CrewAgent; doing: string; did: string; from: number; to: number }[] = [
  { agent: SCOUT, doing: "Reading the Stripe docs", did: "Read the docs", from: 1, to: 4.5 },
  { agent: BUILDER, doing: "Editing pay.tsx", did: "Wrote the fix", from: 3.5, to: 8 },
  { agent: TESTER, doing: "Running tests", did: "14 tests passed", from: 6.5, to: 10.5 },
];

const CONTEXT: { name: string; agent: CrewAgent; from: number; to: number }[] = [
  { name: "Code", agent: BUILDER, from: 30000, to: 52000 },
  { name: "Docs", agent: SCOUT, from: 12000, to: 26000 },
  { name: "Tests", agent: TESTER, from: 4000, to: 14000 },
  { name: "Chat", agent: DOCS, from: 10000, to: 14000 },
];

/** The task at a moment: everything each crew part shows. */
export function taskAt(t: number, live: boolean) {
  const at = Math.min(t, END);
  const state: CrewState = at >= END ? "done" : live ? "working" : t > 0 ? "stopped" : "queued";
  const steps = STEPS.filter((s) => at >= s.at);
  const members: CrewMember[] = CREW.map(({ agent, doing, did, from, to }) => {
    const progress = Math.max(0, Math.min(1, (at - from) / (to - from)));
    const own: CrewState = progress >= 1 ? "done" : progress > 0 ? (state === "stopped" ? "stopped" : "working") : state === "stopped" ? "stopped" : "queued";
    return { ...agent, state: own, progress, line: own === "done" ? did : own === "working" ? doing : "Waiting" };
  });
  const k = at / END;
  const sources: CrewSource[] = CONTEXT.map((c) => ({ name: c.name, hue: c.agent.hue, tokens: Math.round(c.from + (c.to - c.from) * k) }));
  return {
    state,
    elapsed: Math.floor(at),
    phase: at >= END ? PHASES.length : (steps.at(-1)?.phase ?? 0),
    steps: steps.map(({ id, text, detail }) => ({ id, text, detail })),
    members,
    done: members.reduce((n, m) => n + (m.state === "done" ? 2 : 0), 0),
    sources,
    files: FILES.filter((f) => at >= f.at).map(({ path, added, removed, agent }) => ({ path, added, removed, agent })),
  };
}

/** Plays the task: `start` runs it from 0, `stop` holds it where it is. `from` sets a still moment before any run. */
export function useCrewTask(from = 0) {
  const [t, setT] = useState(from);
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(from > 0);
  const began = useRef(0);
  const timer = useRef(0);

  const stop = useCallback(() => {
    window.clearInterval(timer.current);
    setHeld(false);
    setLive(false);
  }, []);
  const start = useCallback(() => {
    window.clearInterval(timer.current);
    began.current = performance.now();
    setT(0);
    setHeld(false);
    setLive(true);
    timer.current = window.setInterval(() => {
      const now = (performance.now() - began.current) / 1000;
      setT(now);
      if (now >= END) {
        window.clearInterval(timer.current);
        setLive(false);
      }
    }, 250);
  }, []);
  useEffect(() => () => window.clearInterval(timer.current), []);
  return { ...taskAt(t, live || held), live, start, stop };
}
