import { useContext } from "react";
import { FlatSettings } from "@/blocks/flat-settings";
import { MoonIcon, SunIcon } from "@/components/icons";
import { useCustomize, useDark } from "../customize-state";
import { PreviewContext, type PageMeta } from "../kit";
import { HOME } from "../world-site";

export const meta: PageMeta = {
  id: "flat-settings",
  title: "Studio settings",
  lede: "A full-bleed Flat settings surface: live search, API keys, connected apps, audit timeline, and billing.",
  order: 30.8,
  group: "Blocks",
  worlds: ["flat"],
  verbs: ["type", "press", "select"],
  summary:
    "A full-bleed Flat studio settings screen on pure white paper with a whisper-soft left section rail, live '/' search filter, unsaved-changes bar (⌘S), interactive Profile and Appearance controls, full API key lifecycle (create, reveal/mask, copy, revoke with undo), connected apps with authentic company marks (zero duotone), embedded ActivityTimeline security audit log, RollingNumber billing card, and slug-confirmed Danger zone. It belongs to Flat.",
  tiers: ["instant", "responsive", "expressive"],
  block: "flat-settings",
};

function SettingsTopActions() {
  const dark = useDark();
  const { setTheme } = useCustomize();
  const linkClass =
    "litt-target relative inline-flex h-8 items-center rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
  return (
    <>
      <a href={HOME} className={linkClass}>
        Home
      </a>
      <a href="#flat" className={linkClass}>
        Flat
      </a>
      <a href="#flat/agent-workspace" className={linkClass}>
        Workspace
      </a>
      <button
        type="button"
        aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
        onClick={() => setTheme(dark ? "light" : "dark")}
        className={linkClass + " cursor-pointer gap-1.5"}
      >
        {dark ? <SunIcon size={13} /> : <MoonIcon size={13} />}
        <span>{dark ? "Light" : "Dark"}</span>
      </button>
    </>
  );
}

export default function FlatSettingsPage() {
  const preview = useContext(PreviewContext);
  const { theme, setTheme } = useCustomize();
  if (preview) return <FlatSettings />;
  return (
    <FlatSettings
      headingAs="h1"
      theme={theme}
      onThemeChange={setTheme}
      topActions={<SettingsTopActions />}
    />
  );
}
