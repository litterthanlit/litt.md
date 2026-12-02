import { useContext } from "react";
import { FlatAgentWorkspace } from "@/blocks/agent-workspace";
import { MoonIcon, SunIcon } from "@/components/icons";
import { useCustomize, useDark } from "../customize-state";
import { PreviewContext, type PageMeta } from "../kit";
import { HOME } from "../world-site";

export const meta: PageMeta = {
  id: "agent-workspace",
  title: "Agent workspace",
  lede: "A full-bleed Flat agent interface: daily review drafts, inline diffs, continuous chat, and connectors.",
  order: 30.6,
  group: "Blocks",
  worlds: ["flat"],
  verbs: ["type", "press", "select"],
  summary:
    "A full-bleed Flat agent interface on pure white paper with a whisper-soft left sidebar, generous whitespace, a sticky daily review briefing paired with crisp bordered action cards (editable email reply, Linear triage update, editable Slack reply, inline monochrome code diff, and suggested automation), a continuous borderless Chat thread, and a unified Connectors & Usage settings sheet. It belongs to Flat.",
  tiers: ["instant", "responsive", "expressive"],
  block: "agent-workspace",
};

function QuietTopActions() {
  const dark = useDark();
  const { setTheme } = useCustomize();
  return (
    <>
      <a
        href={HOME}
        className="litt-target relative inline-flex h-8 items-center rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Home
      </a>
      <a
        href="#flat"
        className="litt-target relative inline-flex h-8 items-center rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Flat
      </a>
      <button
        type="button"
        aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
        onClick={() => setTheme(dark ? "light" : "dark")}
        className="litt-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption text-fg-subtle transition-colors duration-(--dur-instant) ease-litt hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {dark ? <SunIcon size={13} /> : <MoonIcon size={13} />}
        <span>{dark ? "Light" : "Dark"}</span>
      </button>
    </>
  );
}

export default function AgentWorkspacePage() {
  const preview = useContext(PreviewContext);
  if (preview) return <FlatAgentWorkspace />;
  return <FlatAgentWorkspace headingAs="h1" topActions={<QuietTopActions />} />;
}
