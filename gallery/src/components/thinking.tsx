/**
 * Thinking: the agent's reasoning as one grey line above its answer (taste/anatomies.md, "Thinking"). The loud thing is
 * nothing once it is done; while the agent thinks it is the word "Thinking". It opens on demand to the reasoning, in
 * grey and indented, and folds itself closed when the thought ends.
 *
 * - One line: a button with a small chevron and one word at the small size, "Thinking" in ink while `active` and "Thought"
 *   in grey when it is done. No clock, no duration and no spinner anywhere, so nothing counts and nothing moves but the
 *   chevron. Hover steps the grey word to ink-muted. The row is 32px tall and 44px on a coarse pointer, or inside a phone DeviceProvider.
 * - No paper and no frame in any world: the line and the reasoning sit on the page.
 *   Device adds a short row of dots after "Thinking" with a light passing along it (worlds/device/thinking.tsx).
 * - Body: the reasoning at the small size in fg-subtle, indented by the chevron and its gap so it lines up with the word,
 *   with no box, no rail and no tint. A grid with --space-2 between paragraphs, so a fragment of <p> or a bare string both
 *   work. It holds to about 68ch and wraps long words instead of widening the page.
 * - Open and closed: uncontrolled, it is open while `active` and closes itself when `active` goes false, unless the reader
 *   toggled it during that thought, so a reader's choice always wins. A new thought opens it again. `open` and
 *   `onOpenChange` control it, and then the auto open and close are the caller's: only a reader's toggle calls `onOpenChange`.
 * - Motion: the chevron turns a quarter on the instant tier (the `rotate` property, nothing else) and the word's color fades
 *   on the instant tier. The body appears and leaves at once: there is no entrance, since a thought that starts is not a
 *   response to the person.
 * - Semantics: a real button with aria-expanded and aria-controls, pointing at a region that is always in the DOM (empty
 *   while closed). A polite live region says "Thinking" when a thought starts and "Thought" when it ends. It stays silent
 *   for a thought loaded from history, and the reasoning is never announced as it streams.
 */
import { useEffect, useId, useRef, useState, type ComponentType, type ReactNode } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { byWorld, useDevice, useMaterial } from "@/motion";
import { THINKING_MATTE } from "@/worlds/matte/thinking";
import { THINKING_DEVICE } from "@/worlds/device/thinking";

/** How a world draws the line while it thinks: its class, and a mark before the word or something after it. */
type Look = { active: string; Mark?: ComponentType; Tail?: ComponentType };

export type ThinkingProps = {
  /** True while the agent is thinking. The line reads "Thinking" and the reasoning is open; when it turns false the line reads "Thought" and folds closed. */
  active?: boolean;
  /** Whether the reasoning is open, when you control it. Pair it with onOpenChange. The automatic open and close are then yours. */
  open?: boolean;
  /** Called with the new state when the reader toggles the line. */
  onOpenChange?: (open: boolean) => void;
  /** The reasoning: paragraphs in the small size, spaced apart. It can be empty while the first words are still on their way. */
  children?: ReactNode;
  /** Extra classes for the whole component, such as a width. */
  className?: string;
};

const PLAIN_LOOK: { active: string; Mark?: () => ReactNode; Tail?: () => ReactNode } = { active: "text-fg " };

/** The agent's reasoning as a disclosure: one grey word, and the reasoning folded under it. Open while the agent thinks, closed once it has, and always the reader's to toggle. */
export function Thinking({ active = false, open: openProp, onOpenChange, children, className = "" }: ThinkingProps) {
  const uid = useId();
  const bodyId = `${uid}-body`;
  const { coarse } = useDevice();
  const look = byWorld<Look>(useMaterial(), { press: PLAIN_LOOK, matte: THINKING_MATTE, device: THINKING_DEVICE });

  const controlled = openProp !== undefined;
  const [innerOpen, setInnerOpen] = useState(active);
  const open = controlled ? openProp : innerOpen;
  const [touched, setTouched] = useState(false);
  const [prevActive, setPrevActive] = useState(active);
  const [said, setSaid] = useState("");

  /* A thought starting or stopping is adjusted while rendering, so the first frame after the change is already right:
     a new thought starts open, and a finished one closes itself unless the reader toggled it. */
  if (active !== prevActive) {
    setPrevActive(active);
    if (active) {
      setTouched(false);
      setInnerOpen(true);
    } else if (!touched) {
      setInnerOpen(false);
    }
  }

  /* The two announcements, in words: once at the start and once at the end. Nothing for a thought that was loaded
     finished, and nothing while the reasoning streams. */
  const announced = useRef(false);
  useEffect(() => {
    if (active) {
      announced.current = true;
      setSaid("Thinking");
    } else if (announced.current) {
      announced.current = false;
      setSaid("Thought");
    }
    // Only a change of `active` is an announcement.
  }, [active]);

  function toggle() {
    const next = !open;
    setTouched(true);
    if (!controlled) setInnerOpen(next);
    onOpenChange?.(next);
  }

  return (
    <div data-state={open ? "open" : "closed"} className={"max-w-(--measure) " + className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={toggle}
        className={
          "group inline-flex max-w-full cursor-pointer items-center gap-2 rounded-control text-small font-normal select-none " +
          "matter-press [-webkit-tap-highlight-color:transparent] " +
          "pointer-coarse:h-control-md " +
          (active ? look.active : "text-fg-subtle hover:text-fg-muted pointer-coarse:active:text-fg-muted ") +
          "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
          (coarse ? "h-control-md" : "h-control-sm")
        }
      >
        {active && look.Mark ? (
          <look.Mark />
        ) : (
          <ChevronRightIcon
            className={"shrink-0 transition-[rotate] duration-(--dur-instant) ease-matter " + (open ? "rotate-90" : "rotate-0")}
          />
        )}
        <span className="min-w-0 truncate">{active ? "Thinking" : "Thought"}</span>
        {active && look.Tail && <look.Tail />}
      </button>

      {/* The region is always here, so aria-controls always points at something. */}
      <div id={bodyId}>
        {open && <div className="grid max-w-(--measure) gap-2 pt-1 pb-1 pl-6 text-small wrap-anywhere text-fg-subtle">{children}</div>}
      </div>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {said}
      </div>
    </div>
  );
}
