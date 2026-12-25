/**
 * Settings, the Matte body: rows on a white screen, grouped by space and thin lines, and nothing to submit.
 *
 * - "Changes save as you make them." A switch, the theme and the role save at once. Name and Email are buttons: pressing
 *   one turns that row into its field with Done. Enter or Done saves, Escape puts the old value back, and leaving the
 *   field saves what is valid. A value that is not stays in its field and says why in one sentence. A press that
 *   leaves the field saves once it is let go, so the rows do not move from under it.
 * - Each saved change is said once, and focus goes back to the row it came from.
 * - Deleting the studio is a quiet row on the page, with the block's dialog that asks for its name.
 *
 * Nothing animates on opening a field. The data and the dialog are the block's (blocks/settings.tsx).
 */
import { EMAIL, EMAIL_NOTE, ROLES, SAVED, STUDIO, useDeleteStudio, useLeave } from "@/blocks/settings";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { ChevronDownIcon } from "@/components/icons";
import { Input, selectOnEnter, FieldErrorWords } from "@/components/input";
import { Menu, MenuRadioGroup, MenuRadioItem } from "@/components/menu";
import { Segmented } from "@/components/segmented";
import { Switch } from "@/components/switch";

const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

const group = "min-w-0 divide-y divide-line";
const inset = "px-2 @min-[36rem]:px-8";
const row = "flex min-h-16 w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 " + inset;
const pressable =
  "matter-press text-start [-webkit-tap-highlight-color:transparent] hover:bg-[color-mix(in_oklab,var(--fg)_3%,transparent)] " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";
const value = "ms-auto min-w-0 text-end text-body text-fg-muted [overflow-wrap:anywhere]";
/* A held Enter does its job once: it does not open a field and save it over and over. */
const once = (e: KeyboardEvent) => {
  if (!e.repeat || e.key !== "Enter") return;
  e.preventDefault();
  e.stopPropagation();
};

export function SettingsMatteBody() {
  const [saved, setSaved] = useState(SAVED);
  /* The count makes a new node for each save, so the same words are said again. */
  const [said, setSaid] = useState({ words: "", n: 0 });
  const studio = useDeleteStudio();

  const save = <K extends keyof typeof SAVED>(key: K, next: (typeof SAVED)[K], what: string) => {
    if (saved[key] === next) return;
    setSaved((s) => ({ ...s, [key]: next }));
    setSaid((s) => ({ words: `${what} saved.`, n: s.n + 1 }));
  };

  return (
    /* The screen's own white, as the agent's: on a grey page it is a window inset in the grey. */
    <div data-body="matte" className="@container min-h-full w-full min-w-0 rounded-surface bg-surface-1">
    <div className="p-4 @min-[40rem]:p-8">
    <div onKeyDownCapture={once} className="@container mx-auto grid w-full max-w-[46rem] min-w-0 grid-cols-1 content-start gap-4 sm:gap-6">
      <header className="grid gap-2 px-2 pt-2 pb-4 @min-[36rem]:px-8 @min-[36rem]:pt-6 @min-[36rem]:pb-6">
        <Heading level={1} className="text-figure-lg text-[length:min(2.5rem,15cqi)]! leading-[1.05]! text-fg [overflow-wrap:anywhere] @min-[36rem]:text-[length:3.5rem]!">
          Settings
        </Heading>
        <p className="text-body text-fg-muted">Changes save as you make them.</p>
      </header>
      <p role="status" className="sr-only">
        <span key={said.n}>{said.words}</span>
      </p>

      <div className={group}>
        <EditRow label="Name" autoComplete="name" value={saved.name} wrong={(v) => (v ? null : "Enter your name.")} onSave={(v) => save("name", v, "Name")} />
        <EditRow label="Email" type="email" autoComplete="email" value={saved.email} wrong={(v) => (EMAIL.test(v) ? null : EMAIL_NOTE)} onSave={(v) => save("email", v, "Email")} />
        <div className={row + " py-2.5"}>
          <span className="text-body text-fg">Role</span>
          <Menu
            aria-label="Role"
            trigger={
              <button
                type="button"
                className="matter-press matter-target relative ms-auto flex min-h-11 cursor-pointer items-center gap-2 rounded-control text-body text-fg-muted [-webkit-tap-highlight-color:transparent] hover:text-fg data-[state=open]:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
              >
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

      <div className={group}>
        <Switch className={"min-h-16 content-center py-4! " + inset} label={<span className="text-body font-normal">Email me when a build finishes</span>} checked={saved.builds} onCheckedChange={(v) => save("builds", v, "Build email")} />
        <Switch className={"min-h-16 content-center py-4! " + inset} label={<span className="text-body font-normal">Email me a digest on Mondays</span>} checked={saved.digest} onCheckedChange={(v) => save("digest", v, "Monday digest")} />
      </div>

      <div className={group}>
        <div className={row + " py-[1.125rem]"}>
          <span className="text-body text-fg">Theme</span>
          <Segmented className="ms-auto" label="Theme" value={saved.theme} onValueChange={(v) => save("theme", v, "Theme")} options={THEMES} />
        </div>
      </div>

      {/* Once deleted it stays in place and says so, so the focus the dialog hands back has somewhere to land. */}
      <button
        type="button"
        aria-disabled={studio.deleted || undefined}
        onClick={studio.ask}
        /* status-ok: destructive action. Its red word names what it does, not a state. */
        className={pressable + " min-h-11 justify-self-start rounded-control text-body [overflow-wrap:anywhere] " + inset + (studio.deleted ? " cursor-default text-fg-muted" : " cursor-pointer text-danger")}
      >
        {studio.deleted ? `${STUDIO} deleted` : `Delete ${STUDIO}`}
      </button>
      {studio.dialog}
    </div>
    </div>
    </div>
  );
}

type EditRowProps = {
  label: string;
  value: string;
  /** What is wrong with a value, in one sentence, or null. */
  wrong: (value: string) => string | null;
  onSave: (value: string) => void;
  type?: "text" | "email";
  autoComplete: string;
};

/** A value's row: a button that says it, and pressed, its field with Done. */
function EditRow({ label, value: now, wrong, onSave, type = "text", autoComplete }: EditRowProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const note = useId();
  /* Set while the field is up, so a blur that comes as it leaves saves nothing. */
  const up = useRef(false);
  const back = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  /* autoFocus runs before React listens, so the value is taken here. */
  const editing = draft !== null;
  useEffect(() => {
    if (editing) field.current?.select();
  }, [editing]);
  const close = (refocus: boolean) => {
    up.current = false;
    back.current = refocus;
    setDraft(null);
    setError(null);
  };
  /* False when the value is wrong and the field stays. */
  const commit = (refocus: boolean) => {
    if (!up.current || draft === null) return true;
    const next = draft.trim();
    const problem = wrong(next);
    if (problem) {
      setError(problem);
      return false;
    }
    onSave(next);
    close(refocus);
    return true;
  };
  const leave = useLeave(draft !== null, () => commit(false));
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing || (e.key !== "Escape" && !(e.key === "Enter" && e.target instanceof HTMLInputElement))) return;
    e.preventDefault();
    e.stopPropagation();
    /* Enter on Done is the button's own press. */
    if (e.key === "Escape") close(true);
    else commit(true);
  };

  if (draft === null)
    return (
      <button
        type="button"
        ref={(el) => {
          if (el && back.current) {
            back.current = false;
            el.focus();
          }
        }}
        /* The second click of a double click on Done lands here. */
        onClick={(e) => {
          if (e.detail > 1) return;
          up.current = true;
          setDraft(now);
        }}
        className={pressable + " cursor-pointer rounded-none py-3 " + row}
      >
        <span className="text-body text-fg">{label}</span>
        <span className={value}>{now}</span>
      </button>
    );
  return (
    <div
      className={"grid gap-2 py-4 " + inset}
      onKeyDown={onKeyDown}
      onBlur={leave}
    >
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Input
          ref={field}
          autoFocus
          {...selectOnEnter}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? note : undefined}
          type={type}
          autoComplete={autoComplete}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error && !wrong(e.target.value.trim())) setError(null);
          }}
          className="flex-[1_1_10rem]"
        />
        {/* The press keeps the field's focus, so Done saves once and no blur races it. */}
        <Button
          variant="primary"
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (!commit(true)) field.current?.focus();
          }}
        >
          Done
        </Button>
      </div>
      {error && (
        /* status-ok: a field's validation note */
        <p id={note} role="alert" className="text-small text-danger">
          <FieldErrorWords>{error}</FieldErrorWords>
        </p>
      )}
    </div>
  );
}
