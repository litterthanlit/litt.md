/**
 * FileChanges, the Depth body (skills/matter-ui/taste/anatomies.md, File changes): the files an agent changed. The loud
 * thing is each file name, in ink.
 *
 * - Paper on the grey ground; no header, since the footer already says "3 files". A row per file: the folder in grey, the
 *   name in ink, and the code's own counts (R11's exception: "+12" in success, "−3" in danger).
 * - Undo, a ghost button for that file, shows on hover or focus (always on touch), so the row is quiet at rest. A file that
 *   was decided says so in grey ("Kept", "Undone"). On an undone one the same button reads Keep, the way back, so focus
 *   stays on it. If the file goes from the list, focus moves to a neighbouring row (or the group).
 * - A file with a diff is a disclosure: its name opens the diff under the row.
 * - The footer, over a hairline: "3 files" in grey, Undo all as a ghost, Keep all as the one primary (both say "the rest"
 *   once some files are decided). With `summary` off (an
 *   edit call's details) there is no footer. A new row rises in on the responsive spring.
 * - Semantics: a group named "Files changed"; the files are a list, each row's counts read as "12 added, 3 removed". A polite
 *   status says what was undone or kept.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/button";
import { CodeBlock } from "@/components/code-block";
import { useMotionDial, useTransition } from "@/motion";
import type { FileChangesBodyProps } from "@/components/file-changes";

const split = (path: string) => {
  const i = path.lastIndexOf("/") + 1;
  return [path.slice(0, i), path.slice(i)] as const;
};

/** Depth: names in ink, folders grey, Undo on hover, and Undo all and Keep below. */
export function FileChangesFlatBody({ review, onDecide, summary = true, quiet = false, onOpenChange, className = "", keptMark, "data-body": as }: FileChangesBodyProps & { keptMark?: ReactNode; "data-body"?: "matte" }) {
  const { reduced } = useMotionDial();
  const rise = useTransition("responsive");
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<string[] | null>(null);
  const [said, setSaid] = useState("");
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const { rows } = review;
  const [startOpen] = useState(rows.length === 1 || !summary);
  const pending = rows.filter((r) => r.state === "pending").map((r) => r.change.id);
  /* Keep all and Undo all act on what is still pending, and say so once some are decided. */
  const rest = pending.length < rows.length;
  const count = `${rows.length} file${rows.length === 1 ? "" : "s"}`;

  /* The button that held focus is gone; focus goes to the first of these still there, or the group, so it never drops to the body. */
  useEffect(() => {
    const want = focusAfter.current;
    if (want === null) return;
    focusAfter.current = null;
    /* A disabled button still counts as focused here, and drops its focus a moment later. */
    const on = document.activeElement;
    if (on && on !== document.body && !on.matches(":disabled")) return;
    const el = want.map((id) => root.current?.querySelector<HTMLElement>(`[data-verb="${CSS.escape(id)}"]`)).find(Boolean);
    /* Keep all and Undo all leave the count, which says what they acted on. */
    (el ?? root.current?.querySelector<HTMLElement>("[data-count]") ?? root.current)?.focus();
  });

  return (
    <div ref={root} role="group" aria-label="Files changed" tabIndex={-1} data-body="flat" {...(as && { "data-body": as })} data-depth-part="file-changes" data-part="paper" className={"matter-paper grid w-full max-w-md min-w-0 grid-cols-[minmax(0,1fr)] gap-1 rounded-surface bg-surface-1 p-2 text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " + className}>
      <ul className="m-0 grid min-h-10 grid-cols-[minmax(0,1fr)] list-none content-start p-0">
        <AnimatePresence initial={false}>
          {rows.map((row, i) => {
            const { change, state } = row;
            const [dir, name] = split(change.path);
            const opens = change.diff !== undefined || onOpenChange !== undefined;
            const open = opens && (opened[change.id] ?? startOpen);
            const body = `${uid}-${change.id}`;
            const next = (rows[i + 1] ?? rows[i - 1])?.change.id;
            const path = (
              <span title={change.path} className="flex min-w-0 flex-[1_1_6rem] text-body">
                {dir && <span className="min-w-0 truncate text-fg-muted">{dir}</span>}
                <span className={"max-w-full shrink-0 truncate " + (state === "pending" ? "text-fg" : "text-fg-muted")}>{name}</span>
              </span>
            );
            return (
              <motion.li
                key={change.id}
                initial={reduced ? false : { y: 8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={rise}
                className="group/file min-w-0"
              >
                <div className="flex min-h-10 min-w-0 flex-wrap items-center gap-x-2 px-3">
                  {opens ? (
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={open ? body : undefined}
                      onClick={() => {
                        setOpened((all) => ({ ...all, [change.id]: !open }));
                        onOpenChange?.(change, !open);
                      }}
                      className="flex min-h-10 min-w-0 flex-[1_1_6rem] cursor-pointer matter-press matter-press-wide items-center rounded-control text-left focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                    >
                      {path}
                    </button>
                  ) : (
                    path
                  )}
                  {state !== "pending" && (
                    <span className="inline-flex items-center gap-1.5 text-small text-fg-subtle">
                      {state === "kept" && keptMark}
                      {state === "kept" ? "Kept" : "Undone"}
                    </span>
                  )}
                  {onDecide && state !== "kept" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      type="button"
                      data-verb={change.id}
                      aria-label={`${state === "undone" ? "Keep" : "Undo"} ${change.path}`}
                      onClick={() => {
                        focusAfter.current = next ? [change.id, next] : [change.id];
                        setSaid(`${state === "undone" ? "Kept" : "Undid"} ${change.path}`);
                        onDecide([change.id], state === "undone" ? "kept" : "undone");
                      }}
                      className="[@media(hover:hover)_and_(pointer:fine)]:not-group-hover/file:not-group-focus-within/file:opacity-0"
                    >
                      {state === "undone" ? "Keep" : "Undo"}
                    </Button>
                  )}
                  <span aria-hidden="true" className="font-mono text-small whitespace-nowrap tabular-nums">
                    {/* status-ok: diff count */}
                    {(row.added > 0 || row.removed === 0) && <span className="text-success">+{row.added}</span>}
                    {/* status-ok: diff count */}
                    {row.removed > 0 && <span className="text-danger">{row.added > 0 && " "}−{row.removed}</span>}
                  </span>
                  <span className="sr-only">{`${row.added} added${row.removed ? `, ${row.removed} removed` : ""}${state === "pending" ? "" : `, ${state}`}`}</span>
                </div>
                {open && (
                  <div id={body} className="px-3 pb-2">
                    {change.diff !== undefined ? (
                      <CodeBlock lang="diff" code={change.diff} label={`Diff of ${change.path}`} />
                    ) : (
                      <p className="py-1.5 text-small text-fg-subtle">Loading the diff</p>
                    )}
                  </div>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
        {rows.length === 0 && <li className="flex min-h-10 items-center px-3 text-body text-fg-muted">Files appear as the agents save them.</li>}
      </ul>

      {summary && (
        <div className="mx-1 flex min-h-12 flex-wrap items-center gap-2 border-t border-line px-2 pt-1">
          <span data-count="" tabIndex={-1} className="min-w-0 flex-1 rounded-control text-small tabular-nums text-fg-muted focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus">{rows.length ? count : "No files"}</span>
          {onDecide && (
            <>
              <Button
                size="sm"
                variant="ghost"
                type="button"
                disabled={!pending.length}
                onClick={() => {
                  focusAfter.current = [];
                  setSaid(rest ? "Undid the rest" : "Undid all changes");
                  onDecide(pending, "undone");
                }}
              >
                {rest && pending.length ? "Undo the rest" : "Undo all"}
              </Button>
              <Button
                size="sm"
                variant={quiet ? "secondary" : "primary"}
                type="button"
                disabled={!pending.length}
                onClick={() => {
                  focusAfter.current = [];
                  setSaid(`Kept ${pending.length} file${pending.length === 1 ? "" : "s"}`);
                  onDecide(pending, "kept");
                }}
              >
                {rest && pending.length ? "Keep the rest" : "Keep all"}
              </Button>
            </>
          )}
        </div>
      )}
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
