/* Run budget, in Press: what one agent run spends against its cap, where the fill is the run's own history. The slot
   fills toward the cap, and each step's cost lands in it as its own segment, seamed from the last, so the fill says
   what it was spent on: point at a step and its segment darkens. A notch marks the soft warning; past it the run says
   Near the cap in words. Before a step that would pass the cap the agent pauses: that step waits raised in the list,
   the one thing left to press, with its estimate, and asks: Raise to $7.50 (the one accent) or Stop. Raise and the
   slot's scale eases out under the fill (every segment shrinks toward the start), the waiting step presses down and
   lands its cost. Older steps fold into one Earlier row. Every figure is tabular with its unit. A ghost runs and
   raises until a hand arrives; after that Next step plays the run a step at a press. */
(function () {
  const C = (t) => `<code>${t}</code>`;
  const STEPS = [
    { name: "Read the repo map", fact: "12.4k tokens", tok: 12.4, cost: 0.08 },
    { name: "Read " + C("billing.ts"), fact: "18.2k tokens · 412 lines", tok: 18.2, cost: 0.11 },
    { name: C("grep -rn prorate src/"), fact: "3.1k tokens · 14 matches", tok: 3.1, cost: 0.02 },
    { name: "Plan the change", fact: "24.6k tokens · thought for 18s", tok: 24.6, cost: 0.41 },
    { name: "Edit " + C("refunds.ts"), fact: "41.0k tokens · +5 −4", tok: 41.0, cost: 0.62 },
    { name: "Write " + C("prorate.ts"), fact: "22.8k tokens · new file", tok: 22.8, cost: 0.35 },
    { name: C("npm test"), fact: "38.5k tokens · 3 failed, 41 passed", tok: 38.5, cost: 0.58 },
    { name: "Fix rounding in " + C("prorate.ts"), fact: "46.1k tokens · +2 −1", tok: 46.1, cost: 0.71 },
    { name: C("npm test"), fact: "39.2k tokens · 44 passed", tok: 39.2, cost: 0.6 },
    { name: "Add a test to " + C("refunds.test.ts"), fact: "30.4k tokens · +4", tok: 30.4, cost: 0.47 },
    { name: C("npm run lint"), fact: "18.9k tokens · no problems", tok: 18.9, cost: 0.29 },
    { name: "Update " + C("CHANGELOG.md"), fact: "23.2k tokens · +3", tok: 23.2, cost: 0.36 },
    { name: C("npm test -- --all"), fact: "34.0k tokens · 212 passed", tok: 34.0, cost: 0.49, est: 0.52 },
    { name: "Write the summary", fact: "14.1k tokens · 96 words", tok: 14.1, cost: 0.22 },
    { name: C("gh pr create"), fact: "6.3k tokens · #214 opened", tok: 6.3, cost: 0.09 },
  ];
  const CAP = 5, WARN = 0.8, RAISE = 7.5;
  const usd = (n) => "$" + n.toFixed(2);
  const plain = (h) => h.replace(/<[^>]+>/g, "");
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-budget",
    title: "Run budget",
    tagline: "What a run spends, landing step by step against its cap.",
    css: `
.fs-agent-budget .bd { position: relative; width: min(100%, 560px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 12px; -webkit-user-select: none; user-select: none }
.fs-agent-budget .bd-in { animation: bd-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes bd-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-budget .bd-head { display: flex; align-items: baseline; justify-content: space-between; gap: 4px 12px; flex-wrap: wrap; min-width: 0 }
.fs-agent-budget .bd-head h3 { margin: 0; font: 500 14px/22px var(--font) }
.fs-agent-budget .bd-fig { font-size: 14px; line-height: 22px; font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-agent-budget .bd-fig b { font-weight: 500 } .fs-agent-budget .bd-fig span { color: var(--fg-muted) }
.fs-agent-budget .bd-sub { display: flex; justify-content: space-between; gap: 4px 12px; flex-wrap: wrap; margin-top: -8px; font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-budget .bd-state { font-weight: 500; color: var(--fg); transition: color var(--dur-instant) var(--ease-out) }
.fs-agent-budget .bd-state[data-s="near"], .fs-agent-budget .bd-state[data-s="paused"] { color: var(--warning) }
.fs-agent-budget .bd-state[data-s="done"] { color: var(--success) }
.fs-agent-budget .bd-state[data-s="stopped"] { color: var(--fg-muted) }
/* The slot: it fills toward the cap. Each step is its own segment; the rail eases to a new scale when the cap is raised. */
.fs-agent-budget .bd-meter { position: relative; padding-top: 4px }
.fs-agent-budget .bd-slot { position: relative; height: 10px; border-radius: 3px; background: var(--slot); overflow: hidden }
.fs-agent-budget .bd-slot::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade); pointer-events: none }
.fs-agent-budget .bd-rail { position: absolute; inset: 0; transform-origin: 0 50%; transition: transform var(--dur-responsive) var(--ease-responsive) }
.fs-agent-budget .bd-seg { position: absolute; top: 0; bottom: 0; left: calc(var(--a) * 100%); width: calc(var(--w) * 100%); background: var(--slot-fill);
  box-shadow: var(--slot-fill-shade), inset -1px 0 0 var(--slot); transform-origin: 0 50%; transition: background-color var(--dur-instant) var(--ease-out) }
.fs-agent-budget .bd-seg.is-new { animation: bd-grow var(--dur-responsive) var(--ease-responsive) both }
@keyframes bd-grow { from { transform: scaleX(0) } }
.fs-agent-budget .bd-seg.is-fresh, .fs-agent-budget .bd-seg.is-hot { background: var(--fg) }
.fs-agent-budget .bd-notch { position: absolute; top: 0; left: calc(${WARN} * 100%); width: 1px; height: 18px; background: var(--notch-home) }
.fs-agent-budget .bd-scale { position: relative; height: 18px; margin-top: 4px; font-size: 12px; line-height: 18px; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-agent-budget .bd-scale span { position: absolute; top: 0 } .fs-agent-budget .bd-scale em { font-style: normal }
.fs-agent-budget .bd-scale .w { right: calc(${(1 - WARN) * 100}% + 6px) } .fs-agent-budget .bd-scale .c { right: 0 }
/* The steps: rows on the card, a hairline between; the waiting step is raised. */
.fs-agent-budget .bd-list { list-style: none; margin: 0; padding: 0; display: grid; align-content: start; min-width: 0; min-height: 262px }
.fs-agent-budget .bd-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 8px 10px; margin: 0 -10px; border-radius: var(--r-control);
  box-shadow: 0 -1px 0 var(--line); transition: background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-responsive) var(--ease-responsive), transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive) }
.fs-agent-budget .bd-row:first-child { box-shadow: none }
.fs-agent-budget .bd-row.is-hot:not(.is-wait) { background: color-mix(in oklab, var(--fg) 4%, transparent) }
.fs-agent-budget .bd-row.is-enter { animation: bd-enter var(--dur-responsive) var(--ease-responsive) both }
@keyframes bd-enter { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-budget .bd-row.is-wait { margin: 4px -10px 2px; background: var(--block); box-shadow: var(--highlight), var(--block-lift) }
.fs-agent-budget .bd-row.is-land { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-budget .bd-name { display: grid; min-width: 0; font-size: 13px; line-height: 18px }
.fs-agent-budget .bd-name b { font-weight: 500; overflow-wrap: anywhere }
.fs-agent-budget .bd-name code { font: 400 12px/18px var(--mono); letter-spacing: -0.02em }
.fs-agent-budget .bd-name span { font-size: 12px; line-height: 16px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-budget .bd-row.is-earlier .bd-name b { font-weight: 400; color: var(--fg-muted) }
.fs-agent-budget .bd-cost { font-size: 13px; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap }
.fs-agent-budget .bd-row.is-wait .bd-cost, .fs-agent-budget .bd-row.is-earlier .bd-cost { color: var(--fg-muted) }
.fs-agent-budget .bd-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: 32px; min-width: 0; padding-top: 4px }
.fs-agent-budget .bd-say { flex: 1 1 200px; min-width: 0; font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-budget .bd-btns { display: flex; gap: 8px; margin-left: auto }
.fs-agent-budget .bd-btn { all: unset; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 12px;
  border-radius: var(--r-control); background: var(--block); color: var(--fg); box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer; white-space: nowrap;
  font-variant-numeric: tabular-nums; transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
.fs-agent-budget .bd-btn:hover { background: var(--surface-2) }
.fs-agent-budget .bd-btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-budget .bd-btn:active, .fs-agent-budget .bd-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-budget .bd-btn[hidden] { display: none }
.fs-agent-budget .bd-btn.is-primary { background: var(--accent); color: var(--accent-fg) }
.fs-agent-budget .bd-btn.is-primary:hover { background: var(--accent-hover) }
@container (max-width: 420px) { .fs-agent-budget .bd { padding: 16px } .fs-agent-budget .bd-scale .c em { display: none } }
.fs-agent-budget.is-tile .bd { padding: 14px 16px; gap: 8px; width: min(100%, 320px) }
.fs-agent-budget.is-tile .bd-sub { margin-top: -4px; font-size: 12px }
.fs-agent-budget.is-tile .bd-sub .bd-tok { display: none }
.fs-agent-budget.is-tile .bd-name span, .fs-agent-budget.is-tile .bd-say { display: none }
.fs-agent-budget.is-tile .bd-row { padding: 5px 8px; margin: 0 -8px } .fs-agent-budget.is-tile .bd-row.is-wait { margin: 2px -8px 0 }
.fs-agent-budget.is-tile .bd-btn { height: 28px; padding: 0 10px; font-size: 12px }
.fs-agent-budget.is-tile .bd-list { min-height: 88px }
.fs-agent-budget.is-tile .bd-scale em { display: none }
.fs-agent-budget.is-tile .bd-foot { min-height: 28px; padding-top: 0 }
.fs-agent-budget.is-tile .bd-scale { margin-top: 2px }
@media (forced-colors: active) { .fs-agent-budget .bd-slot, .fs-agent-budget .bd-btn, .fs-agent-budget .bd-row.is-wait { border: 1px solid CanvasText }
  .fs-agent-budget .bd-seg { background: CanvasText } .fs-agent-budget .bd-seg.is-hot { background: Highlight } }
`,
    mount(host, ctx) {
      const id = "bd" + ++uid;
      const MAX = ctx.tile ? 3 : 5;
      host.innerHTML = `
<section class="bd" aria-labelledby="${id}">
  <div class="bd-head bd-in" style="--i:0"><h3 id="${id}">Prorate refunds by day</h3><span class="bd-fig"><b></b> <span></span></span></div>
  <div class="bd-sub bd-in" style="--i:0"><span><span class="bd-tok"></span></span><span class="bd-state" data-s="run"></span></div>
  <div class="bd-meter bd-in" style="--i:1">
    <div class="bd-slot" role="meter" aria-valuemin="0" aria-labelledby="${id}"><div class="bd-rail"></div></div>
    <span class="bd-notch" aria-hidden="true"></span>
    <div class="bd-scale" aria-hidden="true"><span class="w"></span><span class="c"></span></div>
  </div>
  <ul class="bd-list bd-in" style="--i:2" aria-label="Steps and their cost"></ul>
  <div class="bd-foot bd-in" style="--i:3"><span class="bd-say"></span><span class="bd-btns">
    <button class="bd-btn bd-next" type="button">Next step</button><button class="bd-btn bd-stop" type="button" hidden>Stop</button>
    <button class="bd-btn bd-raise is-primary" type="button" hidden></button><button class="bd-btn bd-again" type="button" hidden>Run again</button></span></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const fig = $(".bd-fig b"), figOf = $(".bd-fig span"), tokEl = $(".bd-tok"), stateEl = $(".bd-state"), slot = $(".bd-slot"), rail = $(".bd-rail");
      const warnL = $(".bd-scale .w"), capL = $(".bd-scale .c"), list = $(".bd-list"), sayEl = $(".bd-say"), live = $("[role=status]");
      const nextBtn = $(".bd-next"), stopBtn = $(".bd-stop"), raiseBtn = $(".bd-raise"), againBtn = $(".bd-again");
      const reduced = ctx.reduced();
      if (reduced) host.querySelectorAll(".bd-in").forEach((el) => (el.style.animation = "none"));

      let done = 0, cap = CAP, phase = "run", handed = false, timers = [], hot = -1;
      const segs = [], rows = new Map();
      const later = (ms, fn) => timers.push(ctx.after(ms, fn));
      const spent = () => STEPS.slice(0, done).reduce((s, x) => s + x.cost, 0);
      const tokens = () => STEPS.slice(0, done).reduce((s, x) => s + x.tok, 0);
      const say = (t, quiet) => { sayEl.textContent = t; if (!quiet) live.textContent = t; };
      const STATE = { run: "Running", near: "Near the cap", paused: "Paused at the cap", done: "Done", stopped: "Stopped" };

      function rowEl(key) {
        let li = rows.get(key);
        if (li) return li;
        li = document.createElement("li"); li.className = "bd-row";
        li.innerHTML = `<span class="bd-name"><b></b><span></span></span><span class="bd-cost"></span>`;
        if (typeof key === "number") {
          li.dataset.k = key;
          li.addEventListener("pointerenter", () => setHot(key), sig);
          li.addEventListener("pointerleave", () => setHot(-1), sig);
        }
        rows.set(key, li);
        return li;
      }
      function setHot(k) {
        hot = k;
        segs.forEach((s, i) => s.classList.toggle("is-hot", i === k));
        rows.forEach((li, key) => li.classList.toggle("is-hot", key === k));
      }
      /* The list: the last few steps, older ones folded into one Earlier row, and the step that waits, raised. */
      function paintList(enter) {
        const keys = [];
        const shown = phase === "paused" ? MAX - 1 : MAX;
        if (done > shown) keys.push("earlier");
        for (let i = Math.max(0, done - (done > shown ? shown - 1 : shown)); i < done; i++) keys.push(i);
        if (phase === "paused") keys.push("wait");
        const first = new Map([...rows].filter(([, li]) => li.isConnected).map(([k, li]) => [k, li.getBoundingClientRect()]));
        rows.forEach((li, k) => { if (!keys.includes(k)) { li.remove(); if (k === "earlier" || k === "wait") rows.delete(k); } });
        keys.forEach((k) => {
          const li = rowEl(k), b = li.querySelector("b"), f = li.querySelector(".bd-name span"), c = li.querySelector(".bd-cost");
          li.classList.toggle("is-earlier", k === "earlier"); li.classList.toggle("is-wait", k === "wait");
          if (k === "earlier") {
            const n = keys.length > 1 && typeof keys[1] === "number" ? keys[1] : done;
            const tk = STEPS.slice(0, n).reduce((s, x) => s + x.tok, 0), cs = STEPS.slice(0, n).reduce((s, x) => s + x.cost, 0);
            b.textContent = `Earlier, ${n} steps`; f.textContent = tk.toFixed(1) + "k tokens"; c.textContent = usd(cs);
          } else if (k === "wait") {
            const s = STEPS[done];
            b.innerHTML = "Next: " + s.name; f.textContent = `Waiting for you · would pass the ${usd(cap)} cap`; c.textContent = "about " + usd(s.est || s.cost);
          } else { const s = STEPS[k]; b.innerHTML = s.name; f.textContent = s.fact; c.textContent = usd(s.cost); }
          li.setAttribute("aria-label", plain(b.innerHTML) + ", " + f.textContent + ", " + c.textContent);
          list.appendChild(li);
        });
        if (reduced) return;
        keys.forEach((k) => {
          const li = rows.get(k), a = first.get(k);
          if (!a) { if (enter) { li.classList.remove("is-enter"); li.getBoundingClientRect(); li.classList.add("is-enter"); } return; }
          const dy = a.top - li.getBoundingClientRect().top;
          if (Math.abs(dy) < 0.5) return;
          li.style.transition = "none"; li.style.transform = `translateY(${dy}px)`; li.getBoundingClientRect();
          li.style.transition = ""; li.style.transform = "";
        });
      }
      function paintSlot() {
        let a = 0;
        STEPS.slice(0, done).forEach((s, i) => {
          let el = segs[i];
          if (!el) {
            el = segs[i] = document.createElement("i"); el.className = "bd-seg";
            if (!reduced) { el.classList.add("is-new", "is-fresh"); ctx.after(700, () => el.classList.remove("is-fresh")); }
            rail.appendChild(el);
          }
          el.style.setProperty("--a", (a / cap).toFixed(4)); el.style.setProperty("--w", (s.cost / cap).toFixed(4)); a += s.cost;
        });
        segs.splice(done).forEach((el) => el.remove());
        const sp = spent();
        slot.setAttribute("aria-valuemax", cap.toFixed(2)); slot.setAttribute("aria-valuenow", sp.toFixed(2));
        slot.setAttribute("aria-valuetext", `${usd(sp)} of ${usd(cap)}, warns at ${usd(cap * WARN)}`);
        warnL.innerHTML = "<em>Warn at </em>" + usd(cap * WARN); capL.innerHTML = "<em>Cap </em>" + usd(cap);
      }
      function paint(enter) {
        const sp = spent();
        if (phase === "run" && sp >= cap * WARN) phase = "near";
        fig.textContent = usd(sp); figOf.textContent = "of " + usd(cap);
        tokEl.textContent = `${tokens().toFixed(1)}k tokens · ${done} ${done === 1 ? "step" : "steps"}`;
        stateEl.textContent = STATE[phase]; stateEl.dataset.s = phase;
        paintSlot(); paintList(enter);
        const end = phase === "done" || phase === "stopped";
        nextBtn.hidden = phase === "paused" || end;
        stopBtn.hidden = raiseBtn.hidden = phase !== "paused";
        raiseBtn.textContent = "Raise to " + usd(RAISE);
        againBtn.hidden = !end;
        if (hot >= done) setHot(-1);
      }
      /* One step: if it would pass the cap, the run pauses and asks; otherwise its cost lands. */
      function step() {
        if (phase === "paused" || phase === "done" || phase === "stopped") return;
        const had = document.activeElement === nextBtn;
        const refocus = () => { if (had && nextBtn.hidden) (phase === "paused" ? raiseBtn : againBtn).focus(); };
        ctx.after(0, refocus);
        const s = STEPS[done];
        if (spent() + (s.est || s.cost) > cap + 1e-9) {
          phase = "paused"; paint(true);
          say(`Paused before the next step, about ${usd(s.est || s.cost)}. Raise the cap to ${usd(RAISE)}, or stop`, true); live.textContent = `Paused at the cap. ${plain(s.name)} would cost about ${usd(s.est || s.cost)} and pass the ${usd(cap)} cap. Raise it to ${usd(RAISE)}, or stop`;
          return;
        }
        const wasNear = phase === "near";
        done++; if (done === STEPS.length) phase = "done";
        paint(true);
        if (phase === "done") say(`Done at ${usd(spent())} of ${usd(cap)}, ${tokens().toFixed(1)}k tokens`);
        else if (phase === "near" && !wasNear) say(`Near the cap: ${usd(spent())} of ${usd(cap)}, past the ${usd(cap * WARN)} warning`);
        else { say(`${plain(s.name)}, ${usd(s.cost)}. ${usd(cap - spent())} left`, true); live.textContent = `${plain(s.name)}, ${usd(s.cost)}`; }
      }
      /* Raise: the scale eases out under the fill, then the waiting step presses down and lands its cost. */
      function raise(byHand) {
        if (phase !== "paused") return;
        const old = cap; cap = RAISE; phase = spent() >= cap * WARN ? "near" : "run";
        const w = rows.get("wait");
        if (!reduced) { rail.style.transition = "none"; rail.style.transform = `scaleX(${cap / old})`; }
        paintSlot();
        if (!reduced) { rail.getBoundingClientRect(); rail.style.transition = ""; rail.style.transform = ""; }
        say(`Cap raised to ${usd(cap)}`);
        const land = () => { rows.delete("wait"); if (w) w.remove(); step(); if (byHand && !nextBtn.hidden) nextBtn.focus(); };
        if (reduced || !w) { land(); return; }
        w.classList.add("is-land");
        ctx.after(260, land);
        nextBtn.hidden = false; stopBtn.hidden = raiseBtn.hidden = true;
        if (byHand) nextBtn.focus();
      }
      function stop(byHand) {
        if (phase !== "paused") return;
        phase = "stopped"; paint(false);
        say(`Stopped at ${usd(spent())}. Nothing more is spent`);
        if (byHand) againBtn.focus();
      }
      function reset() {
        timers.forEach(clearTimeout); timers = [];
        done = 0; cap = CAP; phase = "run"; hot = -1;
        segs.splice(0).forEach((el) => el.remove()); rows.forEach((li) => li.remove()); rows.clear();
        paint(false); say("A new run, capped at " + usd(CAP));
      }
      nextBtn.addEventListener("click", step, sig);
      raiseBtn.addEventListener("click", () => raise(true), sig);
      stopBtn.addEventListener("click", () => stop(true), sig);
      againBtn.addEventListener("click", () => { reset(); nextBtn.focus(); }, sig);

      /* The ghost: steps land about a second apart; at the cap it waits, raises, and finishes; then a new run. */
      const press = (btn, fn) => { btn.classList.add("is-down"); later(140, () => { btn.classList.remove("is-down"); fn(); }); };
      function ghost() {
        if (handed) return;
        if (phase === "done") { later(3600, () => { if (!handed) { reset(); later(900, ghost); } }); return; }
        if (phase === "paused") { later(2400, () => { if (!handed) press(raiseBtn, () => { raise(false); later(1400, ghost); }); }); return; }
        step();
        later(phase === "paused" ? 0 : 1000, ghost);
      }
      ctx.onHand(() => { handed = true; timers.forEach(clearTimeout); timers = []; host.querySelectorAll(".is-down").forEach((b) => b.classList.remove("is-down")); });

      paint(false);
      if (reduced) { while (phase !== "paused") step(); segs.forEach((el) => el.classList.remove("is-new", "is-fresh")); }
      else if (ctx.tile) {
        for (let i = 0; i < 9; i++) { done++; }
        paint(false); segs.forEach((el) => el.classList.remove("is-new", "is-fresh")); rows.forEach((li) => li.classList.remove("is-enter"));
        say("", true); later(900, ghost);
      }
      else { say("A new run, capped at " + usd(CAP), true); later(1200, ghost); }
      return { destroy() { timers.forEach(clearTimeout); } };
    },
  });
})();
