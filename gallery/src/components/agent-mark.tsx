/**
 * AgentMark, a Depth part with a Device body (worlds/device/agent-mark.tsx, a halftone screen) (skills/matter-ui/taste/
 * matter-principles.md, Flat): one playful agent glyph in its own traditional Japanese colour, with six states (idle,
 * thinking, working, waiting, done, sorry), seven phases of work (searching, organizing, reasoning, planning, building,
 * running, writing) that are states of the same mark, and sizes from 16 to 112px.
 *
 * - A phase is a state: reasoning and planning move as thinking does, the other five as working does. It says what the
 *   agent is doing; the words for it (a sentence, "3 of 8") belong beside the mark, in your own row, and the steps are a Plan.
 * - Device draws the same states as a halftone form on a small dot-matrix screen: the colours are Depth's, so Device has
 *   none, and the agent is named by the label.
 * - Eight agents, eight glyphs, eight colours from a traditional Japanese palette (Vesper / Ruri, Oriel / Sumire,
 *   Rill / Shu, Admiral / Wakatake, Crocus / Asagi, Moss / Moegi, Dawn / Yamabuki, Equinox / Tsutsuji). Each agent's
 *   colour only ever marks that agent; Beni is reserved for sorry.
 * - 3-stop vertical gradient in the agent's own hue (`top oklch(min(L+.12,.94) C*.85 h+6)`, middle stop from the
 *   agent's `--agent-vesper` … `--agent-equinox` token, `bottom oklch(L-.08 C h-6)`), a 55%-to-0% top screen sheen from
 *   24px up, and a hue-matched drop shadow.
 * - Below 24px: a 16% wash of the agent colour behind the glyph, with the glyph drawn at 72%.
 * - Motion: thinking breathes to 1.06; working pulses each `.p` part in order, 150ms apart; waiting bobs inside a
 *   Depth blue ring; done pops once into a white check on a circle in the agent’s colour; sorry turns Beni and shakes once. Under reduced
 *   motion every state is static.
 * - Semantics: `role="img"` with `aria-label` by default (naming the agent and the active state); pass
 *   `decorative` to hide it from assistive technology when the agent is already named beside it.
 */
import { useId, type CSSProperties } from "react";
import { motion } from "motion/react";
import { byWorld, useMaterial, useMotionDial, useTransition } from "@/motion";
import { AgentMarkDeviceBody } from "@/worlds/device/agent-mark";
import { AGENTS, GLYPHS, type GlyphPart } from "./agent-glyphs";

export { AGENTS, GLYPHS, type GlyphPart };

/** One of Depth's eight named agents. */
export type AgentId = (typeof AGENTS)[number]["id"];

/** Metadata for one agent in Depth's team. */
export type AgentInfo = (typeof AGENTS)[number];

/** The six states an AgentMark renders. */
export type AgentMarkState = "idle" | "thinking" | "working" | "waiting" | "done" | "sorry" | AgentMarkPhase;

/** The seven things an agent can be doing besides thinking, each a state of the same mark. */
export type AgentMarkPhase = "searching" | "organizing" | "reasoning" | "planning" | "building" | "running" | "writing";

/** The phases in the order an agent usually passes through them, with `thinking` first. */
export const AGENT_PHASES: readonly AgentMarkState[] = ["thinking", "searching", "organizing", "reasoning", "planning", "building", "running", "writing"];

/** The six states, in display order. A phase (see `AGENT_PHASES`) is a state too. */
export const AGENT_STATES: readonly AgentMarkState[] = ["idle", "thinking", "working", "waiting", "done", "sorry"];

/** Human-readable words for each state. */
export const AGENT_STATE_WORDS: Record<AgentMarkState, string> = {
  idle: "Idle",
  thinking: "Thinking",
  working: "Working",
  waiting: "Waiting",
  done: "Done",
  sorry: "Sorry",
  searching: "Searching",
  organizing: "Organizing",
  reasoning: "Reasoning",
  planning: "Planning",
  building: "Building",
  running: "Running",
  writing: "Writing",
};

/** How the Depth glyph moves in a state: reasoning and planning think, every other phase works. */
const motionOf = (state: AgentMarkState): "idle" | "thinking" | "working" | "waiting" | "done" | "sorry" =>
  state === "reasoning" || state === "planning" ? "thinking" : state === "searching" || state === "organizing" || state === "building" || state === "running" || state === "writing" ? "working" : state;

/** CSS token for each agent's colour in tokens.css. */
export const AGENT_TOKENS: Record<AgentId, string> = {
  vesper: "--agent-vesper",
  oriel: "--agent-oriel",
  rill: "--agent-rill",
  admiral: "--agent-admiral",
  crocus: "--agent-crocus",
  moss: "--agent-moss",
  dawn: "--agent-dawn",
  equinox: "--agent-equinox",
};

const AGENT_MAP: Record<AgentId, AgentInfo> = Object.fromEntries(AGENTS.map((a) => [a.id, a])) as Record<AgentId, AgentInfo>;
const BENI = { L: 0.58, C: 0.2, h: 22 } as const;
const DONE_PATH = "m7 12.5 3.5 3.5 6.5-7.5";

export type AgentMarkProps = {
  /** Which agent to draw: vesper, oriel, rill, admiral, crocus, moss, dawn or equinox. */
  agent: AgentId;
  /** Rendered size in pixels (16 to 112). Below 24px draws a 16% wash with the glyph at 72%; 24px up adds the white top sheen. Default 36. */
  size?: number;
  /** Current state: idle, thinking, working, waiting, done or sorry, or what it is doing: searching, organizing, reasoning, planning, building, running or writing. Default "idle". */
  state?: AgentMarkState;
  /** Hides the mark from assistive technology (aria-hidden="true") when text beside it already names the agent. */
  decorative?: boolean;
  className?: string;
};

const clampSize = (n: number) => Math.max(16, Math.min(112, Math.round(n)));
const wrapHue = (h: number) => ((h % 360) + 360) % 360;
const round4 = (n: number) => Number(n.toFixed(4));

function stopsFor(L: number, C: number, h: number) {
  const topL = round4(Math.min(L + 0.12, 0.94));
  const topC = round4(C * 0.85);
  const topH = round4(wrapHue(h + 6));
  const botL = round4(Math.max(0, L - 0.08));
  const botH = round4(wrapHue(h - 6));
  const top = `oklch(${topL} ${topC} ${topH})`; // matter-allow: Depth AgentMark 3-stop gradient derived from agent-glyphs L/C/h
  const bot = `oklch(${botL} ${round4(C)} ${botH})`; // matter-allow: Depth AgentMark 3-stop gradient derived from agent-glyphs L/C/h
  return { top, bot };
}

function renderPart(part: GlyphPart, index: number, paint: string, keyPrefix: string, isSheen = false) {
  const wrapStyle = { transformBox: "fill-box", transformOrigin: "center" } as CSSProperties;
  let shape;
  if (part.el === "path") {
    if ("stroke" in part && part.stroke !== undefined) {
      shape = (
        <path
          className={isSheen ? "p" : "p forced-colors:stroke-[CanvasText]"}
          d={part.d}
          fill="none"
          stroke={paint}
          strokeWidth={part.stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    } else if ("edge" in part && part.edge !== undefined) {
      shape = (
        <path
          className={isSheen ? "p" : "p forced-colors:fill-[CanvasText] forced-colors:stroke-[CanvasText]"}
          d={part.d}
          fill={paint}
          stroke={paint}
          strokeWidth={part.edge}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    } else {
      shape = <path className={isSheen ? "p" : "p forced-colors:fill-[CanvasText]"} d={part.d} fill={paint} />;
    }
  } else if (part.el === "circle") {
    shape = <circle className={isSheen ? "p" : "p forced-colors:fill-[CanvasText]"} cx={part.cx} cy={part.cy} r={part.r} fill={paint} />;
  } else if (part.el === "ellipse") {
    shape = (
      <ellipse
        className={isSheen ? "p" : "p forced-colors:fill-[CanvasText]"}
        cx={part.cx}
        cy={part.cy}
        rx={part.rx}
        ry={part.ry}
        transform={part.transform}
        fill={paint}
      />
    );
  } else {
    shape = <rect className={isSheen ? "p" : "p forced-colors:fill-[CanvasText]"} x={part.x} y={part.y} width={part.width} height={part.height} rx={part.rx} fill={paint} />;
  }
  return (
    <g key={`${keyPrefix}-${index}`} data-p-wrap="" data-p-index={index} style={wrapStyle}>
      {shape}
    </g>
  );
}

/** One playful Depth agent mark in its own traditional Japanese colour, with six states and sizes from 16 to 112px. A Depth part. */
export function AgentMark(props: AgentMarkProps) {
  const Body = byWorld(useMaterial(), { press: AgentMarkFlatBody, device: AgentMarkDeviceBody });
  return <Body {...props} />;
}

function AgentMarkFlatBody({ agent, size = 36, state = "idle", decorative = false, className = "" }: AgentMarkProps) {
  const { reduced } = useMotionDial();
  const arrive = useTransition("expressive");
  const uid = useId().replace(/:/g, "");

  const info = AGENT_MAP[agent] ?? AGENTS[0];
  const parts = GLYPHS[info.glyph];
  const px = clampSize(size);
  const small = px < 24;
  const move = motionOf(state);
  const sorry = move === "sorry";
  const waiting = move === "waiting";
  const done = move === "done";
  const token = sorry ? "--agent-beni" : AGENT_TOKENS[info.id];
  /* Heat has no round corners, so its plate and its ring are square. */
  const corner = byWorld(useMaterial(), { press: "rounded-pill", heat: "rounded-none" });
  const palette = sorry ? BENI : info;
  const { top, bot } = stopsFor(palette.L, palette.C, palette.h);

  const gradId = `am-g-${uid}`;
  const sheenId = `am-s-${uid}`;
  const paint = `url(#${gradId})`;
  const sheenPaint = `url(#${sheenId})`;

  // SVG defaults to objectBoundingBox, so even the smallest petal gets the full light range.
  const gradients = (
    <defs>
      <linearGradient id={gradId} x2="0" y2="1">
        <stop offset="0%" stopColor={top} />
        <stop offset="50%" stopColor={`var(${token})`} />
        <stop offset="100%" stopColor={bot} />
      </linearGradient>
      {!small && (
        <linearGradient id={sheenId} x2="0" y2="1">
          <stop offset="0%" stopColor="var(--flat-glass-primary-ink)" stopOpacity="0.55" />
          <stop offset="45%" stopColor="var(--flat-glass-primary-ink)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--flat-glass-primary-ink)" stopOpacity="0" />
        </linearGradient>
      )}
    </defs>
  );

  const ariaLabel = (state === "idle" ? info.name : `${info.name}, ${AGENT_STATE_WORDS[state]}`);
  const shadowY = round4(Math.max(1, px * 0.055));
  const shadowBlur = round4(Math.max(2, px * 0.13));
  const svgStyle: CSSProperties = {
    width: small ? "72%" : "100%",
    height: small ? "72%" : "100%",
    isolation: "isolate",
    filter: small ? undefined : `drop-shadow(0 ${shadowY}px ${shadowBlur}px color-mix(in oklab, var(${token}) 38%, transparent))`, // matter-allow: Depth AgentMark hue-matched drop shadow
  };
  const rootStyle: CSSProperties = {
    width: px,
    height: px,
    backgroundColor: small ? `color-mix(in oklab, var(${token}) 16%, transparent)` : undefined,
  };

  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : ariaLabel}
      aria-hidden={decorative ? "true" : undefined}
      data-depth-part="agent-mark"
      data-agent={info.id}
      data-state={move}
      data-small={small ? "" : undefined}
      data-reduced={reduced ? "" : undefined}
      style={rootStyle}
      className={
        "relative inline-grid shrink-0 place-items-center select-none " +
        (small || waiting ? corner + " " : "") +
        className
      }
    >
      {waiting && (
        <span
          aria-hidden="true"
          data-agent-ring=""
          style={{ inset: small ? -2 : -3 }}
          className={"pointer-events-none absolute border-2 border-(--flat-blue) forced-colors:border-[Highlight] " + corner}
        />
      )}
      <span data-agent-stage="" className="grid size-full place-items-center">
        {done ? (
          <motion.svg
            key={`done-${info.id}`}
            viewBox="0 0 24 24"
            focusable="false"
            aria-hidden="true"
            initial={reduced ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={arrive}
            style={svgStyle}
            className="block overflow-visible forced-colors:filter-none"
          >
            {gradients}
            <circle className="p forced-colors:fill-[CanvasText]" cx="12" cy="12" r="10" fill={paint} />
            {!small && (
              <circle className="mix-blend-screen forced-colors:hidden" cx="12" cy="12" r="10" fill={sheenPaint} />
            )}
            <path
              className="forced-colors:stroke-[Canvas]"
              d={DONE_PATH}
              fill="none"
              stroke="var(--flat-glass-primary-ink)"
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            focusable="false"
            aria-hidden="true"
            style={svgStyle}
            className="block overflow-visible forced-colors:filter-none"
          >
            {gradients}
            <g>
              {parts.map((part, i) => renderPart(part, i, paint, "base", false))}
            </g>
            {!small && (
              <g style={{ mixBlendMode: "screen" }} className="pointer-events-none forced-colors:hidden">
                {parts.map((part, i) => renderPart(part, i, sheenPaint, "sheen", true))}
              </g>
            )}
          </svg>
        )}
      </span>
    </span>
  );
}
