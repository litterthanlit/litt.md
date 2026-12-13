/**
 * Copy button, the Device body: two faces, one per finish (Nick, 2026-12-07: "I love both").
 *
 * - Silver (data-finish="silver" on <html>): the player's own, the contract's default body. A key beside a line of LCD
 *   glass; a copy runs the glitch wave through the command and the key's glyph turns to a check.
 * - Screen (the default finish), after the Device studies: the command on a white field after a quiet prompt, and one
 *   key in the selection blue (--select, its ink --select-ink) that reads Copy with its glyph. A copy turns the glyph to
 *   a check (opacity and scale on the responsive tier) and the word to Copied for the hold, then both go back by
 *   themselves. The key sinks its 2px onto its skirt when pressed.
 * - Nothing moves on its own (R4). A failed copy selects the command so it can be copied by hand, as the contract says.
 */
import { useEffect, useRef } from "react";
import { useFinish } from "@/motion";
import { CopyButtonPressBody, type CopyButtonBodyProps } from "@/components/copy-button";

const glyph = "col-start-1 row-start-1 size-4 transition-[opacity,scale] duration-(--dur-responsive) ease-responsive motion-reduce:transition-none";

function ScreenFace({ label, shown, state, onPress, className }: CopyButtonBodyProps) {
  const line = useRef<HTMLElement>(null);
  useEffect(() => {
    if (state === "failed" && line.current) window.getSelection()?.selectAllChildren(line.current);
  }, [state]);
  const done = state === "copied";
  return (
    <span data-body="device" className={"inline-flex w-full max-w-lg items-center gap-2 text-body " + className}>
      <span data-part="screen" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-control bg-block px-3 py-2.5 shadow-[var(--window-rim),inset_0_0_0_1px_var(--line-strong)]">
        <span aria-hidden="true" className="font-mono text-small text-fg-muted select-none">
          $
        </span>
        <code ref={line} className="min-w-0 flex-1 font-mono text-small break-all text-fg">
          {shown}
        </code>
      </span>
      <button
        type="button"
        data-part="key"
        aria-label={label}
        onClick={onPress}
        className={
          "matter-target relative inline-flex h-11 min-w-28 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-control bg-select px-4 text-caption font-title text-select-ink select-none shadow-(--key-lift) forced-colors:border " +
          "[text-transform:var(--label-case)] [letter-spacing:var(--label-tracking)] [-webkit-tap-highlight-color:transparent] " +
          "transition-[transform,box-shadow] duration-(--dur-instant) ease-matter active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        }
      >
        <span aria-hidden="true" className="grid place-items-center">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" className={glyph + (done ? " scale-50 opacity-0" : " scale-100 opacity-100")}>
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
            <path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5" />
          </svg>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={glyph + (done ? " scale-100 opacity-100" : " scale-50 opacity-0")}>
            <path d="m3 8.5 3.2 3L13 4.5" />
          </svg>
        </span>
        <span aria-hidden="true">{done ? "Copied" : "Copy"}</span>
      </button>
    </span>
  );
}

/** Device's copy button: the LCD glitch wave on Silver, a white field and a blue key on Screen. */
export function CopyButtonDeviceBody(props: CopyButtonBodyProps) {
  return useFinish() === "silver" ? <CopyButtonPressBody {...props} /> : <ScreenFace {...props} />;
}
