/**
 * ToolPermissions, the Device body (proposals/worlds.md, Bodies): which tools an agent may use, as rows on a panel with
 * no paper behind them.
 *
 * - Rows part by 1px hairlines (--line). Each holds the name in ink and the scope in mono under it, and Device's toggle
 *   key at the row's end; the key's own lamp and word say on or off, so the row adds no second one.
 * - No header and no count: the list is named for a screen reader and the keys say on or off.
 * - Static: nothing moves at rest. The key answers a hand with Device's own switch voice.
 */
import { Switch } from "@/components/switch";
import { scopeLine, type ToolPermissionsBodyProps } from "@/components/tool-permissions";

/** Device: hairline rows, a lamp per tool and the toggle key. */
export function ToolPermissionsDeviceBody({ label, tools, isOn, onFlip, live, className }: ToolPermissionsBodyProps) {
  return (
    <div data-body="device" className={"grid w-full max-w-lg min-w-0 text-fg " + className}>
      <ul aria-label={label} className="divide-y divide-line">
        {tools.map((tool) => {
          const on = isOn(tool.id);
          return (
            <li key={tool.id} className="grid min-w-0 grid-cols-1 py-1.5 first:pt-0 last:pb-0">
              <Switch
                checked={on}
                disabled={tool.disabled}
                onCheckedChange={(checked) => onFlip(tool, checked)}
                className="min-w-0"
                label={
                  <span className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="truncate text-small font-title text-fg">{tool.name}</span>
                      {scopeLine(tool) && <span className="truncate font-mono text-caption text-fg-subtle">{scopeLine(tool)}</span>}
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
