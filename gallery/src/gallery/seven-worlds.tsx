/**
 * The home page's seven panels: one slider, one switch and one button in every world, side by side, on one shared
 * value. The same shared components draw them all; nothing here names a world's look. Where seven do not fit, the row
 * scrolls sideways inside itself and the panel cut at its edge says so. Tab stops at one panel's parts, the first's,
 * because the value they set is every panel's; a pointer can take hold of any.
 */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Slider } from "@/components/slider";
import { Switch } from "@/components/switch";
import { inWords } from "@/motion/words";
import { MATERIALS } from "./look";
import { routeHref } from "./route";
import { WorldFrame } from "./specimen";

export default function SevenWorlds() {
  const [value, setValue] = useState(64);
  const [live, setLive] = useState(true);
  const [applied, setApplied] = useState<number | null>(null);
  const count = inWords(MATERIALS.length);
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    row.current!.querySelectorAll<HTMLElement>("li:not(:first-child) :is([role=slider], input, button)").forEach((el) => { el.tabIndex = -1; });
  }, []);
  return (
    <>
      <div className="grid gap-2.5">
        <h2 id="seven-worlds" className="text-[2.5rem] leading-[1.1] font-normal tracking-[-0.035em] text-balance text-fg">
          {count.charAt(0).toUpperCase() + count.slice(1)} worlds, one set of parts
        </h2>
        <p className="text-[1.125rem] text-fg-muted">Drag one slider and all {count} move.</p>
      </div>
      <ul ref={row} aria-label="Worlds" className="mt-2 -mx-gutter grid list-none auto-cols-[minmax(10rem,1fr)] grid-flow-col gap-2 overflow-x-auto overscroll-x-contain scroll-px-gutter px-gutter py-1">
        {MATERIALS.map((m) => (
          <li key={m.id} className="grid min-w-0">
            <WorldFrame world={m.id} className="px-4 py-4.5">
              <div role="group" aria-label={`${m.name} parts`} className="grid min-w-0 grid-rows-[auto_auto_1.5rem_4.25rem_3.75rem_3.25rem] items-center *:min-w-0">
                <h3 className="flex text-small font-title">
                  <a
                    href={routeHref(`${m.id}/about`)}
                    className="matter-target relative rounded-control text-fg underline-offset-4 hover:underline focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                  >
                    {m.name}
                  </a>
                </h3>
                <p className="flex pt-2 text-[2.75rem] leading-none tracking-[-0.04em] text-fg tabular-nums" style={{ fontWeight: "var(--type-figure-weight)" }}>
                  {/* Two digits wide from 0 to 99, so the % stands still as the value moves. */}
                  <span className="grid justify-items-end *:col-start-1 *:row-start-1">
                    <span aria-hidden="true" className="invisible">00</span>
                    <span>{value}</span>
                  </span>
                  <span className="text-fg-muted">%</span>
                </p>
                {/* The figure above says the value, so the slider's own label row is left to a screen reader. */}
                <div className="row-start-4 [&>div>div:first-child]:hidden">
                  <Slider label="Intensity" value={value} onValueChange={setValue} />
                </div>
                <div className="row-start-5 w-max max-w-full [&>div]:gap-x-0 [&_label]:sr-only">
                  <Switch label={<span className="sr-only">Live preview</span>} checked={live} onCheckedChange={setLive} />
                </div>
                <div className="row-start-6">
                  <Button variant="primary" onClick={() => setApplied(value)}>
                    {applied === value ? "Applied" : "Apply"}
                  </Button>
                </div>
              </div>
            </WorldFrame>
          </li>
        ))}
      </ul>
      <p>
        <a
          href={routeHref("compare-worlds")}
          className="matter-target relative inline-flex min-h-7 items-center rounded-control text-small text-fg-muted underline decoration-line underline-offset-4 hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:min-h-control-md"
        >
          Compare worlds
        </a>
      </p>
    </>
  );
}
