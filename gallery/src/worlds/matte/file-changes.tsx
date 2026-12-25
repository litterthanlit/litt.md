/** File changes, the Matte body: Depth's list, where a kept file has the one done mark beside its word. */
import type { FileChangesBodyProps } from "@/components/file-changes";
import { StatusIcon } from "@/components/icons";
import { FileChangesFlatBody } from "@/worlds/flat/file-changes";

export function FileChangesMatteBody(props: FileChangesBodyProps) {
  return <FileChangesFlatBody {...props} data-body="matte" keptMark={<StatusIcon status="done" size={14} className="text-done-mark forced-colors:text-[CanvasText]" />} />;
}
