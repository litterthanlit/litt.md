/**
 * Team: who is in the studio, what each person can do, and the invites still open. A block: a whole screen built from
 * the Matter UI parts, to copy and make your own. Swap the sample members at the top for yours, and the handlers for your
 * requests; the table, the dialog and the words stay.
 *
 * A title with the head count, the seats as one meter, then a table: each person with their avatar, a role you can
 * change in place, when they were last active or invited, and a menu of what else you can do.
 * Invite opens a dialog that takes several addresses at once. Removing someone is undone from the toast. Invite is the
 * one accent fill on the page, and Send invites the one in the dialog. Render it inside your app's shell (the dashboard
 * block's AppShell, for one), and mount the Toaster once near your root.
 *
 * Under Rack every seat is a tile (worlds/rack/team.tsx). Under Matte it is a page of its own (worlds/matte/team.tsx): one list with no lines, where a role opens a
 * menu with the address, the roles and Remove. The data, the invite dialog and what removing does are the ones here.
 */
import { FieldErrorWords } from "@/components/input";
import { useId, useState, type ComponentType, type FormEvent } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Meter } from "@/components/chart";
import { Dialog } from "@/components/dialog";
import { MoreIcon, PlusIcon } from "@/components/icons";
import { Menu, MenuItem, MenuSeparator } from "@/components/menu";
import { Segmented } from "@/components/segmented";
import { Select } from "@/components/select";
import { Table } from "@/components/table";
import { toast } from "@/components/toast";
import { TokenInput } from "@/components/token-input";
import { Heading } from "@/components/framed";
import { byWorld, useMaterial } from "@/motion";
import { InviteFaces, TeamMatteBody } from "@/worlds/matte/team";
import { SeatsRackBody } from "@/worlds/rack/team";
import { inWords, sentence } from "@/motion/words";

/* ----------------------------------------------------------------- data */

export type Role = "owner" | "admin" | "editor" | "viewer";
export type Member = { id: string; name: string; email: string; role: Role; invited?: boolean; active: string };

/** The studio's people. Load yours. The owner's role is fixed, so it shows as words, not a picker. */
const MEMBERS: Member[] = [
  { id: "ines", name: "Ines Ortega", email: "ines@halo.studio", role: "owner", active: "Now" },
  { id: "rui", name: "Rui Santos", email: "rui@halo.studio", role: "admin", active: "3 h ago" },
  { id: "maya", name: "Maya Lind", email: "maya@halo.studio", role: "editor", active: "Yesterday" },
  { id: "tomas", name: "Tomás Vega", email: "tomas@northwind.co", role: "viewer", active: "2 h ago" },
  { id: "ada", name: "ada@marlowlabs.com", email: "ada@marlowlabs.com", role: "editor", invited: true, active: "Invited yesterday" },
];

export const SEATS = 8;

export const ROLES: { value: Exclude<Role, "owner">; label: string; may: string }[] = [
  { value: "admin", label: "Admin", may: "manage people, billing and every project" },
  { value: "editor", label: "Editor", may: "change pages and publish" },
  { value: "viewer", label: "Viewer", may: "open projects and leave comments" },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const check = (v: string) => (EMAIL.test(v) ? true : `${v} is not a full address.`);
/** "One person", "Four people": the number in words, and the noun that goes with it. */
export const count = (n: number, one: string, many = `${one}s`) => `${sentence(inWords(n))} ${n === 1 ? one : many}`;

/* ----------------------------------------------------------------- the invite dialog */

export function InviteDialog({ seatsLeft, onInvite, large = false }: { seatsLeft: number; onInvite: (emails: string[], role: Role) => void; large?: boolean }) {
  /* The footer's Send invites submits the form by its id, so the id is this dialog's own. */
  const formId = useId();
  const errorId = `${formId}-error`;
  const emailsId = `${formId}-emails`;
  const [open, setOpen] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState<Exclude<Role, "owner">>("editor");
  const [error, setError] = useState<string | null>(null);
  /* Matte shows who is about to come: a face for each address, and one that changes as you type the next. */
  const [typed, setTyped] = useState("");
  const Faces = byWorld<ComponentType<{ emails: string[]; typed: string }> | null>(useMaterial(), { press: null, matte: InviteFaces });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!emails.length) return setError("Add at least one address.");
    /* The field already says what is wrong with an address, so go back to it rather than say it twice. */
    if (emails.some((v) => check(v) !== true)) return document.getElementById(emailsId)?.focus();
    if (emails.length > seatsLeft) return setError(`There ${seatsLeft === 1 ? "is one seat" : `are ${inWords(seatsLeft)} seats`} left. Remove an address, or add seats first.`);
    onInvite(emails, role);
    setOpen(false);
  };

  const changeOpen = (o: boolean) => {
        if (o) {
          setEmails([]);
          setRole("editor");
          setError(null);
          setTyped("");
        }
        setOpen(o);
      };
  return (
    <>
      <Button onClick={() => changeOpen(true)} variant="primary" size={large ? "md" : "sm"} icon={large ? undefined : <PlusIcon />}>
        Invite
      </Button>
      <Dialog
        open={open}
        onOpenChange={changeOpen}
        title="Invite people"
        actions={<>
            <Button onClick={() => changeOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form={formId}>
              Send invites
            </Button>
          </>}
      >
        Each one gets an email with a link that joins the studio.
        <form id={formId} noValidate onSubmit={submit} className="grid gap-6">
          <div className="grid gap-1" onInput={(e) => e.target instanceof HTMLInputElement && setTyped(e.target.value)}>
            {Faces && <Faces emails={emails} typed={typed} />}
            <TokenInput
              id={emailsId}
              label="Email addresses"
              value={emails}
              onValueChange={(next) => {
                setEmails(next);
                setTyped("");
                /* Gone once the list is one that would send. */
                if (error && next.length && next.length <= seatsLeft) setError(null);
              }}
              validate={check}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
            />
            {error && (
              /* status-ok: a field's validation note */
              <p id={errorId} role="alert" className="flex items-center gap-2 text-small text-danger">
                <FieldErrorWords mark>{error}</FieldErrorWords>
              </p>
            )}
          </div>
          <div className="grid gap-2">
            <div className="grid gap-2">
              <span aria-hidden="true" className="text-small text-fg-muted">Role</span>
              <Segmented className="w-full" label="Role" name={`${formId}-role`} value={role} onValueChange={setRole} options={ROLES} />
            </div>
            <p className="text-small text-fg-subtle">{((r) => `${r.label}s ${r.may}.`)(ROLES.find((r) => r.value === role)!)}</p>
          </div>
        </form>
      </Dialog>
    </>
  );
}

/* ----------------------------------------------------------------- the studio */

/** The members and what can be done to them. Your requests go here. */
export function useTeam() {
  const [members, setMembers] = useState(MEMBERS);

  const setRole = (id: string, role: Role) => setMembers((all) => all.map((m) => (m.id === id ? { ...m, role } : m)));

  const remove = (member: Member) => {
    const at = members.indexOf(member);
    setMembers((all) => all.filter((m) => m.id !== member.id));
    toast({
      mark: "done",
      message: member.invited ? `Invite to ${member.email} cancelled` : `${member.name} removed`,
      /* Someone invited again since is in the list already, so is not added twice. */
      action: { label: "Undo", keys: "⌘Z", onClick: () => setMembers((all) => (all.some((m) => m.email === member.email) ? all : [...all.slice(0, at), member, ...all.slice(at)])) },
    });
  };

  const invite = (emails: string[], role: Role) => {
    const known = new Set(members.map((m) => m.email));
    const fresh = emails.filter((e) => !known.has(e));
    setMembers((all) => [...all, ...fresh.map((email) => ({ id: email, name: email, email, role, invited: true, active: "Invited just now" }))]);
    toast({ mark: "done", message: fresh.length === 1 ? `Invite sent to ${fresh[0]}` : `${count(fresh.length, "invite")} sent` });
  };

  return { members, setRole, remove, invite };
}

/* ----------------------------------------------------------------- the screen */

/** The seats: one meter, or under Rack a tile for each person and an empty place for each seat left. */
function SeatsMeter({ members, seats }: { members: Member[]; seats: number }) {
  return <Meter label="Seats" value={members.length} max={seats} valueText={`${members.length} of ${seats}`} steps={seats} className="max-w-sm" />;
}

function TeamTable() {
  const { members, setRole, remove, invite } = useTeam();
  const people = members.filter((m) => !m.invited).length;
  const invites = members.length - people;
  const Seats = byWorld(useMaterial(), { press: SeatsMeter, rack: SeatsRackBody });

  return (
    <div className="@container grid w-full grid-cols-1 gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <Heading level={1} className="text-h1 text-fg in-[[data-material=device],[data-material=rack]]:text-figure in-[[data-material=device],[data-material=rack]]:leading-tight">Team</Heading>
          <p className="text-body text-fg-muted">
            {count(people, "person", "people")}
            {invites ? ` and ${count(invites, "open invite").toLowerCase()}` : ""}.
          </p>
        </div>
        <InviteDialog seatsLeft={SEATS - members.length} onInvite={invite} />
      </header>

      <Seats members={members} seats={SEATS} />

      <Table aria-label="Team members"
    columns={[
      { id: "person", label: "Person", cell: (m) => (
<span className="flex max-w-40 items-center gap-3">
                  <Avatar name={m.name} size="sm" aria-hidden />
                  <span className="grid min-w-0">
                    <span title={m.invited ? m.email : m.name} className="truncate">{m.invited ? m.email : m.name}</span>
                    {!m.invited && <span title={m.email} className="truncate text-small text-fg-subtle">{m.email}</span>}
                  </span>
                </span>
      ) },
      { id: "role", label: "Role", cell: (m) => m.role === "owner" ? (
                  <span className="text-small text-fg-muted">Owner</span>
                ) : (
                  /* Device keeps two step keys beside the word, so its picker is wider. */
                  <div className="w-28 in-[[data-material=device]]:w-44">
                    <Select aria-label={`Role for ${m.name}`} value={m.role} onValueChange={(v) => setRole(m.id, v as Role)} options={ROLES} />
                  </div>
                ) },
      { id: "last-active", label: "Last active", numeric: true, cell: (m) => m.active },
      { id: "actions", label: "Actions", numeric: true, cell: (m) => m.role !== "owner" && (
                  <Menu
                    aria-label={`Actions for ${m.name}`}
                    trigger={
                      <Button icon={<MoreIcon />} variant="ghost" size="sm" aria-label={`Actions for ${m.name}`} />
                    }
                  >
                    {m.invited && (
                      <>
                        <MenuItem onSelect={() => toast({ mark: "done", message: `Invite sent again to ${m.email}` })}>Resend invite</MenuItem>
                        <MenuSeparator />
                      </>
                    )}
                    <MenuItem danger onSelect={() => remove(m)}>
                      {m.invited ? "Cancel invite" : "Remove from team"}
                    </MenuItem>
                  </Menu>
                ) },
    ]}
    rows={members.map((m) => ({ ...m, id: m.id }))}
  />
    </div>
  );
}

/** The studio's people: the table, or under Matte the rows. */
export function Team() {
  const Body = byWorld(useMaterial(), { press: TeamTable, matte: TeamMatteBody });
  return <Body />;
}
