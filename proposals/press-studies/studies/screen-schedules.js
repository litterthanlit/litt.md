/* Schedules, in Press: a project's recurring agent runs. What runs when (the schedule in words), when it runs next, the
   last two weeks and the next one laid out by day, and each recent run with its result, time and cost; pause, run
   now, edit the schedule, start a new one.
   Depth is tense. What has not happened yet, or has not finished, stands raised: the coming runs are blocks on the
   days ahead (the next one named Next), a run that is going presses under its own work, and a run waiting for you is
   raised in the list until you answer it. What has happened is pressed flat into the card: past runs are printed
   flush on their days and in the list. A paused schedule has nothing raised at all, which is how it reads paused.
   The schedules are a choice (the one you have open), so they sit in a tray with the open one raised out of it; the
   editor's frequency and day are choices too, so trays; the time is typed, so cut in. Agents are their glyphs from
   agent-team, people their names, tools their mono names.
   States: loading (a skeleton), working, running, waiting for you (Update dependencies wants to open a pull request),
   failed (an install that timed out, Retry), done, and empty (a new schedule has no runs yet: run it now to try it).
   A ghost walks them until a hand arrives; after that the person drives: arrows in the tray and along the days,
   R runs now, focus lands on the result. */
(function () {
  const S = ".fs-screen-schedules";
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const PLURAL = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const TODAY = Date.UTC(2026, 11, 2); // Wednesday 2 December 2026
  const NOW0 = 10 * 60 + 48; // 10:48
  const FROM = -6, TO = 7;
  const date = (d) => new Date(TODAY + d * 864e5);
  const dow = (d) => date(d).getUTCDay();
  const dayName = (d) => d === 0 ? "Today" : d === -1 ? "Yesterday" : d === 1 ? "Tomorrow" : `${DAYS[dow(d)]} ${date(d).getUTCDate()} ${MONTHS[date(d).getUTCMonth()]}`;
  const longDay = (d) => `${DAYS[dow(d)]} ${date(d).getUTCDate()} ${MONTHS[date(d).getUTCMonth()]}`;
  const mins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const hm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  const FREQ = [["daily", "Every day"], ["weekdays", "Weekdays"], ["weekly", "Weekly"]];
  const fires = (s, d) => s.freq === "daily" || (s.freq === "weekdays" ? dow(d) >= 1 && dow(d) <= 5 : dow(d) === s.day);
  const words = (s) => (s.freq === "daily" ? "Every day" : s.freq === "weekdays" ? "Weekdays" : PLURAL[s.day]) + " at " + hm(mins(s.time));
  const ROLES = [["plan", "Planner"], ["search", "Researcher"], ["build", "Coder"], ["review", "Reviewer"]];
  const R = (d, t, result, fact, dur, cost) => ({ d, t, result, fact, dur, cost });
  const SCHED0 = [
    { k: "triage", name: "Triage new issues", role: "search", tools: ["github"], what: "Labels new issues in acme/billing-api and routes them to an owner", freq: "weekdays", time: "9:00", paused: false,
      done: ["Labelled 3 issues, 1 sent to Maya", "1m 48s", 0.29],
      runs: [R(0, "9:00", "done", "Labelled 7 issues, 2 sent to Maya", "1m 52s", 0.31), R(-1, "9:00", "done", "Labelled 9 issues", "2m 10s", 0.36), R(-2, "9:00", "done", "Labelled 5 issues", "1m 40s", 0.28),
        R(-5, "9:00", "failed", "<code>github</code> rate limit reached after 40 requests", "0m 12s", 0.02), R(-6, "9:00", "done", "Labelled 8 issues, 1 sent to Ada", "2m 02s", 0.33)] },
    { k: "deps", name: "Update dependencies", role: "build", tools: ["npm", "github"], what: "Bumps patch and minor versions, runs the tests, opens one pull request", freq: "daily", time: "2:00", paused: false,
      done: ["No new updates", "1m 05s", 0.18],
      runs: [R(0, "2:00", "waiting", "Wants to open a pull request: 4 updates, <code>stripe</code> 17.3.0 → 17.4.1", "6m 40s", 0.61),
        R(-1, "2:00", "failed", "<code>npm install</code> timed out after 10m", "10m 02s", 0.44), R(-2, "2:00", "done", "Opened #228, 2 updates", "7m 15s", 0.52),
        R(-3, "2:00", "done", "No new updates", "1m 10s", 0.17), R(-4, "2:00", "done", "No new updates", "1m 02s", 0.16), R(-5, "2:00", "done", "Opened #224, 1 update", "6m 51s", 0.49), R(-6, "2:00", "done", "No new updates", "1m 08s", 0.17)] },
    { k: "review", name: "Review open pull requests", role: "review", tools: ["github"], what: "Reads every open pull request and leaves one review each", freq: "weekdays", time: "14:00", paused: false,
      done: ["Reviewed 2 pull requests", "3m 31s", 0.41],
      runs: [R(-1, "14:00", "done", "Reviewed 3 pull requests, asked for changes on #226", "4m 12s", 0.58), R(-2, "14:00", "done", "Reviewed 1 pull request", "1m 55s", 0.22),
        R(-5, "14:00", "done", "Reviewed 4 pull requests", "5m 03s", 0.71), R(-6, "14:00", "done", "Reviewed 2 pull requests", "2m 47s", 0.39)] },
    { k: "report", name: "Weekly usage report", role: "plan", tools: ["postgres"], what: "Sums last week's usage per plan and posts it to #billing", freq: "weekly", day: 1, time: "8:30", paused: false,
      done: ["Posted to #billing, 1,204 workspaces", "2m 26s", 0.77],
      runs: [R(-2, "8:30", "done", "Posted to #billing, 1,198 workspaces", "2m 31s", 0.84), R(-9, "8:30", "done", "Posted to #billing, 1,176 workspaces", "2m 18s", 0.79)] },
    { k: "previews", name: "Clear stale previews", role: "build", tools: ["vercel"], what: "Removes preview deployments with no commits for 14 days", freq: "weekly", day: 0, time: "23:00", paused: true, pausedBy: "Maya", pausedOn: -5,
      done: ["Removed 6 preview deployments", "0m 48s", 0.12],
      runs: [R(-10, "23:00", "done", "Removed 14 preview deployments", "1m 20s", 0.15), R(-17, "23:00", "done", "Removed 9 preview deployments", "1m 02s", 0.12)] },
  ];
  /* The agents' glyphs, after agent-team and agent-queue, in the neutral ink. */
  const SHAPES = {
    plan: [[0, 1, 14, 2.6], [0, 5.7, 9, 2.6], [0, 10.4, 12, 2.6]],
    search: [[4.5, 4.5, 5, 5]],
    build: [[0, 0.5, 6.2, 3.6], [7.8, 0.5, 6.2, 3.6], [0, 5.2, 2.4, 3.6], [4, 5.2, 6, 3.6], [11.6, 5.2, 2.4, 3.6], [0, 9.9, 6.2, 3.6], [7.8, 9.9, 6.2, 3.6]],
    review: Array.from({ length: 9 }, (_, i) => [(i % 3) * 5.2, Math.floor(i / 3) * 5.2, 3.6, 3.6]),
  };
  const glyph = (role) => `<svg class="gl" viewBox="0 0 20 20" aria-hidden="true"><rect class="fr" x="0.5" y="0.5" width="19" height="19" rx="4"/>`
    + SHAPES[role].map(([x, y, w, h]) => `<rect class="bk" x="${3 + x}" y="${3 + y}" width="${w}" height="${h}" rx="0.6"/>`).join("") + `</svg>`;
  const agentName = (role) => ROLES.find(([r]) => r === role)[1];
  const usd = (n) => "$" + n.toFixed(2);
  const plain = (h) => h.replace(/<[^>]+>/g, "");
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const RESULT = { done: "Done", failed: "Failed", waiting: "Waiting for you", running: "Running" };
  const SETTLE = { duration: 529, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" };
  const GLIDE = { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)", fill: "backwards" };
  let uid = 0;

  FlatPlayer.register({
    slug: "screen-schedules",
    title: "Schedules",
    tagline: "Recurring agent runs: what runs when, what ran, and what it cost.",
    css: `
${S} .sc { width: 100%; max-width: 1168px; min-width: 0; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  font-family: var(--font); color: var(--fg); display: grid; grid-template-rows: auto 1fr }
${S} code { font: 400 12px/18px var(--mono); letter-spacing: -0.02em; overflow-wrap: anywhere }
${S} .gl { flex: none; width: 20px; height: 20px; display: block }
${S} .gl .fr { fill: var(--tray) } ${S} .gl .bk { fill: var(--fg-muted) }
${S} [hidden] { display: none !important }
${S} .sc-head { display: flex; align-items: center; justify-content: space-between; gap: 8px 16px; flex-wrap: wrap; padding: 16px 20px; box-shadow: 0 1px 0 var(--line) }
${S} .sc-title { display: flex; align-items: baseline; gap: 4px 12px; flex-wrap: wrap; min-width: 0 }
${S} .sc-title h3 { margin: 0; font: 500 18px/28px var(--font); letter-spacing: -0.015em }
${S} .sc-where { font-size: 13px; color: var(--fg-muted) }
${S} .sc-fig { margin: 0; font-size: 14px; line-height: 22px; color: var(--fg-muted) }
${S} .sc-fig b { font-weight: 500; color: var(--fg) }
${S} .sc-body { display: grid; grid-template-columns: 320px minmax(0, 1fr); align-items: start; min-width: 0 }
${S} .sc-col { min-width: 0; padding: 20px }
${S} .sc-main { box-shadow: -1px 0 0 var(--line); align-self: stretch; display: grid; align-content: start; gap: 20px }
${S} .sc-label { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 0 8px; font: 600 12px/16px var(--font); color: var(--fg-muted) }
${S} .sc-label.is-row { min-height: 32px }
/* The schedules: a choice, so a tray; the one you have open is raised out of it. */
${S} .sc-list { position: relative; display: grid; gap: 2px; padding: 4px; border-radius: var(--r-surface); background: var(--tray); box-shadow: var(--tray-shade) }
${S} .sc-pick { position: absolute; left: 4px; right: 4px; top: 0; height: 0; border-radius: var(--r-control); background: var(--block); box-shadow: var(--highlight), var(--block-lift);
  transform: translateY(var(--y, 4px)); height: var(--h, 0); transition: transform var(--dur-responsive) var(--ease-responsive), height var(--dur-responsive) var(--ease-responsive) }
${S} .sc-item { position: relative; display: grid; grid-template-columns: 20px minmax(0, 1fr); column-gap: 10px; align-items: start; padding: 10px; border: 0; border-radius: var(--r-control);
  background: none; text-align: left; color: var(--fg); font: inherit; cursor: pointer }
${S} .sc-item:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
${S} .sc-item .gl { margin-top: 1px }
${S} .sc-item b { display: block; font-weight: 500; font-size: 13px; line-height: 20px }
${S} .sc-item small { display: block; font-size: 12px; line-height: 16px; color: var(--fg-muted) }
${S} .sc-item small em { font-style: normal; color: var(--fg) }
${S} .sc-item small em[data-s="failed"] { color: var(--danger) } ${S} .sc-item small em[data-s="waiting"] { color: var(--warning) }
/* The open schedule. */
${S} .sc-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px 16px; flex-wrap: wrap }
${S} .sc-name { display: grid; grid-template-columns: 20px minmax(0, 1fr); column-gap: 10px; min-width: 0; flex: 1 1 280px }
${S} .sc-name .gl { margin-top: 2px }
${S} .sc-name h4 { margin: 0; font: 500 14px/24px var(--font) }
${S} .sc-name p { margin: 0; font-size: 13px; line-height: 18px; color: var(--fg-muted) }
${S} .sc-acts { display: flex; gap: 8px; flex-wrap: wrap }
${S} .sc-when { display: flex; align-items: center; justify-content: space-between; gap: 8px 16px; flex-wrap: wrap; padding: 12px 0 0; box-shadow: 0 -1px 0 var(--line) }
${S} .sc-when b { display: block; font-weight: 500; font-size: 14px; line-height: 20px }
${S} .sc-when span { display: block; font-size: 13px; line-height: 18px; color: var(--fg-muted) }
/* The editor: frequency and day are choices (trays); the time is typed (cut in). */
${S} .sc-edit { display: grid; gap: 12px; padding: 12px 0 0; box-shadow: 0 -1px 0 var(--line) }
${S} .sc-erow { display: flex; align-items: flex-end; gap: 12px 16px; flex-wrap: wrap }
${S} .sc-fl { display: grid; gap: 6px; min-width: 0 }
${S} .sc-fl > span { font: 600 12px/16px var(--font); color: var(--fg-muted) }
${S} .sc-seg { position: relative; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); height: 32px; padding: 2px; border-radius: var(--r-control); background: var(--tray); box-shadow: var(--tray-shade) }
${S} .sc-seg .sc-spick { position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / var(--n)); border-radius: calc(var(--r-control) - 2px); background: var(--block);
  box-shadow: var(--highlight), var(--block-lift); transform: translateX(calc(var(--i, 0) * 100%)); transition: transform var(--dur-responsive) var(--ease-responsive) }
${S} .sc-seg button { position: relative; min-width: 0; padding: 0 10px; border: 0; background: none; border-radius: calc(var(--r-control) - 2px); cursor: pointer; font: 500 13px var(--font);
  color: var(--fg-muted); white-space: nowrap; transition: color var(--dur-instant) var(--ease-out) }
${S} .sc-seg button[aria-checked="true"] { color: var(--fg) }
${S} .sc-seg button:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
${S} .sc-seg.is-days button { padding: 0 6px }
${S} .sc-agents.sc-seg { height: 36px } ${S} .sc-agents button { display: flex; align-items: center; justify-content: center; gap: 6px }
${S} .sc-field { display: flex; align-items: center; height: 32px; padding: 0 10px; border-radius: var(--r-control); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control); cursor: text }
${S} .sc-field:focus-within { outline: 2px solid var(--focus); outline-offset: 2px }
${S} .sc-field input { width: 100%; min-width: 0; border: 0; padding: 0; background: none; color: var(--fg); font: 400 14px var(--font); font-variant-numeric: tabular-nums; outline: none }
${S} .sc-field.is-time { width: 84px } ${S} .sc-field.is-name { width: min(100%, 360px) }
${S} .sc-say { font-size: 13px; color: var(--fg-muted) } ${S} .sc-say b { font-weight: 500; color: var(--fg) } ${S} .sc-say[data-s="bad"] { color: var(--danger) }
${S} .sc-efoot { display: flex; align-items: center; justify-content: space-between; gap: 8px 12px; flex-wrap: wrap }
/* The days: tense as depth. Past runs flush with the card, runs to come raised, the next one named. */
${S} .sc-days { display: grid; grid-template-columns: repeat(14, minmax(0, 1fr)); gap: 4px }
${S} .sc-day { display: grid; grid-template-rows: auto 28px 16px; gap: 6px; justify-items: stretch; min-width: 0; text-align: center }
${S} .sc-dn { font-size: 12px; line-height: 16px; color: var(--fg-muted); white-space: nowrap }
${S} .sc-dn b { display: block; font-weight: 400; color: var(--fg) }
${S} .sc-day.is-today .sc-dn, ${S} .sc-day.is-today .sc-dn b { color: var(--fg); font-weight: 600 }
${S} .sc-day.is-today { box-shadow: -1px 0 0 var(--line), 1px 0 0 var(--line) }
${S} .sc-run { position: relative; min-width: 0; height: 28px; padding: 0; border: 0; border-radius: var(--r-control); font: 400 12px var(--font); font-variant-numeric: tabular-nums; cursor: pointer;
  color: var(--fg); background: var(--block); box-shadow: var(--highlight), var(--block-lift);
  transition: transform var(--dur-responsive) var(--ease-responsive), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
${S} .sc-run.is-past { background: var(--surface-2); box-shadow: inset 0 0 0 1px var(--line); color: var(--fg-muted) }
${S} .sc-run.is-past[data-r="failed"] { color: var(--danger) }
${S} .sc-run.is-hot { outline: 2px solid var(--line-strong); outline-offset: 1px }
${S} .sc-run:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px }
${S} .sc-run.is-going { animation: sc-work 1.2s var(--ease-responsive) infinite }
@keyframes sc-work { 0%, 100% { transform: none } 45% { transform: scale(0.94); box-shadow: var(--highlight), var(--block-press) } }
${S} .sc-run.is-in { animation: sc-in var(--dur-responsive) var(--ease-responsive) both }
@keyframes sc-in { from { opacity: 0; transform: translateY(-8px) } }
${S} .sc-dw { font-size: 12px; line-height: 16px; color: var(--fg-muted); white-space: nowrap }
${S} .sc-dw[data-r="failed"] { color: var(--danger) } ${S} .sc-dw[data-r="waiting"] { color: var(--warning) } ${S} .sc-dw[data-r="next"] { color: var(--fg); font-weight: 600 }
${S} .sc-detail { margin: 10px 0 0; min-height: 20px; font-size: 13px; line-height: 20px; color: var(--fg-muted) }
${S} .sc-detail b { font-weight: 500; color: var(--fg) }
${S} .sc-paused { margin: 10px 0 0; font-size: 13px; color: var(--fg-muted) }
/* Recent runs: what has happened lies flat; one waiting for you is raised until answered. */
${S} .sc-runs { list-style: none; margin: 0; padding: 0 }
${S} .sc-r { display: grid; grid-template-columns: 120px minmax(0, 1fr) auto; grid-template-areas: "when fact meta" "when acts acts"; column-gap: 16px; align-items: baseline;
  padding: 10px 0; border-radius: var(--r-control); box-shadow: 0 -1px 0 var(--line); font-size: 13px; line-height: 18px }
${S} .sc-r:first-child { box-shadow: none }
${S} .sc-r.is-open { margin: 4px -12px; padding: 10px 12px; background: var(--block); box-shadow: var(--highlight), var(--block-lift) }
${S} .sc-r.is-open + .sc-r { box-shadow: none }
${S} .sc-rw { grid-area: when; display: grid } ${S} .sc-rw b { font-weight: 500 }
${S} .sc-res { font-size: 12px; line-height: 16px; color: var(--success) }
${S} .sc-res[data-r="failed"] { color: var(--danger) } ${S} .sc-res[data-r="waiting"] { color: var(--warning) } ${S} .sc-res[data-r="running"] { color: var(--fg) }
${S} .sc-rf { grid-area: fact; min-width: 0; color: var(--fg) }
${S} .sc-rm { grid-area: meta; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap; text-align: right }
${S} .sc-ra { grid-area: acts; display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap }
${S} .sc-ra:empty { display: none }
${S} .sc-none { padding: 16px 0; max-width: 48ch } ${S} .sc-none b { display: block; font-weight: 500; font-size: 14px } ${S} .sc-none p { margin: 2px 0 12px; font-size: 13px; color: var(--fg-muted) }
/* Buttons: blocks. One accent fill: Run now, or Approve while a run waits for you, or Save while editing. */
${S} .sc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 32px; padding: 0 12px; border: 0; border-radius: var(--r-control); cursor: pointer;
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font); white-space: nowrap;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
${S} .sc-btn:hover { background: var(--surface-2) }
${S} .sc-btn:active, ${S} .sc-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
${S} .sc-btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
${S} .sc-btn[data-tone="accent"]:hover { background: var(--accent-hover) }
${S} .sc-btn[aria-disabled="true"] { color: var(--fg-muted); cursor: default; transform: none }
${S} .sc-btn:disabled { opacity: 0.5; cursor: default; transform: none }
${S} .sc-btn kbd { font: 400 12px/1 var(--mono); opacity: 0.7 }
${S} .sc-btn.is-small { height: 28px; padding: 0 10px }
/* Loading. */
${S} .sk { display: block; border-radius: var(--r-control); background: var(--surface-2) }
${S} .sk-list { display: grid; gap: 6px } ${S} .sk-list .sk { height: 56px }
${S} .sk-main { display: grid; gap: 16px } ${S} .sk-a { height: 20px; width: 45% } ${S} .sk-b { height: 14px; width: 70% } ${S} .sk-c { height: 76px } ${S} .sk-d { height: 18px }
@media (prefers-reduced-motion: no-preference) { ${S} .sk { animation: sc-breathe 1.6s ease-in-out infinite alternate } }
@keyframes sc-breathe { to { opacity: 0.55 } }
@container (min-width: 960px) { ${S}:not(.is-tile) .sc { min-height: 632px } }
/* Narrower: the tray of schedules above, the open one below; the days are one week around today. */
@container (max-width: 859px) {
  ${S} .sc-body { grid-template-columns: minmax(0, 1fr) }
  ${S} .sc-main { box-shadow: 0 -1px 0 var(--line) }
  ${S} .sc-days { grid-template-columns: repeat(7, minmax(0, 1fr)) }
  ${S} .sc-day.is-far { display: none }
}
@container (max-width: 599px) {
  ${S} .sc-head { padding: 14px 16px } ${S} .sc-col { padding: 16px }
  ${S} .sc-list .sc-item small:first-of-type { display: none } ${S} .sc-item { padding: 8px 10px }
  ${S} .sc-r { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "when meta" "fact fact" "acts acts"; row-gap: 2px }
  ${S} .sc-rw { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap }
  ${S} .sc-acts { width: 100% } ${S} .sc-acts .sc-btn { flex: 1 }
  ${S} .sc-btn kbd { display: none }
  ${S} .sc-seg.is-days button { padding: 0 2px; font-size: 12px }
  ${S} .sc-agents button span { display: none }
}
/* The tile: the heart, one schedule's week around today, Next raised, Run now. */
${S}.is-tile .sc { width: min(100%, 310px); grid-template-rows: auto }
${S}.is-tile .sc-head, ${S}.is-tile .sc-side, ${S}.is-tile .sc-when, ${S}.is-tile .sc-recent, ${S}.is-tile .sc-edit, ${S}.is-tile .sc-acts .sc-btn:not([data-a="run"]), ${S}.is-tile .sc-name p, ${S}.is-tile .sk-list { display: none !important }
${S}.is-tile .sc-main { box-shadow: none; padding: 14px; gap: 12px }
${S}.is-tile .sc-top { flex-wrap: nowrap; align-items: center } ${S}.is-tile .sc-name { flex: 1 1 auto; align-items: center }
${S}.is-tile .sc-name h4 { font-size: 13px; line-height: 18px }
${S}.is-tile .sc-tsub { display: block !important; font-size: 12px; line-height: 16px; color: var(--fg-muted) }
${S}.is-tile .sc-acts kbd, ${S}.is-tile .sc-week > .sc-label { display: none }
${S}.is-tile .sc-acts { width: auto } ${S}.is-tile .sc-acts .sc-btn { flex: none }
${S}.is-tile .sc-detail { margin-top: 8px; font-size: 12px; line-height: 16px }
${S} .sc-tsub { display: none }
@media (forced-colors: active) { ${S} .sc-list, ${S} .sc-seg, ${S} .sc-btn, ${S} .sc-run, ${S} .sc-r.is-open { border: 1px solid CanvasText } ${S} [aria-selected="true"], ${S} [aria-checked="true"] { outline: 2px solid Highlight } }
`,
    mount(host, ctx) {
      const id = "sc" + ++uid, tile = ctx.tile, reduced = ctx.reduced();
      const on = (el, t, f) => el.addEventListener(t, f, { signal: ctx.signal });
      host.innerHTML = `
<section class="sc" aria-labelledby="${id}-h">
  <header class="sc-head">
    <div class="sc-title"><h3 id="${id}-h">Schedules</h3><span class="sc-where">acme / billing-api</span></div>
    <p class="sc-fig"></p>
  </header>
  <div class="sc-body"></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const $ = (s, r = host) => r.querySelector(s);
      const body = $(".sc-body"), fig = $(".sc-fig"), live = $("[role=status]");
      let list, sel, now, editing, draft, ghost = !reduced, timers = [], loaded = false, hot = null, busy = false;
      const later = (ms, fn) => { const t = ctx.after(ms, fn); timers.push(t); return t; };
      const halt = () => { timers.forEach(clearTimeout); timers = []; };
      const say = (t) => { live.textContent = t; };
      const cur = () => list[sel];

      function nextRun(s) {
        if (s.paused) return null;
        for (let d = 0; d <= 14; d++) if (fires(s, d) && (d > 0 || mins(s.time) > now)) return { d, t: s.time };
        return null;
      }
      const until = (n) => { const m = n.d * 1440 + mins(n.t) - now; const h = Math.floor(m / 60), r = m % 60; return h >= 24 ? `in ${Math.floor(h / 24)}d ${h % 24}h` : h ? `in ${h}h ${r}m` : `in ${r}m`; };
      const latest = (s) => s.runs.slice().sort((a, b) => b.d - a.d || mins(b.t) - mins(a.t))[0];
      function state(s) {
        const l = latest(s);
        if (l && l.result === "running") return ["running", "Running now"];
        if (l && l.result === "waiting") return ["waiting", "Waiting for you"];
        if (s.paused) return ["paused", "Paused"];
        if (l && l.result === "failed") return ["failed", "Last run failed"];
        const n = nextRun(s);
        return ["ok", n ? `Next ${n.d === 0 ? "today" : n.d === 1 ? "tomorrow" : DAYS[dow(n.d)]} at ${hm(mins(n.t))}` : ""];
      }

      function skeleton() {
        loaded = false;
        fig.innerHTML = "&nbsp;";
        body.setAttribute("aria-busy", "true");
        body.innerHTML = `<div class="sc-col sc-side" aria-hidden="true"><p class="sc-label is-row">Loading schedules</p><div class="sk-list">${"<i class='sk'></i>".repeat(5)}</div></div>
<div class="sc-col sc-main" aria-hidden="true"><div class="sk-main"><i class="sk sk-a"></i><i class="sk sk-b"></i><i class="sk sk-c"></i><i class="sk sk-d"></i><i class="sk sk-d"></i><i class="sk sk-d"></i></div></div>`;
        say("Loading schedules");
      }

      function build() {
        loaded = true;
        body.removeAttribute("aria-busy");
        body.innerHTML = `
<div class="sc-col sc-side">
  <div class="sc-label is-row"><span id="${id}-ll">${list.length} schedules</span><button type="button" class="sc-btn is-small" data-a="new">New schedule</button></div>
  <div class="sc-list" role="tablist" aria-labelledby="${id}-ll" aria-orientation="vertical"></div>
</div>
<div class="sc-col sc-main" role="tabpanel" id="${id}-p"></div>`;
        paintList(); paintMain(true); paintFig();
        on($(".sc-list", body), "click", (e) => { const b = e.target.closest(".sc-item"); if (b) select(+b.dataset.i); });
        on($(".sc-list", body), "keydown", (e) => {
          const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], n = list.length;
          if (d) { e.preventDefault(); select((sel + d + n) % n, true); }
          else if (e.key === "Home" || e.key === "End") { e.preventDefault(); select(e.key === "Home" ? 0 : n - 1, true); }
        });
        on($("[data-a=new]", body), "click", () => startNew());
        on($(".sc-main", body), "click", (e) => {
          const b = e.target.closest("[data-a]"); if (!b || b.disabled || b.getAttribute("aria-disabled")) return;
          const a = b.dataset.a;
          if (a === "run") runNow(cur(), "Run now");
          else if (a === "pause") togglePause();
          else if (a === "edit") startEdit();
          else if (a === "cancel") cancelEdit();
          else if (a === "save") saveEdit();
          else if (a === "approve" || a === "deny") answer(a);
          else if (a === "retry") retry(b.closest(".sc-r"));
        });

        if (!reduced) {
          const parts = [$(".sc-side", body), ...$(".sc-main", body).children];
          parts.forEach((el, i) => el.animate && el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: i * 40 }, SETTLE)));
        }
        say(`Schedules loaded. ${list.length} schedules.`);
      }
      function paintFig() {
        if (!loaded) return;
        const next = list.map((s) => [s, nextRun(s)]).filter(([, n]) => n).sort((a, b) => (a[1].d * 1440 + mins(a[1].t)) - (b[1].d * 1440 + mins(b[1].t)))[0];
        const week = list.reduce((sum, s) => sum + s.runs.filter((r) => r.d > -7 && r.cost).reduce((a, r) => a + r.cost, 0), 0);
        fig.innerHTML = (next ? `Next run <b>${until(next[1])}</b> · ` : "") + `<b>${usd(week)}</b> in the last 7 days`;
      }
      function paintList() {
        const box = $(".sc-list", body), had = box.contains(document.activeElement);
        $(`#${id}-ll`).textContent = `${list.length} schedules`;
        box.innerHTML = `<span class="sc-pick" aria-hidden="true"></span>` + list.map((s, i) => {
          const [k, w] = state(s);
          return `<button class="sc-item" type="button" role="tab" id="${id}-t${i}" data-i="${i}" aria-controls="${id}-p" aria-selected="${i === sel}" tabindex="${i === sel ? 0 : -1}">${glyph(s.role)}<span><b>${esc(s.name || "New schedule")}</b><small>${words(s)}<span class="sc-tools"> · <code>${s.tools.join("</code>, <code>")}</code></span></small><small><em data-s="${k}">${w}</em></small></span></button>`;
        }).join("");
        placePick();
        if (had) $(`#${id}-t${sel}`).focus({ preventScroll: true });
      }
      function placePick() {
        const box = $(".sc-list", body), it = box.querySelectorAll(".sc-item")[sel], pick = $(".sc-pick", box);
        if (!it) return;
        pick.style.setProperty("--y", it.offsetTop + "px"); pick.style.setProperty("--h", it.offsetHeight + "px");
      }
      function select(i, focus) {
        if (i === sel && !editing) { if (focus) $(`#${id}-t${i}`).focus(); return; }
        sel = i; editing = false; draft = null; hot = null;
        body.querySelectorAll(".sc-item").forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
        placePick();
        if (focus) $(`#${id}-t${i}`).focus();
        paintMain();
        say(`${cur().name}: ${words(cur())}. ${state(cur())[1]}.`);
      }

      /* The open schedule. */
      function paintMain(first) {
        const s = cur(), main = $(".sc-main", body), l = latest(s);
        main.setAttribute("aria-labelledby", `${id}-t${sel}`);
        const waiting = l && l.result === "waiting", running = l && l.result === "running";
        const n = nextRun(s);
        main.innerHTML = `
<div class="sc-top">
  <div class="sc-name">${glyph(s.role)}<div><h4>${esc(s.name || "New schedule")}</h4><p>${agentName(s.role)} · <code>${s.tools.join("</code>, <code>")}</code> · ${esc(s.what)}</p><span class="sc-tsub">${words(s)}</span></div></div>
  <div class="sc-acts" ${s.isDraft ? "hidden" : ""}>
    <button type="button" class="sc-btn" data-a="pause">${s.paused ? "Resume" : "Pause"}</button>
    <button type="button" class="sc-btn" data-a="run" ${waiting || editing || running ? "" : 'data-tone="accent"'} ${running ? 'aria-disabled="true"' : ""} aria-keyshortcuts="R">${running ? "Running…" : "Run now"} <kbd aria-hidden="true">R</kbd></button>
  </div>
</div>
${editing ? editor() : `<div class="sc-when"><div><b>${words(s)}</b><span>${s.paused ? `Paused by ${s.pausedBy}, ${s.pausedOn === 0 ? "today" : longDay(s.pausedOn)}. Resume to run it again.` : n ? `Next run ${n.d === 0 ? "today" : longDay(n.d)} at ${hm(mins(n.t))}, ${until(n)} · Europe/London` : ""}</span></div><button type="button" class="sc-btn" data-a="edit">Edit schedule</button></div>`}
<div class="sc-week">
  <p class="sc-label"><span>Last week and next</span></p>
  <div class="sc-days" role="group" aria-label="Runs by day, last week and next">${days(shown())}</div>
  <p class="sc-detail" aria-live="off"></p>
</div>
<div class="sc-recent">
  <p class="sc-label"><span>Recent runs</span></p>
  ${s.runs.length ? `<ul class="sc-runs">${s.runs.slice().sort((a, b) => b.d - a.d || mins(b.t) - mins(a.t)).slice(0, 5).map(row).join("")}</ul>`
    : `<div class="sc-none"><b>No runs yet</b><p>${n ? `The first is ${n.d === 0 ? "today" : longDay(n.d)} at ${hm(mins(n.t))}. ` : ""}Run it now to see what it does before it runs on its own.</p></div>`}
</div>`;
        wireMain();
        showDetail();
        if (!first && !reduced) [...main.children].forEach((el, i) => el.animate && el.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: i * 30 }, GLIDE)));
      }
      function days(s) {
        const n = nextRun(s);
        let out = "";
        for (let d = FROM; d <= TO; d++) {
          const runs = s.runs.filter((r) => r.d === d);
          const past = d < 0 || (d === 0 && mins(s.time) <= now);
          let blk = "", word = "";
          const r = runs.sort((a, b) => mins(b.t) - mins(a.t))[0];
          if (r) {
            const open = r.result === "waiting" || r.result === "running";
            blk = `<button type="button" class="sc-run ${open ? "" : "is-past"} ${r.result === "running" && !reduced ? "is-going" : ""} ${r.fresh && !reduced ? "is-in" : ""}" data-d="${d}" data-r="${r.result}" tabindex="-1" aria-label="${esc(dayName(d) + " at " + hm(mins(r.t)) + ", " + RESULT[r.result] + ": " + plain(r.fact))}">${hm(mins(r.t))}</button>`;
            word = r.result === "done" ? "" : r.result === "waiting" ? "Waiting" : RESULT[r.result];
            if (word) word = `<span class="sc-dw" data-r="${r.result}">${word}</span>`;
          } else if (!past && fires(s, d) && !s.paused) {
            const isNext = n && n.d === d;
            blk = `<button type="button" class="sc-run" data-d="${d}" data-r="next" tabindex="-1" aria-label="${esc(dayName(d) + " at " + hm(mins(s.time)) + (isNext ? ", the next run" : ", to come"))}">${hm(mins(s.time))}</button>`;
            if (isNext) word = `<span class="sc-dw" data-r="next">Next</span>`;
          } else if (past && fires(s, d) && !editing && d < 0 && (s.since == null || d >= s.since) && (!s.paused || d < s.pausedOn)) {
            blk = `<button type="button" class="sc-run is-past" data-d="${d}" data-r="done" tabindex="-1" aria-label="${esc(dayName(d) + " at " + hm(mins(s.time)) + ", Done")}">${hm(mins(s.time))}</button>`;
          }
          const far = d < -3 || d > 3;
          out += `<div class="sc-day ${d === 0 ? "is-today" : ""} ${far ? "is-far" : ""}"><span class="sc-dn">${d === 0 ? "Today" : DAYS[dow(d)]}<b>${date(d).getUTCDate()}</b></span>${blk || "<span></span>"}${word || "<span></span>"}</div>`;
        }
        return out;
      }
      function row(r) {
        const open = r.result === "waiting";
        const acts = r.result === "waiting" ? `<button type="button" class="sc-btn is-small" data-a="deny">Deny</button><button type="button" class="sc-btn is-small" data-a="approve" data-tone="accent">Approve</button>`
          : r.result === "failed" && !r.retried ? `<button type="button" class="sc-btn is-small" data-a="retry">Retry</button>` : "";
        return `<li class="sc-r ${open ? "is-open" : ""}" data-d="${r.d}" data-t="${r.t}"><span class="sc-rw"><b>${dayName(r.d)} ${hm(mins(r.t))}</b><span class="sc-res" data-r="${r.result}">${RESULT[r.result]}</span></span>
<span class="sc-rf">${r.fact}${r.retried ? ` <span style="color:var(--fg-muted)">· retried ${r.retried}</span>` : ""}</span><span class="sc-rm">${r.result === "running" ? "" : `${r.dur} · ${usd(r.cost)}`}</span><span class="sc-ra">${acts}</span></li>`;
      }
      function editor() {
        const d = draft;
        const seg = (cls, label, opts, val, n) => `<div class="sc-seg ${cls}" role="radiogroup" aria-label="${label}" style="--n:${n}; --i:${Math.max(0, opts.findIndex(([v]) => v === val))}"><span class="sc-spick" aria-hidden="true"></span>${opts.map(([v, w]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${v === val}" tabindex="${v === val ? 0 : -1}">${w}</button>`).join("")}</div>`;
        const daysOpts = [1, 2, 3, 4, 5, 6, 0].map((x) => [String(x), DAYS[x]]);
        return `<div class="sc-edit">
  ${d.isNew ? `<div class="sc-erow"><label class="sc-fl" style="flex:1 1 240px"><span>Name</span><span class="sc-field is-name"><input type="text" data-f="name" value="${esc(d.name)}" placeholder="What it does, in a few words" autocomplete="off"></span></label>
    <div class="sc-fl"><span id="${id}-ag">Agent</span>${seg("sc-agents", "Agent", ROLES.map(([r, w]) => [r, glyph(r) + `<span>${w}</span>`]), d.role, 4)}</div></div>` : ""}
  <div class="sc-erow">
    <div class="sc-fl"><span>Runs</span>${seg("sc-freq", "Runs", FREQ, d.freq, 3)}</div>
    ${d.freq === "weekly" ? `<div class="sc-fl"><span>On</span>${seg("sc-dsel is-days", "Day", daysOpts, String(d.day), 7)}</div>` : ""}
    <label class="sc-fl"><span>At</span><span class="sc-field is-time"><input type="text" data-f="time" inputmode="numeric" value="${esc(d.time)}" aria-describedby="${id}-tz" autocomplete="off"></span></label>
    <span class="sc-say" id="${id}-tz" style="padding-bottom:7px">Europe/London</span>
  </div>
  <div class="sc-efoot"><span class="sc-say" aria-live="polite"><b>${words(d)}</b>${d.isNew ? "" : ", from the next run"}</span>
    <span class="sc-acts"><button type="button" class="sc-btn" data-a="cancel">Cancel</button><button type="button" class="sc-btn" data-a="save" data-tone="accent">${d.isNew ? "Create schedule" : "Save"}</button></span></div>
</div>`;
      }
      function wireMain() {
        const main = $(".sc-main", body), strip = $(".sc-days", main);
        const runs = [...strip.querySelectorAll(".sc-run")];
        const focusable = runs.find((b) => b.dataset.r === "next") || runs.filter((b) => b.dataset.d <= 0).pop() || runs[0];
        if (focusable) focusable.tabIndex = 0;
        const point = (e) => { const r = e.target.closest(".sc-run"); if (r && hot !== r.dataset.d) { hot = r.dataset.d; showDetail(); } };
        ["pointerover", "focusin", "click"].forEach((t) => on(strip, t, point));
        on(strip, "pointerleave", () => { if (!strip.contains(document.activeElement)) { hot = null; showDetail(); } });
        on(strip, "keydown", (e) => {
          const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d && e.key !== "Home" && e.key !== "End") return;
          const all = [...strip.querySelectorAll(".sc-run")], vis = all.filter((b) => b.offsetParent);
          const k = vis.indexOf(document.activeElement); if (k < 0) return;
          e.preventDefault();
          const j = e.key === "Home" ? 0 : e.key === "End" ? vis.length - 1 : Math.max(0, Math.min(vis.length - 1, k + d));
          all.forEach((b) => (b.tabIndex = -1)); vis[j].tabIndex = 0; vis[j].focus();
        });
        if (editing) {
          main.querySelectorAll(".sc-seg").forEach((g) => {
            const pickV = (v, focus) => {
              const key = g.classList.contains("sc-freq") ? "freq" : g.classList.contains("sc-agents") ? "role" : "day";
              draft[key] = key === "day" ? +v : v;
              if (key !== "role") { refreshEditor(key === "freq" ? ".sc-freq" : ".sc-dsel", focus ? v : null); return; }
              const opts = [...g.querySelectorAll("[data-v]")];
              g.style.setProperty("--i", opts.findIndex((o) => o.dataset.v === v));
              opts.forEach((o) => { o.setAttribute("aria-checked", String(o.dataset.v === v)); o.tabIndex = o.dataset.v === v ? 0 : -1; });
              if (focus) g.querySelector(`[data-v="${v}"]`).focus();
              $(".sc-efoot .sc-say b", main).textContent = words(draft);
            };
            on(g, "click", (e) => { const o = e.target.closest("[data-v]"); if (o) pickV(o.dataset.v, true); });
            on(g, "keydown", (e) => {
              const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
              e.preventDefault();
              const opts = [...g.querySelectorAll("[data-v]")], k = opts.findIndex((o) => o.getAttribute("aria-checked") === "true");
              pickV(opts[(k + d + opts.length) % opts.length].dataset.v, true);
            });
          });
          main.querySelectorAll("input[data-f]").forEach((inp) => {
            on(inp, "input", () => {
              draft[inp.dataset.f] = inp.value;
              if (inp.dataset.f === "time") paintStrip();
              const say2 = $(".sc-efoot .sc-say", main);
              if (inp.dataset.f === "time") { const ok = /^([01]?\d|2[0-3]):[0-5]\d$/.test(inp.value.trim()); say2.dataset.s = ok ? "" : "bad"; say2.innerHTML = ok ? `<b>${words(Object.assign({}, draft, { time: inp.value.trim() }))}</b>` : "Write the time as 9:00 or 14:30"; }
            });
            on(inp, "keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); saveEdit(); } else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancelEdit(); } });
          });
        }
      }
      function refreshEditor(focusSel, v) {
        paintMain(true);
        if (v) { const b = $(`${focusSel} [data-v="${v}"]`, body); if (b) b.focus(); }
      }
      /* While the schedule is being edited, the days show the draft: the runs it would raise. */
      function shown() {
        const s = cur(); if (!editing || !draft) return s;
        const ok = /^([01]?\d|2[0-3]):[0-5]\d$/.test((draft.time || "").trim());
        return Object.assign({}, s, { freq: draft.freq, day: draft.day, time: ok ? hm(mins(draft.time.trim())) : s.time, paused: false });
      }
      function paintStrip() {
        const g = $(".sc-days", body); if (!g) return;
        g.innerHTML = days(shown());
        g.querySelectorAll(".sc-run").forEach((b) => (b.tabIndex = -1));
        const f = g.querySelector('[data-r="next"]') || g.querySelector(".sc-run"); if (f) f.tabIndex = 0;
        showDetail();
      }
      function showDetail() {
        const el = $(".sc-detail", body); if (!el) return;
        const s = shown(), n = nextRun(s);
        let d = hot != null ? +hot : null, txt = "";
        body.querySelectorAll(".sc-run").forEach((b) => b.classList.toggle("is-hot", hot != null && b.dataset.d === String(hot)));
        if (d === null) {
          if (s.paused) { el.innerHTML = "Paused: nothing is raised because nothing will run."; return; }
          if (!n) { el.textContent = ""; return; }
          d = n.d;
        }
        const r = s.runs.find((x) => x.d === d);
        if (r) txt = `<b>${longDay(d)} at ${hm(mins(r.t))}</b> · ${RESULT[r.result]} · ${r.fact}${r.result === "running" ? "" : ` · ${r.dur} · ${usd(r.cost)}`}`;
        else if (d < 0 || (d === 0 && mins(s.time) <= now)) txt = `<b>${longDay(d)} at ${hm(mins(s.time))}</b> · Done`;
        else txt = `<b>${longDay(d)} at ${hm(mins(s.time))}</b> · ${n && n.d === d ? "Next run, " + until(n) : "To come"}`;
        el.innerHTML = txt;
      }

      /* Actions. */
      const tick = () => { now += 1; };
      function runNow(s, why, from) {
        if (latest(s) && latest(s).result === "running") return;
        const hadFocus = host.contains(document.activeElement);
        tick();
        const t = hm(now);
        const r = R(0, t, "running", `${why === "Retry" ? "Retrying" : "Started by Nick"} · step 1 of 3`, "", 0);
        r.fresh = true;
        s.runs.unshift(r);
        hot = null;
        refresh();
        say(`${s.name}: running now`);
        later(reduced ? 300 : 1100, () => { if (r.result === "running") { r.fact = (why === "Retry" ? "Retrying" : "Started by Nick") + " · step 2 of 3"; r.fresh = false; refreshSoft(s); } });
        later(reduced ? 600 : 2900, () => {
          const [fact, dur, cost] = s.done || ["Finished", "0m 40s", 0.2];
          Object.assign(r, { result: "done", fact, dur, cost, fresh: false });
          refresh();
          say(`${s.name}: done. ${plain(fact)}, ${dur}, ${usd(cost)}.`);
          if (hadFocus && cur() === s && !$(".sc-list", body).contains(document.activeElement)) { const row = $(".sc-runs .sc-r", body); if (row && !tile) { row.tabIndex = -1; row.focus({ preventScroll: true }); } }
        });
      }
      function refresh() { if (!loaded) return; paintList(); if (!editing) paintMainStill(); paintFig(); }
      function refreshSoft(s) { if (cur() === s && !editing) paintMainStill(); }
      function paintMainStill() {
        const ae = document.activeElement, a = ae && ae.dataset ? ae.dataset.a : null, inMain = ae && $(".sc-main", body) && $(".sc-main", body).contains(ae);
        paintMain(true);
        if (inMain && a) { const b = $(`.sc-main [data-a="${a}"]`, body); if (b) b.focus({ preventScroll: true }); }
      }
      function togglePause() {
        const s = cur();
        s.paused = !s.paused; s.pausedBy = "Nick"; s.pausedOn = 0;
        const fut = [...body.querySelectorAll('.sc-run[data-r="next"]')];
        const go = () => { refresh(); const b = $('.sc-main [data-a="pause"]', body); if (b && host.contains(document.activeElement)) b.focus({ preventScroll: true }); };
        if (s.paused && !reduced && fut.length && fut[0].animate) {
          fut.forEach((b) => b.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-6px)" }], { duration: 150, easing: "ease-out", fill: "forwards" }));
          later(150, go);
        } else { go(); if (!s.paused && !reduced) body.querySelectorAll('.sc-run[data-r="next"]').forEach((b, i) => b.animate && b.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: i * 40 }, GLIDE))); }
        say(s.paused ? `${s.name} paused. Nothing will run until you resume it.` : `${s.name} resumed. ${state(s)[1]}.`);
      }
      function answer(kind) {
        const s = cur(), r = s.runs.find((x) => x.result === "waiting"); if (!r || busy) return;
        if (kind === "deny") {
          Object.assign(r, { result: "done", fact: "Pull request not opened: denied by Nick" });
          refresh(); say(`${s.name}: denied. The pull request was not opened.`);
          return;
        }
        Object.assign(r, { result: "running", fact: "Approved by Nick · opening the pull request" });
        refresh(); say(`${s.name}: approved. Opening the pull request.`);
        later(reduced ? 400 : 1800, () => {
          Object.assign(r, { result: "done", fact: "Opened #231, 4 updates, <code>stripe</code> 17.3.0 → 17.4.1", dur: "7m 02s", cost: 0.66 });
          refresh(); say(`${s.name}: done. Opened pull request 231.`);
        });
      }
      function retry(li) {
        const s = cur(), r = s.runs.find((x) => x.d === +li.dataset.d && x.t === li.dataset.t); if (!r) return;
        r.retried = "today at " + hm(now + 1);
        runNow(s, "Retry");
      }
      function startEdit() {
        const s = cur(); editing = true; draft = { freq: s.freq, day: s.day == null ? 1 : s.day, time: s.time, name: s.name, role: s.role };
        paintMain(); const b = $(".sc-freq [aria-checked=true]", body); if (b) b.focus({ preventScroll: true });
        say("Editing the schedule");
      }
      function startNew() {
        if (editing && draft && draft.isNew) return;
        const s = { k: "new" + Date.now(), name: "", role: "search", tools: ["github"], what: "A new schedule", freq: "weekdays", time: "9:00", paused: true, pausedBy: "Nick", pausedOn: 0, runs: [], isDraft: true, since: 0 };
        list.unshift(s); sel = 0; editing = true; draft = { isNew: true, freq: "weekdays", day: 1, time: "9:00", name: "", role: "search" };
        paintList(); paintMain(); paintFig();
        const n = $('.sc-main input[data-f="name"]', body); if (n) n.focus({ preventScroll: true });
        say("New schedule. Name it, pick the agent and when it runs.");
      }
      function cancelEdit() {
        const s = cur();
        if (s.isDraft) { list.shift(); sel = 0; editing = false; draft = null; paintList(); paintMain(); paintFig(); $(`#${id}-t0`).focus(); say("New schedule discarded"); return; }
        editing = false; draft = null; paintMain(); const b = $('.sc-main [data-a="edit"]', body); if (b) b.focus({ preventScroll: true }); say("Edit cancelled");
      }
      function saveEdit() {
        const s = cur(), d = draft, t = (d.time || "").trim();
        const sayEl = $(".sc-efoot .sc-say", body);
        if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(t)) { sayEl.dataset.s = "bad"; sayEl.textContent = "Write the time as 9:00 or 14:30"; $('input[data-f="time"]', body).focus(); say("Not saved: write the time as 9:00 or 14:30"); return; }
        if (d.isNew && !d.name.trim()) { sayEl.dataset.s = "bad"; sayEl.textContent = "Give it a name first"; $('input[data-f="name"]', body).focus(); say("Not saved: give it a name first"); return; }
        Object.assign(s, { freq: d.freq, day: d.day, time: hm(mins(t)) });
        if (d.isNew) {
          const tools = { plan: ["postgres"], search: ["github"], build: ["npm", "github"], review: ["github"] };
          Object.assign(s, { name: d.name.trim(), role: d.role, tools: tools[d.role], what: `Runs ${agentName(d.role)} on its own`, paused: false, isDraft: false,
            done: ["Finished, nothing to change", "0m 52s", 0.14] });
        }
        editing = false; draft = null;
        paintList(); paintMain(); paintFig();
        const b = $('.sc-main [data-a="' + (s.runs.length ? "edit" : "run") + '"]', body); if (b) b.focus({ preventScroll: true });
        say(`${s.name}: ${words(s)}. ${state(s)[1]}.`);
        if (!reduced) body.querySelectorAll('.sc-run[data-r="next"]').forEach((el, i) => el.animate && el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: i * 40 }, GLIDE)));
      }
      on(host, "keydown", (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !loaded || editing) return;
        if (e.target.closest && e.target.closest("input")) return;
        if (e.key.toLowerCase() !== "r") return;
        const b = $('.sc-main [data-a="run"]', body); if (!b || b.getAttribute("aria-disabled")) return;
        e.preventDefault(); b.classList.add("is-down"); ctx.after(100, () => b.classList.remove("is-down"));
        runNow(cur(), "Run now");
      });
      on(window, "resize", () => { if (loaded) placePick(); });

      function reset() {
        list = SCHED0.map((s) => Object.assign({}, s, { runs: s.runs.map((r) => Object.assign({}, r)) }));
        sel = 0; now = NOW0; editing = false; draft = null; hot = null;
      }
      /* The ghost: an afternoon with the schedules, then a reload. The first hand ends it for good. */
      const press = (sel2, fn) => { if (!ghost) return; const el = $(sel2, body); if (!el) { fn(); return; } el.classList.add("is-down"); later(130, () => { el.classList.remove("is-down"); if (ghost) fn(); }); };
      function walk() {
        if (!ghost) return;
        const P = tile ? [
          [1400, () => { hot = 1; showDetail(); }], [1400, () => { hot = -1; showDetail(); }], [1400, () => { hot = null; showDetail(); }],
          [1000, () => press('.sc-main [data-a="run"]', () => runNow(cur(), "Run now"))], [4200, () => run()],
        ] : [
          [1600, () => press('.sc-main [data-a="run"]', () => runNow(cur(), "Run now"))],
          [3800, () => select(1)],
          [1800, () => { hot = -1; showDetail(); }],
          [1400, () => { hot = null; press('.sc-main [data-a="approve"]', () => answer("approve")); }],
          [2600, () => press('.sc-main [data-a="retry"]', () => retry($(".sc-main .sc-r [data-a=retry]", body).closest(".sc-r")))],
          [3600, () => select(4)],
          [1800, () => press('.sc-main [data-a="pause"]', togglePause)],
          [2000, () => select(0)],
          [1400, () => press('.sc-main [data-a="edit"]', startEdit)],
          [1400, () => { draft.freq = "daily"; refreshEditor(".sc-freq"); }],
          [1600, () => press('.sc-main [data-a="save"]', saveEdit)],
          [3000, () => run()],
        ];
        let at = 0;
        P.forEach(([ms, fn]) => { at += ms; later(at, () => { if (ghost) fn(); }); });
      }
      function run() {
        halt(); reset(); skeleton();
        later(reduced ? 400 : 900, () => { build(); walk(); });
      }
      ctx.onHand(() => { ghost = false; host.querySelectorAll(".is-down").forEach((b) => b.classList.remove("is-down")); });
      run();
      return { destroy: halt };
    },
  });
})();
