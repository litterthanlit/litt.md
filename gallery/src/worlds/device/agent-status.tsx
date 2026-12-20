/**
 * AgentStatus, the Device body: the roster as hardware, frameless on the slab and parted by 1px hairlines. Each row is the
 * agent's glyph, its name in ink, what it is doing in grey and the time in grey tabular. The state mark is the status icon,
 * and a row that is working is an LCD cell of eight step lights with a playhead (`--field` glass, `--field-ink` lit
 * lights), stepped on the instant tier and only while the row works (R4). The agent that needs you is the one lifted row
 * (a soft warning fill) with Deny and Allow keys inline. Under reduced motion the playhead holds one light.
 */
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { CheckCircleIcon, StatusIcon, StopIcon, WarningIcon, XCircleIcon } from "@/components/icons";
import { useMotionDial } from "@/motion";
import { STATE_WORD, crewLabel, type CrewRow, type CrewState } from "@/components/agent-crew";
import type { AgentStatusBodyProps } from "@/components/agent-status";

const LIGHTS = 8;

/** The working mark: eight step lights on a smoked-LCD cell, a playhead stepping along them while the agent works. */
function StepLights() {
  const { reduced } = useMotionDial();
  const [at, setAt] = useState(2);
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setAt((n) => (n + 1) % LIGHTS), 140);
    return () => window.clearInterval(id);
  }, [reduced]);
  return (
    <span aria-hidden="true" data-part="lcd" className="inline-flex h-4 items-center gap-px rounded-control bg-field px-1 shadow-(--lcd-edge) forced-colors:border" style={{ backgroundImage: "var(--lcd)" }}>
      {Array.from({ length: LIGHTS }, (_, i) => (
        <i key={i} className="block h-2 w-[3px] bg-field-ink" style={{ opacity: i === at ? 1 : 0.18 }} />
      ))}
    </span>
  );
}

function Mark({ row }: { row: CrewRow }) {
  const state: CrewState = row.state;
  const cls = "shrink-0 forced-colors:text-[CanvasText] ";
  if (state === "working") return <StepLights />;
  if (state === "queued") return <StatusIcon status="pending" size={14} aria-hidden="true" className={cls + "text-fg-subtle"} />;
  if (state === "waiting") return <WarningIcon size={14} aria-hidden="true" className={cls + "text-warning-mark"} />;
  if (state === "done") return <CheckCircleIcon size={14} aria-hidden="true" className={cls + "text-success-mark"} />;
  if (state === "failed") return <XCircleIcon size={14} aria-hidden="true" className={cls + "text-danger-mark"} />;
  return <StopIcon size={14} aria-hidden="true" className={cls + "text-fg-subtle"} />;
}

/** Device: hairline rows on the slab, the working mark a row of step lights. */
export function AgentStatusDeviceBody({ className, rows, labelId, said, rowRef, answer }: AgentStatusBodyProps) {
  return (
    <div data-body="device" className={"w-full max-w-md min-w-0 text-fg " + className}>
      <span id={labelId} className="sr-only">
        Crew
      </span>
      <ul aria-labelledby={labelId} className="m-0 grid list-none p-0">
        {rows.map((a) => {
          const asking = a.state === "waiting";
          return (
            <li
              key={a.name}
              ref={rowRef(a.name)}
              tabIndex={-1}
              data-state={a.state}
              {...(asking ? { "data-answer": "" } : {})}
              className={"min-w-0 border-b border-line outline-none last:border-b-0 " + (asking ? "grid gap-2 rounded-control bg-warning-fill px-3 py-2.5" : "")}
            >
              <div className={"grid min-w-0 items-center gap-x-2.5 " + (asking ? "grid-cols-[1.375rem_minmax(0,1fr)_auto]" : "min-h-10 grid-cols-[1.375rem_auto_minmax(0,1fr)_auto_auto] px-1")}>
                <span aria-hidden="true" className="grid size-[1.375rem] place-items-center font-mono text-caption text-fg-subtle">
                  {crewLabel(a).charAt(0)}
                </span>
                {asking ? (
                  <>
                    <span className="min-w-0 text-body">
                      <span className="font-label">{crewLabel(a)}</span> <span className="text-fg-muted">{a.question}</span>
                    </span>
                    <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
                    <span className="sr-only">{STATE_WORD.waiting}</span>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 truncate text-body">{crewLabel(a)}</span>
                    <span className="min-w-0 truncate text-body text-fg-muted">{a.line}</span>
                    <span className="text-small tabular-nums whitespace-nowrap text-fg-muted">{a.time}</span>
                    <span className="grid place-items-center text-fg-muted forced-colors:text-[CanvasText]">
                      <Mark row={a} />
                    </span>
                    <span className="sr-only">{STATE_WORD[a.state]}</span>
                  </>
                )}
              </div>
              {asking && (
                <div role="group" aria-label={`${crewLabel(a)}: ${a.question ?? "needs you"}`} className="flex justify-end gap-2">
                  <Button size="sm" variant="secondary" type="button" onClick={() => answer(a, "deny")}>
                    Deny
                  </Button>
                  <Button size="sm" variant="primary" type="button" onClick={() => answer(a, "allow")}>
                    Allow
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
