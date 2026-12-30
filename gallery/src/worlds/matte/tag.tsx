/**
 * Tag, Matte's body: a status is its 14px mark, one of the set every Matte part uses (green check, red cross, yellow
 * triangle, blue half disc for what is under way, empty ring), and the word in the ink, with no box round them (R5:
 * the word says it, the mark only sits beside it). A plain label keeps a grey chip, 28px tall at a 10px corner, so a
 * label and a status never look alike. A status with a × keeps the chip too, because it sits in a field among other
 * chips. The grey is the ink at 6%, so a chip stays a chip on white paper and on Matte's grey ground alike. The × sits
 * last and shows when reached for. Forced colors drops fills, so a chip keeps a border and the mark takes the text color.
 */
import { StatusIcon, WarningIcon, type StepStatus } from "@/components/icons";
import type { TagBodyProps, TagStatus } from "@/components/tag";
import { useExit, useMotionDial, useTransition } from "@/motion";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

const MARK: Record<Exclude<TagStatus, "warning">, { status: StepStatus; tone: string }> = {
  success: { status: "done", tone: "text-done-mark" },
  info: { status: "running", tone: "text-now-mark" },
  danger: { status: "failed", tone: "text-danger-mark" },
  neutral: { status: "pending", tone: "text-fg-subtle" },
};
const CHIP = " bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] px-3 forced-colors:border";
/** Matte: a mark and the word for a status, a chip for a label. */
export function TagMatteBody({ status, label, remove, rest, className }: TagBodyProps) {
  const shape = (status ? "gap-1.5 text-fg" : "text-fg-muted") + (status && !remove ? "" : CHIP);
  return (
    <span
      data-body="matte"
      className={"group/tag inline-flex h-7 max-w-full shrink-0 items-center whitespace-nowrap rounded-[calc(var(--radius-control)-4px)] text-small font-normal " + shape + " " + className}
      {...rest}
    >
      {status === "warning" ? (
        <WarningIcon size={14} data-status-mark="" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
      ) : (
        status && <StatusIcon status={MARK[status].status} size={14} data-status-mark="" className={"shrink-0 forced-colors:text-[CanvasText] " + MARK[status].tone} />
      )}
      {label}
      {remove}
    </span>
  );
}

/* ------------------------------------------------------------ the mark that follows the work */

export type WorkState = "asks" | "working" | "done" | "failed" | "stopped";
const WORK: Record<"failed" | "stopped", { status: StepStatus; tone: string }> = {
  failed: { status: "failed", tone: "text-danger-mark" },
  stopped: { status: "skipped", tone: "text-fg-subtle" },
};
const INK = "shrink-0 forced-colors:text-[CanvasText] ";

/** A blue disc that fills as the work goes, 0 to 1. */
function Filling({ progress }: { progress: number }) {
  return (
    <svg aria-hidden="true" data-status-mark="" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" className={INK + "-rotate-90 text-now-mark"}>
      <circle cx="12" cy="12" r="9" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="4.5" strokeWidth="9" pathLength="1" strokeDasharray={`${progress} 1`} />
    </svg>
  );
}

/** The green disc, and the check drawn on it as it lands. */
function Landed({ draw }: { draw: boolean }) {
  const stroke = useTransition("responsive");
  return (
    <svg aria-hidden="true" data-status-mark="" width="14" height="14" viewBox="0 0 24 24" fill="none" className={INK + "text-done-mark"}>
      <circle cx="12" cy="12" r="10.1" fill="currentColor" />
      <motion.path d="M7.9 12.4 10.9 15.4 16.3 9" stroke="var(--surface-1)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" initial={draw ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={stroke} />
    </svg>
  );
}

/**
 * One 14px mark that stays in its place while the work moves on: a yellow triangle asks, a blue disc fills with
 * `progress`, and a green check is drawn when it is done. Say the state in words beside it.
 */
export function WorkMark({ state, progress = 0.5 }: { state: WorkState; progress?: number }) {
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const { reduced } = useMotionDial();
  return (
    <span className="grid size-3.5 shrink-0 place-items-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span key={state} className="flex" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0, transition: exit }} transition={enter}>
          {state === "asks" ? (
            <WarningIcon size={14} aria-hidden="true" data-status-mark="" className={INK + "text-warning-mark"} />
          ) : state === "working" ? (
            <Filling progress={progress} />
          ) : state === "done" ? (
            <Landed draw={!reduced} />
          ) : (
            <StatusIcon status={WORK[state].status} size={14} aria-hidden="true" className={INK + WORK[state].tone} />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The well's 14px corner is its chips' 6px and the 8px round them, and the card's 22px less the same 8px, so all three curves share a centre. */
export const TAG_TRAY = "rounded-well bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] p-2 forced-colors:border";
const TRAY_CHIP = "bg-(--matte-chosen-a) shadow-(--matte-key-shadow)";

export function Tray({ items, label }: { items: ReactNode[]; label: string }) {
  if (items.length < 2) return null;
  return (
    <ul aria-label={label} data-body="matte" className={"flex min-w-0 flex-wrap gap-1.5 " + TAG_TRAY}>
      {items.map((item, i) => (
        <li key={i} className={"max-w-full rounded-[calc(var(--radius-control)-4px)] px-2.5 py-1 text-small text-fg [overflow-wrap:anywhere] forced-colors:border " + TRAY_CHIP}>
          {item}
        </li>
      ))}
    </ul>
  );
}
