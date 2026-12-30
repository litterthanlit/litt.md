/**
 * FileChanges, the Device body: a frameless multi-file review on the hardware.
 *
 * - Frameless hairlines: the title and the aggregate +/- counts along the top, with the state as its mark and a word; a keyboard-navigable
 *   file list (`gap-0`) wearing Device's cobalt selection bar (`bg-select text-select-ink`); the selected file's diff in
 *   mono, parted by hairlines; sculpted keys beside a readout at the foot.
 * - Colour rule: monochrome surfaces and ink, mono for paths and diff lines, cobalt strictly on the selected row, and
 *   colour otherwise only in the state marks. Keep all is the one ink key.
 * - Sound and R4: silent and still at rest. Stepping through files (`notch`) and the keys (`key-down`) answer a real
 *   hand and say it once in a polite status.
 */
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";
import type { FileChangesBodyProps } from "@/components/file-changes";
import { StatusIcon, WarningIcon } from "@/components/icons";

const KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "matter-press " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:translate-y-(--press-sink) " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border";

const WORD = { kept: "Kept", undone: "Undone", pending: "Waiting" } as const;

/* The same marks as a run: yellow waits on you, green is kept, the dashed circle was undone. */
function Mark({ state, lit = false }: { state: keyof typeof WORD; lit?: boolean }) {
  return state === "pending" ? (
    <WarningIcon className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
  ) : (
    <StatusIcon status={state === "kept" ? "done" : "skipped"} className={"shrink-0 forced-colors:text-[CanvasText] " + (lit ? "text-select-ink" : state === "kept" ? "text-done-mark" : "text-fg-muted")} />
  );
}

/** Device: hairline rows with a cobalt selection, the selected diff in mono, each line marked by its sign, and keys with a readout. */
export function FileChangesDeviceBody({ review, onDecide, quiet, className = "" }: FileChangesBodyProps) {
  const uid = useId();
  const { play } = useSound();
  const { rows } = review;
  const [selectedId, setSelectedId] = useState(rows[0]?.change.id ?? "");
  const [live, setLive] = useState("");
  /* A pressed Keep or Undo leaves once its change is decided, so the list takes the focus it had. */
  const list = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  useLayoutEffect(() => {
    if (!pressed.current || (document.activeElement && document.activeElement !== document.body)) return;
    pressed.current = false;
    list.current?.focus({ preventScroll: true });
  });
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
    pressed.current = true;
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
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line pb-2.5">
        <span className="flex min-w-0 items-baseline gap-2">
          <span id={`${uid}-title`} className="truncate text-body font-title text-fg">
            {rows.length} {rows.length === 1 ? "file" : "files"} changed
          </span>
          <span className="shrink-0 text-small tabular-nums text-fg-muted">
            +{review.added} -{review.removed}
          </span>
        </span>
        {rows.length > 0 && (
          <span className="flex shrink-0 items-center gap-2 text-small text-fg">
            <Mark state={pending.length ? "pending" : review.undone && !review.kept ? "undone" : "kept"} />
            {status}
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="text-small text-fg-subtle">No files changed.</p>
      ) : (
        <div
          ref={list}
          role="listbox"
          tabIndex={0}
          aria-label="Files changed"
          aria-activedescendant={active ? `${uid}-file-${active.change.id}` : undefined}
          onKeyDown={onKeyDown}
          className="grid min-w-0 gap-0 rounded-control focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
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
                  "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                  "matter-press " +
                  (selected ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]" : "text-fg hover:bg-surface-2")
                }
              >
                <span className={"min-w-0 truncate font-mono text-caption " + (selected ? "font-title text-select-ink" : "text-fg")}>{r.change.path}</span>
                <span className={"flex shrink-0 items-center font-mono text-caption tabular-nums whitespace-pre " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                  {r.state !== "pending" && (
                    <span className="me-3 inline-flex items-center gap-1.5 font-sans">
                      <Mark state={r.state} lit={selected} />
                      {WORD[r.state]}
                    </span>
                  )}
                  +{r.added} -{r.removed}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* The sign has its own column, so a wrapped line hangs under its code. */}
      {active && diffLines.length > 0 && (
        <div className="grid min-w-0 gap-0.5 px-2.5 font-mono text-caption">
          {diffLines.map((l, i) => {
            const sign = l.startsWith("+") ? "+" : l.startsWith("-") ? "-" : "";
            return (
              <div key={i} className={"grid min-w-0 grid-cols-[2ch_minmax(0,1fr)] " + (sign === "+" ? "text-fg" : "text-fg-muted")}>
                {sign ? (
                  <span /* status-ok: a diff sign */ className={"font-title " + (sign === "-" ? "text-danger" : "text-fg")}>
                    <span aria-hidden="true">{sign}</span>
                    <span className="sr-only">{sign === "-" ? "removed " : "added "}</span>
                  </span>
                ) : (
                  <span aria-hidden="true" />
                )}
                <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{sign || l.startsWith(" ") ? l.slice(1) : l}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {onDecide && active && active.state !== "kept" && (
            <>
              <button type="button" data-part="key" onClick={() => decide([active.change.id], "kept", `Kept ${active.change.path}.`)} className={KEY}>
                Keep file
              </button>
              {active.state === "pending" && (
                <button type="button" data-part="key" onClick={() => decide([active.change.id], "undone", `Undid ${active.change.path}.`)} className={KEY}>
                  Undo file
                </button>
              )}
            </>
          )}
          {onDecide && pending.length > 0 && (
            <>
              <button
                type="button"
                data-part="key"
                onClick={() => decide(pending, "kept", `Kept ${pending.length} ${pending.length === 1 ? "file" : "files"}.`)}
                className={quiet ? KEY : KEY.replace("bg-block ", "bg-fg ").replace("text-fg ", "text-canvas ").replace("hover:bg-(--block-hover) ", "")}
              >
                Keep all
              </button>
              <button type="button" data-part="key" onClick={() => decide(pending, "undone", `Undid ${pending.length} ${pending.length === 1 ? "file" : "files"}.`)} className={KEY}>
                Undo all
              </button>
            </>
          )}
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
