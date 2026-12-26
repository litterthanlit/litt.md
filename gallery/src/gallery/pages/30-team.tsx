import { Team } from "@/blocks/team";
import { Toaster } from "@/components/toast";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "team",
  title: "Team",
  lede: "Who is in the studio, and what each can do.",
  ledeByWorld: { matte: "Who is here, a row each." },
  order: 30.8,
  group: "Blocks",
  verbs: ["select", "open", "type", "press"],
  summary:
    "A studio's people as one screen: the head count, the seats as one meter, and a table with each person's avatar, a role you change in place, when they were last active or invited, and a menu of actions. Invite opens a dialog that takes several addresses at once, and a removal is undone from its toast. Invite is the one accent fill.",
  summaryByWorld: {
    plain: "A studio's people as one screen: the head count, the seats as one meter, and a table with each person's avatar, a role you change in place, when they were last active or invited, and a menu of actions. Invite opens a dialog that takes several addresses at once, and a removal is undone from its toast. Invite is the one word underlined in full ink.",
    matte: "A studio's people as one quiet page: the count of people in words over the seats left, a row for each person that opens in place to their role, what it lets them do, their address and Remove, and the open invites as rows under it. Invite is the one accent button.",
  },
  tiers: ["instant", "responsive", "expressive"],
  block: "team",
};

export const usage = `import { Team } from "@/components/matter-blocks/team";
import { Toaster } from "@/components/matter/toast";

// Mount one Toaster near the root of your app: removing someone is undone from it.
<Toaster>
  <Team />
</Toaster>`;

function DesktopDemo() {
  return (
    <AppFrame label="Team, desktop" window>
      <Team />
    </AppFrame>
  );
}

function PhoneDemo() {
  return (
    <AppFrame label="Team, phone" phone window>
      <Team />
    </AppFrame>
  );
}

export default function TeamPage() {
  return (
    <Page meta={meta} usage={usage}>
      <Toaster>
        <Stage
          title="Desktop"
          tier="expressive"
          size="lg"
          align="start"
          code="DesktopDemo"
          byWorld={{
            matte: {
              demo: <DesktopDemo />,
              caption:
                "Press a person's row and it opens where it is: Admin, Editor or Viewer, one sentence on what that lets them do, their address and Remove. Escape closes it, and the owner's row does not open. The toast's Undo puts a removed person back in the same place. Send again says Sent; press an invite's address to cancel it. Invite opens the dialog: type addresses and press Enter after each.",
            },
          }}
          caption="Change a role from its row; the owner's is fixed, so it is words, not a picker. The menu at the end of a row removes someone or cancels an invite, and the toast's Undo puts them back in the same place. Invite opens the dialog, the view's expressive moment: type addresses and press Enter after each, and an address that is not one is refused in the field. More addresses than seats left is an error, said in words. The meter counts invites as seats, because an accepted invite takes one."
        >
          <DesktopDemo />
        </Stage>

        <Stage
          title="On a phone"
          tier="instant"
          size="lg"
          align="start"
          code="PhoneDemo"
          byWorld={{
            matte: {
              demo: <PhoneDemo />,
              caption: "The same rows, with 44px targets. A tap opens a row, and the invite dialog is the bottom sheet that drags down to close.",
            },
          }}
          caption="The table scrolls sideways inside its own box, with the person held at the start. The role pickers and the row menus grow to 44px for a finger, and the invite dialog becomes the bottom sheet that drags down to close."
        >
          <PhoneDemo />
        </Stage>
      </Toaster>
    </Page>
  );
}
