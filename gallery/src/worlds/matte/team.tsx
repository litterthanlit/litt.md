/**
 * Team, the Matte body: who is here, on a white screen.
 *
 * - The title, how many people and seats left under it, and Invite, the one accent button.
 * - No box round the list and no lines in it: a row a person, with when they were last here. The role at the end is a
 *   quiet button. It opens a menu with their address, the roles and Remove. The owner's role is only words.
 * - Someone invited is a row like the rest, with when they were asked under their address. Their menu sends the invite
 *   again or cancels it.
 *
 * - Its moment is an invite. The face in the dialog is painted from the address, so it changes with every letter, and it is
 *   the one the new row brings into the list as it drops in.
 *
 * The data, the dialog and what removing does are the block's (blocks/team.tsx).
 */
import { count, InviteDialog, ROLES, SEATS, useTeam, type Member } from "@/blocks/team";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Avatar } from "@/components/avatar";
import { Heading } from "@/components/framed";
import { ChevronDownIcon, StatusIcon } from "@/components/icons";
import { useTransition, useTravel } from "@/motion";
import { Menu, MenuItem, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator } from "@/components/menu";

/** The sample says when briefly, for a table's column. A row has room for the words. */
const seen = (active: string) =>
  active === "Now" ? "Here now" : active.replace(/^(\d+) h ago$/, (_, n: string) => `${n} ${n === "1" ? "hour" : "hours"} ago`);

/** The faces of the people about to be asked, the one being typed last. An empty ring waits for the first letter. */
export function InviteFaces({ emails, typed }: { emails: string[]; typed: string }) {
  const next = typed.trim();
  return (
    <div data-body="matte" aria-hidden="true" className="mb-3 flex min-h-11 flex-wrap items-center gap-2">
      {emails.map((email) => (
        <Avatar key={email} name={email} size="lg" />
      ))}
      {next ? <Avatar name={next} size="lg" /> : <span className="size-11 shrink-0 rounded-pill border border-dashed border-line-strong" />}
    </div>
  );
}

export function TeamMatteBody() {
  const { members, setRole, remove, invite } = useTeam();
  const [sent, setSent] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const root = useRef<HTMLDivElement>(null);
  /* A row that comes later drops into its place. The ones that were here from the start just stand there. */
  const arrive = useTransition("expressive");
  const travel = useTravel();
  const [first] = useState(() => new Set(members.map((m) => m.id)));
  const people = members.filter((m) => !m.invited).length;
  const left = Math.max(0, SEATS - members.length);

  /* A removed row takes its button with it, so focus goes to the row now in its place, else the last, else Invite. */
  const gone = useRef<number | null>(null);
  useEffect(() => {
    const at = gone.current;
    if (at === null) return;
    gone.current = null;
    /* The menu hands focus back as it closes, a moment later. */
    const timer = window.setTimeout(() => {
      if (document.activeElement !== document.body) return;
      const keys = [...root.current!.querySelectorAll<HTMLElement>("[data-role]")];
      (keys[Math.min(at, keys.length - 1)] ?? root.current!.querySelector<HTMLElement>("header button"))?.focus();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [members]);
  const drop = (m: Member) => {
    gone.current = members.filter((x) => x.role !== "owner").indexOf(m);
    remove(m);
  };

  return (
    /* The screen's own white, as the agent's: on a grey page it is a window inset in the grey. */
    <div data-body="matte" className="@container min-h-full w-full min-w-0 rounded-surface bg-surface-1">
    <div className="px-5 py-8 @min-[40rem]:px-8 @min-[40rem]:py-14">
    <div ref={root} className="@container mx-auto grid w-full max-w-[40rem] min-w-0 grid-cols-1 content-start gap-8">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-4">
        <div className="grid min-w-0 gap-2">
          <Heading level={1} className="text-figure-lg text-[length:var(--matte-title-size)]! leading-[1.1]! text-fg [overflow-wrap:anywhere]">
            Team
          </Heading>
          <p className="text-body text-(--fg-quiet)">
            {count(people, "person", "people")}, {left ? `${count(left, "seat").toLowerCase()} left` : "no seats left"}.
          </p>
        </div>
        <InviteDialog large seatsLeft={SEATS - members.length} onInvite={invite} />
      </header>
      <p role="status" className="sr-only">
        {said}
      </p>

      <ul aria-label="Team members" className="grid min-w-0 grid-cols-1">
        {members.map((m) => {
          const role = ROLES.find((r) => r.value === m.role);
          const again = sent.includes(m.id);
          return (
            <motion.li key={m.id} initial={first.has(m.id) ? false : { y: -travel, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={arrive} className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 py-2">
              <Avatar name={m.name} size="md" aria-hidden />
              <span className="grid min-w-0 flex-[1_1_8rem] gap-0.5 [overflow-wrap:anywhere]">
                <span className="text-body text-fg">{m.name}</span>
                <span className="flex min-w-0 items-start gap-1.5 text-small text-fg-muted">
                  {m.invited && (
                    <span className="flex h-[1lh] shrink-0 items-center">
                      <StatusIcon status="pending" size={14} aria-hidden="true" className="text-fg-subtle forced-colors:text-[CanvasText]" />
                    </span>
                  )}
                  {again ? "Invited again just now" : seen(m.active)}
                </span>
              </span>
              {role ? (
                <Menu
                  aria-label={m.name}
                  trigger={
                    <button
                      type="button"
                      data-role=""
                      aria-label={`${m.name}: ${role.label}`}
                      className="matter-press matter-target relative ms-auto flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-control text-body text-fg-muted [-webkit-tap-highlight-color:transparent] hover:text-fg data-[state=open]:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                    >
                      {role.label}
                      <ChevronDownIcon size={12} className="shrink-0" />
                    </button>
                  }
                >
                  {!m.invited && <MenuLabel>{m.email}</MenuLabel>}
                  <MenuRadioGroup value={role.value} onValueChange={(v) => setRole(m.id, v as typeof role.value)}>
                    {ROLES.map((r) => (
                      <MenuRadioItem key={r.value} value={r.value}>
                        {r.label}
                      </MenuRadioItem>
                    ))}
                  </MenuRadioGroup>
                  <MenuSeparator />
                  {m.invited && (
                    <MenuItem
                      disabled={again}
                      onSelect={() => {
                        setSent((all) => [...all, m.id]);
                        setSaid(`Invite sent again to ${m.email}.`);
                      }}
                    >
                      Send again
                    </MenuItem>
                  )}
                  <MenuItem onSelect={() => drop(m)}>{m.invited ? "Cancel invite" : "Remove"}</MenuItem>
                </Menu>
              ) : (
                <span className="ms-auto text-body text-fg-muted">Owner</span>
              )}
            </motion.li>
          );
        })}
      </ul>
    </div>
    </div>
    </div>
  );
}
