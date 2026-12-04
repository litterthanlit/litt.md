/**
 * TeamRoster: a frameless Device workspace user & agent seat directory with inline role control.
 *
 * - Filterable roster: title and inline tabs (`All`, `Humans`, `Agents`, `Invited`) parted by 1px hairlines;
 *   keyboard-navigable member listbox (`gap-0`, zero dead space) wearing Device's cobalt screen-blue selection bar
 *   (`bg-select text-select-ink`), monochrome initials, recessed presence/invite lamps (orange strictly for pending
 *   invites), and explicit role labels.
 * - Selected seat role well: a concentric 3-way recessed hardware selector well (`Viewer` / `Member` / `Admin`,
 *   `rounded-surface` 8px around `p-1` 4px and `rounded-control` 4px keys) controls the selected member's role in
 *   place beside `+ Invite`, `Revoke` (with one-step `Undo`), and a compact smoked-LCD seat readout (`5 / 10 seats`).
 * - Sound & R4: silent and still at rest. Every tap or key press triggers Device's tactile voices only in answer to
 *   a real hand.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type RosterRole = "viewer" | "member" | "admin";
export type RosterKind = "human" | "agent" | "invited";

export type RosterMember = {
  /** Stable identifier. */
  id: string;
  /** Two-letter monogram. */
  initials: string;
  /** Full name or service handle in All Geist. */
  name: string;
  /** Email or agent handle in Geist Mono. */
  handle: string;
  /** Seat category. */
  kind: RosterKind;
  /** Assigned workspace permission role. */
  role: RosterRole;
};

export type TeamRosterProps = {
  /** Header title printed in All Geist. Defaults to "Team & seats". */
  title?: string;
  /** Total licensed seats shown on the smoked-LCD readout. Defaults to 10. */
  seatLimit?: number;
  /** Initial list of workspace members and agent seats. */
  members?: RosterMember[];
  /** Called whenever members are invited, updated, or revoked. */
  onMembersChange?: (members: RosterMember[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_ROSTER_MEMBERS: RosterMember[] = [
  { id: "m1", initials: "NK", name: "Nick", handle: "nick@litt.design", kind: "human", role: "admin" },
  { id: "m2", initials: "MY", name: "Maya Chen", handle: "maya@litt.design", kind: "human", role: "admin" },
  { id: "m3", initials: "SR", name: "Sam Rivera", handle: "sam@litt.design", kind: "human", role: "member" },
  { id: "m4", initials: "CI", name: "Verifier Agent", handle: "bot:verify", kind: "agent", role: "member" },
  { id: "m5", initials: "EL", name: "Elena Park", handle: "elena@litt.design", kind: "invited", role: "viewer" },
];

const INVITE_POOL: RosterMember[] = [
  { id: "inv-1", initials: "DK", name: "Devon Kim", handle: "devon@litt.design", kind: "invited", role: "member" },
  { id: "inv-2", initials: "QA", name: "QA Runner", handle: "bot:qa-sweep", kind: "agent", role: "viewer" },
];

type RosterFilter = "all" | RosterKind;

const FILTERS: { id: RosterFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "human", label: "Humans" },
  { id: "agent", label: "Agents" },
  { id: "invited", label: "Invited" },
];

const ROLES: { id: RosterRole; label: string }[] = [
  { id: "viewer", label: "Viewer" },
  { id: "member", label: "Member" },
  { id: "admin", label: "Admin" },
];

const ROLE_WORD: Record<RosterRole, string> = {
  viewer: "Viewer",
  member: "Member",
  admin: "Admin",
};

const MICRO_KEY =
  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

function RosterLamp({ kind, selected = false }: { kind: RosterKind; selected?: boolean }) {
  const tone = selected
    ? "bg-select-ink"
    : kind === "invited"
      ? "bg-accent"
      : kind === "agent"
        ? "bg-signal"
        : "bg-lamp-on";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + tone}
    />
  );
}

/** Frameless Device workspace user & agent seat directory with scope filters, recessed role selector well, and smoked-LCD seat readout. */
export function TeamRoster({
  title = "Team & seats",
  seatLimit = 10,
  members: initialMembers = DEFAULT_ROSTER_MEMBERS,
  onMembersChange,
  className = "",
}: TeamRosterProps) {
  const uid = useId();
  const { play } = useSound();

  const [members, setMembers] = useState<RosterMember[]>(initialMembers);
  const [filter, setFilter] = useState<RosterFilter>("all");
  const [selectedId, setSelectedId] = useState<string>(initialMembers[2]?.id ?? initialMembers[0]?.id ?? "");
  const [inviteCursor, setInviteCursor] = useState(0);
  const [revoked, setRevoked] = useState<RosterMember | null>(null);
  const [live, setLive] = useState("");

  const visible = members.filter((m) => (filter === "all" ? true : m.kind === filter));
  const activeIdx = Math.max(0, visible.findIndex((m) => m.id === selectedId));
  const active = visible[activeIdx] ?? visible[0];
  const invitedCount = members.filter((m) => m.kind === "invited").length;

  function selectIdx(nextIdx: number) {
    if (visible.length === 0) return;
    const clamped = Math.min(visible.length - 1, Math.max(0, nextIdx));
    const item = visible[clamped]!;
    setSelectedId(item.id);
    play("notch");
    setLive(`${item.name}, ${ROLE_WORD[item.role]}, ${item.handle}.`);
  }

  function setRole(member: RosterMember, role: RosterRole) {
    if (member.role === role) return;
    play("switch");
    const next = members.map((m) => (m.id === member.id ? { ...m, role } : m));
    setMembers(next);
    onMembersChange?.(next);
    setLive(`${member.name} role set to ${ROLE_WORD[role]}.`);
  }

  function inviteNext() {
    if (members.length >= seatLimit) return;
    const tpl = INVITE_POOL[inviteCursor % INVITE_POOL.length]!;
    const added: RosterMember = {
      ...tpl,
      id: `${tpl.id}-${inviteCursor + 1}`,
      name: inviteCursor >= INVITE_POOL.length ? `${tpl.name} ${inviteCursor + 1}` : tpl.name,
    };
    const next = [...members, added];
    setMembers(next);
    setFilter("all");
    setSelectedId(added.id);
    setInviteCursor((c) => c + 1);
    onMembersChange?.(next);
    play("key-down");
    setLive(`Invited ${added.name} (${added.handle}).`);
  }

  function revokeActive() {
    if (!active) return;
    play("key-down");
    const next = members.filter((m) => m.id !== active.id);
    setRevoked(active);
    setMembers(next);
    onMembersChange?.(next);
    setLive(`Revoked seat for ${active.name}.`);
  }

  function undoRevoke() {
    if (!revoked) return;
    play("key-up");
    const next = [...members, revoked];
    setMembers(next);
    setSelectedId(revoked.id);
    onMembersChange?.(next);
    setLive(`Restored seat for ${revoked.name}.`);
    setRevoked(null);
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

  function onRoleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!active) return;
    const idx = ROLES.findIndex((r) => r.id === active.role);
    const fwd = e.key === "ArrowRight" || e.key === "ArrowDown";
    const back = e.key === "ArrowLeft" || e.key === "ArrowUp";
    const to = fwd ? (idx + 1) % ROLES.length : back ? (idx - 1 + ROLES.length) % ROLES.length : e.key === "Home" ? 0 : e.key === "End" ? ROLES.length - 1 : -1;
    if (to < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    setRole(active, ROLES[to]!.id);
    e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")[to]?.focus();
  }

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar: title + filter tabs */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <span id={`${uid}-title`} className="text-small font-title text-fg">
          {title}
        </span>
        <div role="tablist" aria-label="Filter team members" className="inline-flex items-center gap-1">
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
                  setLive(`Showing ${f.label.toLowerCase()} seats.`);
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

      {/* Member listbox (zero dead space) */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Workspace members"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={active ? `${uid}-mem-${active.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {visible.length === 0 ? (
          <p className="px-2 py-4 text-small text-fg-subtle">No seats in this view.</p>
        ) : (
          visible.map((member, idx) => {
            const selected = active?.id === member.id;
            return (
              <div
                key={member.id}
                id={`${uid}-mem-${member.id}`}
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
                  <RosterLamp kind={member.kind} selected={selected} />
                  <span
                    aria-hidden="true"
                    className={
                      "grid size-5 shrink-0 place-items-center rounded-control font-mono text-caption font-title " +
                      (selected ? "bg-select-ink/15 text-select-ink" : "border border-line bg-surface-1 text-fg")
                    }
                  >
                    {member.initials}
                  </span>
                  <span className={"shrink-0 text-small font-title " + (selected ? "text-select-ink" : "text-fg")}>
                    {member.name}
                  </span>
                  <span className={"min-w-0 truncate font-mono text-caption " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                    {member.handle}
                  </span>
                </div>
                <span className={"shrink-0 text-caption tabular-nums " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                  {member.kind === "invited" ? "Invited" : ROLE_WORD[member.role]}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Inline role control well for the selected seat */}
      {active && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
          <span className="truncate text-caption font-title text-fg">
            Role · {active.name}
          </span>
          <div
            role="radiogroup"
            aria-label={`Role for ${active.name}`}
            onKeyDown={onRoleKeyDown}
            data-part="well"
            className="grid shrink-0 grid-cols-3 gap-0.5 rounded-surface bg-tray p-1 shadow-(--tray-shade) forced-colors:border"
          >
            {ROLES.map((r) => {
              const selected = active.role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  data-part="key"
                  onClick={() => setRole(active, r.id)}
                  className={
                    "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control px-2.5 text-caption font-title select-none pointer-coarse:h-11 " +
                    "transition-[transform,box-shadow,background-color,color] duration-(--dur-instant) ease-litt " +
                    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus " +
                    (selected
                      ? "bg-block text-fg shadow-(--key-lift) forced-colors:border-2"
                      : "bg-transparent text-fg-muted hover:text-fg forced-colors:border")
                  }
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer hairline: Invite / Revoke / Undo keys + smoked-LCD seat counter */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-part="key"
            disabled={members.length >= seatLimit}
            onClick={inviteNext}
            className="litt-target relative inline-flex h-7 cursor-pointer items-center rounded-control in-[[data-material=device]]:rounded-key bg-fg px-3 text-caption font-title text-canvas shadow-(--key-lift) select-none pointer-coarse:h-11 transition-[transform,box-shadow] duration-(--dur-instant) ease-litt active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
          >
            + Invite
          </button>
          {active && (
            <button type="button" data-part="key" onClick={revokeActive} className={MICRO_KEY}>
              Revoke
            </button>
          )}
          {revoked && (
            <button type="button" data-part="key" onClick={undoRevoke} className={MICRO_KEY}>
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
              (invitedCount > 0 ? "bg-accent" : "bg-field-ink/55")
            }
          />
          <span>
            {members.length} / {seatLimit} seats
          </span>
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
