/**
 * Run, the Matte body: Depth's run with Matte's one set of marks. A run that failed says why in one line beside its red
 * cross and offers Try again.
 */
import type { RunBodyProps } from "@/components/run";
import { RunFlatBody, type RunSkin } from "@/worlds/flat/run";
import { MatteCrewMark } from "@/worlds/matte/parallel-agents";

const SKIN: RunSkin = { Mark: MatteCrewMark, why: true };

export function RunMatteBody(props: RunBodyProps) {
  return <RunFlatBody {...props} skin={SKIN} data-body="matte" />;
}
