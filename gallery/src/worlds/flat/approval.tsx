/**
 * Approval, the Depth body (skills/matter-ui/taste/anatomies.md, Approval): the question is the title (`text-h4` at
 * the label weight) with the command inline in mono, on one white paper. One muted meta line under it carries the risk
 * (an amber triangle) and who asked. The actions are "Always allow" ghost on the left, then Deny, then "Allow once" as
 * the primary with ↵. Answering swaps only the action row for the outcome and Undo in the same grid cell; the question
 * stays, muted, so the card still says what was decided and nothing below moves. Undo takes focus.
 */
import { Button } from "@/components/button";
import { WarningIcon } from "@/components/icons";
import { CrewAvatar } from "@/worlds/flat/agent-status";
import type { ApprovalBodyProps } from "@/components/approval";

/** Depth: the asking paper, an agent's question in ink and its answer swapped in where the buttons were. */
export function ApprovalFlatBody({
  className, label, before, command, after, risk, riskId, agent, agentLabel, answer, outcome, allowRef, undoRef, decide, onKeyDown, status,
}: ApprovalBodyProps) {
  const description = risk ? riskId : undefined;
  const control = "min-w-0 max-w-full shrink! h-auto! min-h-control-sm whitespace-normal! py-1 @max-[20rem]:px-1! @max-[20rem]:gap-1!";

  return (
    <div
      data-body="flat" data-part="paper" data-depth-part="approval"
      role="group" aria-label={label}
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
          <CrewAvatar agent={agent} size={14} className="inline-block align-text-bottom" /> {agentLabel}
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
            <Button ref={allowRef} size="sm" type="button" className={control} variant={answer ? "secondary" : "primary"} aria-describedby={description} aria-keyshortcuts="Enter" onClick={() => decide("once")}>
              Allow once <span aria-hidden="true">↵</span>
            </Button>
          </div>
        </div>
        <div className={"col-start-1 row-start-1 flex min-w-0 flex-wrap items-center justify-between gap-2 " + (answer ? "" : "invisible")}>
          <span className="min-w-0 text-body">{outcome}</span>
          <Button ref={undoRef} size="sm" type="button" className={control} variant="secondary" onClick={() => decide(null)}>
            Undo
          </Button>
        </div>
      </div>
      {status}
    </div>
  );
}
