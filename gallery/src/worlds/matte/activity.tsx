/**
 * Activity, the Matte body: each day's news as plain sentences on one white page, a small day name over each day, with
 * space between the rows and no lines or card round them.
 *
 * - A quiet "Everything" at the title's end opens the Menu to show only deploys, comments or people, and says which. A
 *   newest day with nothing of that kind says so under its own name.
 * - A row is one sentence after the face of who did it: the first name in ink, the rest in grey. A comment's words sit
 *   under it in quotes. A deploy that failed says so with the red cross and why, and See log opens the line of its log.
 * - The time shows when a row is pointed at or holds focus, and always on touch. It is always there for a screen reader,
 *   and its place is always kept, so nothing moves. The rows are one Tab stop: Up, Down, Home and End walk them.
 * - Show earlier adds the day before under the last one. When there is no more, focus moves to the day it added.
 * - Nothing animates. The feed and its filter are the block's (blocks/activity.tsx): replace the data there.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { ActivityDay, ActivityEvent, ActivityFeed, ActivityKind } from "@/blocks/activity";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import { Tag } from "@/components/tag";
import { Menu, MenuItem } from "@/components/menu";

const SHOW: { value: ActivityKind; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "deploy", label: "Deploys" },
  { value: "comment", label: "Comments" },
  { value: "people", label: "People" },
];
/** What to say where there is nothing of a kind, before the day. */
const NONE: Record<ActivityKind, string> = {
  all: "Nothing happened",
  deploy: "No deploys",
  comment: "No comments",
  people: "Nobody joined, left or changed role",
};
const INSET = "px-2 -mx-2 rounded-control";

/** "No deploys today.", "No comments on 19 Oct." A day's name, as it sits in a sentence. */
const none = (kind: ActivityKind, label: string) =>
  `${NONE[kind]} ${label === "Today" || label === "Yesterday" ? label.toLowerCase() : `on ${label}`}.`;

export function ActivityMatteBody({ days, kind, setKind, more, showEarlier }: ActivityFeed) {
  const rows = days.flatMap((d) => d.events);
  /* The one row Tab reaches: the last one walked to, while it is still shown. */
  const [walked, setWalked] = useState("");
  const stop = rows.some((e) => e.id === walked) ? walked : rows[0]?.id;
  const [said, setSaid] = useState("");
  const root = useRef<HTMLDivElement>(null);
  /* The label of a day to focus once it is drawn, after Show earlier has taken its button away. */
  const [land, setLand] = useState<string | null>(null);
  useEffect(() => {
    if (land === null) return;
    const to = root.current?.querySelector<HTMLElement>(`[data-day="${land}"]`) ?? root.current?.querySelector<HTMLElement>("[data-filter]");
    to?.focus({ preventScroll: true });
    setLand(null);
  }, [land]);

  if (!days.length) return null;
  /* With nothing of a kind in any day, one sentence says so: the earlier days do not each repeat it. */
  const nothing = !rows.length;
  const chosen = SHOW.find((s) => s.value === kind)!.label;

  const walk = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !(e.target as HTMLElement).matches("[data-row]")) return;
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-row]")];
    const at = all.indexOf(e.target as HTMLElement);
    const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    all[Math.max(0, Math.min(all.length - 1, to))]!.focus();
  };

  const earlierDay = () => {
    const day = showEarlier();
    setSaid(day.events.length ? `${day.label} added.` : none(kind, day.label));
    /* The one day before is the last of them, so the button is about to go. */
    setLand(day.label);
  };

  return (
    /* The screen's own white, as Projects and Team: on a grey page it is a window inset in the grey. */
    <div data-body="matte" className="@container min-h-full w-full min-w-0 rounded-surface bg-surface-1">
    <div className="px-[min(1.25rem,8cqi)] py-8 @min-[40rem]:px-8 @min-[40rem]:py-14">
    <div ref={root} onKeyDown={walk} className="@container mx-auto grid w-full max-w-[40rem] min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6">
      <p role="status" className="sr-only">
        {said}
      </p>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <Heading level={1} className="min-w-0 text-figure-lg text-[length:var(--matte-title-size)]! leading-[1.1]! text-fg [overflow-wrap:anywhere]">
          Activity
        </Heading>
        <Menu
          trigger={
            <Button variant="ghost" data-filter="" aria-label={`Show: ${chosen}`} className="-me-4 ms-auto @max-[14rem]:-me-2 @max-[14rem]:px-2">
              {chosen}
              <ChevronDownIcon />
            </Button>
          }
        >
          {SHOW.map((s) => (
            <MenuItem
              key={s.value}
              icon={s.value === kind ? <CheckIcon /> : <span />}
              onSelect={() => {
                setKind(s.value);
                setSaid("");
              }}
            >
              {s.label}
              {s.value === kind && <span className="sr-only">, chosen</span>}
            </MenuItem>
          ))}
        </Menu>
      </header>

      {nothing ? <p className="text-body text-fg-muted">{NONE[kind]} in these days.</p> : days.map((d) => <Day key={d.label} day={d} kind={kind} stop={stop} onWalk={setWalked} />)}

      {more && (
        <Button variant="ghost" className="justify-self-start -ms-4" onClick={earlierDay}>
          Show earlier
        </Button>
      )}
    </div>
    </div>
    </div>
  );
}

type Walk = { stop: string | undefined; onWalk: (id: string) => void };

/** A day: its name, small, over its rows. */
function Day({ day, kind, ...walk }: { day: ActivityDay; kind: ActivityKind } & Walk) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
      <Heading level={2} id={id} data-day={day.label} tabIndex={-1} className="justify-self-start rounded-control text-small font-normal text-fg-muted focus-visible:outline-(length:--focus-width) focus-visible:outline-focus">
        {day.label}
      </Heading>
      {day.events.length ? <Rows day={day} {...walk} /> : <p className="text-body text-fg-muted">{none(kind, day.label)}</p>}
    </section>
  );
}

function Rows({ day, stop, onWalk }: { day: ActivityDay } & Walk) {
  return (
    <ul aria-label={day.label} className="grid min-w-0 grid-cols-[minmax(0,1fr)]">
      {day.events.map((e) => (
        <Row key={e.id} event={e} date={day.date} stop={e.id === stop} onWalk={onWalk} />
      ))}
    </ul>
  );
}

function Row({ event, date, stop, onWalk }: { event: ActivityEvent; date: string; stop: boolean; onWalk: Walk["onWalk"] }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const why = event.why;
  return (
    <li
      data-row=""
      tabIndex={stop ? 0 : -1}
      onFocus={() => onWalk(event.id)}
      className={
        "group/row flex items-start gap-x-4 py-2.5 " +
        "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
        INSET
      }
    >
      <Avatar name={event.who} size="sm" aria-hidden />
      {/* Its padding makes one line as tall as the face, so the two share a middle. Where the row is narrow the time goes under. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-5 py-0.5">
        <div className="grid min-w-0 flex-[1_1_8rem] gap-1.5">
          <p id={id + "-said"} className="text-body text-fg-muted [overflow-wrap:anywhere]">
            <span className="font-title text-fg">{event.who.split(" ")[0]}</span> {event.plain}
          </p>
          {event.kind === "comment" && event.detail && <p className="max-w-[52ch] text-body text-fg [overflow-wrap:anywhere]">“<bdi>{event.detail}</bdi>”</p>}
          {why && (
            <div className="flex flex-wrap items-center gap-x-4">
              <Tag status="danger">Failed</Tag>
              <p className="min-w-0 text-body text-fg-muted [overflow-wrap:anywhere]">{why.reason}</p>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={open ? id : undefined}
                /* Each failed deploy has its own log: the sentence says which. */
                aria-describedby={id + "-said"}
                /* A held Enter repeats the press, which would open and shut it over and over. */
                onKeyDown={(e) => e.repeat && e.key === "Enter" && e.preventDefault()}
                onClick={() => setOpen(!open)}
                className="matter-press matter-target relative min-h-7 cursor-pointer rounded-control text-body text-fg underline decoration-line-strong underline-offset-4 [-webkit-tap-highlight-color:transparent] hover:decoration-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
              >
                {open ? "Hide log" : "See log"}
              </button>
            </div>
          )}
          {why && open && (
            <p id={id} dir="ltr" className="rounded-well bg-surface-2 px-4 py-3 text-start font-mono text-caption font-normal text-fg [overflow-wrap:anywhere] forced-colors:border">
              {why.log}
            </p>
          )}
        </div>
        <time dateTime={`${date}T${event.time}`} className="text-small leading-5 tabular-nums text-fg-subtle opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100">
          {event.time}
        </time>
      </div>
    </li>
  );
}
