/**
 * ToolConnectors, a Flat part (skills/matter-ui/taste/matter-principles.md, Flat): an agent's connected apps and MCP tools
 * on one white paper, pairing monochrome vector marks (`ToolLogo`) with Flat's over-centre tactile `Switch`.
 *
 * - Each switch carries the connection state. The header summarizes the enabled tools.
 * - Each tool sits beside a 32px monochrome logo in the grey bubble (`bg-block`: the mark in the ink when connected, in
 *   the subtle ink when off) and Flat's real draggable/clickable `Switch` (`align="end"`), which alone says on or off,
 *   so the ink stays for what is happening now (a running call, a current step) when it sits beside the other agent parts.
 * - Header carries one quiet tabular count (`3 of 4 on`) that updates live as tools toggle.
 * - Zero status dots, zero multi-hue brand chrome, zero external favicon fetches.
 */
import { useId, useState, type ReactNode } from "react";
import { Switch } from "@/components/switch";
import { ToolLogo, type ToolBrand } from "@/components/tool-call";

export type ToolConnectorItem = {
  /** Stable identifier for this connector. */
  id: string;
  /** Built-in monochrome vector logo. Omit if passing a custom `logo` node. */
  brand?: ToolBrand;
  /** Optional custom 16px logo node; overrides `brand`. */
  logo?: ReactNode;
  /** App or tool name, e.g. "GitHub", "Linear", "Figma". */
  name: string;
  /** Quiet workspace or scope line under the name, e.g. "litterthanlit/matter-ui" or "Read frames". */
  scope?: string;
  /** Initial connected state when uncontrolled. */
  connected?: boolean;
  /** Disables toggling this connector. */
  disabled?: boolean;
};

export type ToolConnectorsProps = {
  /** Card title, e.g. "Connectors". */
  title?: string;
  /** Ordered list of tool connectors. */
  items: ToolConnectorItem[];
  /** Controlled list of connected item ids. Pair with `onConnectedChange`. */
  connectedIds?: string[];
  /** Fires with the next array of connected ids whenever a switch flips. */
  onConnectedChange?: (ids: string[]) => void;
  className?: string;
};

/** Flat's agent connectors card: one white paper, monochrome tool logos, and Flat's over-centre switches. */
export function ToolConnectors({
  title = "Connectors",
  items,
  connectedIds: controlledIds,
  onConnectedChange,
  className = "",
}: ToolConnectorsProps) {
  const titleId = useId();
  const [live, setLive] = useState("");
  const [ownIds, setOwnIds] = useState<string[]>(() => items.filter((i) => i.connected).map((i) => i.id));
  const activeIds = controlledIds !== undefined ? controlledIds : ownIds;
  const activeSet = new Set(activeIds);

  const onCount = items.filter((i) => activeSet.has(i.id)).length;
  const countWord = `${onCount} of ${items.length} on`;

  const toggle = (item: ToolConnectorItem, nextOn: boolean) => {
    const next = nextOn ? [...activeIds.filter((id) => id !== item.id), item.id] : activeIds.filter((id) => id !== item.id);
    if (controlledIds === undefined) setOwnIds(next);
    onConnectedChange?.(next);
    setLive(`${item.name} ${nextOn ? "connected" : "disconnected"}`);
  };

  return (
    <div className={"@container w-full max-w-md min-w-0 " + className}>
      <section
        aria-labelledby={titleId}
        data-depth-part="tool-connectors"
        data-part="paper"
        className="matter-paper grid grid-cols-1 gap-3 rounded-surface bg-surface-1 p-4 text-fg forced-colors:border @sm:p-5 in-[.flat-stage]:gap-2 in-[.flat-stage]:p-4"
      >
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <p id={titleId} className="min-w-0 truncate text-body font-title text-fg">
            {title}
          </p>
          <span className="shrink-0 text-small font-normal tabular-nums text-fg-muted">{countWord}</span>
        </div>

        <ul className="grid min-w-0 grid-cols-1 gap-1 in-[.flat-stage]:gap-0.5">
          {items.map((item) => {
            const on = activeSet.has(item.id);
            return (
              <li key={item.id} data-connected={on} className="grid min-w-0 grid-cols-1">
                <Switch
                  align="end"
                  checked={on}
                  disabled={item.disabled}
                  onCheckedChange={(checked) => toggle(item, checked)}
                  className="min-w-0 py-1.5 in-[.flat-stage]:py-1"
                  label={
                    <span className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        aria-hidden="true"
                        data-tool-logo="" data-depth-bead=""
                        className={
                          "grid size-8 shrink-0 place-items-center rounded-pill transition-colors duration-(--dur-instant) ease-matter " +
                          (on ? "bg-block text-fg" : "bg-block text-fg-subtle")
                        }
                      >
                        {item.logo ?? (item.brand ? <ToolLogo brand={item.brand} /> : null)}
                      </span>
                      <span className="grid min-w-0 flex-1 grid-cols-1">
                        <span className="min-w-0 truncate text-small font-title text-fg">{item.name}</span>
                        {item.scope && <span data-tool-scope="" className="min-w-0 truncate text-caption font-normal text-fg-muted">{item.scope}</span>}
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
