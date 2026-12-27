/**
 * Approval, the Matte body: Depth's card, asked in plain words.
 *
 * - A question of the caller's own that does not place {command} is the title as written ("Update the database?"). One
 *   sentence under it says who wants to run what, with the exact command in mono. Otherwise the title is Depth's, the
 *   command inside it, and who asked stands under it.
 * - What saying yes may touch: the risky one is a yellow triangle and its word at the title's end ("Production"). The
 *   others are plain words after the sentence ("Can't be undone.").
 * - Its moment is the answer. Only what changed moves: the verb in the sentence turns over ("wants to run", "is running",
 *   "ran"), and the triangle becomes a disc that fills with `run` and then a check. The title follows with the words in
 *   `run`, and once it is done the card closes up under the sentence. Without `run` a yes is the check at once.
 */
import { useId } from "react";
import type { ApprovalBodyProps } from "@/components/approval";
import { Roll } from "@/motion/change";
import { WorkMark, type WorkState } from "@/worlds/matte/tag";
import { ApprovalFlatBody } from "@/worlds/flat/approval";

/** A touch as a sentence of its own: it ends in one full stop. */
const said = (label: string) => label.replace(/[.\s]+$/, "") + ".";

export function ApprovalMatteBody(props: ApprovalBodyProps) {
  const { plain, command, touches, answer, run, agentLabel, label } = props;
  const id = useId();
  /* The sentence says the agent's own name, without its role. */
  const who = agentLabel.split(" · ")[0];
  const risky = touches.filter((t) => t.risk);
  const rest = touches.filter((t) => !t.risk);
  const described = plain !== undefined || touches.length > 0;
  const ran = !!run && run.progress >= 1;
  const state: WorkState = !answer ? "asks" : answer === "deny" ? "stopped" : run && !ran ? "working" : "done";
  const verb = !answer ? "wants to run" : answer === "deny" ? "won't run" : run ? (ran ? "ran" : "is running") : answer === "always" ? "can always run" : "can run";
  const title = run && plain !== undefined ? (ran ? run.done : run.now) : plain;
  return (
    <ApprovalFlatBody
      {...props}
      data-body="matte"
      label={plain && !answer ? plain : label}
      skin={{
        title: title && <Roll>{title}</Roll>,
        tells: !!run && plain !== undefined,
        settled: ran,
        moreId: described ? id : undefined,
        asked: plain !== undefined,
        aside: risky.length > 0 && (
          <span className="flex max-w-full flex-wrap gap-x-3">
            {risky.map((t) => (
              <span key={t.label} className="inline-flex h-7 max-w-full items-center gap-1.5 text-small text-fg">
                <WorkMark state={state} progress={run?.progress} />
                <span className="min-w-0 truncate">{t.label}</span>
              </span>
            ))}
          </span>
        ),
        more: described && (
          <p id={id} className="mt-1 mb-0 min-w-0 text-body text-fg-muted">
            {plain && (
              <>
                {who} <Roll>{verb}</Roll> <code className="font-mono text-small text-fg">{command}</code>.{" "}
              </>
            )}
            {risky.length > 0 && <span className="sr-only">Risky: {said(risky.map((t) => t.label).join(", "))} </span>}
            {rest.map((t) => said(t.label)).join(" ")}
          </p>
        ),
      }}
    />
  );
}
