/**
 * PatchGate: a frameless Device multi-file agent diff review and approval gate.
 *
 * - Frameless hairlines: patch title, aggregate +/- counts, and recessed signal lamp along the top; keyboard-navigable
 *   file list (`gap-0`, zero dead space between rows) wearing Device's cobalt screen-blue selection bar (`bg-select
 *   text-select-ink`); crisp Geist Mono diff viewer parted by 1px hairlines; and sculpted hardware action keys beside
 *   a compact smoked-LCD readout at the foot.
 * - Colour rule: monochrome surfaces and ink, Geist Mono strictly for diff code lines and paths, cobalt strictly on
 *   the selected file row, orange (`bg-accent`) strictly inside the tiny waiting lamp, and red (`bg-signal`) strictly
 *   if rejected/reverted. Every state is also spoken in words.
 * - Sound & R4: silent and still at rest. File stepping (`notch`) and gate approval/hold (`key-down` / `key-up`)
 *   respond strictly to a real hand and announce once in a polite status region.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type PatchLineKind = "ctx" | "add" | "rem";

export type PatchLine = {
  kind: PatchLineKind;
  text: string;
};

export type PatchFile = {
  /** Stable identifier. */
  id: string;
  /** Repository-relative path rendered in Geist Mono. */
  path: string;
  /** Added line count. */
  added: number;
  /** Removed line count. */
  removed: number;
  /** Diff hunk lines rendered in Geist Mono. */
  lines: PatchLine[];
};

export type PatchDecision = "waiting" | "approved" | "held";

export type PatchGateProps = {
  /** Short title describing the agent's proposed patch. Defaults to "Fix session cookie refresh". */
  title?: string;
  /** Channel or agent tag printed on the smoked-LCD readout. Defaults to "CH 02". */
  channel?: string;
  /** Files included in the proposed patch. */
  files?: PatchFile[];
  /** Controlled decision state. */
  decision?: PatchDecision;
  /** Initial decision state when uncontrolled. Defaults to "waiting". */
  defaultDecision?: PatchDecision;
  /** Called whenever the operator approves, holds, or resets the patch. */
  onDecisionChange?: (decision: PatchDecision) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_PATCH_FILES: PatchFile[] = [
  {
    id: "session",
    path: "src/auth/session.ts",
    added: 24,
    removed: 6,
    lines: [
      { kind: "ctx", text: "  const token = cookies.get(SESSION_KEY);" },
      { kind: "rem", text: "- if (!token) return null;" },
      { kind: "add", text: "+ if (!token || isExpired(token)) return refreshSession(req);" },
      { kind: "add", text: "+ headers.set(\"cache-control\", \"private, no-store\");" },
    ],
  },
  {
    id: "middleware",
    path: "src/middleware.ts",
    added: 12,
    removed: 4,
    lines: [
      { kind: "ctx", text: "  const session = await loadSession(request);" },
      { kind: "rem", text: "- return NextResponse.next();" },
      { kind: "add", text: "+ return attachSessionCookie(NextResponse.next(), session);" },
    ],
  },
  {
    id: "spec",
    path: "tests/session.spec.ts",
    added: 18,
    removed: 2,
    lines: [
      { kind: "ctx", text: "  test(\"refreshes rotated cookie on first 401\", async () => {" },
      { kind: "add", text: "+   const res = await fetchWithSession(\"/api/runs\");" },
      { kind: "add", text: "+   expect(res.headers.get(\"set-cookie\")).toContain(\"matter_sid=\");" },
    ],
  },
];

const DECISION_META: Record<PatchDecision, { word: string; code: string }> = {
  waiting: { word: "Waiting", code: "WAIT" },
  approved: { word: "Applied", code: "APPLIED" },
  held: { word: "Held", code: "HOLD" },
};

const MICRO_KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-matter " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

function GateLamp({ decision, onDark = false }: { decision: PatchDecision; onDark?: boolean }) {
  const tone =
    decision === "waiting"
      ? "bg-accent"
      : decision === "approved"
        ? onDark
          ? "bg-field-ink/70"
          : "bg-lamp-on"
        : onDark
          ? "bg-field-ink/30"
          : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + tone}
    />
  );
}

/** Frameless Device multi-file agent diff review and approval gate with cobalt file selection and smoked-LCD readout. */
export function PatchGate({
  title = "Fix session cookie refresh",
  channel = "CH 02",
  files = DEFAULT_PATCH_FILES,
  decision: controlledDecision,
  defaultDecision = "waiting",
  onDecisionChange,
  className = "",
}: PatchGateProps) {
  const uid = useId();
  const { play } = useSound();

  const [innerDecision, setInnerDecision] = useState<PatchDecision>(defaultDecision);
  const [selectedId, setSelectedId] = useState<string>(files[0]?.id ?? "");
  const [live, setLive] = useState("");

  const decision = controlledDecision ?? innerDecision;
  const activeIdx = Math.max(0, files.findIndex((f) => f.id === selectedId));
  const active = files[activeIdx] ?? files[0]!;

  const totalAdd = files.reduce((acc, f) => acc + f.added, 0);
  const totalRem = files.reduce((acc, f) => acc + f.removed, 0);
  const meta = DECISION_META[decision];

  function selectIdx(nextIdx: number) {
    if (files.length === 0) return;
    const clamped = Math.min(files.length - 1, Math.max(0, nextIdx));
    const item = files[clamped]!;
    setSelectedId(item.id);
    play("notch");
    setLive(`${item.path}, +${item.added} -${item.removed}.`);
  }

  function setDecision(next: PatchDecision) {
    if (controlledDecision === undefined) setInnerDecision(next);
    onDecisionChange?.(next);
    play("key-down");
    setLive(`${title}: ${DECISION_META[next].word}.`);
  }

  function onFileKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (files.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIdx((activeIdx + 1) % files.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIdx((activeIdx - 1 + files.length) % files.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(files.length - 1);
    }
  }

  return (
    <div data-body="device" className={"grid w-full max-w-xl min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar: patch title, aggregate diff count, and state */}
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <GateLamp decision={decision} />
          <span id={`${uid}-title`} className="truncate text-small font-title text-fg">
            {title}
          </span>
        </div>
        <span className="shrink-0 text-caption tabular-nums text-fg-subtle">
          +{totalAdd} -{totalRem} · {files.length} {files.length === 1 ? "file" : "files"} · {meta.word}
        </span>
      </div>

      {/* Changed file listbox with zero dead space and cobalt active row */}
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Changed files"
        aria-labelledby={`${uid}-title`}
        aria-activedescendant={active ? `${uid}-file-${active.id}` : undefined}
        onKeyDown={onFileKeyDown}
        className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {files.map((file, idx) => {
          const selected = file.id === active?.id;
          return (
            <div
              key={file.id}
              id={`${uid}-file-${file.id}`}
              role="option"
              aria-selected={selected}
              onClick={() => selectIdx(idx)}
              className={
                "flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                "transition-colors duration-(--dur-instant) ease-matter " +
                (selected
                  ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-fg hover:bg-surface-2")
              }
            >
              <span className={"min-w-0 truncate font-mono text-caption " + (selected ? "font-title text-select-ink" : "text-fg")}>
                {file.path}
              </span>
              <span className={"shrink-0 font-mono text-caption tabular-nums " + (selected ? "text-select-ink" : "text-fg-subtle")}>
                +{file.added} -{file.removed}
              </span>
            </div>
          );
        })}
      </div>

      {/* Monochrome Geist Mono diff preview */}
      {active && (
        <div className="grid min-w-0 gap-0.5 rounded-control border border-line bg-surface-1 px-2.5 py-2 font-mono text-caption">
          {active.lines.map((line, i) => (
            <div
              key={i}
              className={
                "truncate rounded-none pl-2 " +
                (line.kind === "add"
                  ? "border-l-2 border-fg text-fg"
                  : line.kind === "rem"
                    ? "border-l-2 border-line-strong text-fg-subtle line-through"
                    : "border-l-2 border-transparent text-fg-muted")
              }
            >
              {line.text}
            </div>
          ))}
        </div>
      )}

      {/* Footer hairline: file micro-keycaps, tactile Approve/Hold keys, and smoked-LCD readout */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label="Previous file"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIdx((activeIdx - 1 + files.length) % Math.max(1, files.length))}
            className={MICRO_KEY + " w-7 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
              <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
            </svg>
          </button>
          <button
            type="button"
            data-part="key"
            tabIndex={-1}
            aria-label="Next file"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => selectIdx((activeIdx + 1) % Math.max(1, files.length))}
            className={MICRO_KEY + " w-7 px-0"}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
              <path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" />
            </svg>
          </button>

          {decision === "waiting" ? (
            <>
              <button
                type="button"
                data-part="key"
                onClick={() => setDecision("approved")}
                className="matter-target relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control in-[[data-material=device]]:rounded-key bg-fg px-3 text-caption font-title text-canvas shadow-(--key-lift) select-none pointer-coarse:h-11 transition-[transform,box-shadow] duration-(--dur-instant) ease-matter active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border"
              >
                <span aria-hidden="true" data-part="light" className="inline-block size-1.5 shrink-0 rounded-pill bg-accent forced-colors:border" />
                <span>Approve patch</span>
              </button>
              <button
                type="button"
                data-part="key"
                onClick={() => setDecision("held")}
                className={MICRO_KEY + " px-2.5"}
              >
                Hold
              </button>
            </>
          ) : (
            <button
              type="button"
              data-part="key"
              onClick={() => setDecision("waiting")}
              className={MICRO_KEY + " px-2.5"}
            >
              {decision === "approved" ? "Revert" : "Reopen gate"}
            </button>
          )}
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <GateLamp decision={decision} onDark />
          <span>
            {channel} · {meta.code}
          </span>
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
