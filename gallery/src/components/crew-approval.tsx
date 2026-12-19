import { useId, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { Button } from "@/components/button";
import { CrewAvatar, crewLabel, type CrewAgent } from "@/components/crew-status";
import { WarningIcon } from "@/components/icons";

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

const outcome = { once: "Allowed once", always: "Always allowed", deny: "Denied" };

/** An agent asking before it runs a command in Depth. The caller owns the answer. */
export function CrewApproval({
  request: { command, where, risk, question }, agent, answer, onAnswer, className = "",
}: CrewApprovalProps) {
  const riskId = useId();
  const focusTarget = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);

  // The gallery tile also updates automatically. Move focus only after a local decision.
  useLayoutEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    focusTarget.current?.focus({ preventScroll: true });
  }, [answer]);

  function decide(next: CrewAnswer | null) {
    pending.current = true;
    onAnswer?.(next);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing || (e.key !== "Escape" && e.key !== "Enter")) return;
    if (answer) {
      // Holding Enter after approval must not activate the newly focused Undo.
      if (e.key === "Enter" && e.repeat) e.preventDefault();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) decide(e.key === "Escape" ? "deny" : "once");
  }

  const template = question
    ? question.includes("{command}") ? question : question + " {command}"
    : `Run {command}${where ? " in " + where : ""}?`;
  const [before, after] = template.split("{command}");
  const description = risk ? riskId : undefined;
  const control = "min-w-0 max-w-full shrink! h-auto! min-h-control-sm whitespace-normal! py-1 @max-[20rem]:px-1! @max-[20rem]:gap-1!";

  return (
    <div
      data-body="flat" data-part="paper" data-depth-part="crew-approval"
      role="group" aria-label={answer ? outcome[answer] : template.replace("{command}", () => command)}
      onKeyDown={onKeyDown}
      className={"matter-paper @container w-full min-w-0 max-w-md rounded-panel bg-surface-1 p-4 text-fg wrap-anywhere forced-colors:border " + className}
    >
      <h3 className={"m-0 min-w-0 text-h4 font-label! transition-colors duration-(--dur-responsive) ease-responsive " + (answer ? "text-fg-muted" : "")}>
        {before}<code className="font-mono">{command}</code>{after}
      </h3>
      <p className="mt-1 text-small text-fg-muted">
        {risk && (
          <span id={riskId}>
            <WarningIcon size={14} aria-hidden="true" className="mr-1 inline-block align-text-bottom text-warning-mark" />
            {risk} ·{" "}
          </span>
        )}
        asked by{" "}
        <span className="inline-block max-w-full">
          <CrewAvatar agent={agent} size={14} className="inline-block align-text-bottom" /> {crewLabel(agent)}
        </span>
      </p>
      {/* Both rows share one cell, so answering swaps them and nothing below moves. Visibility keeps the hidden row out of the tab order. */}
      <div className="mt-4 grid min-w-0">
        <div className={"col-start-1 row-start-1 flex min-w-0 flex-wrap items-center justify-end gap-2 @max-[20rem]:gap-1 " + (answer ? "invisible" : "")}>
          <Button size="sm" type="button" className={"mr-auto " + control} variant="ghost" aria-describedby={description} onClick={() => decide("always")}>
            Always allow
          </Button>
          <div className="flex min-w-0 flex-wrap justify-end gap-2">
            <Button size="sm" type="button" className={control} variant="secondary" aria-describedby={description} aria-keyshortcuts="Escape" onClick={() => decide("deny")}>
              Deny
            </Button>
            <Button ref={answer ? null : focusTarget} size="sm" type="button" className={control} variant="primary" aria-describedby={description} aria-keyshortcuts="Enter" onClick={() => decide("once")}>
              Allow once <span aria-hidden="true">↵</span>
            </Button>
          </div>
        </div>
        <div className={"col-start-1 row-start-1 flex min-w-0 flex-wrap items-center justify-between gap-2 " + (answer ? "" : "invisible")}>
          <span className="min-w-0 text-body">{outcome[answer ?? "always"]}</span>
          <Button ref={answer ? focusTarget : null} size="sm" type="button" className={control} variant="secondary" onClick={() => decide(null)}>
            Undo
          </Button>
        </div>
      </div>
      <span role="status" className="sr-only">{answer ? `${outcome[answer]} · ${command}` : ""}</span>
    </div>
  );
}
