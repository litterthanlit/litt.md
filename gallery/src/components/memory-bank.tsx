/**
 * MemoryBank: a frameless Device persistent agent memory & workspace rules cartridge deck.
 *
 * - Hairline cartridge list: title and quiet scope filter tabs (`All`, `Global`, `Repo`, `Session`) along the top;
 *   a keyboard-navigable memory listbox (`gap-0`, zero dead space) wearing Device's cobalt screen-blue selection bar
 *   (`bg-select text-select-ink`); and sculpted hardware keys (`Confirm` / `Pin` / `Mute` / `Forget` + `Undo`) beside
 *   a compact smoked-LCD slot readout (`5 / 12 slots`) at the foot.
 * - Colour rule: monochrome surfaces and hairlines, orange (`bg-accent`) strictly inside the recessed lamp of a
 *   suggested memory awaiting operator confirmation, cobalt strictly on the active row. Every status is spoken in words.
 * - Sound & R4: silent and still at rest. Every filter tap, arrow step, and cartridge action plays Device's `notch`
 *   or `key-down` detent only in answer to a real hand.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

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
  /** Total capacity shown on the smoked-LCD readout. Defaults to 12. */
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

const FILTERS: { id: ScopeFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "global", label: "Global" },
  { id: "repo", label: "Repo" },
  { id: "session", label: "Session" },
];

const SCOPE_WORD: Record<MemoryScope, string> = {
  global: "Global",
  repo: "Repo",
  session: "Session",
};

const STATE_WORD: Record<MemoryState, string> = {
  pinned: "Pinned",
  active: "Active",
  review: "Review",
  muted: "Muted",
};

const MICRO_KEY =
  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

function MemoryLamp({ state, selected = false }: { state: MemoryState; selected?: boolean }) {
  const tone = selected
    ? "bg-select-ink"
    : state === "review"
      ? "bg-accent"
      : state === "pinned" || state === "active"
        ? "bg-lamp-on"
        : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + tone}
    />
  );
}

/** Frameless Device persistent agent memory & workspace rules cartridge list with scope filters, hardware keys, and smoked-LCD slot count. */
export function MemoryBank({
  title = "Memory bank",
  capacity = 12,
  entries: initialEntries = DEFAULT_MEMORY_ENTRIES,
  onEntriesChange,
  className = "",
}: MemoryBankProps) {
  const uid = useId();
  const { play } = useSound();

  const [entries, setEntries] = useState<MemoryEntry[]>(initialEntries);
  const [filter, setFilter] = useState<ScopeFilter>("all");
  const [selectedId, setSelectedId] = useState<string>(initialEntries[3]?.id ?? initialEntries[0]?.id ?? "");
  const [forgotten, setForgotten] = useState<MemoryEntry | null>(null);
  const [live, setLive] = useState("");

  const visible = entries.filter((e) => (filter === "all" ? true : e.scope === filter));
  const activeIdx = Math.max(0, visible.findIndex((e) => e.id === selectedId));
  const active = visible[activeIdx] ?? visible[0];
  const reviewCount = entries.filter((e) => e.state === "review").length;

  function selectIdx(nextIdx: number) {
    if (visible.length === 0) return;
    const clamped = Math.min(visible.length - 1, Math.max(0, nextIdx));
    const item = visible[clamped]!;
    setSelectedId(item.id);
    play("notch");
    setLive(`${item.text}, ${SCOPE_WORD[item.scope]}, ${STATE_WORD[item.state]}.`);
  }

  function setEntryState(entry: MemoryEntry, nextState: MemoryState, message: string) {
    play("key-down");
    const next = entries.map((e) => (e.id === entry.id ? { ...e, state: nextState } : e));
    setEntries(next);
    onEntriesChange?.(next);
    setLive(message);
  }

  function forgetActive() {
    if (!active) return;
    play("key-down");
    const next = entries.filter((e) => e.id !== active.id);
    setForgotten(active);
    setEntries(next);
    onEntriesChange?.(next);
    setLive(`Forgot memory: ${active.text}.`);
  }

  function undoForget() {
    if (!forgotten) return;
    play("key-up");
    const next = [...entries, forgotten];
    setEntries(next);
    setSelectedId(forgotten.id);
    onEntriesChange?.(next);
    setLive(`Restored memory: ${forgotten.text}.`);
    setForgotten(null);
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (visible.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIdx((activeIdx + 1) % visible.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIdx((activeIdx - 1 + visible.length) % visible.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(visible.length - 1);
    }
  }

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar: title + quiet scope filters */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <span id={`${uid}-title`} className="text-small font-title text-fg">
          {title}
        </span>
        <div role="tablist" aria-label="Filter memory scope" className="inline-flex items-center gap-1">
          {FILTERS.map((f) => {
            const on = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setFilter(f.id);
                  play("notch");
                  setLive(`Showing ${f.label.toLowerCase()} memories.`);
                }}
                className={
                  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control px-2 text-caption font-title select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
                  "transition-colors duration-(--dur-instant) ease-litt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (on ? "bg-fg text-canvas" : "text-fg-subtle hover:bg-surface-2 hover:text-fg")
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Memory cartridge listbox (zero dead space) */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Stored memories"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={active ? `${uid}-m-${active.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {visible.length === 0 ? (
          <p className="px-2 py-4 text-small text-fg-subtle">No memories in this scope.</p>
        ) : (
          visible.map((entry, idx) => {
            const selected = active?.id === entry.id;
            const muted = entry.state === "muted";
            return (
              <div
                key={entry.id}
                id={`${uid}-m-${entry.id}`}
                role="option"
                aria-selected={selected}
                onClick={() => selectIdx(idx)}
                className={
                  "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                  "transition-colors duration-(--dur-instant) ease-litt " +
                  (selected
                    ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                    : "text-fg hover:bg-surface-2")
                }
              >
                <div className="flex min-w-0 items-center gap-2">
                  <MemoryLamp state={entry.state} selected={selected} />
                  <span
                    className={
                      "min-w-0 truncate text-small " +
                      (selected ? "font-title text-select-ink" : muted ? "text-fg-subtle line-through" : "text-fg")
                    }
                  >
                    {entry.text}
                  </span>
                </div>
                <span className={"shrink-0 text-caption tabular-nums " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                  {SCOPE_WORD[entry.scope]} · {STATE_WORD[entry.state]}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Footer hairline: hardware cartridge keys + smoked-LCD slot readout */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {active && active.state === "review" ? (
            <button
              type="button"
              data-part="key"
              onClick={() => setEntryState(active, "pinned", `Confirmed and pinned memory.`)}
              className="litt-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control in-[[data-material=device]]:rounded-key bg-fg px-3 text-caption font-title text-canvas shadow-(--key-lift) select-none pointer-coarse:h-11 transition-[transform,box-shadow] duration-(--dur-instant) ease-litt active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
            >
              <span aria-hidden="true" data-part="light" className="inline-block size-1.5 shrink-0 rounded-pill bg-accent forced-colors:border" />
              <span>Confirm</span>
            </button>
          ) : (
            active && (
              <button
                type="button"
                data-part="key"
                onClick={() =>
                  setEntryState(
                    active,
                    active.state === "pinned" ? "active" : "pinned",
                    active.state === "pinned" ? "Unpinned memory." : "Pinned memory.",
                  )
                }
                className={MICRO_KEY}
              >
                {active.state === "pinned" ? "Unpin" : "Pin"}
              </button>
            )
          )}

          {active && (
            <>
              <button
                type="button"
                data-part="key"
                onClick={() =>
                  setEntryState(
                    active,
                    active.state === "muted" ? "active" : "muted",
                    active.state === "muted" ? "Enabled memory." : "Muted memory.",
                  )
                }
                className={MICRO_KEY}
              >
                {active.state === "muted" ? "Enable" : "Mute"}
              </button>
              <button type="button" data-part="key" onClick={forgetActive} className={MICRO_KEY}>
                Forget
              </button>
            </>
          )}

          {forgotten && (
            <button type="button" data-part="key" onClick={undoForget} className={MICRO_KEY}>
              Undo
            </button>
          )}
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <span
            aria-hidden="true"
            data-part="light"
            className={
              "inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " +
              (reviewCount > 0 ? "bg-accent" : "bg-field-ink/50")
            }
          />
          <span>
            {entries.length} / {capacity} slots
          </span>
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
