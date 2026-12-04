/**
 * ApiKeyVault: a frameless Device operator and service-agent API key vault.
 *
 * - Header strip: title, tabular active/expiring count, and compact smoked-LCD readout (`3 ACTIVE`) parted by a 1px
 *   hairline.
 * - Keyboard key list (`gap-0`, zero dead space): scoped operator and agent keys wearing Device's cobalt screen-blue
 *   selection bar (`bg-select text-select-ink`), recessed status lamps (orange strictly when rotation is due, off when
 *   revoked), Geist Mono masked tokens, and explicit status words.
 * - Hardware controls: inline Geist Mono token inspection bar and sculpted `Reveal` / `Hide`, `Copy`, `Rotate`,
 *   `Revoke` (with one-step `Undo`), and `+ New key` keys with Web Audio detents (`notch` / `key-down`). Silent at rest.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type ApiKeyStatus = "active" | "expiring" | "revoked";

export type ApiKeyEntry = {
  /** Stable identifier. */
  id: string;
  /** Human-readable key label in All Geist (e.g. "Production deploy"). */
  label: string;
  /** Key prefix in Geist Mono (e.g. "lt_live_"). */
  prefix: string;
  /** Secret body shown only when explicitly revealed. */
  secret: string;
  /** Scope string in Geist Mono (e.g. "deploy:write"). */
  scope: string;
  /** Last-used tabular label (e.g. "2m ago"). */
  lastUsed: string;
  /** Current lifecycle status. */
  status: ApiKeyStatus;
};

export type ApiKeyVaultProps = {
  /** Vault heading in All Geist. Defaults to "API keys". */
  title?: string;
  /** Initial list of scoped operator and agent keys. */
  keys?: ApiKeyEntry[];
  /** Called whenever a key is created, rotated, or revoked. */
  onKeysChange?: (keys: ApiKeyEntry[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_API_KEYS: ApiKeyEntry[] = [
  { id: "k1", label: "Production deploy", prefix: "lt_live_", secret: "k8m2p4q9a4c", scope: "deploy:write", lastUsed: "2m ago", status: "active" },
  { id: "k2", label: "CI verifier", prefix: "lt_bot_", secret: "v3n7x1w4f8e", scope: "verify:read", lastUsed: "14m ago", status: "expiring" },
  { id: "k3", label: "Local CLI", prefix: "lt_dev_", secret: "r5t9b2h6d1a", scope: "workspace:rw", lastUsed: "1h ago", status: "active" },
  { id: "k4", label: "Staging sync", prefix: "lt_stg_", secret: "c4j8m6z2p7k", scope: "assets:read", lastUsed: "3d ago", status: "active" },
];

const ROTATE_SECRETS = ["m9p3k7x2q5v", "h4w8n2r6t1c", "d7f5b9y3k4m", "x2q6v8p1n9r"];

const NEW_KEY_POOL: ApiKeyEntry[] = [
  { id: "k-new-1", label: "Eval runner", prefix: "lt_bot_", secret: "q6z3m8w5k2n", scope: "eval:run", lastUsed: "Just now", status: "active" },
  { id: "k-new-2", label: "Audit export", prefix: "lt_ro_", secret: "p4c9t7h2v8x", scope: "audit:read", lastUsed: "Just now", status: "active" },
];

const STATUS_WORD: Record<ApiKeyStatus, string> = {
  active: "Active",
  expiring: "Rotate due",
  revoked: "Revoked",
};

const MICRO_KEY =
  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

function maskToken(entry: ApiKeyEntry, revealed: boolean) {
  const tail = entry.secret.slice(-4);
  return revealed ? `${entry.prefix}${entry.secret}` : `${entry.prefix}••••${tail}`;
}

function KeyLamp({ status, selected = false, onDark = false }: { status: ApiKeyStatus; selected?: boolean; onDark?: boolean }) {
  const tone = selected
    ? "bg-select-ink"
    : status === "expiring"
      ? "bg-accent"
      : status === "active"
        ? onDark
          ? "bg-field-ink/75"
          : "bg-lamp-on"
        : onDark
          ? "bg-field-ink/25"
          : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + tone}
    />
  );
}

/** Frameless Device scoped API key manager with masked Geist Mono tokens, Reveal/Copy/Rotate/Revoke keys, and smoked-LCD active count. */
export function ApiKeyVault({
  title = "API keys",
  keys: initialKeys = DEFAULT_API_KEYS,
  onKeysChange,
  className = "",
}: ApiKeyVaultProps) {
  const uid = useId();
  const { play } = useSound();

  const [items, setItems] = useState<ApiKeyEntry[]>(initialKeys);
  const [selectedId, setSelectedId] = useState(initialKeys[1]?.id ?? initialKeys[0]?.id ?? "");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rotateStep, setRotateStep] = useState(0);
  const [newIndex, setNewIndex] = useState(0);
  const [undoEntry, setUndoEntry] = useState<{ id: string; prevStatus: ApiKeyStatus } | null>(null);
  const [live, setLive] = useState("");

  const selectedIdx = Math.max(0, items.findIndex((k) => k.id === selectedId));
  const selected = items[selectedIdx] ?? items[0];

  const activeCount = items.filter((k) => k.status !== "revoked").length;
  const expiringCount = items.filter((k) => k.status === "expiring").length;

  function commit(next: ApiKeyEntry[]) {
    setItems(next);
    onKeysChange?.(next);
  }

  function selectIdx(idx: number) {
    if (items.length === 0) return;
    const clamped = Math.min(items.length - 1, Math.max(0, idx));
    const entry = items[clamped]!;
    setSelectedId(entry.id);
    setCopiedId(null);
    play("notch");
    setLive(`${entry.label}, ${entry.scope}, ${STATUS_WORD[entry.status]}.`);
  }

  function toggleReveal() {
    if (!selected) return;
    play("switch");
    setRevealedIds((prev) => {
      const next = !prev[selected.id];
      setLive(next ? `Revealed token for ${selected.label}.` : `Masked token for ${selected.label}.`);
      return { ...prev, [selected.id]: next };
    });
  }

  function copySelected() {
    if (!selected || selected.status === "revoked") return;
    play("key-down");
    const full = `${selected.prefix}${selected.secret}`;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(full).catch(() => {});
    }
    setCopiedId(selected.id);
    setLive(`Copied ${selected.label} token.`);
  }

  function rotateSelected() {
    if (!selected) return;
    play("key-down");
    const nextSecret = ROTATE_SECRETS[rotateStep % ROTATE_SECRETS.length]!;
    setRotateStep((s) => s + 1);
    const next = items.map((k) =>
      k.id === selected.id ? { ...k, secret: nextSecret, status: "active" as ApiKeyStatus, lastUsed: "Just now" } : k,
    );
    commit(next);
    setUndoEntry(null);
    setCopiedId(null);
    setLive(`Rotated ${selected.label}. Status is now Active.`);
  }

  function revokeSelected() {
    if (!selected || selected.status === "revoked") return;
    play("key-down");
    setUndoEntry({ id: selected.id, prevStatus: selected.status });
    const next = items.map((k) => (k.id === selected.id ? { ...k, status: "revoked" as ApiKeyStatus } : k));
    commit(next);
    setRevealedIds((prev) => ({ ...prev, [selected.id]: false }));
    setCopiedId(null);
    setLive(`Revoked ${selected.label}. Press Undo to restore.`);
  }

  function undoRevoke() {
    if (!undoEntry) return;
    play("key-down");
    const target = items.find((k) => k.id === undoEntry.id);
    const next = items.map((k) => (k.id === undoEntry.id ? { ...k, status: undoEntry.prevStatus } : k));
    commit(next);
    setUndoEntry(null);
    setLive(`Restored ${target?.label ?? "key"}.`);
  }

  function createKey() {
    play("key-down");
    const tpl = NEW_KEY_POOL[newIndex % NEW_KEY_POOL.length]!;
    const id = `${tpl.id}-${newIndex + 1}`;
    const label = newIndex < NEW_KEY_POOL.length ? tpl.label : `${tpl.label} ${newIndex + 1}`;
    const entry: ApiKeyEntry = { ...tpl, id, label };
    setNewIndex((n) => n + 1);
    commit([...items, entry]);
    setSelectedId(entry.id);
    setUndoEntry(null);
    setCopiedId(null);
    setLive(`Issued new key ${entry.label} with scope ${entry.scope}.`);
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (items.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIdx((selectedIdx + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIdx((selectedIdx - 1 + items.length) % items.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(items.length - 1);
    }
  }

  const isSelectedRevealed = selected ? Boolean(revealedIds[selected.id]) : false;
  const isSelectedRevoked = selected?.status === "revoked";

  return (
    <div data-body="device" className={"grid w-full max-w-md min-w-0 gap-3 text-fg " + className}>
      {/* Header hairline strip */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="grid min-w-0">
          <span id={`${uid}-title`} className="truncate text-small font-title text-fg">
            {title}
          </span>
          <span className="truncate text-caption tabular-nums text-fg-subtle">
            {activeCount} active · {expiringCount > 0 ? `${expiringCount} rotate due` : "all current"}
          </span>
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <KeyLamp status={expiringCount > 0 ? "expiring" : activeCount > 0 ? "active" : "revoked"} onDark />
          <span>{activeCount} ACTIVE</span>
        </span>
      </div>

      {/* Key listbox (zero dead space) */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label={title}
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={selected ? `${uid}-key-${selected.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {items.map((entry, idx) => {
          const isSel = selected?.id === entry.id;
          const isRev = Boolean(revealedIds[entry.id]);
          return (
            <div
              key={entry.id}
              id={`${uid}-key-${entry.id}`}
              role="option"
              aria-selected={isSel}
              onClick={() => selectIdx(idx)}
              className={
                "flex min-h-10 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "transition-colors duration-(--dur-instant) ease-litt " +
                (isSel
                  ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-fg hover:bg-surface-2")
              }
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <KeyLamp status={entry.status} selected={isSel} />
                <div className="grid min-w-0">
                  <span className={"truncate text-small font-title " + (isSel ? "text-select-ink" : "text-fg")}>
                    {entry.label}
                  </span>
                  <span className={"truncate font-mono text-caption " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                    {maskToken(entry, isRev)}
                  </span>
                </div>
              </div>

              <div className="grid shrink-0 justify-items-end">
                <span className={"text-caption tabular-nums " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                  {STATUS_WORD[entry.status]}
                </span>
                <span className={"font-mono text-caption " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                  {entry.scope}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected key token readout */}
      {selected && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
          <code className="min-w-0 truncate font-mono text-caption text-fg">
            {maskToken(selected, isSelectedRevealed)}
          </code>
          <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
            Used {selected.lastUsed}
          </span>
        </div>
      )}

      {/* Hardware action footer */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-part="key"
            disabled={!selected || isSelectedRevoked}
            onClick={toggleReveal}
            className={MICRO_KEY}
          >
            {isSelectedRevealed ? "Hide" : "Reveal"}
          </button>

          <button
            type="button"
            data-part="key"
            disabled={!selected || isSelectedRevoked}
            onClick={copySelected}
            className={MICRO_KEY}
          >
            {selected && copiedId === selected.id ? "Copied" : "Copy"}
          </button>

          <button
            type="button"
            data-part="key"
            disabled={!selected}
            onClick={rotateSelected}
            className={
              "litt-target relative inline-flex h-7 cursor-pointer items-center rounded-control in-[[data-material=device]]:rounded-key px-2.5 text-caption font-title shadow-(--key-lift) select-none pointer-coarse:h-11 " +
              "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
              "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
              (selected?.status === "expiring" ? "bg-fg text-canvas" : "bg-block text-fg hover:bg-(--block-hover)")
            }
          >
            Rotate
          </button>

          {undoEntry ? (
            <button type="button" data-part="key" onClick={undoRevoke} className={MICRO_KEY}>
              Undo
            </button>
          ) : (
            <button
              type="button"
              data-part="key"
              disabled={!selected || isSelectedRevoked}
              onClick={revokeSelected}
              className={MICRO_KEY}
            >
              Revoke
            </button>
          )}
        </div>

        <button type="button" data-part="key" onClick={createKey} className={MICRO_KEY}>
          + New key
        </button>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
