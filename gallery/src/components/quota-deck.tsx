/**
 * QuotaDeck: a frameless Device per-user and per-agent spend and token quota instrument.
 *
 * - Header strip: title, standing tabular total spend (`$312 / $500`), and a recessed load lamp paired with explicit
 *   state words (`Nominal`, `Watch`, `Ceiling`).
 * - Recessed 20-segment smoked-LCD meter: sits in a concentric 4px-inset aluminium well (`rounded-surface bg-tray p-1`
 *   around `rounded-control bg-field`), highlighting the selected operator or agent's spend share in Device cobalt
 *   (`bg-select`) and switching to signal red (`bg-signal`) when utilization crosses 85%.
 * - Keyboard member list (`gap-0`, zero dead space): step across humans and agent service accounts with cobalt
 *   selection, then tune the selected monthly cap in `$25` steps with sculpted `−` / `+` hardware keys and a latching
 *   `Hard cap` key beside a smoked-LCD cap readout. Silent at rest.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type QuotaKind = "human" | "agent";

export type QuotaMember = {
  /** Stable identifier. */
  id: string;
  /** Two-letter monogram. */
  initials: string;
  /** Operator or agent name in All Geist. */
  name: string;
  /** Human seat or automated agent. */
  kind: QuotaKind;
  /** Current monthly spend in USD. */
  spentUsd: number;
  /** Configured monthly spend cap in USD. */
  capUsd: number;
  /** Whether spending stops hard at capUsd. */
  hardCap: boolean;
};

export type QuotaDeckProps = {
  /** Instrument title in All Geist. Defaults to "Team quotas". */
  title?: string;
  /** Total workspace monthly budget in USD. Defaults to 500. */
  workspaceBudget?: number;
  /** Initial per-member spend and cap entries. */
  members?: QuotaMember[];
  /** Called whenever a member's cap or hard-cap latch changes. */
  onMembersChange?: (members: QuotaMember[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_QUOTA_MEMBERS: QuotaMember[] = [
  { id: "q1", initials: "NK", name: "Nick", kind: "human", spentUsd: 118, capUsd: 200, hardCap: false },
  { id: "q2", initials: "MY", name: "Maya Chen", kind: "human", spentUsd: 84, capUsd: 150, hardCap: false },
  { id: "q3", initials: "RB", name: "Release Bot", kind: "agent", spentUsd: 72, capUsd: 100, hardCap: true },
  { id: "q4", initials: "VA", name: "Verifier Agent", kind: "agent", spentUsd: 38, capUsd: 75, hardCap: true },
];

const SEGMENTS = 20;
const STEP_USD = 25;

const MICRO_KEY =
  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

/** Frameless Device per-user and per-agent spend quota instrument with a 20-segment smoked-LCD meter and cap steppers. */
export function QuotaDeck({
  title = "Team quotas",
  workspaceBudget = 500,
  members: initialMembers = DEFAULT_QUOTA_MEMBERS,
  onMembersChange,
  className = "",
}: QuotaDeckProps) {
  const uid = useId();
  const { play } = useSound();

  const [items, setItems] = useState<QuotaMember[]>(initialMembers);
  const [selectedId, setSelectedId] = useState(initialMembers[0]?.id ?? "");
  const [live, setLive] = useState("");

  const selectedIdx = Math.max(0, items.findIndex((m) => m.id === selectedId));
  const selected = items[selectedIdx] ?? items[0];

  const totalSpent = items.reduce((sum, m) => sum + m.spentUsd, 0);
  const safeBudget = Math.max(1, workspaceBudget);
  const ratio = Math.min(1, totalSpent / safeBudget);
  const pct = Math.round((totalSpent / safeBudget) * 100);
  const freeUsd = Math.max(0, workspaceBudget - totalSpent);
  const isCeiling = pct >= 85;
  const isWatch = !isCeiling && pct >= 70;

  const filledSegments = Math.min(SEGMENTS, Math.round(ratio * SEGMENTS));
  const selectedStart = selected
    ? Math.round(
        (items.slice(0, selectedIdx).reduce((sum, m) => sum + m.spentUsd, 0) / safeBudget) * SEGMENTS,
      )
    : 0;
  const selectedSpan = selected
    ? Math.max(1, Math.round((selected.spentUsd / safeBudget) * SEGMENTS))
    : 0;
  const selectedEnd = Math.min(filledSegments, selectedStart + selectedSpan);

  function commit(next: QuotaMember[]) {
    setItems(next);
    onMembersChange?.(next);
  }

  function selectIdx(idx: number) {
    if (items.length === 0) return;
    const clamped = Math.min(items.length - 1, Math.max(0, idx));
    const member = items[clamped]!;
    setSelectedId(member.id);
    play("notch");
    setLive(`${member.name}, $${member.spentUsd} spent of $${member.capUsd} monthly cap.`);
  }

  function adjustCap(delta: number) {
    if (!selected) return;
    const nextCap = Math.max(STEP_USD, Math.min(workspaceBudget, selected.capUsd + delta));
    if (nextCap === selected.capUsd) return;
    play("notch");
    const next = items.map((m) => (m.id === selected.id ? { ...m, capUsd: nextCap } : m));
    commit(next);
    setLive(`Set ${selected.name} monthly cap to $${nextCap}.`);
  }

  function toggleHardCap() {
    if (!selected) return;
    play("switch");
    const nextHard = !selected.hardCap;
    const next = items.map((m) => (m.id === selected.id ? { ...m, hardCap: nextHard } : m));
    commit(next);
    setLive(`${selected.name} hard cap ${nextHard ? "enabled" : "disabled"}.`);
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

  const loadWord = isCeiling ? "Ceiling" : isWatch ? "Watch" : "Nominal";
  const loadLamp = isCeiling ? "bg-signal" : isWatch ? "bg-accent" : "bg-lamp-on";

  return (
    <div data-body="device" className={"grid w-full max-w-md min-w-0 gap-3 text-fg " + className}>
      {/* Header hairline strip */}
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            data-part="light"
            className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + loadLamp}
          />
          <span id={`${uid}-title`} className="truncate text-small font-title text-fg">
            {title}
          </span>
          <span className="shrink-0 text-caption text-fg-subtle">{loadWord}</span>
        </div>
        <span className="shrink-0 text-small font-title tabular-nums text-fg">
          ${totalSpent} <span className="font-normal text-fg-subtle">/ ${workspaceBudget}</span>
        </span>
      </div>

      {/* Concentric recessed 20-segment smoked-LCD spend meter */}
      <div data-part="well" className="rounded-surface bg-tray p-1 shadow-(--tray-shade)">
        <div
          data-part="lcd"
          role="meter"
          aria-label="Workspace monthly spend utilization"
          aria-valuemin={0}
          aria-valuemax={workspaceBudget}
          aria-valuenow={totalSpent}
          aria-valuetext={`$${totalSpent} of $${workspaceBudget} spent (${pct}%), $${freeUsd} free`}
          className="grid gap-2 rounded-control bg-field px-3 py-2.5 text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <div className="grid grid-cols-20 gap-1" aria-hidden="true">
            {Array.from({ length: SEGMENTS }, (_, i) => {
              const filled = i < filledSegments;
              const isSelectedSeg = filled && i >= selectedStart && i < selectedEnd;
              const tone = isSelectedSeg
                ? "bg-select"
                : filled
                  ? isCeiling
                    ? "bg-signal"
                    : "bg-field-ink/75"
                  : "bg-field-ink/20";
              return <span key={i} className={"h-2.5 rounded-none " + tone} />;
            })}
          </div>

          <div className="flex min-w-0 items-center justify-between gap-2 text-caption tabular-nums">
            <span className="truncate">
              {selected ? `${selected.name} · $${selected.spentUsd}` : `${pct}% used`}
            </span>
            <span className="shrink-0">${freeUsd} free</span>
          </div>
        </div>
      </div>

      {/* Member quota listbox (zero dead space) */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Member monthly quotas"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={selected ? `${uid}-quota-${selected.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {items.map((member, idx) => {
          const isSel = selected?.id === member.id;
          const overCap = member.spentUsd >= member.capUsd;
          const nearCap = !overCap && member.spentUsd / Math.max(1, member.capUsd) >= 0.75;
          const lamp = isSel
            ? "bg-select-ink"
            : overCap
              ? "bg-signal"
              : nearCap
                ? "bg-accent"
                : "bg-lamp-on";
          return (
            <div
              key={member.id}
              id={`${uid}-quota-${member.id}`}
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
                <span
                  aria-hidden="true"
                  data-part="light"
                  className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + lamp}
                />
                <span
                  aria-hidden="true"
                  className={
                    "grid size-6 shrink-0 place-items-center rounded-control font-mono text-caption font-title " +
                    (isSel ? "bg-select-ink/15 text-select-ink" : "border border-line bg-surface-1 text-fg")
                  }
                >
                  {member.initials}
                </span>
                <div className="flex min-w-0 items-baseline gap-2">
                  <span className={"truncate text-small font-title " + (isSel ? "text-select-ink" : "text-fg")}>
                    {member.name}
                  </span>
                  <span className={"shrink-0 text-caption " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                    {member.kind === "agent" ? "Agent" : "Human"}
                  </span>
                </div>
              </div>

              <span className={"shrink-0 text-caption tabular-nums " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                ${member.spentUsd} / ${member.capUsd}
                {member.hardCap ? " · Hard" : ""}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer hairline: cap steppers + Hard cap latch + smoked-LCD readout */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-part="key"
            disabled={!selected || selected.capUsd <= STEP_USD}
            aria-label={`Decrease ${selected?.name ?? "member"} monthly cap by $${STEP_USD}`}
            onClick={() => adjustCap(-STEP_USD)}
            className={MICRO_KEY + " w-7 px-0"}
          >
            −
          </button>
          <button
            type="button"
            data-part="key"
            disabled={!selected || selected.capUsd >= workspaceBudget}
            aria-label={`Increase ${selected?.name ?? "member"} monthly cap by $${STEP_USD}`}
            onClick={() => adjustCap(STEP_USD)}
            className={MICRO_KEY + " w-7 px-0"}
          >
            +
          </button>

          <button
            type="button"
            data-part="key"
            aria-pressed={Boolean(selected?.hardCap)}
            disabled={!selected}
            onClick={toggleHardCap}
            className={
              "litt-target relative inline-flex h-7 cursor-pointer items-center rounded-control in-[[data-material=device]]:rounded-key px-2.5 text-caption font-title shadow-(--key-lift) select-none pointer-coarse:h-11 " +
              "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
              "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
              (selected?.hardCap ? "bg-fg text-canvas" : "bg-block text-fg hover:bg-(--block-hover)")
            }
          >
            Hard cap
          </button>
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <span>CAP · ${selected?.capUsd ?? 0}</span>
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
