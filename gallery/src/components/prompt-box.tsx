/**
 * PromptBox, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): an agent prompt composer on one white paper.
 *
 * - A single focus ring surrounds the composer when typing.
 * - Optional quiet context chips above the input (removable when interactive) so attached files or frames stay legible
 *   without adding a toolbar.
 * - Clean borderless multiline input (`Enter` sends, `Shift+Enter` adds a newline).
 * - Bottom row holds a quiet model switch (`Segmented size="sm"`) on the left and one action circle on the
 *   right (arrow-up to send when text is ready, stop square while running, quiet grey when empty).
 * - Under reduced motion, button state and chip removal land immediately with no spring.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpIcon, FileIcon, StopIcon, XIcon } from "@/components/icons";
import { Segmented } from "@/components/segmented";
import { useExit, useMotionDial, useTransition } from "@/motion";

export type PromptModelOption = {
  /** Stable model id, e.g. "sonnet" or "opus". */
  value: string;
  /** Short tab label, e.g. "Sonnet" or "Opus". */
  label: string;
};

export type PromptContextChip = {
  /** Stable chip id. */
  id: string;
  /** Short file, frame or note label, e.g. "tokens.css". */
  label: string;
};

export type PromptBoxProps = {
  /** Controlled prompt text. Pair with `onValueChange`. */
  value?: string;
  /** Initial prompt text when uncontrolled. */
  defaultValue?: string;
  /** Fires as the person types. */
  onValueChange?: (value: string) => void;
  /** Placeholder inside the input. */
  placeholder?: string;
  /** Accessible label for the prompt textarea. */
  label?: string;
  /** Two or three models shown in the bottom Segmented pill. */
  models?: PromptModelOption[];
  /** Controlled active model id. Pair with `onModelChange`. */
  model?: string;
  /** Initial model id when uncontrolled. */
  defaultModel?: string;
  /** Fires when the person switches models. */
  onModelChange?: (model: string) => void;
  /** Optional attached context chips shown above the prompt. */
  context?: PromptContextChip[];
  /** Fires when the person removes a context chip. Omit to render chips read-only. */
  onRemoveContext?: (id: string) => void;
  /** True while the agent is streaming a response; turns the send circle into Stop. */
  running?: boolean;
  /** Optional quiet note beside the action button when running or just sent. */
  status?: string;
  /** Fires on send (button click or Enter without Shift). */
  onSubmit?: (prompt: string, model: string) => void;
  /** Fires when Stop is pressed while `running` is true. */
  onStop?: () => void;
  className?: string;
};

/** Flat's agent prompt composer: one white paper, optional context chips, model pill switch, and one send/stop circle. */
export function PromptBox({
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  placeholder = "Ask the agent anything...",
  label = "Prompt",
  models = [],
  model: controlledModel,
  defaultModel,
  onModelChange,
  context = [],
  onRemoveContext,
  running = false,
  status,
  onSubmit,
  onStop,
  className = "",
}: PromptBoxProps) {
  const { reduced } = useMotionDial();
  const enter = useTransition("instant");
  const exit = useExit("instant");
  const inputId = useId();
  const [live, setLive] = useState("");

  const [ownValue, setOwnValue] = useState(defaultValue);
  const text = controlledValue !== undefined ? controlledValue : ownValue;

  const [ownModel, setOwnModel] = useState(() => defaultModel ?? models[0]?.value ?? "");
  const activeModel = controlledModel !== undefined ? controlledModel : ownModel;

  const trimmed = text.trim();
  const canSend = running || trimmed.length > 0;

  const updateText = (next: string) => {
    if (controlledValue === undefined) setOwnValue(next);
    onValueChange?.(next);
  };

  const pickModel = (next: string) => {
    if (controlledModel === undefined) setOwnModel(next);
    onModelChange?.(next);
  };

  const handleAction = () => {
    if (running) {
      onStop?.();
      setLive("Stopped response");
      return;
    }
    if (!trimmed) return;
    onSubmit?.(trimmed, activeModel);
    if (controlledValue === undefined) setOwnValue("");
    setLive("Prompt sent");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!running && trimmed) handleAction();
    }
  };

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-label={label}
        data-depth-part="prompt-box"
        data-part="paper"
        className="matter-paper grid grid-cols-1 gap-3 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border @sm:p-5 in-[.flat-stage]:gap-2.5 in-[.flat-stage]:p-4"
      >
        {context.length > 0 && (
          <ul aria-label="Attached context" className="flex min-w-0 flex-wrap items-center gap-1.5">
            <AnimatePresence initial={false}>
              {context.map((chip) => (
                <motion.li
                  key={chip.id}
                  initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1, transition: enter }}
                  exit={reduced ? undefined : { opacity: 0, scale: 0.96, transition: exit }}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-pill bg-block py-1 pr-2 pl-2.5 text-caption font-normal text-fg"
                >
                  <FileIcon size={12} className="shrink-0 text-fg-muted" />
                  <span className="min-w-0 truncate">{chip.label}</span>
                  {onRemoveContext && (
                    <button
                      type="button"
                      aria-label={`Remove ${chip.label}`}
                      onClick={() => onRemoveContext(chip.id)}
                      className="grid size-4 shrink-0 cursor-pointer place-items-center rounded-pill text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus [-webkit-tap-highlight-color:transparent]"
                    >
                      <XIcon size={10} />
                    </button>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}

        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <textarea
          id={inputId}
          rows={3}
          value={text}
          readOnly={running}
          onChange={(e) => updateText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className="min-h-18 w-full min-w-0 resize-none rounded-none bg-transparent text-body text-fg placeholder:text-fg-subtle focus:outline-none in-[.flat-stage]:min-h-14"
        />

        <div data-compose-toolbar="" className="flex min-w-0 items-center justify-between gap-2 pt-0.5">
          <div className="flex min-w-0 items-center gap-2">
            {models.length > 1 && (
              <Segmented
                legend="Model"
                size="sm"
                value={activeModel}
                onValueChange={pickModel}
                options={models}
              />
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {status && <span className="truncate text-caption font-normal text-fg-muted">{status}</span>}
            <button
              type="button"
              disabled={!canSend}
              data-compose-action={running ? "stop" : "send"}
              aria-label={running ? "Stop response" : "Send prompt"}
              onClick={handleAction}
              className={
                "matter-target relative grid size-9 shrink-0 place-items-center rounded-pill transition-[background-color,color,transform] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent] " +
                (canSend
                  ? "cursor-pointer bg-fg text-canvas motion-safe:active:scale-[var(--press-scale)]"
                  : "cursor-not-allowed bg-block text-fg-subtle")
              }
            >
              {running ? <StopIcon size={13} /> : <ArrowUpIcon size={15} />}
            </button>
          </div>
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {live}
        </p>
      </section>
    </div>
  );
}
