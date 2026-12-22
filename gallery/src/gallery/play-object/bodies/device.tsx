/**
 * Device's object, the recorder: the components repo's player brought home (litterthanlit/components,
 * src/components/device/), landscape as the player is, drawn only from Device's materials (taste/matter-principles.md,
 * Device's materials; plans/018 and plans/024, Device, phase 4). Every part carries its data-part kind.
 *
 * - The frame (`frame`: --frame, lit by --frame-edge, cast by --object-cast) holds the body, the aluminium plate
 *   (`plate`: --canvas with its grain and --plate-edge).
 * - The screen sits across the top in a black, polished bezel (`bezel`: --bezel, --bezel-edge), with glass over it
 *   (`glass`: --glass-sheen, the light catching it). The screen holds the take alone: no rail. The set is on Home, behind
 *   Index and on the dial (body.rail is false).
 * - Under it, the tape (`tape`): the set laid end to end, one tick each (its height seeded from its id, so a take always
 *   prints the same), the current one strong with the red playhead on it. Press or drag along it to scrub.
 * - The deck: the readout, an LCD (`lcd`: --lcd, --lcd-edge, --field-ink) in a well (`well`: --tray, --tray-shade) that
 *   reads as a CD player's display: the chip (`chip`: a red lamp and PLAY while the set plays, the stop's square and STOP
 *   when not), the take's name, and the take as a track number, 05 / 12. And the dial: a cap (`cap`) in a collar
 *   (`collar`) that turns in 15° detents under the hand, a take a detent, with Previous and Next on its sides, Index on
 *   top (Index, as an iPod's Menu), Every component below (the world's gallery view) and Play at its centre, a key (`key`)
 *   in a well cut through the cap, that latches down while it plays. Keys, a pick and Play turn it too, so it always
 *   stands at the take showing. Radii nest: the well at --radius-well, the glass 4px in, the chip at --radius-chip.
 * - The dial says what its edges do (plans/audits/device.md, finding 6): under the pointer, an edge's word shows in the
 *   readout's own chip (`chip`), set under the collar on the plate, PREVIOUS, NEXT, INDEX or EVERY COMPONENT. It
 *   switches on and off where it stands, as the chip does, and is hidden from screen readers. The edges take no Tab
 *   stop (the contract gives them tabIndex -1), so the keyboard never shows a legend: keyboard and screen reader users
 *   get the same names from the contract, on the edges' labels and the selector's keys. A chip, not the Tooltip part:
 *   a tooltip is a panel that floats over the page, and Device's words for a state are the chip's.
 * - Index, on the glass, is the recorder's file list (`DeviceHome`, plans/audits/device-fixes.md, The front door): each
 *   take's number, name and its tape level in the mono, the row under the keys or the pointer lit by the selection blue
 *   (--select), and that take's part live in a window (`window`) beside the list, under a chip with its number and name,
 *   as a recorder labels the file selected. Not a cue or a play glyph: from Index, Play starts at take 01 and the dial
 *   goes to the first or the last take, not to this row, so the chip promises nothing the contract does not do (what
 *   Play starts from is Nick's to decide). The contract owns the list, its keys, the pick and the link; this only draws. On Index the dial's edges and its turn go along the contract's
 *   one cycle (Next to the first take, Previous to the last), as the tape does; they do not move the list's lit row.
 *   The rows are silent: a voice answers a key or a detent, and a row is neither.
 * - At a short window (a laptop's 768 or 800) the screen keeps SCREEN_HEIGHT's 30rem floor and the deck gives up height
 *   instead: a lower tape, a smaller dial and tighter margins, so the frame and the whole dial stay in the first screen
 *   (finding 6). At 1366 by 768 the frame ends at the window's foot. The command menu's list is capped there so its
 *   panel stays on the 30rem screen (`shape`).
 * - Orange is nowhere at rest; red is the playhead and the chip's lamp while Play runs.
 * - Things are mechanisms: the take, the playhead and the readout switch where they stand; only the dial travels, on the
 *   responsive spring (useSettle), and lands at once under reduced motion.
 * - The DOM puts the tape (the slider) and Play before the screen, so the keyboard meets the controls first; order puts
 *   the screen on top.
 * - Taken out, as repeats (the components repo's subtraction): the rail inside the screen (Home and the dial hold the
 *   set), the readout's group caption (Details says it) and the ring beside the count (the chip says it).
 * - Voice (plan 021): the dial ticks per detent (`notch`), the tape ticks on scrub and arrow keys (`notch`), and the
 *   keys (Play and the dial's four edges) click down and up (`key-down` / `key-up`). A silent hardware Mute key sits on
 *   the deck beside the dial (on a phone, beside Play, each with its word printed under it), sharing `matter-gallery:sound` with the `M` shortcut and other Device pages. Play's timer
 *   never sounds.
 * - Left out, as the plan says: the player's Find and Options screens, and playing on load (Decision 6 is Nick's).
 */
import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue } from "motion/react";
import { snap, useHand, useSettle } from "@/motion/hand";
import { useSound } from "@/motion/sound";
import { useMuted } from "../../mute";
import type { PartScale, PlayObjectBody, PlayObjectBodyProps, PlayObjectHomeProps } from "../body";
import { COMPACT_BOX, COMPACT_SCREEN, SCREEN_HEIGHT } from "../body";
import { useScrub } from "../scrub";

/** A take's level on the tape, 0.25 to 1, from its id: the same every visit. */
function level(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return Math.round((0.25 + ((h >>> 0) % 1000) / 1333) * 100) / 100;
}

/* The press of a key, as Device's keys switch: three even steps on the instant tier. */
const STEP: CSSProperties = {
  transitionProperty: "transform, box-shadow, background-color",
  transitionDuration: "var(--dur-instant)",
  transitionTimingFunction: "steps(3, end)",
};

/** Mechanical key sound handlers for a recorder button or link. */
function keyVoice(sound: ReturnType<typeof useSound>["play"]) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button === 0) sound("key-down");
    },
    onPointerUp: (e: PointerEvent) => {
      if (e.button === 0) sound("key-up");
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (!e.repeat && (e.key === "Enter" || e.key === " ")) sound("key-down");
    },
    onKeyUp: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") sound("key-up");
    },
  };
}

/* ---------- the tape: the slider over the takes ---------- */

function Tape({ takes, at, selector, pick, className }: Pick<PlayObjectBodyProps, "takes" | "at" | "selector" | "pick"> & { className: string }) {
  const { play: sound } = useSound();
  const n = takes.length;
  const pickWithSound = (i: number) => {
    if (i !== at) sound("notch", { pitch: 0.9 + (i / Math.max(1, n - 1)) * 0.2 });
    pick(i);
  };
  const scrub = useScrub(n, pickWithSound);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "Home" || e.key === "End") {
      const p = at === null ? 0.5 : at / Math.max(1, n - 1);
      sound("notch", { pitch: 0.9 + p * 0.2 });
    }
    selector.onKeyDown?.(e);
  };
  const per = 6;
  const totalBars = n * per;
  const head = at === null ? -1 : (at + 0.5) * per;
  return (
    <div
      {...selector}
      onKeyDown={onKeyDown}
      data-part="tape"
      onPointerDown={scrub}
      className={
        "relative cursor-ew-resize touch-pan-y rounded-control select-none " +
        "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
        className
      }
    >
      {/* The full-width hairline printed straight into the glass. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-line" />
      <svg aria-hidden="true" viewBox={`0 0 ${totalBars} 20`} preserveAspectRatio="none" className="pointer-events-none absolute inset-x-6 inset-y-2.5 h-[calc(100%-1.25rem)] w-[calc(100%-3rem)] overflow-visible">
        {takes.map((t, i) =>
          Array.from({ length: per }, (_, j) => {
            const idx = i * per + j;
            const env = level(`${t.id}:${j}`);
            const edge = j === 0 || j === per - 1 ? 0.5 : 1;
            const h = 1 + env * edge * 5.2;
            const inked = head >= 0 && idx <= head;
            return (
              <line
                key={`${t.id}-${j}`}
                x1={idx + 0.5}
                x2={idx + 0.5}
                y1={10 - h}
                y2={10 + h}
                stroke="currentColor"
                strokeWidth={1.35}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className={inked ? "text-fg" : "text-fg opacity-20"}
              />
            );
          }),
        )}
      </svg>
      {/* The playhead, in signal red, on the take showing. On Home there is none. */}
      {at !== null && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 w-[1.5px] -translate-x-1/2 bg-signal forced-colors:bg-[Highlight]"
          style={{ left: `calc(1.5rem + (100% - 3rem) * ${(at + 0.5) / n})` }}
        >
          <span className="absolute -left-[2px] top-0 size-1.5 rounded-pill bg-signal forced-colors:bg-[Highlight]" />
        </span>
      )}
    </div>
  );
}

/* ---------- the readout: printed straight into the glass ---------- */

function Readout({ readout, playing, compact = false, className }: Pick<PlayObjectBodyProps, "readout"> & { playing: boolean; compact?: boolean; className: string }) {
  const [now, of] = readout.count.split(" / ");
  return (
    <div
      {...readout.props}
      className={
        "flex min-w-0 items-center justify-between gap-6 " +
        (compact ? "py-1" : "py-2") +
        " " +
        className
      }
    >
      <span className={"min-w-0 truncate font-title text-fg " + (compact ? "text-body" : "text-h1")}>
        {readout.title}
      </span>{" "}
      <span className="flex shrink-0 items-center gap-3 tabular-nums">
        <span
          aria-hidden="true"
          data-part="light"
          className={
            "size-2 shrink-0 rounded-pill forced-colors:border " +
            (playing ? "bg-signal shadow-[0_0_8px_var(--signal)] forced-colors:bg-[Highlight]" : "bg-lamp-off shadow-(--lamp-recess)")
          }
        />
        <span className="flex items-baseline gap-1.5">
          <span className={"leading-none font-title text-fg " + (compact ? "text-h3" : "text-figure")}>
            {now}
          </span>{" "}
          <span className={"font-normal text-fg-subtle " + (compact ? "text-small" : "text-h2")}>/ {of}</span>
        </span>
      </span>
    </div>
  );
}

/* ---------- Play: a key that latches down while it plays ---------- */

function PlayKey({ play, className, onDial = false }: { play: PlayObjectBodyProps["play"]; className: string; onDial?: boolean }) {
  const { play: sound } = useSound();
  const on = play["aria-pressed"];
  return (
    <button
      {...play}
      {...keyVoice(sound)}
      data-part="key"
      style={STEP}
      className={
        "grid cursor-pointer place-items-center rounded-pill " +
        (onDial
          ? "bg-dial text-dial-ink shadow-(--dial-lift) active:shadow-(--dial-press) aria-pressed:shadow-(--dial-press) "
          : "bg-block text-fg shadow-(--key-lift) active:shadow-(--block-press) aria-pressed:shadow-(--tray-shade) aria-pressed:bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] ") +
        "active:translate-y-(--press-depth) aria-pressed:translate-y-(--press-depth) " +
        "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border forced-colors:aria-pressed:border-[Highlight] " +
        className
      }
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-current">
        {on ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 3v10l8-5z" />}
      </svg>
    </button>
  );
}

/* ---------- a key's word, printed on the plate under it ---------- */

/** A key on the phone's strip with its word printed under it, as the deck's Mute is on a desktop. The word is lettering
    (aria-hidden): the key's own name is what a screen reader hears. */
function Lettered({ word, children }: { word: string; children: ReactNode }) {
  return (
    <div className="grid shrink-0 justify-items-center gap-1">
      {children}
      <span aria-hidden="true" data-part="lettering" className="select-none text-caption text-fg-subtle">
        {word}
      </span>
    </div>
  );
}

/* ---------- Mute: a quiet glass control beside the dial ---------- */

function RecorderMute({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const [muted, setMuted] = useMuted();
  const button = (
    <button
      type="button"
      aria-label="Mute"
      aria-pressed={muted}
      aria-keyshortcuts="M"
      title={muted ? "Unmute (M)" : "Mute (M)"}
      onClick={() => setMuted(!muted)}
      data-part="key"
      style={STEP}
      className={
        "matter-target relative grid cursor-pointer place-items-center rounded-pill transition-colors duration-(--dur-instant) ease-matter " +
        "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border forced-colors:aria-pressed:border-[Highlight] " +
        (compact
          ? "size-11 bg-block text-fg shadow-(--key-lift) active:shadow-(--block-press) active:translate-y-(--press-depth) aria-pressed:shadow-(--tray-shade)"
          : "size-9 border border-line bg-transparent text-fg-subtle hover:bg-surface-1 hover:text-fg aria-pressed:border-line-strong aria-pressed:bg-surface-2 aria-pressed:text-fg")
      }
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M2.5 6v4h2.5l3.5 3V3L5 6z" />
        {muted ? <path d="M11 6l3.5 4M14.5 6L11 10" /> : <path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.75 3.75a6 6 0 0 1 0 8.5" />}
      </svg>
    </button>
  );
  if (compact) return <Lettered word="Mute">{button}</Lettered>;
  return <div className={"grid place-items-center " + className}>{button}</div>;
}

/* ---------- the dial ---------- */

const DETENT = 15; // degrees of turn per component, as the player's dial clicks

/* An edge's word, in the readout's chip, under the collar: shown while that edge is under the pointer. Each
   rule is its own string, so no two classes on one chip set the same property under the same variant. */
const LEGEND_ON = {
  prev: "[@media(hover:hover)_and_(pointer:fine)]:group-has-[[data-side=prev]:hover]/dial:flex",
  next: "[@media(hover:hover)_and_(pointer:fine)]:group-has-[[data-side=next]:hover]/dial:flex",
  up: "[@media(hover:hover)_and_(pointer:fine)]:group-has-[[data-side=up]:hover]/dial:flex",
  down: "[@media(hover:hover)_and_(pointer:fine)]:group-has-[[data-side=down]:hover]/dial:flex",
} as const;
const legend =
  "pointer-events-none absolute top-[calc(100%+0.25rem)] left-1/2 z-10 hidden -translate-x-1/2 items-center whitespace-nowrap rounded-chip bg-chip px-1.5 py-0.5 " +
  "text-caption text-chip-ink uppercase forced-colors:border ";

const side =
  "absolute top-1/4 grid h-1/2 w-1/4 cursor-pointer place-items-center text-dial-ink opacity-80 hover:opacity-100 " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";
/* The top and bottom of the cap: Index and Every component. */
const edge =
  "absolute left-1/4 grid h-1/4 w-1/2 cursor-pointer place-items-center text-dial-ink opacity-80 hover:opacity-100 " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";

function Dial({
  at,
  n,
  step,
  index,
  everything,
  turn,
  play,
  className = "",
}: { at: number | null; n: number; className?: string } & Pick<PlayObjectBodyProps, "step" | "index" | "everything" | "turn" | "play">) {
  const { play: sound } = useSound();
  const angle = useMotionValue(0);
  const hand = useHand();
  const settle = useSettle([angle]);
  const cap = useRef<HTMLDivElement>(null);
  /* Where the dial rests, in detents, unbounded: it turns the short way round to the take showing. */
  const rest = useRef(0);
  const was = useRef<number | null>(at);
  const held = useRef(false);
  const latest = useRef(turn);
  latest.current = turn;
  const latestSound = useRef(sound);
  latestSound.current = sound;

  useEffect(() => {
    /* Home stands the dial where it is: it turns from the last part shown to the next one. */
    if (at === null) return;
    const from = was.current;
    was.current = at;
    if (from === null) return;
    let d = at - from;
    if (!d) return;
    if (Math.abs(d) > n / 2) d -= Math.sign(d) * n;
    rest.current += d;
    if (!held.current) settle.to([rest.current * DETENT]);
  }, [at, n, settle]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest("[data-play-key]")) return;
    const box = cap.current!.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const deg = (x: number, y: number) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
    /* The hand turns along the ring's tangent where it pressed: up and down on the sides, across at the top and bottom. */
    const axis = Math.abs(e.clientX - cx) > Math.abs(e.clientY - cy) ? "y" : "x";
    let last = deg(e.clientX, e.clientY);
    let from = 0;
    let turned = 0;
    let stepped = 0;
    hand.begin(e, {
      axis,
      onClaim: (p) => {
        settle.hold();
        held.current = true;
        from = angle.get();
        last = deg(p.x, p.y);
      },
      onMove: (p) => {
        const a = deg(p.x, p.y);
        let d = a - last;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        last = a;
        turned += d;
        angle.set(from + turned);
        const detents = Math.trunc(turned / DETENT);
        if (detents !== stepped) {
          latestSound.current("notch");
          latest.current(detents - stepped);
          stepped = detents;
        }
      },
      onRelease: () => {
        held.current = false;
        settle.to([snap(rest.current * DETENT, { step: DETENT, origin: 0, min: -1e9, max: 1e9 })]);
      },
    });
  };

  const edgeSound = keyVoice(sound);

  return (
    <div data-part="collar" data-recorder-dial="" className={"group/dial relative size-36 [@media(max-height:52rem)]:size-28 shrink-0 rounded-pill bg-tray p-2 shadow-(--tray-shade) " + className}>
      <div
        ref={cap}
        data-part="cap"
        onPointerDown={onPointerDown}
        style={STEP}
        className={
          "relative size-full touch-none rounded-pill bg-dial shadow-(--dial-lift) select-none " +
          "has-[[data-side]:active]:shadow-(--dial-press) has-[[data-side=prev]:active]:[transform:perspective(600px)_rotateY(-6deg)] has-[[data-side=next]:active]:[transform:perspective(600px)_rotateY(6deg)] " +
          "has-[[data-side=up]:active]:[transform:perspective(600px)_rotateX(6deg)] has-[[data-side=down]:active]:[transform:perspective(600px)_rotateX(-6deg)] " +
          "forced-colors:border"
        }
      >
        {/* The knurled ring and its mark (a wedge of ink at the top of the ring) turn with the hand; the legends on the
            sides stay put. */}
        <motion.div aria-hidden="true" style={{ rotate: angle }} className="pointer-events-none absolute inset-0 rounded-pill">
          <span className="absolute inset-0 rounded-pill [background:conic-gradient(var(--dial-ink)_0deg_2deg,transparent_2deg_358deg,var(--dial-ink)_358deg),repeating-conic-gradient(color-mix(in_oklab,var(--dial-ink)_22%,transparent)_0deg_1deg,transparent_1deg_15deg)] [mask:radial-gradient(circle,transparent_66%,black_68%,black_92%,transparent_94%)]" />
        </motion.div>
        <button {...step(-1)} {...edgeSound} data-side="prev" className={side + " left-0 rounded-l-pill"}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-2.5 fill-current">
            <path d="M4 8 11 3v10z" />
          </svg>
        </button>
        <button {...step(1)} {...edgeSound} data-side="next" className={side + " right-0 rounded-r-pill"}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-2.5 fill-current">
            <path d="M12 8 5 13V3z" />
          </svg>
        </button>
        {/* Index, printed as the player's menu legend: three short rules. */}
        <button {...index} {...edgeSound} data-side="up" className={edge + " top-0 rounded-t-pill"}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 fill-current">
            <path d="M3 4h10v1.5H3zM3 7.25h10v1.5H3zM3 10.5h10V12H3z" />
          </svg>
        </button>
        {/* Every component, printed as a grid of four: the world's gallery view. */}
        <a {...everything} {...edgeSound} data-side="down" className={edge + " bottom-0 rounded-b-pill"}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 fill-current">
            <path d="M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z" />
          </svg>
        </a>
        {/* The centre: Play, in a well cut through the cap. */}
        <span data-part="well" className="absolute inset-[30%] rounded-pill p-1 shadow-(--dial-recess)" data-play-key="">
          <PlayKey play={play} onDial className="size-full" />
        </span>
      </div>
      {/* What each edge does, in words, under the hand. The names a screen reader hears are the edges' own. */}
      {(
        [
          ["prev", step(-1)["aria-label"]],
          ["next", step(1)["aria-label"]],
          ["up", index["aria-label"]],
          ["down", "Every component"],
        ] as const
      ).map(([at, word]) => (
        <span key={at} aria-hidden="true" data-part="chip" data-dial-legend={at} className={legend + LEGEND_ON[at]}>
          {word}
        </span>
      ))}
    </div>
  );
}

/* ---------- the body ---------- */

function DeviceBody({ takes, at, selector, pick, step, index, everything, turn, play, readout, screen, compact }: PlayObjectBodyProps) {
  const playing = play["aria-pressed"];
  if (compact) {
    return (
      <div className={COMPACT_BOX}>
        <div
          data-part="plate"
          className="grid shrink-0 gap-2 border-b border-line px-gutter py-3 [background:var(--slab-glass)]"
        >
          <div className="flex items-center gap-2">
            <Readout readout={readout} playing={playing} compact className="min-w-0 flex-1" />
            <Lettered word="Play">
              <PlayKey play={play} className="size-11" />
            </Lettered>
            <RecorderMute compact />
          </div>
          <Tape takes={takes} at={at} selector={selector} pick={pick} className="h-11" />
        </div>
        {screen}
      </div>
    );
  }
  /* The Slab: a single brushed-metal rim wrapping one continuous sheet of pale glass. The screen dissolves straight
     into the glass with no black bezel; under it sit the hairline tape, the printed-on-glass readout, Mute, and the
     opposite-finish dial. DOM order puts Tape, Dial (Play) and screen first, then Mute, so Tab reaches slider -> play
     -> screen in that order while grid placement lays out screen on row 1, tape on row 2, and deck across row 3. */
  return (
    <div
      data-part="frame"
      className="mx-auto flex w-full max-w-6xl min-w-0 flex-col rounded-[var(--object-radius)] p-2 [background:var(--frame)] shadow-[var(--frame-edge),var(--object-cast)] forced-colors:border"
    >
      <div
        data-part="plate"
        className="relative isolate grid min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-6 overflow-hidden rounded-[calc(var(--object-radius)-8px)] [background:var(--slab-glass)] shadow-(--cut-shade)"
      >
        <span
          aria-hidden="true"
          data-part="glass"
          className="pointer-events-none absolute inset-0 [background:var(--glass-sheen)]"
        />
        <Tape
          takes={takes}
          at={at}
          selector={selector}
          pick={pick}
          className="relative z-1 col-span-full row-start-2 mt-2 h-10 [@media(max-height:52rem)]:mt-1 [@media(max-height:52rem)]:h-9"
        />
        <Readout
          readout={readout}
          playing={playing}
          className="relative z-1 col-start-1 row-start-3 mt-3 mb-5 pl-8 [@media(max-height:52rem)]:mt-1 [@media(max-height:52rem)]:mb-3"
        />
        <Dial
          at={at}
          n={takes.length}
          step={step}
          index={index}
          everything={everything}
          turn={turn}
          play={play}
          className="relative z-1 col-start-3 row-start-3 mt-3 mr-8 mb-5 [@media(max-height:52rem)]:mt-1 [@media(max-height:52rem)]:mb-3"
        />
        <div data-slab-screen="" className="relative z-1 col-span-full row-start-1 flex">
          {screen}
        </div>
        <RecorderMute className="relative z-1 col-start-2 row-start-3 mt-3 mb-5 justify-self-end [@media(max-height:52rem)]:mt-1 [@media(max-height:52rem)]:mb-3" />
      </div>
    </div>
  );
}

/* ---------- Index: the recorder's file list ---------- */

/* A row of the list: its number, its name and its level in Geist, touching the next. The current row (under the keys
   or the pointer) is the one blue on the glass, the selection bar (--select, its words --select-ink), switched where it
   stands on the instant tier; under forced colors it is Highlight. A short window (the laptop's 30rem screen) sets the
   rows closer, so all twelve fit beside the window. */
const FILE_ROW =
  "group/row matter-target relative grid h-control-sm w-full min-w-0 cursor-pointer grid-cols-[2.5ch_minmax(0,1fr)_2.5rem] items-center gap-3 rounded-key px-3 text-left text-small select-none " +
  "[@media(max-height:52rem)]:h-7 pointer-coarse:h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";
const FILE_ROW_ON =
  "bg-select text-select-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.18)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]";
const FILE_ROW_OFF = "text-fg-muted data-pointer:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] data-pointer:text-fg";

/** How large the cued part stands in its window: as large as the window holds it at 1440 by 1000, so it is the main
    thing on the glass. A small part (a key, a figure, a gauge) stands half again its size; a conversation, which runs
    tall, a little under its own; the rest a quarter over. Where a short window cannot hold a part, its window scrolls.
    The command menu's tile is a key, its Search trigger (126px tall at 1.5); the panel it opens goes to the screen's
    OverlayRoot, outside the zoom, at its own size. */
const LIVE_SCALE: Record<string, PartScale> = {
  "schedule-deck": 1,
  "checkpoints": 1,
  "memory-bank": 1,
  "context-meter": 1,
  "tool-permissions": 1,
  "click-wheel": 1,
  "event-tape": 1,
  "file-browser": 1,
  "seven-segment": 1.5,
  gauge: 1.5,
  button: 1.5,
  "command-menu": 1,
  slider: 1,
  message: 0.75,
};

function DeviceHome({ world, takes, current, list, row, everything, part, compact }: PlayObjectHomeProps) {
  const { children: words, ...link } = everything;
  const n = takes.length;
  /* The contract's own pad for the readout's count (contract.tsx); keep the two the same, so a row's number reads as the readout's. */
  const pad = (i: number) => String(i).padStart(Math.max(2, String(n).length), "0");
  const cued = takes[current];
  return (
    <div
      className={
        "grid h-full min-h-0 overflow-auto overscroll-contain " +
        (compact ? "content-start gap-4 p-4" : "grid-cols-[minmax(0,18.5rem)_minmax(0,1fr)] gap-7 p-7 [@media(max-height:52rem)]:p-4")
      }
    >
      <div className="flex min-h-0 min-w-0 flex-col gap-2">
        {/* The list's head, as a recorder's file list prints it: the world, and how many takes are on it. A short window
            leaves it out, so the twelve rows and the link fit the 30rem screen. */}
        <p aria-hidden="true" className="flex items-baseline justify-between gap-3 px-3 text-caption text-fg-subtle [@media(max-height:52rem)]:hidden">
          <span>{world.name}</span>
          <span className="tabular-nums">{n} takes</span>
        </p>
        <nav {...list}>
          <ul className="grid">
            {takes.map((t, i) => {
              const on = i === current;
              return (
                <li key={t.id} className="grid min-w-0">
                  <button {...row(i)} style={STEP} className={FILE_ROW + " " + (on ? FILE_ROW_ON : FILE_ROW_OFF)}>
                    {/* The name first in the source, so it is the row's name; the number sits before it on the glass. */}
                    <span className="col-start-2 row-start-1 min-w-0 truncate">{t.title}</span>
                    <span aria-hidden="true" className={"col-start-1 row-start-1 text-caption tabular-nums " + (on ? "" : "text-fg-subtle")}>
                      {pad(i + 1)}
                    </span>
                    {/* The take's level, the same tick the tape prints for it. */}
                    <span aria-hidden="true" className="col-start-3 row-start-1 flex h-1 items-center bg-[color-mix(in_oklab,currentColor_22%,transparent)]">
                      <span className="h-full bg-current" style={{ width: `${level(t.id) * 100}%` }} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <a
          {...link}
          className="matter-target relative mt-auto self-start px-3 text-small text-fg underline decoration-line-strong underline-offset-4 hover:decoration-current focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
        >
          {words}
        </a>
      </div>
      {!compact && cued && (
        /* Frameless on the Slab glass: parted from the index list by a single 1px vertical hairline. */
        <div data-part="window" className="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] border-l border-line pl-7">
          <p className="flex min-w-0 items-baseline gap-2.5 pb-3 text-caption text-fg-subtle">
            <span className="shrink-0 font-title tabular-nums text-fg">{pad(current + 1)}</span>
            <span className="shrink-0 font-title text-fg">{cued.title}</span>
            <span className="min-w-0 truncate">{cued.lede}</span>
          </p>
          <div className="grid min-h-0 min-w-0 justify-items-center overflow-auto overscroll-contain p-4 [align-content:safe_center]">
            {part({ scale: LIVE_SCALE[cued.id] ?? 1.25 })}
          </div>
        </div>
      )}
    </div>
  );
}

export const device: PlayObjectBody = {
  name: "device",
  /* SCREEN_HEIGHT alone, never under its 30rem floor. Below 52rem of window, where that floor would push the dial under
     the fold, the deck gives up its height instead (DeviceBody): at 1366 by 768 and 1280 by 800 the whole frame is in
     view. There the screen is the floor, 30rem, and the command menu's panel, set 15dvh down it with a list up to 22rem
     (command-menu.tsx), would run 80px past its foot at 768; so the screen caps the list at what is left of its 30rem
     under the panel's top, its field and its footer (7rem), as a window that short caps it. The list scrolls inside. */
  shape: (compact) =>
    compact
      ? COMPACT_SCREEN
      : SCREEN_HEIGHT + " [@media(max-height:52rem)]:[--cmd-list-max:min(22rem,calc(30rem-15dvh-7rem))] w-full",
  rail: false,
  Body: DeviceBody,
  Home: DeviceHome,
  /* On a phone the list stands alone: a touch on a row opens its take at once, so the cue never moves under a finger,
     and a part above would push the list under the fold to show only the first take. */
  phonePart: "none",
};
