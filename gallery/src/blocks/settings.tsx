/**
 * Settings: an account's settings page. A block: a whole screen built from the Matter UI parts, to copy and make your own.
 * Swap the saved values at the top for your user's, and `save` for your request; the sections and their words stay.
 *
 * One left-aligned column of sections: the profile, what we email you about, and how the app looks to you, then Save
 * and Cancel. From 1024 up each section's title takes the left third. A failed save puts a summary on top that takes
 * focus, and a good one ends in a toast. Deleting the studio sits apart, after a hairline, behind a slide to confirm.
 * Save is the one accent fill. Render it inside your app's shell (the dashboard block's AppShell, for one), and mount
 * the Toaster once near your root so the saved toast shows.
 *
 * Under Depth it is the rows instead: no title and no boxes, grey section labels over rows whose names are the loud
 * thing, switches at the row's end, and Change and Delete waiting for the pointer or focus, then a dialog that says what
 * happens.
 */
import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { ErrorSummary, Fieldset, FormActions, FormSection, type FormError } from "@/components/form";
import { TextField } from "@/components/input";
import { Segmented } from "@/components/segmented";
import { Select } from "@/components/select";
import { Confirm } from "@/components/confirm";
import { Slider } from "@/components/slider";
import { Switch } from "@/components/switch";
import { toast } from "@/components/toast";
import { Heading } from "@/components/framed";
import { byWorld, useMaterial } from "@/motion";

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
const SAVED: Values = {
  name: "Ines Ortega",
  email: "ines@halo.studio",
  role: "designer",
  builds: true,
  digest: false,
  theme: "system",
  speed: 1,
};

const ROLES = [
  { value: "designer", label: "Designer" },
  { value: "developer", label: "Developer" },
  { value: "producer", label: "Producer" },
  { value: "lead", label: "Studio lead" },
];

const STUDIO = "Halo Studio";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Ids = { name: string; email: string };

/** What is wrong with the fields, in the order they appear, linked to the ids the summary moves focus to. */
function check(v: Values, ids: Ids): FormError[] {
  const errors: FormError[] = [];
  if (!v.name.trim()) errors.push({ id: ids.name, message: "Enter your name." });
  if (!EMAIL.test(v.email.trim())) errors.push({ id: ids.email, message: "Use a full address, like ines@halo.studio." });
  return errors;
}

/**
 * Pretends to save for a moment, then runs onSaved. Await your request here instead.
 */
function useSave(onSaved: () => void) {
  const [saving, setSaving] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const save = () => {
    setSaving(true);
    timer.current = window.setTimeout(() => {
      setSaving(false);
      onSaved();
    }, 1200);
  };
  return { saving, save };
}

/* ----------------------------------------------------------------- the screen */

function SettingsForm() {
  /* Ids of its own, so two of these on a page never send the summary's links to the other one. */
  const uid = useId();
  const ids: Ids = { name: `${uid}-name`, email: `${uid}-email` };
  const [saved, setSaved] = useState(SAVED);
  const [values, setValues] = useState(SAVED);
  const [errors, setErrors] = useState<FormError[]>([]);
  const [failedSaves, setFailedSaves] = useState(0);
  const { saving, save } = useSave(() => {
    setSaved(values);
    toast({ title: "Settings saved", description: "Your profile is up to date.", tone: "success" });
  });

  /* A change to one setting that keeps the rest. A field that was wrong is checked again as you type. */
  const set =
    <K extends keyof Values>(key: K) =>
    (value: Values[K]) => {
      const next = { ...values, [key]: value };
      setValues(next);
      if (errors.length) setErrors(check(next, ids));
    };
  const text = (key: "name" | "email") => ({
    id: ids[key],
    value: values[key],
    error: errors.find((e) => e.id === ids[key])?.message,
    onChange: (e: ChangeEvent<HTMLInputElement>) => set(key)(e.target.value),
  });

  return (
    <div className="@container grid w-full max-w-3xl grid-cols-1 gap-12">
      <header className="grid gap-1">
        <Heading level={1} className="text-h1 text-fg">Settings</Heading>
        <p className="text-body text-fg-muted">Your profile, your email and how {STUDIO} looks to you.</p>
      </header>

      <form
        noValidate
        aria-label="Account settings"
        onSubmit={(e) => {
          e.preventDefault();
          if (saving) return;
          const found = check(values, ids);
          setErrors(found);
          if (found.length) return setFailedSaves((n) => n + 1);
          save();
        }}
      >
        {/* With errors, the summary comes first, and Profile takes the 48px and the hairline every later section has. */}
        <ErrorSummary errors={errors} focusKey={failedSaves} />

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

        <FormActions align="fields" className="mt-12">
          <Button type="submit" variant="primary" pending={saving}>
            Save changes
          </Button>
          <Button
            variant="ghost"
            disabled={saving}
            onClick={() => {
              setValues(saved);
              setErrors([]);
            }}
          >
            Cancel
          </Button>
        </FormActions>
      </form>

      {/* Apart from the form: it is not saved with it, and a slide is harder to do by accident than a press. */}
      <div className="border-t border-line pt-12">
        <FormSection title="Delete studio" description={`Removes ${STUDIO}, its projects and every deploy. This cannot be undone.`}>
          <Confirm
            label={`Slide to delete ${STUDIO}`}
            confirmedLabel="Studio deleted"
            confirmText={STUDIO}
            onConfirm={() => toast({ title: `${STUDIO} deleted`, description: "Its projects and deploys are gone.", tone: "neutral" })}
          />
        </FormSection>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- Depth: the rows */

const EMAIL_NOTE = "Use a full address, like ines@halo.studio.";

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
    <div className="group/row flex min-h-11 items-center gap-3">
      <span className="min-w-0 flex-1 text-body text-fg">{name}</span>
      <span className="min-w-0 truncate text-body text-fg-subtle">{value}</span>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Change ${name.toLowerCase()}`}
        onClick={onChange}
        className="opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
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
  const [asking, setAsking] = useState(false);
  const [deleted, setDeleted] = useState(false);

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
          <span className={"min-w-0 flex-1 text-body " + (deleted ? "text-fg-subtle" : "text-fg")}>{deleted ? `${STUDIO} is deleted` : "Delete studio"}</span>
          <Button
            variant={deleted ? "ghost" : "danger"}
            size="sm"
            onClick={() => (deleted ? setDeleted(false) : setAsking(true))}
            className={deleted ? "" : "opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"}
          >
            {deleted ? "Undo" : "Delete"}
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
            setDraft(e.target.value);
            setError(undefined);
          }}
          onKeyDown={(e) => e.key === "Enter" && save()}
        />
      </Dialog>

      <Dialog
        open={asking}
        onOpenChange={setAsking}
        title={`Delete ${STUDIO}?`}
        actions={
          <>
            <Button variant="ghost" onClick={() => setAsking(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setAsking(false);
                setDeleted(true);
              }}
            >
              Delete studio
            </Button>
          </>
        }
      >
        Removes {STUDIO}, its projects and every deploy. This cannot be undone.
      </Dialog>
    </div>
  );
}

/** An account's settings: the form, or under Depth the rows. */
export function Settings() {
  const Body = byWorld(useMaterial(), { press: SettingsForm, flat: DepthSettings, matte: SettingsForm });
  return <Body />;
}
