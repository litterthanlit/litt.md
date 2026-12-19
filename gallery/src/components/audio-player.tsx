/**
 * AudioPlayer: play and scrub one clip, a studio take or a voice note. The scrubber is the surface the clip is drawn on.
 *
 * - The engine is here and the body is the world's. One slider (role="slider", name and value text) takes a drag or a click
 *   anywhere and scrubs 1:1 with pointer capture; Space/Enter play and pause, arrows seek, Home/End jump.
 * - Depth's body (below): the card is the bar. One line, 64px tall: a flat Play/Pause glyph (44px target), the title with its
 *   quiet subtitle inline, and the time left on the right ("−0:28"). As it plays a faint blue fill sweeps across the card
 *   from the left and a 2px line runs along its bottom edge to the same width. Nothing else shows progress.
 * - Device's body (worlds/device/audio-player.tsx): the waveform is the scrubber. A hairline deck: the title and spec on
 *   top, a monochrome waveform with a signal-red playhead, a Play key and a smoked-LCD timecode.
 * - Plays a real `src` audio file when given, or runs a built-in clock with a soft Web Audio motif that sounds only after
 *   a hand presses Play, never on load.
 * - Progress follows the clock with no easing, so reduced motion changes nothing about it. Forced colors keeps a border.
 */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { byWorld, useMaterial, useMotionDial, useTransition } from "@/motion";
import { AudioPlayerDeviceBody } from "@/worlds/device/audio-player";
import { PauseIcon, PlayIcon } from "./icons";

export type AudioPlayerProps = {
  /** Track or clip title, e.g. "Kyoto rain, take 3". */
  title: string;
  /** Quiet detail beside the title, e.g. "Field recording · Tape". */
  subtitle?: string;
  /** Optional audio file URL. When omitted, the player runs its built-in clock and a soft motif. */
  src?: string;
  /** Track length in seconds when no `src` is given (or before metadata loads). Default 42. */
  length?: number;
  /** Starting playhead position in seconds. Default 0. */
  defaultTime?: number;
  className?: string;
};

/** What a body draws a player from: the clock, the slider's handlers and the words. A body spreads nothing else and carries data-body. */
export type AudioPlayerBodyProps = {
  title: string;
  subtitle?: string;
  playing: boolean;
  /** The playhead, in seconds. */
  time: number;
  /** The clip's length, in seconds. */
  total: number;
  /** Said once in a polite status. */
  live: string;
  titleId: string;
  /** Goes on the one slider. */
  trackRef: React.RefObject<HTMLDivElement | null>;
  slider: {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: PointerEvent<HTMLDivElement>) => void;
    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
  };
  toggle: () => void;
  className: string;
};

export function fmtTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

/* Soft pentatonic motif (C major 9 / F major 7) played gently at -18 dBFS once a hand presses Play. */
const MOTIF_HZ = [261.63, 329.63, 392.0, 493.88, 440.0, 349.23, 392.0, 293.66];

/** Play and scrub one clip: a card that is its own bar in Depth, a waveform deck in Device. */
export function AudioPlayer({ title, subtitle, src, length = 42, defaultTime = 0, className = "" }: AudioPlayerProps) {
  const view = useAudioPlayer({ title, src, length, defaultTime });
  const Body = byWorld(useMaterial(), { press: AudioPlayerDepthBody, device: AudioPlayerDeviceBody });
  return <Body {...view} subtitle={subtitle} className={className} />;
}

function useAudioPlayer({ title, src, length, defaultTime }: Pick<AudioPlayerProps, "title" | "src"> & { length: number; defaultTime: number }) {
  const titleId = useId();

  const [isPlaying, setOwnPlaying] = useState(false);
  const [time, setOwnTime] = useState(() => Math.max(0, Math.min(length, defaultTime)));
  const [mediaLength, setMediaLength] = useState<number | null>(null);
  const total = Math.max(1, mediaLength ?? length);

  const [live, setLive] = useState("");
  const dragging = useRef(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<{ ctx: AudioContext; timer: number; step: number } | null>(null);

  const setPlaying = useCallback(
    (next: boolean, announce = true) => {
      setOwnPlaying(next);
      if (announce) setLive(next ? `Playing ${title}` : `Paused ${title}`);
    },
    [title],
  );

  const setTime = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(total, next));
      setOwnTime(clamped);
      if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
        if (Math.abs(audioRef.current.currentTime - clamped) > 0.15) {
          audioRef.current.currentTime = clamped;
        }
      }
    },
    [total],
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
        setOwnTime(el.currentTime);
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

  /* Optional gentle Web Audio ambient notes while playing (only with no `src`, and only once a hand has pressed Play). */
  const stopSynth = useCallback(() => {
    const s = synthRef.current;
    if (!s) return;
    window.clearInterval(s.timer);
    s.ctx.close().catch(() => {});
    synthRef.current = null;
  }, []);

  useEffect(() => {
    if (src || !isPlaying) {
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
  }, [src, isPlaying, stopSynth]);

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

  return {
    title,
    playing: isPlaying,
    time,
    total,
    live,
    titleId,
    trackRef,
    slider: { onPointerDown: onTrackDown, onPointerMove: onTrackMove, onPointerUp: endTrack, onPointerCancel: endTrack, onKeyDown: onTrackKey },
    toggle: () => setPlaying(!isPlaying),
  };
}

/** Depth's body: the card is the bar. */
function AudioPlayerDepthBody({ title, subtitle, playing: isPlaying, time, total, live, titleId, trackRef, slider, toggle, className }: AudioPlayerBodyProps) {
  const { reduced } = useMotionDial();
  const swap = useTransition("responsive");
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
          {...slider}
          className="absolute inset-0 z-[2] cursor-ew-resize touch-pan-y outline-none select-none [-webkit-tap-highlight-color:transparent]"
        />

        <button
          type="button"
          data-part="pill"
          aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
          aria-pressed={isPlaying}
          onClick={toggle}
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
