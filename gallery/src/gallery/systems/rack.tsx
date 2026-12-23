/**
 * Rack's scenes (scene.ts): a music studio at work, the screens you touch all day. The colour is the music's, never the
 * chrome's: each track keeps one of the five clip colours (the data hues, R7) everywhere it shows: its
 * sections, its level; its name is a grey tag. Pastel clips with dark marks in light, deep clips with bright marks in dark. No accent fill
 * (the yellow lights a switch that is on, R6), so every switch here is neutral and every cap the plain cap.
 */
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { HAIRLINE, lineUp } from "@/motion/hand";
import { BarList } from "@/components/bar-list";
import { CurveEditor, type CubicBezier } from "@/components/curve-editor";
import { Segmented } from "@/components/segmented";
import { Slider } from "@/components/slider";
import { Sparkline } from "@/components/sparkline";
import { Switch } from "@/components/switch";
import { Table } from "@/components/table";
import { Tag } from "@/components/tag";
import { Button } from "@/components/button";
import { TimeScrubber, type TimeScrubberMark } from "@/components/time-scrubber";
import type { SystemScenes } from "./scene";

/* The set: five tracks, each with its clip colour, used by every scene so a colour means one track on the whole page. */

type Track = { id: string; name: string; hue: "amber" | "blue" | "teal" | "violet" | "rose"; volume: number; peak: number; state: "Armed" | "Muted" | null };
const TRACKS: Track[] = [
  { id: "drums", name: "Drums", hue: "amber", volume: -3, peak: -1.2, state: null },
  { id: "bass", name: "Bass", hue: "blue", volume: -6.5, peak: -4.8, state: null },
  { id: "perc", name: "Percussion", hue: "teal", volume: -9, peak: -9.5, state: "Muted" },
  { id: "synth", name: "Synth", hue: "violet", volume: -7.5, peak: -6.1, state: null },
  { id: "keys", name: "Keys", hue: "rose", volume: -4.5, peak: -3.4, state: "Armed" },
];
const MINUS = "−";
const dB = (v: number) => `${v < 0 ? MINUS : ""}${Math.abs(v).toFixed(1)} dB`;
const STATE_TAG = { Armed: "danger", Muted: "neutral" } as const;
const CLIPS: Record<string, number[]> = {
  drums: wave(0.2, 4, 40),
  bass: wave(1.1, 8, 40),
  perc: wave(2.3, 3, 40),
  synth: wave(3.4, 10, 40),
  keys: wave(4.6, 6, 40),
};

/* A waveform, made up but steady: a beat every `beat` steps, with quieter hits between, so each clip has a shape of its own. */
function wave(seed: number, beat: number, length = 64): number[] {
  return Array.from({ length }, (_, i) => {
    const hit = i % beat === 0 ? 1 : i % beat === Math.floor(beat / 2) ? 0.6 : 0;
    const body = Math.abs(Math.sin(i * 0.9 + seed)) ** 3 * 0.3 + Math.abs(Math.sin(i * 0.23 + seed * 2)) ** 2 * 0.18;
    return Math.round(Math.max(hit, body) * 100) / 100;
  });
}

/* Takes: what was just generated, each take a clip you can play. After the take list of a music tool. */

const TAKES = [
  { id: 1, values: wave(0.4, 8) },
  { id: 2, values: wave(1.7, 6) },
  { id: 3, values: wave(2.9, 8) },
];

function Takes() {
  const [playing, setPlaying] = useState<number | null>(null);
  return (
    <div className="grid min-w-0 gap-3">
      <p className="text-small text-fg-subtle">Guitar · wah funk, clean · 4 bars</p>
      <ul aria-label="Takes" className="grid gap-2">
        {TAKES.map((t) => (
          <li key={t.id} className="grid grid-cols-[auto_1.5rem_minmax(0,1fr)] items-center gap-3">
            {/* Rows sit 16px apart; each Play reaches 10px up and down over the gap, past its middle, so a pointer between two is on one (foundations.md, 6). */}
            <Button
              variant="ghost"
              size="sm"
              className="after:absolute after:inset-x-0 after:-inset-y-2.5"
              onClick={() => setPlaying(playing === t.id ? null : t.id)}
              aria-pressed={playing === t.id}
            >
              {playing === t.id ? "Stop" : "Play"}
            </Button>
            <span className="text-small text-fg tabular-nums">{t.id}</span>
            <Sparkline label={`Take ${t.id}, wah funk guitar`} values={t.values} min={0} max={1} hue="amber" height={40} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* A. Tracks: the mixer, each track named in its clip colour, its clip beside it. */

function Tracks() {
  return (
    <Table aria-label="Tracks, Ghost town"
    columns={[
      { id: "track", label: "Track", cell: (t) => <Tag>{t.name}</Tag> },
      { id: "clip", label: "Clip", cell: (t) => (
<div className="w-28">
                <Sparkline label={`${t.name} clip`} values={CLIPS[t.id]!} min={0} max={1} hue={t.hue} height={24} />
              </div>
      ) },
      { id: "volume", label: "Volume", numeric: true, cell: (t) => dB(t.volume) },
      { id: "state", label: "State", cell: (t) => t.state ? <Tag status={STATE_TAG[t.state]}>{t.state}</Tag> : <span className="text-fg-subtle">None</span> },
    ]}
    rows={TRACKS.map((t) => ({ ...t, id: t.id }))}
  />
  );
}

/* Clips on tracks: move one and an ink hairline says when its start or end meets another clip's edge. */

const BARS = 16;
const LANE = "h-14";
const TONE: Record<Track["hue"], string> = {
  amber: "bg-data-amber-tint fill-data-amber",
  blue: "bg-data-blue-tint fill-data-blue",
  teal: "bg-data-teal-tint fill-data-teal",
  violet: "bg-data-violet-tint fill-data-violet",
  rose: "bg-data-rose-tint fill-data-rose",
};
const PLACED: Record<string, { start: number; length: number; beat: number }> = {
  drums: { start: 1, length: 8, beat: 4 },
  bass: { start: 3, length: 8, beat: 8 },
  perc: { start: 9, length: 4, beat: 3 },
  synth: { start: 5, length: 6, beat: 10 },
  keys: { start: 11, length: 6, beat: 6 },
};
const SONG = TRACKS.map((t, i) => {
  const { start, length, beat } = PLACED[t.id]!;
  return { id: t.id, name: t.name, short: t.id === "perc" ? "Perc" : t.name, tone: TONE[t.hue], start, length, sound: wave(i * 1.3 + 0.2, beat, length * 8) };
});

/** A clip's waveform, in its colour's mark tone: eight strokes to each bar of the song. */
function Sound({ values }: { values: number[] }) {
  return (
    <svg aria-hidden="true" className="pointer-events-none block size-full">
      {values.map((v, i) => (
        <rect key={i} x={`${((i + 0.2) / values.length) * 100}%`} width={`${60 / values.length}%`} y={`${46 - v * 34}%`} height={`${8 + v * 68}%`} />
      ))}
    </svg>
  );
}

const left = (bar: number) => `${((bar - 1) / BARS) * 100}%`;

function Clips() {
  const [starts, setStarts] = useState(() => SONG.map((c) => c.start));
  /* The clip moved last: only its edges draw the line, so nothing shows before a hand or a key has moved one. */
  const [moved, setMoved] = useState<number | null>(null);
  const lanes = useRef<HTMLDivElement>(null);
  const grip = useRef<{ pointer: number; x: number; start: number } | null>(null);

  const edges = (i: number) => [starts[i]!, starts[i]! + SONG[i]!.length];
  /* In bars, not px: every edge sits on a whole bar, so the helper's half is the same bar. */
  const line = moved === null ? null : lineUp(edges(moved), SONG.flatMap((_, i) => (i === moved ? [] : edges(i))));

  const move = (i: number, to: number) => {
    const next = Math.min(BARS + 1 - SONG[i]!.length, Math.max(1, to));
    if (next === starts[i]) return;
    setStarts(starts.map((s, k) => (k === i ? next : s)));
    setMoved(i);
  };
  const down = (i: number) => (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    /* The browser gives it focus itself, so a mouse shows no ring and the arrow keys still work after. */
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { pointer: e.pointerId, x: e.clientX, start: starts[i]! };
  };
  const drag = (i: number) => (e: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    if (!g || g.pointer !== e.pointerId || !lanes.current) return;
    move(i, g.start + Math.round((e.clientX - g.x) / (lanes.current.clientWidth / BARS)));
  };
  const up = () => {
    grip.current = null;
  };
  const keys = (i: number) => (e: KeyboardEvent<HTMLDivElement>) => {
    const at = starts[i]!;
    const to =
      e.key === "ArrowLeft" || e.key === "ArrowDown" ? at - 1 : e.key === "ArrowRight" || e.key === "ArrowUp" ? at + 1 : e.key === "Home" ? 1 : e.key === "End" ? BARS : null;
    if (to === null) return;
    e.preventDefault();
    move(i, to);
  };

  return (
    <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] overflow-hidden rounded-surface border border-line-strong bg-surface-1">
      <div aria-hidden="true" className="grid gap-px border-r border-line-strong pt-6">
        {SONG.map((c) => (
          <span key={c.id} className={"flex items-center px-3 text-small text-fg " + LANE}>
            {c.short}
          </span>
        ))}
      </div>
      <div ref={lanes} className="relative grid gap-px">
        <div aria-hidden="true" className="relative h-6 text-caption text-fg-subtle tabular-nums">
          {[1, 5, 9, 13].map((bar) => (
            <span key={bar} className="absolute top-0.5 pl-1" style={{ left: left(bar) }}>
              {bar}
            </span>
          ))}
        </div>
        {SONG.map((c, i) => (
          <div key={c.id} className={"relative rounded-well bg-surface-2 " + LANE}>
            <div
              role="slider"
              tabIndex={0}
              aria-label={`${c.name} clip`}
              aria-valuemin={1}
              aria-valuemax={BARS + 1 - c.length}
              aria-valuenow={starts[i]}
              aria-valuetext={`Bar ${starts[i]}` + (moved === i && line !== null ? ", lined up" : "")}
              data-no-drag=""
              onPointerDown={down(i)}
              onPointerMove={drag(i)}
              onPointerUp={up}
              onPointerCancel={up}
              onKeyDown={keys(i)}
              className={
                "absolute inset-y-0 cursor-grab touch-pan-y rounded-control border border-line-control select-none active:cursor-grabbing " +
                "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
                c.tone
              }
              style={{ left: left(starts[i]!), width: `${(c.length / BARS) * 100}%` }}
            >
              <Sound values={c.sound} />
            </div>
          </div>
        ))}
        {/* It starts under the ruler, so it never cuts a bar number. */}
        {line !== null && (
          <span aria-hidden="true" data-lineup="" className={HAIRLINE + " top-6"} style={{ left: line === starts[moved!] ? left(line) : `calc(${left(line)} - 1px)` }} />
        )}
      </div>
    </div>
  );
}

/* B. Arrangement: the song's sections, and the playhead over them. */

const SECTIONS: TimeScrubberMark[] = [
  { at: 0, label: "Intro" },
  { at: 15, label: "Verse" },
  { at: 45, label: "Drop", tone: "warning" },
  { at: 75, label: "Break" },
  { at: 90, label: "Outro" },
];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Arrangement() {
  return (
    <div className="grid min-w-0 gap-5">
      <TimeScrubber label="Playhead" min={0} max={105} step={1} majorEvery={15} defaultValue={45} marks={SECTIONS} formatValue={clock} />
    </div>
  );
}

/* C. Levels: each track's peak, in its own colour. Closer to 0 dB is louder. */

function Levels() {
  return (
    <BarList
      label="Peak level by track"
      items={TRACKS.map((t) => ({ label: t.name, value: Math.round((24 + t.peak) * 10) / 10, hue: t.hue }))}
      max={24}
      formatValue={(v) => dB(Math.round((v - 24) * 10) / 10)}
    />
  );
}

/* D. An effect: an echo on the keys, every value a bar you can set. */

const pct = (v: number) => `${v}%`;

function Effect() {
  const [sync, setSync] = useState("eighth");
  const [pingPong, setPingPong] = useState(true);
  return (
    <div className="grid min-w-0 gap-4">
      <div className="grid gap-2">
        <span aria-hidden="true" className="text-small text-fg-muted">Sync</span>
        <Segmented
          className="w-full"
          label="Sync"
          value={sync}
          onValueChange={setSync}
          options={[
            { value: "free", label: "Free" },
            { value: "eighth", label: "1/8" },
            { value: "quarter", label: "1/4" },
            { value: "half", label: "1/2" },
          ]}
        />
      </div>
      <div className="grid gap-1">
        <Slider label="Feedback" defaultValue={42} range={{ min: 0, max: 100 }} format={pct} />
        <Slider label="Dry/wet" defaultValue={30} range={{ min: 0, max: 100 }} format={pct} />
        <Slider label="Width" defaultValue={100} range={{ min: 0, max: 100 }} format={pct} />
      </div>
      <Switch label="Ping-pong" description="Each repeat answers from the other side." checked={pingPong} onCheckedChange={setPingPong} />
    </div>
  );
}

/* E. Automation: the filter's sweep into the drop, drawn by hand. */

function Automation() {
  const [curve, setCurve] = useState<CubicBezier>([0.6, 0, 0.9, 0.4]);
  return (
    <CurveEditor
      label="Filter sweep into the drop"
      help="Thirty seconds of cutoff, from closed to open."
      value={curve}
      onValueChange={setCurve}
      defaultMark={[0.42, 0, 0.58, 1]}
      height={200}
    />
  );
}

export const rack: SystemScenes = {
  scenes: [
    { id: "takes", title: "Takes", line: "What was just made, each take a clip: a block in its colour with its waveform in it.", Render: Takes },
    { id: "clips", title: "Clips", line: "Clips on tracks. Drag one, or use the arrow keys. An ink hairline shows while its start or end lines up with another.", Render: Clips },
    { id: "tracks", title: "Tracks", line: "Each track named in its clip colour with its clip beside it, its level in tabular figures, its state as a tag.", Render: Tracks },
    { id: "arrangement", title: "Arrangement", line: "The song as sections, each in the colour of the track that leads it, and the playhead that settles on them.", Render: Arrangement },
    { id: "levels", title: "Levels", line: "Every track's peak as a bar in the track's own colour.", Render: Levels },
    { id: "effect", title: "An effect", line: "An echo's values as bars you set by dragging anywhere in them, and a switch that lights.", Render: Effect },
    { id: "automation", title: "Automation", line: "A filter's sweep into the drop, drawn with two handles.", Render: Automation },
  ],
  cover: "takes",
};
