import { ApiKeyVault, type ApiKeyEntry } from "@/components/api-key-vault";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "api-key-vault",
  title: "API key vault",
  lede: "A frameless Device scoped operator and agent token vault with masked Geist Mono keys, Reveal/Copy/Rotate/Revoke keys, and a smoked-LCD readout.",
  order: 0.89,
  group: "Agents",
  worlds: ["device"],
  verbs: ["select", "press"],
  summary:
    "Inspect, reveal, rotate, revoke, and issue scoped operator and service-agent tokens on a frameless screen parted by 1px hairlines. Keys stay masked in Geist Mono until explicitly revealed, orange lamps flag strictly tokens due for rotation, and Revoke pairs with one-step Undo beside a smoked-LCD active readout. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "Each token sits in a single-tab-stop listbox with zero dead space between rows and Device's cobalt selection bar. Reveal toggles only the selected key's secret, Rotate replaces the suffix and clears its rotation lamp immediately, and + New key appends a fresh scoped token with Web Audio detents.",
};

export const docs: PageDocs = {
  components: ["api-key-vault"],
  exports: ["ApiKeyVault"],
  usage: `import { ApiKeyVault } from "@/components/api-key-vault";

// Needs data-material="device" on <html>.
<ApiKeyVault title="API keys" />`,
  use: [
    "Managing scoped operator and service-agent API tokens with explicit reveal, copy, rotate, and revoke actions.",
    "Highlighting rotation-due credentials with Device's orange recessed lamp while keeping secrets masked by default.",
  ],
  skip: [
    "Managing human workspace roles or licensed seat counts—use TeamRoster.",
    "Controlling per-tool execution rules (Off / Ask / Auto)—use ToolRack.",
  ],
  keyboard: [
    [["ArrowUp", "ArrowDown"], "Moves the cobalt selection bar through scoped API keys."],
    [["Home", "End"], "Jumps to the first or last key in the vault."],
    [["Tab"], "Moves from the key list to Reveal, Copy, Rotate, Revoke / Undo, and + New key."],
  ],
  a11y: [
    "Single-tab-stop listbox with aria-activedescendant keeps keyboard traversal compact.",
    "Key status (Active, Rotate due, Revoked) is always printed in words beside the recessed lamp.",
    "Reveals, copies, rotations, revokes, Undo restores, and newly issued keys announce in a polite status region.",
  ],
};

const ROTATED_KEYS: ApiKeyEntry[] = [
  { id: "r1", label: "Production deploy", prefix: "lt_live_", secret: "m9p3k7x2q5v", scope: "deploy:write", lastUsed: "Just now", status: "active" },
  { id: "r2", label: "CI verifier", prefix: "lt_bot_", secret: "h4w8n2r6t1c", scope: "verify:read", lastUsed: "4m ago", status: "active" },
  { id: "r3", label: "Legacy webhook", prefix: "lt_old_", secret: "z1b4c8d2f6g", scope: "hooks:write", lastUsed: "19d ago", status: "revoked" },
];

function ApiKeyVaultDemo() {
  return <ApiKeyVault title="API keys" />;
}

function AuditedVaultDemo() {
  return <ApiKeyVault title="Release credentials" keys={ROTATED_KEYS} />;
}

export default function ApiKeyVaultPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ApiKeyVaultDemo />}>
      <Stage
        title="Scoped operator & agent keys"
        tier="instant"
        size="lg"
        code="ApiKeyVaultDemo"
        caption="Select CI verifier to rotate its expiring token, press Reveal or Copy on any active key, or test Revoke with one-step Undo."
      >
        <ApiKeyVaultDemo />
      </Stage>

      <Stage
        title="Clean post-rotation vault"
        tier="instant"
        size="lg"
        code="AuditedVaultDemo"
        caption="Once expiring tokens are rotated and old webhooks revoked, the smoked-LCD readout settles on monochrome active status."
      >
        <AuditedVaultDemo />
      </Stage>

      <TryIt
        of="ApiKeyVault"
        component={ApiKeyVault}
        props={{ title: "API keys" }}
        controls={["title"]}
      />
    </Page>
  );
}
