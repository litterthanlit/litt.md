/**
 * Checkbox and radio, the Device body (proposals/worlds.md, Bodies; material.md, 8): a small key that latches, square
 * with a check for one and round with a dot for the other, so the two are told apart before you read them.
 *
 * - A key (--block, --key-lift: its face, a dark rim and a 2px skirt) 22px across, standing straight on the body. A
 *   checkbox takes the control's corner less 4px, a radio is round. The input itself is the key, so the role, Space, the
 *   arrow keys and the mixed state are the browser's.
 * - Latching: a checked key stays down, sunk the whole --press-depth (2px), its face the ink (--fg) with the check, the dot
 *   or the dash cut in --canvas. Unchecked, the key stands and is blank. It never takes the accent (R6): a form can hold many
 *   checked keys.
 * - Radios are a row, interlocked: pressing one latches it and lets the last one up, because the browser unchecks the
 *   old one. No glide, no travel.
 * - The hand: press and the key sinks 2px; release and it latches or lets go. The mark arrives on the responsive tier,
 *   from half its size, and reduced motion shows it at once.
 * - The label beside the key is the word, and the input says the state to a screen reader.
 * - Forced colors drops shadows and fills, so the key gets a real border and a checked one is a system highlight.
 */
import type { ChoiceBodyProps } from "@/components/checkbox";
import { CheckIcon } from "@/components/icons";
import { useSound } from "@/motion/sound";

const focusRing = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/* The key is the input. It sits above the label's stretched click area (z-1), so a press on it still lands on the input.
   Latched (checked or mixed), it stays sunk. Under the hand it sinks the same 2px. */
const key =
  "peer matter-target relative z-1 col-start-1 row-start-1 m-px size-5.5 shrink-0 cursor-pointer appearance-none self-start " +
  "bg-block shadow-(--key-lift) " +
  "matter-press " +
  "enabled:group-hover/choice:not-checked:not-indeterminate:bg-(--block-hover) " +
  "enabled:group-active/choice:translate-y-(--press-sink) enabled:group-active/choice:shadow-(--block-press) " +
  "checked:translate-y-(--press-depth) checked:bg-fg checked:shadow-(--block-press) " +
  "aria-invalid:shadow-[0_0_0_1px_var(--danger),var(--key-lift)] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:shadow-[inset_0_0_0_1px_var(--line)] " +
  "disabled:checked:bg-surface-2 disabled:checked:shadow-[inset_0_0_0_1px_var(--line)] " +
  "forced-colors:border forced-colors:checked:bg-[Highlight] " +
  focusRing;

/* Only a checkbox has a mixed state. A radio matches :indeterminate whenever nothing in its group is picked. */
const mixed =
  " indeterminate:translate-y-(--press-depth) indeterminate:bg-fg indeterminate:shadow-(--block-press)" +
  " disabled:indeterminate:bg-surface-2 disabled:indeterminate:shadow-[inset_0_0_0_1px_var(--line)] forced-colors:indeterminate:bg-[Highlight]";

/* The mark sits on the key's face and sinks with it. */
const mark =
  "pointer-events-none relative z-1 col-start-1 row-start-1 grid size-6 place-items-center self-start text-canvas " +
  "translate-y-(--press-depth) scale-50 opacity-0 transition-[opacity,scale] duration-(--dur-responsive) ease-responsive " +
  "peer-disabled:text-fg-disabled forced-colors:text-[HighlightText]";
const checked = " peer-checked:scale-100 peer-checked:opacity-100";

/** Device, the latching key: a square key with a check, or a round one with a dot, that stays down while it is chosen. */
export function ChoiceDeviceBody({ kind, input }: ChoiceBodyProps) {
  const { play } = useSound();
  const { onChange, ...rest } = input;
  const radio = kind === "radio";
  return (
    <>
      <input
        {...rest}
        onChange={(e) => {
          play("switch");
          onChange?.(e);
        }}
        data-body="device"
        className={key + (radio ? " rounded-pill" : " rounded-[calc(var(--radius-control)-4px)]" + mixed)}
      />
      <span aria-hidden="true" className={mark + checked + (radio ? "" : " peer-indeterminate:opacity-0")}>
        {radio ? <span className="size-2 rounded-pill bg-current" /> : <CheckIcon size={14} />}
      </span>
      {!radio && (
        <span aria-hidden="true" className={mark + " peer-indeterminate:scale-100 peer-indeterminate:opacity-100"}>
          <span className="h-0.5 w-2.5 rounded-pill bg-current" />
        </span>
      )}
    </>
  );
}
