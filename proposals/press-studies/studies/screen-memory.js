/* Memory, in Press: what an agent knows across sessions and where it learned it. Depth is who said so. What a person
   told it stands raised, a block each (firm: it holds until someone changes it); what it read in a file or a tool sits
   flush on the card, a hairline between (it holds while the source does); what it worked out by itself is cut into
   the card (it waits for someone to confirm it). So a glance says how far to trust each line. Confirm an inference
   and it rises out of the cut into the raised band, now yours; correct anything and it becomes yours too, the old
   wording kept beside it; forget it and it leaves, with Undo. A source that is gone says so in words and asks you to
   keep the memory as yours or let it go. Whose memory is a choice, so the four agents sit in a tray, told apart by their
   glyphs. Search is cut in; the list is one tab stop (Up and Down), and C confirms, E corrects, P pins, F forgets,
   Z undoes, / searches. A ghost tends Coder's memory until a hand arrives; after that the person drives. */
(function () {
  const SHAPES = {
    plan: [[0, 1, 14, 2.6], [0, 5.7, 9, 2.6], [0, 10.4, 12, 2.6]],
    search: [[4.5, 4.5, 5, 5]],
    build: [[0, 0.5, 6.2, 3.6], [7.8, 0.5, 6.2, 3.6], [0, 5.2, 2.4, 3.6], [4, 5.2, 6, 3.6], [11.6, 5.2, 2.4, 3.6], [0, 9.9, 6.2, 3.6], [7.8, 9.9, 6.2, 3.6]],
    review: Array.from({ length: 9 }, (_, i) => [(i % 3) * 5.2, Math.floor(i / 3) * 5.2, 3.6, 3.6]),
  };
  const glyph = (role) => `<svg class="gl" viewBox="0 0 20 20" aria-hidden="true"><rect class="fr" x="0.5" y="0.5" width="19" height="19" rx="4"/>`
    + SHAPES[role].map(([x, y, w, h]) => `<rect class="bk" x="${3 + x}" y="${3 + y}" width="${w}" height="${h}" rx="0.6"/>`).join("") + `</svg>`;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const AGENTS = [["Coder", "build"], ["Planner", "plan"], ["Researcher", "search"], ["Reviewer", "review"]];
  const ROLE = Object.fromEntries(AGENTS);
  /* A source, drawn as what it is: a person by an initial in the ink, a file or a tool by its mono name, an agent by its glyph. */
  const P = (n) => ["person", n], F = (n) => ["file", n], T = (n) => ["tool", n], G = (n) => ["agent", n];
  const actor = (a) => a[0] === "person" ? `<span class="pp"><span class="av" aria-hidden="true">${esc(a[1][0])}</span><b>${esc(a[1])}</b></span>`
    : a[0] === "agent" ? `<span class="pp">${glyph(ROLE[a[1]])}<b>${esc(a[1])}</b></span>` : `<code class="tl">${esc(a[1])}</code>`;
  const BANDS = [
    ["person", "From a person", "Told by someone on the team. Holds until someone changes it."],
    ["source", "From a source", "Read in a file or a tool. Holds while the source does."],
    ["inferred", "Inferred", "Worked out by the agent. Confirm it or correct it."],
  ];
  const M = (id, from, kind, text, src, where, when, used, more) => Object.assign({ id, from, kind, text, src, where, when, used }, more);
  /* Northwind's agents, as of Monday morning. */
  const MEMORY = {
    Coder: [
      M("c1", "person", "Fact", "Refunds are prorated by day, to the date the customer cancels.", P("Nick"), "in the run Refunds for annual plans", "Today, 10:14", "2h ago",
        { pin: true, quote: "By day. It’s what Stripe does and what support already promises.", uses: [["Fix rounding in the cart total", "today, 10:20"]] }),
      M("c2", "person", "Preference", "Use pnpm, never npm, in checkout-web.", P("Maya Okafor"), "in chat", "Oct 3", "today",
        { quote: "Lockfile is pnpm. npm install will rewrite it and break CI.", uses: [["Fix rounding in the cart total", "today, 10:04"], ["Bump vitest to 2.1", "Nov 27"], ["Add Apple Pay", "Nov 21"]] }),
      M("c3", "person", "Preference", "Keep commits small: one change each, the message in the imperative.", P("Nick"), "in a review of #431", "Sep 18", "today",
        { quote: "Split this into three commits, one per change.", uses: [["Fix rounding in the cart total", "today, 10:11"], ["Move tax into its own module", "Nov 28"]] }),
      M("c4", "person", "Preference", "Never touch the production database without asking.", P("Ana Reyes"), "as a workspace rule", "Aug 2", "today",
        { pin: true, uses: [["Fix rounding in the cart total", "today, 10:11"]] }),
      M("c5", "source", "File", "Tax rates live in src/tax/rates.ts, one table per region.", F("src/tax/rates.ts"), "in checkout-web", "Nov 28", "14m ago",
        { code: "export const rates = {\n  eu: { standard: 0.21, reduced: 0.09 },\n  uk: { standard: 0.2, reduced: 0.05 },", uses: [["Review #482", "today, 09:52"], ["Move tax into its own module", "Nov 28"]] }),
      M("c6", "source", "Fact", "Tests run with vitest; pnpm test -- <name> runs one file.", F("package.json"), "in checkout-web", "Oct 3", "today",
        { code: "\"test\": \"vitest run\",", uses: [["Fix rounding in the cart total", "today, 10:09"]] }),
      M("c7", "source", "Fact", "Staging migrations take --env staging; production migrates only from CI.", F("docs/deploys.md"), "in checkout-web", "Sep 30", "today",
        { gone: "docs/deploys.md was deleted in #471, Nov 26.", uses: [["Fix rounding in the cart total", "today, 10:11"]] }),
      M("c8", "source", "Fact", "The Team plan is $15 a seat.", F("pricing-2026.md"), "in billing-api", "Nov 2", "48m ago",
        { code: "| Team | $15 per seat, per month |", uses: [["Audit the pricing page", "today, 08:58"]] }),
      M("c9", "inferred", "Fact", "Orders over $10,000 skip line rounding.", G("Coder"), "from 3 tests in src/cart/total.test.ts", "Yesterday", "never",
        { code: "it(\"keeps cents on enterprise orders\", () => {\n  expect(total(bigOrder)).toBe(10412.37)", uses: [] }),
      M("c10", "inferred", "Fact", "The Team plan is $12 a seat.", T("postgres"), "from 212 invoices in billing.invoices", "Nov 20", "Nov 27",
        { conflict: "c8", uses: [["Draft the renewal email", "Nov 27"]] }),
      M("c11", "inferred", "Preference", "Deploys go out on Tuesdays and Thursdays.", T("vercel"), "from 41 production deploys since August", "Nov 12", "Nov 27",
        { uses: [["Publish the API changelog", "Nov 27"]] }),
      M("c12", "inferred", "Fact", "Jun Park reviews anything under src/tax.", T("github"), "from 9 pull requests", "Nov 20", "today",
        { uses: [["Move tax into its own module", "Nov 28"]] }),
    ],
    Planner: [
      M("p1", "person", "Preference", "Plans have at most five tasks; split anything bigger.", P("Nick"), "in chat", "Oct 14", "today", { uses: [["Refunds for annual plans", "today, 10:02"]] }),
      M("p2", "person", "Fact", "Maya owns checkout-web; Ana owns docs and billing-api.", P("Ana Reyes"), "in chat", "Sep 2", "today", { pin: true, uses: [["Refunds for annual plans", "today, 09:41"]] }),
      M("p3", "source", "Fact", "The Q4 roadmap puts refunds before seats.", F("roadmap/q4.md"), "in docs", "Oct 1", "today", { code: "1. Refunds for annual plans\n2. Seat-based billing", uses: [["Refunds for annual plans", "today, 09:41"]] }),
      M("p4", "inferred", "Preference", "Nick answers questions fastest before 11:00.", T("slack"), "from 64 answered questions", "Nov 18", "today", { uses: [["Refunds for annual plans", "today, 10:07"]] }),
      M("p5", "inferred", "Fact", "Onboarding emails go out from HubSpot, not Postmark.", T("hubspot"), "from 6 past campaigns", "today", "1h ago", { uses: [["Plan the onboarding emails", "today, 08:43"]] }),
    ],
    Researcher: [
      M("r1", "person", "Preference", "Cite the page and the line, not just the site.", P("Nick"), "in chat", "Sep 9", "today", { pin: true, uses: [["Audit the pricing page", "today, 08:58"]] }),
      M("r2", "source", "Fact", "Stripe prorates by the second, rounded to the cent.", T("web"), "on docs.stripe.com/billing/subscriptions/prorations", "Nov 14", "Nov 14", { uses: [["Refunds for annual plans", "Nov 14"]] }),
      M("r3", "source", "Fact", "38 refund requests this quarter, 31 from annual plans.", T("zendesk"), "in the Refunds view", "Today", "today", { uses: [["Refunds for annual plans", "today, 09:48"]] }),
      M("r4", "inferred", "Fact", "pricing.md is stale; pricing-2026.md is current.", G("Researcher"), "from the files’ dates and links", "Today", "today", { uses: [["Audit the pricing page", "today, 08:58"]] }),
    ],
    Reviewer: [],
  };
  let uid = 0;

  FlatPlayer.register({
    slug: "screen-memory",
    title: "Memory",
    tagline: "What an agent knows across sessions, and who said so.",
    css: `
.fs-screen-memory { --sunk: var(--surface-2); --sunk-shade: var(--cut-shade) }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .fs-screen-memory { --sunk: var(--slot); --sunk-shade: var(--slot-shade) } }
:root[data-theme="dark"] .fs-screen-memory { --sunk: var(--slot); --sunk-shade: var(--slot-shade) }
.fs-screen-memory .me { width: 100%; max-width: 1168px; display: grid; gap: 16px; font-family: var(--font); min-width: 0 }
.fs-screen-memory .me-in { animation: me-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes me-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-screen-memory .gl { flex: none; width: 20px; height: 20px; display: block }
.fs-screen-memory .gl .fr { fill: var(--tray) } .fs-screen-memory .gl .bk { fill: var(--fg-muted) }
.fs-screen-memory .av { flex: none; width: 18px; height: 18px; border-radius: var(--r-pill); display: grid; place-items: center; background: var(--surface-3); color: var(--fg); font: 500 10px/1 var(--font) }
.fs-screen-memory .pp { display: inline-flex; align-items: center; gap: 6px; min-width: 0 }
.fs-screen-memory .pp .gl { width: 18px; height: 18px }
.fs-screen-memory .pp b { font-weight: 500; color: var(--fg) }
.fs-screen-memory .tl { font: 400 12px/18px var(--mono); color: var(--fg); overflow-wrap: anywhere }
/* Header. */
.fs-screen-memory .me-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px 24px; min-width: 0 }
.fs-screen-memory .me-title { display: grid; min-width: 0 }
.fs-screen-memory .me-title h3 { margin: 0; font: 500 18px/26px var(--font); letter-spacing: -0.015em }
.fs-screen-memory .me-where { font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-screen-memory .me-where b { font-weight: 500; color: var(--fg) }
/* Whose memory: a choice, a tray of the four agents. */
.fs-screen-memory .me-tray { position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2px; padding: 3px; border-radius: 7px;
  background: var(--tray); box-shadow: var(--tray-shade); width: 480px; max-width: 100%; outline: none }
.fs-screen-memory .me-pick { position: absolute; left: 3px; top: 3px; bottom: 3px; width: calc((100% - 6px - 6px) / 4); border-radius: var(--r-control);
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); transform: translateX(calc(var(--i, 0) * (100% + 2px)));
  transition: transform var(--dur-responsive) var(--ease-responsive) }
.fs-screen-memory .me-seg { position: relative; height: 34px; border: 0; background: none; padding: 0 8px; border-radius: var(--r-control); cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 8px; font: 500 13px/1 var(--font); color: var(--fg-muted); white-space: nowrap; -webkit-tap-highlight-color: transparent;
  transition: color var(--dur-instant) var(--ease-out) }
.fs-screen-memory .me-seg[aria-checked="true"] { color: var(--fg) }
.fs-screen-memory .me-seg:focus-visible { outline: 2px solid var(--focus); outline-offset: -1px }
.fs-screen-memory .me-seg .gl { width: 18px; height: 18px }
/* Cards. */
.fs-screen-memory .me-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(320px, 400px); gap: 16px; height: 548px; min-width: 0 }
.fs-screen-memory .card { background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); min-width: 0; min-height: 0 }
.fs-screen-memory .me-listcard { display: grid; grid-template-rows: auto 1fr auto; overflow: hidden }
.fs-screen-memory .me-tools { display: flex; gap: 8px; padding: 12px; box-shadow: 0 1px 0 var(--line) }
.fs-screen-memory .search { position: relative; flex: 1; min-width: 0 }
.fs-screen-memory .search input { all: unset; box-sizing: border-box; width: 100%; height: 32px; padding: 0 36px 0 32px; border-radius: var(--r-control); background: var(--cut);
  box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control); font: 400 14px var(--font); color: var(--fg) }
.fs-screen-memory .search input::placeholder { color: var(--fg-muted) }
.fs-screen-memory .search input:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px }
.fs-screen-memory .search svg { position: absolute; left: 10px; top: 9px; width: 14px; height: 14px; fill: none; stroke: var(--fg-muted); stroke-width: 1.5; stroke-linecap: round; pointer-events: none }
.fs-screen-memory .search kbd { position: absolute; right: 8px; top: 7px; font: 400 12px/18px var(--mono); color: var(--fg-muted); padding: 0 5px; border-radius: var(--r-control); box-shadow: 0 0 0 1px var(--line) }
.fs-screen-memory .me-list { margin: 0; padding: 4px 12px 12px; overflow: auto; outline: none; min-height: 0 }
.fs-screen-memory .band { padding-top: 12px }
.fs-screen-memory .band-h { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; padding: 0 2px 8px }
.fs-screen-memory .band-h b { font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg) }
.fs-screen-memory .band-h span { font-size: 12px; line-height: 16px; color: var(--fg-muted) }
.fs-screen-memory .band-rows { display: grid; gap: 4px }
.fs-screen-memory .band[data-b="source"] .band-rows { gap: 0 }
.fs-screen-memory .band-none { padding: 2px 2px 4px; font-size: 13px; color: var(--fg-muted) }
/* The ladder: raised (a person said so), flush (a source says so), cut in (inferred). */
.fs-screen-memory .mr { position: relative; display: grid; gap: 2px; padding: 10px 12px; border-radius: var(--r-control); cursor: pointer; min-width: 0;
  -webkit-tap-highlight-color: transparent; transition: background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
.fs-screen-memory .mr[data-b="person"] { background: var(--block); box-shadow: var(--highlight), var(--block-lift) }
.fs-screen-memory .mr[data-b="source"] { background: none }
.fs-screen-memory .mr[data-b="source"] + .mr[data-b="source"]::before { content: ""; position: absolute; left: 12px; right: 12px; top: 0; height: 1px; background: var(--line) }
.fs-screen-memory .mr[data-b="source"]:hover { background: var(--surface-2) }
.fs-screen-memory .mr[data-b="inferred"] { background: var(--sunk); box-shadow: var(--sunk-shade) }
.fs-screen-memory .mr-t { font-size: 14px; line-height: 20px; color: var(--fg); overflow-wrap: anywhere }
.fs-screen-memory .mr-m { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; font-size: 12px; line-height: 18px; color: var(--fg-muted) }
.fs-screen-memory .mr-m .w { color: var(--fg); font-weight: 500 }
.fs-screen-memory .mr-m .w.is-warn { color: var(--warning) }
.fs-screen-memory .mr[aria-selected="true"] { outline: 1.5px solid var(--fg); outline-offset: 1px }
.fs-screen-memory .me-list:focus-visible .mr[aria-selected="true"] { outline: 2px solid var(--focus); outline-offset: 1px }
.fs-screen-memory .mr.is-new { animation: me-rise var(--dur-responsive) var(--ease-responsive) both }
@keyframes me-rise { from { opacity: 0; transform: translateY(8px) } }
.fs-screen-memory .mr.is-leaving { animation: me-leave var(--dur-exit-responsive) var(--ease-out) forwards }
@keyframes me-leave { to { opacity: 0; transform: translateY(-4px) scale(0.98) } }
.fs-screen-memory .me-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 44px; padding: 6px 8px 6px 16px; box-shadow: 0 -1px 0 var(--line);
  font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-screen-memory .me-foot > span:first-child { min-width: 0 }
.fs-screen-memory .me-empty { padding: 40px 16px; text-align: center; font-size: 13px; color: var(--fg-muted); display: grid; justify-items: center; gap: 4px }
.fs-screen-memory .me-empty b { font-size: 14px; font-weight: 500; color: var(--fg) }
.fs-screen-memory .me-empty p { margin: 0; max-width: 40ch }
.fs-screen-memory .me-empty .btn { margin-top: 10px }
/* Buttons. */
.fs-screen-memory .btn { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 32px; padding: 0 12px;
  border-radius: var(--r-control); cursor: pointer; background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font);
  white-space: nowrap; -webkit-tap-highlight-color: transparent; transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-screen-memory .btn:hover { background: var(--surface-2) }
.fs-screen-memory .btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-screen-memory .btn:active, .fs-screen-memory .btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-screen-memory .btn.is-quiet { background: none; box-shadow: none; padding: 0 8px }
.fs-screen-memory .btn.is-quiet:hover { background: var(--surface-2) }
.fs-screen-memory .btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
.fs-screen-memory .btn[data-tone="accent"]:hover { background: var(--accent-hover) }
.fs-screen-memory .btn[data-tone="danger"] { color: var(--danger) }
.fs-screen-memory .btn kbd { font: 400 12px/1 var(--mono); opacity: 0.7 }
/* The open memory. */
.fs-screen-memory .me-detail { display: grid; grid-template-rows: auto 1fr auto; overflow: hidden }
.fs-screen-memory .dt-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 49px; padding: 12px 20px; box-shadow: 0 1px 0 var(--line);
  font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-screen-memory .dt-top b { font-weight: 500; color: var(--fg) }
.fs-screen-memory .dt-back { display: none }
.fs-screen-memory .dt-main { overflow: auto; padding: 20px; display: grid; align-content: start; gap: 16px; min-height: 0 }
.fs-screen-memory .dt-enter { animation: me-swap var(--dur-responsive) var(--ease-responsive) both }
@keyframes me-swap { from { opacity: 0; transform: translateY(4px) } }
.fs-screen-memory .dt-main h4 { margin: 0; font: 500 16px/24px var(--font); letter-spacing: -0.01em; overflow-wrap: anywhere }
.fs-screen-memory .was { margin: -10px 0 0; font-size: 13px; color: var(--fg-muted) }
.fs-screen-memory .was s { text-decoration-thickness: 1px }
.fs-screen-memory .sec { display: grid; gap: 6px; min-width: 0 }
.fs-screen-memory .lbl { font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg-muted) }
.fs-screen-memory .src { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-screen-memory .quote { margin: 0; padding: 8px 12px; border-radius: var(--r-control); background: var(--surface-2); font-size: 13px; line-height: 20px; color: var(--fg) }
.fs-screen-memory pre { margin: 0; padding: 8px 12px; border-radius: var(--r-control); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control);
  font: 400 12px/18px var(--mono); color: var(--fg); white-space: pre-wrap; overflow-wrap: anywhere }
.fs-screen-memory .note { margin: 0; padding: 10px 12px; border-radius: var(--r-control); box-shadow: inset 0 0 0 1px var(--line-strong); font-size: 13px; line-height: 20px }
.fs-screen-memory .note b { font-weight: 500 } .fs-screen-memory .note .is-warn { color: var(--warning); font-weight: 500 }
.fs-screen-memory .uses { list-style: none; margin: 0; padding: 0; font-size: 13px; line-height: 20px }
.fs-screen-memory .uses li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; padding: 6px 0 }
.fs-screen-memory .uses li + li { box-shadow: 0 -1px 0 var(--line) }
.fs-screen-memory .uses time { color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-screen-memory .dt-facts { margin: 0; display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 16px; font-size: 13px; line-height: 20px }
.fs-screen-memory .dt-facts dt { color: var(--fg-muted) } .fs-screen-memory .dt-facts dd { margin: 0 }
.fs-screen-memory .edit { display: grid; gap: 6px }
.fs-screen-memory .edit textarea { all: unset; box-sizing: border-box; display: block; width: 100%; min-height: 88px; padding: 8px 10px; border-radius: var(--r-control); background: var(--cut);
  box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control); font: 400 14px/20px var(--font); color: var(--fg); white-space: pre-wrap; overflow-wrap: anywhere }
.fs-screen-memory .edit textarea:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px }
.fs-screen-memory .edit span:last-child { font-size: 12px; color: var(--fg-muted) }
.fs-screen-memory .dt-acts { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; padding: 12px 20px; box-shadow: 0 -1px 0 var(--line) }
.fs-screen-memory .dt-acts .lead { margin-right: auto }
.fs-screen-memory .dt-none { display: grid; align-content: center; gap: 6px; padding: 32px; font-size: 13px; color: var(--fg-muted) }
.fs-screen-memory .dt-none b { font-size: 14px; font-weight: 500; color: var(--fg) }
.fs-screen-memory .dt-none p { margin: 0 }
/* Loading. */
.fs-screen-memory .sk { display: grid; gap: 8px; padding: 12px; border-radius: var(--r-control) }
.fs-screen-memory .sk i { display: block; height: 10px; border-radius: 2px; background: var(--surface-2); animation: me-breathe 1.6s ease-in-out infinite }
.fs-screen-memory .sk-h { width: 110px; height: 10px; margin: 14px 2px 4px; border-radius: 2px; background: var(--surface-2); animation: me-breathe 1.6s ease-in-out infinite }
@keyframes me-breathe { 50% { opacity: 0.55 } }
@media (prefers-reduced-motion: reduce) { .fs-screen-memory .sk i, .fs-screen-memory .sk-h { animation: none } }
/* Phone. */
@container (max-width: 720px) {
  .fs-screen-memory .me-body { grid-template-columns: minmax(0, 1fr); height: 520px }
  .fs-screen-memory .me.is-open .me-body { height: 600px }
  .fs-screen-memory .me-tray { width: 100% }
  .fs-screen-memory .me-seg { flex-direction: column; gap: 4px; height: 52px; font-size: 12px }
  .fs-screen-memory .me-detail { display: none }
  .fs-screen-memory .me.is-open .me-detail { display: grid }
  .fs-screen-memory .me.is-open .me-listcard, .fs-screen-memory .me.is-open .me-tray { display: none }
  .fs-screen-memory .dt-back { display: inline-flex; margin-left: -8px }
  .fs-screen-memory .dt-top { padding: 8px 16px }
  .fs-screen-memory .dt-main { padding: 16px }
  .fs-screen-memory .dt-acts { padding: 12px 16px }
  .fs-screen-memory .btn kbd, .fs-screen-memory .search kbd { display: none }
  .fs-screen-memory .search input { padding-right: 10px }
  .fs-screen-memory .me-tools .btn { padding: 0 10px }
  .fs-screen-memory .me-list { padding: 4px 8px 12px }
}
/* The tile: the heart, the ladder of who said so. */
.fs-screen-memory.is-tile .me { width: min(100%, 310px); gap: 8px }
.fs-screen-memory.is-tile .me-tray, .fs-screen-memory.is-tile .me-detail, .fs-screen-memory.is-tile .me-where, .fs-screen-memory.is-tile .me-tools,
.fs-screen-memory.is-tile .me-foot, .fs-screen-memory.is-tile .band-h span, .fs-screen-memory.is-tile .mr-m { display: none }
.fs-screen-memory.is-tile .me-head { flex-wrap: nowrap; align-items: baseline }
.fs-screen-memory.is-tile .me-title h3 { font-size: 14px; line-height: 20px }
.fs-screen-memory .me-fig { font-size: 13px; color: var(--fg-muted); white-space: nowrap }
.fs-screen-memory:not(.is-tile) .me-fig { display: none }
.fs-screen-memory.is-tile .me-body { height: auto; grid-template-columns: minmax(0, 1fr) }
.fs-screen-memory.is-tile .me-listcard { grid-template-rows: auto }
.fs-screen-memory.is-tile .me-list { padding: 0 8px 8px; overflow: hidden; max-height: 206px }
.fs-screen-memory.is-tile .band { padding-top: 8px }
.fs-screen-memory.is-tile .band-h { padding-bottom: 4px }
.fs-screen-memory.is-tile .band-rows .mr:nth-child(n+2) { display: none }
.fs-screen-memory.is-tile .mr { padding: 7px 10px }
.fs-screen-memory.is-tile .mr-t { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
@media (forced-colors: active) { .fs-screen-memory .card, .fs-screen-memory .mr[data-b="person"], .fs-screen-memory .me-pick { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), tile = ctx.tile, on = (el, t, f) => el.addEventListener(t, f, { signal: S });
      const id = "me" + ++uid;
      host.innerHTML = `
<section class="me" aria-labelledby="${id}-t">
  <header class="me-head me-in" style="--i:0">
    <div class="me-title"><h3 id="${id}-t">Memory</h3><span class="me-where"></span></div>
    <span class="me-fig"></span>
    <div class="me-tray" role="radiogroup" aria-label="Whose memory" tabindex="0"><span class="me-pick" aria-hidden="true"></span>${AGENTS.map(([n, r], i) =>
      `<button type="button" class="me-seg" role="radio" tabindex="-1" data-a="${n}" aria-checked="${i === 0}">${glyph(r)}${n}</button>`).join("")}</div>
  </header>
  <div class="me-body">
    <div class="card me-listcard me-in" style="--i:1">
      <div class="me-tools"><label class="search"><span class="sr-only">Search memory</span><svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.25"/><path d="M9.25 9.25 12.5 12.5"/></svg><input type="search" placeholder="Search what it knows" aria-keyshortcuts="/"><kbd aria-hidden="true">/</kbd></label><button type="button" class="btn" data-a="add">Add memory</button></div>
      <div class="me-list" role="listbox" tabindex="0" aria-label="Memories"></div>
      <div class="me-foot"><span class="me-say"></span><span class="me-foot-b"></span></div>
    </div>
    <div class="card me-detail me-in" style="--i:2" role="region" aria-label="Memory"></div>
  </div>
  <p class="sr-only" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const root = $(".me"), list = $(".me-list"), detail = $(".me-detail"), tray = $(".me-tray"), live = $("[aria-live]"), say = $(".me-say"), footB = $(".me-foot-b"), q = $(".search input");
      const segs = [...tray.querySelectorAll(".me-seg")];

      let data, agent = "Coder", sel = null, loading = true, opened = false, editing = null, undo = null, query = "", handed = false, fresh = new Set();
      const reset = () => { data = {}; for (const k in MEMORY) data[k] = MEMORY[k].map((m) => Object.assign({}, m)); undo = null; editing = null; };
      reset();
      const mems = () => data[agent];
      const byId = (k) => mems().find((m) => m.id === k);
      const matches = (m) => !query || (m.text + " " + m.src[1] + " " + m.where).toLowerCase().includes(query.toLowerCase());
      const visible = () => BANDS.flatMap(([b]) => mems().filter((m) => m.from === b && matches(m)));
      const needs = () => mems().filter((m) => m.from === "inferred" || m.gone).length;
      const isNarrow = () => host.clientWidth <= 720;

      function paintHead() {
        const n = mems().length, k = needs();
        $(".me-where").innerHTML = `<b>Northwind</b> · ${agent}’s memory across sessions · ${loading ? "loading" : n ? `${n} ${n === 1 ? "memory" : "memories"}, ${k ? `${k} need a look` : "nothing needs a look"}` : "nothing yet"}`;
        $(".me-fig").textContent = loading ? "" : k ? `${k} need a look` : `${n} known`;
        const i = AGENTS.findIndex(([a]) => a === agent);
        $(".me-pick").style.setProperty("--i", i);
        segs.forEach((s, j) => s.setAttribute("aria-checked", String(j === i)));
      }
      const word = (m) => m.gone ? ["Source gone", true] : m.conflict && byId(m.conflict) ? ["Conflicts", true] : m.pin ? ["Pinned", false] : null;
      const rowHTML = (m) => {
        const w = word(m);
        return `<div class="mr${fresh.has(m.id) ? " is-new" : ""}" role="option" id="${id}-${m.id}" data-id="${m.id}" data-b="${m.from}" aria-selected="${m.id === sel}">
<span class="mr-t">${esc(m.text)}</span><span class="mr-m">${actor(m.src)}<span>${esc(m.where)}</span><span>· ${m.used === "never" ? "not used yet" : "used " + esc(m.used)}</span>${w ? `<span class="w${w[1] ? " is-warn" : ""}">${w[0]}</span>` : ""}</span></div>`;
      };
      function buildList() {
        if (loading) {
          list.setAttribute("aria-busy", "true"); list.removeAttribute("aria-activedescendant");
          list.innerHTML = [3, 2, 2].map((n) => `<div class="sk-h" aria-hidden="true"></div>` + Array.from({ length: tile ? 1 : n }, (_, i) => `<div class="sk" aria-hidden="true"><i style="width:${[78, 62, 70][i]}%"></i><i style="width:${[40, 48, 36][i]}%"></i></div>`).join("")).join("");
          return;
        }
        list.removeAttribute("aria-busy");
        if (!mems().length) {
          list.innerHTML = `<div class="me-empty" role="presentation"><b>${agent} remembers nothing yet</b><p>It learns from what you tell it in a run, the files it reads and what it works out. Start by telling it something it should always know.</p><button type="button" class="btn" data-a="add">Teach ${agent} something</button></div>`;
          fresh.clear(); list.removeAttribute("aria-activedescendant"); return;
        }
        const vis = visible();
        if (!vis.length) {
          list.innerHTML = `<div class="me-empty" role="presentation"><b>Nothing mentions “${esc(query)}”</b><p>${agent} only knows what it was told, read or worked out.</p><button type="button" class="btn" data-a="add-q">Add “${esc(query)}” as a memory</button></div>`;
          fresh.clear(); list.removeAttribute("aria-activedescendant"); return;
        }
        list.innerHTML = BANDS.map(([b, name, line]) => {
          const rows = mems().filter((m) => m.from === b && matches(m));
          if (query && !rows.length) return "";
          return `<div class="band" data-b="${b}" role="group" aria-labelledby="${id}-${b}"><div class="band-h"><b id="${id}-${b}">${name} · ${rows.length}</b><span>${line.replace("the agent", agent)}</span></div><div class="band-rows">${rows.length ? rows.map(rowHTML).join("") : `<div class="band-none" role="presentation">${b === "inferred" ? "Nothing to confirm." : "None yet."}</div>`}</div></div>`;
        }).join("");
        fresh.clear();
        paintSel();
      }
      function paintSel() {
        list.querySelectorAll(".mr").forEach((r) => r.setAttribute("aria-selected", String(r.dataset.id === sel)));
        if (sel && list.querySelector(`[data-id="${sel}"]`)) list.setAttribute("aria-activedescendant", `${id}-${sel}`); else list.removeAttribute("aria-activedescendant");
      }
      const keepInView = () => { const r = list.querySelector(`.mr[data-id="${sel}"]`); if (!r || tile) return; const lr = list.getBoundingClientRect(), rr = r.getBoundingClientRect();
        if (rr.top < lr.top + 4) list.scrollTop -= lr.top + 4 - rr.top; else if (rr.bottom > lr.bottom - 4) list.scrollTop += rr.bottom - lr.bottom + 4; };
      const BAND_NAME = Object.fromEntries(BANDS.map(([b, n]) => [b, n]));
      function paintDetail(swap) {
        if (tile) return;
        const enter = swap && !reduced ? " dt-enter" : "";
        const back = `<button type="button" class="btn is-quiet dt-back" data-a="back">Back</button>`;
        if (loading) { detail.innerHTML = `<div></div><div class="dt-main"></div><div></div>`; return; }
        if (editing) {
          const m = editing.id && byId(editing.id);
          detail.innerHTML = `<div class="dt-top">${back}<b>${m ? "Correct a memory" : `Teach ${agent} something`}</b><span>Saved as yours</span></div>
<div class="dt-main${enter}"><label class="edit"><span class="lbl">${m ? "What is true" : "What it should know"}</span><textarea rows="3">${esc(editing.text)}</textarea><span>${agent} uses this from its next run on, in every project.</span></label>
${m ? `<div class="sec"><span class="lbl">It said</span><p class="quote">${esc(m.text)}</p></div>` : ""}</div>
<div class="dt-acts"><button type="button" class="btn" data-a="cancel">Cancel</button><button type="button" class="btn" data-tone="accent" data-a="save">Save</button></div>`;
          return;
        }
        const m = sel && byId(sel);
        if (!m) {
          detail.innerHTML = `<div class="dt-top">${back}<span></span></div><div class="dt-main${enter}"><div class="dt-none"><b>${mems().length ? "Pick a memory" : "Nothing to show"}</b><p>${mems().length ? "See where it was learned, where it was used, and confirm, correct or forget it." : `When ${agent} learns something, you’ll see who said so here.`}</p></div></div><div></div>`;
          return;
        }
        const con = m.conflict && byId(m.conflict);
        let body = `<h4 id="${id}-h">${esc(m.text)}</h4>`;
        if (m.was) body += `<p class="was">Was: <s>${esc(m.was)}</s></p>`;
        if (m.gone) body += `<p class="note"><span class="is-warn">Source gone.</span> ${esc(m.gone)} ${agent} still uses this. Keep it as yours, or forget it.</p>`;
        if (con) body += `<p class="note"><span class="is-warn">Conflicts</span> with “${esc(con.text)}”, ${con.from === "person" ? "which a person told it" : "read in " + esc(con.src[1])}. Only one can be true.</p>`;
        body += `<div class="sec"><span class="lbl">${m.from === "inferred" ? "Worked out" : "Learned"}</span><span class="src">${actor(m.src)}<span>${esc(m.where)} · ${esc(m.when)}</span></span>${m.quote ? `<p class="quote">“${esc(m.quote)}”</p>` : ""}${m.code ? `<pre>${esc(m.code)}</pre>` : ""}</div>`;
        body += `<dl class="dt-facts"><dt>Kind</dt><dd>${m.kind}</dd><dt>Last used</dt><dd>${m.used === "never" ? "Not yet" : esc(m.used)}</dd>${m.pin ? "<dt>Kept</dt><dd>Pinned, never forgotten on its own</dd>" : ""}</dl>`;
        body += `<div class="sec"><span class="lbl">Used in</span>${m.uses.length ? `<ul class="uses">${m.uses.map(([r, t]) => `<li><span>${esc(r)}</span><time>${esc(t)}</time></li>`).join("")}</ul>` : `<span class="src">No run has used it yet.</span>`}</div>`;
        const yes = m.gone ? `<button type="button" class="btn" data-tone="accent" data-a="keep" aria-keyshortcuts="C">Keep as mine <kbd aria-hidden="true">C</kbd></button>`
          : m.from === "inferred" ? `<button type="button" class="btn" data-tone="accent" data-a="confirm" aria-keyshortcuts="C">Confirm <kbd aria-hidden="true">C</kbd></button>` : "";
        detail.innerHTML = `<div class="dt-top">${back}<b>${BAND_NAME[m.from]}</b><span>${m.kind}</span></div>
<div class="dt-main${enter}" role="group" aria-labelledby="${id}-h">${body}</div>
<div class="dt-acts"><button type="button" class="btn is-quiet lead" data-tone="danger" data-a="forget" aria-keyshortcuts="F">Forget <kbd aria-hidden="true">F</kbd></button><button type="button" class="btn" data-a="pin" aria-keyshortcuts="P" aria-pressed="${!!m.pin}">${m.pin ? "Unpin" : "Pin"} <kbd aria-hidden="true">P</kbd></button><button type="button" class="btn" data-a="correct" aria-keyshortcuts="E">Correct <kbd aria-hidden="true">E</kbd></button>${yes}</div>`;
      }
      function paintFoot() {
        footB.innerHTML = undo ? `<button type="button" class="btn is-quiet" data-a="undo" aria-keyshortcuts="Z">Undo</button>` : "";
        if (!undo) say.textContent = loading ? "Loading" : query ? `${visible().length} of ${mems().length} match` : mems().length && !isNarrow() ? "Up and Down to move" : "";
      }
      function paint(swap) { paintHead(); buildList(); paintDetail(swap); paintFoot(); }
      function select(k, swap = true) { if (k === sel && !editing) return; sel = k; editing = null; paintSel(); paintDetail(swap); keepInView(); }
      function move(d) {
        const v = visible(); if (!v.length) return;
        let i = v.findIndex((m) => m.id === sel);
        i = i < 0 ? (d > 0 ? 0 : v.length - 1) : Math.max(0, Math.min(v.length - 1, i + d));
        select(v[i].id);
      }
      function openPhone() { if (!isNarrow() || (!sel && !editing)) return; opened = true; root.classList.add("is-open"); const b = detail.querySelector(".dt-back"); if (b) b.focus({ preventScroll: true }); }
      function closePhone() { opened = false; root.classList.remove("is-open"); list.focus({ preventScroll: true }); keepInView(); }
      const toYours = (m, how) => { m.from = "person"; m.src = P("Nick"); m.where = how; m.when = "Just now"; m.gone = null; m.conflict = null; m.quote = null; fresh.add(m.id); const a = mems(); a.splice(a.indexOf(m), 1); a.unshift(m); };
      function run(a, by) {
        if (loading) return;
        const m = sel && byId(sel);
        const focusList = by === "hand" || by === "key";
        if (a === "add" || a === "add-q") { editing = { id: null, text: a === "add-q" ? query : "" }; paintDetail(true); openPhone(); focusEdit(); return; }
        if (a === "cancel") { editing = null; paintDetail(true); if (opened && !sel) closePhone(); else list.focus({ preventScroll: true }); return; }
        if (a === "save") {
          const t = (detail.querySelector("textarea").value || "").trim();
          if (!t) { detail.querySelector("textarea").focus(); return; }
          if (editing.id) { const e = byId(editing.id); if (t !== e.text) { e.was = e.text; e.text = t; } toYours(e, "corrected by you"); sel = e.id; live.textContent = `Corrected. ${agent} now knows: ${t}`; }
          else { const n = M("n" + Date.now(), "person", "Fact", t, P("Nick"), "told by you", "Just now", "never", { uses: [] }); mems().unshift(n); fresh.add(n.id); sel = n.id; live.textContent = `Saved. ${agent} now knows: ${t}`; }
          editing = null; query = ""; q.value = ""; undo = null; paint(true); keepInView();
          if (focusList) list.focus({ preventScroll: true });
          return;
        }
        if (!m) return;
        if (a === "confirm" && m.from === "inferred") {
          toYours(m, "confirmed by you"); live.textContent = `Confirmed: ${m.text}`; say.textContent = "Confirmed, now from a person"; undo = null; paint(false); keepInView();
        } else if (a === "keep" && m.gone) {
          toYours(m, "kept by you after its source went"); live.textContent = `Kept as yours: ${m.text}`; say.textContent = "Kept as yours"; undo = null; paint(false); keepInView();
        } else if (a === "pin") {
          m.pin = !m.pin; live.textContent = (m.pin ? "Pinned: " : "Unpinned: ") + m.text; paint(false);
        } else if (a === "correct") {
          editing = { id: m.id, text: m.text }; paintDetail(true); focusEdit();
        } else if (a === "forget") {
          const i = mems().indexOf(m), v = visible(), vi = v.indexOf(m);
          const nx = v[vi + 1] || v[vi - 1];
          const r = list.querySelector(`.mr[data-id="${m.id}"]`);
          const done = () => {
            mems().splice(mems().indexOf(m), 1); undo = { m, i };
            sel = nx ? nx.id : null; paint(true); keepInView();
            say.textContent = `Forgot “${m.text.length > 40 ? m.text.slice(0, 38) + "…" : m.text}”`;
            live.textContent = `Forgot: ${m.text.replace(/\.$/, "")}. Z to undo`;
            if (focusList) list.focus({ preventScroll: true });
          };
          if (r && !reduced) { r.classList.add("is-leaving"); ctx.after(150, done); } else done();
        }
      }
      function doUndo() {
        if (!undo) return;
        const { m, i } = undo; mems().splice(Math.min(i, mems().length), 0, m); fresh.add(m.id); sel = m.id; undo = null; paint(true); keepInView();
        live.textContent = `Remembered again: ${m.text}`; say.textContent = "Remembered again";
      }
      function focusEdit() { const t = detail.querySelector("textarea"); if (t && !tile) { t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); } }
      function load(who, by) {
        agent = who; loading = true; sel = null; editing = null; undo = null; query = ""; q.value = ""; opened = false; root.classList.remove("is-open");
        paint(false); live.textContent = `Loading ${who}’s memory`;
        ctx.after(reduced ? 0 : 700, () => {
          if (agent !== who) return;
          loading = false; sel = !tile && !isNarrow() && mems().length ? mems()[0].id : null;
          paint(true);
          live.textContent = mems().length ? `${who}: ${mems().length} memories, ${needs()} need a look` : `${who} remembers nothing yet`;
        });
      }
      const press = (b) => { if (!b) return; b.classList.add("is-down"); ctx.after(120, () => b.classList.remove("is-down")); };

      on(list, "click", (e) => {
        const b = e.target.closest("[data-a]"); if (b) { run(b.dataset.a, "hand"); return; }
        const r = e.target.closest(".mr"); if (!r) return; select(r.dataset.id); openPhone();
      });
      on(list, "keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
        else if (e.key === "Home") { e.preventDefault(); const v = visible(); if (v.length) select(v[0].id); }
        else if (e.key === "End") { e.preventDefault(); const v = visible(); if (v.length) select(v[v.length - 1].id); }
        else if (e.key === "Enter") { e.preventDefault(); if (!sel) move(1); else openPhone(); }
      });
      on(list, "focus", () => { if (!sel && !loading) { const v = visible(); if (v.length) select(v[0].id); } });
      on(tray, "click", (e) => { const b = e.target.closest(".me-seg"); if (b && b.dataset.a !== agent) { load(b.dataset.a, "hand"); b.focus({ preventScroll: true }); } });
      on(tray, "keydown", (e) => {
        const i = AGENTS.findIndex(([a]) => a === agent);
        const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (d) { e.preventDefault(); const n = AGENTS[(i + d + 4) % 4][0]; load(n, "hand"); segs[(i + d + 4) % 4].focus({ preventScroll: true }); }
      });
      on(tray, "focus", () => segs[AGENTS.findIndex(([a]) => a === agent)].focus({ preventScroll: true }));
      on(q, "input", () => { query = q.value.trim(); if (sel && !visible().some((m) => m.id === sel)) sel = null; buildList(); paintFoot(); if (!editing) paintDetail(false); });
      on(q, "keydown", (e) => { if (e.key === "ArrowDown" || e.key === "Enter") { e.preventDefault(); list.focus({ preventScroll: true }); const v = visible(); if (v.length && !v.some((m) => m.id === sel)) select(v[0].id); } if (e.key === "Escape" && q.value) { e.preventDefault(); e.stopPropagation(); q.value = ""; query = ""; buildList(); paintFoot(); } });
      on($(".me-tools .btn"), "click", () => run("add", "hand"));
      on(detail, "click", (e) => { const b = e.target.closest("[data-a]"); if (!b) return; if (b.dataset.a === "back") { editing = null; closePhone(); paintDetail(false); } else run(b.dataset.a, "hand"); });
      on(footB, "click", (e) => { if (e.target.closest('[data-a="undo"]')) { doUndo(); list.focus({ preventScroll: true }); } });
      on(host, "keydown", (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
        if (e.target.matches("input, textarea")) {
          if (e.target.matches("textarea") && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); run("save", "key"); }
          else if (e.target.matches("textarea") && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); run("cancel", "key"); }
          return;
        }
        const k = e.key.toLowerCase();
        const map = { c: byId(sel) && byId(sel).gone ? "keep" : "confirm", e: "correct", p: "pin", f: "forget", delete: "forget", backspace: "forget" };
        if (k === "/") { e.preventDefault(); q.focus(); }
        else if (k === "z") { e.preventDefault(); doUndo(); }
        else if (map[k] && sel && !editing) { e.preventDefault(); press(detail.querySelector(`[data-a="${map[k]}"]`)); run(map[k], "key"); }
        else if (e.key === "Escape" && opened) { e.preventDefault(); e.stopPropagation(); closePhone(); }
      });
      on(window, "resize", () => { if (!isNarrow() && opened) { opened = false; root.classList.remove("is-open"); } });

      /* The ghost tends Coder's memory: confirms an inference, forgets the stale price, searches, keeps a memory whose
         file is gone, looks in on Reviewer, and starts again. */
      const PLAN = [["sel", "c9"], ["do", "confirm"], ["sel", "c10"], ["do", "forget"], ["q", "deploy"], ["sel", "c7"], ["q", ""], ["do", "keep"], ["sel", "c12"], ["agent", "Reviewer"], ["wait"], ["again"]];
      let k = 0;
      function ghost() {
        if (handed || loading || reduced) return;
        const [op, arg] = PLAN[k++ % PLAN.length];
        if (op === "sel") { if (byId(arg)) select(arg); }
        else if (op === "do") { press(detail.querySelector(`[data-a="${arg}"]`)); ctx.after(160, () => { if (!handed) run(arg, "ghost"); }); }
        else if (op === "q") { q.value = arg; query = arg; if (sel && !visible().some((m) => m.id === sel)) sel = null; buildList(); paintFoot(); }
        else if (op === "agent") load(arg, "ghost");
        else if (op === "again") { k = 0; reset(); load("Coder", "ghost"); }
      }
      ctx.every(2000, ghost);
      ctx.onHand(() => { handed = true; });

      load("Coder", "load");
      return {};
    },
  });
})();
