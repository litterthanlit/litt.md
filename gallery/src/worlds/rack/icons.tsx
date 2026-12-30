/**
 * StatusIcon, the Rack body: a status is a tile. Done is one solid green square, work under way is four that change places,
 * failed is red, and what waits or was skipped is a small grey one. No shape stands in it: shapes are the agents'.
 *
 * Decorative, as in every world: the words beside it say the status.
 */
import type { SVGProps } from "react";
import type { StepStatus } from "@/components/icons";
import { tileFill, useTileBeat } from "@/motion/tiles";

const SPOTS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;

export function StatusIconRackBody({ status, size = 16, ...p }: Omit<SVGProps<SVGSVGElement>, "ref"> & { status: StepStatus; size?: number | string }) {
  const beat = useTileBeat(status === "running");
  return (
    <svg data-status-mark="" data-body="rack" viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" focusable="false" shapeRendering="crispEdges" {...p}>
      {status === "running" ? (
        ([0, 1, 2, 1] as const).map((tone, i) => {
          const [x, y] = SPOTS[(i + beat) % 4]!;
          return <rect key={i} width={7} height={7} className="transition-transform duration-150 ease-[steps(3,end)] motion-reduce:transition-none forced-colors:fill-[CanvasText]!" style={{ fill: tileFill("blue", tone), transform: `translate(${1 + x * 7}px, ${1 + y * 7}px)` }} />;
        })
      ) : status === "done" || status === "failed" ? (
        <rect x={1} y={1} width={14} height={14} className="forced-colors:fill-[CanvasText]!" style={{ fill: tileFill(status === "done" ? "green" : "red") }} />
      ) : (
        <rect x={5} y={5} width={6} height={6} fill="currentColor" />
      )}
    </svg>
  );
}
