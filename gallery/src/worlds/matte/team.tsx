/**
 * Team, the Matte body: who is here, on a white screen.
 *
 * - The loud thing is the count of people in words, with the seats left under it. Invite is the one accent button.
 * - No box round the list: a row a person, parted by thin lines. The whole row is a button and opens in place: the role as a Segmented, what it lets them
 *   do, their address and Remove. One row is open at a time and Escape closes it. The owner's row does not open.
 * - Open invites are rows under the list. Send again says Sent once. Press the address to cancel it.
 *
 * Nothing animates on opening. The data, the dialog and what removing does are the block's (blocks/team.tsx).
 */
import { count, InviteDialog, ROLES, SEATS, useTeam, type Member } from "@/blocks/team";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Avatar } from "@/components/avatar";
import { Heading } from "@/components/framed";
import { ChevronDownIcon } from "@/components/icons";
import { Segmented } from "@/components/segmented";

/** The sample says when briefly, for a table's column. A row has room for the words. */
const seen = (active: string) =>
  active === "Now" ? "Here now" : active.replace(/^(\d+) h ago$/, (_, n: string) => `${n} ${n === "1" ? "hour" : "hours"} ago`);

const focusInset = "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";
const pressable =
  "matter-press min-w-0 cursor-pointer text-start [-webkit-tap-highlight-color:transparent] hover:bg-[color-mix(in_oklab,var(--fg)_3%,transparent)] " + focusInset;
/** A word that is a button: no box, the target of a control. */
const word =
  "matter-press matter-target relative min-h-11 shrink-0 rounded-control text-body [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";
const inset = "px-2 @min-[36rem]:px-8";
/* A held Enter does its job once. */
const once = (e: KeyboardEvent) => {
  if (!e.repeat || e.key !== "Enter" || !(e.target instanceof HTMLButtonElement)) return;
  e.preventDefault();
  e.stopPropagation();
};
const chevron = (
  <ChevronDownIcon size={12} className="shrink-0" />
);

export function TeamMatteBody() {
  const { members, setRole, remove, invite } = useTeam();
  /* The one row that is open, a person's or an invite's. */
  const [open, setOpen] = useState<string | null>(null);
  const [sent, setSent] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const people = members.filter((m) => !m.invited);
  const invites = members.filter((m) => m.invited);
  const left = Math.max(0, SEATS - members.length);

  const toggle = (id: string) => setOpen((was) => (was === id ? null : id));
  const escape = (e: KeyboardEvent<HTMLLIElement>, id: string) => {
    if (e.key !== "Escape" || open !== id) return;
    e.stopPropagation();
    setOpen(null);
    e.currentTarget.querySelector<HTMLElement>("[data-row]")?.focus();
  };
  /* The row takes its button with it, so focus goes to the next row, else the one before, else Invite. */
  const drop = (member: Member) => {
    const rows = [...root.current!.querySelectorAll<HTMLElement>("[data-row]")];
    const at = rows.findIndex((r) => r.dataset.row === member.id);
    (rows[at + 1] ?? rows[at - 1] ?? root.current!.querySelector<HTMLElement>("header button"))?.focus();
    setOpen(null);
    remove(member);
  };

  return (
    /* The screen's own white, as the agent's: on a grey page it is a window inset in the grey. */
    <div data-body="matte" className="@container min-h-full w-full min-w-0 rounded-surface bg-surface-1">
    <div className="p-4 @min-[40rem]:p-8">
    <div ref={root} onKeyDownCapture={once} className="@container mx-auto grid w-full max-w-[46rem] min-w-0 grid-cols-1 content-start gap-4 sm:gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-4 px-2 pt-2 pb-4 @min-[36rem]:px-8 @min-[36rem]:pt-6 @min-[36rem]:pb-6">
        <div className="grid min-w-0 gap-2">
          <Heading level={1} className="text-figure-lg text-[length:min(2.5rem,15cqi)]! leading-[1.05]! text-fg [overflow-wrap:anywhere] @min-[36rem]:text-[length:3.5rem]!">
            {count(people.length, "person", "people")}
          </Heading>
          <p className="text-body text-fg-muted">{left ? `${count(left, "seat")} left.` : "No seats left."}</p>
        </div>
        <InviteDialog large seatsLeft={SEATS - members.length} onInvite={invite} />
      </header>
      <p role="status" className="sr-only">
        {said}
      </p>

      <ul aria-label="Team members" className={"min-w-0 divide-y divide-line " + (invites.length ? "border-b border-line" : "")}>
        {people.map((m) => {
          const isOpen = open === m.id;
          const panel = `${uid}-${m.id}`;
          const role = ROLES.find((r) => r.value === m.role);
          const person = (
            <>
              <span className="flex min-w-0 flex-[1_1_9rem] items-center gap-4">
                <Avatar name={m.name} size="lg" aria-hidden />
                <span className="grid min-w-0 gap-0.5 [overflow-wrap:anywhere]">
                  <span className="text-body font-title text-fg">{m.name}</span>
                  <span className="text-small text-fg-muted">{seen(m.active)}</span>
                </span>
              </span>
              <span className={"ms-auto flex items-center gap-2 text-body " + (isOpen ? "text-fg" : "text-fg-muted")}>
                {role?.label ?? "Owner"}
                {role && chevron}
              </span>
            </>
          );
          const line = "flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 py-5 " + inset;
          return (
            <li key={m.id} onKeyDown={(e) => escape(e, m.id)}>
              {role ? (
                <button type="button" data-row={m.id} aria-expanded={isOpen} aria-controls={isOpen ? panel : undefined} onClick={() => toggle(m.id)} className={pressable + " rounded-none " + line}>
                  {person}
                </button>
              ) : (
                <div className={line}>{person}</div>
              )}
              {isOpen && role && (
                <div id={panel} className={"grid grid-cols-[minmax(0,1fr)] gap-5 pt-1 pb-4 " + inset + " @min-[36rem]:ps-[5.75rem]"}>
                  <Segmented label={`Role for ${m.name}`} value={role.value} onValueChange={(v) => setRole(m.id, v)} options={ROLES} />
                  <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                    <div className="grid min-w-0 flex-[1_1_10rem] gap-1 pb-3 [overflow-wrap:anywhere]">
                      <p className="text-body text-fg-muted">
                        {m.name.split(" ")[0]} can {role.may}.
                      </p>
                      <p className="text-small text-fg-muted">{m.email}</p>
                    </div>
                    <button type="button" aria-label={`Remove ${m.name}`} onClick={() => drop(m)} className={word + " ms-auto cursor-pointer text-fg"}>
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {invites.length > 0 && (
        <ul aria-label="Open invites" className="grid min-w-0">
          {invites.map((m, i) => {
            const isOpen = open === m.id;
            const gone = sent.includes(m.id);
            const panel = `${uid}-${m.id}`;
            const name = `${uid}-invite-${i}`;
            return (
              <li key={m.id} onKeyDown={(e) => escape(e, m.id)} className="flex flex-wrap items-center gap-x-4">
                <button type="button" data-row={m.id} aria-expanded={isOpen} aria-controls={isOpen ? panel : undefined} onClick={() => toggle(m.id)} className={pressable + " grid flex-[1_1_12rem] gap-0.5 rounded-control py-2 [overflow-wrap:anywhere] " + inset}>
                  <span id={name} className="text-body text-fg">{m.email}</span>
                  <span className="flex items-center gap-2 text-small text-fg-muted">
                    {m.active}
                    {chevron}
                  </span>
                </button>
                <button
                  type="button"
                  aria-describedby={name}
                  aria-disabled={gone || undefined}
                  onClick={() => {
                    if (gone) return;
                    setSent((all) => [...all, m.id]);
                    setSaid(`Invite sent again to ${m.email}.`);
                  }}
                  className={word + " ms-auto me-2 text-fg-muted @min-[36rem]:me-8 " + (gone ? "cursor-default" : "cursor-pointer hover:text-fg")}
                >
                  {gone ? "Sent" : "Send again"}
                </button>
                {isOpen && (
                  <div id={panel} className={"w-full " + inset}>
                    <button type="button" aria-describedby={name} onClick={() => drop(m)} className={word + " cursor-pointer text-fg"}>
                      Cancel invite
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
    </div>
    </div>
  );
}
