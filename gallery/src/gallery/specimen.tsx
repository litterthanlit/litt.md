/**
 * The frame one world is shown in beside others: its own tokens, type, shape and ground, and its bodies under the
 * shared components. Compare worlds and the home page's seven panels both stand on it.
 */
import type { ReactNode } from "react";
import { MaterialProvider } from "@/motion";
import { useDark } from "./customize-state";
import { DEVICE_PLATE } from "./kit";
import { lookAttributes, type Material } from "./look";

export function WorldFrame({ world, className = "", children }: { world: Material; className?: string; children: ReactNode }) {
  const dark = useDark();
  /* Press and Device round their shared radii for the gallery; a specimen frame answers its own world's. */
  const radii = world === "press" || world === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "";
  const ground = world === "device" ? DEVICE_PLATE : "bg-canvas outline-1 -outline-offset-1 outline-line";
  return (
    <div
      {...lookAttributes({ accent: "world", material: world }, dark)}
      data-compare-world={world}
      className={"relative min-w-0 rounded-surface font-sans text-fg " + ground + radii + " " + className}
    >
      <MaterialProvider material={world}>{children}</MaterialProvider>
    </div>
  );
}
