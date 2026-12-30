/**
 * AudioPlayer, the Device body: a frameless tape deck on the body.
 *
 * - The waveform is the scrubber. Bars passed turn ink, and while the clip plays or a hand holds it the wave swells
 *   where the sound is, and the head in it lights orange (`data-part="light"`). At rest the head is ink. A pointer over
 *   the wave swells it a little where a press would land.
 * - The Play key sits in a well and stays down with its light while the clip plays.
 * - The waveform is the one slider the engine drives (audio-player.tsx): drag anywhere along it, or use the keys. It is
 *   drawn from the title, so the same clip is always the same shape. Only transforms move.
 * - Still and silent at rest. Under reduced motion nothing eases.
 */
import { useMemo, useState, type PointerEvent } from "react";
import { useMotionDial } from "@/motion";
import { useSound } from "@/motion/sound";
import { fmtTime, type AudioPlayerBodyProps } from "@/components/audio-player";

const BARS = 56;
/** How far either side of the head (as a share of the clip) the wave swells. */
const REACH = 0.045;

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

/* The key: a face on its skirt in a well. Held or latched it sinks the whole press depth and its face steps darker. */
const KEY_FACE =
  "relative grid h-10 w-16 place-items-center rounded-[calc(var(--radius-control)-2px)] bg-block shadow-(--key-lift) " +
  "transition-[translate,background-color] duration-(--dur-instant) ease-matter forced-colors:border";
const KEY_DOWN = " translate-y-(--press-depth) bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] shadow-(--block-press)";
const KEY_UP =
  " group-hover/play:bg-(--block-hover) group-active/play:translate-y-(--press-sink) group-active/play:shadow-(--block-press)";
const LIT = "bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] forced-colors:bg-[Highlight]";

/** Device's audio player: the title, a waveform that is the scrubber, a Play key and the time. */
export function AudioPlayerDeviceBody({ title, subtitle, playing, time, total, live, titleId, trackRef, slider, toggle, className }: AudioPlayerBodyProps) {
  const { reduced } = useMotionDial();
  const { play } = useSound();
  const peaks = useMemo(() => peaksOf(title), [title]);
  const [hover, setHover] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const ratio = total > 0 ? time / total : 0;
  const lit = playing || held;
  const eases = reduced ? "" : " transition-[scale,background-color] duration-(--dur-instant) ease-matter";

  const down = (e: PointerEvent<HTMLDivElement>) => {
    setHeld(true);
    play("notch");
    slider.onPointerDown(e);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && e.pointerType === "mouse") setHover(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
    slider.onPointerMove(e);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    setHeld(false);
    slider.onPointerUp(e);
  };
  const near = (x: number, at: number) => Math.exp(-(((x - at) / REACH) ** 2));

  return (
    <div data-body="device" data-depth-part="audio-player" className={"grid w-full max-w-lg min-w-0 gap-4 text-fg " + className}>
      <p className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <span id={titleId} className="max-w-full truncate text-small font-title text-fg">
          {title}
        </span>
        {subtitle && <span className="truncate text-caption text-fg-muted">{subtitle}</span>}
      </p>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={`Playback position for ${title}`}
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
        className="matter-target relative h-16 w-full min-w-0 cursor-ew-resize touch-pan-y rounded-control select-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-between">
          {peaks.map((amp, i) => {
            const x = (i + 0.5) / BARS;
            const swell = Math.max(lit ? near(x, ratio) : 0, hover === null || lit ? 0 : near(x, hover) * 0.6);
            return (
              <span
                key={i}
                className={"h-15 w-0.75 shrink-0 rounded-pill forced-color-adjust-none" + eases + (x <= ratio ? " bg-fg forced-colors:bg-[Highlight]" : " bg-[color-mix(in_oklab,var(--fg)_30%,transparent)] forced-colors:bg-[CanvasText]")}
                style={{ scale: `${(1 + swell * 0.35).toFixed(3)} ${Math.min(1, amp * 0.72 + swell * 0.42).toFixed(3)}` }}
              />
            );
          })}
        </span>
        {/* The head travels by moving a full-width layer, so only a transform changes. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip [overflow-clip-margin:8px]">
          <span className="absolute inset-0" style={{ transform: `translateX(${(ratio * 100).toFixed(3)}%)` }}>
            <span data-part={lit ? "light" : undefined} className={"absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 rounded-pill forced-color-adjust-none " + (lit ? LIT : "bg-fg forced-colors:bg-[Highlight]")} />
          </span>
        </span>
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <span data-part="well" className="inline-flex rounded-control bg-tray p-0.5 pb-1 shadow-(--tray-shade) forced-colors:border">
          <button
            type="button"
            aria-pressed={playing}
            aria-label={playing ? `Pause ${title}` : `Play ${title}`}
            onClick={() => {
              play(playing ? "key-up" : "key-down");
              toggle();
            }}
            className="matter-target group/play relative block cursor-pointer rounded-[calc(var(--radius-control)-2px)] [-webkit-tap-highlight-color:transparent] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
          >
            <span data-part="key" className={KEY_FACE + (playing ? KEY_DOWN : KEY_UP)}>
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current">
                <path d={playing ? "M4.5 3h2.4v10H4.5zM9.1 3h2.4v10H9.1z" : "M4.5 2.6v10.8L13 8z"} />
              </svg>
              {playing && <span aria-hidden="true" data-part="light" className={"absolute bottom-1 left-1/2 h-0.75 w-3.5 -translate-x-1/2 rounded-pill " + LIT} />}
            </span>
          </button>
        </span>
        <span className="shrink-0 text-small tabular-nums text-fg-muted">
          <span className="font-title text-fg">{fmtTime(time)}</span> / {fmtTime(total)}
        </span>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </div>
  );
}
