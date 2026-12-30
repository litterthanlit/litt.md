/**
 * Settings: an account's settings page. A block: a whole screen built from the Matter UI parts, to copy and make your own.
 * Swap the saved values at the top for your user's, and `save` for your request; the sections and their words stay.
 *
 * One left-aligned column of sections: the profile, what we email you about, and how the app looks to you, then Save
 * and Cancel. A failed save puts a list of what to fix on top, which takes focus, and each field says its own error; a
 * good one says "Settings saved." in the same place. Deleting the studio sits apart, after a hairline, and asks you to type the
 * studio's name, because it cannot be undone.
 * Save is the one accent fill. Render it inside your app's shell (the dashboard block's AppShell, for one), and mount
 * the Toaster once near your root so the toast after a delete shows.
 *
 * Under Depth it is the rows instead: no title and no boxes, grey section labels over rows whose names are the loud
 * thing, switches at the row's end, and Change and Delete waiting for the pointer or focus, then a dialog that says what
 * happens. Delete asks for the studio's name too.
 *
 * Under Matte it is a page of its own (worlds/matte/settings.tsx): no form and no Save, each change is saved as it is
 * made, and Name and Email are edited in their own row. The data and the delete dialog are the ones here.
 */
import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode, type FocusEvent } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { Fieldset, Form, FormActions, FormSection, type FormError } from "@/components/form";
import { TextField } from "@/components/input";
import { Segmented } from "@/components/segmented";
import { Select } from "@/components/select";
import { Slider } from "@/components/slider";
import { Switch } from "@/components/switch";
import { toast } from "@/components/toast";
import { Heading } from "@/components/framed";
import { byWorld, useMaterial } from "@/motion";
import { SettingsMatteBody } from "@/worlds/matte/settings";

/* ----------------------------------------------------------------- data */

type Values = {
  name: string;
  email: string;
  role: string;
  builds: boolean;
  digest: boolean;
  theme: string;
  speed: number;
};

/** What is saved now. Load yours from your user. */
export const SAVED: Values = {
  name: "Ines Ortega",
  email: "ines@halo.studio",
  role: "designer",
  builds: true,
  digest: false,
  theme: "system",
  speed: 1,
};

export const ROLES = [
  { value: "designer", label: "Designer" },
  { value: "developer", label: "Developer" },
  { value: "producer", label: "Producer" },
  { value: "lead", label: "Studio lead" },
];

export const STUDIO = "Halo Studio";
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EMAIL_NOTE = "Use a full address, like ines@halo.studio.";

type Ids = { name: string; email: string };

/** What is wrong with the fields, in the order they appear, linked to the ids the summary moves focus to. */
function check(v: Values, ids: Ids): FormError[] {
  const errors: FormError[] = [];
  if (!v.name.trim()) errors.push({ id: ids.name, message: "Enter your name." });
  if (!EMAIL.test(v.email.trim())) errors.push({ id: ids.email, message: EMAIL_NOTE });
  return errors;
}

/**
 * Pretends to save for a moment. Await your request here instead.
 */
function useSave() {
  const [saving, setSaving] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const save = async () => {
    setSaving(true);
    await new Promise<void>((done) => (timer.current = window.setTimeout(done, 1200)));
    setSaving(false);
  };
  return { saving, save };
}

/* ----------------------------------------------------------------- deleting the studio */

/** The question before the studio goes. It cannot be undone, so the red key waits for the studio's name. */
function DeleteStudioDialog({ open, onOpenChange, onDelete }: { open: boolean; onOpenChange: (open: boolean) => void; onDelete: () => void }) {
  const uid = useId();
  const field = `${uid}-name`;
  const form = `${uid}-form`;
  const [typed, setTyped] = useState("");
  /* Emptied as it opens, not as it closes, so the field does not blank while the dialog leaves. */
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    if (open) setTyped("");
  }
  const ready = typed.trim().toLowerCase() === STUDIO.toLowerCase();

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete ${STUDIO}?`}
      actions={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {/* The field's label is why the key is unavailable, so the key is described by it until it lights. */}
          <Button type="submit" form={form} variant="danger" disabled={!ready} aria-describedby={ready ? undefined : `${field}-label`}>
            Delete studio
          </Button>
        </>
      }
    >
      Removes {STUDIO}, its projects and every deploy. This cannot be undone.
      <form
        id={form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          onOpenChange(false);
          onDelete();
        }}
      >
        <TextField
          id={field}
          label={
            <>
              Type <bdi>{STUDIO}</bdi> to delete it
            </>
          }
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          data-autofocus=""
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
      </form>
    </Dialog>
  );
}

/**
 * The onBlur for a field that saves when it is left. Saving can move what is under the pointer, so while a press is
 * under way it waits for the release, and the press lands where it was aimed. A drag, a cancelled touch, a context
 * menu or a key ends the wait too. `open` is whether the field is up.
 */
export function useLeave(open: boolean, save: () => void) {
  /* Takes away the wait for a press to be let go. */
  const waiting = useRef<(() => void) | null>(null);
  useEffect(() => () => waiting.current?.(), []);
  /* Whether a pointer is down. A finger is not :active yet when a menu it has just touched takes the focus. */
  const pressed = useRef(false);
  useEffect(() => {
    if (!open) return;
    const hear = (e: Event) => {
      pressed.current = e.type === "pointerdown";
    };
    const names = ["pointerdown", "pointerup", "pointercancel", "contextmenu", "dragend"];
    names.forEach((name) => window.addEventListener(name, hear, true));
    return () => {
      names.forEach((name) => window.removeEventListener(name, hear, true));
      pressed.current = false;
    };
  }, [open]);

  return (e: FocusEvent<HTMLElement>) => {
    const row = e.currentTarget;
    /* Another window taking over leaves the field as it is. */
    if (row.contains(e.relatedTarget) || document.activeElement === e.target) return;
    waiting.current?.();
    if (!pressed.current && !document.querySelector(":active")) return save();
    const ends = ["pointerup", "mouseup", "pointercancel", "contextmenu", "dragend", "keydown"];
    let timer = 0;
    const stop = () => {
      window.clearTimeout(timer);
      ends.forEach((name) => window.removeEventListener(name, released, true));
      waiting.current = null;
    };
    /* A task later, after the click this release makes. */
    const released = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        stop();
        if (!row.contains(document.activeElement)) save();
      });
    };
    ends.forEach((name) => window.addEventListener(name, released, true));
    waiting.current = stop;
  };
}

/** Deleting the studio: whether it has gone, how to ask, and the dialog to render. Your request goes in onDelete. */
export function useDeleteStudio() {
  const [asking, setAsking] = useState(false);
  const [deleted, setDeleted] = useState(false);
  return {
    deleted,
    ask: () => {
      if (!deleted) setAsking(true);
    },
    dialog: (
      <DeleteStudioDialog
        open={asking}
        onOpenChange={setAsking}
        onDelete={() => {
          setDeleted(true);
          toast({ mark: "done", message: `${STUDIO} deleted` });
        }}
      />
    ),
  };
}

/* ----------------------------------------------------------------- the screen */

function SettingsForm() {
  /* Ids of its own, so two of these on a page never send the summary's links to the other one. */
  const uid = useId();
  const ids: Ids = { name: `${uid}-name`, email: `${uid}-email` };
  const [saved, setSaved] = useState(SAVED);
  const [values, setValues] = useState(SAVED);
  const [errors, setErrors] = useState<FormError[]>([]);
  const { saving, save } = useSave();
  /* The form's list of problems stays until the next submit, so Cancel starts the form afresh to clear it. */
  const [afresh, setAfresh] = useState(0);
  const studio = useDeleteStudio();
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (afresh) cancel.current?.focus();
  }, [afresh]);

  /* A change to one setting that keeps the rest. */
  const set =
    <K extends keyof Values>(key: K) =>
    (value: Values[K]) =>
      setValues((v) => ({ ...v, [key]: value }));
  const text = (key: "name" | "email") => ({
    id: ids[key],
    value: values[key],
    error: errors.find((e) => e.id === ids[key])?.message,
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      set(key)(value);
      /* A field's error goes the moment its value is right. A new one waits for the next submit. */
      if (!check({ ...values, [key]: value }, ids).some((error) => error.id === ids[key])) setErrors((list) => list.filter((error) => error.id !== ids[key]));
    },
  });

  return (
    <div className="@container grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-8">
      <header className="grid gap-1">
        <Heading level={1} className="text-h1 text-fg in-[[data-material=device]]:text-figure in-[[data-material=device]]:leading-tight">Settings</Heading>
        <p className="text-body text-fg-muted">Your profile, your email and how {STUDIO} looks to you.</p>
      </header>

      <Form
        key={afresh}
        aria-label="Account settings"
        onSubmit={async () => {
          const found = check(values, ids);
          setErrors(found);
          if (found.length) return found;
          await save();
          setSaved(values);
          return "Settings saved.";
        }}
      >
        <FormSection title="Profile" description="Shown to the clients you invite to a project.">
          <TextField label="Name" autoComplete="name" {...text("name")} />
          <TextField label="Email" type="email" inputMode="email" autoComplete="email" {...text("email")} />
          <Select label="Role" name="role" value={values.role} onValueChange={set("role")} options={ROLES} />
        </FormSection>

        <FormSection title="Notifications" description="What we email you about. Each switch takes effect when you save.">
          {/* rows: the switches sit flush as one list, with hairlines between them. */}
          <Fieldset legend="Email" rows>
            <Switch name="builds" label="Email me when a build finishes" checked={values.builds} onCheckedChange={set("builds")} />
            <Switch
              name="digest"
              label="Weekly digest"
              description="A Monday email with visits and deploys."
              checked={values.digest}
              onCheckedChange={set("digest")}
            />
          </Fieldset>
        </FormSection>

        <FormSection title="Appearance" description="How the app looks to you. It does not change what clients see.">
          <div className="grid gap-2">
            <span aria-hidden="true" className="text-small text-fg-muted">Theme</span>
            <Segmented
              label="Theme"
              value={values.theme}
              onValueChange={set("theme")}
              options={[
                { value: "system", label: "System" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </div>
          <Slider
            label="Animation speed"
            name="speed"
            range={{ min: 0.5, max: 2, step: 0.1, minLabel: "Slower", maxLabel: "Faster" }}
            value={values.speed}
            onValueChange={set("speed")}
            format={(v) => `${v.toFixed(1)}x`}
          />
        </FormSection>

        <FormActions>
          <Button type="submit" variant="primary" pending={saving}>
            Save changes
          </Button>
          <Button
            ref={cancel}
            variant="ghost"
            disabled={saving}
            onClick={() => {
              setValues(saved);
              if (errors.length) setAfresh((n) => n + 1);
              setErrors([]);
            }}
          >
            Cancel
          </Button>
        </FormActions>
      </Form>

      {/* Apart from the form: it is not saved with it. */}
      <div>
        <FormSection title="Delete studio" description={`Removes ${STUDIO}, its projects and every deploy.`}>
          {/* Once deleted it stays in place and says so, so the focus the dialog hands back has somewhere to land. */}
          <Button
            variant={studio.deleted ? "ghost" : "danger"}
            aria-disabled={studio.deleted || undefined}
            onClick={studio.ask}
            className={"justify-self-start " + (studio.deleted ? "cursor-default" : "")}
          >
            {studio.deleted ? "Deleted" : "Delete studio"}
          </Button>
        </FormSection>
      </div>

      {studio.dialog}
    </div>
  );
}

/* ----------------------------------------------------------------- Depth: the rows */

type Editing = "name" | "email" | null;

/** A section's grey label. Sections have no boxes; the air and the label part them. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid">
      <h2 id={id} className="pb-1 text-small font-normal text-fg-subtle">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A row that holds a value: the name in ink, the value in grey, and Change only when the row is reached for (hover, focus or touch). */
function ValueRow({ name, value, onChange }: { name: string; value: string; onChange: () => void }) {
  return (
    <div className="group/row relative flex min-h-11 flex-wrap items-center gap-x-3">
      <span className="min-w-0 flex-1 text-body text-fg">{name}</span>
      {/* Change takes the value's own place, so the value ends where the switches do. A finger sees both. */}
      <span className="min-w-0 text-body text-fg-subtle [overflow-wrap:anywhere] pointer-fine:group-focus-within/row:opacity-0 pointer-fine:group-hover/row:opacity-0">{value}</span>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Change ${name.toLowerCase()}`}
        onClick={onChange}
        className="pointer-fine:absolute pointer-fine:end-0 pointer-fine:opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
      >
        Change
      </Button>
    </div>
  );
}

/** Depth: the setting's name is the loud thing. Grey section labels, rows with switches, no boxes; the secondary actions wait for the pointer or focus. */
function DepthSettings() {
  const [profile, setProfile] = useState({ name: SAVED.name, email: SAVED.email });
  const [builds, setBuilds] = useState(SAVED.builds);
  const [digest, setDigest] = useState(SAVED.digest);
  const [theme, setTheme] = useState(SAVED.theme);
  const [editing, setEditing] = useState<Editing>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | undefined>();
  const studio = useDeleteStudio();

  const edit = (which: Exclude<Editing, null>) => {
    setDraft(profile[which]);
    setError(undefined);
    setEditing(which);
  };
  const save = () => {
    if (!editing) return;
    const next = draft.trim();
    if (editing === "name" && !next) return setError("Enter your name.");
    if (editing === "email" && !EMAIL.test(next)) return setError(EMAIL_NOTE);
    setProfile((p) => ({ ...p, [editing]: next }));
    setEditing(null);
  };

  return (
    <div className="matter-paper grid w-full max-w-lg gap-6 rounded-surface bg-surface-1 p-5 text-fg forced-colors:border">
      <Group title="Account">
        <ValueRow name="Name" value={profile.name} onChange={() => edit("name")} />
        <ValueRow name="Email" value={profile.email} onChange={() => edit("email")} />
      </Group>

      <Group title="Notifications">
        <Switch label="Email me when a build finishes" checked={builds} onCheckedChange={setBuilds} />
        <Switch label="Weekly digest" description="A Monday email with visits and deploys." checked={digest} onCheckedChange={setDigest} />
      </Group>

      <Group title="Appearance">
        <div className="flex min-h-11 items-center gap-3">
          <span className="min-w-0 flex-1 text-body text-fg">Theme</span>
          <Segmented
            label="Theme"
            value={theme}
            onValueChange={setTheme}
            options={[
              { value: "system", label: "System" },
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
          />
        </div>
      </Group>

      <Group title="Studio">
        <div className="group/row flex min-h-11 items-center gap-3">
          <span className={"min-w-0 flex-1 text-body " + (studio.deleted ? "text-fg-subtle" : "text-fg")}>{studio.deleted ? STUDIO : "Delete studio"}</span>
          {/* Once deleted it stays in place and says so, so the focus the dialog hands back has somewhere to land. */}
          <Button
            variant={studio.deleted ? "ghost" : "danger"}
            size="sm"
            aria-disabled={studio.deleted || undefined}
            onClick={studio.ask}
            className={studio.deleted ? "cursor-default" : "opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"}
          >
            {studio.deleted ? "Deleted" : "Delete"}
          </Button>
        </div>
      </Group>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing === "email" ? "Change your email?" : "Change your name?"}
        actions={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={save}>
              Save
            </Button>
          </>
        }
      >
        <TextField
          label={editing === "email" ? "Email" : "Name"}
          type={editing === "email" ? "email" : "text"}
          autoComplete={editing === "email" ? "email" : "name"}
          data-autofocus=""
          value={draft}
          error={error}
          onChange={(e) => {
            const next = e.target.value.trim();
            setDraft(e.target.value);
            if (editing === "email" ? EMAIL.test(next) : next) setError(undefined);
          }}
          onKeyDown={(e) => e.key === "Enter" && save()}
        />
      </Dialog>

      {studio.dialog}
    </div>
  );
}

/** An account's settings: the form, under Depth the rows, or Matte's page. */
export function Settings() {
  const Body = byWorld(useMaterial(), { press: SettingsForm, flat: DepthSettings, matte: SettingsMatteBody });
  return <Body />;
}
