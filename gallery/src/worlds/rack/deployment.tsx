/**
 * Deployment, the Rack body: what the build writes runs across a black panel, and behind it a check mark comes out in
 * square tiles, a hue for each step. A build that fails leaves a red cross.
 *
 * - The one loud thing is a sentence: Halo site is building, is live, didn't go live. Under it, the line the build wrote
 *   last, or why it failed.
 * - The panel is only a picture of the same news, hidden from screen readers. Its text is the build's own output.
 * - Under it the four steps: a grey place still to come, a square come apart into four while it runs, one solid tile once
 *   it is done, red where it failed. The words say it too.
 * - Tiles are there on the frame. With reduced motion the running step stands still.
 * - Logs opens the whole log. Cancel gives way to Redeploy and Visit site, the one yellow key.
 */
import { useId, useMemo, useState } from "react";
import type { DeploymentBodyProps } from "@/blocks/deployment";
import { Button } from "@/components/button";
import { LogView } from "@/components/log-view";
import { packTiles, Tile, tilePlace, TileQuad, toneAt, useTileBeat, type TileHue } from "@/motion/tiles";

/** The panel's letters, and the finer grid the tiles stand on. */
const COLS = 30, ROWS = 11;
const FINE = 60, FINE_ROWS = 22;
const HUES: TileHue[] = ["blue", "pink", "orange", "green"];

/** How far a point is from a line between two others. */
const near = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
  const t = Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
};
/* Both marks run at 45 degrees, so every stair is the same. */
const THIN = 1.45;
const check = (x: number, y: number) => Math.min(near(x, y, 19, 11, 25, 17), near(x, y, 25, 17, 39, 3)) < THIN;
const cross = (x: number, y: number) => Math.min(near(x, y, 23, 4, 37, 18), near(x, y, 37, 4, 23, 18)) < THIN;
const draw = (mark: typeof check, seed: number) => packTiles(FINE, FINE_ROWS, (c, r) => (mark(c + 0.5, r + 0.5) ? 0 : null), seed, 2);

export function DeploymentRackBody({ project, branch, domain, reason, state, at, steps, progress, seconds, lines, cancel, redeploy, visit }: DeploymentBodyProps) {
  const logsId = useId();
  const [showLogs, setShowLogs] = useState(false);
  const building = state === "Building", failed = state === "Failed", ready = state === "Ready";
  const beat = useTileBeat(building, 200);
  const marks = useMemo(() => ({ check: draw(check, 12), cross: draw(cross, 9) }), []);
  /* Two letters of every line are its own; the rest of the panel fills by going round again. */
  const text = lines.map((l) => l.text).join("  ").padEnd(1, " ");
  const edge = Math.round(progress * COLS);
  const title = building ? `${project} is building` : ready ? `${project} is live` : failed ? `${project} didn't go live` : `${project} was stopped`;
  const news = building ? (lines[lines.length - 1]?.text ?? "Starting") : ready ? `${domain}, from ${branch} in ${Math.round(seconds)} seconds` : failed ? reason : "Nothing on the site changed.";

  return (
    <section data-body="rack" aria-label="Deploy" className="@container grid w-full max-w-xl min-w-0 grid-cols-[minmax(0,1fr)] gap-5 rounded-surface bg-surface-1 p-5 text-fg @min-[30rem]:p-6 forced-colors:border">
      <div className="grid gap-1">
        <h2 role="status" className="text-h2 text-fg">{title}</h2>
        <p className="truncate text-small text-fg-muted">{news}</p>
      </div>

      <div aria-hidden="true" className="@container relative overflow-hidden bg-[var(--tile-screen)] forced-colors:hidden" style={{ aspectRatio: `${COLS} / ${ROWS}` }}>
        <div className="absolute inset-0 grid font-mono text-[length:min(var(--type-h3-size),2.2cqi)] leading-none text-[var(--tile-quiet)]" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}>
          {Array.from({ length: COLS * ROWS }, (_, i) => {
            const col = i % COLS;
            const hot = building && col === edge;
            return (
              <span key={i} className={"grid place-items-center whitespace-pre " + (hot ? "bg-[var(--tile-pale)] text-[var(--tile-ink)]" : "")}>
                {text && (!building || col < edge + 5) ? text[i % text.length] : ""}
              </span>
            );
          })}
        </div>
        {(failed ? marks.cross : marks.check).map((t, i) => {
          if (!failed && (t.x + t.size) / 2 > edge) return null;
          const step = Math.min(3, Math.max(0, Math.floor(((t.x - 17) / 24) * 4)));
          return (
            <span key={i} className="absolute" style={tilePlace(t, FINE, FINE_ROWS)}>
              <Tile hue={failed ? "red" : HUES[step]!} tone={toneAt(i)} className="size-full" />
            </span>
          );
        })}
      </div>

      <ol aria-label="Steps" className="m-0 grid list-none grid-cols-2 gap-x-2 gap-y-3 p-0 @min-[26rem]:grid-cols-4">
        {steps.map((step, i) => {
          const past = i < at, current = i === at;
          const said = past ? "done" : current ? (failed ? "failed" : building ? "running" : "stopped") : "waiting";
          return (
            <li key={step.label} aria-current={current ? "step" : undefined} className={"flex min-w-0 items-center gap-2 text-small " + (past || current ? "font-title text-fg" : "text-fg-muted")}>
              {past || (current && (failed || building)) ? (
                <TileQuad hue={current && failed ? "red" : HUES[i % HUES.length]!} open={current && building} beat={beat} className="size-6 shrink-0 forced-colors:border" />
              ) : (
                <span aria-hidden="true" className="size-6 shrink-0 bg-slot forced-colors:border" />
              )}
              <span className="relative min-w-0 truncate">
                {step.label}
                {current && failed ? " failed" : <span className="sr-only">, {said}</span>}
              </span>
            </li>
          );
        })}
      </ol>

      <div data-hook="deployment-actions" className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" className="-ml-control-pad-sm" aria-expanded={showLogs} aria-controls={logsId} onClick={() => setShowLogs((v) => !v)}>
          Logs
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          {building ? (
            <Button size="sm" onClick={cancel}>Cancel</Button>
          ) : ready ? (
            <>
              <Button size="sm" onClick={redeploy}>Redeploy</Button>
              <Button size="sm" variant="primary" onClick={visit}>Visit site</Button>
            </>
          ) : (
            <Button size="sm" variant="primary" onClick={redeploy}>Try again</Button>
          )}
        </div>
      </div>
      <div id={logsId} hidden={!showLogs}>
        {showLogs && <LogView label="Build log" lines={lines} height="14rem" />}
      </div>
    </section>
  );
}
