/**
 * ClipLauncher, a Rack part (proposals/rack.md; taste/matter-principles.md, Rack): Ableton Live's Session View clip
 * grid on a plain black panel. Color belongs to the music: each track's clips are tiles in that track's one hue.
 *
 * - Columns are tracks (`Drums` orange, `Bass` blue, `Synth` lilac, `Keys` pink) under their names, and rows are scenes
 *   (`Intro`, `Verse`, `Drop`, `Break`) launched together from the last column. An empty slot is a dark tile.
 * - Clicking any clip launches it immediately on the frame (stopping any other clip in that track); clicking a playing
 *   clip stops it. Clicking a scene button launches the entire row across every track at once.
 * - A resting clip is one solid tile. A playing one comes apart into four shades that change places on the beat, every
 *   playing clip together; with reduced motion it comes apart and stands still.
 * - A clip's name takes up to two lines; one still too long ends in an ellipsis and its accessible name carries it
 *   whole. In a narrow panel each scene button runs the width above its row, so every track is in view.
 * - Keys (principle 5, one tab stop per composite): the session is a grid (role grid, a row of column headers for the
 *   tracks and Master, then a row per scene) and one Tab stop, on the cell focused last (the first clip to start
 *   with). ← → ↑ ↓ move a cell at a time without wrapping, Home and End go to the row's ends, Ctrl (or ⌘) with them to
 *   the grid's first and last cell, Enter or Space launches or stops the clip, stops the track from an empty slot, or
 *   fires the scene from Master. Tab leaves the grid.
 * - Zero `--accent` fills (R6) and zero auto-animation on mount (R2/R4). Every launch announces once in a polite live
 *   status region.
 */
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { ON_SCREEN, ON_TILE, TileQuad, useTileBeat, type TileHue } from "@/motion/tiles";
import { inWords, sentence } from "@/motion/words";

export type ClipHue = "amber" | "blue" | "teal" | "violet" | "rose";

export type ClipSlot = {
  /** Unique id for this clip. */
  id: string;
  /** Short clip name, e.g. "Kick 4x4" or "Sub riff". */
  name: string;
  /** Bar length label, e.g. "4 bars". */
  bars: string;
};

export type ClipTrack = {
  /** Unique track id. */
  id: string;
  /** Track title shown in the colored column header. */
  name: string;
  /** One of Rack's five clip colors. */
  hue: ClipHue;
  /** One slot per scene row (null for an empty stop slot). */
  clips: (ClipSlot | null)[];
};

export type ClipLauncherProps = {
  /** Session title printed in the module header bar. */
  title?: ReactNode;
  /** Tempo readout in BPM. Defaults to 124. */
  bpm?: number;
  /** Scene names, one per row. */
  scenes?: string[];
  /** Track columns with their color-coded clips. */
  tracks?: ClipTrack[];
  /** Initial playing clip id per track id. */
  defaultPlaying?: Record<string, string | null>;
  /** Extra classes on the outer module. */
  className?: string;
};

const CLIP_TILE = { amber: "orange", blue: "blue", teal: "mint", violet: "lilac", rose: "pink" } as const satisfies Record<ClipHue, TileHue>;

export const DEFAULT_SCENES = ["Intro", "Verse", "Drop", "Break"];

export const DEFAULT_TRACKS: ClipTrack[] = [
  {
    id: "drums",
    name: "Drums",
    hue: "amber",
    clips: [
      { id: "d1", name: "Hat pulse", bars: "2" },
      { id: "d2", name: "Rim groove", bars: "4" },
      { id: "d3", name: "Full kit", bars: "4" },
      { id: "d4", name: "Half-time", bars: "2" },
    ],
  },
  {
    id: "bass",
    name: "Bass",
    hue: "blue",
    clips: [
      null,
      { id: "b2", name: "Sub pulse", bars: "4" },
      { id: "b3", name: "Acid line", bars: "4" },
      { id: "b4", name: "Long root", bars: "8" },
    ],
  },
  {
    id: "synth",
    name: "Synth",
    hue: "violet",
    clips: [
      { id: "s1", name: "Air pad", bars: "8" },
      { id: "s2", name: "Arp 1/16", bars: "4" },
      { id: "s3", name: "Lead stab", bars: "4" },
      { id: "s4", name: "Filter swell", bars: "4" },
    ],
  },
  {
    id: "keys",
    name: "Keys",
    hue: "rose",
    clips: [
      { id: "k1", name: "Rhodes VII", bars: "4" },
      { id: "k2", name: "Chord chop", bars: "4" },
      { id: "k3", name: "Octave run", bars: "4" },
      null,
    ],
  },
];

/** Rack's Ableton-style Session View clip launcher with color-coded tracks and scene triggers. */
export function ClipLauncher({
  title = "Ghost town · Session",
  bpm = 124,
  scenes = DEFAULT_SCENES,
  tracks = DEFAULT_TRACKS,
  defaultPlaying = { drums: "d3", bass: "b3", synth: "s3", keys: "k3" },
  className = "",
}: ClipLauncherProps) {
  const headingId = useId();
  const [playing, setPlaying] = useState<Record<string, string | null>>(defaultPlaying);
  const [activeScene, setActiveScene] = useState<number | null>(() => {
    const idx = scenes.findIndex((_, rowIdx) =>
      tracks.every((t) => (t.clips[rowIdx]?.id ?? null) === (defaultPlaying[t.id] ?? null)),
    );
    return idx >= 0 ? idx : null;
  });
  const [live, setLive] = useState("");
  /* The grid's one tab stop: the cell focused last, as row (scene) and column (track, then Master). */
  const [stop, setStop] = useState({ r: 0, c: 0 });
  const cells = useRef(new Map<string, HTMLButtonElement>());
  const cols = tracks.length + 1;
  const at = { r: Math.min(stop.r, Math.max(0, scenes.length - 1)), c: Math.min(stop.c, cols - 1) };
  const cellRef = (r: number, c: number) => (el: HTMLButtonElement | null) => {
    if (el) cells.current.set(`${r}:${c}`, el);
    else cells.current.delete(`${r}:${c}`);
  };
  const cellOf = (target: EventTarget | null) => {
    const el = (target as HTMLElement | null)?.closest?.("[data-r]") as HTMLElement | null;
    return el ? { r: Number(el.dataset.r), c: Number(el.dataset.c) } : null;
  };
  /* Arrows a cell at a time without wrapping, Home and End along the row, Ctrl or ⌘ with them across the grid. */
  function onGridKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const from = cellOf(e.target);
    if (!from) return;
    const lastR = scenes.length - 1;
    const across = e.ctrlKey || e.metaKey;
    let to: { r: number; c: number } | null = null;
    if (e.key === "ArrowRight") to = { r: from.r, c: Math.min(cols - 1, from.c + 1) };
    else if (e.key === "ArrowLeft") to = { r: from.r, c: Math.max(0, from.c - 1) };
    else if (e.key === "ArrowDown") to = { r: Math.min(lastR, from.r + 1), c: from.c };
    else if (e.key === "ArrowUp") to = { r: Math.max(0, from.r - 1), c: from.c };
    else if (e.key === "Home") to = across ? { r: 0, c: 0 } : { r: from.r, c: 0 };
    else if (e.key === "End") to = across ? { r: lastR, c: cols - 1 } : { r: from.r, c: cols - 1 };
    if (!to) return;
    e.preventDefault();
    cells.current.get(`${to.r}:${to.c}`)?.focus();
  }
  const cellProps = (r: number, c: number) => ({
    ref: cellRef(r, c),
    "data-r": r,
    "data-c": c,
    tabIndex: at.r === r && at.c === c ? 0 : -1,
  });

  const playingCount = Object.values(playing).filter(Boolean).length;
  /* Every playing clip jumps together, on the beat. */
  const beat = useTileBeat(playingCount > 0, Math.round(60000 / Math.max(40, bpm)));

  function toggleClip(track: ClipTrack, clip: ClipSlot) {
    const isOn = playing[track.id] === clip.id;
    setPlaying((cur) => ({ ...cur, [track.id]: isOn ? null : clip.id }));
    setActiveScene(null);
    setLive(isOn ? `Stopped ${track.name}, ${clip.name}.` : `Launched ${track.name}, ${clip.name}.`);
  }

  function stopTrack(track: ClipTrack) {
    setPlaying((cur) => ({ ...cur, [track.id]: null }));
    setActiveScene(null);
    setLive(`Stopped ${track.name} track.`);
  }

  function launchScene(rowIdx: number) {
    const next: Record<string, string | null> = {};
    let count = 0;
    for (const t of tracks) {
      const c = t.clips[rowIdx] ?? null;
      next[t.id] = c ? c.id : null;
      if (c) count++;
    }
    setPlaying(next);
    setActiveScene(rowIdx);
    setLive(`Launched ${scenes[rowIdx] ?? `Scene ${rowIdx + 1}`}: ${count} ${count === 1 ? "clip" : "clips"} playing.`);
  }

  function stopAll() {
    const next: Record<string, string | null> = {};
    for (const t of tracks) next[t.id] = null;
    setPlaying(next);
    setActiveScene(null);
    setLive("Stopped all clips.");
  }

  return (
    <div
      data-body="rack"
      className={"grid w-full min-w-0 overflow-hidden rounded-surface bg-surface-1 forced-colors:border " + className}
    >
      {/* Module title bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <span id={headingId} className="text-small font-title text-fg">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-small tabular-nums text-fg-muted">
            {bpm} BPM
          </span>
          <span className="text-small tabular-nums text-fg-subtle">
            {playingCount ? `${sentence(inWords(playingCount))} playing` : "Nothing playing"}
          </span>
          <Button size="sm" variant="secondary" disabled={playingCount === 0} onClick={stopAll}>
            Stop all
          </Button>
        </div>
      </div>

      {/* Scrollable session grid */}
      <div className="@container">
        <div
          role="grid"
          aria-labelledby={headingId}
          onKeyDown={onGridKeyDown}
          onFocus={(e) => {
            const c = cellOf(e.target);
            if (c && (c.r !== stop.r || c.c !== stop.c)) setStop(c);
          }}
          className="grid grid-cols-[repeat(var(--tracks),minmax(0,1fr))] gap-0.5 bg-[var(--tile-screen)] p-1.5 text-fg @md:gap-1 @md:p-3 @md:grid-cols-[repeat(var(--tracks),minmax(0,1fr))_minmax(4.75rem,6rem)]"
          style={{ ...ON_SCREEN, "--tracks": tracks.length } as CSSProperties}
        >
          {/* Track color headers */}
          <div role="row" className="contents">
            {tracks.map((t) => (
              <div key={t.id} role="columnheader" className="min-w-0 truncate pb-1.5 text-small font-title">
                {t.name}
              </div>
            ))}
            <div role="columnheader" className="sr-only text-small text-fg-muted @md:not-sr-only @md:pb-1.5">
              All
            </div>
          </div>

          {/* Scene rows */}
          {scenes.map((scene, rowIdx) => {
            const isSceneActive = activeScene === rowIdx;
            return (
              <div key={scene} role="row" className="contents">
                {tracks.map((track, colIdx) => {
                  const clip = track.clips[rowIdx] ?? null;
                  if (!clip) {
                    return (
                      <div key={track.id + rowIdx} role="gridcell" className="grid min-w-0">
                        <button
                          {...cellProps(rowIdx, colIdx)}
                          type="button"
                          aria-label={`Stop ${track.name} in ${scene}`}
                          onClick={() => stopTrack(track)}
                          className="group flex min-h-16 min-w-0 cursor-pointer items-center justify-center bg-[var(--tile-off)] text-fg-subtle matter-press hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus forced-colors:border"
                        >
                          <span aria-hidden="true" className="size-2 border border-current opacity-50 group-hover:opacity-100" />
                        </button>
                      </div>
                    );
                  }
                  const isOn = playing[track.id] === clip.id;
                  return (
                    <div key={clip.id} role="gridcell" className="grid min-w-0">
                      <button
                        {...cellProps(rowIdx, colIdx)}
                        type="button"
                        aria-pressed={isOn}
                        aria-label={`${track.name}, ${clip.name}, ${clip.bars} bars${isOn ? ", playing" : ""}`}
                        onClick={() => toggleClip(track, clip)}
                        style={ON_TILE}
                        className={
                          "group relative flex min-h-16 min-w-0 cursor-pointer items-start overflow-hidden p-1.5 text-start text-fg @md:p-2 matter-press " +
                          "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-[calc(var(--focus-width)+2px)] focus-visible:outline-current " +
                          "forced-colors:border " + (isOn ? "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]" : "")
                        }
                      >
                        {/* Still, a clip is one tile. Playing, it comes apart into four that jump on the beat. */}
                        <TileQuad hue={CLIP_TILE[track.hue]} open={isOn} beat={beat} tones={[1, 0, 1, 0]} tight className="absolute! inset-0 group-active:scale-95 forced-colors:hidden" />
                        <span className="relative line-clamp-2 min-w-0 text-small leading-tight font-title">{clip.name}</span>
                      </button>
                    </div>
                  );
                })}

                {/* Master scene launch button */}
                <div role="gridcell" className="grid min-w-0 @max-md:col-span-full @max-md:row-start-(--row)" style={{ "--row": 2 + rowIdx * 2 } as CSSProperties}>
                  <button
                    {...cellProps(rowIdx, tracks.length)}
                    type="button"
                    aria-pressed={isSceneActive}
                    aria-label={`Launch scene ${scene}`}
                    onClick={() => launchScene(rowIdx)}
                    className={
                      "flex min-h-control-sm min-w-0 cursor-pointer items-center px-2 text-small font-title matter-press pointer-coarse:min-h-control-md " +
                      "focus-visible:outline-(length:--focus-width) forced-colors:border " +
                      (isSceneActive
                        ? "bg-fg text-[var(--tile-ink)] focus-visible:-outline-offset-[calc(var(--focus-width)+2px)] focus-visible:outline-current forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]"
                        : "bg-[var(--tile-off)] text-fg focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus hover:underline hover:underline-offset-4")
                    }
                  >
                    <span className="min-w-0 truncate">{scene}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
