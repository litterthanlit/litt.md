/**
 * WorldSwitcher & SpaceTopNav: one-click navigation across all six worlds (Press, Flat, Device, Plain, Rack, Heat),
 * full-bleed spaces (Flat Agent Workspace, Flat Studio Settings, Press Agent Workspace), and the gallery home.
 *
 * Uses litt's own Menu so it wears whichever world is active and keeps headers quiet at rest (no extra DOM links until
 * opened, no crowding on narrow viewports).
 */
import { ChartBarIcon, CheckIcon, ChevronDownIcon, LayersIcon, MoonIcon, SlidersIcon, SunIcon, TerminalIcon } from "@/components/icons";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@/components/menu";
import { useCustomize, useDark } from "./customize-state";
import { MATERIALS, type Material } from "./look";

export type SpaceEntry = {
  id: string;
  label: string;
  world: Material;
  href: string;
  icon: "workspace" | "analytics" | "settings";
};

export const SPACES: SpaceEntry[] = [
  { id: "agent-workspace", label: "Flat · Agent workspace", world: "flat", href: "#flat/agent-workspace", icon: "workspace" },
  { id: "flat-analytics", label: "Flat · Usage & analytics", world: "flat", href: "#flat/flat-analytics", icon: "analytics" },
  { id: "flat-settings", label: "Flat · Studio settings", world: "flat", href: "#flat/flat-settings", icon: "settings" },
  { id: "press-agent-workspace", label: "Press · Agent workspace", world: "press", href: "#press/press-agent-workspace", icon: "workspace" },
  { id: "device-agent-workspace", label: "Device · Agent console", world: "device", href: "#device/device-agent-workspace", icon: "workspace" },
];

const NAV_BTN =
  "litt-target relative inline-flex h-control-sm cursor-pointer items-center gap-1 rounded-control px-2 text-small font-title text-fg-muted " +
  "transition-colors duration-(--dur-instant) ease-litt hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md";

const COMPACT_BTN =
  "litt-target relative inline-flex h-8 cursor-pointer items-center gap-1 rounded-control px-2 text-caption text-fg-subtle " +
  "transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const COMPACT_LINK_SM =
  "litt-target relative hidden h-8 cursor-pointer items-center gap-1 rounded-control px-2 text-caption text-fg-subtle " +
  "transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:inline-flex";

function go(hash: string) {
  window.location.hash = hash;
}

/** One quiet dropdown trigger to jump directly to any world, workspace, analytics, settings screen, or the gallery home. */
export function WorldSwitcher({
  current,
  activeSpace,
  align = "start",
  compact = false,
  label = "Worlds",
}: {
  current?: Material;
  activeSpace?: string;
  align?: "start" | "center" | "end";
  compact?: boolean;
  label?: string;
}) {
  return (
    <Menu
      label="Switch world or space"
      align={align}
      trigger={
        <button type="button" className={compact ? COMPACT_BTN : NAV_BTN}>
          <span>{label}</span>
          <ChevronDownIcon size={12} aria-hidden="true" className="text-fg-subtle" />
        </button>
      }
    >
      <MenuLabel>Worlds</MenuLabel>
      {MATERIALS.map((w) => (
        <MenuItem
          key={w.id}
          icon={current === w.id && !activeSpace ? <CheckIcon size={12} /> : <LayersIcon size={12} />}
          onSelect={() => go(`#${w.id}`)}
        >
          {w.name}
        </MenuItem>
      ))}
      <MenuSeparator />
      <MenuLabel>Spaces</MenuLabel>
      {SPACES.map((space) => (
        <MenuItem
          key={space.id}
          icon={
            activeSpace === space.id ? (
              <CheckIcon size={12} />
            ) : space.icon === "analytics" ? (
              <ChartBarIcon size={12} />
            ) : space.icon === "settings" ? (
              <SlidersIcon size={12} />
            ) : (
              <TerminalIcon size={12} />
            )
          }
          onSelect={() => go(space.href)}
        >
          {space.label}
        </MenuItem>
      ))}
      <MenuSeparator />
      <MenuLabel>Gallery</MenuLabel>
      <MenuItem onSelect={() => go("#systems")}>All worlds &amp; studies</MenuItem>
      <MenuItem onSelect={() => go("#overview")}>Component overview</MenuItem>
    </Menu>
  );
}

/** Shared top actions bar for full-bleed spaces across Flat, Press, and Device. */
export function SpaceTopNav({
  material,
  activeSpace,
}: {
  material: "flat" | "press" | "device";
  activeSpace: "agent-workspace" | "flat-analytics" | "flat-settings" | "press-agent-workspace" | "device-agent-workspace";
}) {
  const dark = useDark();
  const { setTheme } = useCustomize();
  const worldName = material === "flat" ? "Flat" : material === "press" ? "Press" : "Device";

  return (
    <>
      <WorldSwitcher current={material} activeSpace={activeSpace} align="end" compact />
      <a href={`#${material}`} className={COMPACT_LINK_SM}>
        {worldName}
      </a>
      <a href={`#${material}/components`} className={COMPACT_LINK_SM}>
        Components
      </a>
      {material === "flat" && activeSpace !== "agent-workspace" && (
        <a href="#flat/agent-workspace" className={COMPACT_LINK_SM}>
          Workspace
        </a>
      )}
      {material === "flat" && activeSpace !== "flat-analytics" && (
        <a href="#flat/flat-analytics" className={COMPACT_LINK_SM}>
          Analytics
        </a>
      )}
      {material === "flat" && activeSpace !== "flat-settings" && (
        <a href="#flat/flat-settings" className={COMPACT_LINK_SM}>
          Settings
        </a>
      )}
      {material === "device" && (
        <a href="#device/sound" className={COMPACT_LINK_SM}>
          Sound
        </a>
      )}
      <button
        type="button"
        aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
        onClick={() => setTheme(dark ? "light" : "dark")}
        className={COMPACT_BTN}
      >
        {dark ? <SunIcon size={13} /> : <MoonIcon size={13} />}
        <span>{dark ? "Light" : "Dark"}</span>
      </button>
    </>
  );
}
