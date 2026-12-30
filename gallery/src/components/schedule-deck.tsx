/**
 * ScheduleDeck: a frameless Device calendar and recurring agent cron scheduler.
 *
 * - 7-column frameless calendar grid: month title with sculpted prev/next micro-keycaps and a compact 
 *   next-run countdown along the top; zero-gap 7-column day cells (`gap-0` so no dead space between cells) where
 *   the chosen day is an ink key and days carrying scheduled agent runs show a tiny recessed lamp (orange for a run
 *   that waits for you or is running, ink for the rest).
 * - Selected day's run list: below a single 1px hairline sits every job scheduled for the chosen date with tabular
 *   24-hour clock times, All Geist job names, explicit mode words (`Auto` / `Ask` / `Paused`), a status mark beside
 *   the word while a run waits or works, and tactile `Run` / `Pause` micro-keycaps with Web Audio detents. A running
 *   job's key stays down with a light at its lower edge, and pressing it again stops the run.
 * - Sound & R4: silent and still at rest. Day selection, month stepping, and Run/Pause toggles respond strictly to
 *   a hand and announce politely in a live status region.
 */
import { useId, useState } from "react";
import { useSound } from "@/motion/sound";
import { ChevronLeftIcon, ChevronRightIcon, StatusIcon, WarningIcon } from "./icons";

export type ScheduledJobMode = "auto" | "ask" | "paused" | "running";

export type ScheduledAgentJob = {
  /** Stable job identifier. */
  id: string;
  /** Day of month (1-31) inside the displayed month. */
  day: number;
  /** 24-hour clock time (e.g. "08:00"). */
  time: string;
  /** Human-readable job name in All Geist. */
  name: string;
  /** Monospace schedule cadence (e.g. "Daily · 08:00"). */
  cadence: string;
  /** Current execution or approval mode. */
  mode: ScheduledJobMode;
};

export type ScheduleDeckProps = {
  /** Initial year shown in the calendar. Defaults to 2026. */
  year?: number;
  /** Initial 0-based month (0 = January, 11 = December). Defaults to 11 (December). */
  month?: number;
  /** Initial selected day of month. Defaults to 3. */
  defaultDay?: number;
  /** Today's day of month for quiet outline reference. Defaults to 3. */
  today?: number;
  /** Scheduled agent runs mapped to days of the month. */
  jobs?: ScheduledAgentJob[];
  /** Next-run countdown printed on the readout. Defaults to "NEXT · 02H 14M". */
  countdown?: string;
  /** Called when the operator runs or pauses a scheduled job. */
  onJobsChange?: (jobs: ScheduledAgentJob[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_SCHEDULED_JOBS: ScheduledAgentJob[] = [
  { id: "j1", day: 3, time: "08:00", name: "Nightly token audit", cadence: "Daily · 08:00", mode: "auto" },
  { id: "j2", day: 3, time: "14:30", name: "PR review sweep", cadence: "Weekdays · 14:30", mode: "ask" },
  { id: "j3", day: 5, time: "09:00", name: "Dependency bump check", cadence: "Fri · 09:00", mode: "ask" },
  { id: "j4", day: 8, time: "06:00", name: "Contrast & reflow sweep", cadence: "Mon · 06:00", mode: "auto" },
  { id: "j5", day: 12, time: "17:00", name: "Weekly changelog draft", cadence: "Fri · 17:00", mode: "ask" },
  { id: "j6", day: 15, time: "08:00", name: "Registry lock verify", cadence: "Biweekly · 08:00", mode: "auto" },
  { id: "j7", day: 19, time: "11:00", name: "Dead code cleanup", cadence: "Fri · 11:00", mode: "paused" },
];

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const MODE_WORD: Record<ScheduledJobMode, string> = {
  auto: "Auto",
  ask: "Ask",
  paused: "Paused",
  running: "Running",
};

const MICRO_KEY =
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-[calc(var(--radius-control)-4px)] " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "matter-press " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:translate-y-(--press-sink) " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border";

function JobLamp({ mode, selected = false }: { mode: ScheduledJobMode; selected?: boolean }) {
  const tone = mode === "ask" || mode === "running"
      ? "bg-accent"
      : selected
        ? "bg-canvas"
        : mode === "auto"
          ? "bg-lamp-on"
          : "bg-lamp-off";
  return (
    <span
      aria-hidden="true"
      data-part="light"
      className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + tone}
    />
  );
}

/** Frameless Device 7-column calendar and recurring agent cron scheduler, the chosen day an ink key. */
export function ScheduleDeck({
  year: initialYear = 2026,
  month: initialMonth = 11,
  defaultDay = 3,
  today = 3,
  jobs: initialJobs = DEFAULT_SCHEDULED_JOBS,
  countdown = "NEXT · 02H 14M",
  onJobsChange,
  className = "",
}: ScheduleDeckProps) {
  const uid = useId();
  const { play } = useSound();

  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [selectedDay, setSelectedDay] = useState(defaultDay);
  const [jobs, setJobs] = useState<ScheduledAgentJob[]>(initialJobs);
  const [live, setLive] = useState("");

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  /* Monday-first offset: JS getDay() is 0=Sun..6=Sat -> (d + 6) % 7 makes 0=Mon..6=Sun. */
  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const clampedSelected = Math.min(daysInMonth, Math.max(1, selectedDay));
  const dayJobs = jobs.filter((j) => j.day === clampedSelected);
  const monthName = MONTHS[month] ?? "December";
  const hasRunning = jobs.some((j) => j.mode === "running");

  function stepMonth(delta: -1 | 1) {
    play("notch");
    let nextMonth = month + delta;
    let nextYear = year;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    const maxDay = new Date(nextYear, nextMonth + 1, 0).getDate();
    setMonth(nextMonth);
    setYear(nextYear);
    setSelectedDay((d) => Math.min(maxDay, d));
    setLive(`${MONTHS[nextMonth]} ${nextYear}.`);
  }

  function pickDay(day: number) {
    setSelectedDay(day);
    play("notch");
    const count = jobs.filter((j) => j.day === day).length;
    setLive(`${monthName} ${day}: ${count} scheduled ${count === 1 ? "job" : "jobs"}.`);
  }

  function triggerJob(job: ScheduledAgentJob) {
    play("key-down");
    const nextMode: ScheduledJobMode = job.mode === "running" ? "auto" : "running";
    const next = jobs.map((j) => (j.id === job.id ? { ...j, mode: nextMode } : j));
    setJobs(next);
    onJobsChange?.(next);
    setLive(nextMode === "running" ? `Started ${job.name}.` : `Stopped ${job.name}.`);
  }

  function togglePauseJob(job: ScheduledAgentJob) {
    play("switch");
    const nextMode: ScheduledJobMode = job.mode === "paused" ? "ask" : "paused";
    const next = jobs.map((j) => (j.id === job.id ? { ...j, mode: nextMode } : j));
    setJobs(next);
    onJobsChange?.(next);
    setLive(nextMode === "paused" ? `Paused ${job.name}.` : `Resumed ${job.name}.`);
  }

  const cells: (number | null)[] = [
    ...Array.from({ length: firstOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div data-body="device" className={"grid w-full max-w-md min-w-0 gap-3 text-fg " + className}>
      {/* Top hairline bar: month heading, step keycaps, and countdown */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <span id={`${uid}-title`} className="text-small font-title text-fg">
            {monthName} {year}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-part="key"
              aria-label="Previous month"
              onClick={() => stepMonth(-1)}
              className={MICRO_KEY + " w-7 px-0"}
            >
              <ChevronLeftIcon size={14} />
            </button>
            <button
              type="button"
              data-part="key"
              aria-label="Next month"
              onClick={() => stepMonth(1)}
              className={MICRO_KEY + " w-7 px-0"}
            >
              <ChevronRightIcon size={14} />
            </button>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-2 text-caption tabular-nums text-fg">
          <span
            aria-hidden="true"
            data-part="light"
            className={
              "inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " +
              "bg-accent"
            }
          />
          <span>{hasRunning ? "Running" : countdown}</span>
        </span>
      </div>

      {/* 7-column frameless calendar grid (gap-0 for zero dead space between cells) */}
      <div role="region" aria-labelledby={`${uid}-title`} className="grid min-w-0 gap-1">
        <div aria-hidden="true" className="grid grid-cols-7 text-center text-caption text-fg-subtle">
          {WEEKDAYS.map((wd) => (
            <span key={wd} className="py-1">
              {wd}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0">
          {cells.map((day, idx) => {
            if (day === null) {
              return <span key={`pad-${idx}`} aria-hidden="true" className="h-9 pointer-coarse:h-11" />;
            }
            const selected = day === clampedSelected;
            const isToday = day === today && month === initialMonth && year === initialYear;
            const jobsOnDay = jobs.filter((j) => j.day === day);
            const dayMode: ScheduledJobMode | null = jobsOnDay.some((j) => j.mode === "running")
              ? "running"
              : jobsOnDay.some((j) => j.mode === "ask")
                ? "ask"
                : jobsOnDay.some((j) => j.mode === "auto")
                  ? "auto"
                  : jobsOnDay.length > 0
                    ? "paused"
                    : null;

            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected}
                aria-label={`${monthName} ${day}${jobsOnDay.length > 0 ? `, ${jobsOnDay.length} scheduled` : ""}`}
                onClick={() => pickDay(day)}
                className={
                  "matter-target relative flex h-9 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[calc(var(--radius-control)-2px)] text-caption tabular-nums select-none pointer-coarse:h-11 " +
                  "matter-press focus-visible:outline-(length:--focus-width) " +
                  (selected
                    ? "bg-fg font-title text-canvas shadow-(--key-lift) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]"
                    : isToday
                      ? "bg-surface-2 font-title text-fg focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus hover:bg-surface-3"
                      : "text-fg focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus hover:bg-surface-2")
                }
              >
                <span className="leading-none">{day}</span>
                {dayMode ? (
                  <JobLamp mode={dayMode} selected={selected} />
                ) : (
                  <span aria-hidden="true" className="inline-block size-1.5 opacity-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected day's scheduled agent runs */}
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 border-t border-line pt-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-caption font-title text-fg">
            {monthName.slice(0, 3)} {clampedSelected}
          </span>
          <span className="text-caption tabular-nums text-fg-subtle">
            {dayJobs.length} {dayJobs.length === 1 ? "job" : "jobs"}
          </span>
        </div>

        {dayJobs.length === 0 ? (
          <p className="py-2 text-caption text-fg-subtle">No agent runs scheduled for this day.</p>
        ) : (
          <div role="list" aria-label={`Scheduled runs for ${monthName} ${clampedSelected}`} className="divide-y divide-line">
            {dayJobs.map((job) => (
              <div
                key={job.id}
                role="listitem"
                className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 grow basis-56 items-center gap-2">
                  <span className="shrink-0 font-mono text-caption tabular-nums text-fg-subtle">{job.time}</span>
                  <span className="min-w-0 truncate text-small font-title text-fg">{job.name}</span>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5 max-w-full">
                  <span className="inline-flex items-center gap-1.5 pe-1 text-caption text-fg-muted">
                    {job.mode === "ask" && <WarningIcon size={14} className="shrink-0 text-warning-mark" />}
                    {job.mode === "running" && <StatusIcon size={14} status="running" className="shrink-0 text-now-mark" />}
                    {MODE_WORD[job.mode]}
                  </span>
                  <button
                    type="button"
                    data-part="key"
                    onClick={() => triggerJob(job)}
                    className={
                      "matter-target relative inline-flex h-7 cursor-pointer items-center rounded-[calc(var(--radius-control)-4px)] px-2.5 text-caption font-title text-fg select-none pointer-coarse:h-11 " +
                      "matter-press " +
                      "active:shadow-(--block-press) active:translate-y-(--press-sink) " +
                      "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
                      (job.mode === "running"
                        ? "bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] pb-1 shadow-(--block-press) translate-y-(--press-depth)"
                        : "bg-block shadow-(--key-lift) hover:bg-(--block-hover)")
                    }
                  >
                    {job.mode === "running" ? "Stop" : "Run"}
                    {job.mode === "running" && (
                      <span
                        aria-hidden="true"
                        data-part="light"
                        className="pointer-events-none absolute bottom-1 left-1/2 h-0.75 w-3.5 -translate-x-1/2 rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] forced-colors:bg-[Highlight]"
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    data-part="key"
                    onClick={() => togglePauseJob(job)}
                    className={MICRO_KEY + " px-2"}
                  >
                    {job.mode === "paused" ? "Resume" : "Pause"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
