/* Permissions, in Press: one workspace's rules for what each agent may do, per tool and scope, the requests waiting for
   more, and the record of what was decided.
   Depth is the decision. Every rule is a real choice (Never, Ask, Allow), so it sits in a tray with its standing answer
   raised out of it; a request nobody has decided yet stands raised whole off the card, the one thing waiting for a
   hand; once decided it is printed flat into History, a line on the card. Nothing else is raised but buttons.
   The agents are a choice too (the one you are setting), each drawn by its glyph from agent-team (Planner bars,
   Researcher one cap, Coder bricks, Reviewer a 3×3 grid) in the neutral ink; people are their names with an initial;
   tools are their mono names. Spend is the one limit, so it is the one slot: today's spend filling toward the cap.
   States: loading (a quiet skeleton), working, waiting on you (requests), a save that fails (the vercel connection
   expired, Reconnect), empty (Planner has no rules yet: start from the workspace defaults), and done (nothing waiting).
   A ghost walks them until a hand arrives; after that the person drives: arrows inside each tray, A and D answer the
   request in front, focus lands on the next thing to decide. */
(function () {
  const S = ".fs-screen-permissions";
  const OPTS = [["never", "Never"], ["ask", "Ask"], ["allow", "Allow"]];
  const WORD = { never: "Never", ask: "Ask", allow: "Allow" };
  const SCOPES = [
    { k: "read", name: "Read repo", tool: "github", fact: "acme/billing-api, every branch" },
    { k: "write", name: "Write repo", tool: "github", fact: "Push agent/* branches, open pull requests" },
    { k: "run", name: "Run commands", tool: "npm", fact: "Scripts in package.json" },
    { k: "db", name: "Query database", tool: "postgres", fact: "billing_staging, read only" },
    { k: "net", name: "Network", tool: "fetch", fact: "Hosts outside the workspace" },
    { k: "deploy", name: "Deploy", tool: "vercel", fact: "Preview deployments" },
  ];
  const AGENTS0 = [
    { k: "coder", name: "Coder", role: "build", rules: { read: "allow", write: "allow", run: "ask", db: "ask", net: "never", deploy: "ask" }, cap: 20, spent: 7.4 },
    { k: "reviewer", name: "Reviewer", role: "review", rules: { read: "allow", write: "never", run: "allow", db: "never", net: "never", deploy: "never" }, cap: 5, spent: 1.12 },
    { k: "researcher", name: "Researcher", role: "search", rules: { read: "allow", write: "never", run: "never", db: "allow", net: "ask", deploy: "never" }, cap: 10, spent: 9.1 },
    { k: "planner", name: "Planner", role: "plan", rules: null, cap: 5, spent: 0 },
  ];
  const DEFAULTS = { read: "allow", write: "ask", run: "ask", db: "ask", net: "never", deploy: "never" };
  const REQUESTS0 = [
    { id: 1, agent: "coder", scope: "run", ask: "wants to run a command", code: "npm run migrate -- --env=staging", why: "Run commands is set to Ask", age: "2m", always: "Always allow Coder to run commands", short: "npm run migrate" },
    { id: 2, agent: "researcher", scope: "net", ask: "wants to fetch a page outside the workspace", code: "GET https://docs.stripe.com/api/invoices", why: "Network is set to Ask", age: "6m", always: "Always allow Researcher on the network", short: "docs.stripe.com" },
    { id: 3, agent: "researcher", scope: "spend", ask: "wants to spend past its cap", code: "$9.10 of $10.00 today · next step about $1.40", why: "Spend is capped at $10.00 a day", age: "11m", raise: 15, short: "Raise cap to $15.00" },
  ];
  const HISTORY0 = [
    { who: "Nick", text: "allowed Coder to run <code>npm test</code>, once", when: "09:58" },
    { agent: "reviewer", text: "Reviewer was stopped: Write repo is Never <code>git push origin main</code>", when: "09:31" },
    { who: "Nick", text: "denied Researcher reading <code>~/notes/pricing.md</code>", when: "09:14" },
    { who: "Maya", text: "set Coder's Network to Never", when: "Yesterday" },
  ];
  /* The agents' glyphs, after agent-team and agent-queue: the same objects in a small tray, in the neutral ink. */
  const SHAPES = {
    plan: [[0, 1, 14, 2.6], [0, 5.7, 9, 2.6], [0, 10.4, 12, 2.6]],
    search: [[4.5, 4.5, 5, 5]],
    build: [[0, 0.5, 6.2, 3.6], [7.8, 0.5, 6.2, 3.6], [0, 5.2, 2.4, 3.6], [4, 5.2, 6, 3.6], [11.6, 5.2, 2.4, 3.6], [0, 9.9, 6.2, 3.6], [7.8, 9.9, 6.2, 3.6]],
    review: Array.from({ length: 9 }, (_, i) => [(i % 3) * 5.2, Math.floor(i / 3) * 5.2, 3.6, 3.6]),
  };
  const glyph = (role) => `<svg class="gl" viewBox="0 0 20 20" aria-hidden="true"><rect class="fr" x="0.5" y="0.5" width="19" height="19" rx="4"/>`
    + SHAPES[role].map(([x, y, w, h]) => `<rect class="bk" x="${3 + x}" y="${3 + y}" width="${w}" height="${h}" rx="0.6"/>`).join("") + `</svg>`;
  const usd = (n) => "$" + n.toFixed(2);
  const plain = (h) => h.replace(/<[^>]+>/g, "");
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const SETTLE = { duration: 529, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" };
  const GLIDE = { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)", fill: "backwards" };
  let uid = 0;

  FlatPlayer.register({
    slug: "screen-permissions",
    title: "Permissions",
    tagline: "What each agent may do, what it asks for, and what was decided.",
    css: `
${S} .pm { width: 100%; max-width: 1168px; min-width: 0; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  font-family: var(--font); color: var(--fg); display: grid; grid-template-rows: auto 1fr }
${S} code { font: 400 12px/18px var(--mono); letter-spacing: -0.02em; overflow-wrap: anywhere }
${S} .gl { flex: none; width: 20px; height: 20px; display: block }
${S} .gl .fr { fill: var(--tray) } ${S} .gl .bk { fill: var(--fg-muted) }
/* Header: what it is, where, one figure. */
${S} .pm-head { display: flex; align-items: center; justify-content: space-between; gap: 8px 16px; flex-wrap: wrap; padding: 16px 20px; box-shadow: 0 1px 0 var(--line) }
${S} .pm-title { display: flex; align-items: baseline; gap: 4px 12px; flex-wrap: wrap; min-width: 0 }
${S} .pm-title h3 { margin: 0; font: 500 18px/28px var(--font); letter-spacing: -0.015em }
${S} .pm-where { font-size: 13px; color: var(--fg-muted) }
${S} .pm-fig { margin: 0; font-size: 14px; line-height: 22px; color: var(--fg-muted); white-space: nowrap }
${S} .pm-fig b { font-weight: 500; color: var(--fg) }
/* Body: agents | rules | waiting and history. */
${S} .pm-body { display: grid; min-width: 0; grid-template-columns: 200px minmax(0, 1fr) 340px; grid-template-areas: "agents rules side"; align-items: start }
${S} .pm-col { min-width: 0; padding: 20px }
${S} .pm-agents-col { grid-area: agents; padding-right: 0 }
${S} .pm-rules { grid-area: rules }
${S} .pm-side { grid-area: side; display: grid; gap: 24px; align-self: stretch; box-shadow: -1px 0 0 var(--line) }
${S} .pm-h { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 0 0 12px; min-width: 0 }
${S} .pm-h h4 { margin: 0; font: 500 14px/22px var(--font) }
${S} .pm-h span { font-size: 13px; color: var(--fg-muted); white-space: nowrap }
${S} .pm-label { margin: 0 0 8px; font: 600 12px/16px var(--font); color: var(--fg-muted) }
/* The agents: a choice, so a tray; the agent you are setting is raised out of it. */
${S} .pm-agents { position: relative; display: grid; gap: 2px; padding: 4px; border-radius: var(--r-surface); background: var(--tray); box-shadow: var(--tray-shade) }
${S} .pm-apick { position: absolute; left: 4px; right: 4px; top: 4px; height: 52px; border-radius: var(--r-control); background: var(--block); box-shadow: var(--highlight), var(--block-lift);
  transform: translateY(calc(var(--i, 0) * 54px)); transition: transform var(--dur-responsive) var(--ease-responsive) }
${S} .pm-agent { position: relative; display: grid; grid-template-columns: 20px minmax(0, 1fr); align-items: center; column-gap: 10px; height: 52px; padding: 0 10px; border: 0; border-radius: var(--r-control);
  background: none; text-align: left; cursor: pointer; color: var(--fg); font: inherit }
${S} .pm-agent:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
${S} .pm-agent b { display: block; font-weight: 500; font-size: 13px; line-height: 18px }
${S} .pm-agent small { display: block; font-size: 12px; line-height: 16px; color: var(--fg-muted) }
/* A rule: its scope in words, its tool in mono, and its answer in a tray. */
${S} .pm-list { list-style: none; margin: 0; padding: 0 }
${S} .pm-rule { display: grid; grid-template-columns: minmax(0, 1fr) 216px; align-items: center; column-gap: 16px; row-gap: 8px; padding: 12px 0; box-shadow: 0 -1px 0 var(--line) }
${S} .pm-rule:first-child { box-shadow: none; padding-top: 4px }
${S} .pm-rn { display: grid; min-width: 0 }
${S} .pm-rn b { font-weight: 500; font-size: 14px; line-height: 20px }
${S} .pm-fact { font-size: 13px; line-height: 18px; color: var(--fg-muted); min-height: 18px }
${S} .pm-fact code { color: var(--fg) }
${S} .pm-fact[data-s="ok"] { color: var(--success) }
${S} .pm-fact[data-s="bad"] { color: var(--danger) }
${S} .pm-fix { grid-column: 1 / -1; display: flex; align-items: center; gap: 12px; flex-wrap: wrap }
${S} .pm-fix[hidden] { display: none }
${S} .pm-seg { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); height: 32px; padding: 2px; border-radius: var(--r-control); background: var(--tray); box-shadow: var(--tray-shade) }
${S} .pm-pick { position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / 3); border-radius: calc(var(--r-control) - 2px); background: var(--block);
  box-shadow: var(--highlight), var(--block-lift); transform: translateX(calc(var(--i, 1) * 100%)); transition: transform var(--dur-responsive) var(--ease-responsive) }
${S} .pm-seg button { position: relative; min-width: 0; padding: 0 4px; border: 0; border-radius: calc(var(--r-control) - 2px); background: none; cursor: pointer;
  font: 500 13px var(--font); color: var(--fg-muted); transition: color var(--dur-instant) var(--ease-out) }
${S} .pm-seg button[aria-checked="true"] { color: var(--fg) }
${S} .pm-seg button:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
/* Spend: the one limit, so the one slot, today's spend filling toward the cap; the cap itself is typed, so cut in. */
${S} .pm-spend .pm-rn { gap: 6px }
${S} .pm-slot { position: relative; height: 6px; border-radius: 3px; background: var(--slot); overflow: hidden; max-width: 320px }
${S} .pm-slot::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade) }
${S} .pm-slot i { position: absolute; inset: 0; background: var(--slot-fill); box-shadow: var(--slot-fill-shade); transform: translateX(calc((var(--f, 0) - 1) * 100%));
  transition: transform var(--dur-responsive) var(--ease-responsive) }
${S} .pm-field { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border-radius: var(--r-control); background: var(--cut);
  box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control); font-size: 13px; color: var(--fg-muted); cursor: text }
${S} .pm-field:focus-within { outline: 2px solid var(--focus); outline-offset: 2px }
${S} .pm-field input { flex: 1; min-width: 0; width: 100%; border: 0; padding: 0; background: none; color: var(--fg); font: 400 14px var(--font); font-variant-numeric: tabular-nums; outline: none }
/* Empty: what to do first. */
${S} .pm-empty { display: grid; justify-items: start; gap: 4px; padding: 24px 0; max-width: 46ch }
${S} .pm-empty b { font-weight: 500; font-size: 14px }
${S} .pm-empty p { margin: 0 0 12px; font-size: 13px; color: var(--fg-muted) }
/* Buttons: blocks, no outline. Allow is the one accent fill. */
${S} .pm-btn { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border: 0; border-radius: var(--r-control); cursor: pointer;
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font); white-space: nowrap;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
${S} .pm-btn:hover { background: var(--surface-2) }
${S} .pm-btn:active, ${S} .pm-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
${S} .pm-btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
${S} .pm-btn[data-tone="accent"]:hover { background: var(--accent-hover) }
${S} .pm-btn:disabled { opacity: 0.5; cursor: default }
${S} .pm-btn kbd { font: 400 12px/1 var(--mono); opacity: 0.7 }
/* The request in front of you: undecided, so raised whole. */
${S} .rq { padding: 12px; border-radius: var(--r-control); background: var(--block); box-shadow: var(--highlight), var(--block-lift); outline: none }
${S} .rq-who { display: flex; align-items: flex-start; gap: 8px; font-size: 14px; line-height: 20px }
${S} .rq-who b { font-weight: 500 } ${S} .rq-who span { color: var(--fg-muted) }
${S} .rq-cut { display: block; margin-top: 10px; padding: 8px 10px; border-radius: var(--r-control); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control);
  font: 400 13px/20px var(--mono); color: var(--fg); overflow-wrap: anywhere }
${S} .rq-why { margin: 8px 0 0; font-size: 12px; line-height: 16px; color: var(--fg-muted) }
${S} .rq-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; margin-top: 12px }
${S} .rq-acts { display: flex; gap: 8px; margin-left: auto }
${S} .chk { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 13px; line-height: 18px; cursor: pointer }
${S} .chk input { appearance: none; -webkit-appearance: none; flex: none; margin: 0; width: 16px; height: 16px; border-radius: var(--r-control); background: var(--cut);
  box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control); display: grid; place-items: center; cursor: pointer; transition: background-color var(--dur-instant) var(--ease-out) }
${S} .chk input:checked { background: var(--fg); box-shadow: inset 0 0 0 1px var(--fg) }
${S} .chk input:checked::after { content: ""; width: 8px; height: 4px; border: solid var(--canvas); border-width: 0 0 1.5px 1.5px; transform: translateY(-1px) rotate(-45deg) }
${S} .rq-rest { list-style: none; margin: 4px 0 0; padding: 0 }
${S} .rq-rest li { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; align-items: center; column-gap: 8px; min-height: 40px; padding: 8px 12px 8px; font-size: 13px; line-height: 18px; color: var(--fg-muted) }
${S} .rq-rest li + li { box-shadow: 0 -1px 0 var(--line) }
${S} .rq-rest b { font-weight: 500; color: var(--fg); margin-right: 6px }
${S} .age { font-size: 12px; color: var(--fg-muted); white-space: nowrap }
${S} .rq-none { padding: 12px 0 4px }
${S} .rq-none b { display: block; font-weight: 500; font-size: 14px } ${S} .rq-none p { margin: 2px 0 0; font-size: 13px; color: var(--fg-muted) }
/* History: decided, so printed flat on the card. */
${S} .hs { list-style: none; margin: 0; padding: 0 }
${S} .hs li { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; column-gap: 10px; padding: 8px 0; font-size: 13px; line-height: 18px; box-shadow: 0 -1px 0 var(--line) }
${S} .hs li:first-child { box-shadow: none; padding-top: 0 }
${S} .hs .tx { min-width: 0; color: var(--fg-muted) } ${S} .hs .tx b { font-weight: 500; color: var(--fg) }
${S} .who { width: 20px; height: 20px; border-radius: var(--r-pill); display: grid; place-items: center; background: var(--surface-3); color: var(--fg); font: 500 11px/1 var(--font) }
/* Loading: a quiet skeleton, the shape of what is coming. */
${S} .sk { display: block; border-radius: var(--r-control); background: var(--surface-2) }
${S} .sk-agents { display: grid; gap: 6px } ${S} .sk-agents .sk { height: 52px }
${S} .sk-rule { display: grid; grid-template-columns: minmax(0, 1fr) 216px; gap: 16px; padding: 14px 0; box-shadow: 0 -1px 0 var(--line) }
${S} .sk-rule:first-child { box-shadow: none } ${S} .sk-lines { display: grid; gap: 6px } ${S} .sk-lines .sk:first-child { height: 14px; width: 40% } ${S} .sk-lines .sk:last-child { height: 12px; width: 70% }
${S} .sk-rule > .sk { height: 32px } ${S} .sk-block { height: 160px } ${S} .sk-hs { display: grid; gap: 10px; margin-top: 24px } ${S} .sk-hs .sk { height: 14px }
@media (prefers-reduced-motion: no-preference) { ${S} .sk { animation: pm-breathe 1.6s ease-in-out infinite alternate } }
@keyframes pm-breathe { to { opacity: 0.55 } }
/* Medium: agents across the top, rules and the side stacked beside each other no longer. */
@container (max-width: 959px) {
  ${S} .pm-body { grid-template-columns: minmax(0, 1fr); grid-template-areas: "agents" "side" "rules" }
  ${S} .pm-agents-col { padding: 20px 20px 0 }
  ${S} .pm-side { box-shadow: none; padding-bottom: 0 }
  ${S} .pm-history { order: 2 }
  ${S} .pm-agents { grid-template-columns: repeat(4, minmax(0, 1fr)) }
  ${S} .pm-apick { right: auto; bottom: 4px; height: auto; width: calc((100% - 8px - 6px) / 4); transform: translateX(calc(var(--i, 0) * (100% + 2px))) }
  ${S} .pm-agent { height: 60px; grid-template-columns: minmax(0, 1fr); justify-items: center; row-gap: 6px; padding: 8px 2px; text-align: center }
  ${S} .pm-agent small { display: none }
  ${S} .sk-agents { grid-template-columns: repeat(4, 1fr) } ${S} .sk-agents .sk { height: 60px }
}
@container (min-width: 600px) and (max-width: 959px) {
  ${S} .pm-body { grid-template-columns: minmax(0, 1fr) 300px; grid-template-areas: "agents agents" "rules side" }
  ${S} .pm-side { box-shadow: -1px 0 0 var(--line); padding-bottom: 20px }
  ${S} .pm-rule { grid-template-columns: minmax(0, 1fr) }
  ${S} .sk-rule { grid-template-columns: minmax(0, 1fr) }
}
@container (max-width: 599px) {
  ${S} .pm-head { padding: 14px 16px } ${S} .pm-col { padding: 16px } ${S} .pm-agents-col { padding: 16px 16px 0 }
  ${S} .pm-side { padding-bottom: 8px } ${S} .pm-history { display: none }
  ${S} .pm-body { grid-template-areas: "agents" "side" "rules" "history" }
  ${S} .pm-rule { grid-template-columns: minmax(0, 1fr) } ${S} .sk-rule { grid-template-columns: minmax(0, 1fr) }
  ${S} .pm-hist-phone { display: block !important; grid-area: history; padding-top: 0 }
  ${S} .rq-acts { margin-left: 0 } ${S} .rq-foot { flex-direction: column; align-items: stretch } ${S} .rq-acts .pm-btn { flex: 1; justify-content: center }
  ${S} .pm-btn kbd { display: none } ${S} .pm-rules > .pm-h span { display: none }
}
${S} .pm-hist-phone { display: none }
@container (min-width: 960px) { ${S}:not(.is-tile) .pm { min-height: 632px } }
${S} [hidden] { display: none !important }
/* The tile: the heart only, the Coder's rules in their trays and what waits. */
${S}.is-tile .pm { width: min(100%, 310px); grid-template-rows: auto auto }
${S}.is-tile .pm-head { padding: 10px 12px } ${S}.is-tile .pm-title h3 { font-size: 14px; line-height: 20px } ${S}.is-tile .pm-where { display: none }
${S}.is-tile .pm-fig { font-size: 13px; line-height: 20px }
${S}.is-tile .pm-agents-col, ${S}.is-tile .pm-side, ${S}.is-tile .pm-hist-phone, ${S}.is-tile .pm-rules > .pm-h, ${S}.is-tile .pm-rule[data-k="write"], ${S}.is-tile .pm-rule[data-k="read"], ${S}.is-tile .pm-rule[data-k="db"], ${S}.is-tile .pm-spend { display: none !important }
${S}.is-tile .pm-col { padding: 8px 12px 10px }
${S}.is-tile .pm-rule { grid-template-columns: minmax(0, 1fr) 132px; padding: 7px 0; column-gap: 8px }
${S}.is-tile .pm-rule:first-child { padding-top: 2px }
${S}.is-tile .pm-rn b { font-size: 13px; line-height: 18px } ${S}.is-tile .pm-fact { font-size: 12px; line-height: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
${S}.is-tile .pm-seg { height: 28px } ${S}.is-tile .pm-seg button { font-size: 12px }
${S}.is-tile .pm-fix, ${S}.is-tile .pm-fx { display: none }
${S}.is-tile .sk-rule { grid-template-columns: minmax(0, 1fr) 132px; padding: 9px 0 }
@media (forced-colors: active) { ${S} .pm-agents, ${S} .pm-seg, ${S} .rq, ${S} .pm-btn, ${S} .pm-slot { border: 1px solid CanvasText } ${S} [aria-checked="true"], ${S} [aria-selected="true"] { outline: 2px solid Highlight } }
`,
    mount(host, ctx) {
      const id = "pm" + ++uid, tile = ctx.tile, reduced = ctx.reduced();
      const on = (el, t, f) => el.addEventListener(t, f, { signal: ctx.signal });
      host.innerHTML = `
<section class="pm" aria-labelledby="${id}-h">
  <header class="pm-head">
    <div class="pm-title"><h3 id="${id}-h">Permissions</h3><span class="pm-where">acme / billing-api</span></div>
    <p class="pm-fig" aria-live="off"></p>
  </header>
  <div class="pm-body"></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const $ = (s, r = host) => r.querySelector(s);
      const body = $(".pm-body"), fig = $(".pm-fig"), live = $("[role=status]");
      let agents, requests, history, sel, vercelOk, ghost = !reduced, timers = [], rows = {}, tabs = [], loaded = false;
      const later = (ms, fn) => { const t = ctx.after(ms, fn); timers.push(t); return t; };
      const halt = () => { timers.forEach(clearTimeout); timers = []; };
      const say = (t) => { live.textContent = t; };
      const A = (k) => agents.find((a) => a.k === k);

      function skeleton() {
        loaded = false;
        fig.innerHTML = "&nbsp;";
        body.setAttribute("aria-busy", "true");
        body.innerHTML = `
<div class="pm-col pm-agents-col" aria-hidden="true"><div class="sk-agents">${"<i class='sk'></i>".repeat(4)}</div></div>
<div class="pm-col pm-rules" aria-hidden="true"><p class="pm-label">Loading rules</p>${SCOPES.slice(0, 5).map((s) => `<div class="sk-rule pm-rule" data-k="${s.k}"><span class="sk-lines"><i class="sk"></i><i class="sk"></i></span><i class="sk"></i></div>`).join("")}</div>
<div class="pm-col pm-side" aria-hidden="true"><i class="sk sk-block"></i><div class="sk-hs">${"<i class='sk'></i>".repeat(4)}</div></div>`;
        say("Loading permissions");
      }

      function build() {
        loaded = true;
        body.removeAttribute("aria-busy");
        body.innerHTML = `
<div class="pm-col pm-agents-col">
  <p class="pm-label" id="${id}-al">Agents</p>
  <div class="pm-agents" role="tablist" aria-labelledby="${id}-al" aria-orientation="vertical"><span class="pm-apick" aria-hidden="true"></span>
    ${agents.map((a, i) => `<button class="pm-agent" type="button" role="tab" id="${id}-t${i}" aria-controls="${id}-p" aria-selected="false" tabindex="-1">${glyph(a.role)}<span><b>${a.name}</b><small></small></span></button>`).join("")}
  </div>
</div>
<div class="pm-col pm-rules" role="tabpanel" id="${id}-p">
  <div class="pm-h"><h4 tabindex="-1"></h4><span>Applies from its next step</span></div>
  <ul class="pm-list">
    ${SCOPES.map((s) => `<li class="pm-rule" data-k="${s.k}">
      <div class="pm-rn"><b id="${id}-r${s.k}">${s.name}</b><span class="pm-fact"></span></div>
      <div class="pm-seg" role="radiogroup" aria-labelledby="${id}-r${s.k}"><span class="pm-pick" aria-hidden="true"></span>${OPTS.map(([v, w]) => `<button type="button" role="radio" data-v="${v}" aria-checked="false" tabindex="-1">${w}</button>`).join("")}</div>
      ${s.k === "deploy" ? `<div class="pm-fix" hidden><button type="button" class="pm-btn" data-a="reconnect">Reconnect <code>${s.tool}</code></button></div>` : ""}
    </li>`).join("")}
    <li class="pm-rule pm-spend" data-k="spend">
      <div class="pm-rn"><b id="${id}-rs">Spend up to</b><span class="pm-fact"></span><span class="pm-slot" aria-hidden="true"><i></i></span></div>
      <label class="pm-field" title="Daily cap in dollars">$<input type="text" inputmode="decimal" aria-labelledby="${id}-rs" aria-describedby="${id}-sd" autocomplete="off" spellcheck="false"><span id="${id}-sd">a day</span></label>
    </li>
  </ul>
  <div class="pm-empty" hidden><b></b><p></p><button type="button" class="pm-btn" data-a="defaults">Use workspace defaults</button></div>
</div>
<div class="pm-col pm-side">
  <section aria-labelledby="${id}-wh"><div class="pm-h"><h4 id="${id}-wh">Waiting for you</h4><span class="rq-count"></span></div><div class="rq-top"></div><ul class="rq-rest" aria-label="Also waiting"></ul></section>
  <section class="pm-history" aria-labelledby="${id}-hh"><div class="pm-h"><h4 id="${id}-hh">History</h4><span>Today</span></div><ul class="hs"></ul></section>
</div>
<section class="pm-col pm-hist-phone" aria-labelledby="${id}-hh2"><div class="pm-h"><h4 id="${id}-hh2">History</h4><span>Today</span></div><ul class="hs"></ul></section>`;
        tabs = [...body.querySelectorAll(".pm-agent")];
        rows = {};
        body.querySelectorAll(".pm-rule").forEach((li) => { rows[li.dataset.k] = { li, fact: $(".pm-fact", li), seg: $(".pm-seg", li), fix: $(".pm-fix", li), token: 0 }; });
        tabs.forEach((t, i) => on(t, "click", () => select(i)));
        on($(".pm-agents", body), "keydown", (e) => {
          const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
          if (d) { e.preventDefault(); select((sel + d + 4) % 4, true); }
          else if (e.key === "Home" || e.key === "End") { e.preventDefault(); select(e.key === "Home" ? 0 : 3, true); }
        });
        SCOPES.forEach((s) => {
          const seg = rows[s.k].seg;
          on(seg, "click", (e) => { const b = e.target.closest("[data-v]"); if (b) setRule(agents[sel], s.k, b.dataset.v); });
          on(seg, "keydown", (e) => {
            const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!d) return;
            e.preventDefault();
            const cur = OPTS.findIndex(([v]) => v === agents[sel].rules[s.k]);
            const v = OPTS[(cur + d + 3) % 3][0];
            setRule(agents[sel], s.k, v);
            seg.querySelector(`[data-v="${v}"]`).focus();
          });
        });
        on(rows.deploy.fix, "click", () => reconnect());
        const input = $(".pm-field input", body);
        const commit = () => {
          const a = agents[sel]; if (!a.rules) return;
          const n = Math.round(parseFloat(input.value.replace(/[$,\s]/g, "")) * 100) / 100;
          if (!(n > 0 && n <= 500)) { input.value = a.cap.toFixed(2); flash("spend", "A cap is between $0.01 and $500.00 a day", "bad"); say("Not saved: a cap is between $0.01 and $500.00 a day"); return; }
          if (n === a.cap) { input.value = a.cap.toFixed(2); return; }
          a.cap = n; input.value = n.toFixed(2); paintSpend(); flash("spend", "Saved", "ok");
          log({ who: "Nick", text: `set ${a.name}'s spend cap to ${usd(n)} a day` });
          say(`${a.name} may spend up to ${usd(n)} a day`);
        };
        on(input, "change", commit);
        on(input, "keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } });
        on($(".pm-empty .pm-btn", body), "click", () => useDefaults());
        on($(".rq-top", body), "click", (e) => { const b = e.target.closest("[data-a]"); if (b) answer(b.dataset.a); });
        select(sel, false, true);
        paintRequests(false); paintHistory(); paintTabs();
        if (!reduced && !tile) {
          const parts = [$(".pm-agents-col", body), $(".pm-rules > .pm-h", body), ...body.querySelectorAll(".pm-rule"), $(".pm-side > section", body), $(".pm-history", body)];
          parts.forEach((el, i) => el && el.animate && el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: Math.min(i, 9) * 40 }, SETTLE)));
        } else if (!reduced && tile) {
          body.querySelectorAll(".pm-rule").forEach((el, i) => el.animate && el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: i * 40 }, SETTLE)));
        }
        say(`Permissions loaded. ${requests.length} waiting for you.`);
      }

      const tally = (a) => {
        if (!a.rules) return "No rules yet";
        const c = { allow: 0, ask: 0, never: 0 };
        Object.values(a.rules).forEach((v) => c[v]++);
        const parts = [c.ask && `${c.ask} ask`, c.never && `${c.never} never`].filter(Boolean);
        return parts.length ? parts.join(", ") : "Allowed everything";
      };
      function paintTabs() {
        if (!loaded) return;
        tabs.forEach((t, i) => { const a = agents[i]; t.querySelector("small").textContent = tally(a); t.setAttribute("aria-label", `${a.name}, ${tally(a)}`); });
        const n = requests.length;
        fig.innerHTML = n ? `<b>${n}</b> waiting for you` : "Nothing waiting";
      }
      function factFor(s) { return `<code>${s.tool}</code><span class="pm-fx"> · ${esc(s.fact)}</span>`; }
      function paintSeg(k, v) {
        const r = rows[k]; if (!r) return;
        const i = OPTS.findIndex(([x]) => x === v);
        r.seg.querySelector(".pm-pick").style.setProperty("--i", i);
        r.seg.querySelectorAll("[data-v]").forEach((b) => { const c = b.dataset.v === v; b.setAttribute("aria-checked", String(c)); b.tabIndex = c ? 0 : -1; });
      }
      function paintSpend() {
        const a = agents[sel], r = rows.spend; if (!r) return;
        if (r.token === 0 || !r.busy) r.fact.innerHTML = `Today ${usd(a.spent)} of ${usd(a.cap)}${a.spent / a.cap >= 0.9 ? " · near the cap" : ""}`;
        r.li.querySelector(".pm-slot").style.setProperty("--f", Math.min(1, a.spent / a.cap).toFixed(3));
        const input = r.li.querySelector("input"); if (document.activeElement !== input) input.value = a.cap.toFixed(2);
      }
      function select(i, focus, first) {
        const prevEmpty = !first && agents[sel] && !agents[sel].rules;
        sel = i; const a = agents[i];
        if (!loaded) return;
        $(".pm-apick", body).style.setProperty("--i", i);
        tabs.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
        if (focus) tabs[i].focus();
        $(".pm-rules", body).setAttribute("aria-labelledby", tabs[i].id);
        $(".pm-rules > .pm-h h4", body).textContent = `What ${a.name} may do`;
        const list = $(".pm-list", body), empty = $(".pm-empty", body);
        list.hidden = !a.rules; empty.hidden = !!a.rules;
        if (!a.rules) {
          empty.querySelector("b").textContent = `No rules for ${a.name} yet`;
          empty.querySelector("p").textContent = `Until you set some, ${a.name} asks before it reads, writes or runs anything. Start from the workspace defaults, then change what you need.`;
        } else {
          SCOPES.forEach((s) => { const r = rows[s.k]; if (!r.busy) { r.fact.removeAttribute("data-s"); r.fact.innerHTML = factFor(s); } if (!r.failed) paintSeg(s.k, a.rules[s.k]); });
          paintSpend();
          if (prevEmpty && !reduced) list.querySelectorAll(".pm-rule").forEach((el, k) => el.animate && el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: k * 40 }, GLIDE)));
        }
      }
      /* A row's fact line says what just happened to it, then goes back to what the rule covers. */
      function flash(k, text, tone, ms = 1600) {
        const r = rows[k]; if (!r) return;
        const t = ++r.token; r.busy = true;
        r.fact.dataset.s = tone || ""; r.fact.textContent = text;
        if (ms) later(ms, () => { if (r.token !== t) return; r.busy = false; r.fact.removeAttribute("data-s"); const s = SCOPES.find((x) => x.k === k); if (s) r.fact.innerHTML = factFor(s); else paintSpend(); });
      }
      let pending = null;
      function setRule(a, k, v, quiet) {
        if (!a.rules || a.rules[k] === v) return;
        const s = SCOPES.find((x) => x.k === k), old = a.rules[k], r = rows[k];
        const shown = agents[sel] === a;
        if (a.k === "coder" && k === "deploy" && !vercelOk) {
          if (shown) { paintSeg(k, v); flash(k, "Saving…", "", 0); }
          later(reduced ? 0 : 520, () => {
            r.failed = true; pending = { a, k, v };
            if (agents[sel] === a) { paintSeg(k, old); flash(k, "Couldn't save: the vercel connection expired", "bad", 0); r.fix.hidden = false; }
            say(`Couldn't save ${s.name} for ${a.name}: the vercel connection expired. Reconnect vercel to try again.`);
          });
          return;
        }
        a.rules[k] = v;
        if (shown) { paintSeg(k, v); flash(k, "Saving…", "", 0); later(reduced ? 0 : 360, () => flash(k, "Saved", "ok")); }
        paintTabs();
        if (!quiet) { log({ who: "Nick", text: `set ${a.name}'s ${s.name} to ${WORD[v]}` }); say(`${a.name}: ${s.name} set to ${WORD[v]}`); }
      }
      function reconnect() {
        const r = rows.deploy; if (!pending) return;
        r.fix.hidden = true; flash("deploy", "Reconnecting vercel…", "", 0);
        say("Reconnecting vercel");
        later(reduced ? 0 : 800, () => {
          vercelOk = true; r.failed = false;
          const { a, k, v } = pending; pending = null;
          log({ who: "Nick", text: "reconnected <code>vercel</code>" }, false);
          r.busy = false; setRule(a, k, v);
          if (host.contains(document.activeElement) || document.activeElement === document.body) { const b = r.seg.querySelector('[aria-checked="true"]'); if (b && !tile) b.focus({ preventScroll: true }); }
        });
      }
      function useDefaults() {
        const a = agents[sel]; if (a.rules) return;
        a.rules = Object.assign({}, DEFAULTS); a.cap = 5;
        select(sel, false);
        paintTabs();
        log({ who: "Nick", text: `gave ${a.name} the workspace defaults` });
        say(`${a.name} now has the workspace defaults: ${tally(a)}`);
        const first = rows.read.seg.querySelector('[aria-checked="true"]');
        if (first && host.contains(document.activeElement)) first.focus({ preventScroll: true });
      }

      let n = 0;
      function paintRequests(arrive) {
        if (!loaded) return;
        const top = $(".rq-top", body), rest = $(".rq-rest", body), r = requests[0];
        $(".rq-count", body).textContent = requests.length ? `${requests.length} ${requests.length === 1 ? "request" : "requests"}` : "";
        if (!r) {
          top.innerHTML = `<div class="rq-none" tabindex="-1"><b>Nothing waiting</b><p>Agents ask here when a rule says Ask, or when they reach a cap.</p></div>`;
        } else {
          const a = A(r.agent), c = ++n;
          top.innerHTML = `<div class="rq" role="group" aria-label="${esc(a.name + " " + r.ask)}">
  <div class="rq-who">${glyph(a.role)}<p style="margin:0"><b>${a.name}</b> <span>${esc(r.ask)}</span></p></div>
  <code class="rq-cut" id="${id}-q${c}">${esc(r.code)}</code>
  <p class="rq-why">${esc(r.why)} · asked ${r.age} ago</p>
  <div class="rq-foot">${r.always ? `<label class="chk"><input type="checkbox">${esc(r.always)}</label>` : ""}
    <div class="rq-acts"><button type="button" class="pm-btn" data-a="deny" aria-keyshortcuts="D" aria-describedby="${id}-q${c}">Deny <kbd aria-hidden="true">D</kbd></button><button type="button" class="pm-btn" data-tone="accent" data-a="allow" aria-keyshortcuts="A" aria-describedby="${id}-q${c}">${r.raise ? "Raise to " + usd(r.raise) : "Allow once"} <kbd aria-hidden="true">A</kbd></button></div></div>
</div>`;
          if (arrive && !reduced) { const el = top.firstChild; el.animate && el.animate([{ opacity: 0.4, transform: "translateY(12px) scale(0.98)" }, { opacity: 1, transform: "none" }], GLIDE); }
        }
        rest.innerHTML = requests.slice(1).map((q) => { const a = A(q.agent); return `<li>${glyph(a.role)}<span><b>${a.name}</b>${esc(q.short)}</span><span class="age">${q.age}</span></li>`; }).join("");
        rest.hidden = requests.length < 2;
      }
      function log(e, arrive = true) {
        history.unshift(Object.assign({ when: "Just now" }, e));
        history = history.slice(0, 6);
        paintHistory(arrive);
      }
      function paintHistory(arrive) {
        if (!loaded) return;
        body.querySelectorAll(".hs").forEach((ul) => {
          ul.innerHTML = history.map((h) => `<li>${h.agent ? glyph(A(h.agent).role) : `<span class="who" aria-hidden="true">${h.who[0]}</span>`}<span class="tx">${h.who ? `<b>${h.who}</b> ` : ""}${h.text}</span><span class="age">${h.when}</span></li>`).join("");
          if (arrive && !reduced && ul.firstChild && ul.firstChild.animate) ul.firstChild.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], GLIDE);
        });
      }
      let busy = false;
      function answer(kind) {
        const r = requests[0]; if (!r || busy || !loaded) return;
        const card = $(".rq", body), a = A(r.agent);
        const box = card.querySelector("input"), always = box && box.checked && kind === "allow";
        const hadFocus = host.contains(document.activeElement);
        busy = true;
        if (kind === "allow") {
          if (r.raise) { a.cap = r.raise; if (agents[sel] === a) paintSpend(); log({ who: "Nick", text: `raised ${a.name}'s cap to ${usd(r.raise)} a day` }); }
          else if (always) { log({ who: "Nick", text: `allowed ${a.name} <code>${esc(r.short)}</code> and set ${SCOPES.find((s) => s.k === r.scope).name} to Allow` }); setRule(a, r.scope, "allow", true); }
          else log({ who: "Nick", text: `allowed ${a.name} <code>${esc(r.short)}</code>, once` });
        } else log({ who: "Nick", text: `denied ${a.name} <code>${esc(r.short)}</code>` });
        const left = requests.length - 1;
        say(`${kind === "allow" ? (r.raise ? "Raised" : "Allowed") : "Denied"}: ${a.name}, ${r.short}. ${left ? left + " waiting" : "Nothing else waiting"}.`);
        const next = () => {
          busy = false; requests.shift(); paintRequests(true); paintTabs();
          if (hadFocus) { const t = $(".rq-top [data-a='allow'], .rq-top .rq-none", body); if (t) t.focus({ preventScroll: true }); }
        };
        if (reduced || !card.animate) next();
        else card.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-8px) scale(0.98)" }], { duration: 150, easing: "ease-out", fill: "forwards" }).finished.then(next, next);
      }
      on(host, "keydown", (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !loaded) return;
        if (e.target.closest && e.target.closest("input:not([type=checkbox])")) return;
        const k = e.key.toLowerCase(); if ((k !== "a" && k !== "d") || !requests.length) return;
        e.preventDefault();
        const b = $(`.rq-top [data-a="${k === "a" ? "allow" : "deny"}"]`, body);
        if (b) { b.classList.add("is-down"); ctx.after(100, () => b.classList.remove("is-down")); }
        answer(k === "a" ? "allow" : "deny");
      });

      function reset() {
        agents = AGENTS0.map((a) => Object.assign({}, a, { rules: a.rules && Object.assign({}, a.rules) }));
        requests = REQUESTS0.slice(); history = HISTORY0.slice(); sel = 0; vercelOk = !!tile; pending = null;
      }
      /* The ghost: a person's afternoon in this screen, then a reload. The first hand ends it for good. */
      const press = (el, fn) => { if (!ghost || !el) return; el.classList.add("is-down"); later(130, () => { el.classList.remove("is-down"); if (ghost) fn(); }); };
      const seg = (k, v) => rows[k] && rows[k].seg.querySelector(`[data-v="${v}"]`);
      function walk() {
        if (!ghost) return;
        const P = tile ? [
          [1600, () => setRule(agents[0], "run", "allow", true)], [1800, () => setRule(agents[0], "net", "ask", true)],
          [1800, () => setRule(agents[0], "deploy", "allow", true)], [1800, () => setRule(agents[0], "run", "ask", true)],
          [1800, () => setRule(agents[0], "net", "never", true)], [1800, () => setRule(agents[0], "deploy", "ask", true)],
        ] : [
          [1500, () => setRule(agents[0], "run", "allow")],
          [2000, () => setRule(agents[0], "deploy", "allow")],
          [2400, () => press($(".pm-fix .pm-btn", rows.deploy.li), reconnect)],
          [2200, () => press($(".rq-top [data-a=allow]", body), () => answer("allow"))],
          [2000, () => press($(".rq-top [data-a=deny]", body), () => answer("deny"))],
          [1800, () => select(2)],
          [1600, () => press($(".rq-top [data-a=allow]", body), () => answer("allow"))],
          [2000, () => select(3)],
          [1800, () => press($(".pm-empty .pm-btn", body), useDefaults)],
          [2200, () => select(0)],
          [3200, () => run()],
        ];
        let at = 0;
        P.forEach(([ms, fn]) => { at += ms; later(at, () => { if (ghost) fn(); }); });
        if (tile) later(at + 1800, () => { if (ghost) walk(); });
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
