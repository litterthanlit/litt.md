/**
 * ApprovalChain: a frameless Device multi-user sign-off and escalation rail for sensitive agent actions.
 *
 * - Ordered sign-off sequence: action title and smoked-LCD quorum readout (`1 / 2 SIGNOFFS`) along the top; a
 *   single-tab-stop listbox (`gap-0`, zero dead space) showing each reviewer step connected by crisp 1px hairlines,
 *   wearing Device's cobalt screen-blue selection bar (`bg-select text-select-ink`), recessed status lamps (orange
 *   strictly for the blocking reviewer awaiting sign-off, red strictly if changes were requested), and explicit state
 *   words.
 * - Direct operator sign-off: tactile `Sign off` and `Request change` hardware keys update the chosen reviewer's
 *   state, quorum readout, and timestamp immediately with Web Audio detents (`key-down` / `notch`). Silent at rest.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type SignoffStatus = "approved" | "waiting" | "queued" | "changes";

export type ApprovalStep = {
  /** Stable identifier. */
  id: string;
  /** Two-letter monogram. */
  initials: string;
  /** Reviewer or agent name in All Geist. */
  reviewer: string;
  /** Role or responsibility (e.g. "Code owner", "Release lead"). */
  role: string;
  /** Current sign-off status. */
  status: SignoffStatus;
  /** Tabular timestamp or short note (e.g. "15:18", "Blocking"). */
  stamp: string;
};

export type ApprovalChainProps = {
  /** Action awaiting multi-user sign-off. Defaults to "Deploy release 2026.12 to prod". */
  action?: string;
  /** Required number of human sign-offs for quorum. Defaults to 2. */
  quorum?: number;
  /** Ordered sequence of sign-off steps. */
  steps?: ApprovalStep[];
  /** Called whenever any reviewer signs off, requests changes, or resets. */
  onStepsChange?: (steps: ApprovalStep[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_APPROVAL_STEPS: ApprovalStep[] = [
  { id: "s1", initials: "AG", reviewer: "Build Agent", role: "Draft & checks", status: "approved", stamp: "15:10" },
  { id: "s2", initials: "MY", reviewer: "Maya Chen", role: "Code owner", status: "approved", stamp: "15:18" },
  { id: "s3", initials: "NK", reviewer: "Nick", role: "Release lead", status: "waiting", stamp: "Waiting" },
  { id: "s4", initials: "OP", reviewer: "Prod Gate", role: "Auto deploy", status: "queued", stamp: "Queued" },
];

const STATUS_WORD: Record<SignoffStatus, string> = {
  approved: "Approved",
  waiting: "Waiting",
  queued: "Queued",
  changes: "Changes",
};

const MICRO_KEY =
  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

function StepLamp({ status, selected = false, onDark = false }: { status: SignoffStatus; selected?: boolean; onDark?: boolean }) {
  const tone = selected
    ? "bg-select-ink"
    : status === "waiting"
      ? "bg-accent"
      : status === "changes"
        ? "bg-signal"
        : status === "approved"
          ? onDark
            ? "bg-field-ink/75"
            : "bg-lamp-on"
          : onDark
            ? "bg-field-ink/25"
            : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + tone}
    />
  );
}

/** Frameless Device multi-user sign-off and escalation rail with cobalt selection, Sign off / Request change keys, and smoked-LCD quorum readout. */
export function ApprovalChain({
  action = "Deploy release 2026.12 to prod",
  quorum = 2,
  steps: initialSteps = DEFAULT_APPROVAL_STEPS,
  onStepsChange,
  className = "",
}: ApprovalChainProps) {
  const uid = useId();
  const { play } = useSound();

  const [steps, setSteps] = useState<ApprovalStep[]>(initialSteps);
  const [selectedId, setSelectedId] = useState<string>(initialSteps[2]?.id ?? initialSteps[0]?.id ?? "");
  const [live, setLive] = useState("");

  const activeIdx = Math.max(0, steps.findIndex((s) => s.id === selectedId));
  const active = steps[activeIdx] ?? steps[0]!;

  /* Count human/reviewer approvals (exclude initial agent draft and final auto-deploy gate when counting quorum). */
  const humanApproved = steps.filter((s) => s.id !== "s1" && s.id !== "s4" && s.status === "approved").length;
  const reachedQuorum = humanApproved >= quorum;
  const hasChanges = steps.some((s) => s.status === "changes");
  const overallStatus: SignoffStatus = hasChanges ? "changes" : reachedQuorum ? "approved" : "waiting";

  function selectIdx(nextIdx: number) {
    if (steps.length === 0) return;
    const clamped = Math.min(steps.length - 1, Math.max(0, nextIdx));
    const item = steps[clamped]!;
    setSelectedId(item.id);
    play("notch");
    setLive(`${item.reviewer}, ${item.role}: ${STATUS_WORD[item.status]}.`);
  }

  function signOffActive() {
    play("key-down");
    const next = steps.map((s) => {
      if (s.id === active.id) return { ...s, status: "approved" as const, stamp: "Now" };
      if (s.status === "queued" && humanApproved + 1 >= quorum) {
        return { ...s, status: "approved" as const, stamp: "Shipped" };
      }
      return s;
    });
    setSteps(next);
    onStepsChange?.(next);
    setLive(`${active.reviewer} signed off.`);
  }

  function requestChangesActive() {
    play("key-down");
    const next = steps.map((s) => (s.id === active.id ? { ...s, status: "changes" as const, stamp: "Blocked" } : s));
    setSteps(next);
    onStepsChange?.(next);
    setLive(`${active.reviewer} requested changes.`);
  }

  function resetChain() {
    play("key-up");
    setSteps(initialSteps);
    onStepsChange?.(initialSteps);
    setLive("Reset approval chain.");
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (steps.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIdx((activeIdx + 1) % steps.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIdx((activeIdx - 1 + steps.length) % steps.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(steps.length - 1);
    }
  }

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar: target action + smoked-LCD quorum readout */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <StepLamp status={overallStatus} />
          <span id={`${uid}-title`} className="truncate text-small font-title text-fg">
            {action}
          </span>
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <StepLamp status={overallStatus} onDark />
          <span>
            {hasChanges ? "CHANGES REQ" : reachedQuorum ? "QUORUM MET" : `${humanApproved} / ${quorum} SIGNOFFS`}
          </span>
        </span>
      </div>

      {/* Ordered reviewer listbox (zero dead space) */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Approval sign-off chain"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={active ? `${uid}-st-${active.id}` : undefined}
        onKeyDown={onListKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {steps.map((step, idx) => {
          const selected = step.id === active.id;
          return (
            <div
              key={step.id}
              id={`${uid}-st-${step.id}`}
              role="option"
              aria-selected={selected}
              onClick={() => selectIdx(idx)}
              className={
                "flex min-h-10 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "transition-colors duration-(--dur-instant) ease-litt " +
                (selected
                  ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-fg hover:bg-surface-2")
              }
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={"shrink-0 font-mono text-caption tabular-nums " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                  0{idx + 1}
                </span>
                <StepLamp status={step.status} selected={selected} />
                <span
                  aria-hidden="true"
                  className={
                    "grid size-5 shrink-0 place-items-center rounded-control font-mono text-caption font-title " +
                    (selected ? "bg-select-ink/15 text-select-ink" : "border border-line bg-surface-1 text-fg")
                  }
                >
                  {step.initials}
                </span>
                <div className="flex min-w-0 items-baseline gap-2">
                  <span className={"truncate text-small font-title " + (selected ? "text-select-ink" : "text-fg")}>
                    {step.reviewer}
                  </span>
                  <span className={"truncate text-caption " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                    {step.role}
                  </span>
                </div>
              </div>

              <span
                className={
                  "shrink-0 text-caption tabular-nums " +
                  (selected ? "text-select-ink" : step.status === "changes" ? "text-danger" : "text-fg-subtle")
                }
              >
                {step.stamp === STATUS_WORD[step.status] ? STATUS_WORD[step.status] : `${STATUS_WORD[step.status]} · ${step.stamp}`}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer hairline: Sign off / Request change / Reset keys */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {active.status !== "approved" ? (
            <>
              <button
                type="button"
                data-part="key"
                onClick={signOffActive}
                className="litt-target relative inline-flex h-7 cursor-pointer items-center rounded-control in-[[data-material=device]]:rounded-key bg-fg px-3 text-caption font-title text-canvas shadow-(--key-lift) select-none pointer-coarse:h-11 transition-[transform,box-shadow] duration-(--dur-instant) ease-litt active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
              >
                Sign off
              </button>
              <button type="button" data-part="key" onClick={requestChangesActive} className={MICRO_KEY}>
                Request change
              </button>
            </>
          ) : (
            <button type="button" data-part="key" onClick={resetChain} className={MICRO_KEY}>
              Reset chain
            </button>
          )}
        </div>

        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
          Step 0{activeIdx + 1} / 0{steps.length}
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
