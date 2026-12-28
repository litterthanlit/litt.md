/**
 * Settings, the Matte body: names at the left, values at the right, and nothing to submit.
 *
 * - "Changes save as you make them." A switch, the theme and the role save at once. Name and Email are fields drawn as
 *   plain words: press the value and type where it stands. Enter or leaving saves, Escape puts the old value back. A value
 *   that is not valid stays in its field and says why in one sentence.
 * - Each saved change shows Saved beside the title for a moment, and says what was saved to a screen reader.
 * - Rows are parted by space alone, in three groups. Deleting the studio is the last row and the one red word, with the
 *   block's dialog that asks for its name.
 *
 * The switches and the theme move on Matte's one curve, and Saved fades in and out. The data and the dialog are the block's (blocks/settings.tsx).
 */
import { EMAIL, EMAIL_NOTE, ROLES, SAVED, STUDIO, useDeleteStudio, useLeave } from "@/blocks/settings";
import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { Heading } from "@/components/framed";
import { ChevronDownIcon } from "@/components/icons";
import { FieldErrorWords } from "@/components/input";
import { Menu, MenuRadioGroup, MenuRadioItem } from "@/components/menu";
import { Segmented } from "@/components/segmented";
import { Switch } from "@/components/switch";
import { Tag } from "@/components/tag";

const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];
/** How long Saved stays beside the title. */
const SAVED_MS = 1800;

const row = "flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-1 text-body text-fg";
/** Words that are a button, without their color. */
const words =
  "matter-press matter-target relative min-h-11 cursor-pointer rounded-control text-body [-webkit-tap-highlight-color:transparent] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";
/** Grey words that are a button. */
const quiet = words + " text-fg-muted hover:text-fg";

export function SettingsMatteBody() {
  const [saved, setSaved] = useState(SAVED);
  /* The count makes a new node for each save, so the same words are said again. */
  const [said, setSaid] = useState({ words: "", n: 0 });
  const [fresh, setFresh] = useState(false);
  const studio = useDeleteStudio();
  useEffect(() => {
    if (!said.n) return;
    setFresh(true);
    const timer = window.setTimeout(() => setFresh(false), SAVED_MS);
    return () => window.clearTimeout(timer);
  }, [said.n]);

  const save = <K extends keyof typeof SAVED>(key: K, next: (typeof SAVED)[K], what: string) => {
    if (saved[key] === next) return;
    setSaved((s) => ({ ...s, [key]: next }));
    setSaid((s) => ({ words: `${what} saved.`, n: s.n + 1 }));
  };

  return (
    /* The screen's own white, as the agent's: on a grey page it is a window inset in the grey. */
    <div data-body="matte" className="@container min-h-full w-full min-w-0 rounded-surface bg-surface-1">
    <div className="px-5 py-8 @min-[40rem]:px-8 @min-[40rem]:py-14">
    <div className="@container mx-auto grid w-full max-w-[34rem] min-w-0 grid-cols-1 content-start gap-8">
      <header className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <Heading level={1} className="min-w-0 text-figure-lg text-[length:var(--matte-title-size)]! leading-[1.1]! text-fg [overflow-wrap:anywhere]">
            Settings
          </Heading>
          {/* Its place is always kept, so nothing moves. */}
          <span aria-hidden="true" className={"transition-opacity duration-(--dur-responsive) ease-responsive " + (fresh ? "" : "opacity-0")}>
            <Tag status="success">Saved</Tag>
          </span>
        </div>
        <p className="text-body text-(--fg-quiet)">Changes save as you make them.</p>
      </header>
      <p role="status" className="sr-only">
        <span key={said.n}>{said.words}</span>
      </p>

      <div className="grid min-w-0 grid-cols-1 gap-1">
        <ValueRow label="Name" autoComplete="name" value={saved.name} wrong={(v) => (v ? null : "Enter your name.")} onSave={(v) => save("name", v, "Name")} />
        <ValueRow label="Email" type="email" autoComplete="email" value={saved.email} wrong={(v) => (EMAIL.test(v) ? null : EMAIL_NOTE)} onSave={(v) => save("email", v, "Email")} />
        <div className={row}>
          <span>Role</span>
          <Menu
            aria-label="Role"
            trigger={
              <button type="button" className={quiet + " ms-auto flex items-center gap-2 data-[state=open]:text-fg"}>
                <span className="sr-only">Role: </span>
                {ROLES.find((r) => r.value === saved.role)?.label}
                <ChevronDownIcon size={12} className="shrink-0" />
              </button>
            }
          >
            <MenuRadioGroup value={saved.role} onValueChange={(v) => save("role", v, "Role")}>
              {ROLES.map((r) => (
                <MenuRadioItem key={r.value} value={r.value}>
                  {r.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </Menu>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-1">
        <Switch className="min-h-11 content-center" label={<span className="text-body font-normal">Email me when a build finishes</span>} checked={saved.builds} onCheckedChange={(v) => save("builds", v, "Build email")} />
        <Switch className="min-h-11 content-center" label={<span className="text-body font-normal">Email me a digest on Mondays</span>} checked={saved.digest} onCheckedChange={(v) => save("digest", v, "Monday digest")} />
      </div>

      <div className={row}>
        <span>Theme</span>
        <Segmented className="ms-auto" label="Theme" value={saved.theme} onValueChange={(v) => save("theme", v, "Theme")} options={THEMES} />
      </div>

      {/* Once deleted it stays in place and says so, so the focus the dialog hands back has somewhere to land. */}
      {/* status-ok: destructive action */}
      <button type="button" aria-disabled={studio.deleted || undefined} onClick={studio.ask} className={words + " justify-self-start text-start [overflow-wrap:anywhere] " + (studio.deleted ? "cursor-default! text-fg-muted" : "text-danger decoration-1 underline-offset-4 hover:underline")}>
        {studio.deleted ? `${STUDIO} deleted` : `Delete ${STUDIO}`}
      </button>
      {studio.dialog}
    </div>
    </div>
    </div>
  );
}

type ValueRowProps = {
  label: string;
  value: string;
  /** What is wrong with a value, in one sentence, or null. */
  wrong: (value: string) => string | null;
  onSave: (value: string) => void;
  type?: "text" | "email";
  autoComplete: string;
};

/** A name and its value on one line. The value is the field itself, with a line under it only while it is pointed at or typed in. */
function ValueRow({ label, value, wrong, onSave, type = "text", autoComplete }: ValueRowProps) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const note = useId();

  const commit = () => {
    const next = draft.trim();
    const problem = wrong(next);
    setError(problem);
    if (problem) return;
    setDraft(next);
    onSave(next);
  };
  /* A sentence about what is wrong moves the rows below, so a press that leaves the field lands first. */
  const leave = useLeave(true, commit);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    }
    if (e.key === "Escape" && (draft !== value || error)) {
      e.preventDefault();
      e.stopPropagation();
      setDraft(value);
      setError(null);
    }
  };

  return (
    <div className="min-w-0" onBlur={leave}>
      <label className={row + " cursor-text"}>
        <span className="shrink-0">{label}</span>
        <input
          type={type}
          value={draft}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? note : undefined}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error && !wrong(e.target.value.trim())) setError(null);
          }}
          onKeyDown={onKeyDown}
          className={
            "matter-rule ms-auto h-9 min-w-0 max-w-full field-sizing-content rounded-none border-0 border-y border-t-transparent! bg-transparent p-0 text-end text-body text-fg-muted hover:border-line-strong focus:border-fg focus:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus pointer-coarse:h-11 pointer-coarse:text-[1rem] " +
            (error ? "border-danger" : "border-transparent")
          }
        />
      </label>
      {error && (
        /* status-ok: a field's validation note */
        <p id={note} role="alert" className="pb-2 text-end text-small text-danger">
          <FieldErrorWords>{error}</FieldErrorWords>
        </p>
      )}
    </div>
  );
}
