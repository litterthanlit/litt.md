/**
 * CrewChanges, a Depth part (skills/matter-ui/taste/anatomies.md, File changes): the files a crew changed. The loud thing
 * is each file name, in ink.
 *
 * - Paper on the grey ground; no header, since the footer already says "3 files". A row per file: the folder in grey, the
 *   name in ink, and the code's own counts (R11's exception: "+12" in success, "−3" in danger).
 * - Undo, a ghost button for that file, shows on hover or focus (always on touch), so the row is quiet at rest. It stays in
 *   the tab order, and focus moves to a neighbouring row (or Keep) when its file goes.
 * - The footer, over a hairline: "3 files" in grey, Undo all as a ghost, Keep as the one primary. A new row rises in on the
 *   responsive spring.
 * - Semantics: a group named "Changes"; the files are a list, each row's counts read as "12 added, 3 removed". A polite
 *   status says what was undone or kept.
 */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { AnimatePresence, motion } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";

export type CrewFile = {
  /** The file's path: "checkout/pay.tsx". The folder is grey, the name ink. */
  path: string;
  /** Lines added. */
  added: number;
  /** Lines removed. */
  removed: number;
};

export type CrewChangesProps = {
  /** The changed files, in the order they were saved. */
  files: CrewFile[];
  /** Called with a file's path by its Undo. Leave it out and there is no per-file Undo. */
  onUndo?: (path: string) => void;
  /** Called by Undo all. */
  onUndoAll?: () => void;
  /** Called by Keep. */
  onKeep?: () => void;
  className?: string;
};

const split = (path: string) => {
  const i = path.lastIndexOf("/") + 1;
  return [path.slice(0, i), path.slice(i)] as const;
};

/** The files a crew changed: names in ink, folders grey, Undo on hover, and Undo all and Keep below. A Depth part. */
export function CrewChanges({ files, onUndo, onUndoAll, onKeep, className = "" }: CrewChangesProps) {
  const { reduced } = useMotionDial();
  const rise = useTransition("responsive");
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<string | null>(null);
  const [said, setSaid] = useState("");
  const count = `${files.length} file${files.length === 1 ? "" : "s"}`;

  /* The row that held focus is gone; focus goes to a neighbour, or the group, so it never drops to the body. */
  useEffect(() => {
    const want = focusAfter.current;
    if (want === null) return;
    focusAfter.current = null;
    const el = want ? root.current?.querySelector<HTMLElement>(`[data-undo="${CSS.escape(want)}"]`) : null;
    (el ?? root.current)?.focus();
  });

  return (
    <div ref={root} role="group" aria-label="Changes" tabIndex={-1} data-body="flat" data-depth-part="crew-changes" data-part="paper" className={"matter-paper grid w-full max-w-md min-w-0 gap-1 rounded-surface bg-surface-1 p-2 text-fg outline-none forced-colors:border " + className}>
      <ul className="m-0 grid min-h-10 list-none content-start p-0">
        <AnimatePresence initial={false}>
          {files.map((f, i) => {
            const [dir, name] = split(f.path);
            return (
              <motion.li
                key={f.path}
                initial={reduced ? false : { y: 8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={rise}
                className="group/file flex min-h-10 min-w-0 items-center gap-2 px-3"
              >
                <span title={f.path} className="flex min-w-0 flex-1 text-body">
                  {dir && <span className="min-w-0 truncate text-fg-muted">{dir}</span>}
                  <span className="shrink-0 truncate text-fg max-w-full">{name}</span>
                </span>
                {onUndo && (
                  <Button
                    size="sm"
                    variant="ghost"
                    type="button"
                    data-undo={f.path}
                    aria-label={`Undo ${f.path}`}
                    onClick={() => {
                      focusAfter.current = (files[i + 1] ?? files[i - 1])?.path ?? "";
                      setSaid(`Undid ${f.path}`);
                      onUndo(f.path);
                    }}
                    className="[@media(hover:hover)_and_(pointer:fine)]:not-group-hover/file:not-group-focus-within/file:opacity-0"
                  >
                    Undo
                  </Button>
                )}
                <span aria-hidden="true" className="font-mono text-small whitespace-nowrap tabular-nums">
                  {/* status-ok: diff count */}
                  <span className="text-success">+{f.added}</span>
                  {/* status-ok: diff count */}
                  {f.removed > 0 && <span className="text-danger"> −{f.removed}</span>}
                </span>
                <span className="sr-only">{`${f.added} added${f.removed ? `, ${f.removed} removed` : ""}`}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {files.length === 0 && <li className="flex min-h-10 items-center px-3 text-body text-fg-muted">Files appear as the agents save them.</li>}
      </ul>

      <div className="mx-1 flex min-h-12 items-center gap-2 border-t border-line px-2 pt-1">
        <span className="min-w-0 flex-1 text-small tabular-nums text-fg-muted">{files.length ? count : "No files"}</span>
        <Button
          size="sm"
          variant="ghost"
          type="button"
          disabled={!files.length}
          onClick={() => {
            focusAfter.current = "";
            setSaid("Undid all changes");
            onUndoAll?.();
          }}
        >
          Undo all
        </Button>
        <Button
          size="sm"
          variant="primary"
          type="button"
          disabled={!files.length}
          onClick={() => {
            focusAfter.current = "";
            setSaid(`Kept ${count}`);
            onKeep?.();
          }}
        >
          Keep
        </Button>
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
