/**
 * FileChanges, the Device body: a frameless multi-file review on the hardware.
 *
 * - Frameless hairlines: the title, the aggregate +/- counts and a recessed lamp along the top; a keyboard-navigable
 *   file list (`gap-0`) wearing Device's cobalt selection bar (`bg-select text-select-ink`); the selected file's diff in
 *   mono, parted by hairlines; sculpted keys beside a smoked-LCD readout at the foot.
 * - Colour rule: monochrome surfaces and ink, mono for paths and diff lines, cobalt strictly on the selected row, orange
 *   strictly inside the tiny waiting lamp. Every state is also spoken in words.
 * - Sound and R4: silent and still at rest. Stepping through files (`notch`) and the keys (`key-down`) answer a real
 *   hand and say it once in a polite status.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";
import type { FileChangesBodyProps } from "@/components/file-changes";

const KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

const WORD = { kept: "Kept", undone: "Undone", pending: "Waiting" } as const;

/** Device: hairline rows with a cobalt selection, the selected diff in mono, and keys with an LCD readout. */
export function FileChangesDeviceBody({ review, onDecide, label = "Files changed", className = "" }: FileChangesBodyProps) {
  const uid = useId();
  const { play } = useSound();
  const { rows } = review;
  const [selectedId, setSelectedId] = useState(rows[0]?.change.id ?? "");
  const [live, setLive] = useState("");
  const activeIdx = Math.max(0, rows.findIndex((r) => r.change.id === selectedId));
  const active = rows[activeIdx];
  const pending = rows.filter((r) => r.state === "pending").map((r) => r.change.id);
  const status = pending.length ? "Waiting" : review.undone && !review.kept ? "Undone" : review.kept && !review.undone ? "Kept" : "Reviewed";

  const select = (i: number) => {
    if (!rows.length) return;
    const r = rows[Math.min(rows.length - 1, Math.max(0, i))]!;
    setSelectedId(r.change.id);
    play("notch");
    setLive(`${r.change.path}, +${r.added} -${r.removed}.`);
  };
  const decide = (ids: string[], decision: "kept" | "undone", said: string) => {
    if (!ids.length) return;
    play("key-down");
    setLive(said);
    onDecide?.(ids, decision);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = e.key === "ArrowDown" ? activeIdx + 1 : e.key === "ArrowUp" ? activeIdx - 1 : e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : null;
    if (to === null || !rows.length) return;
    e.preventDefault();
    select((to + rows.length) % rows.length);
  };
  const diffLines = (active?.change.diff ?? "").split("\n").filter((l) => l && !l.startsWith("@@") && !l.startsWith("+++") && !l.startsWith("---"));

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" data-part="light" className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + (pending.length ? "bg-accent" : "bg-lamp-on")} />
          <span id={`${uid}-title`} className="truncate text-small font-title text-fg">
            {rows.length} {rows.length === 1 ? "file" : "files"} changed
          </span>
        </div>
        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
          +{review.added} -{review.removed} · {status}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="text-small text-fg-subtle">No files changed.</p>
      ) : (
        <div
          role="listbox"
          tabIndex={0}
          aria-label={label}
          aria-activedescendant={active ? `${uid}-file-${active.change.id}` : undefined}
          onKeyDown={onKeyDown}
          className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {rows.map((r, i) => {
            const selected = r === active;
            return (
              <div
                key={r.change.id}
                id={`${uid}-file-${r.change.id}`}
                role="option"
                aria-selected={selected}
                onClick={() => select(i)}
                className={
                  "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                  "transition-colors duration-(--dur-instant) ease-matter " +
                  (selected ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "text-fg hover:bg-surface-2")
                }
              >
                <span className={"min-w-0 truncate font-mono text-caption " + (selected ? "font-title text-select-ink" : "text-fg")}>{r.change.path}</span>
                <span className={"shrink-0 font-mono text-caption tabular-nums " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                  {r.state !== "pending" && <span className="mr-2 font-sans">{WORD[r.state]}</span>}+{r.added} -{r.removed}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {active && diffLines.length > 0 && (
        <div className="grid min-w-0 gap-0.5 rounded-well border border-line bg-surface-1 px-2.5 py-2 font-mono text-caption">
          {diffLines.map((l, i) => (
            <div
              key={i}
              className={
                "truncate pl-2 " +
                (l.startsWith("+") ? "border-l-2 border-fg text-fg" : l.startsWith("-") ? "border-l-2 border-line-strong text-fg-subtle line-through" : "border-l-2 border-transparent text-fg-muted")
              }
            >
              {l}
            </div>
          ))}
        </div>
      )}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {onDecide && active && active.state === "pending" && (
            <>
              <button type="button" data-part="key" onClick={() => decide([active.change.id], "kept", `Kept ${active.change.path}.`)} className={KEY}>
                Keep file
              </button>
              <button type="button" data-part="key" onClick={() => decide([active.change.id], "undone", `Undid ${active.change.path}.`)} className={KEY}>
                Undo file
              </button>
            </>
          )}
          {onDecide && pending.length > 0 && (
            <>
              <button
                type="button"
                data-part="key"
                onClick={() => decide(pending, "kept", `Kept ${pending.length} ${pending.length === 1 ? "file" : "files"}.`)}
                className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control in-[[data-material=device]]:rounded-key bg-fg px-3 text-caption font-title text-canvas shadow-(--key-lift) select-none pointer-coarse:h-11 transition-[transform,box-shadow] duration-(--dur-instant) ease-matter active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
              >
                <span aria-hidden="true" data-part="light" className="inline-block size-1.5 shrink-0 rounded-pill bg-accent forced-colors:border" />
                <span>Keep all</span>
              </button>
              <button type="button" data-part="key" onClick={() => decide(pending, "undone", `Undid ${pending.length} ${pending.length === 1 ? "file" : "files"}.`)} className={KEY}>
                Undo all
              </button>
            </>
          )}
        </div>
        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          {rows.length} {rows.length === 1 ? "FILE" : "FILES"} · {status.toUpperCase()}
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
