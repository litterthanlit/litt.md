import { Button } from "@/components/button";
import { useId, useLayoutEffect, useRef, type KeyboardEventHandler, type Ref } from "react";
import { motion } from "motion/react";
import { CrewApprovalFlatBody } from "@/worlds/flat/crew-approval";
import { byWorld, useMaterial, useMotionDial, useTransition } from "@/motion";
import { CheckCircleIcon, WarningIcon } from "@/components/icons";
import { CrewAvatar, crewLabel, type CrewAgent } from "@/components/crew-status";

export type CrewAnswer = "deny" | "always" | "once";

export type CrewApprovalProps = {
  /** The command, optional location, risk and question. Use {command} in a custom Depth question. */
  request: {
    command: string;
    where?: string;
    risk?: string;
    question?: string;
  };
  /** The agent that asked, identified by name and role. */
  agent: CrewAgent;
  /** The answer given, or null while it waits. */
  answer: CrewAnswer | null;
  /** Called with the answer, and with null by Undo. */
  onAnswer?: (answer: CrewAnswer | null) => void;
  /** Extra classes on the card. */
  className?: string;
};

const OUTCOME: Record<CrewAnswer, { word: string; next: (a: string) => string }> = {
  once: { word: "Allowed", next: () => "Running it now." },
  always: { word: "Always allowed", next: (a) => `${a} won't ask again here.` },
  deny: { word: "Denied", next: (a) => `${a} will find another way.` },
};

export type CrewApprovalBodyProps = CrewApprovalProps & {
  riskId: string;
  onKeyDown: KeyboardEventHandler<HTMLDivElement>;
  undoRef: Ref<HTMLButtonElement>;
  allowRef: Ref<HTMLButtonElement>;
};

/** An agent asking before it runs a command. The caller owns the answer. */
export function CrewApproval(props: CrewApprovalProps) {
  const Body = byWorld(useMaterial(), { press: PressBody, flat: CrewApprovalFlatBody, matte: PressBody });
  const riskId = useId();
  const undoRef = useRef<HTMLButtonElement>(null);
  const allowRef = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);

  // Only move focus after an interaction here, never on a gallery tile's automatic updates.
  useLayoutEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    (props.answer ? undoRef : allowRef).current?.focus({ preventScroll: true });
  }, [props.answer]);

  function decide(answer: CrewAnswer | null) {
    pending.current = true;
    props.onAnswer?.(answer);
  }

  const onKeyDown: KeyboardEventHandler<HTMLDivElement> = (e) => {
    if (e.nativeEvent.isComposing || (e.key !== "Escape" && e.key !== "Enter")) return;
    if (props.answer) {
      // Holding Enter after approval must not activate the newly focused Undo.
      if (e.key === "Enter" && e.repeat) e.preventDefault();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) decide(e.key === "Escape" ? "deny" : "once");
  };

  return <Body {...props} riskId={riskId} onAnswer={decide} onKeyDown={onKeyDown} undoRef={undoRef} allowRef={allowRef} />;
}

function PressBody({ request: { question = "Run this command?", command, where, risk }, agent, answer, onAnswer, className = "", riskId, onKeyDown, undoRef, allowRef }: CrewApprovalBodyProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const rise = useTransition("responsive");
  const out = answer ? OUTCOME[answer] : null;

  return (
    <div
      role="group"
      aria-label={question}
      data-part="paper" data-depth-part="crew-approval"
      data-body="press"
      onKeyDown={onKeyDown}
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

      <div className="grid gap-0.5 rounded-well bg-block px-3 py-2.5">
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
          <Button ref={undoRef} size="sm" variant="secondary" type="button" onClick={() => onAnswer?.(null)}>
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
          <Button ref={allowRef} size="sm" variant="primary" type="button" aria-describedby={risk ? riskId : undefined} onClick={() => onAnswer?.("once")}>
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
