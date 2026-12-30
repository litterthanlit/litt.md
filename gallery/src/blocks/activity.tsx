/**
 * Activity: what happened in the studio, newest first. A block: a piece for your own page, built from the Matter
 * UI parts, to copy and make your own. Swap the sample events at the top for your feed, and `earlier` for your next page; the layout and the
 * words stay.
 *
 * A title, a filter by kind, then the events grouped by day. Each event is one sentence: who, in the foreground, did
 * what, in the grey, to which thing, in the foreground again, with the time in tabular figures at the end. A deploy says how
 * it ended in a tag, in words. Show earlier adds the next day below without moving what you were reading, and a kind
 * with nothing in it says so. Nothing in the view is accent filled, and nothing moves on its own. Render it inside
 * your app's shell (the dashboard block's AppShell, for one).
 *
 * Matte draws it another way from the same feed (worlds/matte/activity.tsx): a quiet menu for the filter, plain
 * sentences on a white page with no lines between them, and the time on the row in hand. Rack
 * (worlds/rack/activity.tsx) stands the day up as a wall of tiles by the hour, over the same list.
 */
import { useId, useState } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Segmented } from "@/components/segmented";
import { Empty } from "@/components/states";
import { Tag, type TagStatus } from "@/components/tag";
import { Heading } from "@/components/framed";
import { byWorld, useMaterial } from "@/motion";
import { ActivityMatteBody } from "@/worlds/matte/activity";
import { ActivityRackBody } from "@/worlds/rack/activity";

/* ----------------------------------------------------------------- data */

type Kind = "deploy" | "comment" | "people";
export type ActivityKind = "all" | Kind;
export type ActivityEvent = {
  id: string;
  kind: Kind;
  who: string;
  /** What they did, in the grey: "deployed", "commented on". */
  did: string;
  /** What they did it to, in the foreground. */
  what: string;
  /** The same news as the rest of one plain sentence after a first name, as Matte says it: "put Halo site live". */
  plain: string;
  /** Why a deploy failed, in a sentence, and the line of its log that shows it. Matte shows the reason, and the line under See log. */
  why?: { reason: string; log: string };
  /** More about it, on a second line: a comment's words, a branch. */
  detail?: string;
  /** How a deploy ended, as a tag. */
  outcome?: { status: TagStatus; label: string };
  time: string;
};
export type ActivityDay = {
  label: string;
  /** The day itself, "2026-10-21", so each time can be read by a machine. */
  date: string;
  events: ActivityEvent[];
};

/** The feed, a day at a time. Load yours; the newest day comes first. */
const DAYS: ActivityDay[] = [
  {
    label: "Today",
    date: "2026-10-21",
    events: [
      { id: "1", kind: "deploy", who: "Ines Ortega", did: "deployed", what: "Halo site", plain: "put Halo site live", detail: "main · 7be04d1", outcome: { status: "success", label: "Live" }, time: "14:02" },
      { id: "2", kind: "comment", who: "Tomás Vega", did: "commented on", what: "Northwind rebrand", plain: "commented on Northwind rebrand", detail: "The new wordmark reads well small. Can we try it on the invoice?", time: "11:47" },
      { id: "3", kind: "deploy", who: "Rui Santos", did: "deployed", what: "Lumen docs", plain: "couldn't put Lumen docs live", why: { reason: "The image host didn't answer.", log: "install.png timed out after 10s" }, detail: "fix/search · 2c91fd9", outcome: { status: "danger", label: "Failed" }, time: "10:15" },
    ],
  },
  {
    label: "Yesterday",
    date: "2026-10-20",
    events: [
      { id: "4", kind: "people", who: "Ines Ortega", did: "invited", what: "ada@marlowlabs.com", plain: "invited Ada as an editor", detail: "As an editor", time: "17:30" },
      { id: "5", kind: "deploy", who: "Maya Lind", did: "deployed a preview of", what: "Atlas portfolio", plain: "shared a preview of Atlas portfolio", detail: "redesign/grid · 4f02a1c", outcome: { status: "neutral", label: "Preview" }, time: "15:08" },
      { id: "6", kind: "comment", who: "Maya Lind", did: "replied on", what: "Atlas portfolio", plain: "replied on Atlas portfolio", detail: "Moved the captions under the pictures, as asked.", time: "09:22" },
    ],
  },
];

/** The next day back, for Show earlier. A real feed fetches it. */
const EARLIER: ActivityDay = {
  label: "19 Oct",
  date: "2026-10-19",
  events: [
    { id: "7", kind: "people", who: "Rui Santos", did: "changed the role of", what: "Tomás Vega", plain: "made Tomás a viewer", detail: "From editor to viewer", time: "16:40" },
    { id: "8", kind: "deploy", who: "Rui Santos", did: "deployed", what: "Northwind rebrand", plain: "put Northwind rebrand live", detail: "main · e23f792", outcome: { status: "success", label: "Live" }, time: "12:05" },
  ],
};

const KINDS: { value: ActivityKind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "deploy", label: "Deploys" },
  { value: "comment", label: "Comments" },
  { value: "people", label: "People" },
];
const NONE: Record<string, string> = {
  deploy: "No deploys in these days.",
  comment: "No comments in these days.",
  people: "Nobody joined, left or changed role in these days.",
};

/* ----------------------------------------------------------------- the feed */

function EventRow({ event }: { event: ActivityEvent }) {
  return (
    <li className="flex gap-3 border-t border-line py-4 first:border-t-0">
      <Avatar name={event.who} size="sm" aria-hidden />
      <div className="grid min-w-0 flex-1 gap-1 [overflow-wrap:anywhere]">
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <span className="text-body text-fg-muted">
            <span className="text-fg">{event.who}</span> {event.did} <span className="text-fg">{event.what}</span>
          </span>
          <span className="text-caption tabular-nums font-normal text-fg-subtle">{event.time}</span>
        </p>
        {(event.detail || event.outcome) && (
          <p className="flex flex-wrap items-center gap-3">
            {event.outcome && <Tag status={event.outcome.status}>{event.outcome.label}</Tag>}
            {/* A deploy's detail is a branch and a commit, code identifiers, so it is set in the mono. */}
            {event.detail && <span className={"min-w-0 text-fg-subtle " + (event.kind === "deploy" ? "font-mono text-caption font-normal" : "text-small")}>{event.detail}</span>}
          </p>
        )}
      </div>
    </li>
  );
}

function DayGroup({ day }: { day: ActivityDay }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid gap-2">
      <Heading level={2} id={id} className="text-caption text-fg-subtle">
        {day.label}
      </Heading>
      <ul>
        {day.events.map((e) => (
          <EventRow key={e.id} event={e} />
        ))}
      </ul>
    </section>
  );
}

/** What a world's body draws from: the days with the chosen kind's events, and the two things a hand can do. */
export type ActivityFeed = {
  /** Every day loaded, newest first, each with only the chosen kind's events. A day can be left with none. */
  days: ActivityDay[];
  kind: ActivityKind;
  setKind: (kind: ActivityKind) => void;
  /** Whether there is an earlier day still to show. */
  more: boolean;
  /** Adds the day before, and hands it back as the chosen kind shows it. */
  showEarlier: () => ActivityDay;
};

const only = (day: ActivityDay, kind: ActivityKind) => ({ ...day, events: day.events.filter((e) => kind === "all" || e.kind === kind) });

export function Activity() {
  const [kind, setKind] = useState<ActivityKind>("all");
  const [days, setDays] = useState(DAYS);
  const Body = byWorld(useMaterial(), { press: PressActivity, matte: ActivityMatteBody, rack: ActivityRackBody });
  return (
    <Body
      days={days.map((d) => only(d, kind))}
      kind={kind}
      setKind={setKind}
      more={!days.includes(EARLIER)}
      showEarlier={() => {
        setDays([...days, EARLIER]);
        return only(EARLIER, kind);
      }}
    />
  );
}

function PressActivity({ days, kind, setKind, more, showEarlier }: ActivityFeed) {
  const shown = days.filter((d) => d.events.length);
  return (
    <div className="@container grid w-full max-w-3xl grid-cols-1 gap-8">
      <header className="grid gap-1">
        <Heading level={1} className="text-h1 text-fg in-[[data-material=device]]:text-figure in-[[data-material=device]]:leading-tight">Activity</Heading>
        <p className="text-body text-fg-muted">Deploys, comments and people across the studio, newest first.</p>
      </header>

      <Segmented label="Show" value={kind} onValueChange={(v) => setKind(v as ActivityKind)} options={KINDS} />

      {shown.length ? (
        <div className="grid gap-8">
          {shown.map((d) => (
            <DayGroup key={d.label} day={d} />
          ))}
        </div>
      ) : (
        <Empty title={NONE[kind]} action={<Button size="sm" onClick={() => setKind("all")}>Show everything</Button>}>
          {more ? "Show earlier to look further back." : "That is everything in the feed."}
        </Empty>
      )}

      {more && (
        <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => showEarlier()}>
          Show earlier
        </Button>
      )}
    </div>
  );
}
