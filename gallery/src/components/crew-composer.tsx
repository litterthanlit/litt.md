/**
 * CrewComposer, a Depth part (skills/matter-ui/taste/anatomies.md, Composer): where a person asks a crew for something.
 * The loud thing is what you write.
 *
 * - Paper on the grey ground. The ask is body text in ink in a borderless field that grows with it: no frame inside the
 *   composer. A focus ring shows around it from the keyboard.
 * - Under it one quiet row: the context chips in grey (a name, removable, the X showing on hover or focus), then the
 *   model picker as a ghost button, then Send, the one primary, with ⌘↵ shown.
 * - ⌘↵ or Ctrl+Enter sends; Enter breaks the line. Send is off until there is something to send.
 * - The agent's colour is not here: a chip is a name.
 * - Semantics: a form named "Ask the crew". The field is a textarea labelled by it. Each remove button is named for its chip.
 */
import { useId, type FormEvent } from "react";
import { Button } from "@/components/button";
import { ChevronDownIcon, XIcon } from "@/components/icons";
import { Kbd } from "@/components/kbd";

export type CrewChip = {
  /** What it is: "pay.tsx", "Stripe docs". */
  name: string;
  /** Sets the name in the mono face, for a file or a path. */
  file?: boolean;
  /** Called by the chip's remove button. Leave it out and the chip can't be removed. */
  onRemove?: () => void;
};

export type CrewComposerProps = {
  /** The ask. */
  value: string;
  onValueChange: (value: string) => void;
  /** Called by Send and by ⌘↵ with the ask. */
  onSend: (value: string) => void;
  /** The context the crew will use. */
  chips?: CrewChip[];
  /** The model picker: its current name, and what it does when pressed. Leave it out for no picker. */
  model?: { label: string; onPick: () => void };
  className?: string;
};

/** Where a person asks a crew for something: the ask, quiet context chips, a ghost model picker and Send with ⌘↵. A Depth part. */
export function CrewComposer({ value, onValueChange, onSend, chips = [], model, className = "" }: CrewComposerProps) {
  const id = useId();
  const can = value.trim().length > 0;
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (can) onSend(value.trim());
  };

  return (
    <form aria-label="Ask the crew" onSubmit={submit} data-body="flat" data-depth-part="crew-composer" data-part="paper" className={"matter-paper grid w-full max-w-md min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg sm:p-5 forced-colors:border " + className}>
      <label htmlFor={id} className="sr-only">
        Ask the crew
      </label>
      <textarea
        id={id}
        data-bare=""
        value={value}
        rows={2}
        placeholder="Ask the crew to change something…"
        aria-keyshortcuts="Meta+Enter Control+Enter"
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) submit(e);
        }}
        className="field-sizing-content max-h-40 min-h-13 -mx-1.5 w-[calc(100%+12px)] resize-none rounded-control border-0 bg-transparent px-1.5 py-0 text-body text-fg outline-none placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
      />

      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2">
        {chips.length > 0 && (
          <ul aria-label="Context" className="m-0 flex min-w-0 basis-full list-none flex-wrap gap-1.5 p-0">
            {chips.map((c) => (
              <li key={c.name} className="group/chip inline-flex h-7 max-w-full items-center gap-0.5 rounded-pill bg-block ps-2.5 pe-1 text-small text-fg-muted">
                <span className={"min-w-0 truncate " + (c.file ? "font-mono" : "")}>{c.name}</span>
                {c.onRemove && (
                  <button
                    type="button"
                    aria-label={`Remove ${c.name}`}
                    onClick={c.onRemove}
                    className="matter-target relative grid size-5 cursor-pointer place-items-center rounded-pill text-fg-muted hover:bg-(--block-hover) hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus [@media(hover:hover)_and_(pointer:fine)]:not-group-hover/chip:not-group-focus-within/chip:w-0 [@media(hover:hover)_and_(pointer:fine)]:not-group-hover/chip:not-group-focus-within/chip:opacity-0"
                  >
                    <XIcon size={12} aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {model && (
            <Button size="sm" variant="ghost" type="button" iconRight={<ChevronDownIcon />} onClick={model.onPick}>
              {model.label}
            </Button>
          )}
          <Button size="sm" variant="primary" type="submit" disabled={!can} aria-keyshortcuts="Meta+Enter Control+Enter">
            Send
            <Kbd>⌘↵</Kbd>
          </Button>
        </div>
      </div>
    </form>
  );
}
