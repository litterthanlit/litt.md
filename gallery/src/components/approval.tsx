/**
 * Approval: an agent asks before it runs something (skills/matter-ui/taste/anatomies.md, Approval). The question is
 * the one loud thing, set as the title with the command inline in mono. One muted meta line under it says the risk
 * (an amber triangle) and who asked.
 *
 * - Actions: "Always allow" ghost on the left, then Deny, then "Allow once" as the primary with ↵. Enter allows once and
 *   Esc denies while the question waits; answering ends the shortcut.
 * - Answering swaps only the action row for the outcome and Undo in the same grid cell, so nothing below moves. The
 *   question stays, muted, so the card still says what was decided. Undo takes focus after a local decision.
 * - Pass `run` to follow the command after a yes. Matte's title then says what is happening and what happened, its mark
 *   fills and turns into a check, and Undo leaves once it is done. The other worlds announce the end and look the same.
 * - The caller owns the answer: pass `answer` and handle `onAnswer`, which gets null from Undo.
 * - Press, here: a recessed tray (--tray, --tray-shade) holds the question in a cut-in field (--cut, --cut-shade) and the
 *   keys under it are the world's Buttons, which sink --press-depth. Depth, worlds/flat/approval.tsx: the same card on one
 *   white paper with glass buttons. Plain, Device, Rack and Heat draw the Press body in their own tokens.
 * - Plain's keys are words with no box, so its action row keeps wider gaps and
 *   stands flush under the question.
 * - One contract, two bodies (proposals/worlds.md, Bodies). This file is the contract: the props, the template of the
 *   question, the keys, the focus after an answer and the live status. It resolves them once into ApprovalBodyProps and
 *   renders the body the material picks (byWorld).
 * - Semantics: a group named by the question. Every answer is described by the risk, so a screen reader hears both. The
 *   outcome and command are announced in a polite status.
 */
import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { Button } from "@/components/button";
import { WarningIcon } from "@/components/icons";
import { crewLabel, type CrewAgent } from "@/components/agent-crew";
import { byWorld, useMaterial } from "@/motion";
import { ApprovalFlatBody } from "@/worlds/flat/approval";
import { ApprovalMatteBody } from "@/worlds/matte/approval";

export type ApprovalAnswer = "deny" | "always" | "once";

export type ApprovalProps = {
  /**
   * The command, optional location, risk and question. Use {command} in a custom question. Matte keeps a question without
   * it as the title, with the command in a sentence under it, and says `touches`: up to three short words on what saying
   * yes may touch, the one marked with `risk` beside a yellow triangle ("Production", "Can't be undone").
   */
  request: {
    command: string;
    where?: string;
    risk?: string;
    question?: string;
    touches?: { label: string; risk?: boolean }[];
  };
  /** The agent that asked, identified by name and role. */
  agent: CrewAgent;
  /** The answer given, or null while it waits. */
  answer: ApprovalAnswer | null;
  /**
   * How the allowed command is going: `progress` from 0 to 1, and the title while it runs ("Updating the database") and
   * once it has ("Database updated"). Matte draws it, and takes Undo away at 1. Leave it out when you can't tell.
   */
  run?: { progress: number; now: string; done: string };
  /** Called with the answer, and with null by Undo. */
  onAnswer?: (answer: ApprovalAnswer | null) => void;
  /** Extra classes on the card. */
  className?: string;
};

/** What a body gets from the contract: the question split around the command, the keys and the refs. A body adds its look and its data-body. */
export type ApprovalBodyProps = {
  className: string;
  /** The group's name: the question, or the outcome once answered. */
  label: string;
  /** The question's words before and after the command. */
  before: string;
  command: string;
  after: string;
  risk: string | undefined;
  /** The id the risk sits under, for aria-describedby; undefined without a risk. */
  riskId: string | undefined;
  agent: CrewAgent;
  agentLabel: string;
  /** The caller's question, when it does not place {command} itself. */
  plain: string | undefined;
  /** At most three. */
  touches: { label: string; risk?: boolean }[];
  answer: ApprovalAnswer | null;
  /** The decided outcome in words ("Allowed once"); a placeholder while waiting. */
  outcome: string;
  /** How the allowed command is going, once there is a yes. */
  run: ApprovalProps["run"];
  /** Goes on Allow once while it waits. */
  allowRef: Ref<HTMLButtonElement> | null;
  /** Goes on Undo once answered, so Undo takes focus. */
  undoRef: Ref<HTMLButtonElement> | null;
  decide: (next: ApprovalAnswer | null) => void;
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
  /** The polite live region, for the body to set last. */
  status: ReactNode;
};

const OUTCOME: Record<ApprovalAnswer, string> = { once: "Allowed once", always: "Always allowed", deny: "Denied" };

/** An agent asking before it runs a command. The caller owns the answer. */
export function Approval({ request: { command, where, risk, question, touches }, agent, answer, run, onAnswer, className = "" }: ApprovalProps) {
  const Body = byWorld(useMaterial(), { press: ApprovalPressBody, flat: ApprovalFlatBody, matte: ApprovalMatteBody });
  const riskId = useId();
  const focusTarget = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);

  // The gallery tile also updates automatically. Move focus only after a local decision.
  useLayoutEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    focusTarget.current?.focus({ preventScroll: true });
  }, [answer]);

  /* Matte takes Undo away once the command has run, so a keyboard that was on it lands on the card. */
  const going = answer && answer !== "deny" ? run : undefined;
  const ran = !!going && going.progress >= 1;
  useLayoutEffect(() => {
    const undo = focusTarget.current;
    if (ran && undo && document.activeElement === undo && undo.closest("[data-settled]")) undo.closest<HTMLElement>("[role=group]")?.focus({ preventScroll: true });
  }, [ran]);

  function decide(next: ApprovalAnswer | null) {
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

  return (
    <Body
      className={className}
      label={answer ? OUTCOME[answer] : template.replace("{command}", () => command)}
      before={before!}
      command={command}
      after={after ?? ""}
      risk={risk}
      riskId={risk ? riskId : undefined}
      agent={agent}
      agentLabel={crewLabel(agent)}
      plain={question && !question.includes("{command}") ? question : undefined}
      touches={touches?.slice(0, 3) ?? []}
      answer={answer}
      outcome={OUTCOME[answer ?? "always"]}
      run={going}
      allowRef={answer ? null : focusTarget}
      undoRef={answer ? focusTarget : null}
      decide={decide}
      onKeyDown={onKeyDown}
      status={<span role="status" className="sr-only">{answer ? (ran ? going.done : `${OUTCOME[answer]} · ${command}`) : ""}</span>}
    />
  );
}

/* Press, the instrument: the question sits in a field cut into a recessed tray, and the keys are the world's Buttons under it. */
function ApprovalPressBody({
  className, label, before, command, after, risk, riskId, agentLabel, answer, outcome, allowRef, undoRef, decide, onKeyDown, status,
}: ApprovalBodyProps) {
  const description = risk ? riskId : undefined;
  /* A line with no risk before it starts with a capital. The worlds that share this body keep theirs. */
  const asked = useMaterial() === "press" && !risk ? "Asked by" : "asked by";
  const control = "min-w-0 max-w-full shrink! h-auto! min-h-control-sm whitespace-normal! py-1";
  const gaps = "gap-2 in-[[data-material=plain]]:gap-x-6";
  return (
    <div
      data-body="press"
      role="group" aria-label={label}
      onKeyDown={onKeyDown}
      className={"@container grid w-full min-w-0 max-w-md gap-2 rounded-surface bg-tray p-2 in-[[data-material=plain]]:p-0 text-fg wrap-anywhere shadow-(--tray-shade) forced-colors:border in-[[data-material=device]]:rounded-none in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:p-0 in-[[data-material=device]]:shadow-none " + className}
    >
      <div className="min-w-0 rounded-control bg-cut px-3 in-[[data-material=plain]]:px-0 py-2.5 shadow-(--cut-shade) forced-colors:border in-[[data-material=device]]:rounded-none in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:px-0 in-[[data-material=device]]:shadow-none">
        <h3 className={"m-0 min-w-0 text-h4 font-label! transition-colors duration-(--dur-instant) ease-matter " + (answer ? "text-fg-muted" : "")}>
          {before}<code className="font-mono">{command}</code>{after}
        </h3>
        <p className="mt-1 text-small text-fg-muted">
          {risk && (
            <span id={riskId}>
              <WarningIcon size={14} aria-hidden="true" className="mr-1 inline-block align-text-bottom text-warning-mark" />
              {risk} ·{" "}
            </span>
          )}
          {asked} {agentLabel}
        </p>
      </div>
      <div className="grid min-w-0">
        <div className={"col-start-1 row-start-1 flex min-w-0 flex-wrap items-center justify-end " + gaps + (answer ? " invisible" : "")}>
          <Button size="sm" type="button" className={"mr-auto " + control} variant="ghost" aria-describedby={description} onClick={() => decide("always")}>
            Always allow
          </Button>
          <div className={"flex min-w-0 flex-wrap justify-end " + gaps}>
            <Button size="sm" type="button" className={control} variant="secondary" aria-describedby={description} aria-keyshortcuts="Escape" onClick={() => decide("deny")}>
              Deny
            </Button>
            <Button ref={allowRef} size="sm" type="button" className={control} variant={answer ? "secondary" : "primary"} keys="↵" aria-describedby={description} aria-keyshortcuts="Enter" onClick={() => decide("once")}>
              Allow once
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
