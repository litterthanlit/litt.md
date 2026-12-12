/* Agent states, in Press: one agent's card through its whole lifecycle, each state a way its nine blocks behave, in
   Agent Shapes' grammar. Queued, three blocks in the bottom row, the front one leaving and the line stepping up as a
   new one settles in at the back; Starting, the set settling in from above, bottom row first; Running, the full set
   pressing in a wave across the diagonal; Waiting for you, eight blocks still around an empty middle; Paused, the
   middle column lifted out, so the blocks stand as two bars, still; Done, the full set settling once from above;
   Failed, what is left sunk, two bays empty; Cancelled, a diagonal laid flush into the tray, struck through. Every
   change is the blocks that stay gliding to their new bays on the responsive spring, the ones that go leaving quickly,
   and the word settling in, never a cut. Each state has its word, one fact and the one action that fits it (Start,
   Cancel, Pause, Answer, Resume, Run again, Retry), the action the one accent fill unless it is Cancel. Below, a small
   tray picks a state to jump to. A ghost walks every state until a hand arrives; after that the agent keeps working:
   it starts when its turn comes, runs, and stops where it needs you. */
(function () {
  const STATES = {
    queued: { word: "Queued", fact: "2 runs ahead of it", act: "Start", to: "start" },
    starting: { word: "Starting", fact: "Cloning <code>acme/billing</code>", act: "Cancel", to: "cancel" },
    running: { word: "Running", fact: "Step 4 of 6 · <code>npm test</code>", act: "Pause", to: "pause" },
    wait: { word: "Waiting for you", short: "Waiting", fact: "Asks to run <code>npm run migrate</code>", act: "Answer", to: "answer" },
    paused: { word: "Paused", fact: "At step 4 of 6, paused by you", act: "Resume", to: "resume" },
    done: { word: "Done", fact: "Opened #214 · 2m 41s", act: "Run again", to: "again" },
    failed: { word: "Failed", fact: "3 tests failed in <code>refunds.test.ts</code>", act: "Retry", to: "retry" },
    cancelled: { word: "Cancelled", fact: "Stopped at step 2 of 6", act: "Run again", to: "again" },
  };
  const ORDER = ["queued", "starting", "running", "wait", "paused", "done", "failed", "cancelled"];
  /* The ghost's walk: in each state, how long it waits and the action it takes. It passes every state and loops. */
  const PLAN = [["queued", 1600], ["running", 1900], ["paused", 1800], ["wait", 2000], ["done", 2200],
    ["queued", 1300], ["starting", 1100], ["cancelled", 2000], ["queued", 1300], ["failed", 2200], ["done", 2200]];
  const AUTO = { queued: 4200, starting: 2200, running: 4600 };
  const plain = (h) => h.replace(/<[^>]+>/g, "");

  /* The glyph: nine blocks in a tray, after agent-shapes.js. Each block keeps the bay it is in: going to a new state,
     the blocks already in a bay the state wants stay where they are, those it does not want leave quickly, and blocks
     that were away settle into the bays still empty. Nothing slides across the tray but the queue stepping up. */
  const BUILD = [6, 7, 8, 3, 4, 5, 0, 1, 2];
  const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  function glyph(root, ctx, cls) {
    root.innerHTML = Array.from({ length: 9 }, () => `<span class="${cls}"></span>`).join("");
    const B = [...root.children], reduced = ctx.reduced();
    const pos = Array(9).fill(-1);
    const isOn = (i) => B[i].classList.contains("is-on");
    const put = (i, bay) => { pos[i] = bay; B[i].style.setProperty("--x", bay % 3); B[i].style.setProperty("--y", Math.floor(bay / 3)); };
    const leave = (i) => { B[i].classList.remove("is-on", "is-drop", "is-down", "is-flush"); B[i].classList.add("is-leave"); };
    /* Bring block i into a bay: placed unseen, then down from 8px above, on the expressive spring when it lands. */
    const arrive = (i, bay, land) => {
      const b = B[i];
      b.classList.remove("is-leave", "is-drop", "is-down", "is-flush"); b.classList.add("is-above"); put(i, bay);
      b.getBoundingClientRect(); b.classList.remove("is-above"); if (land) b.classList.add("is-drop"); b.classList.add("is-on");
    };
    const bayOf = (bay) => B.findIndex((b, i) => isOn(i) && pos[i] === bay);
    /* Move to the bays in want; new arrivals come in order, each `gap` ms apart. */
    function layout(want, land, gap) {
      const keep = new Set();
      B.forEach((b, i) => { if (!isOn(i)) return; if (want.includes(pos[i]) && !keep.has(pos[i])) keep.add(pos[i]); else { leave(i); b0.add(i); } });
      const away = B.map((b, i) => i).filter((i) => !isOn(i) && !b0.has(i)).concat([...b0].filter((i) => !isOn(i)));
      want.filter((bay) => !keep.has(bay)).forEach((bay, k) => {
        const i = away[k]; if (i === undefined) return;
        if (gap && !reduced) { pos[i] = bay; ctx.after(k * gap, () => { if (pos[i] === bay && !isOn(i) && token === t0) arrive(i, bay, land); }); }
        else arrive(i, bay, land);
      });
      b0.clear();
    }
    /* Blocks that left in this same change are used last, so none is seen jumping while it fades. */
    const b0 = new Set();
    let token = 0, t0 = 0;
    const P = {
      queued: { tick: 1400, enter() { layout([6, 7, 8], false); }, draw() {
        const front = bayOf(6), mid = bayOf(7), back = bayOf(8);
        if (front >= 0) { leave(front); b0.add(front); }
        if (mid >= 0) put(mid, 6);
        if (back >= 0) put(back, 7);
        const i = B.map((b, k) => k).find((k) => !isOn(k) && !b0.has(k));
        if (i !== undefined) arrive(i, 8, true);
        b0.clear();
      } },
      starting: { tick: 180, enter() { layout([6, 7, 8].filter((x) => bayOf(x) >= 0), false); }, draw(n) {
        const k = n % 20;
        if (k === 18) { B.forEach((b, i) => isOn(i) && leave(i)); return; }
        const bay = BUILD.find((x) => bayOf(x) < 0);
        if (bay === undefined) return;
        const i = B.map((b, j) => j).find((j) => !isOn(j));
        if (i !== undefined) arrive(i, bay, true);
      }, still() { layout(ALL, false); } },
      running: { tick: 150, enter() { layout(ALL, false); }, draw(n) { B.forEach((b, i) => b.classList.toggle("is-down", isOn(i) && (pos[i] % 3) + Math.floor(pos[i] / 3) === n % 7)); } },
      wait: { enter() { layout(ALL.filter((x) => x !== 4), false); } },
      paused: { enter() { layout(ALL.filter((x) => x % 3 !== 1), false); } },
      done: { enter() { B.forEach((b, i) => b.classList.remove("is-down", "is-flush")); layout(BUILD, true, 40); } },
      failed: { enter() { layout(ALL.filter((x) => x !== 2 && x !== 7), false); B.forEach((b, i) => isOn(i) && b.classList.add("is-down")); } },
      cancelled: { enter() { layout([0, 4, 8], false); B.forEach((b, i) => b.classList.toggle("is-flush", isOn(i) && pos[i] % 4 === 0)); } },
    };
    let timer = 0;
    const stop = () => { if (timer) clearInterval(timer); timer = 0; };
    return {
      set(id) {
        stop(); t0 = ++token;
        B.forEach((b) => b.classList.remove("is-down", "is-flush"));
        const p = P[id];
        if (reduced) { (p.still || p.enter)(); if (id === "failed" || id === "cancelled") p.enter(); return; }
        p.enter();
        if (id === "failed") B.forEach((b, i) => isOn(i) && b.classList.add("is-down"));
        if (id === "cancelled") B.forEach((b, i) => b.classList.toggle("is-flush", isOn(i) && pos[i] % 4 === 0));
        let n = 0;
        if (p.tick) timer = ctx.every(p.tick, () => p.draw(++n));
      },
      stop,
    };
  }
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-states",
    title: "Agent states",
    tagline: "One agent through every state it can be in.",
    css: `
.fs-agent-states .as { width: min(100%, 440px); min-width: 0; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 20px; -webkit-user-select: none; user-select: none }
.fs-agent-states .as-in { animation: as-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes as-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-states .as-head { display: grid; min-width: 0 }
.fs-agent-states .as-head h3 { margin: 0; font: 500 14px/22px var(--font) }
.fs-agent-states .as-head span { font-size: 13px; line-height: 18px; color: var(--fg-muted) }
.fs-agent-states code { font: 400 12px/18px var(--mono); letter-spacing: -0.01em }
.fs-agent-states .as-body { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 20px; min-width: 0 }
.fs-agent-states .as-bays { --c: 36px; --g: 5px; position: relative; flex: none; width: calc(var(--c) * 3 + var(--g) * 2 + 8px); aspect-ratio: 1;
  border-radius: var(--r-surface); background: var(--tray); box-shadow: var(--tray-shade) }
.fs-agent-states .as-b { position: absolute; left: 4px; top: 4px; width: var(--c); height: var(--c); border-radius: var(--r-control); background: var(--block);
  box-shadow: var(--highlight), var(--block-lift); opacity: 0;
  transform: translate(calc(var(--x) * (var(--c) + var(--g))), calc(var(--y) * (var(--c) + var(--g)))) scale(var(--s, 1));
  transition: transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive),
    box-shadow var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-states .as-b.is-on { opacity: 1 }
.fs-agent-states .as-b.is-down { --s: 0.9; box-shadow: var(--highlight), var(--block-press) }
.fs-agent-states .as-b.is-flush { background: var(--slot-fill); box-shadow: var(--slot-fill-shade) }
.fs-agent-states .as-b.is-drop { transition-duration: var(--dur-expressive); transition-timing-function: var(--ease-expressive) }
.fs-agent-states .as-b.is-above { transform: translate(calc(var(--x) * (var(--c) + var(--g))), calc(var(--y) * (var(--c) + var(--g)) - 8px)); transition: none }
.fs-agent-states .as-b.is-leave { transition-duration: var(--dur-exit-responsive); transition-timing-function: var(--ease-out) }
.fs-agent-states .as-say { display: grid; justify-items: start; gap: 2px; min-width: 0 }
.fs-agent-states .as-word { font: 500 18px/28px var(--font); letter-spacing: -0.015em; transition: color var(--dur-instant) var(--ease-out) }
.fs-agent-states .as-word[data-id="failed"] { color: var(--danger) }
.fs-agent-states .as-fact { font-size: 13px; line-height: 18px; color: var(--fg-muted); text-wrap: balance }
.fs-agent-states .as-fact code { color: var(--fg) }
.fs-agent-states .as-btn { margin-top: 12px; height: 32px; min-width: 80px; padding: 0 14px; border: 0; border-radius: var(--r-control); background: var(--accent); color: var(--accent-fg);
  box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-agent-states .as-btn:hover { background: var(--accent-hover) }
.fs-agent-states .as-btn[data-tone="quiet"] { background: var(--block); color: var(--fg) }
.fs-agent-states .as-btn[data-tone="quiet"]:hover { background: var(--surface-2) }
.fs-agent-states .as-btn:active, .fs-agent-states .as-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
/* The picker: a choice, so a tray, the chosen state raised out of it as a block. */
.fs-agent-states .as-pick { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; padding: 4px; border-radius: var(--r-surface);
  background: var(--tray); box-shadow: var(--tray-shade) }
.fs-agent-states .as-sel { position: absolute; left: 4px; top: 4px; width: calc((100% - 8px - 6px) / 4); height: calc((100% - 8px - 2px) / 2); border-radius: var(--r-control);
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); transform: translate(calc(var(--c, 0) * (100% + 2px)), calc(var(--r, 0) * (100% + 2px)));
  transition: transform var(--dur-responsive) var(--ease-responsive) }
.fs-agent-states .as-opt { position: relative; height: 28px; min-width: 0; padding: 0 2px; border: 0; border-radius: var(--r-control); background: none; color: var(--fg-muted);
  font: 500 12px/28px var(--font); white-space: nowrap; cursor: pointer; transition: color var(--dur-instant) var(--ease-out) }
.fs-agent-states .as-opt:hover { color: var(--fg) }
.fs-agent-states .as-opt[aria-checked="true"] { color: var(--fg) }
.fs-agent-states .as-opt:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
.fs-agent-states.is-tile .as { width: min(100%, 300px); padding: 16px; gap: 14px }
.fs-agent-states.is-tile .as-pick, .fs-agent-states.is-tile .as-head span { display: none }
.fs-agent-states.is-tile .as-bays { --c: 26px; --g: 4px }
.fs-agent-states.is-tile .as-body { gap: 16px }
.fs-agent-states.is-tile .as-btn { margin-top: 10px }
@container (max-width: 380px) { .fs-agent-states .as { padding: 16px } .fs-agent-states .as-bays { --c: 28px; --g: 4px } .fs-agent-states .as-body { gap: 16px } }
@media (forced-colors: active) { .fs-agent-states .as-bays, .fs-agent-states .as-b, .fs-agent-states .as-pick, .fs-agent-states .as-btn { border: 1px solid CanvasText }
  .fs-agent-states .as-opt[aria-checked="true"] { outline: 2px solid Highlight } }
`,
    mount(host, ctx) {
      const id = "as" + ++uid;
      host.innerHTML = `
<section class="as" aria-labelledby="${id}">
  <div class="as-head as-in" style="--i:0"><h3 id="${id}">Fix proration on refunds</h3><span>Atlas in <code>acme/billing</code></span></div>
  <div class="as-body as-in" style="--i:1">
    <div class="as-bays" role="img"></div>
    <div class="as-say"><b class="as-word"></b><span class="as-fact"></span><button class="as-btn" type="button"></button></div>
  </div>
  <div class="as-pick as-in" style="--i:2" role="radiogroup" aria-label="Jump to a state"><span class="as-sel" aria-hidden="true"></span>
    ${ORDER.map((s, i) => `<button class="as-opt" type="button" role="radio" data-s="${s}" aria-checked="false" tabindex="-1"${STATES[s].short ? ` aria-label="${STATES[s].word}"` : ""}>${STATES[s].short || STATES[s].word}</button>`).join("")}
  </div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const bays = $(".as-bays"), word = $(".as-word"), fact = $(".as-fact"), btn = $(".as-btn"), sel = $(".as-sel"), live = $("[role=status]"), say = $(".as-say");
      const opts = [...host.querySelectorAll(".as-opt")];
      const reduced = ctx.reduced();
      if (reduced) host.querySelectorAll(".as-in").forEach((el) => (el.style.animation = "none"));
      const g = glyph(bays, ctx, "as-b");
      let cur = "", handed = false, auto = 0, ghost = 0, gi = 0, legs = 0, end = "wait", retrying = false;

      /* Where a run ends: the first leg asks for you, the next fails; a retry or an answer finishes it. */
      function show(s, how) {
        const from = cur; cur = s;
        clearTimeout(auto); clearTimeout(ghost);
        if (s === "running" && from === "starting") { end = retrying ? "done" : legs++ % 2 === 0 ? "wait" : "failed"; retrying = false; }
        if (s === "running" && from === "wait") end = "done";
        if (s === "running" && !["starting", "wait", "paused"].includes(from)) end = legs % 2 === 0 ? "wait" : "failed";
        const st = STATES[s];
        word.textContent = st.word; word.dataset.id = s; fact.innerHTML = st.fact;
        btn.textContent = st.act; btn.dataset.tone = s === "starting" ? "quiet" : "";
        bays.setAttribute("aria-label", "Atlas, " + st.word.toLowerCase());
        const k = ORDER.indexOf(s);
        sel.style.setProperty("--c", k % 4); sel.style.setProperty("--r", Math.floor(k / 4));
        opts.forEach((o, i) => { o.setAttribute("aria-checked", String(i === k)); o.tabIndex = i === k ? 0 : -1; });
        g.set(s);
        if (from && !reduced && say.animate) say.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)" });
        if (how === "say" || handed) live.textContent = "Atlas: " + st.word + ". " + plain(st.fact);
        /* The agent keeps working: it starts when its turn comes, runs, and stops where it needs you. */
        const ms = AUTO[s];
        if (ms && (handed || !reduced)) auto = ctx.after(ms, () => show(s === "queued" ? "starting" : s === "starting" ? "running" : end));
        if (!handed && !reduced) {
          const [ps, wait] = PLAN[gi % PLAN.length];
          if (ps === s) { gi++; ghost = ctx.after(wait, () => { if (handed) return; btn.classList.add("is-down"); ctx.after(120, () => { btn.classList.remove("is-down"); if (!handed) act(); }); }); }
        }
      }
      function act() {
        const to = STATES[cur].to;
        if (to === "start") show("starting", "say");
        else if (to === "cancel") show("cancelled", "say");
        else if (to === "pause") show("paused", "say");
        else if (to === "resume") show("running", "say");
        else if (to === "answer") show("running", "say");
        else if (to === "retry") { retrying = true; show("starting", "say"); }
        else if (to === "again") show("queued", "say");
      }
      btn.addEventListener("click", act, sig);
      opts.forEach((o, i) => o.addEventListener("click", () => { if (ORDER[i] !== cur) show(ORDER[i], "say"); }, sig));
      $(".as-pick").addEventListener("keydown", (e) => {
        const k = ORDER.indexOf(cur);
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        let n = -1;
        if (d) n = (k + d + ORDER.length) % ORDER.length;
        else if (e.key === "Home") n = 0; else if (e.key === "End") n = ORDER.length - 1;
        if (n < 0) return;
        e.preventDefault(); show(ORDER[n], "say"); opts[n].focus();
      }, sig);
      ctx.onHand(() => { handed = true; clearTimeout(ghost); btn.classList.remove("is-down"); });

      if (reduced) show("wait");
      else show(ctx.tile ? "running" : "queued");
      return { destroy() { g.stop(); clearTimeout(auto); clearTimeout(ghost); } };
    },
  });
})();
