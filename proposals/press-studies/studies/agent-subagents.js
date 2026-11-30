/* Subagents, in Press: a parent agent splits its task into pieces, hands each to a subagent, and takes them back.
   The parent's body is a strip of four pieces, raised blocks in its own small tray, each carrying the glyph of the
   subagent it goes to (agent-team's shapes, in neutral ink: the Researcher's one cap, the Coder's bricks, the
   Reviewer's grid, the Planner's bars). Fanning out, a piece lifts out of the strip and settles into its subagent's
   row, leaving an empty place in the parent; there it works (the cap glides, the bricks are laid, the grid checks
   flush, the bars press in turn) while a slot under its task fills toward done. Each one finishes when it finishes:
   its result replaces the slot and its piece lifts back into its place in the parent. One fails: its piece presses
   down and stays in its row, the word Failed and Retry beside it. When every place is full again the pieces close up
   and become one block, the merged answer, and Open pull request is the one accent. Depth is where the work is. */
(function () {
  const SUBS = [
    { kind: "search", name: "Find every call to <code>applyDiscount</code>", say: "Find every call to applyDiscount", ok: "14 calls in 6 files", ms: 2600 },
    { kind: "build", name: "Fix rounding in <code>cart.ts</code>", say: "Fix rounding in cart.ts", ok: "+12 −4 lines, 1 file", okSay: "12 lines added, 4 removed", ms: 4300 },
    { kind: "review", name: "Run the checkout end-to-end tests", say: "Run the checkout end-to-end tests", ok: "48 of 48 passed", fail: "Timed out at step 7 of 12", failAt: 0.58, ms: 3400, retryMs: 2600 },
    { kind: "plan", name: "Draft the v2.4 release notes", say: "Draft the v2.4 release notes", ok: "6 entries, 2 breaking", ms: 5200 },
  ];
  const ANSWER = "Ready to ship v2.4";
  const ANSWER_FACT = "Rounding fixed in 6 places, 48 tests pass, notes drafted";
  /* The glyphs, after agent-queue: blocks [x, y, w, h] in a 14-unit box. */
  const SHAPES = {
    plan: [[0, 1, 14, 2.6], [0, 5.7, 9, 2.6], [0, 10.4, 12, 2.6]],
    search: [[4.5, 4.5, 5, 5]],
    build: [[0, 0.5, 6.2, 3.6], [7.8, 0.5, 6.2, 3.6], [0, 5.2, 2.4, 3.6], [4, 5.2, 6, 3.6], [11.6, 5.2, 2.4, 3.6], [0, 9.9, 6.2, 3.6], [7.8, 9.9, 6.2, 3.6]],
    review: Array.from({ length: 9 }, (_, i) => [(i % 3) * 5.2, Math.floor(i / 3) * 5.2, 3.6, 3.6]),
  };
  const ORDER_BUILD = [5, 6, 2, 3, 4, 0, 1];
  const GLIDE = [[0, 0], [-4.5, -4.5], [4.5, -4.5], [4.5, 4.5], [-4.5, 4.5]];
  const svg = (kind) => `<svg class="sa-g" viewBox="0 0 14 14" aria-hidden="true">`
    + SHAPES[kind].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="0.7"/>`).join("") + `</svg>`;
  /* How each glyph works while its subagent runs; n counts ticks. */
  const WORK = {
    search(R, n) { const [x, y] = GLIDE[Math.floor(n / 2) % GLIDE.length]; R[0].style.transform = `translate(${x}px, ${y}px)`; },
    build(R, n) { const k = n % 11; R.forEach((r, i) => r.classList.toggle("is-off", ORDER_BUILD.indexOf(i) >= k)); },
    review(R, n) { const k = n % 12; R.forEach((r, i) => r.classList.toggle("is-flat", i < k)); },
    plan(R, n) { R.forEach((r, i) => r.classList.toggle("is-off", i === Math.floor(n / 2) % 3)); },
  };
  const rest = (R) => R.forEach((r) => { r.classList.remove("is-off", "is-flat"); r.style.transform = ""; });
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-subagents",
    title: "Subagents",
    tagline: "One task split four ways, and taken back.",
    css: `
.fs-agent-subagents .sa { width: min(100%, 520px); min-width: 0; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 16px; font-family: var(--font); -webkit-user-select: none; user-select: none }
.fs-agent-subagents .sa-in { animation: sa-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes sa-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-subagents .sa-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0 }
.fs-agent-subagents .sa-head div { min-width: 0 }
.fs-agent-subagents .sa-head b { display: block; font-size: 14px; font-weight: 500; line-height: 20px }
.fs-agent-subagents .sa-head div span { display: block; font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-agent-subagents .sa-state { flex: none; font-size: 13px; line-height: 20px; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-agent-subagents code { font: 400 0.93em var(--mono) }

/* The parent's body: four places in its own tray, a piece in each while the work is home. */
.fs-agent-subagents .sa-body { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 4px; height: 48px; box-sizing: border-box;
  border-radius: var(--r-surface); background: var(--tray); box-shadow: var(--tray-shade) }
.fs-agent-subagents .sa-place { position: relative; border-radius: var(--r-control); background: color-mix(in oklab, var(--fg) 4%, transparent); box-shadow: var(--cut-shade) }
.fs-agent-subagents .sa-pc { position: absolute; inset: 0; display: grid; place-items: center; border-radius: var(--r-control); background: var(--block); box-shadow: var(--highlight), var(--block-lift);
  transition: transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive), box-shadow var(--dur-instant) var(--ease-out) }
.fs-agent-subagents .sa-pc .sa-g { width: 20px; height: 20px }
.fs-agent-subagents .sa-whole { position: absolute; inset: 4px; display: grid; place-items: center; padding: 0 12px; border-radius: var(--r-control); background: var(--block);
  box-shadow: var(--highlight), var(--block-lift); font-size: 14px; font-weight: 500; line-height: 20px; text-align: center; opacity: 0; pointer-events: none;
  transition: opacity var(--dur-exit-responsive) var(--ease-out) }
.fs-agent-subagents .sa-body.is-merged .sa-whole { opacity: 1; transition: opacity var(--dur-responsive) var(--ease-responsive) 120ms }
.fs-agent-subagents .sa-body.is-merged .sa-place { opacity: 0; transition: opacity var(--dur-exit-responsive) var(--ease-out) }
.fs-agent-subagents .sa-body.is-merged .sa-pc { opacity: 0; transform: translateX(var(--close)) }
.fs-agent-subagents .sa-place:nth-child(1) { --close: 6px } .fs-agent-subagents .sa-place:nth-child(2) { --close: 2px }
.fs-agent-subagents .sa-place:nth-child(3) { --close: -2px } .fs-agent-subagents .sa-place:nth-child(4) { --close: -6px }

/* A piece in motion: lifting out leaves quickly; arriving settles from 8px above. */
.fs-agent-subagents .is-away { opacity: 0; transform: translateY(-8px); transition-duration: var(--dur-exit-expressive); transition-timing-function: var(--ease-out) }
.fs-agent-subagents .is-gone { opacity: 0; transform: translateY(-8px); transition: none }
.fs-agent-subagents .is-above { opacity: 0; transform: translateY(-8px); transition: none }

.fs-agent-subagents .sa-g { display: block; overflow: visible }
.fs-agent-subagents .sa-g rect { fill: var(--fg-muted); transition: transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive), fill var(--dur-instant) var(--ease-out) }
.fs-agent-subagents .sa-g rect.is-off { opacity: 0.25 }
.fs-agent-subagents .sa-g rect.is-flat { fill: var(--line-strong) }

/* The subagents: rows on the card, a hairline between; no tray, there is nothing to choose. */
.fs-agent-subagents .sa-list { outline: none; list-style: none; margin: 0; padding: 0; display: grid }
.fs-agent-subagents .sa-row { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto; align-items: center; column-gap: 12px; min-height: 56px; padding: 8px 0 }
.fs-agent-subagents .sa-row + .sa-row { box-shadow: 0 -1px 0 var(--line) }
.fs-agent-subagents .sa-frame { position: relative; width: 32px; height: 32px; border-radius: var(--r-surface); background: var(--tray); box-shadow: var(--tray-shade) }
.fs-agent-subagents .sa-lp { position: absolute; inset: 3px; display: grid; place-items: center; border-radius: calc(var(--r-surface) - 3px); background: var(--block);
  box-shadow: var(--highlight), var(--block-lift);
  transition: transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive), box-shadow var(--dur-instant) var(--ease-out) }
.fs-agent-subagents .sa-lp .sa-g { width: 16px; height: 16px }
.fs-agent-subagents .sa-lp.is-sunk { transform: scale(0.92); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-subagents .sa-lp.is-sunk .sa-g rect { fill: var(--fg-subtle) }
.fs-agent-subagents .sa-lp[hidden] { display: none }
.fs-agent-subagents .sa-task { min-width: 0; display: grid; gap: 4px }
.fs-agent-subagents .sa-name { font-size: 14px; line-height: 20px; color: var(--fg) }
.fs-agent-subagents .sa-fact { font-size: 13px; line-height: 18px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-subagents .sa-slot { display: block; position: relative; height: 4px; width: min(100%, 180px); margin: 7px 0; border-radius: 2px; background: var(--slot); overflow: hidden }
.fs-agent-subagents .sa-slot::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade) }
.fs-agent-subagents .sa-slot i { position: absolute; inset: 0; background: var(--fg); transform: translateX(-100%) }
.fs-agent-subagents .sa-fact.is-in { animation: sa-fade var(--dur-responsive) var(--ease-responsive) both }
@keyframes sa-fade { from { opacity: 0 } }
.fs-agent-subagents .sa-side { display: flex; align-items: center; gap: 12px; justify-content: flex-end }
.fs-agent-subagents .sa-word { display: grid; justify-items: end; font-size: 12px; line-height: 16px; white-space: nowrap }
.fs-agent-subagents .sa-word b { font-weight: 500; color: var(--fg-muted); transition: color var(--dur-instant) var(--ease-out) }
.fs-agent-subagents .sa-row[data-state="running"] .sa-word b { color: var(--fg) }
.fs-agent-subagents .sa-row[data-state="failed"] .sa-word b { color: var(--danger) }
.fs-agent-subagents .sa-word span { color: var(--fg-muted); font-variant-numeric: tabular-nums }

.fs-agent-subagents .btn { all: unset; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 14px; border-radius: var(--r-control); cursor: pointer;
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font); white-space: nowrap; -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-agent-subagents .btn:hover { background: var(--surface-2) }
.fs-agent-subagents .btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-subagents .btn:not([disabled]):active, .fs-agent-subagents .btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-subagents .btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
.fs-agent-subagents .btn[data-tone="accent"]:hover { background: var(--accent-hover) }
.fs-agent-subagents .btn[disabled] { cursor: default; background: var(--surface-2); color: var(--fg-disabled); box-shadow: 0 0 0 1px var(--line) }
.fs-agent-subagents .btn.sm { height: 28px; padding: 0 10px; font-size: 12px }
.fs-agent-subagents .btn[hidden] { display: none }
.fs-agent-subagents .sa-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 32px; box-shadow: 0 -1px 0 var(--line); padding-top: 16px }
.fs-agent-subagents .sa-sum { min-width: 0; font-size: 13px; line-height: 18px; color: var(--fg-muted) }

.fs-agent-subagents.is-tile .sa { width: min(100%, 310px); padding: 12px; gap: 8px }
.fs-agent-subagents.is-tile .sa-head div span, .fs-agent-subagents.is-tile .sa-foot { display: none }
.fs-agent-subagents.is-tile .sa-body { height: 36px; gap: 3px; padding: 3px }
.fs-agent-subagents.is-tile .sa-whole { inset: 3px; font-size: 13px }
.fs-agent-subagents.is-tile .sa-pc .sa-g { width: 14px; height: 14px }
.fs-agent-subagents.is-tile .sa-row { grid-template-columns: 24px minmax(0, 1fr) auto; column-gap: 8px; min-height: 0; padding: 5px 0 }
.fs-agent-subagents.is-tile .sa-frame { width: 24px; height: 24px }
.fs-agent-subagents.is-tile .sa-lp { inset: 2px; border-radius: calc(var(--r-surface) - 2px) }
.fs-agent-subagents.is-tile .sa-lp .sa-g { width: 12px; height: 12px }
.fs-agent-subagents.is-tile .sa-name { font-size: 12px; line-height: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-subagents.is-tile .sa-task { gap: 0 }
.fs-agent-subagents.is-tile .sa-fact { font-size: 11px; line-height: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-subagents.is-tile .sa-slot { margin: 5px 0 }
.fs-agent-subagents.is-tile .sa-word span, .fs-agent-subagents.is-tile .sa-side .btn { display: none }
.fs-agent-subagents.is-tile .sa-word { font-size: 11px }
@container (max-width: 420px) { .fs-agent-subagents .sa { padding: 16px } .fs-agent-subagents .sa-row { column-gap: 10px } .fs-agent-subagents .sa-side { flex-direction: column-reverse; align-items: flex-end; gap: 6px } }
@media (forced-colors: active) { .fs-agent-subagents .sa-body, .fs-agent-subagents .sa-pc, .fs-agent-subagents .sa-frame, .fs-agent-subagents .sa-lp, .fs-agent-subagents .sa-whole, .fs-agent-subagents .sa-slot, .fs-agent-subagents .btn { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), on = (el, t, f) => el.addEventListener(t, f, { signal: S });
      const id = "sa" + ++uid;
      host.innerHTML = `
<section class="sa" aria-labelledby="${id}">
  <div class="sa-head sa-in" style="--i:0"><div><b id="${id}">Atlas</b><span>Get checkout ready for v2.4</span></div><span class="sa-state"></span></div>
  <div class="sa-body sa-in" style="--i:1" role="img">${SUBS.map((s) => `<span class="sa-place"><span class="sa-pc">${svg(s.kind)}</span></span>`).join("")}<span class="sa-whole">${ANSWER}</span></div>
  <ol class="sa-list sa-in" style="--i:2" aria-label="Subagents" tabindex="-1">${SUBS.map((s, i) => `<li class="sa-row">
    <span class="sa-frame" aria-hidden="true"><span class="sa-lp" hidden>${svg(s.kind)}</span></span>
    <span class="sa-task"><span class="sa-name">${s.name}</span><span class="sa-fact"></span></span>
    <span class="sa-side"><button type="button" class="btn sm" hidden aria-label="Retry: ${s.say}">Retry</button><span class="sa-word"><b></b><span></span></span></span></li>`).join("")}</ol>
  <div class="sa-foot sa-in" style="--i:3"><span class="sa-sum"></span><button type="button" class="btn sa-act"></button></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const body = $(".sa-body"), list = $(".sa-list"), stateEl = $(".sa-state"), sum = $(".sa-sum"), act = $(".sa-act"), live = $("[role=status]");
      if (reduced) host.querySelectorAll(".sa-in").forEach((el) => (el.style.animation = "none"));
      const pcs = [...body.querySelectorAll(".sa-pc")];
      const rows = [...host.querySelectorAll(".sa-row")].map((el, i) => ({
        el, s: SUBS[i], pc: pcs[i], lp: el.querySelector(".sa-lp"), fact: el.querySelector(".sa-fact"),
        word: el.querySelector(".sa-word b"), time: el.querySelector(".sa-word span"), retry: el.querySelector(".btn"),
        R: [...el.querySelectorAll(".sa-lp rect")], state: "home", t0: 0, tries: 0, sp: null,
      }));
      let phase = "idle", handed = false, timers = [], ticker = 0, n = 0;
      const later = (ms, fn) => { const t = ctx.after(ms, fn); timers.push(t); return t; };
      const halt = () => { timers.forEach(clearTimeout); timers = []; };
      const secs = (ms) => (ms / 1000).toFixed(1) + "s";

      /* A piece leaves one place and settles into another: out quickly, in from 8px above. */
      function leave(el, then) {
        if (reduced) { el.classList.add("is-gone"); then && then(); return; }
        el.classList.remove("is-above", "is-gone"); el.classList.add("is-away");
        later(270, () => { el.classList.remove("is-away"); el.classList.add("is-gone"); then && then(); });
      }
      function arrive(el) {
        el.hidden = false;
        el.classList.remove("is-away", "is-gone"); el.classList.add("is-above");
        if (reduced) { el.classList.remove("is-above"); return; }
        el.getBoundingClientRect(); el.classList.remove("is-above");
      }

      function slot(r) {
        r.fact.innerHTML = `<span class="sa-slot" aria-hidden="true"><i></i></span>`;
        const fill = r.fact.querySelector("i");
        if (r.sp) r.sp.stop();
        r.sp = ctx.spring(0, (p) => { fill.style.transform = `translateX(${(Math.min(1, p) - 1) * 100}%)`; }, { duration: 0.2, bounce: 0 });
      }
      function fact(r, html, label) {
        if (r.sp) { r.sp.stop(); r.sp = null; }
        r.fact.innerHTML = html; r.fact.classList.remove("is-in");
        if (label) r.fact.setAttribute("aria-label", label); else r.fact.removeAttribute("aria-label");
        if (!reduced) { r.fact.getBoundingClientRect(); r.fact.classList.add("is-in"); }
      }
      function paint(r) {
        r.el.dataset.state = r.state;
        r.word.textContent = { queued: "Queued", running: r.tries > 1 ? "Retrying" : "Running", failed: "Failed", done: "Done", home: "Done" }[r.state];
        r.retry.hidden = r.state !== "failed";
        r.lp.classList.toggle("is-sunk", r.state === "failed");
        r.el.setAttribute("aria-label", `${r.s.say}: ${r.word.textContent}`);
      }
      function summary() {
        const c = (st) => rows.filter((r) => st.includes(r.state)).length;
        const run = c(["running", "queued"]), failed = c(["failed"]), back = c(["home", "done"]);
        if (phase === "merged" || phase === "opened") stateEl.textContent = "Merged";
        else if (phase === "idle") stateEl.textContent = "Splitting into 4";
        else stateEl.textContent = [run && `${run} running`, failed && `${failed} failed`, back && `${back} of 4 back`].filter(Boolean).join(" · ");
        body.setAttribute("aria-label", phase === "merged" || phase === "opened" ? "Atlas merged the results: " + ANSWER : `Atlas holds ${back} of 4 results`);
      }

      function dispatch(r, i) {
        r.state = "queued"; paint(r); fact(r, "Waiting to start"); r.time.textContent = "";
        later(i * 140, () => {
          leave(r.pc);
          later(reduced ? 0 : 150, () => { arrive(r.lp); begin(r); });
        });
      }
      function begin(r) {
        r.tries++; r.state = "running"; r.t0 = performance.now(); paint(r); slot(r); rest(r.R); summary();
        live.textContent = (r.tries > 1 ? "Retrying: " : "Started: ") + r.s.say;
      }
      function finish(r) {
        const took = performance.now() - r.t0;
        r.sp && r.sp.set(1);
        later(reduced ? 0 : 180, () => {
          r.state = "done"; paint(r); rest(r.R);
          fact(r, r.s.ok, r.s.okSay); r.time.textContent = secs(took);
          live.textContent = `Done: ${r.s.say}, ${r.s.okSay || r.s.ok}`;
          leave(r.lp, () => {
            r.lp.hidden = true;
            arrive(r.pc); r.state = "home"; summary();
            if (rows.every((x) => x.state === "home")) later(reduced ? 0 : 450, merge);
          });
          summary();
        });
      }
      function fail(r) {
        r.state = "failed"; paint(r); rest(r.R);
        r.time.textContent = secs(performance.now() - r.t0);
        fact(r, r.s.fail); summary();
        live.textContent = `Failed: ${r.s.say}. ${r.s.fail}. Retry is ready.`;
        if (!handed && !reduced) later(1800, () => { if (handed || r.state !== "failed") return; r.retry.classList.add("is-down"); later(120, () => { r.retry.classList.remove("is-down"); retry(r); }); });
      }
      function retry(r) {
        if (r.state !== "failed") return;
        const had = r.retry === document.activeElement;
        if (reduced) { r.tries++; r.t0 = performance.now() - r.s.retryMs; finish(r); }
        else begin(r);
        if (had) list.focus({ preventScroll: true });
      }
      function merge() {
        phase = "merged"; body.classList.add("is-merged"); summary();
        sum.textContent = ANSWER_FACT;
        act.disabled = false; act.dataset.tone = "accent"; act.textContent = "Open pull request";
        live.textContent = "All four are back. Merged: " + ANSWER + ". " + ANSWER_FACT + ".";
        if (!handed && !reduced) later(2800, () => { if (handed || phase !== "merged") return; act.classList.add("is-down"); later(120, () => { act.classList.remove("is-down"); open(); }); });
      }
      function open() {
        phase = "opened"; delete act.dataset.tone; act.textContent = "Run again";
        sum.textContent = "Opened pull request #214"; live.textContent = "Opened pull request #214";
        if (!handed && !reduced) later(2600, () => { if (!handed && phase === "opened") start(); });
      }
      function start() {
        halt(); phase = "idle"; body.classList.remove("is-merged");
        rows.forEach((r) => { r.tries = 0; r.state = "home"; r.lp.hidden = true; r.pc.classList.remove("is-away", "is-gone", "is-above"); paint(r); fact(r, "Not started"); r.time.textContent = ""; });
        act.disabled = true; delete act.dataset.tone; act.textContent = "Open pull request";
        sum.textContent = "Merges when all four are back";
        summary(); live.textContent = "Atlas split the task four ways";
        later(reduced ? 0 : 700, () => { phase = "run"; rows.forEach(dispatch); summary(); });
      }

      /* The clock: each running subagent's slot fills in uneven steps; the third fails partway the first time. */
      if (!reduced) ticker = ctx.every(160, () => {
        n++;
        rows.forEach((r) => {
          if (r.state !== "running") return;
          WORK[r.s.kind](r.R, n);
          const ms = r.tries > 1 && r.s.retryMs ? r.s.retryMs : r.s.ms, t = performance.now() - r.t0;
          r.time.textContent = Math.floor(t / 1000) + "s";
          if (r.s.fail && r.tries === 1 && t >= ms * r.s.failAt) { fail(r); return; }
          if (t >= ms) { finish(r); return; }
          if (n % 3 === 0) r.sp && r.sp.set(Math.min(0.94, (t / ms) * (0.85 + Math.random() * 0.25)));
        });
      });

      rows.forEach((r) => on(r.retry, "click", () => retry(r)));
      on(act, "click", () => { if (phase === "merged") open(); else if (phase === "opened") start(); });
      ctx.onHand(() => { handed = true; host.querySelectorAll(".is-down").forEach((b) => b.classList.remove("is-down")); });

      if (reduced) {
        /* Still: three are back in the parent, the tests failed and wait for Retry. */
        phase = "run"; act.disabled = true; act.textContent = "Open pull request";
        sum.textContent = "Merges when all four are back";
        rows.forEach((r, i) => {
          r.tries = 1;
          if (i === 2) { r.pc.classList.add("is-gone"); r.lp.hidden = false; r.state = "failed"; paint(r); fact(r, r.s.fail); r.time.textContent = "2.0s"; }
          else { r.state = "home"; paint(r); fact(r, r.s.ok, r.s.okSay); r.time.textContent = secs(r.s.ms); }
        });
        summary();
      } else start();
      return { destroy() { halt(); rows.forEach((r) => r.sp && r.sp.stop()); } };
    },
  });
})();
