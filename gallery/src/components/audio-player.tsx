/**
 * AudioPlayer, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): play and scrub a short track, studio take
 * or voice note. The card is the bar.
 *
 * - One line, 64px tall: a flat Play/Pause glyph (44px target), the track title with its quiet subtitle inline, and the
 *   remaining time (tabular, "−0:28") on the right.
 * - The surface is the state: as it plays a faint blue fill sweeps across the card from the left and a 2px blue line runs
 *   along its bottom edge to the same width. Nothing else is added to show progress.
 * - Dragging or clicking anywhere on the card scrubs 1:1 with pointer capture. The card is one native-semantics slider
 *   (role="slider", name and value text); Space/Enter play and pause, arrows seek, Home/End jump.
 * - Plays a real `src` audio file when given, or runs a built-in clock (with an optional soft Web Audio ambient motif
 *   when `synth` is true and a human presses Play — never on load or during self-run).
 * - Progress follows the clock with no easing, so reduced motion changes nothing about it. Forced colors keeps a border.
 */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import { PauseIcon, PlayIcon } from "./icons";

export type AudioPlayerProps = {
  /** Track or clip title, e.g. "Kyoto rain, take 3". */
  title: string;
  /** Quiet detail under the title, e.g. "Field recording · Tape". */
  subtitle?: string;
  /** Optional audio file URL. When omitted, the player runs its built-in clock. */
  src?: string;
  /** Track length in seconds when no `src` is given (or before metadata loads). Default 42. */
  length?: number;
  /** Controlled playing state. Pair with `onPlayingChange`. */
  playing?: boolean;
  /** Starting playing state when uncontrolled. Default false. */
  defaultPlaying?: boolean;
  /** Fires when playback starts or pauses. */
  onPlayingChange?: (playing: boolean) => void;
  /** Controlled playhead position in seconds. Pair with `onTimeChange`. */
  currentTime?: number;
  /** Starting playhead position in seconds when uncontrolled. Default 0. */
  defaultTime?: number;
  /** Fires when the playhead moves (scrubbing or playback). */
  onTimeChange?: (seconds: number) => void;
  /** Play a gentle built-in Web Audio motif when `src` is omitted and the user presses Play. Default false. */
  synth?: boolean;
  className?: string;
};

function fmtTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

/* Soft pentatonic motif (C major 9 / F major 7) played gently at -18 dBFS when `synth` is enabled by hand. */
const MOTIF_HZ = [261.63, 329.63, 392.0, 493.88, 440.0, 349.23, 392.0, 293.66];

/** Flat's mini audio player: one line where the card is the bar, a flat Play/Pause glyph, the title, and the time left. */
export function AudioPlayer({
  title,
  subtitle,
  src,
  length = 42,
  playing: controlledPlaying,
  defaultPlaying = false,
  onPlayingChange,
  currentTime: controlledTime,
  defaultTime = 0,
  onTimeChange,
  synth = false,
  className = "",
}: AudioPlayerProps) {
  const { reduced } = useMotionDial();
  const swap = useTransition("responsive");
  const titleId = useId();

  const [ownPlaying, setOwnPlaying] = useState(defaultPlaying);
  const isPlaying = controlledPlaying !== undefined ? controlledPlaying : ownPlaying;

  const [ownTime, setOwnTime] = useState(() => Math.max(0, Math.min(length, defaultTime)));
  const [mediaLength, setMediaLength] = useState<number | null>(null);
  const total = Math.max(1, mediaLength ?? length);
  const time = Math.max(0, Math.min(total, controlledTime !== undefined ? controlledTime : ownTime));

  const [live, setLive] = useState("");
  const dragging = useRef(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<{ ctx: AudioContext; timer: number; step: number } | null>(null);

  const setPlaying = useCallback(
    (next: boolean, announce = true) => {
      if (controlledPlaying === undefined) setOwnPlaying(next);
      onPlayingChange?.(next);
      if (announce) setLive(next ? `Playing ${title}` : `Paused ${title}`);
    },
    [controlledPlaying, onPlayingChange, title],
  );

  const setTime = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(total, next));
      if (controlledTime === undefined) setOwnTime(clamped);
      onTimeChange?.(clamped);
      if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
        if (Math.abs(audioRef.current.currentTime - clamped) > 0.15) {
          audioRef.current.currentTime = clamped;
        }
      }
    },
    [controlledTime, onTimeChange, total],
  );

  /* Optional real <audio> synchronization when `src` is provided. */
  useEffect(() => {
    if (!src) {
      audioRef.current?.pause();
      audioRef.current = null;
      setMediaLength(null);
      return;
    }
    const el = new Audio(src);
    el.preload = "metadata";
    const onMeta = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) setMediaLength(el.duration);
    };
    const onTime = () => {
      if (!dragging.current) {
        if (controlledTime === undefined) setOwnTime(el.currentTime);
        onTimeChange?.(el.currentTime);
      }
    };
    const onEnded = () => {
      setPlaying(false, false);
      setTime(0);
    };
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnded);
    audioRef.current = el;
    return () => {
      el.pause();
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnded);
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) el.play().catch(() => setPlaying(false, false));
    else el.pause();
  }, [isPlaying, setPlaying]);

  /* Built-in playback clock when no `src` is passed. */
  const timeRef = useRef(time);
  timeRef.current = time;
  const setTimeRef = useRef(setTime);
  setTimeRef.current = setTime;

  useEffect(() => {
    if (src || !isPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!dragging.current) {
        const next = timeRef.current + dt;
        if (next >= total) {
          setPlaying(false, false);
          setTimeRef.current(0);
          return;
        }
        setTimeRef.current(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [src, isPlaying, total, setPlaying]);

  /* Optional gentle Web Audio ambient notes while playing (only when `synth` is true and no `src`). */
  const stopSynth = useCallback(() => {
    const s = synthRef.current;
    if (!s) return;
    window.clearInterval(s.timer);
    s.ctx.close().catch(() => {});
    synthRef.current = null;
  }, []);

  useEffect(() => {
    if (!synth || src || !isPlaying) {
      stopSynth();
      return;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const playNote = (hz: number) => {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(hz, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(920, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.75);
    };
    let step = Math.floor(time) % MOTIF_HZ.length;
    playNote(MOTIF_HZ[step]!);
    const timer = window.setInterval(() => {
      step = (step + 1) % MOTIF_HZ.length;
      playNote(MOTIF_HZ[step]!);
    }, 640);
    synthRef.current = { ctx, timer, step };
    return stopSynth;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [synth, src, isPlaying, stopSynth]);

  const timeFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return time;
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return frac * total;
  };

  const onTrackDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    setTime(timeFromClientX(e.clientX));
    e.currentTarget.focus({ preventScroll: true });
  };

  const onTrackMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    setTime(timeFromClientX(e.clientX));
  };

  const endTrack = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    dragging.current = false;
  };

  const onTrackKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 1 : 5;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      setTime(time + step);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      setTime(time - step);
    } else if (e.key === "Home") {
      e.preventDefault();
      setTime(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setTime(total);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setPlaying(!isPlaying);
    }
  };

  const progress = total > 0 ? time / total : 0;
  const pct = `${(progress * 100).toFixed(3)}%`;

  return (
    <div data-depth-part="audio-player" className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-labelledby={titleId}
        data-part="paper"
        data-playing={isPlaying || undefined}
        className="matter-paper relative flex h-16 items-center gap-3 overflow-hidden rounded-surface bg-surface-1 py-0 pr-5 pl-3 text-fg forced-colors:border has-[[role=slider]:focus-visible]:outline-2 has-[[role=slider]:focus-visible]:outline-offset-2 has-[[role=slider]:focus-visible]:outline-focus"
      >
        {/* The card's own state: a faint fill and a 2px line, both as wide as the elapsed time. */}
        <span aria-hidden="true" data-fill style={{ width: pct }} className="pointer-events-none absolute inset-y-0 left-0" />
        <span aria-hidden="true" data-line style={{ width: pct }} className="pointer-events-none absolute bottom-0 left-0 h-0.5 bg-fg" />

        {/* The whole card is the scrubber; the play button sits above it. */}
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={`Playback position for ${title}`}
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${fmtTime(time)} of ${fmtTime(total)}`}
          onPointerDown={onTrackDown}
          onPointerMove={onTrackMove}
          onPointerUp={endTrack}
          onPointerCancel={endTrack}
          onKeyDown={onTrackKey}
          className="absolute inset-0 z-[2] cursor-ew-resize touch-pan-y outline-none select-none [-webkit-tap-highlight-color:transparent]"
        />

        <button
          type="button"
          data-part="pill"
          aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
          aria-pressed={isPlaying}
          onClick={() => setPlaying(!isPlaying)}
          className="matter-target relative z-[3] grid size-11 shrink-0 cursor-pointer place-items-center rounded-pill text-fg transition-[opacity,transform] duration-(--dur-instant) ease-matter hover:opacity-70 motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]"
        >
          <AnimatePresence mode="wait" initial={false}>
            {isPlaying ? (
              <motion.span
                key="pause"
                initial={reduced ? false : { opacity: 0, scale: 0.78 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.78 }}
                transition={swap}
                className="grid place-items-center"
              >
                <PauseIcon size={18} />
              </motion.span>
            ) : (
              <motion.span
                key="play"
                initial={reduced ? false : { opacity: 0, scale: 0.78 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.78 }}
                transition={swap}
                className="grid translate-x-[1px] place-items-center"
              >
                <PlayIcon size={18} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <div className="pointer-events-none relative z-[1] flex min-w-0 flex-1 items-baseline gap-2 overflow-hidden whitespace-nowrap">
          <p id={titleId} className="max-w-full shrink-0 truncate text-body font-label text-fg">
            {title}
          </p>
          {subtitle && <p className="min-w-0 truncate text-small text-fg-muted">{subtitle}</p>}
        </div>

        <p className="pointer-events-none relative z-[1] shrink-0 text-small tabular-nums text-fg-muted">
          <span aria-hidden="true">−</span>
          <span className="sr-only">minus </span>
          {fmtTime(Math.ceil(total - time))}
        </p>

        <p role="status" aria-live="polite" className="sr-only">
          {live}
        </p>
      </section>
    </div>
  );
}
