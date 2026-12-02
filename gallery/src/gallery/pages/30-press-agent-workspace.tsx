import { useContext } from "react";
import { PressAgentWorkspace } from "@/blocks/press-agent-workspace";
import { MoonIcon, SunIcon } from "@/components/icons";
import { useCustomize, useDark } from "../customize-state";
import { PreviewContext, type PageMeta } from "../kit";
import { HOME } from "../world-site";

export const meta: PageMeta = {
  id: "press-agent-workspace",
  title: "Press agent workspace",
  lede: "A full-bleed warm-stone Press agent workspace with raised plates, recessed trays, PressLoader instruments, and AutonomyGate.",
  order: 30.7,
  group: "Blocks",
  worlds: ["press"],
  verbs: ["type", "press", "select"],
  summary:
    "A full-bleed Press agent workspace on warm stone ground with a recessed sidebar, pinned studio briefing and quick-links tray where only the active item rises as a top-lit stone block, wide scrollable review plates with interactive PR #194 shipping and inline diff patching, concurrent parallel workers driven by live PressLoader mechanisms (keys, carriage, steps, draft), AutonomyGate, real company brand marks, ⌘K dispatch, ? Shortcuts sheet, and Context & Studio Memory. It belongs to Press.",
  tiers: ["instant", "responsive", "expressive"],
  block: "press-agent-workspace",
};

function PressTopActions() {
  const dark = useDark();
  const { setTheme } = useCustomize();
  const linkClass =
    "litt-target relative inline-flex h-8 items-center rounded-control px-2 text-caption text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

  return (
    <>
      <a href={HOME} className={linkClass}>
        Home
      </a>
      <a href="#press" className={linkClass}>
        Press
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

export default function PressAgentWorkspacePage() {
  const preview = useContext(PreviewContext);
  if (preview) return <PressAgentWorkspace />;
  return <PressAgentWorkspace headingAs="h1" topActions={<PressTopActions />} />;
}
