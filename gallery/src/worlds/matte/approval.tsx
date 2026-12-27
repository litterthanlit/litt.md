/**
 * Approval, the Matte body: Depth's card, asked in plain words.
 *
 * - A question of the caller's own that does not place {command} is the title as written ("Update the database?"). One
 *   sentence under it says who wants to run what, with the exact command in mono. Otherwise the title is Depth's, the
 *   command inside it, and who asked stands under it.
 * - What saying yes may touch: the risky one is a yellow triangle and its word at the title's end ("Production"). The
 *   others are plain words after the sentence ("Can't be undone.").
 */
import { useId } from "react";
import type { ApprovalBodyProps } from "@/components/approval";
import { Tag } from "@/components/tag";
import { ApprovalFlatBody } from "@/worlds/flat/approval";

/** A touch as a sentence of its own: it ends in one full stop. */
const said = (label: string) => label.replace(/[.\s]+$/, "") + ".";

export function ApprovalMatteBody(props: ApprovalBodyProps) {
  const { plain, command, touches, answer, agentLabel, label } = props;
  const id = useId();
  /* The sentence says the agent's own name, without its role. */
  const who = agentLabel.split(" · ")[0];
  const risky = touches.filter((t) => t.risk);
  const rest = touches.filter((t) => !t.risk);
  const described = plain !== undefined || touches.length > 0;
  return (
    <ApprovalFlatBody
      {...props}
      data-body="matte"
      label={plain && !answer ? plain : label}
      skin={{
        title: plain,
        moreId: described ? id : undefined,
        asked: plain !== undefined,
        aside: risky.length > 0 && (
          <span className="flex max-w-full flex-wrap gap-x-3">
            {risky.map((t) => (
              <Tag key={t.label} status="warning">
                {t.label}
              </Tag>
            ))}
          </span>
        ),
        more: described && (
          <p id={id} className="mt-1 mb-0 min-w-0 text-body text-fg-muted">
            {plain && (
              <>
                {who} wants to run <code className="font-mono text-small text-fg">{command}</code>.{" "}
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
