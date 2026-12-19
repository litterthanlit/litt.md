/**
 * CrewApproval, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat; v1.25): an agent of a crew asking before
 * it runs something. The command, where and who asked, the risk in words, and three answers with the usual one in the
 * pop.
 *
 * - Colour is light (v1.25): while it waits for an answer its paper glows amber, and the glow goes once you answer.
 * - Paper on the grey ground. The head asks the question; the amber glow is the whole signal that it waits, so no word
 *   repeats it. Once answered the head says the outcome in ink with a green check (a grey one for Denied).
 * - The command sits in a grey well. The line below names the working directory, agent and role.
 * - The risk is said in ink words after an amber triangle (SKILL.md, Status: warnings are ink): "Changes the database".
 * - The answers: Deny and Always allow as quiet blocks, Allow once in the pop (R6), the answer a person usually gives.
 *   Once answered, the answers make way for what happens next and an Undo, and the head says Allowed, Always allowed or
 *   Denied, rolling in on the expressive spring.
 * - Controlled: pass `answer` and act on onAnswer. Escape gives Deny.
 * - Semantics: a group named by the question; the command is code; the risk is part of each answer's description, so a
 *   screen reader hears it with the choice. The outcome is said in a polite status.
 */
import { Button } from "@/components/button";
import { useId } from "react";
import { motion } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import { CheckCircleIcon, WarningIcon } from "@/components/icons";
import { CrewAvatar, crewLabel, type CrewAgent } from "@/components/crew-status";

export type CrewAnswer = "deny" | "always" | "once";

export type CrewApprovalProps = {
  /** The question in the head. Default "Run this command?". */
  question?: string;
  /** The exact command: "npm run db:migrate". */
  command: string;
  /** Where it runs: "checkout-service". */
  where?: string;
  /** The agent that asked, identified by name and role. */
  agent: CrewAgent;
  /** The risk, in words: "Changes the database". Leave it out for a safe command. */
  risk?: string;
  /** The answer given, or null while it waits. */
  answer: CrewAnswer | null;
  /** Called with the answer, and with null by Undo. */
  onAnswer?: (answer: CrewAnswer | null) => void;
  className?: string;
};

const OUTCOME: Record<CrewAnswer, { word: string; next: (a: string) => string }> = {
  once: { word: "Allowed", next: () => "Running it now." },
  always: { word: "Always allowed", next: (a) => `${a} won't ask again here.` },
  deny: { word: "Denied", next: (a) => `${a} will find another way.` },
};

/** An agent asking before it runs a command: the command, the risk in words and three answers. A Flat part. */
export function CrewApproval({ question = "Run this command?", command, where, agent, risk, answer, onAnswer, className = "" }: CrewApprovalProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const rise = useTransition("responsive");
  const riskId = useId();
  const out = answer ? OUTCOME[answer] : null;

  return (
    <div
      role="group"
      aria-label={question}
      data-part="paper" data-depth-part="crew-approval"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || answer) return;
        e.preventDefault();
        e.stopPropagation();
        onAnswer?.("deny");
      }}
      data-lit={answer ? undefined : "ask"}
      className={"matter-paper grid w-full max-w-md min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg sm:p-5 forced-colors:border " + className}
    >
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2.5">
          <CrewAvatar agent={agent} size={22} state={answer === "deny" ? "sorry" : answer ? "done" : "waiting"} />
          <span className="min-w-0 truncate text-body font-label">{question}</span>
        </span>
        {out && (
          <span className={"inline-flex items-center gap-1.5 overflow-hidden text-small font-label whitespace-nowrap " + (answer === "deny" ? "text-fg-muted" : "text-fg")}>
            {answer !== "deny" && <CheckCircleIcon size={14} aria-hidden="true" className="shrink-0 text-success-mark" />}
            <motion.span key={answer} initial={reduced ? false : { y: "0.5em", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={arrive}>
              {out.word}
            </motion.span>
          </span>
        )}
      </div>

      <div className="grid gap-0.5 rounded-control bg-block px-3 py-2.5">
        <code className="truncate font-mono text-small text-fg">{command}</code>
        <span className="text-small text-fg-muted">
          {where && <>in {where}, </>}<span className="inline-block">asked by <span className="font-label text-fg">{crewLabel(agent)}</span></span>
        </span>
      </div>

      {risk && (
        <p id={riskId} className="m-0 flex items-center gap-1.5 text-small font-label text-fg">
          <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark" />
          {risk}
        </p>
      )}

      {answer ? (
        <motion.div initial={reduced ? false : { y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={rise} className="flex min-h-9 items-center justify-between gap-3">
          <span className="min-w-0 text-body text-fg-muted">{out!.next(crewLabel(agent))}</span>
          <Button size="sm" variant="secondary" type="button" onClick={() => onAnswer?.(null)}>
            Undo
          </Button>
        </motion.div>
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="secondary" type="button" aria-describedby={risk ? riskId : undefined} aria-keyshortcuts="Escape" onClick={() => onAnswer?.("deny")}>
            Deny
          </Button>
          <Button size="sm" variant="secondary" type="button" aria-describedby={risk ? riskId : undefined} onClick={() => onAnswer?.("always")}>
            Always allow
          </Button>
          <Button size="sm" variant="primary" type="button" aria-describedby={risk ? riskId : undefined} onClick={() => onAnswer?.("once")}>
            Allow once
          </Button>
        </div>
      )}

      <span role="status" className="sr-only">
        {out ? `${out.word}. ${out.next(crewLabel(agent))}` : ""}
      </span>
    </div>
  );
}
