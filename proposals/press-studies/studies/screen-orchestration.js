/* Orchestration, in Press: the Planner splits one goal into tasks across agents and tools, and the plan is a structure
   you can read and steer. Depth means now: a task running right now is raised as a block, a task that is done is
   pressed flat into the card, a task still waiting lies flush with only its hairline, and a task that is stuck (blocked
   or failed) sinks into a cut until a person steps in. Nothing else carries depth but the one choice on the screen,
   who a task is assigned to, which sits in a tray with the chosen agent raised out of it. The plan reads left to right
   in waves: everything in a wave runs in parallel, and a task starts when the ones it waits for are done ("After 1,
   2"); the last column is the merge, where each result settles into the Planner's list as it lands, and the pull
   request is the one accent. Pick a task to see its call, what it needs and what it feeds, and to steer it: reassign
   it, retry it, or cancel its branch (it and everything waiting on it), and restore that branch again. Loading is a
   quiet skeleton, empty asks for the goal. A ghost runs the plan and steps in where a person would; after a hand, Next
   step moves the plan on to its next event. The plan is one tab stop: arrows move through it, by wave. */
(function () {
  const AGENTS = { planner: { name: "Planner", role: "plan" }, researcher: { name: "Researcher", role: "search" }, coder: { name: "Coder", role: "build" }, reviewer: { name: "Reviewer", role: "review" } };
  const SHAPES = {
    plan: [[0, 1, 14, 2.6], [0, 5.7, 9, 2.6], [0, 10.4, 12, 2.6]],
    search: [[4.5, 4.5, 5, 5]],
    build: [[0, 0.5, 6.2, 3.6], [7.8, 0.5, 6.2, 3.6], [0, 5.2, 2.4, 3.6], [4, 5.2, 6, 3.6], [11.6, 5.2, 2.4, 3.6], [0, 9.9, 6.2, 3.6], [7.8, 9.9, 6.2, 3.6]],
    review: Array.from({ length: 9 }, (_, i) => [(i % 3) * 5.2, Math.floor(i / 3) * 5.2, 3.6, 3.6]),
  };
  const glyph = (role) => `<svg class="or-gl" viewBox="0 0 20 20" aria-hidden="true"><rect class="fr" x="0.5" y="0.5" width="19" height="19" rx="4"/>`
    + SHAPES[role].map(([x, y, w, h]) => `<rect class="bk" x="${3 + x}" y="${3 + y}" width="${w}" height="${h}" rx="0.6"/>`).join("") + `</svg>`;
  const GOAL = "Add yearly billing to Acme";
  const PLAN = [
    { id: 1, wave: 0, name: "Read how plans are priced today", who: "researcher", tool: "postgres", needs: [], d: 3.0, call: "select name, price, interval from plans;", ok: "3 plans, monthly only" },
    { id: 2, wave: 0, name: "Read Stripe's docs on yearly prices", who: "researcher", tool: "fetch", needs: [], d: 4.2, call: "fetch docs.stripe.com/products-prices/pricing-models", ok: "Yearly is a new price with interval year" },
    { id: 3, wave: 1, name: "Create the yearly prices in Stripe", who: "coder", tool: "stripe", needs: [2], d: 3.4, call: "stripe prices create --recurring.interval=year (3)", ok: "3 prices, in test mode" },
    { id: 4, wave: 1, name: "Add a billing interval to the plans table", who: "coder", tool: "postgres", needs: [1], d: 3.8, call: "alter table plans add column interval text default 'month';", stuckAt: 0.45, stuck: "blocked", why: "postgres: the plans table is locked by deploy #911", ok: "Migration 0042 applied" },
    { id: 5, wave: 1, name: "Monthly and yearly toggle on /pricing", who: "coder", tool: "npm", needs: [1, 2], d: 5.0, call: "npm run build -- --filter=web", ok: "+96 −12 in 4 files" },
    { id: 6, wave: 2, name: "Test checkout end to end", who: "reviewer", tool: "npm", needs: [3, 4, 5], d: 4.0, call: "npm run test:e2e -- checkout", stuckAt: 0.6, stuck: "failed", why: "2 of 41 failed: yearly proration is off by a day", ok: "41 of 41 passed" },
    { id: 7, wave: 2, name: "Draft the changelog entry", who: "planner", tool: null, needs: [5], d: 2.4, call: null, ok: "4 lines, under Billing" },
  ];
  const WAVES = [0, 1, 2].map((w) => PLAN.filter((t) => t.wave === w).map((t) => t.id));
  const WORD = { waiting: "Waiting", running: "Running", blocked: "Blocked", failed: "Failed", done: "Done", cancelled: "Cancelled" };
  const ids = (a) => { const x = [...a].sort((m, n) => m - n).map((k) => "#" + k); return x.length > 1 ? x.slice(0, -1).join(", ") + " and " + x[x.length - 1] : x[0] || ""; };
  const dur = (s) => (s < 60 ? `${Math.round(s)}s` : `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, "0")}s`);
  let uid = 0;

  FlatPlayer.register({
    slug: "screen-orchestration",
    title: "Orchestration",
    tagline: "A goal split across agents, steered as it runs.",
    css: `
.fs-screen-orchestration .or { width: 100%; max-width: 1168px; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr) 320px; grid-template-rows: auto 1fr;
  background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); font-family: var(--font); min-height: 620px; overflow: hidden }
.fs-screen-orchestration .or-in { animation: or-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes or-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-screen-orchestration code, .fs-screen-orchestration pre { font: 400 12.5px/18px var(--mono) }

.fs-screen-orchestration .or-head { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 16px 20px; box-shadow: 0 1px 0 var(--line) }
.fs-screen-orchestration .or-title { min-width: 0 }
.fs-screen-orchestration .or-title h3 { margin: 0; font: 500 18px/28px var(--font); letter-spacing: -0.015em }
.fs-screen-orchestration .or-title p { margin: 0; font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-screen-orchestration .or-figs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px }
.fs-screen-orchestration .or-fig { display: grid; font-size: 12px; line-height: 16px; color: var(--fg-muted) }
.fs-screen-orchestration .or-fig b { font-size: 14px; line-height: 20px; font-weight: 500; color: var(--fg); font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-screen-orchestration .or-state { min-width: 120px }
.fs-screen-orchestration [data-tone="warn"] { color: var(--warning) } .fs-screen-orchestration [data-tone="bad"] { color: var(--danger) }

.fs-screen-orchestration .btn { all: unset; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 32px; padding: 0 14px;
  border-radius: var(--r-control); cursor: pointer; background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font);
  white-space: nowrap; -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-screen-orchestration .btn:hover { background: var(--surface-2) }
.fs-screen-orchestration .btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-screen-orchestration .btn:not([disabled]):active, .fs-screen-orchestration .btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-screen-orchestration .btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
.fs-screen-orchestration .btn[data-tone="accent"]:hover { background: var(--accent-hover) }
.fs-screen-orchestration .btn[disabled] { cursor: default; background: var(--surface-2); color: var(--fg-disabled); box-shadow: 0 0 0 1px var(--line) }
.fs-screen-orchestration .btn[hidden] { display: none }
.fs-screen-orchestration .btn kbd { font: 400 12px/1 var(--mono); opacity: 0.7 }

.fs-screen-orchestration .or-gl { flex: none; width: 20px; height: 20px; display: block }
.fs-screen-orchestration .or-gl .fr { fill: var(--tray) } .fs-screen-orchestration .or-gl .bk { fill: var(--fg-muted) }

/* The plan: waves left to right, then the merge. */
.fs-screen-orchestration .or-board { min-width: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.05fr); gap: 12px; padding: 16px 20px 20px; align-content: start; outline: none }
.fs-screen-orchestration .or-col { min-width: 0; display: grid; align-content: start; gap: 8px }
.fs-screen-orchestration .or-col h4 { margin: 0 0 4px; font: 600 12px/16px var(--font); color: var(--fg-muted) }
.fs-screen-orchestration .or-col h4 span { font-weight: 400 }
.fs-screen-orchestration .or-cell { min-width: 0 }
.fs-screen-orchestration .or-task { all: unset; box-sizing: border-box; width: 100%; min-height: 120px; display: grid; align-content: start; gap: 6px; padding: 10px 12px 12px;
  border-radius: var(--r-control); cursor: pointer; background: transparent; box-shadow: inset 0 0 0 1px var(--line); font-size: 14px; line-height: 20px; color: var(--fg); -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-responsive) var(--ease-responsive), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), opacity var(--dur-responsive) var(--ease-responsive) }
.fs-screen-orchestration .or-task:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-screen-orchestration .or-task[data-s="running"] { background: var(--block); box-shadow: var(--highlight), var(--block-lift) }
.fs-screen-orchestration .or-task[data-s="done"] { background: var(--surface-2); box-shadow: none }
.fs-screen-orchestration .or-task[data-s="blocked"], .fs-screen-orchestration .or-task[data-s="failed"] { background: var(--cut);
  box-shadow: var(--cut-shade), inset 0 2px 5px color-mix(in oklab, var(--fg) 12%, transparent), inset 0 0 0 1px var(--line-strong) }
.fs-screen-orchestration .or-task[data-s="waiting"] .or-name, .fs-screen-orchestration .or-task[data-s="cancelled"] .or-name { color: var(--fg-muted) }
.fs-screen-orchestration .or-task[data-s="cancelled"] .or-name { text-decoration: line-through; text-decoration-thickness: 1px }
.fs-screen-orchestration .or-task[data-s="cancelled"] .or-who { opacity: 0.5 }
.fs-screen-orchestration .or-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; line-height: 16px }
.fs-screen-orchestration .or-num { display: inline-grid; place-items: center; min-width: 22px; height: 18px; padding: 0 4px; border-radius: var(--r-control); color: var(--fg-muted);
  font-weight: 600; font-variant-numeric: tabular-nums; transition: background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-screen-orchestration .or-cell.is-rel .or-num { box-shadow: inset 0 0 0 1px var(--fg-muted); color: var(--fg) }
.fs-screen-orchestration .or-task[aria-current="true"] .or-num { background: var(--fg); color: var(--canvas); box-shadow: none }
.fs-screen-orchestration .or-word { font-weight: 500; color: var(--fg-muted) }
.fs-screen-orchestration .or-task[data-s="running"] .or-word { color: var(--fg) }
.fs-screen-orchestration .or-task[data-s="blocked"] .or-word { color: var(--warning) } .fs-screen-orchestration .or-task[data-s="failed"] .or-word { color: var(--danger) }
.fs-screen-orchestration .or-name { font-weight: 500; overflow-wrap: anywhere; text-wrap: pretty }
.fs-screen-orchestration .or-who { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; font-size: 13px; line-height: 18px; color: var(--fg-muted) }
.fs-screen-orchestration .or-who b { font-weight: 400; color: var(--fg) }
.fs-screen-orchestration .or-who code { font-size: 12px }
.fs-screen-orchestration .or-fact { font-size: 13px; line-height: 18px; color: var(--fg-muted); overflow-wrap: anywhere; font-variant-numeric: tabular-nums }
.fs-screen-orchestration .or-task[data-s="blocked"] .or-fact, .fs-screen-orchestration .or-task[data-s="failed"] .or-fact { color: var(--fg) }
.fs-screen-orchestration .or-slot { display: none; position: relative; height: 4px; margin: 4px 0 2px; border-radius: 2px; background: var(--slot); overflow: hidden }
.fs-screen-orchestration .or-slot::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade) }
.fs-screen-orchestration .or-slot i { position: absolute; inset: 0; background: var(--fg); transform: translateX(-100%); transition: transform var(--dur-responsive) var(--ease-responsive) }
.fs-screen-orchestration .or-task[data-s="running"] .or-slot, .fs-screen-orchestration .or-task[data-s="blocked"] .or-slot, .fs-screen-orchestration .or-task[data-s="failed"] .or-slot { display: block }
.fs-screen-orchestration .or-task[data-s="blocked"] .or-slot i, .fs-screen-orchestration .or-task[data-s="failed"] .or-slot i { background: var(--fg-muted) }
.fs-screen-orchestration .or-more { display: none }
.fs-screen-orchestration .or-more .or-dh { display: none }

/* The merge: results settle into the Planner's list as they land. */
.fs-screen-orchestration .or-merge { padding-left: 12px; box-shadow: -1px 0 0 var(--line) }
.fs-screen-orchestration .or-mwho { display: flex; align-items: center; gap: 8px; font-size: 14px; line-height: 20px; padding: 4px 0 6px }
.fs-screen-orchestration .or-mwho b { font-weight: 500 }
.fs-screen-orchestration .or-results { list-style: none; margin: 0; padding: 0; display: grid }
.fs-screen-orchestration .or-results li { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 4px; padding: 7px 0; font-size: 13px; line-height: 18px; box-shadow: 0 1px 0 var(--line) }
.fs-screen-orchestration .or-results li span:first-child { color: var(--fg-muted); font-weight: 600; font-size: 12px; font-variant-numeric: tabular-nums }
.fs-screen-orchestration .or-results li.is-new { animation: or-drop var(--dur-responsive) var(--ease-responsive) both }
.fs-screen-orchestration .or-results li.is-off { color: var(--fg-muted) }
@keyframes or-drop { from { opacity: 0; transform: translateY(-8px) } }
.fs-screen-orchestration .or-pr { display: grid; gap: 8px; padding-top: 12px }
.fs-screen-orchestration .or-pr[hidden] { display: none }
.fs-screen-orchestration .or-pr b { font-weight: 500; font-size: 14px; line-height: 20px }
.fs-screen-orchestration .or-pr span { font-size: 13px; line-height: 18px; color: var(--fg-muted) }
.fs-screen-orchestration .or-pr .btn { justify-self: start }
.fs-screen-orchestration .or-mwait:empty { display: none }
.fs-screen-orchestration .or-mwait { font-size: 13px; line-height: 18px; color: var(--fg-muted); padding-top: 8px }

/* The open task, and how to steer it. */
.fs-screen-orchestration .or-side { min-width: 0; padding: 16px 20px 20px; box-shadow: -1px 0 0 var(--line) }
.fs-screen-orchestration .or-side > h4 { margin: 0 0 12px; font: 600 12px/16px var(--font); color: var(--fg-muted) }
.fs-screen-orchestration .or-d { display: grid; gap: 14px; font-size: 14px; line-height: 20px }
.fs-screen-orchestration .or-d.is-in { animation: or-fade var(--dur-responsive) var(--ease-responsive) both }
@keyframes or-fade { from { opacity: 0 } }
.fs-screen-orchestration .or-dh { display: grid; gap: 2px }
.fs-screen-orchestration .or-dh b { font-weight: 500 }
.fs-screen-orchestration .or-dh span { font-size: 13px; line-height: 18px; color: var(--fg-muted); overflow-wrap: anywhere }
.fs-screen-orchestration .or-dh span strong { font-weight: 500 }
.fs-screen-orchestration .or-cmd { margin: 0; padding: 10px 12px; border-radius: var(--r-control); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control);
  white-space: pre-wrap; overflow-wrap: anywhere }
.fs-screen-orchestration .or-kv { margin: 0; display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 6px 12px; font-size: 13px; line-height: 18px }
.fs-screen-orchestration .or-kv dt { color: var(--fg-muted) } .fs-screen-orchestration .or-kv dd { margin: 0; display: grid; gap: 2px; overflow-wrap: anywhere }
.fs-screen-orchestration .or-kv dd span { color: var(--fg-muted) }
.fs-screen-orchestration .or-lab { display: block; margin-bottom: 6px; font: 600 12px/16px var(--font); color: var(--fg-muted) }
.fs-screen-orchestration .or-tray { position: relative; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px; padding: 3px; border-radius: var(--r-surface);
  background: var(--tray); box-shadow: var(--tray-shade) }
.fs-screen-orchestration .or-opt { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; border-radius: calc(var(--r-surface) - 3px);
  font: 500 13px var(--font); color: var(--fg-muted); cursor: pointer; transition: background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out), transform var(--dur-instant) var(--ease-out) }
.fs-screen-orchestration .or-opt:hover { color: var(--fg) }
.fs-screen-orchestration .or-opt[aria-checked="true"] { background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg) }
.fs-screen-orchestration .or-opt[aria-checked="true"] .bk { fill: var(--fg) }
.fs-screen-orchestration .or-opt:active { transform: scale(var(--press-scale)) }
.fs-screen-orchestration .or-opt:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px }
.fs-screen-orchestration .or-tray[aria-disabled="true"] .or-opt { cursor: default; color: var(--fg-disabled) }
.fs-screen-orchestration .or-tray[aria-disabled="true"] .or-opt[aria-checked="true"] { color: var(--fg-muted) }
.fs-screen-orchestration .or-acts { display: flex; flex-wrap: wrap; gap: 8px }
.fs-screen-orchestration .or-note { margin: -6px 0 0; font-size: 13px; line-height: 18px; color: var(--fg-muted) }

/* Loading and empty. */
.fs-screen-orchestration .or-sk { display: block; height: 12px; border-radius: var(--r-control); background: var(--surface-2) }
.fs-screen-orchestration .or-skc { min-height: 120px; padding: 12px; border-radius: var(--r-control); box-shadow: inset 0 0 0 1px var(--line); display: grid; align-content: start; gap: 10px }
.fs-screen-orchestration .or-empty { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; justify-items: start; width: min(100%, 460px); margin: 48px auto }
.fs-screen-orchestration .or-empty b { font-weight: 500; font-size: 14px }
.fs-screen-orchestration .or-empty p { margin: 0; color: var(--fg-muted); font-size: 13px; line-height: 18px }
.fs-screen-orchestration .or-empty label { font: 600 12px/16px var(--font); color: var(--fg-muted) }
.fs-screen-orchestration .or-empty .or-row { display: flex; gap: 8px; width: 100% }
.fs-screen-orchestration .or-empty input { flex: 1; min-width: 0; height: 32px; padding: 0 10px; border: 0; border-radius: var(--r-control); background: var(--cut);
  box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control); color: var(--fg); font: 400 14px var(--font) }
.fs-screen-orchestration .or-empty input:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-screen-orchestration .or-quiet { margin: 0; color: var(--fg-muted); font-size: 13px; line-height: 18px }

/* A narrow desk: the plan scrolls sideways in its own frame, never the page. */
@container (max-width: 1000px) { .fs-screen-orchestration .or { grid-template-columns: minmax(0, 1fr) 290px } .fs-screen-orchestration .or-board { grid-template-columns: repeat(3, minmax(150px, 1fr)) minmax(150px, 1fr); overflow-x: auto } }
/* A phone: the plan is one column of waves in its own scroll; the open task unfolds under its card. */
@container (max-width: 680px) {
  .fs-screen-orchestration .or { grid-template-columns: minmax(0, 1fr); min-height: 0 }
  .fs-screen-orchestration .or-head { padding: 14px 16px; gap: 10px }
  .fs-screen-orchestration .or-figs { gap: 8px 16px; width: 100% }
  .fs-screen-orchestration .or-figs .btn { margin-left: auto }
  .fs-screen-orchestration .or-state { min-width: 0 }
  .fs-screen-orchestration .or-board { grid-template-columns: minmax(0, 1fr); gap: 20px; padding: 14px 16px 16px; max-height: 452px; overflow: auto }
  .fs-screen-orchestration .or-task { min-height: 0 }
  .fs-screen-orchestration .or-side { display: none }
  .fs-screen-orchestration .or-cell.is-sel .or-more { display: block; padding: 14px 2px 6px }
  .fs-screen-orchestration .or-merge { padding: 12px 0 0; box-shadow: 0 -1px 0 var(--line) }
}

/* The tile: the heart, the waves at work. */
.fs-screen-orchestration.is-tile .or { grid-template-columns: minmax(0, 1fr); width: min(100%, 320px); min-height: 0 }
.fs-screen-orchestration.is-tile .or-side, .fs-screen-orchestration.is-tile .or-title p, .fs-screen-orchestration.is-tile .or-fig:not(.or-done), .fs-screen-orchestration.is-tile .or-figs .btn,
.fs-screen-orchestration.is-tile .or-name, .fs-screen-orchestration.is-tile .or-fact, .fs-screen-orchestration.is-tile .or-who b, .fs-screen-orchestration.is-tile .or-who code,
.fs-screen-orchestration.is-tile .or-results, .fs-screen-orchestration.is-tile .or-mwait, .fs-screen-orchestration.is-tile .or-pr span, .fs-screen-orchestration.is-tile .or-col h4 span { display: none }
.fs-screen-orchestration.is-tile .or-head { padding: 10px 12px; flex-wrap: nowrap }
.fs-screen-orchestration.is-tile .or-title h3 { font-size: 14px; line-height: 20px; white-space: nowrap }
.fs-screen-orchestration.is-tile .or-figs { flex-wrap: nowrap; width: auto } .fs-screen-orchestration.is-tile .or-done { font-size: 0; line-height: 0 } .fs-screen-orchestration.is-tile .or-done b { font-size: 13px; font-weight: 400; color: var(--fg-muted) }
.fs-screen-orchestration.is-tile .or-board { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; padding: 8px 12px 10px; max-height: none; overflow: hidden }
.fs-screen-orchestration.is-tile .or-col { gap: 4px }
.fs-screen-orchestration.is-tile .or-col h4 { font-size: 11px; margin: 0 }
.fs-screen-orchestration.is-tile .or-task { min-height: 0; padding: 6px; gap: 4px }
.fs-screen-orchestration.is-tile .or-cell .or-more { display: none } .fs-screen-orchestration.is-tile .or-gl { width: 16px; height: 16px }
.fs-screen-orchestration.is-tile .or-who { order: -1 }
.fs-screen-orchestration.is-tile .or-top { font-size: 11px; line-height: 14px } .fs-screen-orchestration.is-tile .or-num { display: none }
.fs-screen-orchestration.is-tile .or-mwhat, .fs-screen-orchestration.is-tile .or-mwho b { display: none }
.fs-screen-orchestration.is-tile .or-col h4 .or-back { display: block; font-size: 11px; color: var(--fg) }
.fs-screen-orchestration.is-tile .or-slot { margin: 0 }
.fs-screen-orchestration.is-tile .or-merge { padding-left: 6px }
.fs-screen-orchestration.is-tile .or-mwho { font-size: 12px; gap: 6px; flex-wrap: wrap }
.fs-screen-orchestration.is-tile .or-pr { padding-top: 4px } .fs-screen-orchestration.is-tile .or-pr b { font-size: 12px; line-height: 16px }
.fs-screen-orchestration.is-tile .or-pr .btn { height: 26px; padding: 0 8px; font-size: 12px }
@media (forced-colors: active) { .fs-screen-orchestration .or, .fs-screen-orchestration .btn, .fs-screen-orchestration .or-task, .fs-screen-orchestration .or-tray, .fs-screen-orchestration .or-slot { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), tile = ctx.tile, on = (el, t, f) => el.addEventListener(t, f, { signal: S });
      const id = "or" + ++uid;
      host.innerHTML = `
<section class="or" aria-labelledby="${id}-h">
  <header class="or-head or-in" style="--i:0">
    <div class="or-title"><h3 id="${id}-h">${GOAL}</h3><p>acme / billing · planned by the Planner · 7 tasks in 3 waves</p></div>
    <div class="or-figs">
      <span class="or-fig or-done">Done<b class="or-fd">0 of 7</b></span>
      <span class="or-fig">Running<b class="or-fr">0</b></span>
      <span class="or-fig">Time<b class="or-ft">0s</b></span>
      <span class="or-fig">Cost<b class="or-fc">$0.00</b></span>
      <span class="or-fig or-state">State<b class="or-word">Loading</b></span>
      <button type="button" class="btn or-next" disabled>Next step <kbd aria-hidden="true">N</kbd></button>
    </div>
  </header>
  <div class="or-board or-in" style="--i:1"></div>
  <aside class="or-side or-in" style="--i:2" aria-labelledby="${id}-d"><h4 id="${id}-d">Task</h4><div class="or-detail"></div></aside>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const board = $(".or-board"), side = $(".or-detail"), live = $("[role=status]"), next = $(".or-next"), word = $(".or-word");
      if (reduced) host.querySelectorAll(".or-in").forEach((el) => (el.style.animation = "none"));

      let phase = "loading", T = {}, sel = 1, simT = 0, cost = 0, handed = false, timers = [], busy = 0, results = [], loops = 0;
      const later = (ms, fn) => { const t = ctx.after(ms, fn); timers.push(t); return t; };
      const halt = () => { timers.forEach(clearTimeout); timers = []; busy = 0; };
      const tasks = () => PLAN.map((p) => T[p.id]);
      const say = (m) => { live.textContent = m; };

      /* Who waits on whom. */
      const feeds = (id) => PLAN.filter((p) => p.needs.includes(id)).map((p) => p.id);
      const branch = (id) => { const out = new Set([id]); const walk = (k) => feeds(k).forEach((f) => { if (!out.has(f)) { out.add(f); walk(f); } }); walk(id); return [...out]; };
      const thr = (t) => (t.tries === 1 && t.p0.stuckAt ? t.p0.stuckAt : 1);

      function figures() {
        const ts = tasks(), done = ts.filter((t) => t.state === "done").length, live2 = ts.filter((t) => t.state !== "cancelled").length;
        $(".or-fd").textContent = `${done} of ${live2}`;
        $(".or-fr").textContent = ts.filter((t) => t.state === "running").length;
        $(".or-ft").textContent = dur(simT * 9);
        $(".or-fc").textContent = "$" + cost.toFixed(2);
        const stuck = ts.filter((t) => t.state === "blocked" || t.state === "failed");
        let w = "Working", tone = "";
        if (phase === "loading") w = "Loading"; else if (phase === "empty") w = "No plan yet";
        else if (phase === "merged") w = "Ready to open"; else if (phase === "opened") w = "Done";
        else if (stuck.some((t) => t.state === "failed")) { w = "1 failed"; tone = "bad"; }
        else if (stuck.length) { w = "Waiting for you"; tone = "warn"; }
        word.textContent = w; if (tone) word.dataset.tone = tone; else delete word.dataset.tone;
        const canStep = phase === "working" && ts.some((t) => t.state === "running" || (t.state === "waiting" && ready(t)));
        next.disabled = !canStep;
      }
      const ready = (t) => t.p0.needs.every((n) => T[n].state === "done");

      /* The board, built once per plan. */
      function cardHtml(p) {
        const a = AGENTS[p.who];
        return `<div class="or-cell" data-id="${p.id}"><button type="button" class="or-task" data-id="${p.id}" tabindex="-1">
          <span class="or-top"><span class="or-num">#${p.id}</span><span class="or-word"></span></span>
          <span class="or-name">${p.name}</span>
          <span class="or-who">${glyph(a.role)}<b>${a.name}</b>${p.tool ? `<code>${p.tool}</code>` : ""}</span>
          <span class="or-fact"></span><span class="or-slot" aria-hidden="true"><i></i></span></button><div class="or-more"></div></div>`;
      }
      function build() {
        board.innerHTML = WAVES.map((w, i) => `<section class="or-col" aria-label="Wave ${i + 1}"><h4>Wave ${i + 1} <span>· ${w.length} in parallel</span></h4>${w.map((k) => cardHtml(PLAN[k - 1])).join("")}</section>`).join("")
          + `<section class="or-col or-merge" aria-label="Merge"><h4>Merge <span>· </span><span class="or-back"></span></h4>
            <div class="or-mwho">${glyph("plan")}<b>Planner</b><span class="or-mwhat">collects the results</span></div>
            <ol class="or-results" aria-label="Results back"></ol><p class="or-mwait"></p>
            <div class="or-pr" hidden><b>Pull request #318</b><span>Yearly billing, 3 commits, from 7 results</span><button type="button" class="btn" data-tone="accent" data-act="open">Open pull request</button></div></section>`;
        board.setAttribute("role", "group"); board.setAttribute("aria-label", "Plan");
      }
      const cell = (k) => board.querySelector(`.or-cell[data-id="${k}"]`);
      function paint(t) {
        const c = cell(t.id); if (!c) return;
        const b = c.querySelector(".or-task"), p = t.p0, a = AGENTS[t.who];
        b.dataset.s = t.state;
        c.querySelector(".or-word").textContent = WORD[t.state];
        c.querySelector(".or-who").innerHTML = `${glyph(a.role)}<b>${a.name}</b>${p.tool ? `<code>${p.tool}</code>` : ""}`;
        const f = c.querySelector(".or-fact");
        f.textContent = t.state === "done" ? p.ok : t.state === "blocked" || t.state === "failed" ? p.why
          : t.state === "waiting" ? (p.needs.length ? `After ${p.needs.join(", ")}` : "Starts now")
          : t.state === "cancelled" ? "Branch cancelled" : t.tries > 1 ? "Running again" : "";
        progress(t);
        b.setAttribute("aria-label", `#${t.id} ${p.name}. ${a.name}${p.tool ? " with " + p.tool : ""}. ${WORD[t.state]}${f.textContent ? ": " + f.textContent : ""}`);
      }
      function progress(t) { const c = cell(t.id); if (c) c.querySelector(".or-slot i").style.transform = `translateX(${(Math.min(1, t.p) - 1) * 100}%)`; }
      function marks() {
        const rel = new Set([...PLAN[sel - 1].needs, ...feeds(sel)]);
        board.querySelectorAll(".or-cell").forEach((c) => {
          const k = +c.dataset.id, b = c.querySelector(".or-task");
          c.classList.toggle("is-sel", k === sel); c.classList.toggle("is-rel", rel.has(k));
          b.setAttribute("aria-current", String(k === sel)); b.tabIndex = k === sel ? 0 : -1;
        });
      }
      function merge() {
        const back = $(".or-back"); if (!back) return;
        const ts = tasks(), n = ts.filter((t) => t.state !== "cancelled").length;
        back.textContent = `${results.length} of ${n} back`;
        const ol = $(".or-results");
        ol.innerHTML = results.map((k, i) => `<li${i === results.length - 1 && T[k].fresh ? ' class="is-new"' : ""}><span>#${k}</span><span>${T[k].p0.ok}</span></li>`).join("")
          + ts.filter((t) => t.state === "cancelled").map((t) => `<li class="is-off"><span>#${t.id}</span><span>Cancelled, left out</span></li>`).join("");
        ts.forEach((t) => (t.fresh = false));
        $(".or-mwait").textContent = phase === "merged" || phase === "opened" ? "" : results.length < n ? `Merges when all ${n} are back` : "";
        const pr = $(".or-pr"); pr.hidden = !(phase === "merged" || phase === "opened");
        const btn = pr.querySelector(".btn");
        if (phase === "opened") { delete btn.dataset.tone; btn.textContent = "Plan again"; btn.dataset.act = "again"; pr.querySelector("b").textContent = "Pull request #318 is open"; }
        else { btn.dataset.tone = "accent"; btn.textContent = "Open pull request"; btn.dataset.act = "open"; pr.querySelector("b").textContent = "Pull request #318"; }
        pr.querySelector("span").textContent = `Yearly billing, from ${results.length} results`;
        $(".or-mwhat").textContent = phase === "merged" || phase === "opened" ? "merged the results" : "collects the results";
      }

      /* The open task: its call, what it needs and feeds, and how to steer it. */
      function detailHtml(k, pre) {
        const t = T[k], p = t.p0, a = AGENTS[t.who], stuck = t.state === "blocked" || t.state === "failed";
        const fixed = t.state === "done" || t.state === "cancelled";
        const br = branch(k).filter((x) => x !== k && T[x].state !== "cancelled" && T[x].state !== "done");
        const list = (ids) => ids.length ? ids.map((x) => `<span><b style="font-weight:500;color:var(--fg)">#${x}</b> ${PLAN[x - 1].name}, ${WORD[T[x].state].toLowerCase()}</span>`).join("") : "<span>Nothing</span>";
        const fact = t.state === "done" ? p.ok : stuck ? p.why : t.state === "running" ? `${Math.round(t.p * 100)}% · ${a.name} is on it` : t.state === "waiting" ? (p.needs.length ? `Starts after ${ids(p.needs)}` : "Starts now") : "Cancelled with its branch";
        return `<div class="or-d${reduced ? "" : " is-in"}">
          <div class="or-dh"><b>#${k} ${p.name}</b><span><strong data-tone="${t.state === "failed" ? "bad" : t.state === "blocked" ? "warn" : ""}">${WORD[t.state]}</strong> · <span class="or-pct">${fact}</span></span></div>
          ${p.call ? `<pre class="or-cmd" aria-label="Call">${p.call}</pre>` : `<p class="or-quiet">No tool: the Planner writes it from the other results.</p>`}
          <dl class="or-kv"><dt>Needs</dt><dd>${list(p.needs)}</dd><dt>Feeds</dt><dd>${list(feeds(k))}</dd></dl>
          <div><span class="or-lab" id="${pre}-a">Assigned to</span><div class="or-tray" role="radiogroup" aria-labelledby="${pre}-a"${fixed ? ' aria-disabled="true"' : ""}>
            ${Object.entries(AGENTS).map(([key, g]) => `<button type="button" class="or-opt" role="radio" data-act="who" data-who="${key}" aria-checked="${key === t.who}" tabindex="${key === t.who ? 0 : -1}">${glyph(g.role)}${g.name}</button>`).join("")}</div></div>
          <div class="or-acts">${t.state === "cancelled" ? `<button type="button" class="btn" data-act="restore">Restore branch</button>`
            : t.state === "done" ? "" : `<button type="button" class="btn" data-act="cancel">Cancel branch</button>`}
            ${stuck ? `<button type="button" class="btn" data-tone="accent" data-act="retry">Retry <kbd aria-hidden="true">R</kbd></button>` : ""}</div>
          ${br.length && t.state !== "cancelled" && t.state !== "done" ? `<p class="or-note">Cancelling also stops ${ids(br)}.</p>` : ""}
        </div>`;
      }
      function renderDetail() {
        if (!T[sel]) return;
        const a = document.activeElement, inSide = host.contains(a) && a.closest && (a.closest(".or-side") || a.closest(".or-more"));
        const act = inSide && a.dataset ? a.dataset.act : null, swap = { cancel: "restore", restore: "cancel" }[act];
        const keys = act === "who" ? [`[data-act="who"][data-who="${a.dataset.who}"]`] : act ? [swap && `[data-act="${swap}"]`, `[data-act="${act}"]`].filter(Boolean) : [];
        const where = inSide ? (a.closest(".or-side") ? "side" : "more") : null;
        side.innerHTML = detailHtml(sel, id + "-s");
        board.querySelectorAll(".or-more").forEach((m) => (m.innerHTML = ""));
        if (!tile) { const m = cell(sel) && cell(sel).querySelector(".or-more"); if (m) m.innerHTML = detailHtml(sel, id + "-m"); }
        if (inSide) {
          const scope = where === "side" ? side : cell(sel) && cell(sel).querySelector(".or-more");
          const el = (scope && keys.map((k) => scope.querySelector(k)).find(Boolean)) || cell(sel).querySelector(".or-task");
          el.focus({ preventScroll: true });
        }
      }
      function select(k, focus) {
        sel = k; marks(); renderDetail();
        if (focus) cell(k).querySelector(".or-task").focus();
      }

      /* The clock. */
      function change(t, msg) { paint(t); if (msg) say(msg); if (t.id === sel) renderDetail(); }
      function startReady() {
        tasks().forEach((t) => { if (t.state === "waiting" && ready(t)) { t.state = "running"; change(t); } });
      }
      function advance(dt) {
        if (phase !== "working") return;
        simT += dt;
        tasks().forEach((t) => {
          if (t.state !== "running") return;
          const th = thr(t);
          t.p = Math.min(th, t.p + dt / t.p0.d); cost += dt * 0.021;
          if (t.p >= th - 1e-6) {
            if (th < 1) { t.state = t.p0.stuck; change(t, `#${t.id} ${t.p0.name}: ${WORD[t.state].toLowerCase()}. ${t.p0.why}.`); }
            else { t.state = "done"; t.p = 1; results.push(t.id); t.fresh = true; change(t, `#${t.id} done: ${t.p0.ok}`); merge(); }
          } else progress(t);
          if (t.id === sel && t.state === "running") { const pc = host.querySelectorAll(".or-pct"); pc.forEach((e) => (e.textContent = `${Math.round(t.p * 100)}% · ${AGENTS[t.who].name} is on it`)); }
        });
        startReady();
        if (tasks().every((t) => t.state === "done" || t.state === "cancelled")) { phase = "merged"; merge(); say("Every task is back. The Planner merged them into pull request #318."); }
        figures();
      }
      function stepToNext() {
        if (phase !== "working") return;
        startReady();
        const run = tasks().filter((t) => t.state === "running");
        if (!run.length) { figures(); return; }
        const dt = Math.min(...run.map((t) => (thr(t) - t.p) * t.p0.d));
        advance(dt + 1e-4);
      }

      /* Steering. */
      function retry(t) {
        if (!(t.state === "blocked" || t.state === "failed")) return;
        if (t.state === "failed") t.p = 0;
        t.tries++; t.state = ready(t) ? "running" : "waiting";
        change(t, `Retrying #${t.id} ${t.p0.name}`); figures();
      }
      function reassign(t, who) {
        if (t.state === "done" || t.state === "cancelled" || t.who === who) return;
        t.who = who; t.p = 0; t.tries = Math.max(2, t.tries + 1);
        t.state = ready(t) ? "running" : "waiting";
        change(t, `#${t.id} reassigned to the ${AGENTS[who].name}, starting over`); figures();
      }
      function cancel(t) {
        const gone = branch(t.id).filter((x) => T[x].state !== "done");
        gone.forEach((x) => { T[x].state = "cancelled"; paint(T[x]); });
        say(`Cancelled ${ids(gone)}`);
        renderDetail(); merge();
        if (tasks().every((x) => x.state === "done" || x.state === "cancelled")) { phase = "merged"; merge(); }
        figures();
      }
      function restore(t) {
        const back = branch(t.id).filter((x) => T[x].state === "cancelled");
        back.forEach((x) => { T[x].state = "waiting"; T[x].p = 0; paint(T[x]); });
        if (phase === "merged") phase = "working";
        startReady(); say(`Restored ${ids(back)}`);
        renderDetail(); merge(); figures();
      }
      function open() { phase = "opened"; merge(); figures(); say("Opened pull request #318"); }

      on(host, "click", (e) => {
        const card = e.target.closest(".or-task"); if (card) { select(+card.dataset.id); return; }
        const b = e.target.closest("[data-act]"); if (!b) return;
        const t = T[sel];
        if (b.dataset.act === "retry") retry(t);
        else if (b.dataset.act === "cancel") cancel(t);
        else if (b.dataset.act === "restore") restore(t);
        else if (b.dataset.act === "who") { if (!b.closest('[aria-disabled="true"]')) reassign(t, b.dataset.who); }
        else if (b.dataset.act === "open") { open(); const a = $(".or-pr .btn"); if (b === document.activeElement || e.detail === 0) a.focus(); }
        else if (b.dataset.act === "again") planAgain(true);
      });
      on(host, "keydown", (e) => {
        const card = e.target.closest && e.target.closest(".or-task");
        if (card) {
          const k = +card.dataset.id, p = PLAN[k - 1], col = WAVES[p.wave], i = col.indexOf(k);
          let to = null;
          if (e.key === "ArrowDown") to = col[Math.min(col.length - 1, i + 1)];
          if (e.key === "ArrowUp") to = col[Math.max(0, i - 1)];
          if (e.key === "ArrowRight" && p.wave < 2) { const c = WAVES[p.wave + 1]; to = c[Math.min(c.length - 1, i)]; }
          if (e.key === "ArrowLeft" && p.wave > 0) { const c = WAVES[p.wave - 1]; to = c[Math.min(c.length - 1, i)]; }
          if (e.key === "Home") to = 1; if (e.key === "End") to = 7;
          if (to !== null) { e.preventDefault(); select(to, true); return; }
        }
        const r = e.target.closest && e.target.closest('[role="radio"]');
        if (r) {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (d && !r.closest('[aria-disabled="true"]')) {
            e.preventDefault(); const keys = Object.keys(AGENTS), n = keys[(keys.indexOf(r.dataset.who) + d + 4) % 4];
            const inSide = !!r.closest(".or-side");
            reassign(T[sel], n);
            const g = inSide ? side : cell(sel).querySelector(".or-more");
            const el = g && g.querySelector(`[data-who="${n}"]`); if (el) el.focus();
            return;
          }
        }
        if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === "n" || e.key === "N") { if (!next.disabled) { e.preventDefault(); stepToNext(); } }
        if (e.key === "r" || e.key === "R") { const t = T[sel]; if (t && (t.state === "blocked" || t.state === "failed")) { e.preventDefault(); retry(t); } }
      });
      on(next, "click", stepToNext);
      ctx.onHand(() => { handed = true; host.querySelectorAll(".is-down").forEach((b) => b.classList.remove("is-down")); });

      /* States: loading, empty (the goal), the plan landing, the run. */
      function reset() { T = {}; PLAN.forEach((p) => (T[p.id] = { id: p.id, p0: p, who: p.who, state: "waiting", p: 0, tries: 1, fresh: false })); simT = 0; cost = 0; results = []; sel = 1; }
      function loading() {
        halt(); reset(); phase = "loading"; side.innerHTML = "";
        board.setAttribute("aria-busy", "true");
        board.innerHTML = [2, 3, 2, 1].map((n, i) => `<div class="or-col" aria-hidden="true"><span class="or-sk" style="width:${i === 3 ? 50 : 60}%"></span>${Array.from({ length: n }, (_, j) => `<div class="or-skc"><span class="or-sk" style="width:24px"></span><span class="or-sk" style="width:${70 + ((i + j) * 13) % 25}%"></span><span class="or-sk" style="width:45%"></span></div>`).join("")}</div>`).join("");
        side.innerHTML = `<div class="or-d"><span class="or-sk" style="width:70%"></span><span class="or-sk" style="height:56px"></span><span class="or-sk" style="width:50%"></span></div>`;
        figures();
        later(reduced ? 0 : 900, empty);
      }
      function empty() {
        board.removeAttribute("aria-busy"); phase = "empty"; figures();
        board.innerHTML = `<div class="or-empty"><b>No plan yet</b><p>Give the Planner a goal. It splits it into tasks, sends each to an agent or a tool, and merges what comes back.</p>
          <label for="${id}-g">Goal</label><div class="or-row"><input id="${id}-g" value="${GOAL}"><button type="button" class="btn" data-tone="accent" data-act="plan">Plan it</button></div></div>`;
        side.innerHTML = `<p class="or-quiet">Pick a task to see its call and steer it.</p>`;
        const btn = board.querySelector('[data-act="plan"]'), inp = board.querySelector("input");
        on(btn, "click", () => { const g = inp.value.trim(); if (g) $(".or-title h3").textContent = g; plan(btn === document.activeElement); });
        on(inp, "keydown", (e) => { if (e.key === "Enter") btn.click(); });
        if (!handed && !reduced) later(1800, () => { if (handed) return; btn.classList.add("is-down"); later(120, () => { btn.classList.remove("is-down"); if (!handed) plan(false); }); });
      }
      function plan(focus) {
        reset(); build(); phase = "working";
        /* The plan lands: once per view, the waves settle from above, a column after another. */
        if (!reduced) board.querySelectorAll(".or-col").forEach((c, i) => { c.style.animation = `or-land var(--dur-expressive) var(--ease-expressive) both`; c.style.animationDelay = `calc(${i} * var(--stagger))`; });
        tasks().forEach(paint); startReady(); marks(); renderDetail(); merge(); figures();
        say("The Planner split the goal into 7 tasks in 3 waves. Wave 1 is running.");
        if (focus) cell(1).querySelector(".or-task").focus();
      }
      function planAgain(focus) { if (tile) { plan(false); return; } loading(); if (focus) later(reduced ? 0 : 950, () => { const i = board.querySelector("input"); if (i) i.focus(); }); }

      /* The ghost runs the clock and steps in where a person would, until a hand. */
      ctx.loop((dt) => { if (!handed && !reduced && phase === "working") advance(dt); });
      const ghostPress = (pick, fn, ms) => later(ms, () => {
        if (handed) return; const b = pick(); if (!b) { busy = 0; return; }
        b.classList.add("is-down"); later(120, () => { b.classList.remove("is-down"); busy = 0; if (!handed) fn(); });
      });
      const watch = ctx.every(300, () => {
        if (handed || reduced || busy) return;
        const stuck = tasks().find((t) => t.state === "blocked" || t.state === "failed");
        if (phase === "working" && stuck) {
          busy = 1;
          later(1400, () => { if (handed) return; select(stuck.id); ghostPress(() => (tile ? null : side.querySelector('[data-act="retry"]')) || { classList: { add() {}, remove() {} } }, () => retry(stuck), 1300); });
        } else if (phase === "merged") { busy = 1; ghostPress(() => $(".or-pr .btn"), open, 2400); }
        else if (phase === "opened") { busy = 1; later(3000, () => { busy = 0; if (!handed) { loops++; tile ? plan(false) : loading(); } }); }
      });

      if (reduced) {
        /* Still: wave 1 back, the toggle running, the migration blocked and open. */
        reset(); build(); phase = "working";
        Object.assign(T[1], { state: "done", p: 1 }); Object.assign(T[2], { state: "done", p: 1 }); results = [1, 2];
        Object.assign(T[3], { state: "running", p: 0.6 }); Object.assign(T[4], { state: "blocked", p: 0.45 }); Object.assign(T[5], { state: "running", p: 0.35 });
        simT = 9; cost = 0.24; sel = 4;
        tasks().forEach(paint); marks(); renderDetail(); merge(); figures();
      } else if (tile) plan(false);
      else loading();
      return { destroy() { halt(); clearInterval(watch); } };
    },
  });
})();
