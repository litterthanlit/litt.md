/**
 * ToolPermissions, the Device body (proposals/worlds.md, Bodies): which tools an agent may use, as rows on a panel with
 * no paper behind them.
 *
 * - Rows part by 1px hairlines (--line). Each holds a recessed lamp (`data-part="light"`) that lights in the ink when the
 *   tool is on and stays dark when it is off, the name in ink and the scope in mono under it, and Device's toggle key
 *   at the row's end. The lamp is never orange here: nothing in this part waits on a hand.
 * - The header is the title and one quiet tabular count ("3 of 4 on"). Nothing else says it.
 * - Static: nothing moves at rest. The key answers a hand with Device's own switch voice.
 */
import { Switch } from "@/components/switch";
import type { ToolPermissionsBodyProps } from "@/components/tool-permissions";
import { useId } from "react";

/** Device: hairline rows, a lamp per tool and the toggle key. */
export function ToolPermissionsDeviceBody({ title, tools, isOn, count, onFlip, live, className }: ToolPermissionsBodyProps) {
  const titleId = useId();
  return (
    <div data-body="device" className={"grid w-full max-w-lg min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 items-baseline justify-between gap-3 border-b border-line pb-2.5">
        <span id={titleId} className="min-w-0 truncate text-small font-title text-fg">
          {title}
        </span>
        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">{count}</span>
      </div>

      <ul aria-labelledby={titleId} className="divide-y divide-line">
        {tools.map((tool) => {
          const on = isOn(tool.id);
          return (
            <li key={tool.id} className="grid min-w-0 grid-cols-1 py-1.5 first:pt-0 last:pb-0">
              <Switch
                align="end"
                checked={on}
                disabled={tool.disabled}
                onCheckedChange={(checked) => onFlip(tool, checked)}
                className="min-w-0"
                label={
                  <span className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      data-part="light"
                      className={"inline-block size-2 shrink-0 rounded-pill shadow-(--lamp-recess) forced-colors:border " + (on ? "bg-lamp-on" : "bg-lamp-off")}
                    />
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="truncate text-small font-title text-fg">{tool.name}</span>
                      {tool.scope && <span className="truncate font-mono text-caption text-fg-subtle">{tool.scope}</span>}
                    </span>
                  </span>
                }
              />
            </li>
          );
        })}
      </ul>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
