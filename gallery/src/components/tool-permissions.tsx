/**
 * ToolPermissions: which tools an agent may use, with a switch each (skills/matter-ui/taste/anatomies.md, Tool permissions).
 *
 * - One part, four props: `tools`, `value`, `onValueChange` and `label`, the list's name. The loud thing is each tool's
 *   name, in ink. The logo is grey, the scope is grey, and the switch at the end alone says on or off: the logo never
 *   changes with it. There is no count, no paper and no bead behind the logo.
 * - A tool that cannot be changed (`disabled`) has a locked switch and says why in its scope line: put the reason in
 *   `scope` ("Locked by your workspace"). Left empty, the line says "Locked".
 * - `value` is the ids of the allowed tools. Without it the part keeps its own, starting from each tool's `allowed`.
 * - Depth (the default body, here): rows on the page, no paper. Device (worlds/device/tool-permissions.tsx): hairline rows
 *   with Device's toggle key.
 * - Keyboard: Tab moves across the switches, Space or Enter flips the focused one. A polite live region says
 *   "Figma allowed" or "Figma blocked".
 *
 * An Ask tier (a tool that asks first) is not a state of this part: a call that asks is the Approval part.
 */
import { useState, type ReactNode } from "react";
import { Switch } from "@/components/switch";
import { ToolLogo, type ToolBrand } from "@/components/tool-call";
import { byWorld, useMaterial } from "@/motion";
import { ToolPermissionsDeviceBody } from "@/worlds/device/tool-permissions";

export type ToolPermissionItem = {
  /** Stable identifier for this tool. */
  id: string;
  /** Built-in monochrome vector mark. Omit if passing a custom `logo` node. */
  brand?: ToolBrand;
  /** Optional custom 16px mark; overrides `brand`. */
  logo?: ReactNode;
  /** App or tool name, e.g. "GitHub", "Linear", "File write". */
  name: string;
  /** Grey scope line, e.g. "litterthanlit/matter-ui". For a locked tool, the reason it is locked. */
  scope?: string;
  /** Whether the tool starts allowed, when `value` is not passed. */
  allowed?: boolean;
  /** Locks this tool's switch, for a policy the person cannot change. Say why in `scope`. */
  disabled?: boolean;
};

export type ToolPermissionsProps = {
  /** The tools, in order. */
  tools: ToolPermissionItem[];
  /** The ids of the allowed tools, when you control the list. Pair it with `onValueChange`. */
  value?: string[];
  /** Fires with the next list of allowed ids whenever a switch flips. */
  onValueChange?: (ids: string[]) => void;
  /** The list's name for a screen reader. Default "Tool permissions". */
  label?: string;
  className?: string;
};

/** What a body draws: the contract has already worked out who is on, and flips one on a hand. */
export type ToolPermissionsBodyProps = {
  label: string;
  tools: ToolPermissionItem[];
  isOn: (id: string) => boolean;
  onFlip: (tool: ToolPermissionItem, on: boolean) => void;
  live: string;
  className: string;
};

/** The line under a tool's name: its scope, or for a locked tool the reason it is locked. */
export const scopeLine = (tool: ToolPermissionItem) => tool.scope ?? (tool.disabled ? "Locked" : undefined);

/** Which tools an agent may use, one switch each. Depth draws rows on the page; Device draws hairline rows with toggle keys. */
export function ToolPermissions({ tools, value: controlledIds, onValueChange, label = "Tool permissions", className = "" }: ToolPermissionsProps) {
  const [live, setLive] = useState("");
  const [ownIds, setOwnIds] = useState<string[]>(() => tools.filter((t) => t.allowed).map((t) => t.id));
  const ids = controlledIds ?? ownIds;
  const on = new Set(ids);

  const onFlip = (tool: ToolPermissionItem, next: boolean) => {
    const out = next ? [...ids.filter((id) => id !== tool.id), tool.id] : ids.filter((id) => id !== tool.id);
    if (controlledIds === undefined) setOwnIds(out);
    onValueChange?.(out);
    setLive(`${tool.name} ${next ? "allowed" : "blocked"}`);
  };

  const Body = byWorld(useMaterial(), { press: ToolPermissionsFlatBody, device: ToolPermissionsDeviceBody });
  return <Body label={label} tools={tools} isOn={(id) => on.has(id)} onFlip={onFlip} live={live} className={className} />;
}

/** Depth: rows on the page. The logo and scope are grey, the name is ink, and the switch alone says on or off. */
function ToolPermissionsFlatBody({ label, tools, isOn, onFlip, live, className }: ToolPermissionsBodyProps) {
  return (
    <div data-body="flat" data-depth-part="tool-permissions" className={"@container w-full max-w-md min-w-0 text-fg " + className}>
      <ul aria-label={label} className="m-0 grid min-w-0 list-none grid-cols-1 gap-1 p-0">
        {tools.map((tool) => {
          const scope = scopeLine(tool);
          return (
            <li key={tool.id} className="grid min-w-0 grid-cols-1">
              <Switch
                checked={isOn(tool.id)}
                disabled={tool.disabled}
                onCheckedChange={(checked) => onFlip(tool, checked)}
                className="min-w-0 py-1.5"
                label={
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <span aria-hidden="true" data-tool-logo="" className="grid size-5 shrink-0 place-items-center text-fg-subtle">
                      {tool.logo ?? (tool.brand ? <ToolLogo brand={tool.brand} /> : null)}
                    </span>
                    <span className="grid min-w-0 flex-1 grid-cols-1">
                      <span className="min-w-0 truncate text-small font-title text-fg">{tool.name}</span>
                      {scope && (
                        <span data-tool-scope="" className="min-w-0 truncate text-caption font-normal text-fg-muted">
                          {scope}
                        </span>
                      )}
                    </span>
                  </span>
                }
              />
            </li>
          );
        })}
      </ul>
      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </div>
  );
}
