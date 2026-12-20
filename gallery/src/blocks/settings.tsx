/**
 * Settings: an account's settings page. A block: a whole screen built from the Matter UI parts, to copy and make your own.
 * Swap the saved values at the top for your user's, and `save` for your request; the sections and their words stay.
 *
 * One left-aligned column of sections: the profile, what we email you about, and how the app looks to you, then Save
 * and Cancel. From 1024 up each section's title takes the left third. A failed save puts a summary on top that takes
 * focus, and a good one ends in a toast. Deleting the studio sits apart, after a hairline, behind a slide to confirm.
 * Save is the one accent fill. Render it inside your app's shell (the dashboard block's AppShell, for one), and mount
 * the Toaster once near your root so the saved toast shows.
 *
 * Under Depth it is the studio's settings instead: a full-bleed surface on one white paper with a left section rail,
 * live "/" search, a sticky unsaved-changes bar (⌘S), API keys with create, reveal, copy and revoke with undo,
 * connected apps, a security audit timeline, a billing card and a slug-confirmed danger zone. The props below are
 * the full-bleed one's; the form takes none.
 */
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/button";
import { ErrorSummary, Fieldset, FormActions, FormSection, type FormError } from "@/components/form";
import { TextField } from "@/components/input";
import { Segmented } from "@/components/segmented";
import { Select, SelectField } from "@/components/select";
import { Confirm } from "@/components/confirm";
import { Slider } from "@/components/slider";
import { Switch } from "@/components/switch";
import { Toaster, toast } from "@/components/toast";
import { Heading } from "@/components/framed";

import { byWorld, useExit, useMaterial, useMotionDial, useTransition } from "@/motion";
import { Plan } from "@/components/plan";
import {
  BellIcon,
  BuildingIcon,
  CheckIcon,
  CopyIcon,
  CreditCardIcon,
  EyeIcon,
  EyeOffIcon,
  KeyIcon,
  LinkIcon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  SlidersIcon,
  TrashIcon,
  UserIcon,
  XIcon,
  StatusDot,
} from "@/components/icons";
import { Kbd } from "@/components/kbd";
import { RollingNumber } from "@/components/stat";
import { ToolLogo, type ToolBrand } from "@/components/tool-call";


/* ----------------------------------------------------------------- data */

type Values = {
  name: string;
  email: string;
  role: string;
  builds: boolean;
  digest: boolean;
  theme: string;
  speed: number;
};

/** What is saved now. Load yours from your user. */
const SAVED: Values = {
  name: "Ines Ortega",
  email: "ines@halo.studio",
  role: "designer",
  builds: true,
  digest: false,
  theme: "system",
  speed: 1,
};

const ROLES = [
  { value: "designer", label: "Designer" },
  { value: "developer", label: "Developer" },
  { value: "producer", label: "Producer" },
  { value: "lead", label: "Studio lead" },
];

const STUDIO = "Halo Studio";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Ids = { name: string; email: string };

/** What is wrong with the fields, in the order they appear, linked to the ids the summary moves focus to. */
function check(v: Values, ids: Ids): FormError[] {
  const errors: FormError[] = [];
  if (!v.name.trim()) errors.push({ id: ids.name, message: "Enter your name." });
  if (!EMAIL.test(v.email.trim())) errors.push({ id: ids.email, message: "Use a full address, like ines@halo.studio." });
  return errors;
}

/**
 * Pretends to save for a moment, then runs onSaved. Await your request here instead.
 */
function useSave(onSaved: () => void) {
  const [saving, setSaving] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const save = () => {
    setSaving(true);
    timer.current = window.setTimeout(() => {
      setSaving(false);
      onSaved();
    }, 1200);
  };
  return { saving, save };
}

/* ----------------------------------------------------------------- the screen */

function SettingsForm() {
  /* Ids of its own, so two of these on a page never send the summary's links to the other one. */
  const uid = useId();
  const ids: Ids = { name: `${uid}-name`, email: `${uid}-email` };
  const [saved, setSaved] = useState(SAVED);
  const [values, setValues] = useState(SAVED);
  const [errors, setErrors] = useState<FormError[]>([]);
  const [failedSaves, setFailedSaves] = useState(0);
  const { saving, save } = useSave(() => {
    setSaved(values);
    toast({ title: "Settings saved", description: "Your profile is up to date.", tone: "success" });
  });

  /* A change to one setting that keeps the rest. A field that was wrong is checked again as you type. */
  const set =
    <K extends keyof Values>(key: K) =>
    (value: Values[K]) => {
      const next = { ...values, [key]: value };
      setValues(next);
      if (errors.length) setErrors(check(next, ids));
    };
  const text = (key: "name" | "email") => ({
    id: ids[key],
    value: values[key],
    error: errors.find((e) => e.id === ids[key])?.message,
    onChange: (e: ChangeEvent<HTMLInputElement>) => set(key)(e.target.value),
  });

  return (
    <div className="@container grid w-full max-w-3xl grid-cols-1 gap-12">
      <header className="grid gap-1">
        <Heading level={1} className="text-h1 text-fg">Settings</Heading>
        <p className="text-body text-fg-muted">Your profile, your email and how {STUDIO} looks to you.</p>
      </header>

      <form
        noValidate
        aria-label="Account settings"
        onSubmit={(e) => {
          e.preventDefault();
          if (saving) return;
          const found = check(values, ids);
          setErrors(found);
          if (found.length) return setFailedSaves((n) => n + 1);
          save();
        }}
      >
        {/* With errors, the summary comes first, and Profile takes the 48px and the hairline every later section has. */}
        <ErrorSummary errors={errors} focusKey={failedSaves} />

        <FormSection title="Profile" description="Shown to the clients you invite to a project.">
          <TextField label="Name" autoComplete="name" {...text("name")} />
          <TextField label="Email" type="email" inputMode="email" autoComplete="email" {...text("email")} />
          <SelectField label="Role" name="role" value={values.role} onValueChange={set("role")} options={ROLES} />
        </FormSection>

        <FormSection title="Notifications" description="What we email you about. Each switch takes effect when you save.">
          {/* rows: the switches sit flush as one list, with hairlines between them. */}
          <Fieldset legend="Email" rows>
            <Switch align="end" name="builds" label="Email me when a build finishes" checked={values.builds} onCheckedChange={set("builds")} />
            <Switch
              align="end"
              name="digest"
              label="Weekly digest"
              description="A Monday email with visits and deploys."
              checked={values.digest}
              onCheckedChange={set("digest")}
            />
          </Fieldset>
        </FormSection>

        <FormSection title="Appearance" description="How the app looks to you. It does not change what clients see.">
          <Segmented
            legend="Theme"
            showLegend
            value={values.theme}
            onValueChange={set("theme")}
            options={[
              { value: "system", label: "System" },
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
          />
          <Slider
            label="Animation speed"
            name="speed"
            min={0.5}
            max={2}
            step={0.1}
            value={values.speed}
            onValueChange={set("speed")}
            minLabel="Slower"
            maxLabel="Faster"
            showValue
            formatValue={(v) => `${v.toFixed(1)}x`}
          />
        </FormSection>

        <FormActions align="fields" className="mt-12">
          <Button type="submit" variant="primary" loading={saving}>
            Save changes
          </Button>
          <Button
            variant="ghost"
            disabled={saving}
            onClick={() => {
              setValues(saved);
              setErrors([]);
            }}
          >
            Cancel
          </Button>
        </FormActions>
      </form>

      {/* Apart from the form: it is not saved with it, and a slide is harder to do by accident than a press. */}
      <div className="border-t border-line pt-12">
        <FormSection title="Delete studio" description={`Removes ${STUDIO}, its projects and every deploy. This cannot be undone.`}>
          <Confirm
            label={`Slide to delete ${STUDIO}`}
            confirmedLabel="Studio deleted"
            confirmText={STUDIO}
            onConfirm={() => toast({ title: `${STUDIO} deleted`, description: "Its projects and deploys are gone.", tone: "neutral" })}
          />
        </FormSection>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- Depth: the studio */

export type SettingsProps = {
  /** Heading level for the main title ("h1" when full-bleed, "h2" inside a preview frame). */
  headingAs?: "h1" | "h2";
  /** Optional quiet utility actions shown at the top right (e.g. Home, Flat, Dark). */
  topActions?: ReactNode;
  /** Optional external theme state & setter so the Appearance control flips the live page theme. */
  theme?: "system" | "light" | "dark";
  onThemeChange?: (next: "system" | "light" | "dark") => void;
  className?: string;
};

type SectionId = "general" | "appearance" | "notifications" | "keys" | "integrations" | "security" | "billing";

type ApiKeyItem = {
  id: string;
  name: string;
  scope: "Read only" | "Read & write" | "Admin";
  prefix: string;
  secret: string;
  created: string;
  lastUsed: string;
};

type IntegrationItem = {
  id: string;
  brand: ToolBrand;
  name: string;
  detail: string;
  connected: boolean;
  lastSync: string;
};

type ProfileValues = {
  name: string;
  handle: string;
  email: string;
  role: string;
  workspaceName: string;
  workspaceSlug: string;
  timezone: string;
};

const INITIAL_PROFILE: ProfileValues = {
  name: "Nick Rivera",
  handle: "nick",
  email: "nick@matter.studio",
  role: "founder",
  workspaceName: "matter studio",
  workspaceSlug: "matter-studio",
  timezone: "America/Los_Angeles",
};

const ROLE_OPTIONS = [
  { value: "founder", label: "Design & engineering lead" },
  { value: "designer", label: "Product designer" },
  { value: "engineer", label: "Staff engineer" },
  { value: "ops", label: "Studio operations" },
];

const TIMEZONE_OPTIONS = [
  { value: "America/Los_Angeles", label: "Pacific Time (PT · UTC−8)" },
  { value: "America/New_York", label: "Eastern Time (ET · UTC−5)" },
  { value: "Europe/London", label: "London (GMT · UTC+0)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST · UTC+9)" },
];

const SESSION_OPTIONS = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

const INITIAL_KEYS: ApiKeyItem[] = [
  {
    id: "key-ci",
    name: "Gallery CI deploy",
    scope: "Read & write",
    prefix: "sk_live_94f1",
    secret: "sk_live_94f1_e8b2c0a47d19f30684a2",
    created: "Nov 18",
    lastUsed: "4m ago",
  },
  {
    id: "key-local",
    name: "Local CLI workstation",
    scope: "Admin",
    prefix: "sk_live_31c8",
    secret: "sk_live_31c8_a7d9104fe208bb51c0e4",
    created: "Oct 29",
    lastUsed: "2h ago",
  },
  {
    id: "key-docs",
    name: "Registry read mirror",
    scope: "Read only",
    prefix: "sk_live_7b02",
    secret: "sk_live_7b02_5c41f92a6d80e1123a77",
    created: "Oct 12",
    lastUsed: "Yesterday",
  },
];

const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  { id: "int-github", brand: "github", name: "GitHub", detail: "litterthanlit/matter-ui · pull requests, diffs and checks", connected: true, lastSync: "2m ago" },
  { id: "int-linear", brand: "linear", name: "Linear", detail: "Release 0.7 milestones and issue triage", connected: true, lastSync: "6m ago" },
  { id: "int-figma", brand: "figma", name: "Figma", detail: "Token frames, radii and color contrast specs", connected: true, lastSync: "18m ago" },
  { id: "int-notion", brand: "notion", name: "Notion", detail: "Design principles and release notes", connected: true, lastSync: "1h ago" },
  { id: "int-slack", brand: "slack", name: "Slack", detail: "#design-reviews and deploy receipts", connected: false, lastSync: "Not connected" },
];

type ActivityEvent = {
  id: string;
  group: string;
  kind: string;
  title: string;
  summary: string;
  actor: string;
  time: string;
  refLabel?: string;
  status?: string;
  sha?: string;
};

const INITIAL_AUDIT: ActivityEvent[] = [
  {
    id: "set-aud-1",
    group: "Today",
    kind: "security",
    title: "Two-factor authentication verified",
    summary: "Passkey sign-in on MacBook Pro · San Francisco",
    actor: "Nick Rivera",
    time: "14:12",
    refLabel: "WebAuthn",
  },
  {
    id: "set-aud-2",
    group: "Today",
    kind: "deploy",
    title: "Gallery CI deploy key used",
    summary: "Published PR #193 preview build to Vercel",
    actor: "sk_live_94f1",
    time: "13:36",
    status: "shipped",
    sha: "3c1c04e",
  },
  {
    id: "set-aud-3",
    group: "Yesterday",
    kind: "security",
    title: "Rotated staging webhook secret",
    summary: "Previous secret revoked after 24h grace window",
    actor: "Studio policy",
    time: "17:40",
    refLabel: "SEC-19",
  },
];

const SECTIONS: {
  id: SectionId;
  label: string;
  shortcut: string;
  keywords: string;
  icon: ReactNode;
}[] = [
  { id: "general", label: "General", shortcut: "1", keywords: "profile name handle email role workspace slug timezone", icon: <UserIcon size={14} /> },
  { id: "appearance", label: "Appearance", shortcut: "2", keywords: "theme dark light system density compact comfortable landing motion", icon: <SlidersIcon size={14} /> },
  { id: "notifications", label: "Notifications", shortcut: "3", keywords: "email alerts digest approvals deploy failures mentions delivery", icon: <BellIcon size={14} /> },
  { id: "keys", label: "API keys", shortcut: "4", keywords: "tokens secret api key revoke create copy cli", icon: <KeyIcon size={14} /> },
  { id: "integrations", label: "Integrations", shortcut: "5", keywords: "github linear figma notion slack apps connectors sync", icon: <LinkIcon size={14} /> },
  { id: "security", label: "Security & log", shortcut: "6", keywords: "2fa passkey session timeout audit timeline log", icon: <ShieldIcon size={14} /> },
  { id: "billing", label: "Billing & danger", shortcut: "7", keywords: "plan seats usage invoice delete workspace transfer danger", icon: <CreditCardIcon size={14} /> },
];

const SHORTCUT_LIST = [
  { keys: ["/"], label: "Filter settings" },
  { keys: ["⌘", "S"], label: "Save unsaved changes" },
  { keys: ["1–7"], label: "Jump to section" },
  { keys: ["?"], label: "Toggle keyboard shortcuts" },
];

function BrandInsideLogo({ brand, colored = true }: { brand: ToolBrand; colored?: boolean }) {
  if (!colored) return <ToolLogo brand={brand} />;
  if (brand === "figma") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M5.75 1.5h2.25v4.33H5.75a2.17 2.17 0 0 1 0-4.33Z" className="fill-data-rose" />
        <path d="M8 1.5h2.25a2.17 2.17 0 0 1 0 4.33H8V1.5Z" className="fill-data-amber" />
        <path d="M5.75 5.83H8v4.34H5.75a2.17 2.17 0 0 1 0-4.34Z" className="fill-data-violet" />
        <circle cx="10.17" cy="8" r="2.17" className="fill-data-sky" />
        <path d="M5.75 10.17H8v2.16a2.17 2.17 0 1 1-2.25-2.16Z" className="fill-data-teal" />
      </svg>
    );
  }
  if (brand === "slack") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="4.5" y="2" width="2.1" height="4.8" rx="1.05" className="fill-data-sky" />
        <rect x="2" y="4.7" width="2.1" height="2.1" rx="1.05" className="fill-data-sky" />
        <rect x="9.2" y="4.5" width="4.8" height="2.1" rx="1.05" className="fill-data-teal" />
        <rect x="9.2" y="2" width="2.1" height="2.1" rx="1.05" className="fill-data-teal" />
        <rect x="9.4" y="9.2" width="2.1" height="4.8" rx="1.05" className="fill-data-amber" />
        <rect x="11.9" y="9.2" width="2.1" height="2.1" rx="1.05" className="fill-data-amber" />
        <rect x="2" y="9.4" width="4.8" height="2.1" rx="1.05" className="fill-data-rose" />
        <rect x="4.7" y="11.9" width="2.1" height="2.1" rx="1.05" className="fill-data-rose" />
      </svg>
    );
  }
  if (brand === "linear") {
    return (
      <span className="inline-flex text-[color-mix(in_oklab,var(--data-blue)_60%,var(--data-violet))]">
        <ToolLogo brand="linear" />
      </span>
    );
  }
  return (
    <span className="inline-flex text-fg">
      <ToolLogo brand={brand} />
    </span>
  );
}

/** Primary Flat button with tasteful shimmering blue-sky gradient hover sweep. */
function ShimmerActionButton({
  disabled = false,
  onClick,
  children,
  className = "",
  type = "button",
}: {
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={
        "matter-target group relative inline-flex h-8 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-[calc(var(--radius-surface)-8px)] bg-fg px-3.5 text-small font-title text-surface-1 transition-[transform,opacity] duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
        (disabled ? "cursor-not-allowed opacity-45 " : "cursor-pointer motion-safe:active:scale-[var(--press-scale)] ") +
        className
      }
    >
      {!disabled && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,color-mix(in_oklab,var(--data-blue)_32%,transparent)_0%,color-mix(in_oklab,var(--data-sky)_26%,transparent)_52%,color-mix(in_oklab,var(--data-violet)_26%,transparent)_100%)] opacity-0 transition-opacity duration-(--dur-responsive) ease-responsive group-hover:opacity-100"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[68%] -translate-x-[155%] bg-[linear-gradient(108deg,transparent_14%,color-mix(in_oklab,var(--surface-1)_30%,transparent)_48%,color-mix(in_oklab,var(--data-sky)_34%,transparent)_56%,transparent_86%)] motion-safe:transition-transform motion-safe:duration-(--dur-expressive) ease-expressive group-hover:translate-x-[235%]"
          />
        </>
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </button>
  );
}

const INPUT_CLASS =
  "h-9 w-full min-w-0 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-small text-fg transition-colors duration-(--dur-instant) ease-matter placeholder:text-fg-subtle hover:border-line-strong focus:border-fg focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const SECONDARY_BTN =
  "matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-3 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

function DepthSettings({
  headingAs = "h2",
  topActions,
  theme: controlledTheme,
  onThemeChange,
  className = "",
}: SettingsProps) {
  const uid = useId();
  const { reduced } = useMotionDial();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");

  const searchRef = useRef<HTMLInputElement>(null);
  const sectionRefs = useRef<Partial<Record<SectionId, HTMLElement | null>>>({});

  const [activeSection, setActiveSection] = useState<SectionId>("general");
  const [query, setQuery] = useState("");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  /* General / Profile state */
  const [savedProfile, setSavedProfile] = useState<ProfileValues>(INITIAL_PROFILE);
  const [profile, setProfile] = useState<ProfileValues>(INITIAL_PROFILE);
  const [saving, setSaving] = useState(false);

  /* Appearance state */
  const [localTheme, setLocalTheme] = useState<"system" | "light" | "dark">("system");
  const activeTheme = controlledTheme ?? localTheme;
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [landingView, setLandingView] = useState<"home" | "activity" | "chat">("home");
  const [shimmerHover, setShimmerHover] = useState(true);

  /* Notifications state */
  const [notifyApprovals, setNotifyApprovals] = useState(true);
  const [notifyDeploys, setNotifyDeploys] = useState(true);
  const [notifyDigest, setNotifyDigest] = useState(false);
  const [notifyMentions, setNotifyMentions] = useState(true);
  const [deliveryChannel, setDeliveryChannel] = useState<"in-app" | "email" | "both">("both");

  /* API Keys state */
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>(INITIAL_KEYS);
  const [revealedKeyIds, setRevealedKeyIds] = useState<Record<string, boolean>>({});
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [creatingKey, setCreatingKey] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyScope, setNewKeyScope] = useState<ApiKeyItem["scope"]>("Read & write");

  /* Integrations state */
  const [integrations, setIntegrations] = useState<IntegrationItem[]>(INITIAL_INTEGRATIONS);

  /* Security & live audit state */
  const [twoFactor, setTwoFactor] = useState(true);
  const [sessionLength, setSessionLength] = useState("30d");
  const [auditEvents, setAuditEvents] = useState<ActivityEvent[]>(INITIAL_AUDIT);

  /* Billing & Danger Zone state */
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteSlugInput, setDeleteSlugInput] = useState("");
  const [workspaceDeleted, setWorkspaceDeleted] = useState(false);

  const Heading = headingAs;

  const profileDirty = useMemo(
    () =>
      profile.name !== savedProfile.name ||
      profile.handle !== savedProfile.handle ||
      profile.email !== savedProfile.email ||
      profile.role !== savedProfile.role ||
      profile.workspaceName !== savedProfile.workspaceName ||
      profile.workspaceSlug !== savedProfile.workspaceSlug ||
      profile.timezone !== savedProfile.timezone,
    [profile, savedProfile],
  );

  const visibleSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SECTIONS;
    return SECTIONS.filter(
      (s) => s.label.toLowerCase().includes(q) || s.keywords.toLowerCase().includes(q),
    );
  }, [query]);

  const showSection = (id: SectionId) => visibleSections.some((s) => s.id === id);

  const appendAudit = (title: string, summary: string, kind: ActivityEvent["kind"] = "security", refLabel?: string) => {
    const ev: ActivityEvent = {
      id: `set-aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      group: "Today",
      kind,
      title,
      summary,
      actor: profile.name || "Nick Rivera",
      time: "Just now",
      refLabel,
    };
    setAuditEvents((prev) => [ev, ...prev]);
  };

  const handleSaveProfile = () => {
    if (!profileDirty || saving) return;
    if (!profile.name.trim() || !profile.email.includes("@")) {
      toast({ title: "Check profile fields", description: "Enter a valid name and work email before saving.", tone: "error" });
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      setSavedProfile(profile);
      appendAudit("Updated workspace profile", `${profile.workspaceName} (${profile.email})`, "review", "General");
      toast({ title: "Settings saved", description: "Your studio profile is up to date.", tone: "success" });
    }, 360);
  };

  const handleThemeChange = (next: "system" | "light" | "dark") => {
    if (onThemeChange) onThemeChange(next);
    else setLocalTheme(next);
  };

  const handleCreateKey = () => {
    const label = newKeyName.trim();
    if (!label) return;
    const rand = Math.random().toString(16).slice(2, 6);
    const tail = Math.random().toString(16).slice(2, 18);
    const created: ApiKeyItem = {
      id: `key-${Date.now()}`,
      name: label,
      scope: newKeyScope,
      prefix: `sk_live_${rand}`,
      secret: `sk_live_${rand}_${tail}`,
      created: "Just now",
      lastUsed: "Never",
    };
    setApiKeys((prev) => [created, ...prev]);
    setRevealedKeyIds((prev) => ({ ...prev, [created.id]: true }));
    setNewKeyName("");
    setCreatingKey(false);
    appendAudit(`Created API key ${created.prefix}`, `${created.name} · ${created.scope}`, "security", created.scope);
    toast({ title: "API key created", description: `${created.name} (${created.prefix}) is ready to copy.`, tone: "success" });
  };

  const handleRevokeKey = (item: ApiKeyItem) => {
    setApiKeys((prev) => prev.filter((k) => k.id !== item.id));
    appendAudit(`Revoked API key ${item.prefix}`, `${item.name} permanently disabled`, "security", "Revoked");
    toast({
      title: `Revoked ${item.name}`,
      description: `${item.prefix} no longer authenticates requests.`,
      action: {
        label: "Undo",
        onClick: () => {
          setApiKeys((prev) => [item, ...prev]);
        },
      },
    });
  };

  const handleCopyKey = (item: ApiKeyItem) => {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      void navigator.clipboard.writeText(item.secret).catch(() => {});
    }
    setCopiedKeyId(item.id);
    toast({ title: "Copied API key", description: `${item.name} copied to clipboard.`, tone: "success" });
    window.setTimeout(() => {
      setCopiedKeyId((cur) => (cur === item.id ? null : cur));
    }, 1500);
  };

  const toggleIntegration = (item: IntegrationItem, next: boolean) => {
    setIntegrations((prev) =>
      prev.map((row) =>
        row.id === item.id
          ? { ...row, connected: next, lastSync: next ? "Synced just now" : "Not connected" }
          : row,
      ),
    );
    appendAudit(
      next ? `Connected ${item.name}` : `Disconnected ${item.name}`,
      item.detail,
      "review",
      next ? "Connected" : "Off",
    );
    toast({
      title: next ? `${item.name} connected` : `${item.name} disconnected`,
      description: next ? "Studio sweeps can now read from this app." : "Removed from active workspace sweeps.",
      tone: next ? "success" : "neutral",
    });
  };

  const jumpToSection = (id: SectionId) => {
    setActiveSection(id);
    if (query.trim()) setQuery("");
    window.requestAnimationFrame(() => {
      sectionRefs.current[id]?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
  };

  /* Global keyboard shortcuts: /, ⌘S, 1-7, ? */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        if (profileDirty) {
          e.preventDefault();
          handleSaveProfile();
        }
        return;
      }

      if (e.key === "Escape") {
        if (shortcutsOpen) setShortcutsOpen(false);
        if (deleteModalOpen) setDeleteModalOpen(false);
        return;
      }

      if (inField || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }

      const num = Number(e.key);
      if (num >= 1 && num <= SECTIONS.length) {
        e.preventDefault();
        jumpToSection(SECTIONS[num - 1].id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const connectedCount = integrations.filter((i) => i.connected).length;
  const seatPct = 67;
  const planPrice = billingCycle === "monthly" ? 48 : 38;
  const initials = (profile.name || "NR")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <Toaster>
      <div className={"flex min-h-dvh w-full min-w-0 bg-surface-1 text-fg " + className}>
        {/* Left Whisper-Soft Flat Section Rail */}
        <aside
          aria-label="Settings navigation"
          className="hidden w-64 shrink-0 flex-col border-r border-line bg-surface-2 lg:flex"
        >
          <div className="sticky top-0 flex h-dvh flex-col justify-between p-4">
            <div className="grid gap-4">
              <div className="flex items-center gap-2.5 px-1.5 pt-1">
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 text-fg"
                >
                  <BuildingIcon size={14} />
                </span>
                <div className="grid min-w-0">
                  <span className="truncate text-small font-title text-fg">{profile.workspaceName}</span>
                  <span className="truncate text-caption text-fg-subtle">Studio Pro · 4 seats</span>
                </div>
              </div>

              {/* Instant search filter */}
              <div className="relative flex items-center">
                <SearchIcon size={13} className="pointer-events-none absolute left-2.5 text-fg-subtle" />
                <input
                  ref={searchRef}
                  type="search"
                  aria-label="Filter settings"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter settings…"
                  className="h-8 w-full min-w-0 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 pr-8 pl-8 text-caption text-fg transition-colors duration-(--dur-instant) ease-matter placeholder:text-fg-subtle hover:border-line-strong focus:border-fg focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                />
                {query ? (
                  <button
                    type="button"
                    aria-label="Clear filter"
                    onClick={() => setQuery("")}
                    className="matter-target absolute right-1.5 grid size-6 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-12px)] text-fg-subtle hover:text-fg"
                  >
                    <XIcon size={12} />
                  </button>
                ) : (
                  <span className="pointer-events-none absolute right-2">
                    <Kbd>/</Kbd>
                  </span>
                )}
              </div>

              <nav aria-label="Settings sections" className="grid gap-0.5">
                {SECTIONS.map((sec) => {
                  const active = activeSection === sec.id;
                  const dimmed = query.trim().length > 0 && !showSection(sec.id);
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      aria-current={active ? "true" : undefined}
                      onClick={() => jumpToSection(sec.id)}
                      className={
                        "matter-target relative flex h-9 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[calc(var(--radius-surface)-8px)] border px-2.5 text-left text-small transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                        (active
                          ? "border-line bg-surface-1 font-title text-fg"
                          : "border-transparent bg-transparent font-normal text-fg-muted hover:bg-surface-3 hover:text-fg ") +
                        (dimmed ? " opacity-40" : "")
                      }
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span aria-hidden="true" className={active ? "text-fg" : "text-fg-subtle"}>
                          {sec.icon}
                        </span>
                        <span className="truncate">{sec.label}</span>
                      </span>
                      {sec.id === "keys" && (
                        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">{apiKeys.length}</span>
                      )}
                      {sec.id === "integrations" && (
                        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
                          {connectedCount}/{integrations.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="grid gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                className="matter-target relative flex h-8 w-full cursor-pointer items-center justify-between rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span>Shortcuts</span>
                <Kbd>?</Kbd>
              </button>
              <a
                href="/flat/agent-workspace"
                className="matter-target relative flex h-8 items-center justify-between rounded-[calc(var(--radius-surface)-8px)] px-2 text-caption font-title text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-3 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span>Open workspace</span>
                <span aria-hidden="true" className="text-fg-subtle">→</span>
              </a>
            </div>
          </div>
        </aside>

        {/* Main Pure-White Settings Surface */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Pinned Header Bar */}
          <header className="sticky top-0 z-20 border-b border-line bg-surface-1">
            <div className="mx-auto flex w-full max-w-[56rem] flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-10">
              <div className="grid min-w-0 gap-0.5">
                <Heading
                  tabIndex={headingAs === "h1" ? -1 : undefined}
                  className="text-h2 font-title text-fg outline-none"
                >
                  Settings
                </Heading>
                <p className="truncate text-caption text-fg-muted">
                  Profile, appearance, API keys, connected apps, and studio security.
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {topActions}
              </div>
            </div>

            {/* Mobile horizontal section switcher */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-t border-line px-5 py-2 lg:hidden">
              {SECTIONS.map((sec) => {
                const active = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => jumpToSection(sec.id)}
                    className={
                      "matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border px-2.5 text-caption font-title transition-colors duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                      (active
                        ? "border-fg bg-fg text-surface-1"
                        : "border-line bg-surface-1 text-fg-muted hover:bg-surface-2 hover:text-fg")
                    }
                  >
                    {sec.label}
                  </button>
                );
              })}
            </div>
          </header>

          {/* Scrollable Settings Sections */}
          <div className="mx-auto grid w-full max-w-[56rem] content-start gap-8 px-5 pt-7 pb-28 sm:px-10">
            {/* Mobile filter input */}
            <div className="relative flex items-center lg:hidden">
              <SearchIcon size={13} className="pointer-events-none absolute left-3 text-fg-subtle" />
              <input
                type="search"
                aria-label="Filter settings on mobile"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter settings…"
                className="h-9 w-full min-w-0 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 pr-3 pl-9 text-small text-fg placeholder:text-fg-subtle focus:border-fg focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </div>

            {visibleSections.length === 0 && (
              <div className="grid min-h-48 place-items-center rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-8 text-center">
                <div className="grid justify-items-center gap-2">
                  <p className="text-body font-title text-fg">No matching settings</p>
                  <p className="text-caption text-fg-muted">Nothing matched &ldquo;{query}&rdquo;.</p>
                  <button type="button" onClick={() => setQuery("")} className={SECONDARY_BTN + " mt-1"}>
                    Clear filter
                  </button>
                </div>
              </div>
            )}

            {/* 1. GENERAL */}
            {showSection("general") && (
              <section
                id={`${uid}-general`}
                ref={(el) => {
                  sectionRefs.current.general = el;
                }}
                aria-labelledby={`${uid}-general-h`}
                className="grid min-w-0 scroll-mt-24 gap-3"
              >
                <div className="grid gap-0.5">
                  <h2 id={`${uid}-general-h`} className="text-body font-title text-fg">
                    General
                  </h2>
                  <p className="text-caption text-fg-muted">Your identity across reviews, commits, and studio invites.</p>
                </div>

                <div className="grid min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        aria-hidden="true"
                        className="grid size-11 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-2 text-small font-title text-fg"
                      >
                        {initials || "NR"}
                      </span>
                      <div className="grid min-w-0 gap-0.5">
                        <span className="truncate text-small font-title text-fg">{profile.name || "Untitled member"}</span>
                        <span className="truncate text-caption text-fg-muted">
                          @{profile.handle || "handle"} · {profile.email}
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-[calc(var(--radius-surface)-12px)] border border-line bg-surface-1 px-2 py-0.5 text-caption font-title text-fg-muted">
                      Studio owner
                    </span>
                  </div>

                  <div className="grid min-w-0 gap-5 p-5 sm:grid-cols-2">
                    <label className="grid min-w-0 gap-1.5">
                      <span className="text-caption font-title text-fg">Full name</span>
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                        className={INPUT_CLASS}
                      />
                    </label>

                    <label className="grid min-w-0 gap-1.5">
                      <span className="text-caption font-title text-fg">Work email</span>
                      <input
                        type="email"
                        value={profile.email}
                        onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                        className={INPUT_CLASS}
                      />
                    </label>

                    <label className="grid min-w-0 gap-1.5">
                      <span className="text-caption font-title text-fg">Workspace name</span>
                      <input
                        type="text"
                        value={profile.workspaceName}
                        onChange={(e) => setProfile((p) => ({ ...p, workspaceName: e.target.value }))}
                        className={INPUT_CLASS}
                      />
                    </label>

                    <label className="grid min-w-0 gap-1.5">
                      <span className="text-caption font-title text-fg">Workspace URL</span>
                      <div className="flex min-w-0 items-center overflow-hidden rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 focus-within:border-fg">
                        <span className="shrink-0 border-r border-line bg-surface-2 px-2.5 py-2 font-mono text-caption text-fg-subtle">
                          matter.studio/
                        </span>
                        <input
                          type="text"
                          value={profile.workspaceSlug}
                          onChange={(e) => setProfile((p) => ({ ...p, workspaceSlug: e.target.value }))}
                          className="h-9 min-w-0 flex-1 bg-transparent px-2.5 font-mono text-caption text-fg focus:outline-none"
                        />
                      </div>
                    </label>

                    <SelectField
                      label="Role"
                      name="studio-role"
                      value={profile.role}
                      onValueChange={(v) => setProfile((p) => ({ ...p, role: v }))}
                      options={ROLE_OPTIONS}
                    />

                    <SelectField
                      label="Time zone"
                      name="studio-tz"
                      value={profile.timezone}
                      onValueChange={(v) => setProfile((p) => ({ ...p, timezone: v }))}
                      options={TIMEZONE_OPTIONS}
                    />
                  </div>
                </div>
              </section>
            )}

            {/* 2. APPEARANCE */}
            {showSection("appearance") && (
              <section
                id={`${uid}-appearance`}
                ref={(el) => {
                  sectionRefs.current.appearance = el;
                }}
                aria-labelledby={`${uid}-appearance-h`}
                className="grid min-w-0 scroll-mt-24 gap-3"
              >
                <div className="grid gap-0.5">
                  <h2 id={`${uid}-appearance-h`} className="text-body font-title text-fg">
                    Appearance
                  </h2>
                  <p className="text-caption text-fg-muted">How Flat renders on your device without affecting teammates.</p>
                </div>

                <div className="grid min-w-0 divide-y divide-line overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div className="grid min-w-0 gap-0.5">
                      <span className="text-small font-title text-fg">Theme</span>
                      <span className="text-caption text-fg-muted">Follow your OS preference or lock light or dark paper.</span>
                    </div>
                    <Segmented
                      legend="Color theme"
                      size="sm"
                      value={activeTheme}
                      onValueChange={(v) => handleThemeChange(v as "system" | "light" | "dark")}
                      options={[
                        { value: "system", label: "System" },
                        { value: "light", label: "Light" },
                        { value: "dark", label: "Dark" },
                      ]}
                    />
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div className="grid min-w-0 gap-0.5">
                      <span className="text-small font-title text-fg">Interface density</span>
                      <span className="text-caption text-fg-muted">Tighten timeline rows and review streams when scanning logs.</span>
                    </div>
                    <Segmented
                      legend="Interface density"
                      size="sm"
                      value={density}
                      onValueChange={(v) => setDensity(v as "comfortable" | "compact")}
                      options={[
                        { value: "comfortable", label: "Comfortable" },
                        { value: "compact", label: "Compact" },
                      ]}
                    />
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div className="grid min-w-0 gap-0.5">
                      <span className="text-small font-title text-fg">Default workspace view</span>
                      <span className="text-caption text-fg-muted">Where your studio opens each morning.</span>
                    </div>
                    <Segmented
                      legend="Default workspace view"
                      size="sm"
                      value={landingView}
                      onValueChange={(v) => setLandingView(v as "home" | "activity" | "chat")}
                      options={[
                        { value: "home", label: "Queue" },
                        { value: "activity", label: "Activity" },
                        { value: "chat", label: "Chat" },
                      ]}
                    />
                  </div>

                  <div className="px-5 py-4">
                    <Switch
                      align="end"
                      checked={shimmerHover}
                      onCheckedChange={setShimmerHover}
                      label={
                        <span className="grid gap-0.5">
                          <span className="text-small font-title text-fg">Shimmer hover on primary actions</span>
                          <span className="text-caption font-normal text-fg-muted">
                            Subtle blue-sky sheen on Save, Merge, and Run buttons.
                          </span>
                        </span>
                      }
                    />
                  </div>
                </div>
              </section>
            )}

            {/* 3. NOTIFICATIONS */}
            {showSection("notifications") && (
              <section
                id={`${uid}-notifications`}
                ref={(el) => {
                  sectionRefs.current.notifications = el;
                }}
                aria-labelledby={`${uid}-notifications-h`}
                className="grid min-w-0 scroll-mt-24 gap-3"
              >
                <div className="grid gap-0.5">
                  <h2 id={`${uid}-notifications-h`} className="text-body font-title text-fg">
                    Notifications
                  </h2>
                  <p className="text-caption text-fg-muted">Keep the signal high and stay quiet while you focus.</p>
                </div>

                <div className="grid min-w-0 divide-y divide-line overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                  <div className="px-5 py-4">
                    <Switch
                      align="end"
                      checked={notifyApprovals}
                      onCheckedChange={setNotifyApprovals}
                      label={
                        <span className="grid gap-0.5">
                          <span className="text-small font-title text-fg">Approval gates &amp; merge requests</span>
                          <span className="text-caption font-normal text-fg-muted">
                            Notify immediately when a running agent pauses for your approval.
                          </span>
                        </span>
                      }
                    />
                  </div>

                  <div className="px-5 py-4">
                    <Switch
                      align="end"
                      checked={notifyDeploys}
                      onCheckedChange={setNotifyDeploys}
                      label={
                        <span className="grid gap-0.5">
                          <span className="text-small font-title text-fg">Production deploy &amp; check failures</span>
                          <span className="text-caption font-normal text-fg-muted">
                            Alert if accessibility, contrast, or build checks fail on main.
                          </span>
                        </span>
                      }
                    />
                  </div>

                  <div className="px-5 py-4">
                    <Switch
                      align="end"
                      checked={notifyMentions}
                      onCheckedChange={setNotifyMentions}
                      label={
                        <span className="grid gap-0.5">
                          <span className="text-small font-title text-fg">Inline diff comments &amp; mentions</span>
                          <span className="text-caption font-normal text-fg-muted">
                            When a teammate comments on your pull request or Linear issue.
                          </span>
                        </span>
                      }
                    />
                  </div>

                  <div className="px-5 py-4">
                    <Switch
                      align="end"
                      checked={notifyDigest}
                      onCheckedChange={setNotifyDigest}
                      label={
                        <span className="grid gap-0.5">
                          <span className="text-small font-title text-fg">Weekly studio digest</span>
                          <span className="text-caption font-normal text-fg-muted">
                            One calm Monday summary of shipped PRs and token usage.
                          </span>
                        </span>
                      }
                    />
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div className="grid min-w-0 gap-0.5">
                      <span className="text-small font-title text-fg">Delivery channel</span>
                      <span className="text-caption text-fg-muted">Where non-urgent updates land.</span>
                    </div>
                    <Segmented
                      legend="Notification delivery"
                      size="sm"
                      value={deliveryChannel}
                      onValueChange={(v) => setDeliveryChannel(v as "in-app" | "email" | "both")}
                      options={[
                        { value: "in-app", label: "In-app" },
                        { value: "email", label: "Email" },
                        { value: "both", label: "Both" },
                      ]}
                    />
                  </div>
                </div>
              </section>
            )}

            {/* 4. API KEYS */}
            {showSection("keys") && (
              <section
                id={`${uid}-keys`}
                ref={(el) => {
                  sectionRefs.current.keys = el;
                }}
                aria-labelledby={`${uid}-keys-h`}
                className="grid min-w-0 scroll-mt-24 gap-3"
              >
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                  <div className="grid gap-0.5">
                    <h2 id={`${uid}-keys-h`} className="text-body font-title text-fg">
                      API keys
                    </h2>
                    <p className="text-caption text-fg-muted">Scoped credentials for CI runners, local CLIs, and registry mirrors.</p>
                  </div>
                  <ShimmerActionButton onClick={() => setCreatingKey((v) => !v)}>
                    <PlusIcon size={12} />
                    <span>{creatingKey ? "Close" : "New API key"}</span>
                  </ShimmerActionButton>
                </div>

                <div className="grid min-w-0 overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                  <AnimatePresence initial={false}>
                    {creatingKey && (
                      <motion.div
                        key="new-key-form"
                        initial={reduced ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0, transition: enter }}
                        exit={reduced ? undefined : { opacity: 0, y: -4, transition: exit }}
                        className="grid gap-3 border-b border-line bg-surface-2 px-5 py-4"
                      >
                        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                          <label className="grid min-w-0 gap-1">
                            <span className="text-caption font-title text-fg">Key label</span>
                            <input
                              type="text"
                              value={newKeyName}
                              onChange={(e) => setNewKeyName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCreateKey();
                              }}
                              placeholder="e.g. Preview smoke runner"
                              className={INPUT_CLASS}
                            />
                          </label>
                          <div className="grid gap-1">
                            <span className="text-caption font-title text-fg">Scope</span>
                            <Segmented
                              legend="API key scope"
                              size="sm"
                              value={newKeyScope}
                              onValueChange={(v) => setNewKeyScope(v as ApiKeyItem["scope"])}
                              options={[
                                { value: "Read only", label: "Read" },
                                { value: "Read & write", label: "Write" },
                                { value: "Admin", label: "Admin" },
                              ]}
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <ShimmerActionButton disabled={!newKeyName.trim()} onClick={handleCreateKey}>
                            <CheckIcon size={12} />
                            <span>Generate key</span>
                          </ShimmerActionButton>
                          <button type="button" onClick={() => setCreatingKey(false)} className={SECONDARY_BTN}>
                            Cancel
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {apiKeys.length === 0 ? (
                    <div className="grid min-h-32 place-items-center p-8 text-center">
                      <p className="text-small text-fg-muted">No active API keys. Create one above to authenticate CLI tools.</p>
                    </div>
                  ) : (
                    <ul className="grid min-w-0 divide-y divide-line">
                      {apiKeys.map((item) => {
                        const revealed = Boolean(revealedKeyIds[item.id]);
                        const copied = copiedKeyId === item.id;
                        return (
                          <li
                            key={item.id}
                            className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-5 py-4"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <span
                                aria-hidden="true"
                                className="grid size-8 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 text-data-blue-text"
                              >
                                <KeyIcon size={14} />
                              </span>
                              <div className="grid min-w-0 flex-1 gap-0.5">
                                <div className="flex min-w-0 flex-wrap items-baseline gap-2">
                                  <span className="truncate text-small font-title text-fg">{item.name}</span>
                                  <span className="shrink-0 text-caption text-fg-subtle">{item.scope}</span>
                                </div>
                                <div className="flex min-w-0 flex-wrap items-center gap-2.5 text-caption text-fg-muted">
                                  <code className="truncate font-mono text-fg">
                                    {revealed ? item.secret : `${item.prefix}_••••••••••••`}
                                  </code>
                                  <span className="shrink-0 tabular-nums text-fg-subtle">
                                    Used {item.lastUsed} · Created {item.created}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                aria-label={revealed ? `Hide ${item.name}` : `Reveal ${item.name}`}
                                onClick={() =>
                                  setRevealedKeyIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                                }
                                className="matter-target relative grid size-8 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 text-fg-muted transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                              >
                                {revealed ? <EyeOffIcon size={13} /> : <EyeIcon size={13} />}
                              </button>
                              <button
                                type="button"
                                aria-label={`Copy ${item.name}`}
                                onClick={() => handleCopyKey(item)}
                                className="matter-target relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 px-2.5 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                              >
                                {copied ? (
                                  <CheckIcon size={12} className="text-success-mark" />
                                ) : (
                                  <CopyIcon size={12} className="text-fg-subtle" />
                                )}
                                <span>{copied ? "Copied" : "Copy"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRevokeKey(item)}
                                className="matter-target relative inline-flex h-8 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-danger-fill px-2.5 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                              >
                                Revoke
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            )}

            {/* 5. INTEGRATIONS */}
            {showSection("integrations") && (
              <section
                id={`${uid}-integrations`}
                ref={(el) => {
                  sectionRefs.current.integrations = el;
                }}
                aria-labelledby={`${uid}-integrations-h`}
                className="grid min-w-0 scroll-mt-24 gap-3"
              >
                <div className="flex min-w-0 items-baseline justify-between gap-3">
                  <div className="grid gap-0.5">
                    <h2 id={`${uid}-integrations-h`} className="text-body font-title text-fg">
                      Integrations
                    </h2>
                    <p className="text-caption text-fg-muted">Connected tools the workspace reads during sweeps and runs.</p>
                  </div>
                  <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
                    {connectedCount} of {integrations.length} active
                  </span>
                </div>

                <div className="grid min-w-0 divide-y divide-line overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                  {integrations.map((item) => (
                    <div key={item.id} className="px-5 py-4">
                      <Switch
                        align="end"
                        checked={item.connected}
                        onCheckedChange={(checked) => toggleIntegration(item, checked)}
                        label={
                          <span className="flex min-w-0 items-center gap-3.5">
                            <span
                              aria-hidden="true"
                              className={
                                "grid size-9 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line " +
                                (item.connected ? "bg-surface-1" : "bg-surface-2 text-fg-subtle opacity-70")
                              }
                            >
                              <BrandInsideLogo brand={item.brand} colored={item.connected} />
                            </span>
                            <span className="grid min-w-0 gap-0.5">
                              <span className="flex min-w-0 items-baseline gap-2">
                                <span className="truncate text-small font-title text-fg">{item.name}</span>
                                <span
                                  className={
                                    "inline-flex shrink-0 items-center gap-1.5 text-caption " +
                                    (item.connected ? "font-title text-fg" : "font-normal text-fg-subtle")
                                  }
                                >
                                  {item.connected && <StatusDot tone="success" />}
                                  {item.connected ? `Connected · ${item.lastSync}` : "Disconnected"}
                                </span>
                              </span>
                              <span className="truncate text-caption font-normal text-fg-muted">{item.detail}</span>
                            </span>
                          </span>
                        }
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 6. SECURITY & LIVE AUDIT TIMELINE */}
            {showSection("security") && (
              <section
                id={`${uid}-security`}
                ref={(el) => {
                  sectionRefs.current.security = el;
                }}
                aria-labelledby={`${uid}-security-h`}
                className="grid min-w-0 scroll-mt-24 gap-3"
              >
                <div className="grid gap-0.5">
                  <h2 id={`${uid}-security-h`} className="text-body font-title text-fg">
                    Security &amp; audit log
                  </h2>
                  <p className="text-caption text-fg-muted">Access controls and a live trail of studio changes.</p>
                </div>

                <div className="grid min-w-0 gap-4">
                  <div className="grid min-w-0 divide-y divide-line overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1">
                    <div className="px-5 py-4">
                      <Switch
                        align="end"
                        checked={twoFactor}
                        onCheckedChange={(checked) => {
                          setTwoFactor(checked);
                          appendAudit(
                            checked ? "Enabled two-factor authentication" : "Disabled two-factor authentication",
                            "Passkey & hardware security key policy",
                            "security",
                            checked ? "Enforced" : "Off",
                          );
                        }}
                        label={
                          <span className="grid gap-0.5">
                            <span className="text-small font-title text-fg">Require passkey or 2FA</span>
                            <span className="text-caption font-normal text-fg-muted">
                              Enforce hardware key or authenticator verification for every workspace member.
                            </span>
                          </span>
                        }
                      />
                    </div>

                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 px-5 py-4">
                      <div className="grid min-w-0 gap-0.5">
                        <span className="text-small font-title text-fg">Idle session timeout</span>
                        <span className="text-caption text-fg-muted">Sign out inactive browser sessions automatically.</span>
                      </div>
                      <div className="w-36 shrink-0">
                        <Select
                          aria-label="Idle session timeout"
                          name="session-timeout"
                          value={sessionLength}
                          onValueChange={(v) => {
                            setSessionLength(v);
                            appendAudit(`Session timeout set to ${v}`, "Applies to new sign-ins across the studio", "security", v);
                          }}
                          options={SESSION_OPTIONS}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <div className="grid gap-0.5">
                      <h3 className="text-small font-title text-fg">Recent security events</h3>
                      <p className="text-caption text-fg-muted">Records live key creations, revocations, and policy updates</p>
                    </div>
                    <Plan
                      bare
                      label="Recent security events"
                      steps={auditEvents.map((e) => ({ id: e.id, label: e.title, status: "done", detail: `${e.summary} · ${e.actor}`, time: e.time }))}
                    />
                  </div>
                </div>
              </section>
            )}

            {/* 7. BILLING & DANGER ZONE */}
            {showSection("billing") && (
              <section
                id={`${uid}-billing`}
                ref={(el) => {
                  sectionRefs.current.billing = el;
                }}
                aria-labelledby={`${uid}-billing-h`}
                className="grid min-w-0 scroll-mt-24 gap-4"
              >
                <div className="grid gap-0.5">
                  <h2 id={`${uid}-billing-h`} className="text-body font-title text-fg">
                    Billing &amp; workspace
                  </h2>
                  <p className="text-caption text-fg-muted">Plan seats, monthly quota, and irreversible workspace actions.</p>
                </div>

                {/* Plan & Usage Card */}
                <div className="grid min-w-0 gap-5 rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-5">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
                    <div className="grid gap-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-body font-title text-fg">Studio Pro</span>
                        <span className="inline-flex items-center gap-1.5 text-caption font-title text-fg"><StatusDot tone="success" />Active</span>
                      </div>
                      <p className="text-caption text-fg-muted">Next invoice on Jan 1 · Visa ending in 4242</p>
                    </div>
                    <Segmented
                      legend="Billing cycle"
                      size="sm"
                      value={billingCycle}
                      onValueChange={(v) => setBillingCycle(v as "monthly" | "yearly")}
                      options={[
                        { value: "monthly", label: "Monthly" },
                        { value: "yearly", label: "Yearly (−20%)" },
                      ]}
                    />
                  </div>

                  <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-4 border-t border-line pt-4">
                    <div className="flex items-baseline gap-1">
                      <span className="text-h1 font-title tabular-nums text-fg">
                        $<RollingNumber value={planPrice} />
                      </span>
                      <span className="text-caption text-fg-subtle">/ seat / month</span>
                    </div>

                    <div className="grid min-w-[12rem] gap-1.5">
                      <div className="flex items-baseline justify-between text-caption">
                        <span className="font-title text-fg">Seats used</span>
                        <span className="tabular-nums text-fg-muted">4 of 6 seats</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-2">
                        <span
                          aria-hidden="true"
                          style={{ transform: `scaleX(${seatPct / 100})` }}
                          className="block h-full w-full origin-left rounded-pill bg-fg"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Danger Zone Card */}
                <div className="grid min-w-0 gap-3 rounded-[calc(var(--radius-surface)-4px)] border border-line bg-surface-1 p-5">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="grid size-8 shrink-0 place-items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-surface-1 text-danger-mark"
                      >
                        <TrashIcon size={14} />
                      </span>
                      <div className="grid min-w-0 gap-0.5">
                        <span className="text-small font-title text-fg">
                          {workspaceDeleted ? "Workspace scheduled for deletion" : `Delete ${profile.workspaceName}`}
                        </span>
                        <span className="text-caption text-fg-muted">
                          {workspaceDeleted
                            ? "All tokens and runs will be purged in 7 days unless restored."
                            : "Permanently remove all runs, API keys, and audit history. Cannot be undone."}
                        </span>
                      </div>
                    </div>

                    {workspaceDeleted ? (
                      <button
                        type="button"
                        onClick={() => {
                          setWorkspaceDeleted(false);
                          toast({ title: "Workspace restored", description: `${profile.workspaceName} is active again.`, tone: "success" });
                        }}
                        className={SECONDARY_BTN}
                      >
                        Restore workspace
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteSlugInput("");
                          setDeleteModalOpen(true);
                        }}
                        className="matter-target relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-[calc(var(--radius-surface)-8px)] border border-line bg-danger-fill px-3 text-caption font-title text-fg transition-colors duration-(--dur-instant) ease-matter hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        Delete workspace…
                      </button>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>

        {/* Floating Unsaved Changes Bar */}
        <AnimatePresence>
          {profileDirty && (
            <motion.div
              key="unsaved-bar"
              role="region"
              aria-label="Unsaved changes"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: enter }}
              exit={reduced ? undefined : { opacity: 0, y: 12, transition: exit }}
              className="fixed inset-x-4 bottom-5 z-30 mx-auto flex max-w-[34rem] flex-wrap items-center justify-between gap-3 rounded-[calc(var(--radius-surface)-4px)] border border-line-strong bg-surface-1 px-4 py-2.5"
            >
              <span className="text-small font-title text-fg">You have unsaved changes</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setProfile(savedProfile)}
                  className={SECONDARY_BTN}
                >
                  Discard
                </button>
                <ShimmerActionButton disabled={saving} onClick={handleSaveProfile}>
                  <span>{saving ? "Saving…" : "Save changes"}</span>
                </ShimmerActionButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Dialog */}
        <AnimatePresence>
          {deleteModalOpen && (
            <div className="fixed inset-0 z-50 grid place-items-center p-4">
              <motion.div
                key="delete-scrim"
                aria-hidden="true"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1, transition: enter }}
                exit={reduced ? undefined : { opacity: 0, transition: exit }}
                onClick={() => setDeleteModalOpen(false)}
                className="fixed inset-0 bg-[color-mix(in_oklab,var(--canvas)_45%,transparent)]"
              />
              <motion.div
                key="delete-dialog"
                role="dialog"
                aria-modal="true"
                aria-label="Confirm workspace deletion"
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: enter }}
                exit={reduced ? undefined : { opacity: 0, y: 6, transition: exit }}
                className="relative z-10 grid w-full max-w-md gap-4 rounded-[calc(var(--radius-surface)-4px)] border border-line-strong bg-surface-1 p-5 text-fg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid gap-1">
                    <h3 className="text-body font-title text-fg">Delete {profile.workspaceName}?</h3>
                    <p className="text-caption text-fg-muted">
                      Type <code className="font-mono font-title text-fg">{profile.workspaceSlug}</code> to confirm scheduling deletion.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close dialog"
                    onClick={() => setDeleteModalOpen(false)}
                    className="matter-target relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <XIcon size={14} />
                  </button>
                </div>

                <input
                  type="text"
                  aria-label="Confirm workspace slug"
                  value={deleteSlugInput}
                  onChange={(e) => setDeleteSlugInput(e.target.value)}
                  placeholder={profile.workspaceSlug}
                  className={INPUT_CLASS + " font-mono"}
                />

                <div className="flex items-center justify-end gap-2">
                  <button type="button" onClick={() => setDeleteModalOpen(false)} className={SECONDARY_BTN}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteSlugInput.trim() !== profile.workspaceSlug}
                    onClick={() => {
                      setWorkspaceDeleted(true);
                      setDeleteModalOpen(false);
                      appendAudit(`Scheduled ${profile.workspaceName} deletion`, "7-day grace window active", "security", "Danger");
                      toast({ title: "Deletion scheduled", description: "You can still restore the workspace anytime this week.", tone: "error" });
                    }}
                    className={
                      "matter-target relative inline-flex h-8 items-center rounded-[calc(var(--radius-surface)-8px)] px-3 text-caption font-title transition-opacity duration-(--dur-instant) ease-matter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                      (deleteSlugInput.trim() === profile.workspaceSlug
                        ? "cursor-pointer bg-danger text-danger-fg hover:opacity-90"
                        : "cursor-not-allowed bg-surface-2 text-fg-subtle")
                    }
                  >
                    Confirm delete
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Keyboard Shortcuts Dialog */}
        <AnimatePresence>
          {shortcutsOpen && (
            <div className="fixed inset-0 z-50 grid place-items-center p-4">
              <motion.div
                key="shortcuts-scrim"
                aria-hidden="true"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1, transition: enter }}
                exit={reduced ? undefined : { opacity: 0, transition: exit }}
                onClick={() => setShortcutsOpen(false)}
                className="fixed inset-0 bg-[color-mix(in_oklab,var(--canvas)_45%,transparent)]"
              />
              <motion.div
                key="shortcuts-dialog"
                role="dialog"
                aria-modal="true"
                aria-label="Settings keyboard shortcuts"
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: enter }}
                exit={reduced ? undefined : { opacity: 0, y: 6, transition: exit }}
                className="relative z-10 grid w-full max-w-sm gap-4 rounded-[calc(var(--radius-surface)-4px)] border border-line-strong bg-surface-1 p-5 text-fg"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-body font-title text-fg">Keyboard shortcuts</h3>
                  <button
                    type="button"
                    aria-label="Close shortcuts"
                    onClick={() => setShortcutsOpen(false)}
                    className="matter-target relative grid size-8 cursor-pointer place-items-center rounded-[calc(var(--radius-surface)-8px)] text-fg-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <XIcon size={14} />
                  </button>
                </div>
                <ul className="grid divide-y divide-line">
                  {SHORTCUT_LIST.map((row) => (
                    <li key={row.label} className="flex items-center justify-between py-2.5 text-small">
                      <span className="text-fg-muted">{row.label}</span>
                      <span className="flex items-center gap-1">
                        {row.keys.map((k) => (
                          <Kbd key={k}>{k}</Kbd>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </Toaster>
  );
}

/** An account's settings: the form, or under Depth the studio's full-bleed settings. */
export function Settings(props: SettingsProps) {
  const Body = byWorld(useMaterial(), { press: SettingsForm, flat: DepthSettings, matte: SettingsForm });
  return <Body {...props} />;
}
