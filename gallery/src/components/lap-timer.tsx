/**
 * LapTimer, a Heat part (taste/matter-principles.md, Heat): a lap clock and its sectors on one slab, Heat's stripe along
 * the top and the instruments' corners around it.
 *
 * - The clock is the one loud thing. Under it, one line says how the lap compares, with a square in green or red beside
 *   the words.
 * - Each sector is a bar as wide as its reference time, so the three together are the lap. A bar fills while its sector
 *   runs and takes an end square when it is in: green for faster, red for slower, said in words below.
 * - It never runs on mount: it starts showing the reference lap. Start lap runs the clock, Pause holds it and Resume
 *   goes on from there, Record split takes the sector's time off the clock, and the last split ends the lap.
 * - Keys, while focus is inside the part: S starts, pauses or resumes, L records a split, R resets. A press on the slab
 *   puts focus there. A held Ctrl, Alt or Meta, a held-down key and a key typed into a text field are left alone.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { useMotionDial } from "@/motion";
import { HeatCorners, HeatEdge } from "@/worlds/heat/dialog";

export type LapSector = {
  /** Short sector name, such as "S1", "S2", "S3". */
  id: string;
  /** Sector time in seconds, e.g. 24.118. */
  seconds: number;
  /** Delta against the reference lap in seconds (negative is faster). */
  delta: number;
};

export type LapTimerProps = {
  /** Track or event name. */
  track?: ReactNode;
  /** Current lap number. Defaults to 3. */
  lap?: number;
  /** Total laps in the session. Defaults to 5. */
  totalLaps?: number;
  /** The reference lap: shown before a run, and what each new split is measured against. */
  sectors?: LapSector[];
  /** Extra classes on the outer wrapper. */
  className?: string;
};

const DEFAULT_SECTORS: LapSector[] = [
  { id: "S1", seconds: 24.118, delta: -0.142 },
  { id: "S2", seconds: 26.804, delta: -0.186 },
  { id: "S3", seconds: 23.46, delta: 0.08 },
];

type Phase = "reference" | "running" | "paused" | "done";

function formatClock(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  return `${String(mins).padStart(2, "0")}:${(safe - mins * 60).toFixed(3).padStart(6, "0")}`;
}

const compare = (delta: number) => (Math.abs(delta) < 0.0005 ? "level" : `${Math.abs(delta).toFixed(3)} s ${delta < 0 ? "faster" : "slower"}`);
const tone = (delta: number) => (Math.abs(delta) < 0.0005 ? "bg-fg-muted" : delta < 0 ? "bg-success-mark" : "bg-danger-mark");

/** A key typed into a text field is the field's, never the part's. */
const isTyping = (t: EventTarget) => t instanceof HTMLElement && (t.isContentEditable || t.matches("input, textarea, select"));

/** A lap clock with sector splits on a Heat slab. While focus is inside it, `S` starts or pauses, `L` records a split and `R` resets. */
export function LapTimer({ track = "Camden Beach sprint", lap = 3, totalLaps = 5, sectors = DEFAULT_SECTORS, className = "" }: LapTimerProps) {
  const titleId = useId();
  const { reduced } = useMotionDial();
  const root = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<Phase>("reference");
  const [elapsed, setElapsed] = useState(0);
  const [splits, setSplits] = useState<number[]>([]);
  const [currentLap, setCurrentLap] = useState(lap);
  const [live, setLive] = useState("");
  /* When the running clock would have read zero. */
  const zero = useRef(0);
  const now = () => (performance.now() - zero.current) / 1000;

  useEffect(() => {
    if (phase !== "running") return;
    if (reduced) {
      const id = window.setInterval(() => setElapsed(now()), 250);
      return () => window.clearInterval(id);
    }
    let frame = window.requestAnimationFrame(function tick() {
      setElapsed(now());
      frame = window.requestAnimationFrame(tick);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [phase, reduced]);

  const reference = phase === "reference";
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const times = reference ? sectors.map((s) => s.seconds) : splits;
  const deltas = reference ? sectors.map((s) => s.delta) : splits.map((t, i) => t - sectors[i]!.seconds);
  const total = sum(deltas);
  const clock = reference ? sum(times) : elapsed;
  const inLap = phase === "running" || phase === "paused";

  const summary = reference
    ? total < -0.0005
      ? `Best lap, ${compare(total)}`
      : `Reference lap, ${compare(total)}`
    : phase === "done"
      ? `Lap done, ${compare(total)}`
      : phase === "paused"
        ? "Paused"
        : deltas.length
          ? `${compare(total)} so far`
          : "On the clock";

  function toggleRun() {
    if (phase === "running") {
      const at = now();
      setElapsed(at);
      setPhase("paused");
      setLive(`Paused at ${formatClock(at)}.`);
    } else if (phase === "paused") {
      zero.current = performance.now() - elapsed * 1000;
      setPhase("running");
      setLive("Resumed.");
    } else {
      const next = phase === "done" ? (currentLap >= totalLaps ? 1 : currentLap + 1) : currentLap;
      zero.current = performance.now();
      setCurrentLap(next);
      setSplits([]);
      setElapsed(0);
      setPhase("running");
      setLive(`Lap ${next} started.`);
    }
  }

  function recordSplit() {
    if (!inLap) return;
    const at = phase === "running" ? now() : elapsed;
    const i = splits.length;
    const sector = sectors[i]!;
    const time = at - sum(splits);
    setSplits([...splits, time]);
    setElapsed(at);
    const last = i === sectors.length - 1;
    if (last) {
      setPhase("done");
      /* Record split is about to be disabled, and a disabled button drops focus to the page. */
      if (root.current?.contains(document.activeElement)) root.current.focus({ preventScroll: true });
    }
    setLive(`${sector.id}: ${time.toFixed(3)} s, ${compare(time - sector.seconds)}.${last ? ` Lap done at ${formatClock(at)}.` : ""}`);
  }

  function reset() {
    setPhase("reference");
    setSplits([]);
    setElapsed(0);
    setCurrentLap(lap);
    setLive("Timer reset to the reference lap.");
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || e.nativeEvent.isComposing || isTyping(e.target)) return;
    const act = { s: toggleRun, l: recordSplit, r: reset }[e.key.toLowerCase()];
    if (!act) return;
    e.preventDefault();
    act();
  }

  return (
    <div
      ref={root}
      data-body="heat"
      tabIndex={-1}
      onKeyDown={onKey}
      className={"@container w-full min-w-0 p-2 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-0 focus-visible:outline-focus " + className}
    >
      <div role="group" aria-labelledby={titleId} className="relative border border-line-strong bg-canvas pt-2 text-fg forced-colors:border">
        <HeatEdge bordered />
        <HeatCorners />
        <div className="px-5 pt-4.5 pb-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <p id={titleId} className="min-w-0 text-small font-title">
              {track}
            </p>
            <p className="text-small tabular-nums text-fg-muted">
              Lap {currentLap} of {totalLaps}
            </p>
          </div>
          {/* Sized by the slab, so the whole time fits on a narrow one. */}
          <p role="timer" aria-label="Lap time" className="mt-4 -ml-[3px] text-figure text-[length:min(3.75rem,15cqi)]! leading-[1.07]! font-title tabular-nums [font-stretch:112%]">
            {formatClock(clock)}
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-small tabular-nums">
            {deltas.length > 0 && phase !== "paused" && <span aria-hidden="true" className={"size-2 shrink-0 forced-colors:border " + tone(total)} />}
            {summary}
          </p>

          <ul role="list" aria-label="Sectors" className="mt-7 grid gap-1" style={{ gridTemplateColumns: sectors.map((s) => `minmax(0,${s.seconds}fr)`).join(" ") }}>
            {sectors.map((s, i) => {
              const done = i < times.length;
              const current = inLap && i === times.length;
              const running = current ? elapsed - sum(splits) : 0;
              return (
                <li key={s.id} className="min-w-0">
                  <span aria-hidden="true" className="flex h-4 gap-0.5 bg-line-strong forced-colors:border">
                    {done ? (
                      <>
                        <span className="min-w-0 flex-1 bg-accent-text forced-colors:bg-[CanvasText]" />
                        <span className={"w-4 shrink-0 " + tone(deltas[i]!)} />
                      </>
                    ) : (
                      current && <span className="bg-accent-text forced-colors:bg-[CanvasText]" style={{ width: `${Math.min(1, running / s.seconds) * 100}%` }} />
                    )}
                  </span>
                  <p className="mt-2.5 text-small tabular-nums">
                    <span className="font-title">{s.id}</span> {done && <span className="whitespace-nowrap">{times[i]!.toFixed(3)} s</span>}
                    {current && <span className="whitespace-nowrap">{running.toFixed(1)} s</span>}
                  </p>
                  {done && <p className="text-caption font-normal tabular-nums text-fg-muted @max-[23rem]:w-min">{compare(deltas[i]!).replace(" s ", "\u00a0s ")}</p>}
                </li>
              );
            })}
          </ul>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="secondary" aria-keyshortcuts="S" onClick={toggleRun}>
                {phase === "running" ? "Pause" : phase === "paused" ? "Resume" : "Start lap"}
              </Button>
              <Button size="sm" variant="secondary" aria-keyshortcuts="L" disabled={!inLap} onClick={recordSplit}>
                Record split
              </Button>
            </div>
            <Button size="sm" variant="ghost" aria-keyshortcuts="R" className="-mr-3" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
