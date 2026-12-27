import { Settings } from "@/blocks/settings";
import { Toaster } from "@/components/toast";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "settings",
  title: "Settings",
  lede: "An account's settings, as one page.",
  ledeByWorld: { flat: "Each setting's name, on rows with switches.", matte: "Settings that save as you make them." },
  order: 30.7,
  group: "Blocks",
  verbs: ["type", "select", "drag", "press"],
  summary:
    "An account's settings as one screen: the profile, what we email you about and how the app looks, then Save and Cancel, and deleting the studio apart, behind a dialog that asks for its name. A failed save lists what to fix on top and takes focus, and a good one says so in the same place. Save is the one accent fill.",
  summaryByWorld: {
    plain: "An account's settings as one screen: the profile, what we email you about and how the app looks, then Save and Cancel, and deleting the studio apart, behind a dialog that asks for its name. A failed save lists what to fix on top and takes focus, and a good one says so in the same place. Save is the one word with a check.",
    flat: "An account's settings as rows, with no title and no boxes: grey section labels over rows whose names are the loud thing, switches at the row's end, and Change and Delete that wait for the pointer or focus. Change opens a dialog with one field; Delete says what it removes and asks for the studio's name.",
    matte: "An account's settings as names and values on a white screen, with no form and no Save: each change is saved as it is made. Name and Email are typed where they stand, the two email switches and the theme stand in their own groups, and deleting the studio is a quiet line under them, behind a dialog that asks for its name.",
  },
  tiers: ["instant", "expressive"],
  block: "settings",
};

export const usage = `import { Settings } from "@/components/matter-blocks/settings";
import { Toaster } from "@/components/matter/toast";

// Mount one Toaster near the root of your app: it says when the studio is deleted.
<Toaster>
  <Settings />
</Toaster>`;

function DesktopDemo() {
  return (
    <AppFrame label="Settings, desktop" window>
      <Settings />
    </AppFrame>
  );
}

function PhoneDemo() {
  return (
    <AppFrame label="Settings, phone" phone window>
      <Settings />
    </AppFrame>
  );
}

const DESKTOP_CAPTION =
  "One column, each section a heading under a hairline. Clear the name and press Save: the list on top says one thing to fix and takes focus, its link moves to the field, and the field says it too. Fix it and save: the button shows its loading state, then the words say it is saved. Cancel puts back every saved value. Deleting the studio is apart from the form and is never saved with it: press Delete studio and type the studio's name, and the red key lights.";
const PHONE_CAPTION =
  "One column. The fields and the controls grow to 44px for a finger, Save and Cancel go full width with Save on top, and Delete studio sits at the start of its section.";

export default function SettingsPage() {
  return (
    <Page meta={meta} usage={usage}>
      <Toaster>
        <Stage
          title="Desktop"
          tier="expressive"
          size="lg"
          align="start"
          code="DesktopDemo"
          caption={DESKTOP_CAPTION}
          byWorld={{
            flat: {
              demo: <DesktopDemo />,
              title: "Rows",
              caption:
                "The name of each setting is the loud thing; sections are grey labels and nothing is boxed. A switch takes effect at once. Rest the pointer on Name or Email, or tab to it, and Change appears; it opens a dialog with one field, and Esc cancels. Delete says what goes and waits for the studio's name, because it cannot be undone.",
            },
            matte: {
              demo: <DesktopDemo />,
              caption:
                "Press your name or email and type where it stands. Enter saves, Escape puts the old value back, and leaving the field saves it if it is valid; an address that is not one stays, and says why. The role, the switches and the theme save at once, and Saved shows beside the title for a moment. Delete Halo Studio opens the dialog, and the red key waits for the studio's name.",
            },
          }}
        >
          <DesktopDemo />
        </Stage>

        <Stage
          title="On a phone"
          tier="instant"
          size="lg"
          align="start"
          code="PhoneDemo"
          caption={PHONE_CAPTION}
          byWorld={{
            flat: {
              demo: <PhoneDemo />,
              caption: "One column. Change and Delete stay visible, because a finger has no hover, and the rows keep their 44px height.",
            },
            matte: { demo: <PhoneDemo />, caption: "The same three groups. Name and Email are typed where they stand, and every row keeps a 44px target." },
          }}
        >
          <PhoneDemo />
        </Stage>
      </Toaster>
    </Page>
  );
}
