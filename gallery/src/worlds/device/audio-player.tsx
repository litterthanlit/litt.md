/**
 * AudioPlayer, the Device body (after the old waveform player): a frameless deck. The waveform is the scrubber.
 *
 * - Hairlines, not frames: the title and its spec along the top, a monochrome waveform with a knife-thin signal-red
 *   playhead, and at the foot a Play key beside a smoked-LCD timecode ("0:06 / 0:24"), parted by 1px hairlines.
 * - The waveform is the one slider the engine drives (audio-player.tsx): drag anywhere along it, or use the keys. It is
 *   drawn from the title, so the same clip is always the same shape. The playhead moves by transform only.
 * - Still and silent at rest. A scrub ticks one notch per twelfth, never on load.
 */
import { useMemo, useState, type PointerEvent } from "react";
import { useMotionDial } from "@/motion";
import { useSound } from "@/motion/sound";
import { fmtTime, type AudioPlayerBodyProps } from "@/components/audio-player";

const BARS = 56;

/** A seeded value in [0, 1), so a clip's waveform is stable across renders. */
function hash(n: number, salt: number) {
  let x = Math.imul(n ^ Math.imul(salt, 0x9e3779b1), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function peaksOf(title: string): number[] {
  let seed = 7;
  for (const c of title) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  return Array.from({ length: BARS }, (_, i) => {
    const norm = i / (BARS - 1);
    const env = Math.sin(norm * Math.PI) * 0.68 + 0.32;
    const phrase = 0.65 + 0.35 * Math.sin(norm * Math.PI * 5 + (seed % 7));
    return Math.min(1, Math.max(0.12, (0.18 + hash(seed, i + 19) * 0.82) * env * phrase));
  });
}

const KEY =
  "matter-target relative inline-flex h-7 min-w-14 cursor-pointer items-center justify-center gap-1.5 rounded-key px-2.5 " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "aria-pressed:shadow-(--block-press) aria-pressed:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

/** Device's audio player: title and spec, a waveform that is the scrubber, a Play key and an LCD timecode. */
export function AudioPlayerDeviceBody({ title, subtitle, playing, time, total, live, titleId, trackRef, slider, toggle, className }: AudioPlayerBodyProps) {
  const { reduced } = useMotionDial();
  const { play } = useSound();
  const peaks = useMemo(() => peaksOf(title), [title]);
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const ratio = total > 0 ? time / total : 0;

  const down = (e: PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    play("notch");
    slider.onPointerDown(e);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0) setHover(Math.floor(Math.min(0.999, Math.max(0, (e.clientX - rect.left) / rect.width)) * peaks.length));
    slider.onPointerMove(e);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    setDragging(false);
    slider.onPointerUp(e);
  };

  return (
    <div data-body="device" data-depth-part="audio-player" className={"grid w-full max-w-lg min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5 border-b border-line pb-2.5">
        <span id={titleId} className="truncate text-small font-title text-fg">
          {title}
        </span>
        {subtitle && <span className="truncate text-caption text-fg-subtle">{subtitle}</span>}
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-labelledby={titleId}
        aria-valuemin={0}
        aria-valuemax={Math.round(total)}
        aria-valuenow={Math.round(time)}
        aria-valuetext={`${fmtTime(time)} of ${fmtTime(total)}`}
        {...slider}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => setHover(null)}
        className="matter-target relative h-16 w-full min-w-0 cursor-ew-resize touch-none overflow-hidden rounded-control py-1 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <svg aria-hidden="true" viewBox={`0 0 ${BARS * 4} 56`} preserveAspectRatio="none" className="h-full w-full">
          {peaks.map((amp, i) => {
            const past = i / (BARS - 1) <= ratio;
            const half = Math.max(2.5, amp * 24);
            return (
              <line
                key={i}
                x1={i * 4 + 2}
                x2={i * 4 + 2}
                y1={28 - half}
                y2={28 + half}
                stroke="currentColor"
                strokeWidth={hover === i ? 2.1 : 1.5}
                strokeLinecap="round"
                className={past ? "text-fg" : hover === i ? "text-fg-muted" : "text-fg-subtle opacity-35"}
              />
            );
          })}
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 left-0"
          style={{ transform: `translateX(${(ratio * 100).toFixed(3)}%)`, transition: dragging || playing || reduced ? "none" : "transform var(--dur-instant) var(--ease-matter)" }}
        >
          <span className="absolute inset-y-0 left-0 w-[1.5px] -translate-x-1/2 bg-signal forced-colors:bg-[Highlight]">
            <span className="absolute top-0 -left-[2.25px] size-1.5 rounded-pill bg-signal forced-colors:bg-[Highlight]" />
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2.5 border-t border-line pt-3">
        <button
          type="button"
          data-part="key"
          aria-pressed={playing}
          aria-label={playing ? `Pause ${title}` : `Play ${title}`}
          onClick={() => {
            play("key-down");
            toggle();
          }}
          className={KEY}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 fill-current">
            <path d={playing ? "M4 3h2.8v10H4zM9.2 3H12v10H9.2z" : "M4.5 3.2 12.8 8l-8.3 4.8z"} />
          </svg>
          <span>{playing ? "Pause" : "Play"}</span>
        </button>
        <span data-part="lcd" className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border" style={{ backgroundImage: "var(--lcd)" }}>
          <span aria-hidden="true" data-part="light" className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + (playing ? "bg-signal" : "bg-field-ink/25")} />
          <span>
            {fmtTime(time)} / {fmtTime(total)}
          </span>
        </span>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </div>
  );
}
