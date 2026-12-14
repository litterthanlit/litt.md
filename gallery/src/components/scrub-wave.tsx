/**
 * ScrubWave, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): a waveform you drag or tap to move through
 * a short sound, with a tiny tone sequence of its own to play, on one white paper.
 *
 * - The waveform is drawn from a seed, so the same seed is always the same shape. The part already played is in the ink and the rest is
 *   in the grey bubble; the edge between them is the playhead, and it follows the hand one to one while you drag.
 * - A tap on the waveform seeks there. Drag to scrub. While playing, scrubbing seeks: the clock waits under your
 *   finger and carries on from where you let go. Escape while dragging puts the playhead back where the press found it.
 * - The Play/Pause button runs a built-in Web Audio tone sequence (a soft pentatonic note per beat, louder where the
 *   waveform is taller) so the playhead moves in time with something you can hear. Nothing sounds until you press Play,
 *   and `sound={false}` keeps the playhead moving without any audio.
 * - The time reads as one figure, "0:12 / 0:48", the elapsed time in ink and the length muted.
 * - Accessibility: the waveform is role="slider" with a spoken time; arrows seek (Shift for one second), Home and End,
 *   Space and Enter play or pause. The Play button is a real button with aria-pressed. Reduced motion keeps scrubbing
 *   and playback; nothing else moves.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import { useMotionDial, useTransition } from "@/motion";
import { useHand } from "@/motion/hand";
import { PauseIcon, PlayIcon } from "./icons";

export type ScrubWaveProps = {
  /** Accessible name of the sound, such as "Voice note". Used by the button and the slider. */
  label: string;
  /** Any whole number: the same seed always draws the same waveform and plays the same tones. Defaults to 7. */
  seed?: number;
  /** Length of the sound in seconds. Defaults to 48. */
  length?: number;
  /** How many bars the waveform has. Defaults to 56. */
  bars?: number;
  /** Starting playhead in seconds. Defaults to 0. */
  defaultTime?: number;
  /** Start playing on mount. A browser keeps audio locked until a press, so this runs the playhead silently until then. Defaults to false. */
  defaultPlaying?: boolean;
  /** Play the built-in tones when playing. Defaults to true. Nothing ever sounds before a press on Play or a key. */
  sound?: boolean;
  /** Called with the playhead in whole seconds each time the second changes (playing, scrubbing or keyed). */
  onTimeChange?: (seconds: number) => void;
  /** Called when playback starts or stops, including when it reaches the end. */
  onPlayingChange?: (playing: boolean) => void;
  /** Extra classes on the root wrapper. */
  className?: string;
};

/** Seconds per tone. */
const BEAT = 0.5;
/** The fewest ms between two tones while a hand is scrubbing, so a fast drag ticks instead of buzzing. */
const SCRUB_GAP = 90;
/** Pentatonic notes in Hz (C, D, E, G, A across two octaves). */
const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 784.0];
/** Level of the loudest tone, linear (about -22 dBFS). */
const LEVEL = 0.08;

/** A small seeded random number generator (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bar heights (0.14 to 1) from a seed: a slow swell with a few louder bursts, and a little noise. */
function wavePeaks(seed: number, bars: number): number[] {
  const rand = rng(seed * 2654435761 + 12345);
  const f1 = 1.5 + rand() * 2.5;
  const f2 = 4 + rand() * 5;
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  const bursts = Array.from({ length: 4 }, () => ({ at: rand(), w: 0.04 + rand() * 0.08, a: 0.35 + rand() * 0.4 }));
  return Array.from({ length: bars }, (_, i) => {
    const u = i / Math.max(1, bars - 1);
    const swell = 0.5 + 0.5 * Math.sin(u * Math.PI * f1 + p1);
    const grain = 0.5 + 0.5 * Math.sin(u * Math.PI * f2 + p2);
    const burst = bursts.reduce((m, b) => Math.max(m, b.a * Math.exp(-(((u - b.at) / b.w) ** 2))), 0);
    const edge = Math.min(1, u * 8 + 0.35, (1 - u) * 8 + 0.35);
    const h = (0.16 + 0.34 * swell + 0.16 * grain + burst + 0.14 * rand()) * edge;
    return Math.max(0.14, Math.min(1, h));
  });
}

function fmt(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** A sound you scrub: ink where it has played, grey where it has not, and a Play button with its own tones. */
export function ScrubWave({
  label,
  seed = 7,
  length = 48,
  bars = 56,
  defaultTime = 0,
  defaultPlaying = false,
  sound = true,
  onTimeChange,
  onPlayingChange,
  className = "",
}: ScrubWaveProps) {
  const total = Math.max(1, length);
  const peaks = useMemo(() => wavePeaks(seed, Math.max(8, Math.round(bars))), [seed, bars]);
  const { reduced } = useMotionDial();
  const swap = useTransition("responsive");
  const hand = useHand();
  const nameId = useId();

  const t = useMotionValue(Math.max(0, Math.min(total, defaultTime)));
  const [second, setSecond] = useState(Math.floor(t.get()));
  const [playing, setPlayingState] = useState(defaultPlaying);
  const [grabbed, setGrabbed] = useState(false);
  const [live, setLive] = useState("");
  const trackRef = useRef<HTMLDivElement>(null);
  const holding = useRef(false);
  const cb = useRef({ onTimeChange, onPlayingChange });
  cb.current = { onTimeChange, onPlayingChange };

  const clip = useTransform(t, (v) => `inset(0 ${(1 - Math.min(1, v / total)) * 100}% 0 0)`);

  useMotionValueEvent(t, "change", (v) => {
    const s = Math.floor(v);
    setSecond((prev) => {
      if (prev === s) return prev;
      cb.current.onTimeChange?.(s);
      return s;
    });
  });

  /* ---- The tones ---- */
  const audio = useRef<{ ctx: AudioContext; beat: number; at: number } | null>(null);
  const tone = useCallback(
    (beat: number, scrubbing: boolean) => {
      if (!sound) return;
      const a = audio.current;
      if (!a || a.ctx.state === "closed") return;
      const nowMs = performance.now();
      if (scrubbing && nowMs - a.at < SCRUB_GAP) return;
      a.at = nowMs;
      a.beat = beat;
      const ctx = a.ctx;
      if (ctx.state === "suspended") void ctx.resume();
      const bar = peaks[Math.min(peaks.length - 1, Math.floor(((beat * BEAT) / total) * peaks.length))] ?? 0.5;
      const hz = NOTES[(beat * 3 + seed + (beat % 4 === 3 ? 4 : 0)) % NOTES.length]!;
      const at = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(hz, at);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1100, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(LEVEL * (0.35 + 0.65 * bar), at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.45);
    },
    [sound, peaks, total, seed],
  );

  /* A context is made by the first press (a browser keeps audio locked until one) and closed with the part. */
  const unlock = () => {
    if (!sound || audio.current) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio.current = { ctx: new Ctx(), beat: -1, at: 0 };
  };
  useEffect(
    () => () => {
      const a = audio.current;
      audio.current = null;
      void a?.ctx.close().catch(() => {});
    },
    [],
  );

  const setPlaying = useCallback(
    (next: boolean, announce = true) => {
      setPlayingState(next);
      cb.current.onPlayingChange?.(next);
      if (announce) setLive(`${next ? "Playing" : "Paused"} ${label}`);
    },
    [label],
  );

  /* ---- The clock: only while playing, and it waits for a hand. ---- */
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!holding.current) {
        const next = t.get() + dt;
        if (next >= total) {
          t.set(total);
          setPlaying(false, false);
          setLive(`Finished ${label}`);
          return;
        }
        t.set(next);
        const beat = Math.floor(next / BEAT);
        if (audio.current && beat !== audio.current.beat) tone(beat, false);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total, t, tone, setPlaying, label]);

  /** Moves the playhead. While playing it also sounds the tone it lands on, so a seek is heard. */
  const seek = (to: number, scrubbing = false) => {
    const next = Math.max(0, Math.min(total, to));
    t.set(next);
    if (playing && audio.current) tone(Math.floor(next / BEAT), scrubbing);
  };

  const toggle = () => {
    unlock();
    if (!playing && t.get() >= total) t.set(0);
    if (!playing && audio.current) {
      /* Sound the tone under the playhead at once, so Play answers the press. */
      audio.current.beat = -1;
    }
    setPlaying(!playing);
  };

  /* Play answers the press with the first tone, once the context exists. */
  useEffect(() => {
    if (playing && audio.current && audio.current.beat === -1) tone(Math.floor(t.get() / BEAT), false);
  }, [playing, tone, t]);

  const timeAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return t.get();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * total;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.focus({ preventScroll: true });
    unlock();
    const from = t.get();
    holding.current = true;
    hand.begin(e, {
      axis: "x",
      onClaim: ({ x }) => {
        setGrabbed(true);
        seek(timeAt(x), true);
      },
      onMove: ({ x }) => seek(timeAt(x), true),
      onRelease: (r) => {
        holding.current = false;
        setGrabbed(false);
        if (r.cancelled) t.set(from);
        else if (!r.claimed) seek(timeAt(r.x));
      },
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 1 : 5;
    const go = (to: number) => {
      e.preventDefault();
      seek(to);
    };
    if (e.key === "ArrowRight" || e.key === "ArrowUp") go(t.get() + step);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") go(t.get() - step);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(total);
    else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      toggle();
    }
  };

  return (
    <section
      aria-labelledby={nameId}
      data-part="paper" data-depth-part="scrub-wave"
      className={"matter-paper grid w-full max-w-md min-w-0 gap-4 rounded-surface bg-surface-1 p-6 text-fg forced-colors:border " + className}
    >
      <div className="flex items-center gap-4">
        <button
          type="button"
          data-part="pill"
          aria-label={playing ? `Pause ${label}` : `Play ${label}`}
          aria-pressed={playing}
          onClick={toggle}
          className="matter-target relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-pill bg-fg text-canvas transition-[opacity,transform] duration-(--dur-instant) ease-matter hover:opacity-90 motion-safe:active:scale-[var(--press-scale)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border [-webkit-tap-highlight-color:transparent]"
        >
          <motion.span key={playing ? "pause" : "play"} initial={reduced ? false : { opacity: 0, scale: 0.78 }} animate={{ opacity: 1, scale: 1 }} transition={swap} className={"grid place-items-center " + (playing ? "" : "translate-x-px")}>
            {playing ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
          </motion.span>
        </button>
        <span id={nameId} className="min-w-0 flex-1 truncate text-body font-label">
          {label}
        </span>
        <p data-part="figure" aria-hidden="true" className="shrink-0 text-figure tabular-nums">
          <span>{fmt(second)}</span>
          <span className="text-fg-muted"> / {fmt(total)}</span>
        </p>
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={`Position in ${label}`}
        aria-valuemin={0}
        aria-valuemax={Math.round(total)}
        aria-valuenow={second}
        aria-valuetext={`${fmt(second)} of ${fmt(total)}`}
        data-slot="wave"
        data-grabbed={grabbed || undefined}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        className="relative h-24 w-full touch-pan-y cursor-pointer rounded-control select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[grabbed]:cursor-grabbing [-webkit-tap-highlight-color:transparent]"
      >
        <div aria-hidden="true" data-slot="rest" className="absolute inset-0 flex items-center gap-[3px] py-1">
          {peaks.map((p, i) => (
            <span key={i} className="min-w-0 flex-1 rounded-pill bg-block" style={{ height: `${Math.round(p * 100)}%` }} />
          ))}
        </div>
        <motion.div aria-hidden="true" data-slot="played" style={{ clipPath: clip }} className="absolute inset-0 flex items-center gap-[3px] py-1">
          {peaks.map((p, i) => (
            <span key={i} className="min-w-0 flex-1 rounded-pill bg-fg" style={{ height: `${Math.round(p * 100)}%` }} />
          ))}
        </motion.div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </section>
  );
}
