/**
 * CrewChanges, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat; v1.25): the files a crew changed, each
 * marked in the hue of the agent that saved it, with the code's own counts.
 *
 * - Paper on the grey ground. The head says "Changes" and how many files in the muted ink.
 * - A row per file, hairlines between: a small square in the agent's hue, the path in the mono face, the counts as code
 *   keeps them (R11's exception: "+12 −3" in success and danger), and five blocks that show the share added and
 *   removed. A new row rises in on the responsive spring.
 * - Before any file, one muted line says where they will come from.
 * - Review is a quiet block and Commit the pop (R6). Commit says Committed once it is pressed.
 * - Semantics: a group named "Changes"; the files are a list, each row said as "checkout/pay.tsx, 12 added, 3 removed,
 *   by Builder". The blocks and squares are aria-hidden.
 */
import { AnimatePresence, motion } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import { CREW_PRIMARY, CREW_QUIET, HUE_FILL, type CrewAgent } from "@/components/crew-status";

export type CrewFile = {
  /** The file's path: "checkout/pay.tsx". */
  path: string;
  /** Lines added. */
  added: number;
  /** Lines removed. */
  removed: number;
  /** The agent that saved it. Its hue marks the row. */
  agent: CrewAgent;
};

export type CrewChangesProps = {
  /** The changed files, in the order they were saved. */
  files: CrewFile[];
  /** Whether the changes are committed. */
  committed?: boolean;
  onReview?: () => void;
  onCommit?: () => void;
  className?: string;
};

/** The files a crew changed, each in the hue of the agent that saved it, with +/− counts. A Flat part. */
export function CrewChanges({ files, committed = false, onReview, onCommit, className = "" }: CrewChangesProps) {
  const { reduced } = useMotionDial();
  const rise = useTransition("responsive");

  return (
    <div role="group" aria-label="Changes" data-part="paper" data-depth-part="crew-changes" className={"matter-paper grid w-full max-w-md min-w-0 rounded-surface bg-surface-1 py-2 text-fg forced-colors:border " + className}>
      <div className="flex min-w-0 items-center justify-between gap-3 px-4 pt-2 pb-1 sm:px-5">
        <span className="text-body font-label">Changes</span>
        <span className="text-small tabular-nums text-fg-muted">{files.length ? `${files.length} file${files.length === 1 ? "" : "s"}` : "No files yet"}</span>
      </div>

      <ul className="m-0 min-h-12 list-none p-0">
        <AnimatePresence initial={false}>
          {files.map((f) => {
            const adds = f.added + f.removed ? Math.round((5 * f.added) / (f.added + f.removed)) : 0;
            return (
              <motion.li
                key={f.path}
                aria-label={`${f.path}, ${f.added} added, ${f.removed} removed, by ${f.agent.name}`}
                initial={reduced ? false : { y: 8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={rise}
                className="grid grid-cols-[0.5rem_minmax(0,1fr)_auto_auto] items-center gap-2.5 border-line px-4 py-2 not-first:border-t sm:px-5"
              >
                <span aria-hidden="true" className={"size-2 rounded-pill forced-colors:bg-[CanvasText] " + HUE_FILL[f.agent.hue]} />
                <span aria-hidden="true" className="min-w-0 truncate font-mono text-small">{f.path}</span>
                <span aria-hidden="true" className="font-mono text-small whitespace-nowrap tabular-nums">
                  <span className="text-success">+{f.added}</span>
                  {f.removed > 0 && <span className="text-danger"> −{f.removed}</span>}
                </span>
                <span aria-hidden="true" className="flex gap-0.5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <span key={i} className={"size-[7px] forced-colors:bg-[CanvasText] " + (i < adds ? "bg-success" : f.removed ? "bg-danger" : "bg-block")} />
                  ))}
                </span>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {files.length === 0 && <li className="px-4 py-3 text-body text-fg-muted sm:px-5">Files appear as the agents save them.</li>}
      </ul>

      <div className="flex justify-end gap-2 px-4 pt-2 pb-2 sm:px-5">
        <button type="button" onClick={onReview} disabled={!files.length} className={CREW_QUIET + " disabled:cursor-default disabled:text-fg-disabled"}>
          Review
        </button>
        <button type="button" onClick={onCommit} disabled={!files.length || committed} className={(committed ? CREW_QUIET : CREW_PRIMARY) + " disabled:cursor-default"}>
          {committed ? "Committed" : "Commit"}
        </button>
      </div>
    </div>
  );
}
