import { Settings } from "@/blocks/settings";
import { Toaster } from "@/components/toast";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "settings",
  title: "Settings",
  lede: "An account's settings, as one page.",
  ledeByWorld: { flat: "Each setting's name, on rows with switches." },
  order: 30.7,
  group: "Blocks",
  verbs: ["type", "select", "drag", "press"],
  summary:
    "An account's settings as one screen: the profile, what we email you about and how the app looks, then Save and Cancel, and deleting the studio apart behind a slide to confirm. A failed save puts a summary on top that takes focus, and a good one ends in a toast, the view's one expressive moment. Save is the one accent fill.",
  summaryByWorld: {
    flat: "An account's settings as rows, with no title and no boxes: grey section labels over rows whose names are the loud thing, switches at the row's end, and Change and Delete that wait for the pointer or focus. Change opens a dialog with one field; Delete asks first and says what it removes.",
  },
  tiers: ["instant", "expressive"],
  block: "settings",
};

function DesktopDemo() {
  return (
    <AppFrame label="Settings, desktop">
      <Settings />
    </AppFrame>
  );
}

function PhoneDemo() {
  return (
    <AppFrame label="Settings, phone" phone>
      <Settings />
    </AppFrame>
  );
}

const DESKTOP_CAPTION =
  "From 1024 up each section's title takes the left third and its fields the rest; in this frame they stack. Clear the name and press Save: the summary on top takes focus, its links move to the fields, and each error clears as you fix it. A good save shows the button's loading state, then the toast. Cancel puts back every saved value. Deleting the studio is apart from the form and is never saved with it: slide the thumb to the end, or press it and confirm with the keys.";
const PHONE_CAPTION =
  "One column. The fields and the controls grow to 44px for a finger, Save and Cancel go full width with Save on top, and the slide to confirm spans the column.";

export default function SettingsPage() {
  return (
    <Page meta={meta}>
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
              demo: <Settings />,
              title: "Rows",
              code: "Settings",
              caption:
                "The name of each setting is the loud thing; sections are grey labels and nothing is boxed. A switch takes effect at once. Rest the pointer on Name or Email, or tab to it, and Change appears; it opens a dialog with one field, and Esc cancels. Delete asks before it removes anything and can be undone.",
            },
            matte: { demo: <DesktopDemo />, caption: DESKTOP_CAPTION },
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
            matte: { demo: <PhoneDemo />, caption: PHONE_CAPTION },
          }}
        >
          <PhoneDemo />
        </Stage>
      </Toaster>
    </Page>
  );
}
