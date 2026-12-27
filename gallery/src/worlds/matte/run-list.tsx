/**
 * Run list, Matte's own touches (the list itself is components/run-list.tsx). The marks are already the one set.
 *
 * - A failed run's grey line is why, without "Failed ·" in front: the red cross and the why say it. One marked
 *   `retryable` shows Try again.
 * - A running run says how far it is in its grey line ("Writing the first scene, 45%"), with no thin line under it.
 * - Its moment is the climb: a run that comes to need you goes to the top by itself and the others make room. When you
 *   have answered it goes back to its place.
 */
import { useState, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { useMotionDial } from "@/motion";
import { useChange } from "@/motion/change";
import type { RunListLook } from "@/components/run-list";

/** A row that glides to its new place, transform only. The one that needs you is a raised block while it climbs, so it passes over the others' words. */
function Item({ className, ...props }: { className: string; "data-body"?: string; "data-needs-you"?: ""; children: ReactNode }) {
  const { reduced } = useMotionDial();
  const [moving, setMoving] = useState(false);
  const climbs = props["data-needs-you"] === "";
  return (
    <motion.li
      layout={reduced ? false : "position"}
      transition={useChange("expressive")}
      onLayoutAnimationStart={() => setMoving(true)}
      onLayoutAnimationComplete={() => setMoving(false)}
      className={className + (climbs ? " z-10" : "") + (climbs && moving ? " rounded-[calc(var(--radius-surface)-4px)] bg-block shadow-(--block-lift)" : "")}
      {...props}
    />
  );
}

export const RUN_LIST_MATTE: RunListLook = {
  Root: (props: ComponentProps<"div">) => <div data-body="matte" {...props} />,
  Item,
  failedSaysWhy: true,
  saysPercent: true,
};
