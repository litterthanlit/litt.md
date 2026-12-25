/**
 * Approval, the Matte body: Depth's card, asked in plain words.
 *
 * - A question of the caller's own that does not place {command} is the title as written ("Update the database?"), and
 *   the exact command stands under it in mono. Otherwise the title is Depth's, the command inside it.
 * - Up to three small chips say what saying yes may touch. The risky one has a red dot, and its word ("Production");
 *   "Can't be undone" is said in words.
 */
import { useId } from "react";
import type { ApprovalBodyProps } from "@/components/approval";
import { ApprovalFlatBody } from "@/worlds/flat/approval";

export function ApprovalMatteBody(props: ApprovalBodyProps) {
  const { plain, command, touches, answer, label } = props;
  const id = useId();
  const described = plain !== undefined || touches.length > 0;
  return (
    <ApprovalFlatBody
      {...props}
      data-body="matte"
      label={plain && !answer ? plain : label}
      skin={{
        title: plain,
        moreId: described ? id : undefined,
        more: described && (
          <div id={id} className={"mt-2 grid min-w-0 gap-3 " + (touches.length > 0 ? "mb-3" : "mb-1")}>
            {plain && <code className="min-w-0 font-mono text-small text-fg">{command}</code>}
            {touches.length > 0 && (
              <ul aria-label="May touch" className="m-0 flex min-w-0 list-none flex-wrap gap-2 p-0">
                {touches.map((t) => (
                  <li key={t.label} className="inline-flex min-h-7 items-center gap-2 rounded-[calc(var(--radius-control)-4px)] border border-line-strong px-2.5 text-small text-fg">
                    {t.risk && <span aria-hidden="true" data-status-mark="" className="size-2 shrink-0 rounded-pill bg-danger-mark forced-colors:bg-[CanvasText]" />}
                    {t.label}
                    {t.risk && <span className="sr-only">, risky</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ),
      }}
    />
  );
}
