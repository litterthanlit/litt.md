import { PatchGate, type PatchFile } from "@/components/patch-gate";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "patch-gate",
  title: "Patch gate",
  lede: "A frameless Device multi-file agent diff review and approval gate with cobalt file selection and smoked-LCD readout.",
  order: 0.96,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press", "watch"],
  summary:
    "Review an agent's proposed multi-file diff on a clean frameless screen parted by 1px hairlines. Arrow keys step the cobalt selection bar across changed files while monochrome Geist Mono hunks update inline; tactile Approve and Hold hardware keys latch the gate and update the recessed waiting lamp and smoked-LCD readout. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Changed files sit in a single-tab-stop listbox with zero dead space between rows. Orange lights strictly in the tiny waiting lamp until the operator approves or holds the patch; Approve, Hold, and Revert play Device's key-down and notch detents only in answer to a hand.",
};

export const docs: PageDocs = {
  components: ["patch-gate"],
  exports: ["PatchGate"],
  usage: `import { PatchGate } from "@/components/patch-gate";

// Needs data-material="device" on <html>.
<PatchGate title="Fix session cookie refresh" channel="CH 02" />`,
  use: [
    "Reviewing and approving multi-file agent code patches before writes land on disk under Device.",
    "Pairing a keyboard-navigable file list with monochrome Geist Mono diff hunks and tactile hardware gate keys.",
  ],
  skip: [
    "Chronological command and tool execution streams—use EventTape.",
    "Browsing session audio recordings or workspace folders—use FileBrowser.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Steps the cobalt selection bar through the changed files."],
    [["Home", "End"], "Jumps to the first or last changed file."],
    [["Tab"], "Moves from the file list to Approve patch and Hold keys."],
  ],
  a11y: [
    "Native listbox with aria-activedescendant keeps file switching to one Tab stop.",
    "Gate status is spoken in words in the header and smoked-LCD readout, never by lamp colour alone.",
    "Approving, holding, or reverting announces once in a polite status region.",
  ],
};

const APPLIED_PATCH: PatchFile[] = [
  {
    id: "command",
    path: "gallery/src/components/command-menu.tsx",
    added: 4,
    removed: 2,
    lines: [
      { kind: "ctx", text: "  <div className={isDevice ? \"px-2 pt-2 pb-1.5\" : \"\"}>" },
      { kind: "rem", text: "-   rounded-surface bg-surface-1 px-3" },
      { kind: "add", text: "+   rounded-control bg-surface-1 px-3" },
    ],
  },
  {
    id: "dispatch",
    path: "gallery/src/components/agent-dispatch.tsx",
    added: 2,
    removed: 1,
    lines: [
      { kind: "rem", text: "- <span className=\"opacity-80\">{ch.slot}</span>" },
      { kind: "add", text: "+ <span className={selected ? \"text-select-ink\" : \"opacity-80\"}>{ch.slot}</span>" },
    ],
  },
];

function WaitingGateDemo() {
  return <PatchGate title="Fix session cookie refresh" channel="CH 02" defaultDecision="waiting" />;
}

function AppliedGateDemo() {
  return <PatchGate title="Tune Device selection contrast" channel="CH 01" files={APPLIED_PATCH} defaultDecision="approved" />;
}

export default function PatchGatePage() {
  return (
    <Page meta={meta} docs={docs} tile={<WaitingGateDemo />}>
      <Stage
        title="Pending write approval gate"
        tier="instant"
        size="lg"
        code="WaitingGateDemo"
        caption="Arrow through the changed files to inspect each Geist Mono hunk, then press Approve patch or Hold."
      >
        <WaitingGateDemo />
      </Stage>

      <Stage
        title="Applied patch with revert key"
        tier="instant"
        size="lg"
        code="AppliedGateDemo"
        caption="Once approved, the orange waiting lamp extinguishes and the smoked-LCD readout settles on APPLIED."
      >
        <AppliedGateDemo />
      </Stage>

      <TryIt
        of="PatchGate"
        component={PatchGate}
        props={{ title: "Fix session cookie refresh", channel: "CH 02", defaultDecision: "waiting" }}
        controls={[
          "title",
          "channel",
          { name: "decision", options: ["waiting", "approved", "held"], optional: true },
        ]}
      />
    </Page>
  );
}
