/**
 * Activity, the Matte body: the day as the heading, then each day's news as plain sentences on one white
 * page, with lines between the rows and no card round them.
 *
 * - The newest day is the one large heading. A quiet "Everything" at its end opens the Menu to show only deploys,
 *   comments or people, and says which. A newest day with nothing of that kind says so under its own name.
 * - A row is one sentence after the face of who did it: the first name in ink, the rest in grey. A comment's words sit under it in quotes. Only a
 *   deploy that failed has a button, See why, which opens the reason where the row stands.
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
const INSET = "px-5 @min-[36rem]:px-8";

/** "No deploys today.", "No comments on 19 Oct." A day's name, as it sits in a sentence. */
const none = (kind: ActivityKind, label: string) =>
  `${NONE[kind]} ${label === "Today" || label === "Yesterday" ? label.toLowerCase() : `on ${label}`}.`;

export function ActivityMatteBody({ days, kind, setKind, more, showEarlier }: ActivityFeed) {
  const [first, ...earlier] = days;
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

  if (!first) return null;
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
    {/* A phone keeps the rows' width: the frame round the page is already a margin. */}
    <div className="px-1 py-4 @min-[40rem]:p-8">
    <div ref={root} onKeyDown={walk} className="@container mx-auto grid w-full max-w-[46rem] min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6">
      <p role="status" className="sr-only">
        {said}
      </p>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-2 pt-2 pb-2 @min-[36rem]:px-8 @min-[36rem]:pt-6">
        <Heading level={1} className="min-w-0 text-figure-lg text-[length:min(2.5rem,16cqi)]! leading-[1.05]! tracking-[-0.04em]! text-fg [overflow-wrap:anywhere] @min-[36rem]:text-[length:3.5rem]!">
          {first.label}
        </Heading>
        <Menu
          trigger={
            <Button variant="ghost" data-filter="" aria-label={`Show: ${chosen}`} className="-me-2 ms-auto @max-[14rem]:px-2 @min-[36rem]:-me-4">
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

      {first.events.length ? (
        <Rows day={first} stop={stop} onWalk={setWalked} />
      ) : (
        <p className="px-2 text-body text-fg-muted @min-[36rem]:px-8">{nothing ? `${NONE[kind]} in these days.` : none(kind, first.label)}</p>
      )}
      {!nothing && earlier.map((d) => <Day key={d.label} day={d} kind={kind} stop={stop} onWalk={setWalked} />)}

      {more && (
        <Button variant="ghost" className="justify-self-start @min-[36rem]:ms-4" onClick={earlierDay}>
          Show earlier
        </Button>
      )}
    </div>
    </div>
    </div>
  );
}

type Walk = { stop: string | undefined; onWalk: (id: string) => void };

/** A day after the newest: its name, small, over its rows. */
function Day({ day, kind, ...walk }: { day: ActivityDay; kind: ActivityKind } & Walk) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Heading level={2} id={id} data-day={day.label} tabIndex={-1} className="mt-6 justify-self-start rounded-control px-2 text-h3 text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-focus @min-[36rem]:px-8">
        {day.label}
      </Heading>
      {day.events.length ? <Rows day={day} {...walk} /> : <p className="px-2 text-body text-fg-muted @min-[36rem]:px-8">{none(kind, day.label)}</p>}
    </section>
  );
}

function Rows({ day, stop, onWalk }: { day: ActivityDay } & Walk) {
  return (
    <ul aria-label={day.label} className="min-w-0 divide-y divide-line">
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
        "group/row flex flex-wrap items-center gap-x-4 " +
        "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
        (why ? "py-3 " : "py-5 ") +
        INSET
      }
    >
      <Avatar name={event.who} size="md" aria-hidden className={"self-start " + (why ? "mt-1.5" : "-my-1.5")} />
      {/* The sentence and its time. With no button the time sits level with the first line; with one they share a middle,
          and where the row is narrow the time goes under the sentence, so the button keeps its place. Its padding makes one line as tall as the button, so the face is level
          with the first line however many there are. */}
      <div className={"flex min-w-0 flex-[1_1_8rem] flex-wrap justify-between gap-x-5 " + (why ? "items-center py-3" : "items-start")}>
        <div className={"grid min-w-0 gap-2 " + (why ? "flex-[1_1_15rem]" : "flex-[1_1_8rem]")}>
          <p id={id + "-said"} className="text-body text-fg-muted [overflow-wrap:anywhere]">
            <span className="font-title text-fg">{event.who.split(" ")[0]}</span> {event.plain}
          </p>
          {event.kind === "comment" && event.detail && <p className="max-w-[52ch] text-body text-fg [overflow-wrap:anywhere]">“<bdi>{event.detail}</bdi>”</p>}
        </div>
        <time dateTime={`${date}T${event.time}`} className="text-small leading-5 tabular-nums text-fg-subtle opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100">
          {event.time}
        </time>
      </div>
      {why && (
        <>
          <Button
            /* Too narrow to stand beside the sentence, it lines up under it, so the two still read as one. */
            className="ms-auto @min-[12rem]:@max-[20rem]:-mt-1 @min-[12rem]:@max-[20rem]:mb-2 @min-[12rem]:@max-[20rem]:ms-12"
            aria-expanded={open}
            aria-controls={open ? id : undefined}
            /* Each failed deploy has its own See why: the sentence says which. */
            aria-describedby={id + "-said"}
            /* A held Enter repeats the press, which would open and shut it over and over. */
            onKeyDown={(e) => e.repeat && e.key === "Enter" && e.preventDefault()}
            onClick={() => setOpen(!open)}
          >
            See why
          </Button>
          {open && (
            <div id={id} className="order-last grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-3 pt-3 pb-2">
              <p className="text-body text-fg [overflow-wrap:anywhere]">{why.reason}</p>
              <p dir="ltr" className="rounded-well bg-surface-2 px-4 py-3 text-start font-mono text-caption font-normal text-fg [overflow-wrap:anywhere] forced-colors:border">
                {why.log}
              </p>
            </div>
          )}
        </>
      )}
    </li>
  );
}
