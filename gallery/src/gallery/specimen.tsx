/**
 * The frame one world is shown in beside others: its own tokens, type, shape and ground, and its bodies under the
 * shared components. Compare worlds and the home page's seven panels both stand on it.
 */
import type { ReactNode } from "react";
import { MaterialProvider } from "@/motion";
import { useDark } from "./customize-state";
import { DEVICE_PLATE } from "./kit";
import { lookAttributes, type Material } from "./look";

/** What puts an element in a world of its own: that world's attributes, face, ink and corners. */
export function worldScope(world: Material, dark: boolean) {
  /* Press and Device round their shared radii for the gallery; a specimen answers its own world's. */
  const radii = world === "press" || world === "device" ? " [--radius-control:4px] [--radius-surface:8px]" : "";
  return { attributes: lookAttributes({ accent: "world", material: world }, dark), className: "font-sans text-fg" + radii };
}

export function WorldFrame({ world, className = "", children }: { world: Material; className?: string; children: ReactNode }) {
  const scope = worldScope(world, useDark());
  const ground = world === "device" ? DEVICE_PLATE : "bg-canvas outline-1 -outline-offset-1 outline-line";
  return (
    <div
      {...scope.attributes}
      data-compare-world={world}
      className={"relative min-w-0 rounded-surface " + ground + " " + scope.className + " " + className}
    >
      <MaterialProvider material={world}>{children}</MaterialProvider>
    </div>
  );
}
