/* Run timeline, in Press: one agent run laid on time, where depth is tense. Each think step and tool call is a span on
   its own lane (Think, Read, Search, Edit, Run), and the playhead says when you are: what has happened is pressed flush
   into the card, the span the playhead stands in is raised and catches the light, and what has not happened yet is only
   its outline. The run's steps (Understand, Change, Verify) bracket the spans they hold, and a test run carries a seam
   for each file it ran. The two minutes the agent waited for you are not drawn to scale: the axis breaks, and the gap
   is hatched and says so. Drag anywhere on the plot and the playhead follows the hand 1:1; the detail line names the
   span under the hand, or the one at the playhead (its command, how long, what came of it). A ghost replays the run
   until a hand arrives; after that Play and Next step keep it going. The plot is one slider for the keys. */
(function () {
  const LANES = [["think", "Think"], ["read", "Read"], ["search", "Search"], ["edit", "Edit"], ["run", "Run"]];
  const KIND = Object.fromEntries(LANES);
  /* The run, in real seconds. The wait sits between 28s and 140s and is drawn GAP wide on the axis. */
  const WAIT = { at: 28, len: 112, ask: "npm run migrate" };
  const GAP = 12;
  const S = (lane, t0, t1, name, code, fact, kids) => ({ lane, t0, t1, name, code, fact, kids });
  const SPANS = [
    S("think", 0, 2.4, "Plan the fix", null, "4 steps"),
    S("read", 2.4, 4.0, null, "src/billing.ts", "412 lines"),
    S("read", 4.0, 5.2, null, "src/refunds.ts", "236 lines"),
    S("search", 5.2, 7.6, null, 'grep -rn "prorate" src', "14 matches in 5 files"),
    S("think", 7.6, 10.0, "Refund by the day, not the month", null, ""),
    S("edit", 10.0, 13.8, null, "src/refunds.ts", "+18 −9"),
    S("edit", 13.8, 15.6, null, "src/billing.ts", "+4 −2"),
    S("run", 15.6, 24.0, null, "npm test", "3 failed · 41 passed",
      [[15.6, 19.2, "billing.test.ts", "22 passed"], [19.2, 24.0, "refunds.test.ts", "3 failed · 19 passed"]]),
    S("think", 24.0, 26.4, "Round each day's share to cents", null, ""),
    S("edit", 26.4, 28.0, null, "src/refunds.ts", "+3 −1"),
    S("run", 140, 146.2, null, "npm run migrate", "2 tables · 0 rows changed"),
    S("run", 146.2, 154.0, null, "npm test", "44 passed",
      [[146.2, 149.6, "billing.test.ts", "22 passed"], [149.6, 154.0, "refunds.test.ts", "22 passed"]]),
    S("think", 154.0, 155.6, "Write the summary", null, ""),
  ];
  const STEPS = [["Understand", 0, 10], ["Change", 10, 28], ["Verify", 140, 155.6]];
  const END = 155.6;
  /* Real seconds to axis units, and back: the wait is squeezed into GAP units. */
  const ax = (t) => (t <= WAIT.at ? t : t >= WAIT.at + WAIT.len ? t - WAIT.len + GAP : WAIT.at + ((t - WAIT.at) / WAIT.len) * GAP);
  const real = (d) => (d <= WAIT.at ? d : d >= WAIT.at + GAP ? d + WAIT.len - GAP : WAIT.at + ((d - WAIT.at) / GAP) * WAIT.len);
  const D = ax(END);
  const pct = (t) => (ax(t) / D) * 100 + "%";
  const clock = (t) => { const s = Math.round(t); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const secs = (t) => (t < 60 ? t.toFixed(1) + "s" : Math.floor(t / 60) + "m " + Math.round(t % 60) + "s");
  const TICKS = [0, 10, 20, 140, 150];
  /* Where Next step stops: every span's start, and the wait. */
  const STOPS = [...new Set([...SPANS.map((s) => s.t0), WAIT.at, END])].sort((a, b) => a - b);
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-timeline",
    title: "Run timeline",
    tagline: "One agent run laid on time, where depth is tense.",
    css: `
.fs-agent-timeline .tl { width: min(100%, 640px); min-width: 0; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 12px; -webkit-user-select: none; user-select: none; --lab: 56px; --lane: 28px }
.fs-agent-timeline .tl-in { animation: tl-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes tl-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-timeline .tl-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0 }
.fs-agent-timeline .tl-head div { display: grid; min-width: 0 }
.fs-agent-timeline .tl-head h3 { margin: 0; font: 500 14px/22px var(--font) }
.fs-agent-timeline .tl-head div span { font-size: 13px; line-height: 18px; color: var(--fg-muted) }
.fs-agent-timeline .tl-head code { font: 400 12px/18px var(--mono) }
.fs-agent-timeline .tl-clock { flex: none; font-size: 14px; font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-agent-timeline .tl-clock b { font-weight: 500 } .fs-agent-timeline .tl-clock span { color: var(--fg-muted) }
/* The plot: a label column, then the axis. Rows share one track width so the playhead can cross them all. */
.fs-agent-timeline .tl-plot { position: relative; display: grid; gap: 0; touch-action: none; cursor: ew-resize; outline: none; border-radius: var(--r-control) }
.fs-agent-timeline .tl-plot:focus-visible { outline: 2px solid var(--focus); outline-offset: 4px }
.fs-agent-timeline .tl-row { display: grid; grid-template-columns: var(--lab) 1fr; align-items: center; min-width: 0 }
.fs-agent-timeline .tl-row > span:first-child { font-size: 12px; font-weight: 600; color: var(--fg-muted) }
.fs-agent-timeline .tl-track { position: relative; height: 100% }
.fs-agent-timeline .tl-ruler { height: 28px; align-self: start }
.fs-agent-timeline .tl-tick { position: absolute; top: 0; font-size: 12px; line-height: 14px; color: var(--fg-muted); font-variant-numeric: tabular-nums; transform: translateX(-50%) }
.fs-agent-timeline .tl-tick:first-child { transform: none }
.fs-agent-timeline .tl-tick::after { content: ""; position: absolute; left: 50%; top: 22px; width: 1px; height: 5px; background: var(--notch) }
.fs-agent-timeline .tl-tick:first-child::after { left: 0 }
.fs-agent-timeline .tl-steps { height: 24px }
.fs-agent-timeline .tl-step { position: absolute; top: 2px; bottom: 4px; padding: 0 2px; font-size: 12px; line-height: 14px; color: var(--fg-muted); white-space: nowrap;
  box-shadow: inset 0 -1px 0 var(--line-strong) }
.fs-agent-timeline .tl-step::before, .fs-agent-timeline .tl-step::after { content: ""; position: absolute; bottom: 0; width: 1px; height: 5px; background: var(--line-strong) }
.fs-agent-timeline .tl-step::before { left: 0 } .fs-agent-timeline .tl-step::after { right: 0 }
.fs-agent-timeline .tl-step.is-now { color: var(--fg) }
/* Too narrow for every name: only the step the playhead is in names itself. */
.fs-agent-timeline .tl-steps.is-quiet .tl-step { color: transparent }
.fs-agent-timeline .tl-steps.is-quiet .tl-step.is-now { color: var(--fg); z-index: 1 }
.fs-agent-timeline .tl-steps.is-quiet .tl-step.is-now span { background: var(--surface-1); padding-right: 4px }
.fs-agent-timeline .tl-lane { height: var(--lane); box-shadow: 0 1px 0 color-mix(in oklab, var(--fg) 5%, transparent) }
.fs-agent-timeline .tl-lane:last-child { box-shadow: none }
/* A span, in three tenses: to come (only its outline), now (raised, a block in the light), done (pressed flush). */
.fs-agent-timeline .sp { position: absolute; top: 4px; bottom: 4px; min-width: 3px; display: flex; align-items: center; overflow: hidden; border-radius: 3px;
  padding: 0 6px; font: 400 12px/16px var(--font); color: var(--fg-muted); white-space: nowrap;
  background: transparent; box-shadow: inset 0 0 0 1px var(--line-strong);
  transition: background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out), transform var(--dur-responsive) var(--ease-responsive) }
.fs-agent-timeline .sp code { font: 400 11px/16px var(--mono); letter-spacing: -0.02em }
/* Dark lifts the raised face toward the cap, as Context does, so now and done part as clearly as in light. */
.fs-agent-timeline { --tl-done: color-mix(in oklab, var(--fg) 13%, var(--surface-1)); --tl-now: var(--block) }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .fs-agent-timeline { --tl-done: color-mix(in oklab, var(--fg) 8%, var(--surface-1)); --tl-now: color-mix(in oklab, var(--block) 40%, var(--cap)) } }
:root[data-theme="dark"] .fs-agent-timeline { --tl-done: color-mix(in oklab, var(--fg) 8%, var(--surface-1)); --tl-now: color-mix(in oklab, var(--block) 40%, var(--cap)) }
.fs-agent-timeline .sp[data-t="done"] { background: var(--tl-done); box-shadow: none; color: var(--fg-muted) }
.fs-agent-timeline .sp[data-t="now"] { background: var(--tl-now); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); transform: translateY(-1px); z-index: 1 }
.fs-agent-timeline .sp.is-hover { box-shadow: inset 0 0 0 1.5px var(--fg) }
.fs-agent-timeline .sp[data-t="now"].is-hover { box-shadow: var(--highlight), var(--block-lift), inset 0 0 0 1.5px var(--fg) }
.fs-agent-timeline .sp-l { position: relative; pointer-events: none }
.fs-agent-timeline .sp.is-quiet .sp-l { visibility: hidden }
.fs-agent-timeline .sp-k { position: absolute; top: 0; bottom: 0 }
.fs-agent-timeline .sp-k + .sp-k { box-shadow: inset 1px 0 0 var(--line-strong) }
.fs-agent-timeline .sp[data-t="done"] .sp-k + .sp-k { box-shadow: inset 1px 0 0 var(--surface-1) }
.fs-agent-timeline .sp[data-t="future"] { box-shadow: none; background: repeating-linear-gradient(90deg, var(--line-strong) 0 3px, transparent 3px 5px) 0 0 / 100% 1px no-repeat,
  repeating-linear-gradient(90deg, var(--line-strong) 0 3px, transparent 3px 5px) 0 100% / 100% 1px no-repeat,
  linear-gradient(var(--line-strong), var(--line-strong)) 0 0 / 1px 100% no-repeat, linear-gradient(var(--line-strong), var(--line-strong)) 100% 0 / 1px 100% no-repeat }
/* The wait: not to scale, hatched, and it says what it was. */
.fs-agent-timeline .tl-gap { position: absolute; top: 16px; bottom: 0; display: grid; place-content: center; text-align: center; font-size: 12px; line-height: 14px; color: var(--fg-muted);
  background: repeating-linear-gradient(135deg, color-mix(in oklab, var(--fg) 9%, transparent) 0 1px, transparent 1px 6px); border-radius: 3px; pointer-events: none }
.fs-agent-timeline .tl-gap b { font-weight: 500; color: var(--fg) }
.fs-agent-timeline .tl-gap.is-now b { color: var(--fg) }
/* The playhead: a hairline through every lane, held by a small cap on the ruler. */
.fs-agent-timeline .tl-head-line { position: absolute; top: 16px; bottom: 0; left: 0; width: 1px; margin-left: -0.5px; background: var(--fg); z-index: 2; pointer-events: none; will-change: transform }
.fs-agent-timeline .tl-head-line::before { content: ""; position: absolute; top: 0; left: -4px; width: 9px; height: 12px; border-radius: 2px; background: var(--cap); box-shadow: var(--cap-lift);
  transition: box-shadow var(--dur-instant) var(--ease-out) }
.fs-agent-timeline .tl-plot.is-held .tl-head-line::before { background: var(--cap-held); box-shadow: var(--cap-press) }
.fs-agent-timeline .tl-detail { margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; min-height: 40px; align-content: center; min-width: 0; font-size: 13px; line-height: 20px }
.fs-agent-timeline .tl-detail .d-k { font-weight: 500 }
.fs-agent-timeline .tl-detail .d-t { color: var(--fg-muted); font-variant-numeric: tabular-nums; width: 32px }
.fs-agent-timeline .tl-detail code { font: 400 12px/20px var(--mono); overflow-wrap: anywhere }
.fs-agent-timeline .tl-detail .d-f { color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-timeline .tl-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; min-width: 0 }
.fs-agent-timeline .tl-foot .tl-detail { flex: 1 1 240px }
.fs-agent-timeline .tl-btns { display: flex; gap: 8px; margin-left: auto }
.fs-agent-timeline .tl-lane > span:first-child { transition: color var(--dur-instant) var(--ease-out) }
.fs-agent-timeline .tl-lane.is-now > span:first-child { color: var(--fg) }
.fs-agent-timeline .tl-btn { flex: none; height: 32px; min-width: 64px; padding: 0 12px; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer; transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-timeline .tl-btn:hover { background: var(--surface-2) }
.fs-agent-timeline .tl-btn:active, .fs-agent-timeline .tl-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-timeline.is-tile .tl { padding: 14px 16px; gap: 8px; --lab: 44px; --lane: 19px }
.fs-agent-timeline.is-tile .tl-head div span, .fs-agent-timeline.is-tile .tl-steps, .fs-agent-timeline.is-tile .tl-btns, .fs-agent-timeline.is-tile .sp-l { display: none }
.fs-agent-timeline.is-tile .tl-gap { top: 16px; font-size: 11px; line-height: 13px }
.fs-agent-timeline.is-tile .tl-gap span:last-child { display: none }
.fs-agent-timeline.is-tile .sp { top: 3px; bottom: 3px }
.fs-agent-timeline.is-tile .tl-detail { flex: 1 1 100%; min-height: 20px; flex-wrap: nowrap; overflow: hidden; white-space: nowrap }
.fs-agent-timeline.is-tile .tl-detail .d-f { overflow: hidden; text-overflow: ellipsis }
@container (max-width: 440px) { .fs-agent-timeline .tl { padding: 16px; --lab: 46px } .fs-agent-timeline .tl-gap { font-size: 11px; line-height: 13px } }
@media (forced-colors: active) { .fs-agent-timeline .sp { border: 1px solid CanvasText } .fs-agent-timeline .sp[data-t="future"] { border-style: dashed }
  .fs-agent-timeline .sp[data-t="now"] { background: Highlight } .fs-agent-timeline .tl-head-line { background: CanvasText } .fs-agent-timeline .tl-btn { border: 1px solid ButtonText } }
`,
    mount(host, ctx) {
      const id = "tl" + ++uid;
      const steps = STEPS.map(([n, a, b], i) => `<span class="tl-step" data-i="${i}" style="left:${pct(a)};width:calc(${pct(b)} - ${pct(a)})"><span>${n}</span></span>`).join("");
      const ticks = TICKS.map((t) => `<span class="tl-tick" style="left:${pct(t)}">${clock(t)}</span>`).join("");
      const lanes = LANES.map(([k, n]) => `<div class="tl-row tl-lane"><span>${n}</span><div class="tl-track" data-lane="${k}"></div></div>`).join("");
      host.innerHTML = `
<section class="tl" aria-labelledby="${id}">
  <div class="tl-head tl-in" style="--i:0"><div><h3 id="${id}">Fix proration on refunds</h3><span>Atlas in <code>acme/billing</code> · 13 steps</span></div>
    <span class="tl-clock" aria-hidden="true"><b></b> <span>of ${clock(END)}</span></span></div>
  <div class="tl-plot tl-in" style="--i:1" role="slider" tabindex="0" aria-label="Run time" aria-valuemin="0" aria-valuemax="${Math.round(END)}">
    <div class="tl-row tl-ruler" aria-hidden="true"><span></span><div class="tl-track">${ticks}</div></div>
    <div class="tl-row tl-steps" aria-hidden="true"><span></span><div class="tl-track">${steps}</div></div>
    ${lanes}
    <div class="tl-gap-wrap" aria-hidden="true" style="position:absolute;inset:0 0 0 var(--lab);pointer-events:none">
      <div class="tl-gap" style="left:${pct(WAIT.at)};width:calc(${pct(WAIT.at + WAIT.len)} - ${pct(WAIT.at)})"><b>Waiting</b><span>for you</span><span>${secs(WAIT.len)}</span></div></div>
    <span class="tl-head-line" aria-hidden="true"></span>
  </div>
  <div class="tl-foot tl-in" style="--i:2"><p class="tl-detail" aria-hidden="true"></p>
    <span class="tl-btns"><button class="tl-btn tl-play" type="button">Play</button><button class="tl-btn tl-next" type="button">Next step</button></span></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const plot = $(".tl-plot"), line = $(".tl-head-line"), detail = $(".tl-detail"), clockEl = $(".tl-clock b"), live = $("[role=status]");
      const playBtn = $(".tl-play"), nextBtn = $(".tl-next"), gapEl = $(".tl-gap");
      const stepEls = [...host.querySelectorAll(".tl-step")], laneEls = [...host.querySelectorAll(".tl-lane")];
      const reduced = ctx.reduced();
      if (reduced) host.querySelectorAll(".tl-in").forEach((el) => (el.style.animation = "none"));

      /* Draw each span on its lane, with its label only where it fits whole. */
      const spans = SPANS.map((s) => {
        const el = document.createElement("span");
        el.className = "sp"; el.dataset.t = "future";
        el.style.left = pct(s.t0); el.style.width = `calc(${pct(s.t1)} - ${pct(s.t0)})`;
        el.innerHTML = `<span class="sp-l">${s.code ? "<code>" + esc(s.code.replace(/^src\//, "")) + "</code>" : esc(s.name)}</span>`;
        (s.kids || []).forEach(([a, b, n, f]) => {
          const k = document.createElement("span");
          k.className = "sp-k";
          k.style.left = ((ax(a) - ax(s.t0)) / (ax(s.t1) - ax(s.t0))) * 100 + "%";
          k.style.width = ((ax(b) - ax(a)) / (ax(s.t1) - ax(s.t0))) * 100 + "%";
          k.addEventListener("pointerenter", () => hover({ s, kid: [a, b, n, f], el }), sig);
          k.addEventListener("pointerleave", () => hover({ s, el }), sig);
          el.appendChild(k);
        });
        el.addEventListener("pointerenter", () => hover({ s, el }), sig);
        el.addEventListener("pointerleave", () => hover(null), sig);
        host.querySelector(`.tl-track[data-lane="${s.lane}"]`).appendChild(el);
        return { s, el, t: "future" };
      });
      const fit = () => {
        spans.forEach(({ el }) => { const l = el.firstChild; el.classList.toggle("is-quiet", l.offsetWidth > el.clientWidth - 8); });
        stepEls[0].parentNode.parentNode.classList.toggle("is-quiet", stepEls.some((el) => el.firstChild.offsetWidth > el.clientWidth));
      };
      const ro = new ResizeObserver(() => { fit(); draw(); });
      ro.observe(plot);

      let p = 0, hov = null, handed = false, playing = false, held = false, ghost = null, lastSay = "";
      const track = () => { const r = plot.getBoundingClientRect(), lab = plot.querySelector(".tl-lane .tl-track").getBoundingClientRect(); return { left: lab.left, width: lab.width, off: lab.left - r.left }; };
      const at = (t) => spans.find(({ s }) => s.t0 <= t && t < s.t1) || null;
      const inWait = (t) => t >= WAIT.at && t < WAIT.at + WAIT.len;
      function line1(s, kid) {
        const k = `<span class="d-k">${KIND[s.lane]}</span>`;
        if (kid) return k + ` <code>${esc(s.code)}</code> <code>${esc(kid[2])}</code> <span class="d-f">${secs(kid[1] - kid[0])} · ${kid[3]}</span>`;
        const what = s.code ? `<code>${esc(s.code)}</code>` : `<span>${esc(s.name)}</span>`;
        return k + " " + what + ` <span class="d-f">${secs(s.t1 - s.t0)}${s.fact ? " · " + s.fact : ""}</span>`;
      }
      const sayOf = (s, kid) => KIND[s.lane] + " " + (s.code || s.name) + (kid ? " " + kid[2] : "") + ", " + secs((kid || [s.t0, s.t1])[1] - (kid || [s.t0, s.t1])[0]) + ((kid ? kid[3] : s.fact) ? ", " + (kid ? kid[3] : s.fact) : "");
      function paintDetail() {
        let html, t = p;
        if (hov) { html = line1(hov.s, hov.kid); t = hov.kid ? hov.kid[0] : hov.s.t0; }
        else if (inWait(p)) html = `<span class="d-k">Waiting for you</span> <span class="d-f">${secs(WAIT.len)} · asked to run</span> <code>${WAIT.ask}</code>`;
        else { const c = at(p); html = c ? line1(c.s, c.s.kids && c.s.kids.find(([a, b]) => a <= p && p < b)) : `<span class="d-k">Done</span> <span class="d-f">13 steps in ${secs(END)} · opened #214</span>`; }
        detail.innerHTML = `<span class="d-t">${clock(t)}</span>` + html;
      }
      function hover(h) { if (hov && hov.el !== (h && h.el)) hov.el.classList.remove("is-hover"); hov = h; if (h) h.el.classList.add("is-hover"); paintDetail(); }

      /* Put the playhead at real time t: every span takes its tense, the bracket of the step it is in brightens. */
      function draw() {
        const { width, off } = track();
        line.style.transform = `translateX(${off + (ax(p) / D) * width}px)`;
        spans.forEach((x) => { const t = x.s.t1 <= p ? "done" : x.s.t0 <= p ? "now" : "future"; if (t !== x.t) { x.t = t; x.el.dataset.t = t; } });
        laneEls.forEach((el, i) => el.classList.toggle("is-now", spans.some((x) => x.t === "now" && x.s.lane === LANES[i][0])));
        stepEls.forEach((el, i) => el.classList.toggle("is-now", STEPS[i][1] <= p && p < STEPS[i][2]));
        gapEl.classList.toggle("is-now", inWait(p));
        clockEl.textContent = clock(p);
        const c = at(p), text = clock(p) + ", " + (inWait(p) ? "waiting for you" : c ? KIND[c.s.lane] + " " + (c.s.code || c.s.name) : "done");
        plot.setAttribute("aria-valuenow", Math.round(p)); plot.setAttribute("aria-valuetext", text);
        paintDetail();
      }
      const setP = (t) => { p = Math.max(0, Math.min(END, t)); draw(); };
      /* Moves the keys and Next step make glide on the responsive spring, in axis units. */
      const glide = ctx.spring(0, (d) => setP(real(d)), { duration: 0.2, bounce: 0 });
      let aim = null;
      const go = (t) => { stop(); aim = Math.max(0, Math.min(END, t)); glide.jump(ax(p)); glide.set(ax(aim)); };
      const from = () => (aim !== null && Math.abs(glide.target() - ax(p)) > 0.001 ? aim : p);

      function say(t) { if (t !== lastSay) { lastSay = t; live.textContent = t; } }
      function stop() { playing = false; playBtn.textContent = "Play"; if (ghost) { ghost.stop = true; ghost = null; } }
      function play(rate, then) {
        stop(); glide.stop(); aim = null; playing = true; playBtn.textContent = "Pause";
        if (p >= END - 0.01) setP(0);
        let d = ax(p);
        ghost = ctx.loop((dt) => {
          d = Math.min(D, d + dt * rate); setP(real(d));
          if (d >= D) { stop(); if (then) then(); return false; }
        });
      }
      const RATE = D / (reduced ? 1 : 10);
      function ghostRun() {
        if (handed) return;
        play(RATE, () => ctx.after(1800, () => { if (handed) return; go(0); ctx.after(900, () => ghostRun()); }));
      }

      /* The hand: drag anywhere on the plot and the playhead follows 1:1. */
      function fromX(x) { const { left, width } = track(); return real(Math.max(0, Math.min(1, (x - left) / width)) * D); }
      plot.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        stop(); glide.stop(); aim = null; held = true; plot.classList.add("is-held"); plot.setPointerCapture(e.pointerId);
        setP(fromX(e.clientX));
      }, sig);
      plot.addEventListener("pointermove", (e) => { if (held) setP(fromX(e.clientX)); }, sig);
      const release = () => { if (!held) return; held = false; plot.classList.remove("is-held"); const c = at(p); say(clock(p) + ", " + (inWait(p) ? "waiting for you" : c ? sayOf(c.s) : "done")); };
      plot.addEventListener("pointerup", release, sig);
      plot.addEventListener("pointercancel", release, sig);
      plot.addEventListener("keydown", (e) => {
        const d = ax(from()), big = e.shiftKey ? 5 : 1;
        const k = { ArrowRight: d + big, ArrowUp: d + big, ArrowLeft: d - big, ArrowDown: d - big, Home: 0, End: D }[e.key];
        if (k !== undefined) { e.preventDefault(); go(real(Math.max(0, Math.min(D, k)))); return; }
        if (e.key === "PageDown") { e.preventDefault(); next(); }
        if (e.key === "PageUp") { e.preventDefault(); go([...STOPS].reverse().find((t) => t < from() - 0.05) || 0); }
      }, sig);

      function next() {
        const t = STOPS.find((x) => x > from() + 0.05);
        const to = t === undefined ? 0 : t;
        go(to);
        const c = spans.find(({ s }) => s.t0 === to);
        say(clock(to) + ", " + (to === WAIT.at ? "waiting for you, " + secs(WAIT.len) : c ? sayOf(c.s) : to === END ? "done" : ""));
      }
      nextBtn.addEventListener("click", next, sig);
      playBtn.addEventListener("click", () => { if (playing) stop(); else play(RATE); }, sig);
      ctx.onHand(() => { handed = true; stop(); });

      fit();
      if (reduced) setP(17.2);
      else { setP(0); if (ctx.tile) ctx.after(300, ghostRun); else ctx.after(700, ghostRun); }
      return { destroy() { ro.disconnect(); glide.stop(); stop(); } };
    },
  });
})();
