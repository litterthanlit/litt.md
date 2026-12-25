/**
 * Switch, Plain's body (proposals/plain.md): two words, the one it is on in the ink.
 *
 * - "On" and "Off" sit side by side. The side the switch is on is --fg at the title weight; the other is --fg-muted at
 *   the text weight and comes to --fg under the hand. Weight and darkness say it, never colour. Each word holds the room
 *   of its heavier self, so nothing moves. The control is still one button with role="switch": a press anywhere on it,
 *   or Space, flips it, and the words are aria-hidden.
 * - Disabled shows only the word it is set to, in --fg-disabled: there is no choice on show, not just a paler one.
 * - No knob, tray or fill, so nothing travels.
 */
import * as SwitchPrimitive from "@radix-ui/react-switch";
import type { SwitchBodyProps } from "@/components/switch";

/* pt-1.5 sets the words on the row label's baseline. */
const root =
  "group/word peer relative z-1 inline-flex h-6.5 shrink-0 pt-1.5 cursor-pointer matter-press touch-pan-y items-center gap-4 self-start " +
  "text-small leading-none whitespace-nowrap select-none [-webkit-tap-highlight-color:transparent] " +
  "disabled:cursor-not-allowed " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus";

const current = "font-title text-fg group-disabled/word:text-fg-disabled";
const other = "font-normal text-fg-muted group-enabled/word:group-hover/word:text-fg group-disabled/word:invisible";

function Word({ on, children }: { on: boolean; children: string }) {
  return (
    <span aria-hidden="true" className="inline-grid justify-items-center">
      <span className="invisible col-start-1 row-start-1 font-title">{children}</span>
      <span className={"col-start-1 row-start-1 " + (on ? current : other)}>{children}</span>
    </span>
  );
}

/** Plain, the words: the one it is on in the ink, the other in grey. */
export function SwitchPlainBody({ shown, words, root: rootProps, className }: SwitchBodyProps) {
  return (
    <SwitchPrimitive.Root {...rootProps} data-body="plain" className={root + className}>
      <Word on={shown}>{words[1]}</Word>
      <Word on={!shown}>{words[0]}</Word>
    </SwitchPrimitive.Root>
  );
}
