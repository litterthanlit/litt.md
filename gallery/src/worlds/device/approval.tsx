/**
 * Approval, the Device body: the question straight on the body and one real key to say yes with.
 *
 * - The yes key is the only ink key and the only tall one. Deny is a white key, Always allow a flat label.
 * - Answering moves nothing: the chosen answer stays down where it stands and says what was decided, the other keys leave
 *   their places empty, and Undo takes the far end. Yes holds a small orange light (`data-part="light"`) while what it
 *   allowed is on; once `run` reaches 1 the light goes out and the line reads Done.
 * - While it runs, and once it has, the state is the same mark and word as everywhere else.
 */
import { Button } from "@/components/button";
import { StatusIcon, WarningIcon } from "@/components/icons";
import type { ApprovalBodyProps } from "@/components/approval";

/* The small light at a latched key's lower edge (`data-part="light"`), as button.tsx draws its working light. */
const LIGHT =
  "pointer-events-none absolute bottom-1 left-1/2 h-0.75 w-3.5 -translate-x-1/2 translate-y-(--press-depth) rounded-pill bg-accent " +
  "shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] forced-colors:bg-[Highlight]";

/* A latched key: the key's shape, the whole press down, with no skirt left under it. */
const DOWN = "relative col-start-1 row-start-1 flex translate-y-(--press-depth) items-center justify-center rounded-key px-4 text-small font-title whitespace-nowrap shadow-(--block-press) forced-colors:border-2";

export function ApprovalDeviceBody({
  className, label, before, command, after, risk, riskId, agentLabel, answer, outcome, run, allowRef, undoRef, decide, onKeyDown, status,
}: ApprovalBodyProps) {
  const running = run && run.progress < 1;
  const description = risk ? riskId : undefined;
  const yes = answer === "once" || answer === "always";
  return (
    <div data-body="device" role="group" aria-label={label} onKeyDown={onKeyDown} className={"grid w-full min-w-0 max-w-md gap-5 text-fg wrap-anywhere " + className}>
      <div className="min-w-0">
        <h3 className="m-0 min-w-0 text-h4 font-label!">
          {before}<code className="font-mono">{command}</code>{after}
        </h3>
        <p className="mt-2 text-small text-fg-muted">
          {risk && (
            <span id={riskId}>
              <WarningIcon size={16} aria-hidden="true" className="mr-1.5 inline-block align-text-bottom text-warning-mark" />
              <span className="text-fg">{risk}</span> ·{" "}
            </span>
          )}
          {risk ? "asked by" : "Asked by"} {agentLabel}
        </p>
      </div>
      <div className="flex min-h-control-md min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-3">
        {answer ? (
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <Button ref={undoRef} size="sm" type="button" variant="secondary" onClick={() => decide(null)}>
              Undo
            </Button>
            {yes && running !== undefined && (
              <span className="flex items-center gap-2 text-small">
                <StatusIcon status={running ? "running" : "done"} className={"shrink-0 forced-colors:text-[CanvasText] " + (running ? "text-now-mark" : "text-done-mark")} />
                {running ? "Running" : "Done"}
              </span>
            )}
          </div>
        ) : (
          <Button size="sm" type="button" variant="ghost" aria-describedby={description} onClick={() => decide("always")}>
            Always allow
          </Button>
        )}
        <div className="ms-auto flex min-w-0 flex-wrap justify-end gap-2">
          <span className="grid h-control-md">
            {answer === "deny" ? (
              <span className={DOWN + " bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] text-fg"}>Denied</span>
            ) : (
              <Button type="button" variant="secondary" className={"col-start-1 row-start-1" + (answer ? " invisible" : "")} aria-describedby={description} aria-keyshortcuts="Escape" onClick={() => decide("deny")}>
                Deny
              </Button>
            )}
          </span>
          <span className="grid h-control-md min-w-40">
            {yes ? (
              <span className={DOWN + " bg-fg text-canvas"}>
                {outcome}
                {running !== false && <span aria-hidden="true" data-part="light" className={LIGHT + " translate-y-0!"} />}
              </span>
            ) : (
              <Button ref={allowRef} type="button" variant="primary" keys="↵" className={"col-start-1 row-start-1" + (answer ? " invisible" : "")} aria-describedby={description} aria-keyshortcuts="Enter" onClick={() => decide("once")}>
                Allow once
              </Button>
            )}
          </span>
        </div>
      </div>
      {status}
    </div>
  );
}
