/* Run handoffs, in Press: one agent run as the work passing from hand to hand. Depth means possession: whoever holds
   the work right now is raised, and nothing else is. The run is a ledger, one row per handoff, read as a sentence
   (who, what they handed on, to whom), never lanes and arrows. What changed hands is a small tab in each row: the tab
   in the newest row is the work itself, raised as a block; every tab before it has been handed on and lies flush on
   the card. Beside the ledger, the cast (the person, the agents by their glyphs, the tools by their mono names) with
   how long each held the work, and one raised block under the holder that moves from name to name on the responsive
   spring as the work passes. The selected handoff opens on the right: exactly what changed hands (the brief, the plan,
   the files, the diff, the build log). When the work reaches Nick the row asks in place: Approve (the one accent) or
   Request changes. The deploy can fail and be retried. Loading is a quiet skeleton, empty asks for the brief. A ghost
   runs the run until a hand; after that Next step passes the work on, one handoff at a press. */
(function () {
  const ACTORS = {
    nick: { name: "Nick", kind: "person", init: "N" },
    planner: { name: "Planner", kind: "agent", role: "plan" },
    researcher: { name: "Researcher", kind: "agent", role: "search" },
    github: { name: "github", kind: "tool" },
    coder: { name: "Coder", kind: "agent", role: "build" },
    npm: { name: "npm", kind: "tool" },
    reviewer: { name: "Reviewer", kind: "agent", role: "review" },
    vercel: { name: "vercel", kind: "tool" },
  };
  const CAST = Object.keys(ACTORS);
  /* The glyphs, drawn as agent-queue draws them: the agent's tray and its blocks, in neutral ink. */
  const SHAPES = {
    plan: [[0, 1, 14, 2.6], [0, 5.7, 9, 2.6], [0, 10.4, 12, 2.6]],
    search: [[4.5, 4.5, 5, 5]],
    build: [[0, 0.5, 6.2, 3.6], [7.8, 0.5, 6.2, 3.6], [0, 5.2, 2.4, 3.6], [4, 5.2, 6, 3.6], [11.6, 5.2, 2.4, 3.6], [0, 9.9, 6.2, 3.6], [7.8, 9.9, 6.2, 3.6]],
    review: Array.from({ length: 9 }, (_, i) => [(i % 3) * 5.2, Math.floor(i / 3) * 5.2, 3.6, 3.6]),
  };
  const glyph = (role) => `<svg class="ho-gl" viewBox="0 0 20 20" aria-hidden="true"><rect class="fr" x="0.5" y="0.5" width="19" height="19" rx="4"/>`
    + SHAPES[role].map(([x, y, w, h]) => `<rect class="bk" x="${3 + x}" y="${3 + y}" width="${w}" height="${h}" rx="0.6"/>`).join("") + `</svg>`;
  const mark = (k) => { const a = ACTORS[k]; return a.kind === "agent" ? glyph(a.role) : a.kind === "person" ? `<span class="ho-pm" aria-hidden="true">${a.init}</span>` : ""; };
  const who = (k) => { const a = ACTORS[k]; return `<span class="ho-who" data-kind="${a.kind}">${mark(k)}${a.kind === "tool" ? `<code>${a.name}</code>` : `<b>${a.name}</b>`}</span>`; };

  const BRIEF = "Add a monthly and yearly toggle to /pricing. Yearly saves two months. Keep the FAQ as it is.";
  const files = (rows) => `<ul class="ho-files">${rows.map(([p, n]) => `<li><code>${p}</code><span>${n}</span></li>`).join("")}</ul>`;
  const kv = (rows) => `<dl class="ho-kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
  /* Every handoff the run can make. dt is seconds after the one before; cost in dollars. */
  const H = {
    brief: { from: "nick", to: "planner", dt: 2, cost: 0, what: "Brief", fact: (b) => b,
      detail: (b) => `<p class="ho-quote">${b}</p>${kv([["Repository", "<code>acme/web</code>"], ["Branch", "<code>main</code>"]])}` },
    plan: { from: "planner", to: "researcher", dt: 17, cost: 0.06, what: "Plan, 4 tasks", fact: "Read the pricing code, build, test, review",
      detail: `<ol class="ho-ol"><li>Read the pricing page and the plan data</li><li>Build the toggle and the yearly prices</li><li>Run the pricing tests</li><li>Review the diff before it ships</li></ol>` },
    ask: { from: "researcher", to: "github", dt: 8, cost: 0.01, what: "Read request", fact: "app/pricing/, lib/plans.ts, docs/pricing.md", mono: true,
      detail: `<p>Asked for two folders and one doc in <code>acme/web@main</code>.</p>${files([["app/pricing/", "folder"], ["lib/plans.ts", "file"], ["docs/pricing.md", "doc"]])}` },
    read: { from: "github", to: "researcher", dt: 2, cost: 0, what: "6 files", fact: "812 lines from acme/web@main",
      detail: files([["app/pricing/page.tsx", "214 lines"], ["app/pricing/plan-card.tsx", "131 lines"], ["app/pricing/faq.tsx", "188 lines"], ["lib/plans.ts", "96 lines"], ["lib/format-price.ts", "41 lines"], ["docs/pricing.md", "142 lines"]]) },
    notes: { from: "researcher", to: "coder", dt: 34, cost: 0.12, what: "Notes", fact: "Prices are monthly only, set in lib/plans.ts",
      detail: `<ul class="ho-ul"><li>Prices are monthly only, set in <code>lib/plans.ts</code></li><li><code>formatPrice()</code> already takes an interval</li><li>The FAQ is static: leave <code>faq.tsx</code> alone</li></ul>` },
    test: { from: "coder", to: "npm", dt: 157, cost: 0.31, what: "Test run", fact: "npm test -- pricing", mono: true,
      detail: `<pre class="ho-cmd">npm test -- pricing</pre>${kv([["Where", "<code>acme/web</code>, branch <code>pricing-yearly</code>"]])}` },
    passed: { from: "npm", to: "coder", dt: 32, cost: 0, what: "31 of 31 passed", fact: "In 32s, no snapshots changed",
      detail: files([["tests/pricing.test.ts", "18 passed"], ["tests/plan-card.test.tsx", "13 passed"]]) },
    diff: { from: "coder", to: "reviewer", dt: 8, cost: 0.04, what: "Diff", fact: "+128 −34 in 5 files",
      detail: files([["app/pricing/page.tsx", "+52 −18"], ["app/pricing/toggle.tsx", "+41 −0"], ["app/pricing/plan-card.tsx", "+19 −11"], ["lib/plans.ts", "+14 −5"], ["tests/pricing.test.ts", "+2 −0"]]) },
    approval: { from: "reviewer", to: "nick", dt: 91, cost: 0.18, what: "Approval request", fact: "Deploy acme/web@3f9c2a1 to production?", gate: "approve",
      detail: `<ul class="ho-ul"><li>The toggle is a radio group; arrow keys work</li><li>Yearly prices round to whole dollars</li><li>Two notes raised, both fixed by the Coder</li></ul>${kv([["Commit", "<code>3f9c2a1</code>"], ["Target", "Production"]])}` },
    changes: { from: "nick", to: "coder", dt: 24, cost: 0, what: "Changes", fact: "Make yearly the default",
      detail: `<p class="ho-quote">Make yearly the default, and say “2 months free” under the toggle.</p>` },
    diff2: { from: "coder", to: "reviewer", dt: 71, cost: 0.05, what: "Diff", fact: "+6 −2 in 1 file",
      detail: files([["app/pricing/toggle.tsx", "+6 −2"]]) },
    approval2: { from: "reviewer", to: "nick", dt: 40, cost: 0.03, what: "Approval request", fact: "Deploy acme/web@8d04e7b to production?", gate: "approve",
      detail: `<ul class="ho-ul"><li>Yearly is selected on load</li><li>“2 months free” sits under the toggle</li></ul>${kv([["Commit", "<code>8d04e7b</code>"], ["Target", "Production"]])}` },
    deploy: { from: "nick", to: "vercel", dt: 39, cost: 0, what: "Deploy", fact: "vercel deploy --prod", mono: true,
      detail: `<pre class="ho-cmd">vercel deploy --prod</pre>${kv([["Project", "<code>acme-web</code>"], ["Approved by", "Nick"]])}` },
    failed: { from: "vercel", to: "nick", dt: 78, cost: 0, what: "Build failed", fact: "npm install timed out after 300s", gate: "retry", bad: true,
      detail: `<pre class="ho-cmd">npm ERR! 503 Service Unavailable
  registry.npmjs.org/@acme%2fui
Error: Command "npm install" exited with 1</pre><p>Nothing changed in production.</p>` },
    again: { from: "nick", to: "vercel", dt: 26, cost: 0, what: "Deploy again", fact: "vercel deploy --prod", mono: true,
      detail: `<pre class="ho-cmd">vercel deploy --prod</pre>${kv([["Try", "2 of 2"]])}` },
    live: { from: "vercel", to: "nick", dt: 88, cost: 0, what: "Live", fact: "acme.com/pricing, built in 1m 28s", end: true,
      detail: kv([["Address", "<code>acme.com/pricing</code>"], ["Built in", "1m 28s"], ["Environment", "Production"]]) },
  };
  const BASE = 9 * 3600 + 41 * 60;
  const clock = (t) => { const s = BASE + t; return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  const dur = (s) => s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
  const money = (d) => "$" + d.toFixed(2);
  const strip = (h) => h.replace(/<[^>]+>/g, "");
  let uid = 0;

  FlatPlayer.register({
    slug: "screen-handoffs",
    title: "Run handoffs",
    tagline: "One run, the work passing from hand to hand.",
    css: `
.fs-screen-handoffs .ho { width: 100%; max-width: 1168px; min-width: 0; display: grid; grid-template-columns: 220px minmax(0, 1fr) 320px; grid-template-rows: auto 1fr;
  gap: 0; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); font-family: var(--font); min-height: 620px; overflow: hidden }
.fs-screen-handoffs .ho-in { animation: ho-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes ho-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-screen-handoffs code, .fs-screen-handoffs pre { font: 400 12.5px/18px var(--mono) }

/* Header: what, where, the key figures, the state and Next step. */
.fs-screen-handoffs .ho-head { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 16px 20px;
  box-shadow: 0 1px 0 var(--line) }
.fs-screen-handoffs .ho-title { min-width: 0 }
.fs-screen-handoffs .ho-title h3 { margin: 0; font: 500 18px/28px var(--font); letter-spacing: -0.015em }
.fs-screen-handoffs .ho-title p { margin: 0; font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-screen-handoffs .ho-figs { display: flex; align-items: center; gap: 24px; flex-wrap: wrap }
.fs-screen-handoffs .ho-fig { display: grid; font-size: 12px; line-height: 16px; color: var(--fg-muted) }
.fs-screen-handoffs .ho-fig b { font-size: 14px; line-height: 20px; font-weight: 500; color: var(--fg); font-variant-numeric: tabular-nums }
.fs-screen-handoffs .ho-state { min-width: 112px }
.fs-screen-handoffs .ho-state b[data-tone="bad"] { color: var(--danger) }

/* Buttons: blocks; the accent once. */
.fs-screen-handoffs .btn { all: unset; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 32px; padding: 0 14px;
  border-radius: var(--r-control); cursor: pointer; background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font);
  white-space: nowrap; -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-screen-handoffs .btn:hover { background: var(--surface-2) }
.fs-screen-handoffs .btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-screen-handoffs .btn:not([disabled]):active, .fs-screen-handoffs .btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-screen-handoffs .btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
.fs-screen-handoffs .btn[data-tone="accent"]:hover { background: var(--accent-hover) }
.fs-screen-handoffs .btn[disabled] { cursor: default; background: var(--surface-2); color: var(--fg-disabled); box-shadow: 0 0 0 1px var(--line) }
.fs-screen-handoffs .btn[hidden] { display: none }
.fs-screen-handoffs .btn kbd { font: 400 12px/1 var(--mono); opacity: 0.7 }

/* Actors: an agent by its glyph, a person by an initial in the ink, a tool by its mono name. */
.fs-screen-handoffs .ho-who { display: inline-flex; align-items: center; gap: 8px; min-width: 0; white-space: nowrap }
.fs-screen-handoffs .ho-who b { font-weight: 500 }
.fs-screen-handoffs .ho-who code { font-size: 13px }
.fs-screen-handoffs .ho-gl { flex: none; width: 20px; height: 20px; display: block }
.fs-screen-handoffs .ho-gl .fr { fill: var(--tray) } .fs-screen-handoffs .ho-gl .bk { fill: var(--fg-muted) }
.fs-screen-handoffs .ho-pm { flex: none; width: 20px; height: 20px; display: grid; place-items: center; border-radius: var(--r-pill); background: var(--surface-3);
  font: 600 11px/1 var(--font); color: var(--fg) }

/* The cast: who is in the run, how long each held the work; one block under the holder. */
.fs-screen-handoffs .ho-cast { padding: 12px; box-shadow: 1px 0 0 var(--line) }
.fs-screen-handoffs .ho-cast ul { position: relative; margin: 0; padding: 0; list-style: none; display: grid }
.fs-screen-handoffs .ho-cast h4, .fs-screen-handoffs .ho-side h4 { margin: 0 0 8px; padding: 4px 8px 0; font: 600 12px/16px var(--font); color: var(--fg-muted) }
.fs-screen-handoffs .ho-hold { position: absolute; left: 0; right: 0; top: 0; height: 52px; border-radius: var(--r-control); background: var(--block);
  box-shadow: var(--highlight), var(--block-lift); transform: translateY(calc(var(--k, 0) * 52px)); opacity: 0;
  transition: transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive) }
.fs-screen-handoffs .ho-hold.is-on { opacity: 1 }
.fs-screen-handoffs .ho-actor { position: relative; height: 52px; display: grid; align-content: center; gap: 0; padding: 0 10px; font-size: 14px; line-height: 20px }
.fs-screen-handoffs .ho-actor small { display: block; padding-left: 28px; font-size: 12px; line-height: 16px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-screen-handoffs .ho-actor[data-held="no"] .ho-who { color: var(--fg-muted) }
.fs-screen-handoffs .ho-cast .ho-who[data-kind="tool"], .fs-screen-handoffs .ho-pick > .ho-who[data-kind="tool"] { padding-left: 28px }
.fs-screen-handoffs .ho-actor[data-held="no"] .ho-who .bk { fill: var(--fg-disabled) }
.fs-screen-handoffs .ho-actor.is-holder small { color: var(--fg) }

/* The ledger: a handoff a row, a hairline between. */
.fs-screen-handoffs .ho-main { min-width: 0; display: grid; grid-template-rows: auto 1fr; padding: 12px 0 0 }
.fs-screen-handoffs .ho-cols { display: grid; grid-template-columns: 76px 128px minmax(0, 1fr) 140px; gap: 12px; padding: 4px 20px 8px; font: 600 12px/16px var(--font); color: var(--fg-muted) }
.fs-screen-handoffs .ho-list { list-style: none; margin: 0; padding: 0 0 12px; overflow: auto; max-height: 520px; outline: none }
.fs-screen-handoffs .ho-row { position: relative }
.fs-screen-handoffs .ho-row + .ho-row::before { content: ""; position: absolute; left: 20px; right: 20px; top: 0; height: 1px; background: var(--line) }
.fs-screen-handoffs .ho-row.is-new { animation: ho-drop var(--dur-responsive) var(--ease-responsive) both }
@keyframes ho-drop { from { opacity: 0; transform: translateY(-8px) } }
.fs-screen-handoffs .ho-pick { all: unset; box-sizing: border-box; width: 100%; display: grid; grid-template-columns: 76px 128px minmax(0, 1fr) 140px; gap: 12px; align-items: center;
  padding: 10px 20px; cursor: pointer; font-size: 14px; line-height: 20px; transition: background-color var(--dur-instant) var(--ease-out) }
.fs-screen-handoffs .ho-pick:hover { background: color-mix(in oklab, var(--surface-2) 60%, transparent) }
.fs-screen-handoffs .ho-row.is-current { background: var(--surface-2) }
.fs-screen-handoffs .ho-row.is-current .ho-pick:hover { background: none }
.fs-screen-handoffs .ho-pick:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px }
.fs-screen-handoffs .ho-time { color: var(--fg-muted); font-size: 13px; font-variant-numeric: tabular-nums }
.fs-screen-handoffs .ho-what { min-width: 0; display: grid; justify-items: start; gap: 4px }
.fs-screen-handoffs .ho-tab { display: inline-flex; align-items: center; height: 24px; padding: 0 8px; border-radius: var(--r-control); background: var(--surface-2); font-size: 13px; font-weight: 500;
  white-space: nowrap; transition: background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
.fs-screen-handoffs .ho-row.is-held .ho-tab { background: var(--block); box-shadow: var(--highlight), var(--block-lift) }
.fs-screen-handoffs .ho-row[data-bad] .ho-tab { color: var(--danger) }
.fs-screen-handoffs .ho-fact { font-size: 13px; line-height: 18px; color: var(--fg-muted); overflow-wrap: anywhere }
.fs-screen-handoffs .ho-fact.is-mono { font: 400 12.5px/18px var(--mono) }
.fs-screen-handoffs .ho-to { display: flex; align-items: center; gap: 6px; min-width: 0 }
.fs-screen-handoffs .ho-to > span:first-child { color: var(--fg-muted); font-size: 13px }
.fs-screen-handoffs .ho-more .ho-body { padding: 0 }
.fs-screen-handoffs .ho-gate { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 0 20px 14px calc(20px + 76px + 12px + 128px + 12px) }
.fs-screen-handoffs .ho-gate p { flex: 1 0 100%; margin: 0 0 4px; font-size: 13px; line-height: 18px; color: var(--fg) }
.fs-screen-handoffs .ho-more { display: none }

/* The open handoff. */
.fs-screen-handoffs .ho-side { min-width: 0; padding: 12px 20px 20px 12px; box-shadow: -1px 0 0 var(--line); display: grid; align-content: start; gap: 12px }
.fs-screen-handoffs .ho-side h4 { padding-left: 8px }
.fs-screen-handoffs .ho-detail { display: grid; gap: 12px }
.fs-screen-handoffs .ho-dhead { display: grid; gap: 4px; padding: 0 8px }
.fs-screen-handoffs .ho-dhead div { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 14px; line-height: 20px }
.fs-screen-handoffs .ho-dhead div > span:not(.ho-who) { color: var(--fg-muted) }
.fs-screen-handoffs .ho-dt { font-weight: 500; font-size: 14px; line-height: 20px }
.fs-screen-handoffs .ho-row[data-bad] .ho-dt, .fs-screen-handoffs .ho-dt[data-bad] { color: var(--danger) }
.fs-screen-handoffs .ho-dhead small { font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-screen-handoffs .ho-body { padding: 0 8px; font-size: 14px; line-height: 20px; display: grid; gap: 12px }
.fs-screen-handoffs .ho-body.is-in { animation: ho-fade var(--dur-responsive) var(--ease-responsive) both }
@keyframes ho-fade { from { opacity: 0 } }
.fs-screen-handoffs .ho-body p { margin: 0 }
.fs-screen-handoffs .ho-quote { padding: 10px 12px; border-radius: var(--r-control); background: var(--surface-2) }
.fs-screen-handoffs .ho-cmd { margin: 0; padding: 10px 12px; border-radius: var(--r-control); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control);
  white-space: pre-wrap; overflow-wrap: anywhere }
.fs-screen-handoffs .ho-files, .fs-screen-handoffs .ho-ul, .fs-screen-handoffs .ho-ol { margin: 0; padding: 0; list-style: none; display: grid }
.fs-screen-handoffs .ho-files li { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; box-shadow: 0 1px 0 var(--line) }
.fs-screen-handoffs .ho-files li code { overflow-wrap: anywhere; min-width: 0 }
.fs-screen-handoffs .ho-files li span { flex: none; font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-screen-handoffs .ho-ul li, .fs-screen-handoffs .ho-ol li { padding: 6px 0; box-shadow: 0 1px 0 var(--line) }
.fs-screen-handoffs .ho-ol { counter-reset: ho } .fs-screen-handoffs .ho-ol li { counter-increment: ho; display: grid; grid-template-columns: 20px 1fr }
.fs-screen-handoffs .ho-ol li::before { content: counter(ho); color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-screen-handoffs .ho-kv { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 4px 16px; font-size: 13px }
.fs-screen-handoffs .ho-kv dt { color: var(--fg-muted) } .fs-screen-handoffs .ho-kv dd { margin: 0; overflow-wrap: anywhere }

/* Loading and empty. */
.fs-screen-handoffs .ho-sk { display: block; height: 12px; border-radius: var(--r-control); background: var(--surface-2) }
.fs-screen-handoffs .ho-skrow { display: grid; grid-template-columns: 76px 128px minmax(0, 1fr) 140px; gap: 12px; align-items: center; padding: 18px 20px }
.fs-screen-handoffs .ho-empty { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; justify-items: start; max-width: 440px; margin: 40px auto; padding: 0 20px }
.fs-screen-handoffs .ho-empty b { font-weight: 500; font-size: 14px }
.fs-screen-handoffs .ho-empty p { margin: 0; color: var(--fg-muted); font-size: 13px; line-height: 18px }
.fs-screen-handoffs .ho-empty label { font: 600 12px/16px var(--font); color: var(--fg-muted) }
.fs-screen-handoffs .ho-empty textarea { width: 100%; min-height: 76px; resize: vertical; padding: 8px 10px; border: 0; border-radius: var(--r-control); background: var(--cut);
  box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control); color: var(--fg); font: 400 14px/20px var(--font) }
.fs-screen-handoffs .ho-empty textarea:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-screen-handoffs .ho-quiet { padding: 8px; color: var(--fg-muted); font-size: 13px; line-height: 18px }

/* Between a desk and a phone: the cast folds away; the holder is in the header. */
.fs-screen-handoffs .ho-holder { display: none }
@container (max-width: 980px) {
  .fs-screen-handoffs .ho { grid-template-columns: minmax(0, 1fr) 300px }
  .fs-screen-handoffs .ho-cast { display: none }
  .fs-screen-handoffs .ho-holder { display: grid }
}
/* A phone: one column; each handoff reads as two lines, the open one follows the ledger. */
@container (max-width: 640px) {
  .fs-screen-handoffs .ho { grid-template-columns: minmax(0, 1fr); min-height: 0 }
  .fs-screen-handoffs .ho-head { padding: 14px 16px; align-items: start; gap: 10px }
  .fs-screen-handoffs .ho-figs { gap: 8px 16px; width: 100% }
  .fs-screen-handoffs .ho-figs .btn { margin-left: auto }
  .fs-screen-handoffs .ho-state { min-width: 0 }
  .fs-screen-handoffs .ho-cols { display: none }
  .fs-screen-handoffs .ho-list { max-height: 430px }
  .fs-screen-handoffs .ho-side { display: none }
  .fs-screen-handoffs .ho-row.is-current .ho-more { display: grid; padding: 0 16px 14px }
  .fs-screen-handoffs .ho-more .ho-dhead { display: none }
  .fs-screen-handoffs .ho-pick { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "from time" "what what"; gap: 6px 12px; padding: 12px 16px }
  .fs-screen-handoffs .ho-pick > .ho-who { display: none }
  .fs-screen-handoffs .ho-time { grid-area: time }
  .fs-screen-handoffs .ho-what { grid-area: what }
  .fs-screen-handoffs .ho-to { grid-area: from; flex-wrap: wrap }
  .fs-screen-handoffs .ho-to > span:first-child { display: none }
  .fs-screen-handoffs .ho-to .ho-from { display: inline-flex }
  .fs-screen-handoffs .ho-row + .ho-row::before { left: 16px; right: 16px }
  .fs-screen-handoffs .ho-gate { padding: 0 16px 12px }
  .fs-screen-handoffs .ho-skrow { grid-template-columns: 1fr; padding: 14px 16px }
}
.fs-screen-handoffs .ho-from { display: none; align-items: center; gap: 6px }
.fs-screen-handoffs .ho-from > span:last-child { color: var(--fg-muted); font-size: 13px }

/* The tile: the heart, the newest handoffs and the work in hand. */
.fs-screen-handoffs.is-tile .ho { grid-template-columns: minmax(0, 1fr); width: min(100%, 320px); min-height: 0 }
.fs-screen-handoffs.is-tile .ho-cast, .fs-screen-handoffs.is-tile .ho-side, .fs-screen-handoffs.is-tile .ho-cols, .fs-screen-handoffs.is-tile .ho-figs .ho-fig:not(.ho-state),
.fs-screen-handoffs.is-tile .ho-figs .btn, .fs-screen-handoffs.is-tile .ho-title p, .fs-screen-handoffs.is-tile .ho-fact, .fs-screen-handoffs.is-tile .ho-gate,
.fs-screen-handoffs.is-tile .ho-row:not(.is-recent) { display: none }
.fs-screen-handoffs.is-tile .ho-head { padding: 10px 12px; flex-wrap: nowrap }
.fs-screen-handoffs.is-tile .ho-title h3 { font-size: 14px; line-height: 20px; white-space: nowrap }
.fs-screen-handoffs.is-tile .ho-state { min-width: 0; text-align: right }
.fs-screen-handoffs.is-tile .ho-main { padding: 0 }
.fs-screen-handoffs.is-tile .ho-list { padding: 0; overflow: hidden }
.fs-screen-handoffs.is-tile .ho-pick { grid-template-columns: auto auto minmax(0, 1fr); grid-template-areas: none; gap: 8px; padding: 9px 12px; font-size: 13px }
.fs-screen-handoffs.is-tile .ho-pick > * { grid-area: auto } .fs-screen-handoffs.is-tile .ho-pick > .ho-who { display: inline-flex }
.fs-screen-handoffs.is-tile .ho-pick > .ho-who[data-kind="tool"] { padding-left: 0 } .fs-screen-handoffs.is-tile .ho-to { flex-wrap: nowrap } .fs-screen-handoffs.is-tile .ho-to .ho-from { display: none }
.fs-screen-handoffs.is-tile .ho-pick[aria-current="true"] { background: none }
.fs-screen-handoffs.is-tile .ho-figs { flex-wrap: nowrap; width: auto }
.fs-screen-handoffs.is-tile .ho-state { display: block; font-size: 0 } .fs-screen-handoffs.is-tile .ho-state b { font-size: 13px; font-weight: 400; color: var(--fg-muted) }
.fs-screen-handoffs.is-tile .ho-time { display: none }
.fs-screen-handoffs.is-tile .ho-what { order: 2 } .fs-screen-handoffs.is-tile .ho-to { order: 3 } .fs-screen-handoffs.is-tile .ho-to > span:first-child { display: none }
.fs-screen-handoffs.is-tile .ho-row + .ho-row::before { left: 12px; right: 12px }
.fs-screen-handoffs.is-tile .ho-tab { font-size: 12px; height: 22px }
@media (forced-colors: active) { .fs-screen-handoffs .ho, .fs-screen-handoffs .btn, .fs-screen-handoffs .ho-tab, .fs-screen-handoffs .ho-hold { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), tile = ctx.tile, on = (el, t, f) => el.addEventListener(t, f, { signal: S });
      const id = "ho" + ++uid;
      host.innerHTML = `
<section class="ho" aria-labelledby="${id}-h">
  <header class="ho-head ho-in" style="--i:0">
    <div class="ho-title"><h3 id="${id}-h">Pricing page refresh</h3><p>acme / web · run #482 · started by Nick</p></div>
    <div class="ho-figs">
      <span class="ho-fig ho-holder">Holding<b class="ho-holdname">—</b></span>
      <span class="ho-fig">Handoffs<b class="ho-n">0</b></span>
      <span class="ho-fig">Time<b class="ho-t">0s</b></span>
      <span class="ho-fig">Cost<b class="ho-c">$0.00</b></span>
      <span class="ho-fig ho-state">State<b class="ho-word">Loading</b></span>
      <button type="button" class="btn ho-next" disabled>Next step <kbd aria-hidden="true">N</kbd></button>
    </div>
  </header>
  <div class="ho-cast ho-in" style="--i:1"><h4 id="${id}-c">Cast</h4><ul aria-labelledby="${id}-c"><span class="ho-hold" aria-hidden="true"></span>
    ${CAST.map((k) => `<li class="ho-actor" data-k="${k}" data-held="no">${who(k)}<small></small></li>`).join("")}</ul></div>
  <div class="ho-main ho-in" style="--i:2">
    <div class="ho-cols" aria-hidden="true"><span>Time</span><span>From</span><span>What changed hands</span><span>To</span></div>
    <ol class="ho-list" aria-label="Handoffs, in order"></ol>
  </div>
  <aside class="ho-side ho-in" style="--i:3" aria-labelledby="${id}-d"><h4 id="${id}-d">Handoff</h4><div class="ho-detail"></div></aside>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const list = $(".ho-list"), detail = $(".ho-detail"), live = $("[role=status]"), next = $(".ho-next"), word = $(".ho-word"), hold = $(".ho-hold");
      const actors = Object.fromEntries([...host.querySelectorAll(".ho-actor")].map((el) => [el.dataset.k, el]));
      if (reduced) host.querySelectorAll(".ho-in").forEach((el) => (el.style.animation = "none"));

      let phase = "loading", rows = [], queue = [], sel = -1, handed = false, ghost = 0, timers = [], loops = 0, brief = BRIEF, failFirst = true;
      const later = (ms, fn) => { const t = ctx.after(ms, fn); timers.push(t); return t; };
      const halt = () => { timers.forEach(clearTimeout); timers = []; clearTimeout(ghost); };
      const fact = (h) => (typeof h.fact === "function" ? h.fact(brief) : h.fact);
      const det = (h) => (typeof h.detail === "function" ? h.detail(brief) : h.detail);

      function setState(p, label, tone) {
        phase = p; word.textContent = label; if (tone) word.dataset.tone = tone; else delete word.dataset.tone;
        next.disabled = p !== "working";
        next.hidden = false;
      }
      function figures() {
        const last = rows[rows.length - 1];
        $(".ho-n").textContent = rows.length;
        $(".ho-t").textContent = dur(last ? last.t : 0);
        $(".ho-c").textContent = money(rows.reduce((s, r) => s + r.h.cost, 0));
        $(".ho-holdname").textContent = last ? ACTORS[last.h.to].name : "—";
      }
      function cast() {
        const last = rows[rows.length - 1], holder = last ? last.h.to : null;
        CAST.forEach((k, i) => {
          let held = 0, times = 0;
          rows.forEach((r, j) => { if (r.h.to !== k) return; times++; if (rows[j + 1]) held += rows[j + 1].t - r.t; });
          const el = actors[k]; el.classList.toggle("is-holder", k === holder);
          el.dataset.held = times || rows.some((r) => r.h.from === k) ? "yes" : "no";
          el.querySelector("small").textContent = k === holder ? (phase === "done" ? "Has the result" : "Holding the work now")
            : times ? `Held ${dur(held)}${times > 1 ? `, ${times} times` : ""}` : rows.some((r) => r.h.from === k) ? "Handed it on" : "Not yet";
          if (k === holder) hold.style.setProperty("--k", i);
        });
        hold.classList.toggle("is-on", !!holder);
      }
      function rowHtml(r, i) {
        const h = r.h;
        return `<button type="button" class="ho-pick" tabindex="-1" aria-label="${clock(r.t)}, ${ACTORS[h.from].name} handed ${strip(h.what)} to ${ACTORS[h.to].name}">
          <span class="ho-time">${clock(r.t)}</span>${who(h.from)}
          <span class="ho-what"><span class="ho-tab">${h.what}</span><span class="ho-fact${h.mono ? " is-mono" : ""}">${fact(h)}</span></span>
          <span class="ho-to"><span>to</span><span class="ho-from">${who(h.from)}<span>to</span></span>${who(h.to)}</span></button>`;
      }
      function paintRows() {
        const items = [...list.children];
        items.forEach((li, i) => {
          li.classList.toggle("is-held", i === rows.length - 1);
          li.classList.toggle("is-recent", i >= rows.length - 4);
          li.classList.toggle("is-current", i === sel && !tile);
          const b = li.querySelector(".ho-pick");
          b.tabIndex = i === sel ? 0 : -1;
          b.setAttribute("aria-current", String(i === sel));
        });
      }
      function gate(li, kind) {
        const g = document.createElement("div"); g.className = "ho-gate";
        if (kind === "approve") g.innerHTML = `<p>Nick, the Reviewer asks you to approve this deploy.</p><button type="button" class="btn" data-a="changes">Request changes</button><button type="button" class="btn" data-tone="accent" data-a="approve">Approve and deploy</button>`;
        else g.innerHTML = `<p>The build failed before it reached production.</p><button type="button" class="btn" data-tone="accent" data-a="retry">Retry deploy</button>`;
        li.appendChild(g);
        if (!tile) list.scrollTop = list.scrollHeight;
        g.querySelectorAll("button").forEach((b) => on(b, "click", () => act(b.dataset.a, b)));
      }
      function clearGates() { list.querySelectorAll(".ho-gate").forEach((g) => g.remove()); }

      function select(i, focus) {
        if (!rows.length) return;
        sel = Math.max(0, Math.min(rows.length - 1, i));
        paintRows();
        const r = rows[sel], h = r.h, nxt = rows[sel + 1];
        detail.innerHTML = `<div class="ho-dhead"><b class="ho-dt"${h.bad ? " data-bad" : ""}>${h.what}</b><div>${who(h.from)}<span>to</span>${who(h.to)}</div>
          <small>${clock(r.t)} · ${nxt ? `${ACTORS[h.to].name} held it ${dur(nxt.t - r.t)}` : phase === "done" ? "The end of the run" : `${ACTORS[h.to].name} holds it now`}</small></div>
          <div class="ho-body">${det(h)}</div>`;
        const body = detail.querySelector(".ho-body");
        list.querySelectorAll(".ho-more").forEach((m) => m.remove());
        if (!tile) { const m = document.createElement("div"); m.className = "ho-more"; m.innerHTML = `<div class="ho-body">${det(h)}</div>`;
          const li = list.children[sel], g = li.querySelector(".ho-gate"); li.insertBefore(m, g); }
        if (!reduced) { body.getBoundingClientRect(); body.classList.add("is-in"); }
        const btn = list.children[sel].querySelector(".ho-pick");
        if (focus) btn.focus();
        if (!tile) { const lr = list.getBoundingClientRect(), br = list.children[sel].getBoundingClientRect(); if (br.top < lr.top || br.bottom > lr.bottom) list.children[sel].scrollIntoView({ block: "nearest" }); }
      }
      function push(key) {
        const h = H[key], last = rows[rows.length - 1];
        const r = { h, t: (last ? last.t : 0) + h.dt };
        rows.push(r);
        const li = document.createElement("li"); li.className = "ho-row"; if (h.bad) li.dataset.bad = "";
        li.innerHTML = rowHtml(r, rows.length - 1);
        if (!reduced) li.classList.add("is-new");
        list.appendChild(li);
        const b = li.querySelector(".ho-pick");
        on(b, "click", () => select([...list.children].indexOf(li)));
        const following = sel === rows.length - 2 || sel < 0;
        const prev = list.children[rows.length - 2], had = !!prev && prev.contains(document.activeElement);
        if (following) select(rows.length - 1, had); else paintRows();
        if (tile) list.scrollTop = list.scrollHeight;
        figures(); cast();
        live.textContent = `${ACTORS[h.from].name} handed ${strip(h.what)} to ${ACTORS[h.to].name}`;
        if (h.gate === "approve") { gate(li, "approve"); setState("waiting", "Waiting for you"); live.textContent += ". Waiting for your approval."; }
        else if (h.gate === "retry") { gate(li, "retry"); setState("failed", "Failed", "bad"); live.textContent += ". The deploy failed."; }
        else if (h.end) { setState("done", "Done"); cast(); select(sel); live.textContent += ". The run is done."; next.hidden = false; next.disabled = false; next.innerHTML = "Run again"; }
        else setState("working", "Working");
        return h;
      }
      function step() {
        if (phase !== "working" || !queue.length) return;
        push(queue.shift());
        if (!handed) tick();
      }
      function tick() {
        clearTimeout(ghost);
        if (handed || phase !== "working") return;
        ghost = ctx.after(reduced ? 0 : 1150, step);
      }
      function act(a, from) {
        const wasFocus = from === document.activeElement, li = from.closest(".ho-row");
        clearGates();
        if (li) { sel = [...list.children].indexOf(li); paintRows(); }
        if (a === "approve") { queue = ["deploy", failFirst ? "failed" : "live"]; live.textContent = "Approved. Nick handed the deploy to vercel."; }
        if (a === "changes") { queue = ["changes", "diff2", "approval2"]; }
        if (a === "retry") { queue = ["again", "live"]; failFirst = false; }
        setState("working", "Working");
        if (wasFocus) list.children[sel].querySelector(".ho-pick").focus();
        step();
      }
      function ghostPress(sel, fn, ms) {
        if (handed || reduced) return;
        later(ms, () => { if (handed) return; const b = list.querySelector(sel) || host.querySelector(sel); if (!b) return; b.classList.add("is-down"); later(120, () => { b.classList.remove("is-down"); if (!handed) fn(b); }); });
      }

      /* States: loading, then empty (the brief), then the run. */
      function loading() {
        halt(); rows = []; queue = []; sel = -1; list.innerHTML = ""; detail.innerHTML = "";
        setState("loading", "Loading"); figures(); cast();
        next.innerHTML = `Next step <kbd aria-hidden="true">N</kbd>`;
        list.setAttribute("aria-busy", "true");
        list.innerHTML = Array.from({ length: 6 }, (_, i) => `<li class="ho-skrow" aria-hidden="true"><span class="ho-sk" style="width:56px"></span><span class="ho-sk" style="width:${70 + (i * 23) % 40}px"></span><span class="ho-sk" style="width:${40 + (i * 37) % 45}%"></span><span class="ho-sk" style="width:80px"></span></li>`).join("");
        detail.innerHTML = `<div class="ho-dhead"><span class="ho-sk" style="width:70%"></span></div><div class="ho-body"><span class="ho-sk"></span><span class="ho-sk" style="width:80%"></span><span class="ho-sk" style="width:60%"></span></div>`;
        later(reduced ? 0 : 900, empty);
      }
      function empty() {
        list.removeAttribute("aria-busy");
        setState("empty", "Not started");
        list.innerHTML = `<li class="ho-empty"><b>Nothing has changed hands yet</b><p>Write the brief and start the run. The Planner takes it first, then hands the work on.</p>
          <label for="${id}-b">Brief for the Planner</label><textarea id="${id}-b" rows="3">${brief}</textarea><button type="button" class="btn ho-start" data-tone="accent">Start run</button></li>`;
        detail.innerHTML = `<p class="ho-quiet">Pick a handoff to see exactly what changed hands.</p>`;
        const ta = list.querySelector("textarea"), st = list.querySelector(".ho-start");
        on(st, "click", () => { brief = ta.value.trim() || BRIEF; start(st === document.activeElement); });
        ghostPress(".ho-start", () => start(false), 1800);
      }
      function start(focus) {
        list.innerHTML = ""; rows = []; sel = -1;
        queue = ["plan", "ask", "read", "notes", "test", "passed", "diff", "approval"];
        setState("working", "Working");
        push("brief");
        if (focus) list.children[0].querySelector(".ho-pick").focus();
        tick();
      }
      /* The ghost decides what a person would, until a hand arrives. */
      let busy = 0;
      const watch = ctx.every(400, () => {
        if (handed || reduced || busy) return;
        if (phase === "waiting") { busy = 1; ghostPress('[data-a="approve"]', (b) => { busy = 0; act("approve", b); }, 2200); }
        else if (phase === "failed") { busy = 1; ghostPress('[data-a="retry"]', (b) => { busy = 0; act("retry", b); }, 2200); }
        else if (phase === "done") { busy = 1; later(3200, () => { busy = 0; if (!handed) { loops++; failFirst = loops % 2 === 0; brief = BRIEF; tile ? runTile() : loading(); } }); }
      });

      on(next, "click", () => { if (phase === "done") { failFirst = true; loading(); } else step(); });
      on(list, "keydown", (e) => {
        if (!e.target.classList || !e.target.classList.contains("ho-pick")) return;
        const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (d) { e.preventDefault(); select(sel + d, true); }
        else if (e.key === "Home" || e.key === "End") { e.preventDefault(); select(e.key === "Home" ? 0 : rows.length - 1, true); }
      });
      on(host, "keydown", (e) => {
        if ((e.key === "n" || e.key === "N") && !e.metaKey && !e.ctrlKey && !e.altKey && !/TEXTAREA|INPUT/.test(e.target.tagName) && phase === "working") { e.preventDefault(); step(); }
      });
      ctx.onHand(() => { handed = true; clearTimeout(ghost); host.querySelectorAll(".is-down").forEach((b) => b.classList.remove("is-down")); });

      /* A tile starts mid-run and keeps the work moving. */
      function runTile() {
        halt(); list.innerHTML = ""; rows = []; sel = -1;
        ["brief", "plan", "ask", "read"].forEach((k) => push(k));
        queue = ["notes", "test", "passed", "diff", "approval"];
        setState("working", "Working"); tick();
      }
      if (reduced) {
        /* Still: the work has reached Nick and waits for approval. */
        list.innerHTML = ""; setState("working", "Working");
        ["brief", "plan", "ask", "read", "notes", "test", "passed", "diff", "approval"].forEach((k) => push(k));
      } else if (tile) runTile();
      else loading();
      return { destroy() { halt(); clearInterval(watch); } };
    },
  });
})();
