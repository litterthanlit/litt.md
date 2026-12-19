/**
 * CrewContext, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat; v1.25): how much of a crew's context
 * window is used, and which agent brought each part of it in.
 *
 * - Paper on the grey ground. The head says "Context" and the tokens used of the window in the muted ink.
 * - The figure is the share used (CrewFigure, "78%" "used"), rolling on the expressive spring.
 * - The stack: one rounded segment per source in the hue of the agent that brought it, sized by its tokens, and the
 *   free space in the grey block. Segments resize on the responsive spring. Under it, a legend row per source: a
 *   square in its hue, its name, and its tokens in the muted ink, tabular.
 * - Past 90% the head's count gains an amber triangle and the words "Nearly full", in ink.
 * - Semantics: a group named "Context"; the stack is a meter with the share used and the full sentence as its value
 *   text; the legend is a list. The stack's segments are aria-hidden.
 */
import { motion } from "motion/react";
import { useTransition } from "@/motion";
import { AgentMark } from "@/components/agent-mark";
import { WarningIcon } from "@/components/icons";
import { CrewFigure, HUE_FILL, hueToAgent, type CrewHue } from "@/components/crew-status";

export type CrewSource = {
  /** What it is: "Code", "Docs", "Tests", "Chat". */
  name: string;
  /** The hue of the agent that brought it in. */
  hue: CrewHue;
  /** Tokens it takes. */
  tokens: number;
};

export type CrewContextProps = {
  /** The sources in the window, largest first reads best. */
  sources: CrewSource[];
  /** The window's size in tokens: 128000. */
  limit: number;
  className?: string;
};

const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

/** A crew's context window: the share used, and a stack of sources in the hue of the agent that brought each. A Flat part. */
export function CrewContext({ sources, limit, className = "" }: CrewContextProps) {
  const grow = useTransition("responsive");
  const used = sources.reduce((a, s) => a + s.tokens, 0);
  const share = Math.min(100, Math.round((used / limit) * 100));
  const nearly = share >= 90;
  const free = Math.max(0, limit - used);

  return (
    <div role="group" aria-label="Context" data-part="paper" data-depth-part="crew-context" className={"matter-paper grid w-full max-w-md min-w-0 gap-3 rounded-surface bg-surface-1 p-4 text-fg sm:p-5 forced-colors:border " + className}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="text-body font-label">Context</span>
        <span className={"inline-flex items-center gap-1.5 text-small whitespace-nowrap tabular-nums " + (nearly ? "font-label text-fg" : "text-fg-muted")}>
          {nearly && <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark" />}
          {nearly ? "Nearly full, " : ""}
          {`${k(used)} of ${k(limit)}`}
        </span>
      </div>

      <span aria-hidden="true">
        <CrewFigure value={`${share}%`} unit="used" />
      </span>

      <div
        role="meter"
        aria-label="Context used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={share}
        aria-valuetext={`${share}% used, ${k(used)} of ${k(limit)} tokens`}
        className="flex h-3 gap-[3px] forced-colors:border"
      >
        {sources.map((s) => (
          <motion.span
            key={s.name}
            aria-hidden="true"
            className={"min-w-1 rounded-control forced-colors:bg-[CanvasText] " + HUE_FILL[s.hue]}
            initial={false}
            animate={{ flexGrow: s.tokens }}
            transition={grow}
          />
        ))}
        <motion.span aria-hidden="true" className="rounded-control bg-block" initial={false} animate={{ flexGrow: free }} transition={grow} />
      </div>

      <ul className="m-0 grid list-none gap-1.5 p-0">
        {sources.map((s) => (
          <li key={s.name} className="grid grid-cols-[1.125rem_minmax(0,1fr)_auto] items-center gap-2 text-body">
            <AgentMark agent={hueToAgent(s.hue)} size={18} decorative />
            <span className="min-w-0 truncate">{s.name}</span>
            <span className="text-small tabular-nums text-fg-muted">{k(s.tokens)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
