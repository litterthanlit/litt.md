/**
 * Activity, the Rack body: the day is a wall you can press. Each thing that happened is a tile standing on its hour, in the
 * hue of its kind, and the list under the wall is the same things in words.
 *
 * - Press an hour and the list keeps only that hour; press it again for them all. The kinds are keys with their tile, one
 *   at a time. The sentence under the title counts what is shown, in words, and is read out when it changes.
 * - The wall holds every day in the list, so Show earlier adds tiles to it. It is one Tab stop: ← → walk the hours, Home
 *   and End go to the ends, Enter or Space presses.
 *   In a very narrow box the hours stand in two rows of six, so each is still wide enough for a finger.
 * - A row is one sentence with the time at its end, and a deploy says how it ended in a tag, in words.
 * - Nothing animates. The feed is blocks/activity.tsx's.
 */
import { useRef, useState, type KeyboardEvent } from "react";
import type { ActivityEvent, ActivityFeed, ActivityKind } from "@/blocks/activity";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { Empty } from "@/components/states";
import { Tag } from "@/components/tag";
import { Tile, type TileHue } from "@/motion/tiles";
import { inWords, sentence } from "@/motion/words";

const KINDS: { kind: Exclude<ActivityKind, "all">; label: string; hue: TileHue }[] = [
  { kind: "deploy", label: "Deploys", hue: "blue" },
  { kind: "comment", label: "Comments", hue: "pink" },
  { kind: "people", label: "People", hue: "orange" },
];
const hueOf = (kind: string): TileHue => KINDS.find((k) => k.kind === kind)?.hue ?? "blue";
/** The working day, by the hour. Anything outside it stands on the nearest end. */
const FIRST = 8, LAST = 19; // twelve hours, as the wall's columns below
const HOURS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
const hourOf = (e: ActivityEvent) => Math.min(LAST, Math.max(FIRST, parseInt(e.time, 10)));
const clock = (h: number) => `${String(h).padStart(2, "0")}:00`;
const things = (n: number) => `${n === 0 ? "Nothing" : sentence(inWords(n))}${n === 0 ? "" : n === 1 ? " thing" : " things"}`;

const FOCUS = "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

export function ActivityRackBody({ days, kind, setKind, more, showEarlier }: ActivityFeed) {
  const [hour, setHour] = useState<number | null>(null);
  const [stop, setStop] = useState(0);
  const wall = useRef<HTMLDivElement>(null);
  const all = days.flatMap((d) => d.events);
  const at = (h: number) => all.filter((e) => hourOf(e) === h);
  const shown = days.map((d) => ({ ...d, events: d.events.filter((e) => hour === null || hourOf(e) === hour) })).filter((d) => d.events.length);
  const count = shown.reduce((n, d) => n + d.events.length, 0);
  const tall = Math.max(3, ...HOURS.map((h) => at(h).length));

  const walk = (e: KeyboardEvent) => {
    const to = { ArrowRight: stop + 1, ArrowLeft: stop - 1, Home: 0, End: HOURS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = Math.min(HOURS.length - 1, Math.max(0, to));
    setStop(next);
    wall.current?.querySelectorAll("button")[next]?.focus();
  };

  return (
    <div data-body="rack" className="@container grid w-full max-w-3xl grid-cols-1 gap-8">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="grid gap-1">
          <Heading level={1} className="text-figure leading-tight text-fg">Activity</Heading>
          <p role="status" className="text-body text-fg-muted">
            {things(count)} {hour === null ? "across the studio, newest first" : `around ${clock(hour)}`}.
          </p>
        </div>
        <div role="group" aria-label="Show only" className="flex flex-wrap gap-1">
          {KINDS.map((k) => {
            const on = kind === k.kind;
            return (
              <button
                key={k.kind}
                type="button"
                aria-pressed={on}
                onClick={() => setKind(on ? "all" : k.kind)}
                className={"matter-target matter-press relative inline-flex h-control-md cursor-pointer items-center gap-2.5 rounded-control px-3 text-small font-title text-fg hover:bg-(--block-hover) forced-colors:border forced-colors:aria-pressed:border-[Highlight] " + (on ? "bg-(--block-hover) underline decoration-2 underline-offset-4 " : "bg-block ") + FOCUS}
              >
                <Tile hue={kind === "all" || on ? k.hue : "ink"} className={"size-4 " + (kind === "all" || on ? "" : "opacity-25")} />
                {k.label}
              </button>
            );
          })}
        </div>
      </header>

      <div ref={wall} role="group" aria-label="By the hour" onKeyDown={walk} className="grid grid-cols-6 gap-y-4 @min-[18rem]:grid-cols-12">
        {HOURS.map((h, i) => {
          const here = at(h), on = hour === h;
          return (
            <button
              key={h}
              type="button"
              aria-pressed={on}
              aria-label={`${clock(h)}, ${things(here.length).toLowerCase()}`}
              tabIndex={i === stop ? 0 : -1}
              onFocus={() => setStop(i)}
              onClick={() => setHour(on ? null : h)}
              className={"group grid cursor-pointer content-end text-small tabular-nums focus-visible:z-1 " + (on ? "font-title text-fg " : "text-fg-muted hover:text-fg ") + FOCUS}
            >
              <span aria-hidden="true" className={"flex flex-col-reverse justify-start " + (on ? "bg-(--block-hover)" : "bg-slot group-hover:bg-(--block-hover)")} style={{ aspectRatio: `1 / ${tall}` }}>
                {here.map((e, j) => (
                  <Tile key={e.id} hue={hour === null || on ? hueOf(e.kind) : "ink"} tone={((i + j) % 3) as 0 | 1 | 2} className={"aspect-square w-full shrink-0 forced-colors:border " + (hour === null || on ? "" : "opacity-25")} />
                ))}
              </span>
              <span aria-hidden="true" className="pt-2 text-center max-[24rem]:text-caption">{h}</span>
            </button>
          );
        })}
      </div>

      {shown.length ? (
        <div className="grid gap-8">
          {shown.map((d) => (
            <section key={d.label} aria-label={d.label} className="grid gap-2">
              <Heading level={2} className="text-small text-fg-muted">{d.label}</Heading>
              <ul className="m-0 list-none p-0">
                {d.events.map((e) => (
                  <li key={e.id} className="flex gap-4 border-t border-line py-4">
                    <Tile hue={hueOf(e.kind)} className="mt-0.5 size-5 shrink-0 forced-colors:border" />
                    <div className="grid min-w-0 flex-1 gap-1.5 [overflow-wrap:anywhere]">
                      <p className="flex items-baseline justify-between gap-4">
                        <span className="text-body text-fg-muted">
                          <span className="font-title text-fg">{e.who}</span> {e.did} <span className="text-fg">{e.what}</span>
                        </span>
                        <time dateTime={`${d.date}T${e.time}`} className="shrink-0 text-small tabular-nums text-fg-muted">{e.time}</time>
                      </p>
                      {(e.detail || e.outcome) && (
                        <p className="flex flex-wrap items-center gap-3">
                          {e.outcome && <Tag status={e.outcome.status}>{e.outcome.label}</Tag>}
                          {e.detail && <span className={"min-w-0 text-fg-muted " + (e.kind === "deploy" ? "font-mono text-caption font-normal" : "text-small")}>{e.detail}</span>}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <Empty
          title={hour === null ? "Nothing of that kind in these days." : `Nothing around ${clock(hour)}.`}
          action={<Button size="sm" onClick={() => { setHour(null); setKind("all"); }}>Show everything</Button>}
        >
          {more ? "Show earlier to look further back." : "That is everything in the feed."}
        </Empty>
      )}

      {more && (
        <Button size="sm" className="justify-self-start" onClick={() => showEarlier()}>
          Show earlier
        </Button>
      )}
    </div>
  );
}
