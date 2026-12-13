/**
 * MemoryBank: a Device bank of memory cartridges. The capacity is drawn, not printed: a recessed well holds one
 * position per slot, a stored memory is a cartridge standing in its position and a free one is an empty slot, so how
 * full the bank is reads at a glance. The selected cartridge wears the selection outline; its whole rule, scope and
 * state sit under the well beside its keys. A scope filter dims the cartridges outside it and leaves every slot in
 * place. Orange lives only in the lamp of a memory waiting for review. Silent and still at rest (R4).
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

const KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-control px-2.5 text-caption font-title select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

const KEY_TONE = {
  quiet: "bg-block text-fg shadow-(--key-lift) hover:bg-(--block-hover)",
  primary: "bg-fg text-canvas shadow-(--key-lift)",
} as const;

const LAMP_TONE: Record<MemoryState, string> = {
  pinned: "bg-lamp-on",
  active: "bg-lamp-on",
  review: "bg-accent",
  muted: "bg-lamp-off",
};

function Lamp({ state }: { state: MemoryState }) {
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + LAMP_TONE[state]}
    />
  );
}

const slotNumber = (i: number) => String(i + 1).padStart(2, "0");

/** A Device bank of memory cartridges: one recessed slot per unit of capacity, a cartridge in each one in use. */
export function MemoryBank({
  title = "Memory bank",
  capacity = 12,
  entries: initialEntries = DEFAULT_MEMORY_ENTRIES,
  onEntriesChange,
  className = "",
}: MemoryBankProps) {
  const uid = useId();
  const { play } = useSound();

  const [bank, setBank] = useState<(MemoryEntry | null)[]>(initialEntries);
  const [filter, setFilter] = useState<ScopeFilter>("all");
  const [selectedId, setSelectedId] = useState<string>(initialEntries[3]?.id ?? initialEntries[0]?.id ?? "");
  const [forgotten, setForgotten] = useState<{ entry: MemoryEntry; slot: number } | null>(null);
  const [live, setLive] = useState("");

  const entries = bank.filter((e): e is MemoryEntry => e !== null);
  const inScope = (e: MemoryEntry) => filter === "all" || e.scope === filter;
  const visible = entries.filter(inScope);
  const activeIdx = Math.max(0, visible.findIndex((e) => e.id === selectedId));
  const active = visible[activeIdx];
  const slots = Math.max(capacity, bank.length);

  function commit(next: (MemoryEntry | null)[], message: string) {
    setBank(next);
    onEntriesChange?.(next.filter((e): e is MemoryEntry => e !== null));
    setLive(message);
  }

  function selectIdx(nextIdx: number) {
    const item = visible[nextIdx];
    if (!item) return;
    setSelectedId(item.id);
    play("notch");
    setLive(`Slot ${slotNumber(bank.indexOf(item))}: ${item.text}, ${SCOPE_WORD[item.scope]}, ${STATE_WORD[item.state]}.`);
  }

  function setEntryState(entry: MemoryEntry, nextState: MemoryState, message: string) {
    play("key-down");
    commit(bank.map((e) => (e?.id === entry.id ? { ...e, state: nextState } : e)), message);
  }

  function forgetActive() {
    if (!active) return;
    play("key-down");
    const slot = bank.indexOf(active);
    setForgotten({ entry: active, slot });
    const next = bank.map((e, i) => (i === slot ? null : e));
    setSelectedId(next.find((e): e is MemoryEntry => e !== null && inScope(e))?.id ?? "");
    commit(next, `Forgot memory: ${active.text}. Slot ${slotNumber(slot)} is free.`);
  }

  function undoForget() {
    if (!forgotten) return;
    play("key-up");
    const { entry, slot } = forgotten;
    const next = [...bank];
    const home = next[slot] == null ? slot : next.findIndex((e) => e === null);
    if (home === -1) next.push(entry);
    else next[home] = entry;
    setSelectedId(entry.id);
    commit(next, `Restored memory: ${entry.text}.`);
    setForgotten(null);
  }

  function onBankKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const n = visible.length;
    if (n === 0) return;
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (e.key in step) selectIdx((activeIdx + step[e.key]! + n) % n);
    else if (e.key === "Home") selectIdx(0);
    else if (e.key === "End") selectIdx(n - 1);
    else return;
    e.preventDefault();
  }

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-baseline gap-2">
          <span id={`${uid}-title`} className="text-small font-title text-fg">
            {title}
          </span>
          <span className="text-caption tabular-nums text-fg-subtle">
            {entries.length} of {slots} slots
          </span>
        </div>
        <div
          role="group"
          aria-label="Filter memory scope"
          data-part="well"
          className="grid grid-cols-4 gap-0.5 rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
        >
          {FILTERS.map((f) => {
            const on = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                data-part="key"
                aria-pressed={on}
                onClick={() => {
                  setFilter(f.id);
                  play("notch");
                  const first = entries.find((e) => f.id === "all" || e.scope === f.id);
                  if (first && !(f.id === "all" || active?.scope === f.id)) setSelectedId(first.id);
                  setLive(`Showing ${f.label.toLowerCase()} memories.`);
                }}
                className={
                  "matter-target relative inline-flex h-6 cursor-pointer items-center justify-center rounded-control px-2 text-caption font-title select-none pointer-coarse:h-11 " +
                  "transition-[background-color,box-shadow] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (on ? "bg-block text-fg shadow-(--key-lift) forced-colors:border" : "text-fg-subtle hover:text-fg")
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="listbox"
        tabIndex={0}
        aria-labelledby={`${uid}-title`}
        aria-orientation="horizontal"
        aria-activedescendant={active ? `${uid}-m-${active.id}` : undefined}
        onKeyDown={onBankKeyDown}
        data-part="well"
        className="grid grid-cols-3 gap-1 rounded-surface bg-tray p-1 shadow-(--tray-shade) sm:grid-cols-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
      >
        {Array.from({ length: slots }, (_, i) => {
          const entry = bank[i];
          if (!entry) {
            return (
              <div
                key={`empty-${i}`}
                aria-hidden="true"
                data-part="slot"
                className="grid min-h-22 place-items-center rounded-control bg-slot font-mono text-caption tabular-nums text-fg-subtle shadow-(--slot-shade) forced-colors:border"
              >
                {slotNumber(i)}
              </div>
            );
          }
          const shown = inScope(entry);
          const selected = shown && active?.id === entry.id;
          const muted = entry.state === "muted";
          return (
            <div
              key={entry.id}
              id={`${uid}-m-${entry.id}`}
              role={shown ? "option" : undefined}
              aria-selected={shown ? selected : undefined}
              aria-hidden={shown ? undefined : true}
              data-part="key"
              onClick={() => shown && selectIdx(visible.indexOf(entry))}
              className={
                "grid min-h-22 min-w-0 content-between gap-2 rounded-control bg-block p-2 shadow-(--key-lift) select-none forced-colors:border " +
                "transition-opacity duration-(--dur-instant) ease-matter " +
                (shown ? "cursor-pointer hover:bg-(--block-hover) " : "pointer-events-none opacity-40 ") +
                (selected
                  ? "outline-2 -outline-offset-2 outline-select forced-colors:outline-[Highlight]"
                  : "outline-2 -outline-offset-2 outline-transparent")
              }
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-mono text-caption tabular-nums text-fg-subtle">{slotNumber(i)}</span>
                <Lamp state={entry.state} />
              </span>
              <span
                className={
                  "line-clamp-3 min-w-0 text-caption break-words " +
                  (muted ? "text-fg-subtle line-through" : "font-title text-fg")
                }
              >
                {entry.text}
              </span>
              <span className="text-caption text-fg-subtle">{SCOPE_WORD[entry.scope]}</span>
            </div>
          );
        })}
      </div>

      <div className="grid min-w-0 gap-2.5 sm:flex sm:items-center sm:justify-between">
        <p className="min-w-0 text-small text-fg">
          {active ? (
            <>
              <span className="font-title">{active.text}</span>
              <span className="text-fg-subtle">
                {" "}
                · {SCOPE_WORD[active.scope]} · {STATE_WORD[active.state]}
              </span>
            </>
          ) : (
            <span className="text-fg-subtle">No memories in this scope.</span>
          )}
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {active?.state === "review" ? (
            <button
              type="button"
              data-part="key"
              onClick={() => setEntryState(active, "pinned", "Confirmed and pinned memory.")}
              className={KEY + " " + KEY_TONE.primary}
            >
              <span aria-hidden="true" data-part="light" className="inline-block size-1.5 shrink-0 rounded-pill bg-accent forced-colors:border" />
              Confirm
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
                className={KEY + " " + KEY_TONE.quiet}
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
                className={KEY + " " + KEY_TONE.quiet}
              >
                {active.state === "muted" ? "Enable" : "Mute"}
              </button>
              <button type="button" data-part="key" onClick={forgetActive} className={KEY + " " + KEY_TONE.quiet}>
                Forget
              </button>
            </>
          )}
          {forgotten && (
            <button type="button" data-part="key" onClick={undoForget} className={KEY + " " + KEY_TONE.quiet}>
              Undo
            </button>
          )}
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
