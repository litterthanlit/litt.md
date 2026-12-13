/**
 * WaveformPlayer: a frameless Device hardware audio & clip deck modeled on litterthanlit/components.
 *
 * - Frameless hairlines: track title and spec along the top, an interactive monochrome waveform with a knife-thin
 *   signal-red playhead in the middle, and sculpted 2px-skirt micro-keycaps beside a compact smoked-LCD timecode
 *   pill at the foot—parted only by 1px hairlines (`border-line`).
 * - Direct manipulation: drag anywhere along the waveform (1:1 pointer capture) or step with arrow keys to scrub.
 *   The red playhead moves via `transform: translateX(...)` inside a clipped track—never animating width or left.
 * - Sound & R4: completely silent and still at rest. Playback and Web Audio detents (`key-down`, `notch`) start only
 *   in response to a real hand, clamp frame delta time so clocks never go negative, and stop cleanly at the end.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useMotionDial } from "@/motion";
import { useSound } from "@/motion/sound";

export type WaveformTake = {
  /** Unique take identifier. */
  id: string;
  /** Take title or filename shown in the top hairline bar (e.g. "take_1191.wav"). */
  title: string;
  /** Quiet technical spec shown beside or below the title (e.g. "48 kHz · 24 bit · Mono"). */
  spec?: string;
  /** Total clip length in seconds. */
  lengthSec: number;
  /** Deterministic numeric seed used to generate stable monochrome waveform peaks when `peaks` is omitted. */
  seed?: number;
  /** Optional normalized peak values in [0, 1]. */
  peaks?: number[];
  /** Optional initial playhead position in seconds. */
  initialTime?: number;
};

export type WaveformPlayerProps = {
  /** One or more audio takes to scrub and play. Defaults to a three-take field recording session. */
  takes?: WaveformTake[];
  /** Controlled active take id. */
  takeId?: string;
  /** Initial take id when uncontrolled. */
  defaultTakeId?: string;
  /** Called when the user steps to another take via Prev/Next. */
  onTakeChange?: (id: string) => void;
  /** Called whenever the playhead moves (in seconds). */
  onTimeChange?: (seconds: number, take: WaveformTake) => void;
  /** Accessible name for the waveform scrubber. Defaults to "Audio position". */
  label?: string;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_WAVEFORM_TAKES: WaveformTake[] = [
  { id: "1191", title: "take_1191.wav", spec: "48 kHz · 24 bit · Mono", lengthSec: 24, seed: 1191, initialTime: 6.4 },
  { id: "1188", title: "take_1188.wav", spec: "48 kHz · 24 bit · Mono", lengthSec: 18, seed: 1188, initialTime: 3.2 },
  { id: "1194", title: "room_tone_kitchen.wav", spec: "48 kHz · 24 bit · Stereo", lengthSec: 32, seed: 1194, initialTime: 9.0 },
];

const BAR_COUNT = 56;
const SPEEDS = [1, 1.5, 2] as const;

/** Deterministic seeded value in [0, 1) so waveform geometry stays stable across renders. */
function hashSeed(n: number, salt: number) {
  let x = Math.imul(n ^ Math.imul(salt, 0x9e3779b1), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function peaksFor(take: WaveformTake): number[] {
  if (take.peaks && take.peaks.length > 0) return take.peaks;
  const seed = take.seed ?? 1191;
  return Array.from({ length: BAR_COUNT }, (_, i) => {
    const norm = i / (BAR_COUNT - 1);
    const env = Math.sin(norm * Math.PI) * 0.68 + 0.32;
    const phrase = 0.65 + 0.35 * Math.sin(norm * Math.PI * 5 + (seed % 7));
    return Math.min(1, Math.max(0.12, (0.18 + hashSeed(seed, i + 19) * 0.82) * env * phrase));
  });
}

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

const MICRO_KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "aria-pressed:shadow-(--block-press) aria-pressed:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

/** Frameless Device waveform scrubber with signal-red playhead, sculpted micro-keycaps, and smoked-LCD timecode pill. */
export function WaveformPlayer({
  takes = DEFAULT_WAVEFORM_TAKES,
  takeId: controlledId,
  defaultTakeId,
  onTakeChange,
  onTimeChange,
  label = "Audio position",
  className = "",
}: WaveformPlayerProps) {
  const uid = useId();
  const { reduced } = useMotionDial();
  const { play } = useSound();

  const [innerId, setInnerId] = useState(defaultTakeId ?? takes[0]?.id ?? "");
  const activeId = controlledId ?? innerId;
  const activeIdx = Math.max(0, takes.findIndex((t) => t.id === activeId));
  const take = takes[activeIdx] ?? takes[0]!;

  const [time, setTime] = useState<number>(() => Math.min(take.lengthSec, Math.max(0, take.initialTime ?? 0)));
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [live, setLive] = useState("");

  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const lastBucketRef = useRef<number>(-1);
  const speed = SPEEDS[speedIdx] ?? 1;
  const peaks = peaksFor(take);
  const duration = Math.max(1, take.lengthSec);
  const clampedTime = Math.min(duration, Math.max(0, time));
  const ratio = clampedTime / duration;

  /* Advance playback strictly while `playing` is true (never on mount). */
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      setTime((prev) => {
        const next = prev + dt * speed;
        if (next >= duration) {
          setPlaying(false);
          setLive(`${take.title} finished at ${formatTime(duration)}.`);
          return duration;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, duration, take.title]);

  function commitTime(nextSeconds: number, withNotch = false) {
    const clamped = Math.min(duration, Math.max(0, nextSeconds));
    setTime(clamped);
    onTimeChange?.(clamped, take);
    if (withNotch) {
      const bucket = Math.floor((clamped / duration) * 12);
      if (bucket !== lastBucketRef.current) {
        lastBucketRef.current = bucket;
        play("notch");
      }
    }
  }

  function scrubFromClientX(clientX: number, withNotch: boolean) {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    commitTime(pct * duration, withNotch);
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX, true);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const el = trackRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        const pct = Math.min(0.999, Math.max(0, (e.clientX - rect.left) / rect.width));
        setHoverIdx(Math.floor(pct * peaks.length));
      }
    }
    if (!draggingRef.current) return;
    scrubFromClientX(e.clientX, true);
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setLive(`${take.title} at ${formatTime(clampedTime)}.`);
  }

  function togglePlay() {
    play("key-down");
    if (!playing && clampedTime >= duration - 0.05) {
      setTime(0);
    }
    setPlaying((p) => {
      const next = !p;
      setLive(next ? `Playing ${take.title}.` : `Paused ${take.title} at ${formatTime(clampedTime)}.`);
      return next;
    });
  }

  function stepTake(delta: -1 | 1) {
    play("key-down");
    if (takes.length <= 1) {
      commitTime(delta < 0 ? 0 : duration);
      setLive(delta < 0 ? "Rewound to start." : "Skipped to end.");
      return;
    }
    /* Pressing Previous past 2s rewinds the current take first, matching hardware decks. */
    if (delta < 0 && clampedTime > 2) {
      commitTime(0);
      setLive(`Rewound ${take.title} to 0:00.`);
      return;
    }
    const nextIdx = (activeIdx + delta + takes.length) % takes.length;
    const nextTake = takes[nextIdx]!;
    if (controlledId === undefined) setInnerId(nextTake.id);
    onTakeChange?.(nextTake.id);
    setPlaying(false);
    setTime(Math.min(nextTake.lengthSec, Math.max(0, nextTake.initialTime ?? 0)));
    setLive(`Loaded ${nextTake.title}, take ${nextIdx + 1} of ${takes.length}.`);
  }

  function cycleSpeed() {
    play("notch");
    const next = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(next);
    setLive(`Playback speed ${SPEEDS[next]}x.`);
  }

  function onSliderKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? 5 : 1;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      play("notch");
      commitTime(clampedTime + step);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      play("notch");
      commitTime(clampedTime - step);
    } else if (e.key === "Home") {
      e.preventDefault();
      play("notch");
      commitTime(0);
    } else if (e.key === "End") {
      e.preventDefault();
      play("notch");
      commitTime(duration);
    } else if (e.key === " ") {
      e.preventDefault();
      togglePlay();
    }
  }

  return (
    <div data-body="device" className={"grid w-full max-w-lg min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar: take name, technical spec, and index */}
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2.5">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span id={`${uid}-title`} className="truncate text-small font-title text-fg">
            {take.title}
          </span>
          {take.spec && <span className="truncate text-caption text-fg-subtle">{take.spec}</span>}
        </div>
        {takes.length > 1 && (
          <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
            {String(activeIdx + 1).padStart(2, "0")} / {String(takes.length).padStart(2, "0")}
          </span>
        )}
      </div>

      {/* Interactive waveform scrubber with knife-thin signal-red playhead */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label}: ${take.title}`}
        aria-valuemin={0}
        aria-valuemax={duration}
        aria-valuenow={Math.round(clampedTime)}
        aria-valuetext={`${formatTime(clampedTime)} of ${formatTime(duration)}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => setHoverIdx(null)}
        onKeyDown={onSliderKeyDown}
        className="matter-target relative h-16 w-full min-w-0 cursor-ew-resize touch-none overflow-hidden rounded-control py-1 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${peaks.length * 4} 56`}
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          {peaks.map((amp, i) => {
            const norm = i / Math.max(1, peaks.length - 1);
            const past = norm <= ratio;
            const hovered = hoverIdx === i;
            const half = Math.max(2.5, amp * 24);
            return (
              <line
                key={i}
                x1={i * 4 + 2}
                x2={i * 4 + 2}
                y1={28 - half}
                y2={28 + half}
                stroke="currentColor"
                strokeWidth={hovered ? 2.1 : 1.5}
                strokeLinecap="round"
                className={past ? "text-fg" : hovered ? "text-fg-muted" : "text-fg-subtle opacity-35"}
              />
            );
          })}
        </svg>

        {/* Signal-red playhead positioned strictly with transform inside full-width overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 left-0"
          style={{
            transform: `translateX(${(ratio * 100).toFixed(3)}%)`,
            transition: draggingRef.current || playing || reduced ? "none" : "transform var(--dur-instant) var(--ease-matter)",
          }}
        >
          <span className="absolute inset-y-0 left-0 w-[1.5px] -translate-x-1/2 bg-signal forced-colors:bg-[Highlight]">
            <span className="absolute top-0 -left-[2.25px] size-1.5 rounded-pill bg-signal forced-colors:bg-[Highlight]" />
          </span>
        </div>
      </div>

      {/* Footer hairline: sculpted micro-keycap transport + compact smoked-LCD timecode pill */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2.5 border-t border-line pt-3">
        <div className="flex items-center gap-1.5" role="group" aria-label="Transport controls">
          <button
            type="button"
            data-part="key"
            aria-label={takes.length > 1 ? "Previous take" : "Rewind to start"}
            onClick={() => stepTake(-1)}
            className={MICRO_KEY + " w-8 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-current">
              <path d="M3.5 3.5h1.5v9H3.5zM12.5 3.8v8.4L6.2 8z" />
            </svg>
          </button>

          <button
            type="button"
            data-part="key"
            aria-pressed={playing}
            aria-label={playing ? "Pause" : "Play"}
            onClick={togglePlay}
            className={MICRO_KEY + " min-w-14 gap-1.5 px-2.5"}
          >
            {playing ? (
              <>
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 fill-current">
                  <path d="M4 3h2.8v10H4zM9.2 3H12v10H9.2z" />
                </svg>
                <span>Pause</span>
              </>
            ) : (
              <>
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 fill-current">
                  <path d="M4.5 3.2 12.8 8l-8.3 4.8z" />
                </svg>
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-part="key"
            aria-label={takes.length > 1 ? "Next take" : "Skip to end"}
            onClick={() => stepTake(1)}
            className={MICRO_KEY + " w-8 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-current">
              <path d="M11 3.5h1.5v9H11zM3.5 3.8 9.8 8l-6.3 4.2z" />
            </svg>
          </button>

          <button
            type="button"
            data-part="key"
            aria-label={`Playback speed ${speed}x`}
            onClick={cycleSpeed}
            className={MICRO_KEY + " min-w-9 px-2 tabular-nums"}
          >
            {speed}×
          </button>
        </div>

        {/* Compact smoked-glass LCD timecode pill */}
        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <span
            aria-hidden="true"
            data-part="light"
            className={
              "inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " +
              (playing ? "bg-signal" : "bg-field-ink/25")
            }
          />
          <span>
            {formatTime(clampedTime)} / {formatTime(duration)}
          </span>
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
