/**
 * ScheduleDeck: a frameless Device calendar and recurring agent cron scheduler.
 *
 * - 7-column frameless calendar grid: month title with sculpted prev/next micro-keycaps and a compact smoked-LCD
 *   next-run countdown along the top; zero-gap 7-column day cells (`gap-0` so no dead space between cells) where
 *   the selected day fills in Device's cobalt screen-blue (`bg-select text-select-ink`) and days carrying scheduled
 *   agent runs show a tiny recessed lamp (orange strictly for gated/approval jobs, monochrome for automated runs).
 * - Selected day's run list: below a single 1px hairline sits every job scheduled for the chosen date with tabular
 *   24-hour clock times, All Geist job names, explicit mode words (`Auto` / `Ask` / `Paused`), and tactile `Run` /
 *   `Pause` micro-keycaps with Web Audio detents.
 * - Sound & R4: silent and still at rest. Day selection, month stepping, and Run/Pause toggles respond strictly to
 *   a hand and announce politely in a live status region.
 */
import { useId, useState } from "react";
import { useSound } from "@/motion/sound";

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
  /** Next-run countdown printed on the smoked-LCD readout. Defaults to "NEXT · 02H 14M". */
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
  "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
  "matter-press " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:translate-y-(--press-sink) " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border";

function JobLamp({ mode, selected = false }: { mode: ScheduledJobMode; selected?: boolean }) {
  const tone = selected
    ? "bg-select-ink"
    : mode === "ask"
      ? "bg-accent"
      : mode === "running"
        ? "bg-signal"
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

/** Frameless Device 7-column calendar and recurring agent cron scheduler with cobalt active day and smoked-LCD countdown. */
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
      {/* Top hairline bar: month heading, step keycaps, and smoked-LCD countdown */}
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
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
                <path d="M10 3.5 5.5 8 10 12.5" />
              </svg>
            </button>
            <button
              type="button"
              data-part="key"
              aria-label="Next month"
              onClick={() => stepMonth(1)}
              className={MICRO_KEY + " w-7 px-0"}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </button>
          </div>
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <span
            aria-hidden="true"
            data-part="light"
            className={
              "inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " +
              (hasRunning ? "bg-signal" : "bg-accent")
            }
          />
          <span>{hasRunning ? "RUNNING" : countdown}</span>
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
                  "matter-target relative flex h-9 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-control in-[[data-material=device]]:rounded-key text-caption tabular-nums select-none pointer-coarse:h-11 " +
                  "matter-press focus-visible:outline-(length:--focus-width) " +
                  (selected
                    ? "bg-select font-title text-select-ink focus-visible:-outline-offset-[calc(var(--focus-width)+2px)] focus-visible:outline-current forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]"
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
      <div className="grid min-w-0 gap-2 border-t border-line pt-2.5">
        <div className="flex items-baseline justify-between gap-2">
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
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <JobLamp mode={job.mode} />
                  <span className="shrink-0 font-mono text-caption tabular-nums text-fg-subtle">{job.time}</span>
                  <span className="min-w-0 truncate text-small font-title text-fg">{job.name}</span>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="text-caption text-fg-subtle">{MODE_WORD[job.mode]}</span>
                  <button
                    type="button"
                    data-part="key"
                    onClick={() => triggerJob(job)}
                    className={
                      "matter-target relative inline-flex h-7 cursor-pointer items-center rounded-control in-[[data-material=device]]:rounded-key px-2.5 text-caption font-title shadow-(--key-lift) select-none pointer-coarse:h-11 " +
                      "matter-press " +
                      "active:shadow-(--block-press) active:translate-y-(--press-sink) " +
                      "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus forced-colors:border " +
                      (job.mode === "running" ? "bg-fg text-canvas" : "bg-block text-fg hover:bg-(--block-hover)")
                    }
                  >
                    {job.mode === "running" ? "Stop" : "Run"}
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
