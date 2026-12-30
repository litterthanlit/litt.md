/**
 * Approval, the Depth body (skills/matter-ui/taste/anatomies.md, Approval): the question is the title (`text-h4` at
 * the label weight) with the command inline in mono, on one white paper. One muted meta line under it carries the risk
 * (an amber triangle) and who asked. The actions are "Always allow" ghost on the left, then Deny, then "Allow once" as
 * the primary with ↵. Answering swaps only the action row for the outcome and Undo in the same grid cell; the question
 * stays, muted, so the card still says what was decided and nothing below moves. Undo takes focus.
 */
import type { ReactNode } from "react";
import { Button } from "@/components/button";
import { WarningIcon } from "@/components/icons";
import { CrewMark } from "@/components/parallel-agents";
import type { ApprovalBodyProps } from "@/components/approval";

/** What another world that shares this body may change. Depth changes nothing. */
export type ApprovalSkin = {
  /** The title, in place of the question with the command inside it. */
  title?: ReactNode;
  /** What stands at the title's end, such as the one risk in a word. */
  aside?: ReactNode;
  /** What stands between the title and the line on who asked. */
  more?: ReactNode;
  /** `more` already says who asked, so the line under it keeps only the risk. */
  asked?: boolean;
  /** The title changes with the answer, so it stays in full ink. */
  tells?: boolean;
  /** Nothing is left to press: the row of buttons folds away. */
  settled?: boolean;
  /** Ids in `more` that describe every answer. */
  moreId?: string;
};

const DEPTH: ApprovalSkin = {};

/** Depth: the asking paper, an agent's question in ink and its answer swapped in where the buttons were. */
export function ApprovalFlatBody({
  className, label, before, command, after, risk, riskId, agent, agentLabel, answer, outcome, allowRef, undoRef, decide, onKeyDown, status, skin = DEPTH, "data-body": as,
}: ApprovalBodyProps & { skin?: ApprovalSkin; "data-body"?: "matte" }) {
  const description = [skin.moreId, risk ? riskId : undefined].filter(Boolean).join(" ") || undefined;
  const control = "min-w-0 max-w-full shrink! h-auto! min-h-control-sm whitespace-normal! py-1";

  return (
    <div
      data-body="flat" {...(as && { "data-body": as })} data-part="paper" data-depth-part="approval"
      role="group" aria-label={label} tabIndex={skin.settled ? -1 : undefined}
      onKeyDown={onKeyDown}
      className={"matter-paper w-full min-w-0 max-w-md rounded-panel bg-surface-1 p-4 text-fg wrap-anywhere focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " + className}
    >
      <div className={skin.aside ? "flex flex-wrap items-center justify-between gap-x-3 gap-y-1" : "contents"}>
        <h3 className={"m-0 min-w-0 text-h4 font-label! transition-colors duration-(--dur-responsive) ease-responsive " + (answer && !skin.tells ? "text-fg-muted" : "")}>
          {skin.title ?? <>{before}<code className="font-mono">{command}</code>{after}</>}
        </h3>
        {skin.aside}
      </div>
      {skin.more}
      {(risk || !skin.asked) && <p className="mt-1 text-small text-fg-muted">
        {risk && (
          <span id={riskId}>
            <WarningIcon size={14} aria-hidden="true" className="mr-1 inline-block align-text-bottom text-warning-mark" />
            {risk}{!skin.asked && <> ·{" "}</>}
          </span>
        )}
        {!skin.asked && (
          <>
            {risk ? "asked" : "Asked"} by{" "}
            <span className="inline-block max-w-full">
              <CrewMark agent={agent} size={14} className="inline-block align-text-bottom" /> {agentLabel}
            </span>
          </>
        )}
      </p>}
      {/* Both rows share one cell, so answering swaps them and nothing below moves. Visibility keeps the hidden row out of the tab order. */}
      <div data-settled={skin.settled ? "" : undefined} inert={skin.settled} className={"grid min-w-0 " + (skin.tells ? "transition-[grid-template-rows] duration-(--dur-responsive) ease-responsive " : "") + (skin.settled ? "grid-rows-[0fr] *:min-h-0 *:overflow-hidden" : "grid-rows-[1fr] *:pt-4") /* matter-allow: R14 0fr to 1fr disclosure */}>
        <div className={"col-start-1 row-start-1 flex min-w-0 flex-wrap items-center justify-end gap-2 " + (answer ? "invisible" : "")}>
          <Button size="sm" type="button" className={"mr-auto -ml-3 in-[[data-material=matte]]:-ml-3.5 " + control} variant="ghost" aria-describedby={description} onClick={() => decide("always")}>
            Always allow
          </Button>
          <div className="flex min-w-0 flex-wrap justify-end gap-2">
            <Button size="sm" type="button" className={control} variant="secondary" aria-describedby={description} aria-keyshortcuts="Escape" onClick={() => decide("deny")}>
              Deny
            </Button>
            <Button ref={allowRef} size="sm" type="button" className={control} variant={answer ? "secondary" : "primary"} keys="↵" aria-describedby={description} aria-keyshortcuts="Enter" onClick={() => decide("once")}>
              Allow once
            </Button>
          </div>
        </div>
        <div className={"col-start-1 row-start-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 " + (answer ? "" : "invisible")}>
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
