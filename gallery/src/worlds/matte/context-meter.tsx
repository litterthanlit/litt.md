/**
 * ContextMeter, the Matte body: how full the window is, and what filled it, on one white card.
 *
 * - The percent is the one figure. Under it one low bar, 24px high with a 6px corner and 3px between the parts, and a line
 *   of names. No part's amount is written: point at a part or its name, touch it, or arrow to it, and the figure becomes
 *   that part's share while the others fade. Leave, or press Escape, and it is the whole again.
 * - A thing you read is low and a thing you touch is 44px, so the bar never looks like the slider.
 * - Four hues, always in this order: sky, violet, bubblegum, amber. With more than four parts the fourth is Other, the rest
 *   of them together.
 * - Past 90% the grey words become the amber triangle and "Nearly full".
 * - The names are one Tab stop, a list the arrows walk, so a screen reader hears "Files, 34%". The bar repeats it and is
 *   hidden from it.
 *
 * Nothing animates: the parts and the figure change in place.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/button";
import type { ContextMeterBodyProps, ContextSource } from "@/components/context-meter";
import { WarningIcon } from "@/components/icons";

const HUES = ["bg-data-sky", "bg-data-violet", "bg-data-bubblegum", "bg-data-amber"];
const IDLE = "bg-[color-mix(in_oklab,var(--fg)_8%,transparent)]";
const short = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

/** At most four parts: past that the fourth is the rest of them, together. */
function fold(sources: ContextSource[]): ContextSource[] {
  if (sources.length <= HUES.length) return sources;
  const own = sources.slice(0, HUES.length - 1);
  return [...own, { name: "Other", tokens: sources.slice(own.length).reduce((sum, s) => sum + s.tokens, 0) }];
}

export function ContextMeterMatteBody({ title, sources, limit, free, share, nearly, onCompact, className }: ContextMeterBodyProps) {
  const uid = useId();
  const parts = fold(sources);
  const [picked, setPicked] = useState<number | null>(null);
  const on = picked !== null && picked < parts.length ? picked : null;
  const reach = useRef<HTMLDivElement>(null);
  const of = (tokens: number) => Math.round((tokens / Math.max(1, limit)) * 100);

  /* A finger leaves its part up until it touches somewhere else. */
  useEffect(() => {
    if (on === null) return;
    const away = (e: PointerEvent) => {
      if (!reach.current?.contains(e.target as Node)) setPicked(null);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [on]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape" && on !== null) {
      e.preventDefault();
      return setPicked(null);
    }
    const last = parts.length - 1;
    const forward = on === null ? 0 : Math.min(last, on + 1);
    const back = on === null ? last : Math.max(0, on - 1);
    const to = { ArrowRight: forward, ArrowDown: forward, ArrowLeft: back, ArrowUp: back, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setPicked(to);
  };

  const touch = (i: number) => ({
    onPointerEnter: (e: ReactPointerEvent) => {
      if (e.pointerType !== "touch") setPicked(i);
    },
    onPointerDown: () => setPicked(i),
  });

  return (
    <div role="group" aria-label={title} data-body="matte" data-depth-part="context-meter" className={"group @container w-full max-w-md min-w-0 " + className}>
      <div className="matter-paper grid min-w-0 grid-cols-1 gap-6 rounded-surface p-6 text-fg @min-[24rem]:p-8">
        <p className="flex min-w-0 flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <span className="text-figure-lg text-[length:min(3.5rem,14cqi)]! leading-none! tracking-[-0.04em]! tabular-nums">{on === null ? share : of(parts[on]!.tokens)}%</span>{" "}
          {on !== null ? (
            <span className="min-w-0 pb-1 text-body text-fg-muted [overflow-wrap:anywhere]">{parts[on]!.name}</span>
          ) : nearly ? (
            <span className="inline-flex items-center gap-1.5 pb-1 text-body">
              <WarningIcon size={16} aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
              Nearly full
            </span>
          ) : (
            <span className="pb-1 text-body text-fg-muted">of {short(limit)} tokens</span>
          )}
        </p>

        <div
          ref={reach}
          onPointerLeave={(e) => {
            if (e.pointerType !== "touch" && !e.currentTarget.querySelector(":focus-visible")) setPicked(null);
          }}
          className="-mb-2 grid min-w-0 gap-4 pointer-coarse:-mb-3 pointer-coarse:gap-2"
        >
          <div aria-hidden="true" data-part="bar" className="flex h-6 gap-[3px]">
            {parts.map(
              (part, i) =>
                part.tokens > 0 && (
                  <span
                    key={part.name}
                    style={{ flexGrow: part.tokens }}
                    className={"min-w-1.5 basis-0 rounded-[6px] [-webkit-tap-highlight-color:transparent] forced-colors:bg-[CanvasText] " + HUES[i] + (on === null || on === i ? "" : " opacity-25")}
                    {...touch(i)}
                  />
                ),
            )}
            {free > 0 && <span style={{ flexGrow: free }} onPointerEnter={() => setPicked(null)} className={"basis-0 rounded-[6px] forced-colors:border " + IDLE} />}
          </div>

          <div className="flex min-w-0 items-end justify-between gap-x-1 @min-[24rem]:gap-x-4">
            {parts.length > 0 && (
              <ul
                role="listbox"
                aria-label="What fills it"
                aria-orientation="horizontal"
                tabIndex={0}
                aria-activedescendant={on === null ? undefined : `${uid}-${on}`}
                onKeyDown={onKeyDown}
                onBlur={() => setPicked(null)}
                className="m-0 grid min-w-0 list-none grid-cols-[repeat(2,auto)] justify-start gap-x-3 rounded-control p-0 text-small @min-[24rem]:flex @min-[24rem]:flex-wrap @min-[24rem]:gap-x-5 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus"
              >
                {parts.map((part, i) => (
                  <li
                    key={part.name}
                    id={`${uid}-${i}`}
                    role="option"
                    aria-selected={on === i}
                    className="flex min-h-8 min-w-0 cursor-default items-center gap-2 [-webkit-tap-highlight-color:transparent] pointer-coarse:min-h-11"
                    {...touch(i)}
                  >
                    <span aria-hidden="true" className={"size-2 shrink-0 rounded-[2px] forced-colors:hidden " + HUES[i]} />
                    <span className="min-w-0 break-words">
                      {part.name}
                      <span className="sr-only">, {of(part.tokens)}%</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {onCompact && (
              <span className="ms-auto flex min-h-8 shrink-0 items-center pointer-coarse:min-h-11">
                <Button
                  size="sm"
                  variant="ghost"
                  type="button"
                  onClick={onCompact}
                  className="-me-3 [@media(hover:hover)_and_(pointer:fine)]:not-group-hover:not-group-focus-within:opacity-0"
                >
                  Compact
                </Button>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
