/**
 * ToolPermissions: which tools an agent may use, with a switch each (skills/matter-ui/taste/matter-principles.md).
 *
 * - One loud thing: each tool's name, in ink. Its scope is grey under it, and a quiet tabular "3 of 4 on" in the header
 *   says how many are allowed. The switch says on or off, and nothing else repeats it.
 * - Flat (the page): one white paper, a 32px grey bead holding the tool's monochrome mark (`ToolLogo`, in ink when the
 *   tool is on, in the subtle ink when off) and Flat's over-centre `Switch` at the row's end.
 * - Device: no paper. Rows part by 1px hairlines, a recessed lamp lights when the tool is on, the scope is mono, and
 *   the switch is Device's toggle key. Silent and still at rest.
 * - One contract, two bodies. This file holds the props, the allowed list (controlled or its own), the live message
 *   and the Flat body (the default). worlds/device/tool-permissions.tsx is the Device body.
 * - Keyboard: Tab moves across the switches, Space or Enter flips the focused one. A polite live region says
 *   "Figma allowed" or "Figma blocked".
 *
 * An Ask tier (a tool that asks first) is not a state of this part: a call that asks is a `ToolApproval`.
 */
import { useId, useState, type ReactNode } from "react";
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
  /** Quiet scope line under the name, e.g. "litterthanlit/matter-ui" or "src/** · patch". */
  scope?: string;
  /** Whether the tool starts allowed, when the list is not controlled. */
  allowed?: boolean;
  /** Fixes this tool's switch, for a policy the person cannot change. */
  disabled?: boolean;
};

export type ToolPermissionsProps = {
  /** Header title, e.g. "Tool permissions". */
  title?: string;
  /** The tools, in order. */
  tools: ToolPermissionItem[];
  /** The ids of the allowed tools, when you control the list. Pair it with `onAllowedChange`. */
  allowedIds?: string[];
  /** Fires with the next list of allowed ids whenever a switch flips. */
  onAllowedChange?: (ids: string[]) => void;
  className?: string;
};

/** What a body draws: the contract has already worked out who is on, and flips one on a hand. */
export type ToolPermissionsBodyProps = {
  title: string;
  tools: ToolPermissionItem[];
  isOn: (id: string) => boolean;
  count: string;
  onFlip: (tool: ToolPermissionItem, on: boolean) => void;
  live: string;
  className: string;
};

/** Which tools an agent may use, one switch each. Flat draws a white paper with app marks; Device draws hairline rows with lamps. */
export function ToolPermissions({
  title = "Tool permissions",
  tools,
  allowedIds: controlledIds,
  onAllowedChange,
  className = "",
}: ToolPermissionsProps) {
  const [live, setLive] = useState("");
  const [ownIds, setOwnIds] = useState<string[]>(() => tools.filter((t) => t.allowed).map((t) => t.id));
  const ids = controlledIds ?? ownIds;
  const on = new Set(ids);

  const onFlip = (tool: ToolPermissionItem, next: boolean) => {
    const out = next ? [...ids.filter((id) => id !== tool.id), tool.id] : ids.filter((id) => id !== tool.id);
    if (controlledIds === undefined) setOwnIds(out);
    onAllowedChange?.(out);
    setLive(`${tool.name} ${next ? "allowed" : "blocked"}`);
  };

  const Body = byWorld(useMaterial(), { press: ToolPermissionsFlatBody, device: ToolPermissionsDeviceBody });
  return (
    <Body
      title={title}
      tools={tools}
      isOn={(id) => on.has(id)}
      count={`${tools.filter((t) => on.has(t.id)).length} of ${tools.length} on`}
      onFlip={onFlip}
      live={live}
      className={className}
    />
  );
}

/** Flat: one white paper, the tool's mark in a grey bead, and Flat's over-centre switch. */
function ToolPermissionsFlatBody({ title, tools, isOn, count, onFlip, live, className }: ToolPermissionsBodyProps) {
  const titleId = useId();
  return (
    <div data-body="flat" className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-labelledby={titleId}
        data-depth-part="tool-permissions"
        data-part="paper"
        className="matter-paper grid grid-cols-1 gap-3 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border @sm:p-5 in-[.flat-stage]:gap-2 in-[.flat-stage]:p-4"
      >
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <p id={titleId} className="min-w-0 truncate text-body font-title text-fg">
            {title}
          </p>
          <span className="shrink-0 text-small font-normal tabular-nums text-fg-muted">{count}</span>
        </div>

        <ul className="grid min-w-0 grid-cols-1 gap-1 in-[.flat-stage]:gap-0.5">
          {tools.map((tool) => {
            const on = isOn(tool.id);
            return (
              <li key={tool.id} data-connected={on} className="grid min-w-0 grid-cols-1">
                <Switch
                  align="end"
                  checked={on}
                  disabled={tool.disabled}
                  onCheckedChange={(checked) => onFlip(tool, checked)}
                  className="min-w-0 py-1.5 in-[.flat-stage]:py-1"
                  label={
                    <span className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        aria-hidden="true"
                        data-tool-logo="" data-depth-bead=""
                        className={
                          "grid size-8 shrink-0 place-items-center rounded-pill bg-block transition-colors duration-(--dur-instant) ease-matter " +
                          (on ? "text-fg" : "text-fg-subtle")
                        }
                      >
                        {tool.logo ?? (tool.brand ? <ToolLogo brand={tool.brand} /> : null)}
                      </span>
                      <span className="grid min-w-0 flex-1 grid-cols-1">
                        <span className="min-w-0 truncate text-small font-title text-fg">{tool.name}</span>
                        {tool.scope && <span data-tool-scope="" className="min-w-0 truncate text-caption font-normal text-fg-muted">{tool.scope}</span>}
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
      </section>
    </div>
  );
}
