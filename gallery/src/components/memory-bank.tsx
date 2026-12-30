/**
 * MemoryBank: what an agent keeps between sessions, as a plain list on the Device body. A head with the count and the
 * scope control, then one row per memory: the rule, its scope, and a hairline over it. A memory waiting for review
 * stands first, with a yellow warning mark and its Confirm and Forget keys; the other rows show their keys (Pin, Mute,
 * Forget) when pointed at or focused, or under the row once it is tapped. A muted rule is grey. There are no empty slots: the count says how full
 * it is. Silent and still at rest (R4).
 */
import { useEffect, useId, useRef, useState } from "react";
import { useDevice } from "@/motion";
import { useSound } from "@/motion/sound";
import { Button } from "./button";
import { EyeIcon, EyeOffIcon, PinIcon, TrashIcon, WarningIcon } from "./icons";
import { Segmented } from "./segmented";

/* Device's latched key, on a Button: its face and words sit the whole press down, the face a step darker. */
const LATCH =
  "[--key:color-mix(in_oklab,var(--block),var(--tray)_55%)]! [--key-edge:var(--block-press),0_0_0_1px_color-mix(in_oklab,black_18%,transparent)]! " +
  "[&>[data-part=key]]:translate-y-(--press-depth)! [&>[data-part=key]+span]:translate-y-(--press-depth)!";

export type MemoryScope = "global" | "repo" | "session";
export type MemoryState = "pinned" | "active" | "review" | "muted";

export type MemoryEntry = {
  /** Stable identifier. */
  id: string;
  /** Concise rule or preference statement in All Geist. */
  text: string;
  /** Scope where this memory applies. */
  scope: MemoryScope;
  /** Current slot state. */
  state: MemoryState;
};

export type MemoryBankProps = {
  /** Header title printed in All Geist. Defaults to "Memory bank". */
  title?: string;
  /** How many memories the agent can keep, said beside the count. Defaults to 12. */
  capacity?: number;
  /** Initial persistent memories and rules. */
  entries?: MemoryEntry[];
  /** Called whenever memories are confirmed, pinned, muted, forgotten, or restored. */
  onEntriesChange?: (entries: MemoryEntry[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_MEMORY_ENTRIES: MemoryEntry[] = [
  { id: "m1", text: "Never push directly to main or force-push open branches", scope: "global", state: "pinned" },
  { id: "m2", text: "Keep Device UI in All Geist; reserve Geist Mono for code", scope: "repo", state: "pinned" },
  { id: "m3", text: "Share live Vercel preview links rather than local ports", scope: "global", state: "active" },
  { id: "m4", text: "Auto-compact tool traces whenever context crosses 85%", scope: "session", state: "review" },
  { id: "m5", text: "Prefer frameless 1px hairlines over outer card bezels", scope: "repo", state: "muted" },
];

type ScopeFilter = "all" | MemoryScope;

const FILTERS: { value: ScopeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "global", label: "Global" },
  { value: "repo", label: "Repo" },
  { value: "session", label: "Session" },
];

const SCOPE_WORD: Record<MemoryScope, string> = {
  global: "Global",
  repo: "Repo",
  session: "Session",
};

/** A Device list of the rules an agent keeps, the one waiting for review on top. */
export function MemoryBank({
  title = "Memory bank",
  capacity = 12,
  entries: initialEntries = DEFAULT_MEMORY_ENTRIES,
  onEntriesChange,
  className = "",
}: MemoryBankProps) {
  const uid = useId();
  const { play } = useSound();
  const { coarse } = useDevice();
  const size = coarse ? "md" : "sm";

  /* What waits for review stands first. The order is set once, so a confirmed row does not jump away from the hand. */
  const [bank, setBank] = useState<MemoryEntry[]>(() => [...initialEntries].sort((a, b) => Number(b.state === "review") - Number(a.state === "review")));
  const [filter, setFilter] = useState<ScopeFilter>("all");
  const [forgotten, setForgotten] = useState<{ entry: MemoryEntry; at: number } | null>(null);
  const [live, setLive] = useState("");

  /* A pressed key can leave with its row or its state, so focus is handed to what took its place. */
  const rows = useRef(new Map<string, HTMLLIElement>());
  const undo = useRef<HTMLButtonElement>(null);
  const next = useRef<string | null>(null);
  useEffect(() => {
    if (next.current === null) return;
    (next.current === "undo" ? undo.current : rows.current.get(next.current))?.focus();
    next.current = null;
  });

  const shown = bank.filter((e) => filter === "all" || e.scope === filter);

  function commit(list: MemoryEntry[], message: string) {
    setBank(list);
    onEntriesChange?.(list);
    setLive(message);
  }

  function setEntryState(entry: MemoryEntry, state: MemoryState, message: string) {
    play("key-down");
    commit(bank.map((e) => (e.id === entry.id ? { ...e, state } : e)), message);
  }

  function forget(entry: MemoryEntry) {
    play("key-down");
    setForgotten({ entry, at: bank.indexOf(entry) });
    next.current = "undo";
    commit(bank.filter((e) => e.id !== entry.id), `Forgot memory: ${entry.text}.`);
  }

  function restore() {
    if (!forgotten) return;
    play("key-up");
    const { entry, at } = forgotten;
    next.current = entry.id;
    commit([...bank.slice(0, at), entry, ...bank.slice(at)], `Restored memory: ${entry.text}.`);
    setForgotten(null);
  }

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-2 text-body text-fg " + className}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3 pb-2">
        <p className="m-0 min-w-0">
          <span id={`${uid}-title`} className="font-title">
            {title}
          </span>
          <span className="ms-2 tabular-nums text-fg-muted">
            {bank.length} of {Math.max(capacity, bank.length)} used
          </span>
        </p>
        <Segmented
          label="Filter memory scope"
          options={FILTERS}
          value={filter}
          onValueChange={(v) => {
            setFilter(v);
            setLive(`Showing ${v} memories.`);
          }}
        />
      </div>

      <ul aria-labelledby={`${uid}-title`} className="m-0 grid list-none p-0">
        {shown.map((entry) => {
          const review = entry.state === "review";
          const muted = entry.state === "muted";
          const pinned = entry.state === "pinned";
          const keys = review ? null : (
            <>
              <Button
                size={size}
                variant={pinned ? "secondary" : "ghost"}
                icon={<PinIcon />}
                aria-label="Pin"
                aria-pressed={pinned}
                /* A pinned memory's key stays down. */
                className={pinned ? LATCH : ""}
                onClick={() => setEntryState(entry, pinned ? "active" : "pinned", pinned ? "Unpinned memory." : "Pinned memory.")}
              />
              <Button
                size={size}
                variant="ghost"
                icon={muted ? <EyeIcon /> : <EyeOffIcon />}
                aria-label={muted ? "Enable" : "Mute"}
                onClick={() => setEntryState(entry, muted ? "active" : "muted", muted ? "Enabled memory." : "Muted memory.")}
              />
              <Button size={size} variant="ghost" icon={<TrashIcon />} aria-label="Forget" onClick={() => forget(entry)} />
            </>
          );
          return (
            <li
              key={entry.id}
              ref={(el) => {
                if (el) rows.current.set(entry.id, el);
                else rows.current.delete(entry.id);
              }}
              tabIndex={-1}
              className="group/memory grid min-w-0 gap-3 border-t border-line-strong py-3.5 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
            >
              <div className="flex min-h-5 min-w-0 items-center gap-3">
                {review && <WarningIcon className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />}
                <span className={"min-w-0 flex-1 wrap-anywhere " + (review ? "font-title" : muted ? "text-fg-muted" : "")}>
                  {review && <span className="sr-only">Waiting for review: </span>}
                  {muted && <span className="sr-only">Muted: </span>}
                  {pinned && <span className="sr-only">Pinned: </span>}
                  {entry.text}
                </span>
                {/* The scope and the keys share one cell, so showing the keys moves nothing. */}
                <span className={"grid shrink-0 items-center justify-items-end *:[grid-area:1/1] " + (review || coarse ? "" : "min-w-26")}>
                  <span className={"text-fg-muted " + (review || coarse ? "" : "group-focus-within/memory:invisible group-hover/memory:invisible")}>{SCOPE_WORD[entry.scope]}</span>
                  {!review && !coarse && (
                    <span className="pointer-events-none -my-1.5 flex gap-1 opacity-0 group-focus-within/memory:pointer-events-auto group-focus-within/memory:opacity-100 group-hover/memory:pointer-events-auto group-hover/memory:opacity-100">
                      {keys}
                    </span>
                  )}
                </span>
              </div>
              {/* A finger cannot point, so a tapped row opens its keys under it. */}
              {!review && coarse && <div className="sr-only gap-1 group-focus-within/memory:not-sr-only group-focus-within/memory:flex">{keys}</div>}
              {review && (
                <div className="flex flex-wrap gap-2 ps-7">
                  <Button
                    size={size}
                    variant="primary"
                    onClick={() => {
                      next.current = entry.id;
                      setEntryState(entry, "pinned", "Confirmed and pinned memory.");
                    }}
                  >
                    Confirm
                  </Button>
                  <Button size={size} onClick={() => forget(entry)}>
                    Forget
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {shown.length === 0 && <p className="m-0 border-t border-line-strong py-3.5 text-fg-muted">{bank.length === 0 ? "No memories yet." : "No memories in this scope."}</p>}

      {forgotten && (
        <div className="flex min-w-0 items-center justify-between gap-3 border-t border-line-strong pt-3">
          <span className="min-w-0 truncate text-fg-muted">Forgot: {forgotten.entry.text}</span>
          <Button ref={undo} size={size} onClick={restore}>
            Undo
          </Button>
        </div>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
