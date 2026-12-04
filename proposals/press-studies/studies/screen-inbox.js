/* Inbox, in Press: everything a workspace's agents need from you, in one place: approvals, questions, finished runs to
   look at, failures. Depth is whose move it is. The item you are on stands raised out of the list as a block (your
   move, now); what still waits for you sits on the card, a hairline between; what you have answered is cut into the
   card, its outcome as a word (Approved, Answered, Retrying), back with the agent. The view (All, Approvals,
   Questions, Done) is a choice, so it sits in a tray, the chosen view raised out of it. Beside the list the selected
   item lies open on its own card: who asks (an agent by its glyph, a person by name, a tool by its mono name), what
   it asks in plain words, the exact command or error cut in, what changes, how the run got here, and its two actions,
   the yes the one accent fill. J and K move, A says yes, D says no, E marks a finished run done, Z undoes. The list is
   one tab stop; the tray and an answer's options are radio groups. A ghost triages until a hand arrives; after that
   the person drives, and Start over brings the morning back. */
(function () {
  /* Each agent's glyph, as agent-queue draws it at 20px (agent-team's shapes): Planner three bars, Researcher one cap,
     Coder offset bricks, Reviewer a 3x3 grid. Neutral ink in its own small tray. */
  const SHAPES = {
    plan: [[0, 1, 14, 2.6], [0, 5.7, 9, 2.6], [0, 10.4, 12, 2.6]],
    search: [[4.5, 4.5, 5, 5]],
    build: [[0, 0.5, 6.2, 3.6], [7.8, 0.5, 6.2, 3.6], [0, 5.2, 2.4, 3.6], [4, 5.2, 6, 3.6], [11.6, 5.2, 2.4, 3.6], [0, 9.9, 6.2, 3.6], [7.8, 9.9, 6.2, 3.6]],
    review: Array.from({ length: 9 }, (_, i) => [(i % 3) * 5.2, Math.floor(i / 3) * 5.2, 3.6, 3.6]),
  };
  const ROLE = { Planner: "plan", Researcher: "search", Coder: "build", Reviewer: "review" };
  const glyph = (role) => `<svg class="gl" viewBox="0 0 20 20" aria-hidden="true"><rect class="fr" x="0.5" y="0.5" width="19" height="19" rx="4"/>`
    + SHAPES[role].map(([x, y, w, h]) => `<rect class="bk" x="${3 + x}" y="${3 + y}" width="${w}" height="${h}" rx="0.6"/>`).join("") + `</svg>`;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  /* An actor, drawn as what it is: an agent by its glyph, a person by an initial in the ink, a tool by its mono name. */
  const actor = (a) => a[0] === "tool" ? `<code class="tl">${esc(a[1])}</code>`
    : a[0] === "person" ? `<span class="pp"><span class="av" aria-hidden="true">${esc(a[1][0])}</span><b>${esc(a[1])}</b></span>`
    : `<span class="pp">${glyph(ROLE[a[1]])}<b>${esc(a[1])}</b></span>`;

  const P = (n) => ["person", n], A = (n) => ["agent", n], T = (n) => ["tool", n];
  /* The morning's inbox for the Northwind workspace. kind: approval (A yes, D no), question (A answer, D leave it to the
     agent), run (A the next step, E done). */
  const DATA = [
    { id: "mig", kind: "approval", who: "Coder", project: "checkout-web", run: "Fix rounding in the cart total", age: "2m",
      row: "wants to run a migration on staging", title: "Run a database migration on staging",
      ask: "The fix records how each order was rounded. Coder needs one new column before the tests can pass against staging.",
      tool: "postgres", code: "pnpm db:migrate --env staging",
      facts: [["Adds", "orders.rounding_mode, text, default ‘line’"], ["Touches", "48,210 rows, no rewrite"], ["Undo", "pnpm db:rollback --env staging"]],
      trail: [[P("Maya Okafor"), "started the run", "10:02"], [A("Planner"), "split it into 3 tasks", "10:02"], [T("github"), "Coder read src/cart/total.ts", "10:04"], [A("Coder"), "changed 2 files, then asked you", "10:11"]],
      yes: "Approve", no: "Deny", yesWord: "Approved", noWord: "Denied" },
    { id: "pro", kind: "question", who: "Planner", project: "billing-api", run: "Refunds for annual plans", age: "6m",
      row: "asks how to prorate annual refunds", title: "Prorate annual refunds by day or by month?",
      ask: "Stripe bills annual plans upfront. 38 customers asked for a partial refund this quarter, and the refund policy doesn’t say how to count the time they used.",
      options: ["By day, to the date they cancel", "By whole months used", "Don’t refund annual plans"],
      trail: [[P("Nick"), "asked for a refund policy for annual plans", "09:40"], [A("Researcher"), "read 38 refund tickets in support", "09:48"], [A("Planner"), "drafted two policies, then asked you", "10:07"]],
      yes: "Send answer", no: "Let Planner decide", yesWord: "Answered", noWord: "Left to Planner" },
    { id: "web", kind: "approval", who: "Researcher", project: "billing-api", run: "Refunds for annual plans", age: "9m",
      row: "wants to read 4 pages on docs.stripe.com", title: "Read 4 pages on docs.stripe.com",
      ask: "To check how Stripe prorates credits before Planner settles the policy. Read only; nothing leaves the workspace.",
      tool: "web", code: "docs.stripe.com/billing/subscriptions/prorations\ndocs.stripe.com/refunds\ndocs.stripe.com/billing/subscriptions/billing-cycle\ndocs.stripe.com/api/credit_notes",
      facts: [["Access", "Read only, 4 pages"], ["Network", "docs.stripe.com, not yet allowed"]],
      trail: [[A("Planner"), "asked Researcher for Stripe’s rules", "10:03"], [T("web"), "blocked: docs.stripe.com is not on the list", "10:04"]],
      yes: "Approve", no: "Deny", yesWord: "Approved", noWord: "Denied" },
    { id: "rev", kind: "run", ok: true, who: "Reviewer", project: "checkout-web", run: "Review #482", age: "14m",
      row: "finished reviewing #482", title: "Review of #482, Move tax into its own module",
      ask: "No blocking issues. Two small suggestions, left as comments on the pull request.",
      facts: [["Pull request", "northwind/checkout-web#482"], ["Changes", "+142 −88 in 5 files"], ["Took", "6m 12s, $0.84"]],
      notes: [["src/tax/rates.ts:14", "Name the table TAX_RATES so it reads as a constant."], ["src/tax/rates.test.ts", "Add a case for a zero rate."]],
      trail: [[P("Jun Park"), "opened #482", "09:31"], [A("Reviewer"), "read 5 files and ran the tests", "09:52"], [T("github"), "posted 2 comments", "09:58"]],
      yes: "Merge pull request", yesWord: "Merged", done: "Mark reviewed", doneWord: "Reviewed" },
    { id: "nxt", kind: "run", ok: false, who: "Coder", project: "marketing-site", run: "Upgrade to Next 15", age: "21m",
      row: "failed at npm run build", title: "Upgrade to Next 15 failed",
      ask: "The build broke on Next 15’s async params. Coder stopped after three tries rather than guess at the types.",
      tool: "npm", code: "app/blog/[slug]/page.tsx:12:31\nType error: Property 'slug' does not exist on type\n'Promise<{ slug: string }>'.",
      facts: [["Failed at", "npm run build, step 9 of 12"], ["Took", "11m 40s, $1.92"]],
      trail: [[P("Nick"), "started the upgrade", "09:20"], [T("npm"), "installed next@15.0.3", "09:23"], [A("Coder"), "fixed 14 files", "09:29"], [T("npm"), "build failed 3 times", "09:31"]],
      yes: "Retry", yesWord: "Retrying", done: "Mark done", doneWord: "Done" },
    { id: "dep", kind: "approval", who: "Coder", project: "docs", run: "Publish the API changelog", age: "32m",
      row: "wants to deploy docs to production", title: "Deploy docs to production",
      ask: "The changelog for v2.14 is merged and its preview passed. Production deploys wait for a person in this workspace.",
      tool: "vercel", code: "vercel deploy --prod   # docs.northwind.dev",
      facts: [["Preview", "docs-git-changelog-214.vercel.app"], ["Checks", "12 of 12 passed"]],
      trail: [[P("Ana Reyes"), "merged #219, Changelog v2.14", "09:04"], [T("vercel"), "built a preview in 48s", "09:06"], [A("Coder"), "checked every link, then asked you", "09:09"]],
      yes: "Approve", no: "Deny", yesWord: "Approved", noWord: "Denied" },
    { id: "prc", kind: "question", who: "Researcher", project: "billing-api", run: "Audit the pricing page", age: "48m",
      row: "asks which pricing page is current", title: "Which pricing page is current?",
      ask: "Two files disagree on the Team plan, $12 a seat in one and $15 in the other. Researcher will treat yours as the source and flag the other.",
      options: ["pricing-2026.md, changed Nov 2", "pricing.md, changed Mar 12"],
      trail: [[P("Ana Reyes"), "asked for a pricing audit", "08:55"], [T("github"), "Researcher read 2 pricing files", "08:58"]],
      yes: "Send answer", no: "Let Researcher decide", yesWord: "Answered", noWord: "Left to Researcher" },
    { id: "pln", kind: "run", ok: true, who: "Planner", project: "lifecycle", run: "Plan the onboarding emails", age: "1h",
      row: "finished planning the onboarding emails", title: "Plan for the onboarding emails",
      ask: "Five emails over 14 days, each tied to one thing a new team hasn’t done yet. Ready to hand to Coder.",
      list: [["Day 0", "Welcome, and invite your team"], ["Day 1", "Connect a repo"], ["Day 3", "Run your first agent"], ["Day 7", "Set a budget"], ["Day 14", "What your team shipped"]],
      facts: [["Took", "3m 05s, $0.21"]],
      trail: [[P("Maya Okafor"), "asked for an onboarding plan", "08:41"], [A("Planner"), "read 6 past emails in hubspot", "08:43"]],
      yes: "Start 5 tasks", yesWord: "Started", done: "Mark reviewed", doneWord: "Reviewed" },
  ];
  const VIEWS = [["all", "All"], ["approval", "Approvals"], ["question", "Questions"], ["run", "Done"]];
  const KIND_WORD = (it) => it.kind === "approval" ? "Approval" : it.kind === "question" ? "Question" : it.ok ? "Finished" : "Failed";
  let uid = 0;

  FlatPlayer.register({
    slug: "screen-inbox",
    title: "Inbox",
    tagline: "Everything your agents need from you, triaged from the keyboard.",
    css: `
.fs-screen-inbox { --sunk: var(--surface-2); --sunk-shade: var(--cut-shade) }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .fs-screen-inbox { --sunk: var(--slot); --sunk-shade: var(--slot-shade) } }
:root[data-theme="dark"] .fs-screen-inbox { --sunk: var(--slot); --sunk-shade: var(--slot-shade) }
.fs-screen-inbox { --ib-h: 548px }
.fs-screen-inbox .ib { width: 100%; max-width: 1168px; display: grid; gap: 16px; font-family: var(--font); min-width: 0 }
.fs-screen-inbox .ib-in { animation: ib-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes ib-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-screen-inbox .gl { flex: none; width: 20px; height: 20px; display: block }
.fs-screen-inbox .gl .fr { fill: var(--tray) } .fs-screen-inbox .gl .bk { fill: var(--fg-muted) }
.fs-screen-inbox .av { flex: none; width: 20px; height: 20px; border-radius: var(--r-pill); display: grid; place-items: center; background: var(--surface-3);
  color: var(--fg); font: 500 11px/1 var(--font) }
.fs-screen-inbox .pp { display: inline-flex; align-items: center; gap: 6px; min-width: 0 }
.fs-screen-inbox .pp b { font-weight: 500; color: var(--fg) }
.fs-screen-inbox .tl { font: 400 12px/18px var(--mono); color: var(--fg); padding: 0 6px; border-radius: var(--r-control); background: var(--surface-2); box-shadow: 0 0 0 1px var(--line) }
/* Header: what it is, where, one figure; the view tray on the right. */
.fs-screen-inbox .ib-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px 24px; min-width: 0 }
.fs-screen-inbox .ib-title { display: grid; gap: 0; min-width: 0 }
.fs-screen-inbox .ib-title h3 { margin: 0; font: 500 18px/26px var(--font); letter-spacing: -0.015em }
.fs-screen-inbox .ib-where { font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-screen-inbox .ib-where b { font-weight: 500; color: var(--fg) }
.fs-screen-inbox .ib-tray { position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2px; padding: 3px; border-radius: 7px;
  background: var(--tray); box-shadow: var(--tray-shade); width: 440px; max-width: 100%; outline: none }
.fs-screen-inbox .ib-pick { position: absolute; left: 3px; top: 3px; bottom: 3px; width: calc((100% - 6px - 6px) / 4); border-radius: var(--r-control);
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); transform: translateX(calc(var(--i, 0) * (100% + 2px)));
  transition: transform var(--dur-responsive) var(--ease-responsive) }
.fs-screen-inbox .ib-seg { position: relative; height: 30px; border: 0; background: none; border-radius: var(--r-control); padding: 0 8px; cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 6px; font: 500 13px/1 var(--font); color: var(--fg-muted); white-space: nowrap;
  transition: color var(--dur-instant) var(--ease-out); -webkit-tap-highlight-color: transparent }
.fs-screen-inbox .ib-seg[aria-checked="true"] { color: var(--fg) }
.fs-screen-inbox .ib-seg:focus-visible { outline: 2px solid var(--focus); outline-offset: -1px }
.fs-screen-inbox .ib-seg .n { font-weight: 400; color: var(--fg-muted); font-variant-numeric: tabular-nums }
/* The two cards. */
.fs-screen-inbox .ib-body { display: grid; grid-template-columns: minmax(300px, 400px) minmax(0, 1fr); gap: 16px; height: var(--ib-h); min-width: 0 }
.fs-screen-inbox .card { background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); min-width: 0; min-height: 0 }
.fs-screen-inbox .ib-listcard { display: grid; grid-template-rows: 1fr auto; overflow: hidden }
.fs-screen-inbox .ib-list { list-style: none; margin: 0; padding: 8px; overflow: auto; outline: none; min-height: 0; display: grid; align-content: start; gap: 0 }
.fs-screen-inbox .row { position: relative; display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; column-gap: 10px; align-items: start; padding: 10px 10px 10px;
  border-radius: var(--r-control); cursor: pointer; -webkit-tap-highlight-color: transparent;
  transition: background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), transform var(--dur-instant) var(--ease-out) }
.fs-screen-inbox .row + .row::before { content: ""; position: absolute; left: 10px; right: 10px; top: 0; height: 1px; background: var(--line) }
.fs-screen-inbox .row.is-sel::before, .fs-screen-inbox .row.is-sel + .row::before { opacity: 0 }
.fs-screen-inbox .row:hover:not(.is-sel) { background: var(--surface-2) }
.fs-screen-inbox .row .gl, .fs-screen-inbox .row .av { margin-top: 1px }
.fs-screen-inbox .row-tx { min-width: 0; font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-screen-inbox .row-tx b { font-weight: 500; color: var(--fg) }
.fs-screen-inbox .row-tx .sub { display: block; font-size: 12px; line-height: 18px }
.fs-screen-inbox .row-r { display: grid; justify-items: end; font-size: 12px; line-height: 20px; color: var(--fg-muted); white-space: nowrap; font-variant-numeric: tabular-nums }
.fs-screen-inbox .row-r .w { line-height: 18px }
.fs-screen-inbox .row-r .w.is-fail { color: var(--danger) }
.fs-screen-inbox .row.is-sel { background: var(--block); box-shadow: var(--highlight), var(--block-lift); z-index: 1 }
.fs-screen-inbox .ib-list:focus-visible .row.is-sel { outline: 2px solid var(--focus); outline-offset: 1px }
/* Answered: cut into the card, back with the agent. */
.fs-screen-inbox .row.is-done { background: var(--sunk); box-shadow: var(--sunk-shade) }
.fs-screen-inbox .row.is-done::before, .fs-screen-inbox .row.is-done + .row::before { opacity: 0 }
.fs-screen-inbox .row.is-done .row-tx b { color: var(--fg-muted) }
.fs-screen-inbox .row.is-done .gl .bk { fill: var(--fg-disabled) }
.fs-screen-inbox .row.is-done .row-r .w { color: var(--fg) }
.fs-screen-inbox .row.is-done.is-sel { box-shadow: var(--sunk-shade), 0 0 0 1.5px var(--fg) }
.fs-screen-inbox .row + .row.is-done, .fs-screen-inbox .row.is-done + .row { margin-top: 2px }
.fs-screen-inbox .row .kb { display: none }
.fs-screen-inbox .ib-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 44px; padding: 6px 8px 6px 16px; box-shadow: 0 -1px 0 var(--line);
  font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-screen-inbox .ib-foot span { min-width: 0 } .fs-screen-inbox .ib-foot-b { display: flex; flex: none }
/* Buttons: raised blocks; the item's yes is the one accent fill. */
.fs-screen-inbox .btn { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 32px; padding: 0 12px;
  border-radius: var(--r-control); cursor: pointer; background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font);
  white-space: nowrap; -webkit-tap-highlight-color: transparent; transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-screen-inbox .btn:hover { background: var(--surface-2) }
.fs-screen-inbox .btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-screen-inbox .btn:active, .fs-screen-inbox .btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-screen-inbox .btn.is-quiet { background: none; box-shadow: none; padding: 0 8px; color: var(--fg) }
.fs-screen-inbox .btn.is-quiet:hover { background: var(--surface-2) }
.fs-screen-inbox .btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
.fs-screen-inbox .btn[data-tone="accent"]:hover { background: var(--accent-hover) }
.fs-screen-inbox .btn kbd { font: 400 12px/1 var(--mono); opacity: 0.7 }
/* The open item. */
.fs-screen-inbox .ib-detail { display: grid; grid-template-rows: auto 1fr auto; overflow: hidden }
.fs-screen-inbox .dt-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 20px; box-shadow: 0 1px 0 var(--line);
  font-size: 13px; line-height: 20px; color: var(--fg-muted); min-width: 0 }
.fs-screen-inbox .dt-top .pp { flex-wrap: wrap; gap: 6px 8px }
.fs-screen-inbox .dt-back { display: none }
.fs-screen-inbox .dt-main { overflow: auto; padding: 20px; display: grid; align-content: start; gap: 16px; min-height: 0 }
.fs-screen-inbox .dt-enter { animation: ib-swap var(--dur-responsive) var(--ease-responsive) both }
@keyframes ib-swap { from { opacity: 0; transform: translateY(4px) } }
.fs-screen-inbox .dt-main h4 { margin: 0; font: 500 16px/24px var(--font); letter-spacing: -0.01em }
.fs-screen-inbox .dt-ask { margin: -10px 0 0; color: var(--fg-muted); max-width: 64ch }
.fs-screen-inbox .dt-code { display: grid; gap: 6px }
.fs-screen-inbox .lbl { font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg-muted) }
.fs-screen-inbox .dt-code pre { margin: 0; padding: 10px 12px; border-radius: var(--r-control); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control);
  font: 400 13px/20px var(--mono); color: var(--fg); white-space: pre-wrap; overflow-wrap: anywhere }
.fs-screen-inbox .dt-code .lbl { display: flex; align-items: center; gap: 8px }
.fs-screen-inbox .dt-facts { margin: 0; display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 16px; font-size: 13px; line-height: 20px }
.fs-screen-inbox .dt-facts dt { color: var(--fg-muted) } .fs-screen-inbox .dt-facts dd { margin: 0; overflow-wrap: anywhere }
.fs-screen-inbox .dt-notes { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; font-size: 13px; line-height: 20px }
.fs-screen-inbox .dt-notes li { display: grid; gap: 0 }
.fs-screen-inbox .dt-notes code { font: 400 12px/18px var(--mono); color: var(--fg-muted); overflow-wrap: anywhere }
.fs-screen-inbox .dt-plan { list-style: none; margin: 0; padding: 0; display: grid; font-size: 13px; line-height: 20px }
.fs-screen-inbox .dt-plan li { display: grid; grid-template-columns: 52px 1fr; gap: 8px; padding: 6px 0 }
.fs-screen-inbox .dt-plan li + li { box-shadow: 0 -1px 0 var(--line) }
.fs-screen-inbox .dt-plan span { color: var(--fg-muted); font-variant-numeric: tabular-nums }
/* An answer's options: a choice, so a tray, the chosen one raised. */
.fs-screen-inbox .opts { display: grid; gap: 2px; padding: 3px; border-radius: 7px; background: var(--tray); box-shadow: var(--tray-shade); max-width: 480px; outline: none }
.fs-screen-inbox .opt { display: flex; align-items: center; gap: 10px; min-height: 36px; padding: 6px 10px; border-radius: var(--r-control); cursor: pointer; font-size: 13px; line-height: 20px;
  color: var(--fg-muted); transition: background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-screen-inbox .opt::before { content: ""; flex: none; width: 14px; height: 14px; border-radius: var(--r-pill); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control) }
.fs-screen-inbox .opt[aria-checked="true"] { background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font-weight: 500 }
.fs-screen-inbox .opt[aria-checked="true"]::before { background: var(--fg); box-shadow: inset 0 0 0 4px var(--fg), inset 0 0 0 7px var(--canvas) }
.fs-screen-inbox .opts:focus-visible .opt[aria-checked="true"] { outline: 2px solid var(--focus); outline-offset: 1px }
.fs-screen-inbox .field { display: grid; gap: 6px; max-width: 480px }
.fs-screen-inbox .field input { all: unset; box-sizing: border-box; height: 36px; padding: 0 10px; border-radius: var(--r-control); background: var(--cut);
  box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control); font: 400 14px var(--font); color: var(--fg) }
.fs-screen-inbox .field input::placeholder { color: var(--fg-muted) }
.fs-screen-inbox .field input:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px }
.fs-screen-inbox .trail { list-style: none; margin: 0; padding: 0; display: grid; font-size: 13px; line-height: 20px }
.fs-screen-inbox .trail li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: start; padding: 6px 0 }
.fs-screen-inbox .trail li + li { box-shadow: 0 -1px 0 var(--line) }
.fs-screen-inbox .trail .tx { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; color: var(--fg-muted); min-width: 0 }
.fs-screen-inbox .trail time { color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-screen-inbox .dt-acts { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; padding: 12px 20px; box-shadow: 0 -1px 0 var(--line) }
.fs-screen-inbox .dt-acts .said { margin-right: auto; font-size: 13px; color: var(--fg-muted) }
.fs-screen-inbox .dt-acts .said b { font-weight: 500; color: var(--fg) }
.fs-screen-inbox .dt-empty { display: grid; align-content: center; justify-items: start; gap: 8px; padding: 40px; max-width: 460px; margin: 0 auto; font-size: 14px }
.fs-screen-inbox .dt-empty b { font-weight: 500 }
.fs-screen-inbox .dt-empty p { margin: 0; color: var(--fg-muted) }
.fs-screen-inbox .dt-empty .btn { margin-top: 8px }
.fs-screen-inbox .ib-empty { padding: 32px 16px; text-align: center; font-size: 13px; color: var(--fg-muted) }
.fs-screen-inbox .ib-empty b { display: block; font-size: 14px; font-weight: 500; color: var(--fg) }
/* Loading: a quiet skeleton, the shapes of rows on the card. */
.fs-screen-inbox .sk { display: grid; grid-template-columns: 20px 1fr 28px; gap: 10px; padding: 12px 10px }
.fs-screen-inbox .sk i { display: block; height: 10px; border-radius: 2px; background: var(--surface-2); animation: ib-breathe 1.6s ease-in-out infinite }
.fs-screen-inbox .sk i:first-child { height: 20px; border-radius: 4px }
.fs-screen-inbox .sk span { display: grid; gap: 8px; padding-top: 2px }
.fs-screen-inbox .sk + .sk { box-shadow: 0 -1px 0 var(--line) }
@keyframes ib-breathe { 50% { opacity: 0.55 } }
@media (prefers-reduced-motion: reduce) { .fs-screen-inbox .sk i { animation: none } }
/* Phone: the list is the screen; an item opens over it with Back. */
@container (max-width: 720px) {
  .fs-screen-inbox .ib-body { grid-template-columns: minmax(0, 1fr); height: 500px }
  .fs-screen-inbox .ib.is-open .ib-body { height: 560px }
  .fs-screen-inbox .ib-tray { width: 100% }
  .fs-screen-inbox .ib-listcard { max-height: none }
  .fs-screen-inbox .ib-detail { display: none }
  .fs-screen-inbox .ib.is-open .ib-detail { display: grid }
  .fs-screen-inbox .ib.is-open .ib-listcard, .fs-screen-inbox .ib.is-open .ib-tray { display: none }
  .fs-screen-inbox .dt-back { display: inline-flex }
  .fs-screen-inbox .dt-top { padding: 8px 12px 12px; flex-wrap: wrap; gap: 4px 12px }
  .fs-screen-inbox .dt-top > .pp { order: 2; flex-basis: 100%; padding-left: 8px }
  .fs-screen-inbox .dt-top > .dt-back { margin-left: -4px }
  .fs-screen-inbox .dt-main { padding: 16px 16px 20px }
  .fs-screen-inbox .dt-acts { padding: 12px 16px }
  .fs-screen-inbox .dt-acts .btn { flex: 1 1 auto }
  .fs-screen-inbox .btn kbd { display: none }
  .fs-screen-inbox .dt-facts { grid-template-columns: minmax(0, 1fr) }
  .fs-screen-inbox .dt-facts dd { margin-bottom: 6px }
}
@container (max-width: 480px) { .fs-screen-inbox .ib-seg .n { display: none } .fs-screen-inbox .ib-seg { padding: 0 4px } }
/* The tile: the heart, the list being triaged. */
.fs-screen-inbox.is-tile .ib { width: min(100%, 310px); gap: 8px }
.fs-screen-inbox.is-tile .ib-tray, .fs-screen-inbox.is-tile .ib-detail, .fs-screen-inbox.is-tile .ib-where, .fs-screen-inbox.is-tile .ib-foot, .fs-screen-inbox.is-tile .row .sub { display: none }
.fs-screen-inbox.is-tile .ib-head { flex-wrap: nowrap; align-items: baseline }
.fs-screen-inbox.is-tile .ib-title h3 { font-size: 14px; line-height: 20px }
.fs-screen-inbox.is-tile .ib-fig { font-size: 13px; color: var(--fg-muted) }
.fs-screen-inbox.is-tile .ib-body { height: auto; grid-template-columns: minmax(0, 1fr) }
.fs-screen-inbox.is-tile .ib-list { padding: 6px; max-height: 200px; overflow: hidden }
.fs-screen-inbox.is-tile .row { padding: 8px; align-items: center }
.fs-screen-inbox.is-tile .row-tx { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-screen-inbox.is-tile .row-r .w { display: none }
.fs-screen-inbox.is-tile .row.is-sel .kb { display: flex; gap: 4px }
.fs-screen-inbox.is-tile .row.is-sel .row-r .a { display: none }
.fs-screen-inbox .kb kbd { display: grid; place-items: center; min-width: 20px; height: 20px; padding: 0 4px; border-radius: var(--r-control); background: var(--block);
  box-shadow: var(--key-lift); font: 400 11px/1 var(--mono); color: var(--fg); transition: transform var(--dur-instant) var(--ease-out) }
.fs-screen-inbox .kb kbd.is-down { transform: scale(0.94); box-shadow: var(--highlight), var(--block-press) }
.fs-screen-inbox .ib-fig { font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-screen-inbox .ib-fig b { font-weight: 500; color: var(--fg) }
.fs-screen-inbox:not(.is-tile) .ib-fig { display: none }
@media (forced-colors: active) { .fs-screen-inbox .row.is-sel, .fs-screen-inbox .card, .fs-screen-inbox .opt[aria-checked="true"], .fs-screen-inbox .ib-pick { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), tile = ctx.tile, on = (el, t, f, o) => el.addEventListener(t, f, Object.assign({ signal: S }, o));
      const id = "ib" + ++uid;
      host.innerHTML = `
<section class="ib" aria-labelledby="${id}-t">
  <header class="ib-head ib-in" style="--i:0">
    <div class="ib-title"><h3 id="${id}-t">Inbox</h3><span class="ib-where"></span></div>
    <span class="ib-fig"></span>
    <div class="ib-tray" role="radiogroup" aria-label="View" tabindex="0"><span class="ib-pick" aria-hidden="true"></span>${VIEWS.map(([v, l], i) =>
      `<button type="button" class="ib-seg" role="radio" tabindex="-1" data-v="${v}" aria-checked="${i === 0}">${l} <span class="n"></span></button>`).join("")}</div>
  </header>
  <div class="ib-body">
    <div class="card ib-listcard ib-in" style="--i:1">
      <ul class="ib-list" role="listbox" tabindex="0" aria-label="Needs you" aria-keyshortcuts="J K"></ul>
      <div class="ib-foot"><span class="ib-say"></span><span class="ib-foot-b"></span></div>
    </div>
    <div class="card ib-detail ib-in" style="--i:2" role="region" aria-label="Open item"></div>
  </div>
  <p class="sr-only" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const root = $(".ib"), list = $(".ib-list"), detail = $(".ib-detail"), tray = $(".ib-tray"), live = $("[aria-live]"), say = $(".ib-say"), footB = $(".ib-foot-b");
      const segs = [...tray.querySelectorAll(".ib-seg")];

      let items, view = "all", sel = null, loading = true, opened = false, undo = null, picks = {}, drafts = {}, handed = false, answeredToday = 0;
      const fresh = () => { items = DATA.map((d) => Object.assign({}, d, { state: null })); picks = {}; drafts = {}; undo = null; answeredToday = 0; };
      fresh();
      const inView = (it) => view === "all" || it.kind === view;
      const shown = () => items.filter(inView);
      const waiting = (arr) => arr.filter((it) => !it.state);
      const byId = (k) => items.find((it) => it.id === k);
      const isNarrow = () => host.clientWidth <= 720;

      function paintHead() {
        const w = waiting(items), oldest = w.length ? w[w.length - 1].age : "";
        $(".ib-where").innerHTML = `<b>Northwind</b> · all projects · ${w.length ? `${w.length} need you, oldest ${oldest}` : "nothing needs you"}`;
        $(".ib-fig").innerHTML = loading ? "" : w.length ? `<b>${w.length}</b> need you` : "All clear";
        VIEWS.forEach(([v], i) => { const n = waiting(items.filter((it) => v === "all" || it.kind === v)).length; segs[i].querySelector(".n").textContent = loading ? "" : n || ""; });
      }
      function paintTray() {
        const i = VIEWS.findIndex(([v]) => v === view);
        $(".ib-pick").style.setProperty("--i", i);
        segs.forEach((s, k) => s.setAttribute("aria-checked", String(k === i)));
      }
      const rowHTML = (it) => {
        const ago = it.age === "now" ? "now" : it.age.replace("m", " minutes ago").replace("h", " hour ago");
        return `<li class="row" role="option" id="${id}-${it.id}" data-id="${it.id}" aria-selected="false">${glyph(ROLE[it.who])}
<span class="row-tx"><b>${it.who}</b> ${esc(it.row)}<span class="sub">${esc(it.project)} · ${esc(it.run)}</span></span>
<span class="row-r"><span class="a" aria-label="${ago}">${it.age}</span><span class="w"></span><span class="kb" aria-hidden="true"></span></span></li>`;
      };
      function buildList() {
        if (loading) {
          list.removeAttribute("aria-activedescendant");
          list.setAttribute("aria-busy", "true");
          list.innerHTML = Array.from({ length: tile ? 4 : 6 }, (_, i) => `<li class="sk" aria-hidden="true"><i></i><span><i style="width:${[72, 58, 80, 64, 70, 52][i]}%"></i><i style="width:${[44, 52, 38, 48, 40, 46][i]}%"></i></span><i></i></li>`).join("");
          return;
        }
        list.removeAttribute("aria-busy");
        const arr = shown();
        list.innerHTML = arr.length ? arr.map(rowHTML).join("") : `<li class="ib-empty" role="presentation"><b>Nothing here</b>${view === "all" ? "When an agent needs a decision, an answer or a look at its work, it lands here." : "Nothing of this kind is waiting."}</li>`;
        paintRows();
      }
      function paintRows() {
        list.querySelectorAll(".row").forEach((r) => {
          const it = byId(r.dataset.id);
          const w = r.querySelector(".w");
          w.textContent = it.state || KIND_WORD(it);
          w.classList.toggle("is-fail", !it.state && it.kind === "run" && !it.ok);
          r.classList.toggle("is-done", !!it.state);
          r.classList.toggle("is-sel", it.id === sel);
          r.setAttribute("aria-selected", String(it.id === sel));
          r.setAttribute("aria-label", `${it.who} ${it.row}, ${it.project}, ${it.state || KIND_WORD(it)}, ${it.age}`);
          const kb = r.querySelector(".kb");
          kb.innerHTML = it.state ? "" : (it.kind === "run" ? "<kbd>E</kbd><kbd>A</kbd>" : "<kbd>D</kbd><kbd>A</kbd>");
        });
        if (sel && list.querySelector(`[data-id="${sel}"]`)) list.setAttribute("aria-activedescendant", `${id}-${sel}`);
        else list.removeAttribute("aria-activedescendant");
      }
      const keepInView = () => { const r = list.querySelector(".row.is-sel"); if (r && !tile) { const lr = list.getBoundingClientRect(), rr = r.getBoundingClientRect(); if (rr.top < lr.top + 4) list.scrollTop -= lr.top + 4 - rr.top; else if (rr.bottom > lr.bottom - 4) list.scrollTop += rr.bottom - lr.bottom + 4; } };

      const trailHTML = (it) => `<div class="dt-code"><span class="lbl">How the run got here</span><ol class="trail">${it.trail.map(([a, t, tm]) =>
        `<li><span class="tx">${actor(a)}<span>${esc(t)}</span></span><time>${tm}</time></li>`).join("")}</ol></div>`;
      const factsHTML = (f) => f ? `<dl class="dt-facts">${f.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : "";
      function paintDetail(swap) {
        if (tile) return;
        const it = sel && byId(sel);
        if (loading) { detail.innerHTML = `<div class="dt-main"></div>`; return; }
        if (!it) {
          const none = !items.length;
          detail.innerHTML = `<div></div><div class="dt-main ${swap ? "dt-enter" : ""}"><div class="dt-empty">${none
            ? `<b>Nothing needs you yet</b><p>Agents ask here before they deploy, spend more than $5 on a run or touch production, and when they finish or fail. Change what they ask about in Permissions.</p><button type="button" class="btn" data-a="restart">Load this morning’s inbox</button>`
            : `<b>All clear${view === "all" ? "" : " in " + VIEWS.find(([v]) => v === view)[1]}</b><p>${answeredToday ? `You answered ${answeredToday} today. ` : ""}The agents carry on from your answers; anything new lands here.</p>${waiting(items).length ? "" : `<button type="button" class="btn" data-a="restart">Start over</button>`}`}</div></div><div></div>`;
          return;
        }
        const q = it.kind === "question", run = it.kind === "run";
        const top = `<div class="dt-top"><button type="button" class="btn is-quiet dt-back" data-a="back">Back</button><span class="pp">${actor(["agent", it.who])}<span>in ${esc(it.project)} · ${esc(it.run)}</span></span><span>${KIND_WORD(it)} · ${it.age}</span></div>`;
        let body = `<h4 id="${id}-h">${esc(it.title)}</h4><p class="dt-ask">${esc(it.ask)}</p>`;
        if (it.code) body += `<div class="dt-code"><span class="lbl">${run ? "Error from" : "Runs with"} <code class="tl">${esc(it.tool)}</code></span><pre>${esc(it.code)}</pre></div>`;
        if (q) {
          const p = picks[it.id] || 0;
          body += `<div class="dt-code"><span class="lbl" id="${id}-o">Your answer</span><div class="opts" role="radiogroup" aria-labelledby="${id}-o" tabindex="${it.state ? -1 : 0}">${it.options.map((o, i) =>
            `<div class="opt" role="radio" data-o="${i}" aria-checked="${i === p}"${it.state ? ' aria-disabled="true"' : ""}>${esc(o)}</div>`).join("")}</div></div>
            <label class="field"><span class="lbl">Or tell ${it.who} something else</span><input type="text" value="${esc(drafts[it.id] || "")}" placeholder="Say why, or add a detail" ${it.state ? "disabled" : ""}></label>`;
        }
        if (it.notes) body += `<div class="dt-code"><span class="lbl">Suggestions</span><ul class="dt-notes">${it.notes.map(([f, t]) => `<li><code>${esc(f)}</code><span>${esc(t)}</span></li>`).join("")}</ul></div>`;
        if (it.list) body += `<div class="dt-code"><span class="lbl">The plan</span><ol class="dt-plan">${it.list.map(([d, t]) => `<li><span>${d}</span>${esc(t)}</li>`).join("")}</ol></div>`;
        body += factsHTML(it.facts) + trailHTML(it);
        let acts;
        if (it.state) acts = `<span class="said"><b>${it.state}</b> by you, just now</span>${undo && undo.id === it.id ? `<button type="button" class="btn" data-a="undo" aria-keyshortcuts="Z">Undo <kbd aria-hidden="true">Z</kbd></button>` : ""}`;
        else if (run) acts = `<button type="button" class="btn" data-a="done" aria-keyshortcuts="E">${it.done} <kbd aria-hidden="true">E</kbd></button><button type="button" class="btn" data-tone="accent" data-a="yes" aria-keyshortcuts="A">${it.yes} <kbd aria-hidden="true">A</kbd></button>`;
        else acts = `<button type="button" class="btn" data-a="no" aria-keyshortcuts="D">${it.no} <kbd aria-hidden="true">D</kbd></button><button type="button" class="btn" data-tone="accent" data-a="yes" aria-keyshortcuts="A">${it.yes} <kbd aria-hidden="true">A</kbd></button>`;
        detail.innerHTML = top + `<div class="dt-main ${swap ? "dt-enter" : ""}" aria-labelledby="${id}-h">${body}</div><div class="dt-acts">${acts}</div>`;
      }
      function paintFoot() {
        const done = items.filter((it) => it.state).length;
        footB.innerHTML = loading ? "" : (undo ? `<button type="button" class="btn is-quiet" data-a="undo" aria-keyshortcuts="Z">Undo</button>` : "") + (done ? `<button type="button" class="btn is-quiet" data-a="clear">Clear ${done}</button>` : "");
        if (loading) say.textContent = "Loading";
        else if (!undo) say.textContent = waiting(shown()).length ? `${waiting(shown()).length} waiting${isNarrow() ? "" : " · J and K to move"}` : "Nothing waiting";
      }
      function paint(swap) { paintHead(); paintTray(); paintRows(); paintDetail(swap); paintFoot(); }

      function select(k, swap = true) {
        if (k === sel) return;
        sel = k; paintRows(); paintDetail(swap && !reduced); keepInView();
      }
      function move(d) {
        const arr = shown(); if (!arr.length) return;
        let i = arr.findIndex((it) => it.id === sel);
        i = i < 0 ? (d > 0 ? 0 : arr.length - 1) : Math.max(0, Math.min(arr.length - 1, i + d));
        select(arr[i].id);
      }
      function nextWaiting(from) {
        const arr = shown(), i = arr.findIndex((it) => it.id === from);
        const after = arr.slice(i + 1).concat(arr.slice(0, Math.max(0, i))).filter((it) => !it.state);
        return after.length ? after[0].id : null;
      }
      function setView(v, focusTray) {
        if (v === view) return;
        view = v; undo = null;
        const w = waiting(shown());
        sel = w.length ? w[0].id : (shown()[0] || {}).id || null;
        buildList(); paint(true);
        if (focusTray) segs[VIEWS.findIndex(([x]) => x === v)].focus({ preventScroll: true });
        live.textContent = `${VIEWS.find(([x]) => x === v)[1]}, ${w.length} waiting`;
      }
      function act(kind, by) {
        const it = sel && byId(sel); if (!it || it.state || loading) return;
        if (kind === "no" && it.kind === "run") return;
        if (kind === "done" && it.kind !== "run") return;
        const word = kind === "yes" ? it.yesWord : kind === "no" ? it.noWord : it.doneWord;
        const hadFocus = host.contains(document.activeElement) && document.activeElement !== document.body;
        it.state = word; answeredToday++;
        const extra = it.kind === "question" && kind === "yes" ? `: ${it.options[picks[it.id] || 0]}` : "";
        undo = { id: it.id };
        const nx = nextWaiting(it.id);
        live.textContent = `${word}, ${it.who} ${it.row}${extra}. ${waiting(items).length ? waiting(items).length + " still need you" : "All clear"}`;
        say.textContent = `${word}: ${it.title}`;
        sel = nx; opened = false; root.classList.remove("is-open");
        paint(true); keepInView();
        if (hadFocus && !tile && by !== "ghost") list.focus({ preventScroll: true });
      }
      function doUndo() {
        if (!undo) return;
        const it = byId(undo.id); if (!it) return;
        it.state = null; answeredToday = Math.max(0, answeredToday - 1); undo = null;
        if (!inView(it)) { view = "all"; buildList(); }
        sel = it.id; paint(true); keepInView();
        live.textContent = `Undone. ${it.who} ${it.row} is waiting again`;
        say.textContent = "Undone";
      }
      function openPhone(focus) {
        if (!isNarrow() || !sel) return;
        opened = true; root.classList.add("is-open");
        if (focus) { const h = detail.querySelector(".dt-back"); if (h) h.focus({ preventScroll: true }); }
      }
      function closePhone() {
        opened = false; root.classList.remove("is-open");
        list.focus({ preventScroll: true }); keepInView();
      }
      function restart(by) {
        fresh(); view = "all"; sel = null; loading = true; opened = false; root.classList.remove("is-open");
        buildList(); paint(false);
        live.textContent = "Loading the inbox";
        ctx.after(reduced ? 0 : 900, () => {
          loading = false; sel = DATA[0].id; buildList(); paint(true);
          live.textContent = `${waiting(items).length} need you`;
          if (by === "hand") list.focus({ preventScroll: true });
        });
      }
      const press = (b) => { if (!b) return; b.classList.add("is-down"); ctx.after(120, () => b.classList.remove("is-down")); };
      const pressKey = (k) => { const r = list.querySelector(".row.is-sel .kb"); if (!r) return; const kk = [...r.querySelectorAll("kbd")].find((x) => x.textContent === k); press(kk); };

      /* Hands. */
      on(list, "click", (e) => {
        const r = e.target.closest(".row"); if (!r) return;
        select(r.dataset.id); openPhone(true);
      });
      on(list, "keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
        else if (e.key === "Home") { e.preventDefault(); const a = shown(); if (a.length) select(a[0].id); }
        else if (e.key === "End") { e.preventDefault(); const a = shown(); if (a.length) select(a[a.length - 1].id); }
        else if (e.key === "Enter") { e.preventDefault(); openPhone(true); }
      });
      on(tray, "click", (e) => { const b = e.target.closest(".ib-seg"); if (b) setView(b.dataset.v, true); });
      on(tray, "keydown", (e) => {
        const i = VIEWS.findIndex(([v]) => v === view);
        const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (d) { e.preventDefault(); setView(VIEWS[(i + d + 4) % 4][0], true); }
      });
      on(tray, "focus", () => segs[VIEWS.findIndex(([v]) => v === view)].focus({ preventScroll: true }));
      on(detail, "click", (e) => {
        const o = e.target.closest(".opt");
        if (o && !o.hasAttribute("aria-disabled")) { picks[sel] = +o.dataset.o; paintOpts(); return; }
        const b = e.target.closest("[data-a]"); if (!b) return;
        const a = b.dataset.a;
        if (a === "back") closePhone();
        else if (a === "restart") restart("hand");
        else if (a === "undo") doUndo();
        else act(a, "hand");
      });
      on(footB, "click", (e) => {
        const b = e.target.closest("[data-a]"); if (!b) return;
        if (b.dataset.a === "undo") doUndo();
        if (b.dataset.a === "clear") {
          const n = items.filter((it) => it.state).length;
          items = items.filter((it) => !it.state); undo = null;
          if (sel && !byId(sel)) sel = (waiting(shown())[0] || {}).id || null;
          buildList(); paint(true); list.focus({ preventScroll: true });
          live.textContent = `Cleared ${n} answered`;
        }
      });
      function paintOpts() {
        detail.querySelectorAll(".opt").forEach((o) => o.setAttribute("aria-checked", String(+o.dataset.o === (picks[sel] || 0))));
      }
      on(detail, "keydown", (e) => {
        const g = e.target.closest(".opts"); if (!g) return;
        const it = byId(sel); if (!it || !it.options) return;
        const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); e.stopPropagation(); picks[sel] = ((picks[sel] || 0) + d + it.options.length) % it.options.length; paintOpts(); }
      });
      on(detail, "input", (e) => { if (e.target.matches("input")) drafts[sel] = e.target.value; });
      on(host, "keydown", (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
        if (e.target.matches("input, textarea")) { if (e.key === "Escape") { e.target.blur(); list.focus({ preventScroll: true }); } return; }
        const k = e.key.toLowerCase();
        if (k === "j") { e.preventDefault(); move(1); }
        else if (k === "k") { e.preventDefault(); move(-1); }
        else if (k === "a" || k === "d" || k === "e") {
          e.preventDefault();
          const a = k === "a" ? "yes" : k === "d" ? "no" : "done";
          press(detail.querySelector(`[data-a="${a}"]`)); act(a, "key");
        } else if (k === "z") { e.preventDefault(); doUndo(); }
        else if (e.key === "Escape" && opened) { e.preventDefault(); e.stopPropagation(); closePhone(); }
      });
      on(window, "resize", () => { if (!isNarrow() && opened) { opened = false; root.classList.remove("is-open"); } });

      /* The ghost: a morning's triage, then it starts over. The first hand stops it for good. */
      const PLAN = [
        ["key", "A"], ["pick", 0], ["key", "A"], ["key", "D"], ["view", "run"], ["key", "E"], ["key", "A"], ["view", "all"], ["key", "A"], ["pick", 0], ["key", "A"], ["key", "E"], ["wait"], ["restart"],
      ];
      let step = 0, ghost = !reduced;
      function ghostStep() {
        if (!ghost || handed || loading) return;
        const [op, arg] = PLAN[step++ % PLAN.length];
        if (op === "key") {
          const a = arg === "A" ? "yes" : arg === "D" ? "no" : "done";
          pressKey(arg); press(detail.querySelector(`[data-a="${a}"]`));
          ctx.after(160, () => { if (!handed) act(a, "ghost"); });
        } else if (op === "pick") { if (sel && byId(sel).options) { picks[sel] = arg; paintOpts(); } }
        else if (op === "view") setView(arg, false);
        else if (op === "restart") { step = 0; restart("ghost"); }
      }
      ctx.every(1900, ghostStep);
      ctx.onHand(() => { handed = true; ghost = false; });

      restart("load");
      return {};
    },
  });
})();
