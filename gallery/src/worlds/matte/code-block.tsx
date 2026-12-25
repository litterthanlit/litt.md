/**
 * Code block, the Matte body of its lines (the block itself is components/code-block.tsx): a removed line on pale red and
 * an added one on pale green. Their - and + stay, so colour never says it alone.
 */
import type { ComponentProps } from "react";

export function CodeBlockMatteLines({ className = "", ...rest }: ComponentProps<"code">) {
  return <code data-body="matte" {...rest} className={className + " [&>[data-row=add]]:bg-success-fill [&>[data-row=remove]]:bg-danger-fill"} />;
}
