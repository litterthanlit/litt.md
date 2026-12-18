/**
 * AssistantStatus, a Depth part (skills/matter-ui/taste/matter-principles.md, Flat): what a writing assistant is doing
 * while it drafts, said in one white pill on the ground with Depth's AgentMark and the phase in words ("Searching 12
 * sources").
 *
 * - The pill: white paper on the ground (`bg-surface-1`, pill radius), holding the AgentMark beside the phase in ink
 *   and the detail in muted ink.
 * - Motion: the mark reflects the phase (thinking breathes, working pulses, idle holds when paused). A new phase
 *   arrives on Depth's expressive spring while the old words exit cleanly. Under reduced motion nothing moves.
 * - Semantics: role="status" with the phase and detail in words; the mark and visible words are aria-hidden, so the
 *   status is read once when it changes.
 */
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AgentMark, type AgentId, type AgentMarkState } from "@/components/agent-mark";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type AssistantPhase = "thinking" | "searching" | "reading" | "weighing" | "checking" | "writing";

/** The phases in the order an assistant usually passes through them. */
export const ASSISTANT_PHASES: AssistantPhase[] = ["thinking", "searching", "reading", "weighing", "checking", "writing"];

/** Each phase's own word, used when `label` is left out. */
export const PHASE_WORDS: Record<AssistantPhase, string> = {
  thinking: "Thinking",
  searching: "Searching",
  reading: "Reading",
  weighing: "Weighing",
  checking: "Checking",
  writing: "Writing",
};

export type AssistantStatusProps = {
  /** What the assistant is doing, which picks the mark state and the word. */
  phase: AssistantPhase;
  /** Which Depth agent to draw. Default "vesper". */
  agent?: AgentId;
  /** The word for the phase, in place of its own ("Thinking"). */
  label?: string;
  /** What it is working on, after the word, in the muted ink ("12 sources"). */
  detail?: string;
  /** Holds the mark at idle. Tie it to your stream, so it moves only while tokens arrive. */
  paused?: boolean;
  className?: string;
};

/** What a writing assistant is doing, in one white pill: Depth's AgentMark and the phase in words. A Depth part. */
export function AssistantStatus({ phase, agent = "vesper", label, detail, paused = false, className = "" }: AssistantStatusProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const leave = useExit("responsive");
  const seen = useRef(false);
  const word = label ?? PHASE_WORDS[phase];
  const said = detail ? `${word} ${detail}` : word;
  const markState: AgentMarkState = paused ? "idle" : phase === "thinking" || phase === "weighing" ? "thinking" : "working";

  const fresh = seen.current && !reduced;
  useEffect(() => {
    seen.current = true;
  }, []);

  return (
    <div
      role="status"
      data-depth-part="assistant-status"
      data-phase={phase}
      aria-label={said}
      className={
        "inline-flex h-13 max-w-full min-w-0 items-center gap-2.5 rounded-pill bg-surface-1 ps-2.5 pe-5 text-fg forced-colors:border sm:h-15 sm:gap-3 sm:ps-3 sm:pe-6 " +
        className
      }
    >
      <motion.span
        key={`${phase}-${agent}`}
        aria-hidden="true"
        initial={fresh ? { scale: 0.86 } : false}
        animate={{ scale: 1 }}
        transition={arrive}
        className="grid shrink-0 place-items-center"
      >
        <AgentMark agent={agent} size={32} state={markState} decorative />
      </motion.span>
      <span aria-hidden="true" className="relative grid min-w-0 overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.span
            key={said}
            initial={fresh ? { y: 18, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1, transition: arrive }}
            exit={{ y: -14, opacity: 0, transition: leave }}
            className="col-start-1 row-start-1 truncate text-body"
          >
            <b className="font-label">{word}</b>
            {detail && <span className="text-fg-muted"> {detail}</span>}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
}
