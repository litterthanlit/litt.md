import { TeamRoster, type RosterMember } from "@/components/team-roster";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "team-roster",
  title: "Team roster",
  lede: "A frameless Device user and agent seat directory with filter tabs, a concentric role selector well, invite/revoke keys, and smoked-LCD seat readout.",
  order: 0.87,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press"],
  summary:
    "Inspect humans, automated agent seats, and pending invites on a clean frameless directory parted by 1px hairlines. Inline filter tabs narrow the cobalt-selected roster while a recessed 3-way hardware well switches the selected member between Viewer, Member, and Admin beside + Invite, Revoke with one-step Undo, and a smoked-LCD seat counter. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Filter tabs sit inline with the title over a single-tab-stop listbox with zero dead space between rows. Orange lamps mark strictly pending invites and red lamps mark active agent seats; the 3-way role well nests 4px inside an 8px aluminium tray for concentric corners at every scale.",
};

export const docs: PageDocs = {
  components: ["team-roster"],
  exports: ["TeamRoster"],
  usage: `import { TeamRoster } from "@/components/team-roster";

// Needs data-material="device" on <html>.
<TeamRoster title="Team & seats" seatLimit={10} />`,
  use: [
    "Managing workspace members, agent seats, pending invites, and role assignments under Device.",
    "Auditing seat capacity and revoking access with immediate one-step Undo recovery.",
  ],
  skip: [
    "Switching the currently signed-in account or workspace—use OperatorSwitcher.",
    "Configuring tool-level MCP permissions for an agent—use ToolRack.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Moves the cobalt selection bar through visible roster members."],
    [["Home", "End"], "Jumps to the first or last visible seat."],
    [["Tab"], "Moves between filter tabs, the roster list, the 3-way role well, and Invite/Revoke keys."],
  ],
  a11y: [
    "Filter controls expose tablist semantics while the roster stays a single Tab stop via aria-activedescendant.",
    "Seat category and role are always printed in words beside the recessed lamp.",
    "Role updates, invites, revokes, and Undo restores announce once in a polite status region.",
  ],
};

const TIGHT_SEATS: RosterMember[] = [
  { id: "t1", initials: "NK", name: "Nick", handle: "nick@litt.design", kind: "human", role: "admin" },
  { id: "t2", initials: "MY", name: "Maya Chen", handle: "maya@litt.design", kind: "human", role: "admin" },
  { id: "t3", initials: "RB", name: "Release Bot", handle: "bot:release", kind: "agent", role: "member" },
  { id: "t4", initials: "VA", name: "Verifier Agent", handle: "bot:verify", kind: "agent", role: "viewer" },
  { id: "t5", initials: "SR", name: "Sam Rivera", handle: "sam@litt.design", kind: "invited", role: "member" },
];

function TeamRosterDemo() {
  return <TeamRoster title="Team & seats" seatLimit={10} />;
}

function NearCapRosterDemo() {
  return <TeamRoster title="Core studio" seatLimit={5} members={TIGHT_SEATS} />;
}

export default function TeamRosterPage() {
  return (
    <Page meta={meta} docs={docs} tile={<TeamRosterDemo />}>
      <Stage
        title="Workspace users & agent seats"
        tier="instant"
        size="lg"
        code="TeamRosterDemo"
        caption="Filter by Humans, Agents, or Invited, assign Viewer / Member / Admin in the recessed role well, or press + Invite and Revoke with Undo."
      >
        <TeamRosterDemo />
      </Stage>

      <Stage
        title="Full seat allocation"
        tier="instant"
        size="lg"
        code="NearCapRosterDemo"
        caption="When licensed seats reach capacity, the smoked-LCD readout tracks 5 / 5 SEATS and + Invite latches disabled until a seat is revoked."
      >
        <NearCapRosterDemo />
      </Stage>

      <TryIt
        of="TeamRoster"
        component={TeamRoster}
        props={{ title: "Team & seats", seatLimit: 10 }}
        controls={["title", { name: "seatLimit", type: "number", min: 5, max: 20, step: 1 }]}
      />
    </Page>
  );
}
