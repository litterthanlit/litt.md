/**
 * Run list, Matte's own touches (the list itself is components/run-list.tsx). The marks are already the one set.
 *
 * - The first run that needs you sits on a pale yellow tint, the one tinted row (R13).
 * - A failed run's grey line is why, without "Failed ·" in front: the red cross and the why say it. One marked
 *   `retryable` shows Try again.
 * - A running run's thin line is the blue of its mark, so the two read as one fact.
 */
import type { ComponentProps } from "react";
import type { RunListLook } from "@/components/run-list";

export const RUN_LIST_MATTE: RunListLook = {
  Root: (props: ComponentProps<"div">) => <div data-body="matte" {...props} />,
  tint: "bg-warning-fill",
  failedSaysWhy: true,
  progress: "bg-now-mark",
};
