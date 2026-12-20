/**
 * CrewSwarm, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat; v1.25): a crew of agents working one task
 * together, each in its own hue, with how many tasks are done as the one figure.
 *
 * - Colour is light (v1.25): one agent at work lights the paper in its hue, one waiting on you lights it amber, and a
 *   crew of several at work stays plain, since the bars already say who.
 * - Paper on the grey ground. The head names the swarm and says how many are working, with the wave in the first
 *   working agent's hue; "All done" in success's words once every agent is done.
 * - A row per agent, hairlines between (Flat's grouped list): its avatar in its hue, its name, what it is doing in the
 *   muted ink, its CrewStateWord, and a bar in its hue. The bar grows on the responsive spring as you pass progress.
 * - The figure is the tasks done (CrewFigure, rolling on the expressive spring), "of" the total in the muted ink.
 * - Controlled: pass each agent's state, line and progress; it never moves on its own.
 * - Semantics: a group named by the title; the agents are a list; each bar is a progressbar named by its agent. The
 *   figure is said once each time it changes, in a polite status.
 */
import { motion } from "motion/react";
import { useTransition } from "@/motion";
import { crewLabel, crewToMarkState, HUE_FILL, type CrewAgent, type CrewState } from "@/components/agent-crew";
import { CrewAvatar } from "@/worlds/flat/agent-status";
import { CrewFigure, CrewStateWord } from "@/worlds/flat/agent-status";

export type CrewMember = CrewAgent & {
  /** Where it is. */
  state: CrewState;
  /** What it is doing, or did, in words: "Reading the Stripe docs". */
  line?: string;
  /** How far along, from 0 to 1. */
  progress: number;
};

export type CrewSwarmProps = {
  /** The swarm's name in the head. Default "Swarm". */
  title?: string;
  /** The agents, in crew order. */
  members: CrewMember[];
  /** Tasks done so far. */
  done: number;
  /** Tasks in all. */
  total: number;
  className?: string;
};

/** A crew of agents on one task, each in its own hue, with the tasks done as the figure. A Flat part. */
export function CrewSwarm({ title = "Swarm", members, done, total, className = "" }: CrewSwarmProps) {
  const grow = useTransition("responsive");
  const working = members.filter((m) => m.state === "working");
  const allDone = members.length > 0 && members.every((m) => m.state === "done");
  /* Colour is light (v1.25): one agent at work lights the paper in its hue, and one waiting on you lights it amber. */
  const lit = members.some((m) => m.state === "waiting") ? "ask" : working.length === 1 ? working[0].hue : undefined;
  const head: CrewState = working.length ? "working" : allDone ? "done" : members.some((m) => m.state === "waiting") ? "waiting" : "queued";

  return (
    <div role="group" aria-label={title} data-part="paper" data-depth-part="crew-swarm" data-lit={lit} className={"matter-paper grid w-full max-w-md min-w-0 rounded-surface bg-surface-1 py-2 text-fg forced-colors:border " + className}>
      <div className="flex min-w-0 items-center justify-between gap-3 px-4 pt-2 pb-1 sm:px-5">
        <span className="min-w-0 truncate text-body font-label">{title}</span>
        <CrewStateWord state={head} hue={working[0]?.hue}>
          {working.length ? `${working.length} working` : allDone ? "All done" : undefined}
        </CrewStateWord>
      </div>

      <ul className="m-0 list-none p-0">
        {members.map((m) => (
          <li key={m.name} className="grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 border-line px-4 py-2.5 not-first:border-t sm:px-5">
            <CrewAvatar agent={m} state={crewToMarkState(m.state)} className="row-span-2" />
            <span className="grid min-w-0 text-body">
              <span className="font-label">{crewLabel(m)}</span>
              {m.line && <span className="text-small text-fg-muted">{m.line}</span>}
            </span>
            <CrewStateWord state={m.state} hue={m.hue} />
            <span
              role="progressbar"
              aria-label={crewLabel(m)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(m.progress * 100)}
              className="col-span-2 h-1.5 overflow-hidden rounded-pill bg-block forced-colors:border"
            >
              <motion.span
                className={"block h-full origin-left rounded-pill forced-colors:bg-[CanvasText] " + HUE_FILL[m.hue]}
                initial={false}
                animate={{ scaleX: Math.max(0, Math.min(1, m.progress)) }}
                transition={grow}
              />
            </span>
          </li>
        ))}
      </ul>

      <div className="flex items-baseline justify-between gap-3 border-t border-line px-4 pt-3 pb-2 sm:px-5">
        <span className="text-body text-fg-muted">Tasks done</span>
        <span aria-hidden="true">
          <CrewFigure value={String(done)} unit={`of ${total}`} />
        </span>
      </div>
      <span role="status" className="sr-only">{`${done} of ${total} tasks done`}</span>
    </div>
  );
}
