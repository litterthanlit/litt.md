import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Toaster, useToast } from "@/components/toast";
import { DeviceProvider } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "toast",
  title: "Toast",
  lede: "What happened, in one line, from the corner.",
  order: 5.09, group: "Overlays",
  verbs: ["press", "watch"],
  summary:
    "A toast says what happened in one line, with Undo and its key when there is one. It arrives from just below the corner and leaves sideways by the same small distance. Older ones stack behind the newest and open into a list when you hover or tab into them. An error is the one that stays until you act on it. There is no title, no close button and no timer bar. On a phone a swipe sends it off sideways.",
  summaryByWorld: {
    device: "A toast says what happened in one line, with Undo and its key when there is one. It comes up out of a slot in the corner and goes back into it. Older ones stack behind the newest and open into a list when you hover or tab into them. An error is the one that stays until you act on it. There is no title and no close button. The thin line along a toast with an action is the time left to use it, and it stops while you hover. On a phone a swipe sends it off sideways.",
  },
  fun: "Fire a toast, then throw it away with the mouse; let one go short and it springs home.",
  tiers: ["instant", "responsive", "expressive"],
};

export const docs: PageDocs = {
  components: ["toast"],
  exports: ["Toaster", "toast", "useToast"],
  usage: `import { Button } from "@/components/button";
import { Toaster, toast } from "@/components/toast";

// Mount one Toaster around the part of the app that fires toasts, then call toast() from anywhere.
<Toaster>
  <Button onClick={() => toast({ mark: "done", message: "Settings saved" })}>Save settings</Button>
  {/* One small action, such as Undo. "keys" shows the key and presses the action from the keyboard. */}
  <Button onClick={() => toast({ mark: "done", message: "Removed Open water", action: { label: "Undo", keys: "⌘Z", onClick: () => toast({ message: "Restored Open water" }) } })}>
    Remove
  </Button>
</Toaster>

// toast.error stays until you act on it or press Esc. Inside the Toaster, useToast adds dismiss and dismissAll.`,
  use: [
    "Something just happened and needs no answer: saved, copied, exported, deployed.",
    "A change the person can take back. Give it an Undo action with its key, ⌘Z.",
    "Several results in a row. They stack with the newest in front, and open into a list on hover or focus. On touch, tap the stack to open it.",
    "Something failed and the person has to answer it: toast.error stays, with the action that puts it right, such as Try again.",
    "A message from outside a component, such as an API client. Call toast() without the hook.",
  ],
  skip: [
    "The person must choose before going on. Use Dialog.",
    "The message is about one field. Show it under the field, as Field does with error, because a toast leaves and the field stays wrong.",
    "The message must stay on the page, like an empty state or a running status. Put it in the page, because a toast leaves after about five seconds. The exception is toast.error, which stays until it is answered.",
    "A hint for a button or an icon. Use Tooltip.",
    "A long message. It wraps to two lines and then cuts. Say more in the page and link to it.",
  ],
  keyboard: [
    [["F8"], "Moves focus to the newest toast, so the keyboard can reach its action."],
    [["⌘Z"], "Presses an action that names this key, such as Undo, while its toast is up. It never fires from inside a text field."],
    [["Tab", "Shift+Tab"], "Moves between the actions in the toasts. Focus from the keyboard opens the stack into a list and pauses the timers."],
    [["Esc"], "Dismisses the toast that has focus, an error too. Focus moves to the next toast, or back to where it was."],
    [["Enter", "Space"], "Presses the focused action."],
  ],
  a11y: [
    "The Toaster keeps a hidden live region inside the region labelled Notifications (F8), empty until a toast appears, and then writes the message into it: role=\"status\", polite. A region that arrives with its words already in it is often missed by VoiceOver and by NVDA with Firefox. The same toast twice is read twice.",
    "A toast does not take focus when it appears, so a keyboard user reaches it with F8. Never make a toast action the only way to do something, because the toast goes away.",
    "An error has no timer and stays until it is answered. A card that stays is named Error, and the live region says \"Error.\" before its message, in the same polite voice as every other toast: an assertive region talks over what the person is doing, and an error that stays does not need to, because it is still there when they reach it with F8. With no action it shows a Dismiss button, so a mouse can close it.",
    "A toast with mark \"needs-you\" is named Needs you, and the live region says \"Needs you.\" before its message, unless the message says so itself.",
    "The timer pauses while the pointer is over the stack, while focus is inside it, and while the tab is hidden. A toast with an action waits longer, so there is time to reach it.",
    "Toasts beyond the third are inert, so Tab skips them and screen readers do not read them. They return as space frees up.",
    "Your action's label is its name, so make it a verb: View, Undo. Esc dismisses the focused toast.",
    "A Dialog hides and disables everything outside it, toasts included. A toast fired while a dialog is open cannot be clicked or heard until the dialog closes, so fire it from the close step.",
    "On touch there is no hover, so tapping the stack pins it open, and tapping elsewhere closes it again. The front toast can be swiped sideways: it follows the finger, leaves if it went far enough or fast enough, and goes back if not. A finger resting on a toast holds its timer.",
    "On phones the stack spans the page gutters, a step above the bottom edge or the safe area, and a toast that times out drops down instead of going sideways. From the small breakpoint up it sits at the bottom right.",
    "Under reduced motion toasts appear and leave at once, with no travel. A swipe still follows the finger, and letting go is instant.",
  ],
};

function Launcher({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-3">{children}</div>
      {note != null && (
        <p role="status" className="min-h-5 text-center text-small text-fg-subtle">
          {note}
        </p>
      )}
    </div>
  );
}

function SavedDemo() {
  const { toast } = useToast(); // needs a <Toaster> above it
  return (
    <Launcher>
      <Button onClick={() => toast({ mark: "done", message: "Settings saved" })}>Save changes</Button>
    </Launcher>
  );
}

function UndoDemo() {
  const { toast } = useToast(); // needs a <Toaster> above it
  const [note, setNote] = useState<string | null>(null);
  return (
    <Launcher note={note}>
      <Button
        onClick={() => {
          setNote(null);
          toast({ mark: "done", message: "Removed Open water", action: { label: "Undo", keys: "⌘Z", onClick: () => setNote("Open water is back.") } });
        }}
      >
        Remove Open water
      </Button>
    </Launcher>
  );
}

const BURST = [
  { mark: "done", message: "Images optimised" },
  { mark: "done", message: "Pages exported" },
  { mark: "working", message: "Build queued" },
] as const;

function ErrorDemo() {
  const { toast } = useToast(); // needs a <Toaster> above it
  const [note, setNote] = useState<string | null>(null);
  return (
    <Launcher note={note ?? "It stays until you press Try again, press Esc or swipe it away."}>
      <Button
        onClick={() => {
          setNote(null);
          toast.error({ message: "Couldn't add Open water", action: { label: "Try again", onClick: () => setNote("Added on the second try.") } });
        }}
      >
        Add Open water
      </Button>
    </Launcher>
  );
}

function BurstDemo({
  note = "Hover or tap the stack, or press F8 and Tab through it.",
}: {
  /** The hint under the buttons. */
  note?: ReactNode;
}) {
  const { toast, dismissAll } = useToast(); // needs a <Toaster> above it
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const fire = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = BURST.map((next, i) => window.setTimeout(() => toast(next), i * 180));
  };

  return (
    <Launcher note={note}>
      <Button onClick={fire}>Fire three</Button>
      <Button variant="ghost" onClick={dismissAll}>
        Clear all
      </Button>
    </Launcher>
  );
}

/** The same burst, forced to the phone path so a desktop can preview it. A real phone needs no wrapper. */
function PhoneDemo() {
  return (
    <DeviceProvider mode="phone">
      <Toaster>
        <BurstDemo note="Drag a toast sideways to send it away, or tap the stack to pin it open." />
      </Toaster>
    </DeviceProvider>
  );
}

export default function ToastPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Toaster>
        <Stage
          title="Saved"
          tier="expressive"
          code="SavedDemo"
          caption="The toast comes up out of the slot. It dismisses itself after about five seconds."
        >
          <SavedDemo />
        </Stage>

        <Stage
          title="With Undo"
          tier="expressive"
          code="UndoDemo"
          caption="Undo carries its key. Press ⌘Z (Ctrl+Z) while the toast is up, or press the button. Using it dismisses the toast. Hover pauses the clock, and so does keyboard focus or a hidden tab."
        >
          <UndoDemo />
        </Stage>

        <Stage
          title="An error"
          tier="expressive"
          code="ErrorDemo"
          caption="toast.error has no clock: it waits for you, behind the toasts that arrive after it and in front when it is the newest. Its action puts the thing right, and with none it shows Dismiss. Esc closes it as it does any toast."
        >
          <ErrorDemo />
        </Stage>

        <Stage
          title="Burst"
          tier="expressive"
          code="BurstDemo"
          caption="Three toasts in a row. The newest sits in front, the others fall back 8px and 16px, smaller and fainter. Hover or tab in and they open into a list with gaps. That is transform only, on the responsive tier. More than three wait out of sight."
        >
          <BurstDemo />
        </Stage>
      </Toaster>

      <Stage
        title="On a phone"
        tier="expressive"
        code="PhoneDemo"
        caption="On a phone the toasts span the page and sit above the bottom edge. While a bottom sheet is open they dock at the top edge instead, so they never cover its buttons. A toast that times out drops by the travel token instead of sliding sideways. A swipe moves it with your finger, and it leaves the way you pulled if you went far enough or fast enough. A short swipe springs back. This preview forces the phone layout, so a mouse drag works too."
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
