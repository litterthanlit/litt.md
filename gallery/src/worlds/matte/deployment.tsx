/**
 * Deployment, the Matte body: what is going live, one thin line, and the one thing to press.
 *
 * - The title is the news: "Halo site" while it builds, then "Halo site is live" or "Halo site didn't go live" with the
 *   reason in one grey sentence. The line is there only while it builds.
 * - One button whose job changes: Cancel, then Visit site or Try again. It is the same button throughout, so focus stays
 *   put, and a double press does one thing.
 * - "Build log" opens the log in place, becomes "Hide log", and follows its newest line until you scroll up.
 *
 * Nothing animates. The build is the block's (blocks/deployment.tsx): replace useBuild there with your build's stream.
 */
import { useLayoutEffect, useRef, useState } from "react";
import type { DeploymentBodyProps } from "@/blocks/deployment";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { ThinLine } from "./usage";

/** How near the end of the log still counts as reading along. */
const NEAR = 24;

export function DeploymentMatteBody({ project, domain, reason, state, step, progress, lines, cancel, redeploy, visit }: DeploymentBodyProps) {
  const [open, setOpen] = useState(false);
  const building = state === "Building";
  const title = building ? project : state === "Ready" ? `${project} is live` : `${project} didn't go live`;
  const under = building ? "Building" : state === "Ready" ? domain : state === "Failed" ? reason : "You cancelled it.";
  const act = building ? cancel : state === "Ready" ? visit : redeploy;

  return (
    <section aria-label="Deploy" data-body="matte" className="@container w-full max-w-md min-w-0">
      <div className="matter-paper grid min-w-0 grid-cols-1 gap-8 rounded-surface p-6 text-fg @min-[24rem]:p-8">
        <div className="grid gap-2">
          <Heading level={2} className="text-h2 text-[length:1.625rem]! leading-[1.15]! font-normal! tracking-[-0.03em]! text-fg [overflow-wrap:anywhere] @min-[24rem]:text-[length:1.875rem]!">
            {title}
          </Heading>
          <p className="text-body text-fg-muted [overflow-wrap:anywhere]">{under}</p>
        </div>
        <p role="status" className="sr-only">
          {building ? "" : `${title}. ${under}`}
        </p>
        {building && <ThinLine label={`${project}, building`} pct={progress * 100} text={step} />}
        {open && <Log lines={lines} />}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="matter-press matter-target relative min-h-11 cursor-pointer rounded-control text-body text-fg-muted [-webkit-tap-highlight-color:transparent] hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
          >
            {open ? "Hide log" : "Build log"}
          </button>
          <Button
            size="lg"
            variant={building ? "secondary" : "primary"}
            onClick={(e) => {
              if (e.detail <= 1) act();
            }}
            onKeyDown={(e) => {
              if (e.repeat && e.key === "Enter") e.preventDefault();
            }}
          >
            {building ? "Cancel" : state === "Ready" ? "Visit site" : "Try again"}
          </Button>
        </div>
      </div>
    </section>
  );
}

/** The build's output on a grey well: newest at the end, warnings and errors said in words for a screen reader. */
function Log({ lines }: Pick<DeploymentBodyProps, "lines">) {
  const box = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  useLayoutEffect(() => {
    const el = box.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [lines.length]);
  return (
    <div
      ref={box}
      role="region"
      aria-label="Build log"
      tabIndex={0}
      dir="ltr"
      onScroll={(e) => {
        const el = e.currentTarget;
        following.current = el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR;
      }}
      className="max-h-48 overflow-y-auto overscroll-contain rounded-well bg-surface-2 px-4 py-3 text-start focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus forced-colors:border"
    >
      {lines.length === 0 ? (
        <p className="font-mono text-caption leading-6! font-normal text-fg-muted">Waiting for the build.</p>
      ) : (
        <ol className="m-0 list-none p-0 font-mono text-caption leading-6! font-normal">
          {lines.map((line, i) => (
            <li key={line.id ?? i} className={"[overflow-wrap:anywhere] " + (line.level === "error" ? "font-title text-fg" : "text-fg")}>
              {(line.level === "warn" || line.level === "error") && <span className="sr-only">{line.level === "warn" ? "Warning: " : "Error: "}</span>}
              {line.text}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
