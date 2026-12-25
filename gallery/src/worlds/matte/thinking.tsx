/**
 * Thinking, Matte's line while the agent thinks (the part is components/thinking.tsx): grey, as every working line is,
 * with the blue half disc that means working in the chevron's place.
 */
import { StatusIcon } from "@/components/icons";

export const THINKING_MATTE = {
  active: "text-fg-subtle ",
  Mark: () => <StatusIcon data-body="matte" status="running" className="shrink-0 text-now-mark forced-colors:text-[CanvasText]" />,
};
