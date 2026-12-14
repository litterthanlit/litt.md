/**
 * Switch, Matte's body: a 42 by 26 track that is the ink when on (a fill, never an outline) and a soft grey (12% ink)
 * when off, with a 20px white thumb held by a hairline ring and a small drop. The thumb crosses 16px on 160ms
 * cubic-bezier(.23,1,.32,1); under a finger it follows one to one. Dark mode takes the thumb
 * to --matte-on-ink when on, so it stays a mark on the light ink. tone="accent" fills with --matte-accent, which is the
 * ink until it is set. Drag, keys and the row are the contract's (switch.tsx).
 */
import * as SwitchPrimitive from "@radix-ui/react-switch";
import type { SwitchBodyProps, SwitchTone } from "@/components/switch";

const track =
  "[--sw-travel:16px] peer relative z-1 inline-flex h-[26px] w-[42px] shrink-0 cursor-pointer touch-pan-y self-center rounded-pill " +
  "[-webkit-tap-highlight-color:transparent] transition-[background-color] duration-(--dur-instant) ease-matter motion-reduce:transition-none " +
  "disabled:cursor-not-allowed disabled:opacity-40 forced-colors:border " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const off = "bg-[color-mix(in_oklab,var(--fg)_12%,transparent)]";
const on: Record<SwitchTone, string> = { neutral: "bg-fg forced-colors:bg-[Highlight]", accent: "bg-(--matte-accent) forced-colors:bg-[Highlight]" };

const thumb =
  "pointer-events-none absolute top-[3px] left-[3px] size-5 rounded-pill " +
  "shadow-[0_0_3px_rgb(0_0_0/0.22),0_0_0_0.5px_rgb(0_0_0/0.1)] " +
  "transition-[translate,background-color] duration-(--dur-instant) ease-matter motion-reduce:transition-none forced-colors:border";

export function SwitchMatteBody({ shown, dragging, x, tone, motion, root, className }: SwitchBodyProps) {
  return (
    <SwitchPrimitive.Root {...root} data-body="matte" className={track + " " + (shown ? on[tone] : off) + className}>
      <SwitchPrimitive.Thumb
        className={thumb + (shown ? " bg-(--matte-on-ink) forced-colors:bg-[Canvas]" : " bg-[light-dark(var(--matte-on-ink),var(--matte-ink))] forced-colors:bg-[CanvasText]")}
        /* Under a finger the thumb follows 1:1; otherwise the classes' 160ms ease carries it. */
        style={dragging ? { ...motion, translate: `${x} 0` } : { translate: `${x} 0` }}
      />
    </SwitchPrimitive.Root>
  );
}
