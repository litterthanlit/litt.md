/**
 * CrewComposer, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat; v1.25): where a person asks a crew for
 * something, with the context each agent will use as chips in that agent's hue.
 *
 * - Paper on the grey ground. A muted label ("Ask the crew"), then the ask in a borderless field that grows with it.
 * - The context chips: grey pills with a small square in the hue of the agent that will read each one, the name in the
 *   mono face for a file. Each has a remove button named for it.
 * - Under them, the mode as Flat's segmented control (Fast, Deep), and Send: a round button in the pop (R6), the one
 *   accent in the view, pressing in on Flat's press scale. Enter sends, Shift+Enter breaks the line.
 * - Send is off until there is something to send.
 * - Semantics: a form named by its label. The field is a textarea labelled by it. Send is named "Send".
 */
import { useId, type FormEvent } from "react";
import { Segmented } from "@/components/segmented";
import { AgentMark } from "@/components/agent-mark";
import { CREW_BUTTON, hueToAgent, type CrewHue } from "@/components/crew-status";

export type CrewChip = {
  /** What it is: "pay.tsx", "Stripe docs". */
  name: string;
  /** The hue of the agent that will read it. */
  hue: CrewHue;
  /** Sets the name in the mono face, for a file or a path. */
  file?: boolean;
};

export type CrewComposerProps<M extends string> = {
  /** The label above the field. Default "Ask the crew". */
  label?: string;
  /** The ask. */
  value: string;
  onValueChange: (value: string) => void;
  /** The context the crew will use. */
  chips?: CrewChip[];
  /** Called with a chip's name by its remove button. Leave it out and chips can't be removed. */
  onRemoveChip?: (name: string) => void;
  /** The modes, in order: [{ value: "fast", label: "Fast" }, …]. */
  modes?: { value: M; label: string }[];
  mode?: M;
  onModeChange?: (mode: M) => void;
  /** Called by Send and by Enter with the ask. */
  onSend: (value: string) => void;
  placeholder?: string;
  className?: string;
};

/** Where a person asks a crew for something: the ask, the context in each agent's hue, the mode and Send. A Flat part. */
export function CrewComposer<M extends string>({
  label = "Ask the crew",
  value,
  onValueChange,
  chips = [],
  onRemoveChip,
  modes,
  mode,
  onModeChange,
  onSend,
  placeholder = "Describe the task",
  className = "",
}: CrewComposerProps<M>) {
  const labelId = useId();
  const can = value.trim().length > 0;
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (can) onSend(value.trim());
  };

  return (
    <form aria-labelledby={labelId} onSubmit={submit} data-part="paper" data-depth-part="crew-composer" className={"matter-paper grid w-full max-w-md min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg sm:p-5 forced-colors:border " + className}>
      <label id={labelId} htmlFor={labelId + "f"} className="text-small text-fg-muted">
        {label}
      </label>
      <textarea
        id={labelId + "f"}
        value={value}
        rows={2}
        placeholder={placeholder}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
        }}
        className="field-sizing-content max-h-40 min-h-11 w-full resize-none border-0 bg-transparent -mx-0.5 px-0.5 py-0 text-body text-fg outline-none placeholder:text-fg-muted"
      />

      {chips.length > 0 && (
        <ul aria-label="Context" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {chips.map((c) => (
            <li key={c.name} className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-pill bg-block ps-2 pe-1 text-small">
              <AgentMark agent={hueToAgent(c.hue)} size={16} decorative />
              <span className={"min-w-0 truncate " + (c.file ? "font-mono" : "")}>{c.name}</span>
              {onRemoveChip ? (
                <button
                  type="button"
                  aria-label={`Remove ${c.name}`}
                  onClick={() => onRemoveChip(c.name)}
                  className="matter-target relative grid size-5 cursor-pointer place-items-center rounded-pill text-fg-muted hover:bg-(--block-hover) hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus"
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 fill-none stroke-current stroke-2 [stroke-linecap:round]">
                    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                  </svg>
                </button>
              ) : (
                <span className="w-1.5" />
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between gap-3">
        {modes ? <Segmented legend="Mode" size="sm" options={modes} value={mode} onValueChange={(v) => onModeChange?.(v as M)} /> : <span />}
        <button type="submit" aria-label="Send" disabled={!can} className={CREW_BUTTON + " size-9 shrink-0 bg-accent text-accent-fg hover:bg-accent-hover disabled:cursor-default disabled:bg-block disabled:text-fg-disabled"}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
            <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
          </svg>
        </button>
      </div>
    </form>
  );
}
