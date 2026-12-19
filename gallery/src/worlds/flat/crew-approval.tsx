import { Button } from "@/components/button";
import type { CrewApprovalBodyProps } from "@/components/crew-approval";
import { CrewAvatar, crewLabel } from "@/components/crew-status";
import { WarningIcon } from "@/components/icons";
import { useMotionDial } from "@/motion";

const outcome = { once: "Allowed once", always: "Always allowed", deny: "Denied" };

export function CrewApprovalFlatBody({
  request: { command, where, risk, question }, agent, answer, onAnswer, className = "",
  riskId, onKeyDown, undoRef, allowRef,
}: CrewApprovalBodyProps) {
  const { reduced } = useMotionDial();
  const template = question
    ? question.includes("{command}") ? question : question + " {command}"
    : `Run {command}${where ? " in " + where : ""}?`;
  const [before, after] = template.split("{command}");
  const description = risk ? riskId : undefined;
  const control = "min-w-0 max-w-full shrink! h-auto! min-h-control-sm whitespace-normal! py-1 @max-[20rem]:px-1! @max-[20rem]:gap-1! " +
    (reduced ? "[--press-scale:1] [--dur-instant:0ms]" : "[--press-scale:0.97] [--dur-instant:140ms]");

  return (
    <div
      data-body="flat" data-part="paper" data-depth-part="crew-approval"
      role="group" aria-label={answer ? outcome[answer] : template.replace("{command}", () => command)}
      onKeyDown={onKeyDown}
      className={"matter-paper @container grid w-full min-w-0 max-w-md rounded-panel bg-surface-1 p-4 text-fg wrap-anywhere forced-colors:border " + className}
    >
      {/* Both layers size the same track. Visibility removes the inactive controls from tab order. */}
      <div className={"col-start-1 row-start-1 min-w-0 " + (answer ? "invisible" : "")}>
        <h3 className="m-0 text-[1.0625rem] leading-snug font-label! tracking-[-0.012em]">
          {before}<code className="font-mono">{command}</code>{after}
        </h3>
        <p className="mt-1 text-small text-fg-muted">
          {risk && (
            <span id={riskId}>
              <WarningIcon size={14} aria-hidden="true" className="mr-1 inline-block align-text-bottom text-warning-mark" />
              {risk} ·{" "}
            </span>
          )}
          asked by <CrewAvatar agent={agent} size={14} className="inline-block align-text-bottom" /> {crewLabel(agent)}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 @max-[20rem]:gap-1">
          <Button size="sm" type="button" className={"mr-auto " + control} variant="ghost" aria-describedby={description} onClick={() => onAnswer?.("always")}>
            Always allow
          </Button>
          <div className="flex min-w-0 flex-wrap justify-end gap-2">
            <Button size="sm" type="button" className={control} variant="secondary" aria-describedby={description} aria-keyshortcuts="Escape" onClick={() => onAnswer?.("deny")}>
              Deny
            </Button>
            <Button ref={allowRef} size="sm" type="button" className={control} variant="primary" aria-describedby={description} aria-keyshortcuts="Enter" onClick={() => onAnswer?.("once")}>
              Allow once <span aria-hidden="true">↵</span>
            </Button>
          </div>
        </div>
      </div>
      <div className={"col-start-1 row-start-1 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-well " + (answer ? "" : "invisible")}>
        <span className="min-w-0 text-body">
          {outcome[answer ?? "always"]} <span className="text-fg-muted">· <code className="font-mono">{command}</code></span>
        </span>
        <Button ref={undoRef} size="sm" type="button" className={control} variant="secondary" onClick={() => onAnswer?.(null)}>
          Undo
        </Button>
      </div>
      <span role="status" className="sr-only">{answer ? `${outcome[answer]} · ${command}` : ""}</span>
    </div>
  );
}
