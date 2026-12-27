/**
 * Run list, Matte's own touches (the list itself is components/run-list.tsx). The marks are already the one set.
 *
 * - A failed run's grey line is why, without "Failed ·" in front: the red cross and the why say it. One marked
 *   `retryable` shows Try again.
 * - A running run says how far it is in its grey line ("Writing the first scene, 45%"), with no thin line under it.
 */
import type { ComponentProps } from "react";
import type { RunListLook } from "@/components/run-list";

export const RUN_LIST_MATTE: RunListLook = {
  Root: (props: ComponentProps<"div">) => <div data-body="matte" {...props} />,
  failedSaysWhy: true,
  saysPercent: true,
};
