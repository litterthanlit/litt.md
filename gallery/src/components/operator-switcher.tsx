/**
 * OperatorSwitcher: a frameless Device user, workspace, and agent-account switcher.
 *
 * - Active session header: monochrome monogram badge, current operator name and workspace in All Geist, recessed
 *   presence lamp, and compact smoked-LCD active-role readout (`NICK · OWNER`) parted by a 1px hairline.
 * - Keyboard account list (`gap-0`, zero dead space): step across personal seats, team workspaces, and automated
 *   agent service accounts wearing Device's cobalt screen-blue selection bar (`bg-select text-select-ink`), with
 *   explicit role and presence words (never lamp colour alone).
 * - Hardware controls: `↑` `↓` micro-keycaps + tactile `Switch seat` / `Active` primary key and `Lock session` key
 *   with Web Audio detents (`notch` / `key-down`). Silent and still at rest (R4).
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type OperatorKind = "human" | "agent";
export type OperatorPresence = "online" | "reviewing" | "standby";

export type OperatorAccount = {
  /** Stable account identifier. */
  id: string;
  /** Two-letter monogram rendered inside a monochrome tile. */
  initials: string;
  /** Display name in All Geist (e.g. "Nick", "CI Bot"). */
  name: string;
  /** Workspace or environment label in Geist Mono (e.g. "studio-main"). */
  workspace: string;
  /** Role label (e.g. "Owner", "Maintainer", "Deployer"). */
  role: string;
  /** Human operator or automated service agent. */
  kind: OperatorKind;
  /** Presence state shown via recessed lamp and words. */
  presence: OperatorPresence;
};

export type OperatorSwitcherProps = {
  /** Available operator accounts and workspaces. */
  accounts?: OperatorAccount[];
  /** Controlled active account id. */
  activeId?: string;
  /** Initial active account id when uncontrolled. Defaults to "u-nick". */
  defaultActiveId?: string;
  /** Called whenever the operator switches to another account. */
  onSwitch?: (account: OperatorAccount) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_OPERATOR_ACCOUNTS: OperatorAccount[] = [
  { id: "u-nick", initials: "NK", name: "Nick", workspace: "studio-main", role: "Owner", kind: "human", presence: "online" },
  { id: "u-maya", initials: "MY", name: "Maya Chen", workspace: "studio-main", role: "Maintainer", kind: "human", presence: "reviewing" },
  { id: "u-sam", initials: "SR", name: "Sam Rivera", workspace: "design-ops", role: "Member", kind: "human", presence: "standby" },
  { id: "u-bot", initials: "CI", name: "Release Bot", workspace: "prod-deploy", role: "Agent", kind: "agent", presence: "online" },
];

const PRESENCE_WORD: Record<OperatorPresence, string> = {
  online: "Active",
  reviewing: "Reviewing",
  standby: "Standby",
};

const MICRO_KEY =
  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

function PresenceLamp({ presence, selected = false, onDark = false }: { presence: OperatorPresence; selected?: boolean; onDark?: boolean }) {
  const tone = selected
    ? "bg-select-ink"
    : presence === "reviewing"
      ? "bg-accent"
      : presence === "online"
        ? onDark
          ? "bg-field-ink/75"
          : "bg-lamp-on"
        : onDark
          ? "bg-field-ink/30"
          : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + tone}
    />
  );
}

/** Frameless Device user, workspace, and service-agent switcher with cobalt keyboard selection and smoked-LCD session readout. */
export function OperatorSwitcher({
  accounts = DEFAULT_OPERATOR_ACCOUNTS,
  activeId: controlledActiveId,
  defaultActiveId = "u-nick",
  onSwitch,
  className = "",
}: OperatorSwitcherProps) {
  const uid = useId();
  const { play } = useSound();

  const [innerActiveId, setInnerActiveId] = useState(defaultActiveId);
  const [selectedId, setSelectedId] = useState(accounts[1]?.id ?? accounts[0]?.id ?? "");
  const [locked, setLocked] = useState(false);
  const [live, setLive] = useState("");

  const activeId = controlledActiveId ?? innerActiveId;
  const active = accounts.find((a) => a.id === activeId) ?? accounts[0]!;
  const selectedIdx = Math.max(0, accounts.findIndex((a) => a.id === selectedId));
  const selected = accounts[selectedIdx] ?? accounts[0]!;
  const isCurrent = selected.id === active.id;

  function selectIdx(nextIdx: number) {
    if (accounts.length === 0) return;
    const clamped = Math.min(accounts.length - 1, Math.max(0, nextIdx));
    const item = accounts[clamped]!;
    setSelectedId(item.id);
    play("notch");
    setLive(`${item.name}, ${item.role}, ${item.workspace}, ${PRESENCE_WORD[item.presence]}.`);
  }

  function commitSwitch(target: OperatorAccount) {
    play("key-down");
    if (controlledActiveId === undefined) setInnerActiveId(target.id);
    setSelectedId(target.id);
    setLocked(false);
    onSwitch?.(target);
    setLive(`Switched active operator to ${target.name} in ${target.workspace}.`);
  }

  function toggleLock() {
    play("switch");
    setLocked((l) => {
      const next = !l;
      setLive(next ? `Locked session for ${active.name}.` : `Unlocked session for ${active.name}.`);
      return next;
    });
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (accounts.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIdx((selectedIdx + 1) % accounts.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIdx((selectedIdx - 1 + accounts.length) % accounts.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(accounts.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      commitSwitch(selected);
    }
  }

  return (
    <div data-body="device" className={"grid w-full max-w-md min-w-0 gap-3 text-fg " + className}>
      {/* Active operator header strip */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-control border border-line bg-surface-1 font-mono text-caption font-title text-fg"
          >
            {active.initials}
          </span>
          <div className="grid min-w-0">
            <span id={`${uid}-title`} className="truncate text-small font-title text-fg">
              {active.name}
            </span>
            <span className="truncate font-mono text-caption text-fg-subtle">
              {active.workspace} · {locked ? "Locked" : PRESENCE_WORD[active.presence]}
            </span>
          </div>
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <PresenceLamp presence={locked ? "standby" : active.presence} onDark />
          <span>{locked ? "LOCKED" : `${active.initials} · ${active.role.toUpperCase()}`}</span>
        </span>
      </div>

      {/* Switchable account listbox (zero dead space) */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Switch operator or workspace"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={selected ? `${uid}-acc-${selected.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {accounts.map((acc, idx) => {
          const isSel = acc.id === selected.id;
          const isAct = acc.id === active.id;
          return (
            <div
              key={acc.id}
              id={`${uid}-acc-${acc.id}`}
              role="option"
              aria-selected={isSel}
              onClick={() => {
                if (isSel) commitSwitch(acc);
                else selectIdx(idx);
              }}
              className={
                "flex min-h-10 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "transition-colors duration-(--dur-instant) ease-litt " +
                (isSel
                  ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-fg hover:bg-surface-2")
              }
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <PresenceLamp presence={acc.presence} selected={isSel} />
                <span
                  aria-hidden="true"
                  className={
                    "grid size-6 shrink-0 place-items-center rounded-control font-mono text-caption font-title " +
                    (isSel ? "bg-select-ink/15 text-select-ink" : "border border-line bg-surface-1 text-fg")
                  }
                >
                  {acc.initials}
                </span>
                <div className="flex min-w-0 items-baseline gap-2">
                  <span className={"truncate text-small font-title " + (isSel ? "text-select-ink" : "text-fg")}>
                    {acc.name}
                  </span>
                  <span className={"truncate font-mono text-caption " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                    {acc.workspace}
                  </span>
                </div>
              </div>

              <span className={"shrink-0 text-caption tabular-nums " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                {isAct ? "Active" : acc.role}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer hairline: step micro-keycaps + Switch & Lock keys */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label="Previous account"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIdx((selectedIdx - 1 + accounts.length) % Math.max(1, accounts.length))}
            className={MICRO_KEY + " w-7 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
              <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
            </svg>
          </button>
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label="Next account"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIdx((selectedIdx + 1) % accounts.length)}
            className={MICRO_KEY + " w-7 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
              <path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" />
            </svg>
          </button>

          <button
            type="button"
            data-part="key"
            disabled={isCurrent}
            onClick={() => commitSwitch(selected)}
            className={
              "litt-target relative inline-flex h-7 cursor-pointer items-center rounded-control in-[[data-material=device]]:rounded-key px-3 text-caption font-title shadow-(--key-lift) select-none pointer-coarse:h-11 " +
              "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
              "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
              "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
              (isCurrent ? "bg-surface-2 text-fg-disabled" : "bg-fg text-canvas")
            }
          >
            {isCurrent ? "Current seat" : `Switch to ${selected.name.split(" ")[0]}`}
          </button>

          <button type="button" data-part="key" onClick={toggleLock} className={MICRO_KEY + " px-2.5"}>
            {locked ? "Unlock" : "Lock"}
          </button>
        </div>

        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
          {accounts.length} seats
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
