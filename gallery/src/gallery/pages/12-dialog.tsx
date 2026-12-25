import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Dialog, DialogDrawer } from "@/components/dialog";
import { SettingsIcon } from "@/components/icons";
import { TextField } from "@/components/input";
import { Segmented } from "@/components/segmented";
import { DeviceProvider, useMotionDial } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "dialog",
  title: "Dialog",
  lede: "The view's one expressive moment.",
  order: 5.07, group: "Overlays",
  verbs: ["open"],
  summary:
    "The one expressive moment. The panel is placed, not thrown: it rises by the travel token's distance, settles from 0.98 and may bounce slightly. Exits are quicker and never bounce. On a phone it is a bottom sheet you can drag away.",
  tiers: ["instant", "expressive"],
  mechanism:
    "The hand presses a button and the panel answers. This is the view's one expressive moment, and each world's body opens it in its own way, within the world's bounce. The scrim only fades, on the instant tier. Closing takes 0.75 of the time and never bounces. Focus goes in and returns to the button. Under reduced motion the panel appears and leaves at once.",
};

export const docs: PageDocs = {
  components: ["dialog", "input", "segmented"],
  exports: ["Dialog", "DialogDrawer", "DialogSheet", "TextField", "Segmented"],
  usage: `import { useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { TextField } from "@/components/input";

const [open, setOpen] = useState(false);

// A delete that can't be undone asks for the thing's name. typed is state; empty it as the dialog opens.
const ready = typed.trim().toLowerCase() === "checkout-service";

<Button variant="danger" onClick={() => setOpen(true)}>Delete checkout-service</Button>

<Dialog
  open={open}
  onOpenChange={setOpen}
  title="Delete checkout-service?"
  actions={
    <>
      <Button onClick={() => setOpen(false)}>Cancel</Button>
      <Button variant="danger" type="submit" form="delete-form" disabled={!ready} aria-describedby={ready ? undefined : "delete-name-label"}>
        Delete service
      </Button>
    </>
  }
>
  This removes 3 deploys and their logs. You can't undo it.
  <form id="delete-form" onSubmit={(e) => { e.preventDefault(); if (ready) { remove(); setOpen(false); } }}>
    <TextField id="delete-name" label="Type checkout-service to delete it" data-autofocus="" autoComplete="off" autoCapitalize="none" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} />
  </form>
</Dialog>

// A form is the body as it is. Link the submit to it with form="…", because the actions sit outside the form.
<Dialog open={open} onOpenChange={setOpen} title="Rename project" actions={<Button variant="primary" type="submit" form="rename-form">Save name</Button>}>
  <form id="rename-form" onSubmit={save}>
    <TextField label="Project name" value={name} onChange={(e) => setName(e.target.value)} />
  </form>
</Dialog>

// From the right edge, for a settings sheet: DialogDrawer takes the same five props.
// On a phone (a screen narrower than 640px) both are the bottom sheet.`,
  use: [
    "A decision or a short task needs the person's full attention before anything else: confirm a publish, invite someone, rename a project.",
    "A deletion that cannot be undone. Open it from a danger Button, a block with red words, and make the confirm a danger Button too: among the actions it is the one red fill. Keep it disabled until the person types the thing's name, ignoring case and outer spaces, so it lies flat until then.",
    "A short form that is the whole task. Put the buttons in actions and link the submit to the form with form=\"…\", because the actions sit outside the form.",
    "Settings for the thing on the page. Use DialogDrawer for a sheet from the right edge: the actions stay pinned while the body scrolls.",
    "A phone, with no change from you. Below 640px the dialog becomes a bottom sheet that can be dragged away, and DialogDrawer becomes the same sheet.",
  ],
  skip: [
    "A small deletion that can be undone. Do it at once and offer Undo in a toast, with no question.",
    "The message needs no answer, like \"Saved\". Use Toast, because a dialog blocks the whole page.",
    "A short list of actions on one control. Use Menu.",
    "A hint for a button or an icon. Use Tooltip.",
    "The content is long or has several steps. Give it its own page, because the panel is at most 480px wide and its body scrolls.",
    "You want a dialog on top of a dialog. Change the first one's content instead, because one overlay never sits on another.",
    "The sheet would need two heights, such as half and full. A phone sheet has one height: its content, up to the screen less a margin.",
  ],
  keyboard: [
    [["Tab"], "Moves to the next control inside the dialog. After the last one it wraps to the first, because focus is trapped."],
    [["Shift+Tab"], "Moves to the previous control, and wraps the same way."],
    [["Esc"], "Closes the dialog and returns focus to the button that opened it."],
    [["Enter", "Space"], "Activates the focused button. Enter in a field submits its form."],
    [["Arrow keys"], "In a Segmented, move to the previous or next option and select it."],
  ],
  a11y: [
    "Radix Dialog does the hard parts: role=\"dialog\", the focus trap and Esc. While the dialog is open the rest of the page is hidden from screen readers, cannot be clicked and cannot scroll. That includes a Toast, so fire it when the dialog closes, not while it is open. If one fires anyway on a phone, it docks at the top edge, so it never covers the sheet's buttons.",
    "The title is required, because it names the dialog, and it asks a question. A string body is linked as the dialog's description. Make the buttons say what happens: Publish, not OK.",
    "A key that waits for a typed name is disabled, so Tab skips it. The field's label says what to type, and the key is described by that label, so a screen reader that reaches it says why.",
    "With a mouse or keyboard, focus lands on the control marked data-autofocus, else the first control in the body, else the first one in the actions. On a touch screen it lands on the panel instead, so the keyboard does not open while the sheet is still moving. Mark a field with data-autofocus when typing is the point.",
    "Closing returns focus to what had it when the dialog opened, usually the button that opened it. If that element is gone, such as a menu item, move focus yourself.",
    "There is no close X. Esc and a click outside both cancel, and a Cancel among the actions closes it by calling onOpenChange(false), so touch users keep a visible way out.",
    "On a phone the sheet sits above the on-screen keyboard: it follows the visible screen, so the keyboard never covers the actions or the field being typed in.",
    "On a phone the sheet can be dragged down to close it. Every drag has a way that does the same thing: Cancel, Esc and a tap on the dimmed page all close it too. The grabber at the top is decoration and is hidden from screen readers.",
    "A drag never starts in a text field, a slider, a region marked data-no-drag, or a body that is scrolled away from its top. Mark your own scrubber or canvas with data-no-drag.",
    "TextField uses a real label, links the hint and the error with aria-describedby, and sets aria-invalid on an error. The error is not announced by itself, so after a failed submit, move focus to the field. Inputs are 16px on touch, so iOS does not zoom.",
    "Under reduced motion the dialog appears and leaves at once, with no travel. A dragged sheet still follows the finger, and letting go is instant.",
  ],
};

/** A trigger with a quiet status line under it, so each stage shows what the dialog did. */
function Launcher({ children, status }: { children: ReactNode; status: string | null }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] justify-items-center gap-4">
      {children}
      <p role="status" className={status ? "text-small text-fg-subtle" : "sr-only"}>
        {status}
      </p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3 last:border-b-0 last:pb-0">
      <dt className="text-small text-fg-subtle">{label}</dt>
      <dd className="text-small text-fg">{children}</dd>
    </div>
  );
}

function PublishDemo() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => {
      setBusy(false);
      setOpen(false);
      setStatus("Published v3. Home, Work and Journal are live.");
    }, 1400);
    return () => clearTimeout(t);
  }, [busy]);

  const changeOpen = (o: boolean) => !busy && setOpen(o);
  return (
    <Launcher status={status}>
      <Button className="h-auto min-h-control-md max-w-full whitespace-normal py-2" onClick={() => changeOpen(true)}>Publish matterui.dev v3</Button>
      <Dialog
        open={open}
        onOpenChange={changeOpen}
        title="Publish matterui.dev v3?"
        actions={<>
            <Button onClick={() => changeOpen(false)} disabled={busy}>Cancel</Button>
            <Button variant="primary" pending={busy} onClick={() => setBusy(true)} data-autofocus>
              Publish
            </Button>
          </>}
      >
        Home, Work and Journal go live on matterui.dev. You can roll back from the history.
        <dl className="grid gap-3">
          <Row label="Pages changed">3</Row>
          <Row label="Build size">
            <span className="tabular-nums text-caption font-normal">418 kB</span>
          </Row>
          <Row label="Domain">
            <span className="text-caption font-normal">matterui.dev</span>
          </Row>
        </dl>
      </Dialog>
    </Launcher>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function InviteDemo() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"viewer" | "editor">("viewer");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setError("Enter a full address, like nina@halo.studio.");
      e.currentTarget.querySelector("input")?.focus(); // the field reads its error out (aria-describedby)
      return;
    }
    setOpen(false);
    setStatus(`Invite sent to ${email.trim()} as ${role}.`);
  };

  const change2Open = (o: boolean) => {
          if (o) {
            setEmail("");
            setRole("viewer");
            setError(null);
          }
          setOpen(o);
        };
  return (
    <Launcher status={status}>
      <Button onClick={() => change2Open(true)}>Invite a collaborator</Button>
      <Dialog
        open={open}
        onOpenChange={change2Open}
        title="Invite a collaborator"
        actions={<>
            <Button onClick={() => change2Open(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="invite-form">
              Send invite
            </Button>
          </>}
      >
        They get an email with a link to matterui.dev.
        <form id="invite-form" onSubmit={submit} noValidate className="grid gap-6">
          <TextField
            label="Email address"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="name@studio.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error && EMAIL.test(e.target.value.trim())) setError(null);
            }}
            error={error}
          />
          <div className="grid gap-2">
            <div className="grid gap-2">
              <span aria-hidden="true" className="text-small text-fg-muted">Role</span>
              <Segmented
                className="w-full"
                label="Role"
                name="invite-role"
                value={role}
                onValueChange={setRole}
                options={[
                  { value: "viewer", label: "Viewer" },
                  { value: "editor", label: "Editor" },
                ]}
              />
            </div>
            <p className="text-small text-fg-subtle">
              {role === "viewer" ? "Viewers can open the project and leave comments." : "Editors can change pages and publish."}
            </p>
          </div>
        </form>
      </Dialog>
    </Launcher>
  );
}

const SLUG = "halo-site";

function DeleteDemo() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const ready = typed.trim().toLowerCase() === SLUG;

  const change3Open = (o: boolean) => {
          if (o) setTyped("");
          setOpen(o);
        };
  return (
    <Launcher status={status}>
      <Button onClick={() => change3Open(true)} variant="danger">Delete project</Button>
      <Dialog
        open={open}
        onOpenChange={change3Open}
        title="Delete Halo site?"
        actions={<>
            <Button onClick={() => change3Open(false)}>Cancel</Button>
            <Button variant="danger" type="submit" form="delete-project-form" disabled={!ready} aria-describedby={ready ? undefined : "delete-project-name-label"}>
              Delete project
            </Button>
          </>}
      >
        This permanently deletes the project, its 14 pages and 6 published versions. It cannot be undone.
        <form
          id="delete-project-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!ready) return;
            setOpen(false);
            setStatus("Halo site was deleted.");
          }}
        >
          <TextField
            id="delete-project-name"
            label={
              <>
                Type <span className="font-mono text-caption font-normal text-fg">{SLUG}</span> to delete it
              </>
            }
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            data-autofocus=""
            placeholder={SLUG}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </form>
      </Dialog>
    </Launcher>
  );
}

function SheetDemo() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("matterui.dev");
  const [visibility, setVisibility] = useState<"private" | "public">("public");
  const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
  const [status, setStatus] = useState<string | null>(null);

  return (
    <Launcher status={status}>
      <Button onClick={() => setOpen(true)} icon={<SettingsIcon />}>Project settings</Button>
      <DialogDrawer
        open={open}
        onOpenChange={setOpen}
        title="Project settings"
        actions={<>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="settings-form">
              Save changes
            </Button>
          </>}
      >
        Changes apply to every page in matterui.dev.
        <form
          id="settings-form"
          noValidate
          className="grid gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(false);
            setStatus(`Saved settings for ${name || "this project"}.`);
          }}
        >
          <TextField label="Project name" spellCheck={false} value={name} onChange={(e) => setName(e.target.value)} />
          <TextField label="Custom domain" spellCheck={false} defaultValue="matterui.dev" hint="Point a CNAME record at framer.app." />
          <div className="grid gap-2">
            <span aria-hidden="true" className="text-small text-fg-muted">Visibility</span>
            <Segmented
              className="w-full"
              label="Visibility"
              name="settings-visibility"
              value={visibility}
              onValueChange={setVisibility}
              options={[
                { value: "private", label: "Private" },
                { value: "public", label: "Public" },
              ]}
            />
          </div>
          <div className="grid gap-2">
            <span aria-hidden="true" className="text-small text-fg-muted">Default theme</span>
            <Segmented
              className="w-full"
              label="Default theme"
              name="settings-theme"
              value={theme}
              onValueChange={setTheme}
              options={[
                { value: "system", label: "System" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </div>
        </form>
      </DialogDrawer>
    </Launcher>
  );
}

/** The same settings dialog, forced to the phone path so a desktop can preview it. A real phone needs no wrapper. */
/* The study's object is the closed trigger: the panel is a portal and modal, so it cannot sit at rest inline. */
function ClosedDialog({ disabled = false }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Launcher status="Nothing published yet">
      <Button className="h-auto min-h-control-md max-w-full whitespace-normal py-2" disabled={disabled} onClick={() => setOpen(true)}>
        Publish matterui.dev v3
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Publish matterui.dev v3?"
        actions={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => setOpen(false)}>Save draft</Button>
          </>
        }
      >
        Home, Work and Journal go live on matterui.dev. You can roll back from the history.
      </Dialog>
    </Launcher>
  );
}

/* Replay: opens 300ms after it mounts and closes 1.5s later. Under reduced motion it opens at once and stays. */
function ReplayDemo() {
  const { reduced } = useMotionDial();
  const [open, setOpen] = useState(reduced);
  useEffect(() => {
    if (reduced) return;
    const opens = setTimeout(() => setOpen(true), 300);
    const closes = setTimeout(() => setOpen(false), 1800);
    return () => {
      clearTimeout(opens);
      clearTimeout(closes);
    };
  }, [reduced]);
  return (
    <Launcher status={null}>
      <Button className="h-auto min-h-control-md max-w-full whitespace-normal py-2" onClick={() => setOpen(true)}>Publish matterui.dev v3</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Publish matterui.dev v3?"
        actions={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary">Publish</Button>
          </>
        }
      >
        Home, Work and Journal go live on matterui.dev. You can roll back from the history.
      </Dialog>
    </Launcher>
  );
}

export const study: PageStudy = {
  object: <ClosedDialog />,
  parts: [
    { name: "The trigger", selector: "button" },
    { name: "The status", selector: "[role=status]" },
  ],
  states: {
    default: <ClosedDialog />,
    disabled: <ClosedDialog disabled />,
  },
  replay: {
    label: "Replay",
    caption: "Watch the panel rise out of the page, settle, and leave a little quicker. It opens 300ms after it mounts.",
    run: () => <ReplayDemo />,
  },
};

function PhoneDemo() {
  return (
    <DeviceProvider mode="phone">
      <SheetDemo />
    </DeviceProvider>
  );
}

/* ---------- Device's own (plans/024, phase 3): exporting a scene, sharing and deleting a take, settings ---------- */

function ExportSceneDemo() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => {
      setBusy(false);
      setOpen(false);
      setStatus("Exported scene A. Four takes are on card B.");
    }, 1400);
    return () => clearTimeout(t);
  }, [busy]);

  const change4Open = (o: boolean) => !busy && setOpen(o);
  return (
    <Launcher status={status}>
      <Button onClick={() => change4Open(true)}>Export scene A</Button>
      <Dialog
        open={open}
        onOpenChange={change4Open}
        title="Export scene A?"
        actions={<>
            <Button onClick={() => change4Open(false)} disabled={busy}>Cancel</Button>
            <Button variant="primary" pending={busy} onClick={() => setBusy(true)} data-autofocus>
              Export
            </Button>
          </>}
      >
        Four takes go to card B as WAV. The originals stay on card A.
        <dl className="grid gap-3">
          <Row label="Takes">4</Row>
          <Row label="Format">
            <span className="tabular-nums text-caption font-normal">48 kHz · 24 bit</span>
          </Row>
          <Row label="Size">
            <span className="tabular-nums text-caption font-normal">41.2 MB</span>
          </Row>
        </dl>
      </Dialog>
    </Launcher>
  );
}

function ShareTakeDemo() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"listener" | "editor">("listener");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setError("Enter a full address, like nina@example.com.");
      e.currentTarget.querySelector("input")?.focus();
      return;
    }
    setOpen(false);
    setStatus(`take_04.wav shared with ${email.trim()} as ${role}.`);
  };

  const change5Open = (o: boolean) => {
          if (o) {
            setEmail("");
            setRole("listener");
            setError(null);
          }
          setOpen(o);
        };
  return (
    <Launcher status={status}>
      <Button onClick={() => change5Open(true)}>Share take_04</Button>
      <Dialog
        open={open}
        onOpenChange={change5Open}
        title="Share take_04.wav"
        actions={<>
            <Button onClick={() => change5Open(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="share-take-form">
              Share
            </Button>
          </>}
      >
        They get an email with a link to the take.
        <form id="share-take-form" onSubmit={submit} noValidate className="grid gap-6">
          <TextField
            label="Email address"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error && EMAIL.test(e.target.value.trim())) setError(null);
            }}
            error={error}
          />
          <div className="grid gap-2">
            <div className="grid gap-2">
              <span aria-hidden="true" className="text-small text-fg-muted">Role</span>
              <Segmented
                className="w-full"
                label="Role"
                name="share-role"
                value={role}
                onValueChange={setRole}
                options={[
                  { value: "listener", label: "Listener" },
                  { value: "editor", label: "Editor" },
                ]}
              />
            </div>
            <p className="text-small text-fg-subtle">
              {role === "listener" ? "Listeners can play the take and leave notes on it." : "Editors can trim the take and export it."}
            </p>
          </div>
        </form>
      </Dialog>
    </Launcher>
  );
}

const TAKE_NAME = "take_04";

function DeleteTakeDemo() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const ready = typed.trim().toLowerCase() === TAKE_NAME;

  const change6Open = (o: boolean) => {
          if (o) setTyped("");
          setOpen(o);
        };
  return (
    <Launcher status={status}>
      <Button onClick={() => change6Open(true)} variant="danger">Delete take</Button>
      <Dialog
        open={open}
        onOpenChange={change6Open}
        title="Delete take_04.wav?"
        actions={<>
            <Button onClick={() => change6Open(false)}>Cancel</Button>
            <Button variant="danger" type="submit" form="delete-take-form" disabled={!ready} aria-describedby={ready ? undefined : "delete-take-name-label"}>
              Delete take
            </Button>
          </>}
      >
        This permanently deletes the take, its safety track and its 3 markers. It cannot be undone.
        <form
          id="delete-take-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!ready) return;
            setOpen(false);
            setStatus("take_04.wav was deleted.");
          }}
        >
          <TextField
            id="delete-take-name"
            label={
              <>
                Type <span className="font-mono text-caption font-normal text-fg">{TAKE_NAME}</span> to delete it
              </>
            }
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            data-autofocus=""
            placeholder={TAKE_NAME}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </form>
      </Dialog>
    </Launcher>
  );
}

function RecorderSettingsDemo() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Field recorder 2");
  const [rate, setRate] = useState<"48" | "96">("48");
  const [screen, setScreen] = useState<"system" | "light" | "dark">("system");
  const [status, setStatus] = useState<string | null>(null);

  return (
    <Launcher status={status}>
      <Button onClick={() => setOpen(true)} icon={<SettingsIcon />}>Recorder settings</Button>
      <DialogDrawer
        open={open}
        onOpenChange={setOpen}
        title="Recorder settings"
        actions={<>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="recorder-settings-form">
              Save changes
            </Button>
          </>}
      >
        Changes apply from the next take.
        <form
          id="recorder-settings-form"
          noValidate
          className="grid gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(false);
            setStatus(`Saved settings for ${name || "this recorder"}.`);
          }}
        >
          <TextField label="Recorder name" spellCheck={false} value={name} onChange={(e) => setName(e.target.value)} />
          <TextField label="Take name" spellCheck={false} defaultValue="take_" hint="Takes are named take_01, take_02 and so on." />
          <div className="grid gap-2">
            <span aria-hidden="true" className="text-small text-fg-muted">Sample rate</span>
            <Segmented
              className="w-full"
              label="Sample rate"
              name="settings-rate"
              value={rate}
              onValueChange={setRate}
              options={[
                { value: "48", label: "48 kHz" },
                { value: "96", label: "96 kHz" },
              ]}
            />
          </div>
          <div className="grid gap-2">
            <span aria-hidden="true" className="text-small text-fg-muted">Screen</span>
            <Segmented
              className="w-full"
              label="Screen"
              name="settings-screen"
              value={screen}
              onValueChange={setScreen}
              options={[
                { value: "system", label: "System" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </div>
        </form>
      </DialogDrawer>
    </Launcher>
  );
}

function PhoneSettingsDemo() {
  return (
    <DeviceProvider mode="phone">
      <RecorderSettingsDemo />
    </DeviceProvider>
  );
}

/* ---------- Flat's own (plans/024, phase 3): send this week's issue ---------- */

function SendIssueDemo() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => {
      setBusy(false);
      setOpen(false);
      setStatus("Issue 14 is on its way to 412 subscribers.");
    }, 1400);
    return () => clearTimeout(t);
  }, [busy]);

  const change7Open = (o: boolean) => !busy && setOpen(o);
  return (
    <Launcher status={status}>
      <Button onClick={() => change7Open(true)}>Send issue 14</Button>
      <Dialog
        open={open}
        onOpenChange={change7Open}
        title="Send issue 14 now?"
        actions={<>
            <Button onClick={() => change7Open(false)} disabled={busy}>Not yet</Button>
            <Button variant="primary" pending={busy} onClick={() => setBusy(true)} data-autofocus>
              Send
            </Button>
          </>}
      >
        It goes to every subscriber and onto the site under Letter. A sent letter cannot be called back.
        <dl className="grid gap-3">
          <Row label="Subscribers">412</Row>
          <Row label="Pictures">
            <span className="tabular-nums text-caption font-normal">6</span>
          </Row>
          <Row label="Reading time">
            <span className="text-caption font-normal">4 min</span>
          </Row>
        </dl>
      </Dialog>
    </Launcher>
  );
}

export default function DialogPage() {
  return (
    <Page meta={meta} docs={docs} study={study}>
      <Stage
        title="Confirm"
        tier="expressive"
        code="PublishDemo"
        caption="The panel fades in, rises by the travel token's distance and settles from 0.98 to full size on the expressive tier. The overlay only fades. Closing is quicker and never bounces. Esc, Cancel or a click outside closes it, and focus returns to the button."
        byWorld={{
          flat: {
            demo: <SendIssueDemo />,
            code: "SendIssueDemo",
            caption:
              "A small site asks before it sends the week's issue. The panel fades in, rises by the travel token's distance and settles from 0.98 to full size on the expressive tier. The overlay only fades. Closing is quicker and never bounces. Esc, Not yet or a click outside closes it, and focus returns to the button.",
          },
          device: {
            demo: <ExportSceneDemo />,
            code: "ExportSceneDemo",
            caption:
              "A recorder's app asks before it exports a scene. The panel fades in, rises by the travel token's distance and settles from 0.98 to full size on the expressive tier. The overlay only fades. Closing is quicker and never bounces. Esc, Cancel or a click outside closes it, and focus returns to the button.",
          },
        }}
      >
        <PublishDemo />
      </Stage>

      <Stage
        title="Form"
        tier="expressive"
        code="InviteDemo"
        caption="Same entrance, with focus landing in the email field. On a touch screen focus lands on the panel instead, so the keyboard does not open during the rise. Inputs are 44px tall and 16px on touch. The role is a native radio group, so arrow keys move between Viewer and Editor. Try sending an invalid address."
        byWorld={{
          device: {
            demo: <ShareTakeDemo />,
            code: "ShareTakeDemo",
            caption:
              "Same entrance, with focus landing in the email field. On a touch screen focus lands on the panel instead, so the keyboard does not open during the rise. Inputs are 44px tall and 16px on touch. The role is a native radio group, so arrow keys move between Listener and Editor. Try sharing with an invalid address.",
          },
        }}
      >
        <InviteDemo />
      </Stage>

      <Stage
        title="Destructive"
        tier="expressive"
        code="DeleteDemo"
        caption="On the page, Delete project is a block with red words. In the dialog that asks, the same danger Button is the confirm, and the actions make it the one red fill. Focus opens in the field. The key stays disabled and lies flat until you type the project slug, in any case, then it lights and Enter deletes. It has no glow: that is the primary's."
        byWorld={{
          device: {
            demo: <DeleteTakeDemo />,
            code: "DeleteTakeDemo",
            caption:
              "On the page, Delete take is a grey key with red words. In the dialog that asks, the same danger Button is the confirm, and the actions make it the one red key. Focus opens in the field. The key stays disabled and lies flat until you type the take's name, in any case, then it lights and Enter deletes.",
          },
        }}
      >
        <DeleteDemo />
      </Stage>

      <Stage
        title="Side sheet"
        tier="expressive"
        code="SheetDemo"
        caption="The sheet is 400px wide and full height, but it travels only the travel token's distance on x, never its own width. It fades in at the right edge and settles. The actions stay pinned while the body scrolls. On a phone it becomes the bottom sheet below."
        byWorld={{ device: { demo: <RecorderSettingsDemo />, code: "RecorderSettingsDemo" } }}
      >
        <SheetDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="expressive"
        code="PhoneDemo"
        caption="On a phone the dialog is a bottom sheet, and a right sheet becomes the same one. It rises from the bottom edge by its own height on the expressive tier and leaves the same way. Drag it down from the title, the grabber or the body and it follows your finger. Let go far enough, or flick it, and it leaves. Otherwise it springs back without a bounce. Cancel, Esc and a tap on the dimmed page do the same thing as the drag."
        byWorld={{ device: { demo: <PhoneSettingsDemo />, code: "PhoneSettingsDemo" } }}
      >
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
