/* Agent team, in Press: four agents handing one task along, each its own tray of blocks in Agent Shapes' grammar, and
   no colour at all. The agents sit in a tray of their own, and the one you are looking at is raised out of it. Each role
   is a different kind of object, told apart by form and proportion even at rest: the Planner's three flat bars of
   different lengths, list rows, pressing one at a time while it plans; the Researcher's one small square cap gliding
   across an empty tray, leaving a faint pressed trace where it has looked; the Coder's brick course, offset bricks with
   half bricks at the row ends, laid from the bottom up, then each brick pressed in turn through its tests; the
   Reviewer's 3×3 grid, each block pressing down flush once checked and staying down, so a finished review is a flat
   sunken grid. The task is a small wide tab that lifts out of one tray and settles into the next from above, nothing
   flying between. When the Reviewer hands back, Approve is the one accent. A ghost follows the work and approves until
   a hand arrives; after that the team still works, and waits for you. */
(function () {
  const AGENTS = [
    { name: "Planner", role: "plan", steps: [["work", "Planning steps", "Splitting the sign-up flow into four tasks", 3000]], done: "Planned four tasks" },
    { name: "Researcher", role: "search", steps: [["work", "Reading docs", "Searching the design files", 3000]], done: "Found six references" },
    { name: "Coder", role: "build", steps: [["work", "Writing code", "Building the sign-up screen", 4000], ["tests", "Running tests", "Tests and lint", 2200]], done: "Changed 3 files, tests pass" },
    { name: "Reviewer", role: "review", steps: [["work", "Checking the diff", "Reading the Coder's changes", 3200]], done: "No issues, handed back to you" },
  ];

  /* Each role is its own kind of object in its tray, told apart by form (proportion and arrangement), never colour.
     A block is [x, y, w, h] as fractions of the tray's inside. */
  const H = 0.2933, M = 0.3533, L = 0.7067;
  const SHAPES = {
    plan: [[0, 0.06, 1, 0.2], [0, 0.4, 0.68, 0.2], [0, 0.74, 0.86, 0.2]],
    search: [[0, 0, 0.28, 0.28]],
    build: [[0, L, 0.48, H], [0.52, L, 0.48, H], [0, M, 0.22, H], [0.26, M, 0.48, H], [0.78, M, 0.22, H], [0, 0, 0.48, H], [0.52, 0, 0.48, H]],
    review: Array.from({ length: 9 }, (_, i) => [(i % 3) * 0.35, Math.floor(i / 3) * 0.35, 0.3, 0.3]),
  };
  const PATH = [[0.36, 0.36], [0.04, 0.04], [0.68, 0.08], [0.66, 0.68], [0.06, 0.66]];
  const TASK = [0.2, 0.39, 0.6, 0.22];
  function glyph(root, ctx, role) {
    const rect = ([x, y, w, h], cls) => `<span class="${cls}" style="left: calc(4px + var(--in) * ${x}); top: calc(4px + var(--in) * ${y}); width: calc(var(--in) * ${w}); height: calc(var(--in) * ${h})"></span>`;
    root.innerHTML = (role === "search" ? PATH.slice(1).map(([x, y]) => rect([x, y, 0.28, 0.28], "tm-trace")).join("") : "")
      + SHAPES[role].map((r) => rect(r, "tm-b")).join("") + rect(TASK, "tm-b tm-task");
    const B = [...root.querySelectorAll(".tm-b:not(.tm-task)")], T = root.querySelector(".tm-task"), TR = [...root.querySelectorAll(".tm-trace")];
    const reduced = ctx.reduced();
    const on = (b, v) => b.classList.toggle("is-on", v);
    const drop = (b) => { b.classList.remove("is-on", "is-drop", "is-leave", "is-down", "is-lift"); b.classList.add("is-above"); b.getBoundingClientRect(); b.classList.remove("is-above"); b.classList.add("is-drop", "is-on"); };
    const at = (b, [x, y]) => { b.style.setProperty("--px", x); b.style.setProperty("--py", y); };
    const show = (v) => B.forEach((b) => on(b, v));
    const flush = (k) => B.forEach((b, i) => b.classList.toggle("is-flush", i < k));
    const traces = (k) => TR.forEach((t, i) => t.classList.toggle("is-on", i < k));
    const WORK = {
      plan: { tick: 600, draw(n) { show(true); B.forEach((b, i) => b.classList.toggle("is-down", i === n % 4)); } },
      search: { tick: 560, draw(n) { show(true); const k = n % PATH.length; at(B[0], PATH[k]); traces(k === 0 ? 0 : k); },
        still() { show(true); at(B[0], PATH[2]); traces(2); } },
      build: { tick: 220, draw(n) {
        const k = n % 16;
        if (k === 0) { B.forEach((b) => b.classList.remove("is-on", "is-drop", "is-leave")); return; }
        if (k <= B.length) { drop(B[k - 1]); return; }
        if (k === 14) B.forEach((b) => { b.classList.remove("is-on", "is-drop"); b.classList.add("is-leave"); });
      }, still() { show(true); } },
      review: { tick: 320, draw(n) { show(true); flush(Math.min(9, n % 13)); }, still() { show(true); flush(4); } },
      tests: { tick: 180, draw(n) { show(true); B.forEach((b, i) => b.classList.toggle("is-down", i === n % B.length)); } },
    };
    const REST = {
      wait: { plan() { show(true); }, search() { on(B[0], true); at(B[0], PATH[0]); }, build() { B.forEach((b, i) => on(b, i < 5)); }, review() { show(true); } },
      done: { plan() { show(true); }, search() { on(B[0], true); at(B[0], PATH[0]); traces(TR.length); }, build() { show(true); }, review() { show(true); flush(9); } },
    };
    let timer = 0, cur = "";
    const stop = () => { if (timer) clearInterval(timer); timer = 0; };
    return {
      set(s) {
        stop(); cur = s;
        [...B, T].forEach((b) => b.classList.remove("is-down", "is-drop", "is-above", "is-leave", "is-lift"));
        on(T, false); show(false); flush(0); traces(0); at(B[0], [0, 0]);
        if (role === "search" && s !== "take" && s !== "send") at(B[0], PATH[0]);
        if (s === "wait" || s === "done") { REST[s][role](); return; }
        if (s === "take") { if (reduced) on(T, true); else drop(T); return; }
        if (s === "send") { on(T, true); if (!reduced) ctx.after(160, () => { if (cur === "send") T.classList.add("is-lift"); }); return; }
        const w = WORK[s === "tests" ? "tests" : role];
        if (reduced) { (w.still || w.draw)(0); return; }
        let n = 0; w.draw(n++);
        timer = ctx.every(w.tick, () => w.draw(n++));
      },
      stop,
    };
  }
  const GLYPH_CSS = `
.fs-agent-team .tm-bays { --in: calc(var(--c) * 3 + var(--g) * 2); position: relative; flex: none; width: calc(var(--in) + 8px); aspect-ratio: 1;
  border-radius: var(--r-surface); background: var(--tray); box-shadow: var(--tray-shade) }
.fs-agent-team .tm-b { position: absolute; border-radius: var(--r-control); background: var(--block); box-shadow: var(--highlight), var(--block-lift); opacity: 0;
  transform: translate(calc(var(--in) * var(--px, 0)), calc(var(--in) * var(--py, 0) + var(--dy, 0px))) scale(var(--s, 1));
  transition: transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive),
    box-shadow var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-team .tm-b.is-on { opacity: 1 }
.fs-agent-team .tm-b.is-down { --s: 0.94; box-shadow: var(--highlight), var(--block-press) }
.fs-agent-team .tm-b.is-flush { background: var(--slot); box-shadow: var(--slot-shade) }
.fs-agent-team .tm-b.is-drop { transition-duration: var(--dur-expressive); transition-timing-function: var(--ease-expressive) }
.fs-agent-team .tm-b.is-above { --dy: -8px; transition: none }
.fs-agent-team .tm-b.is-leave { transition-duration: var(--dur-exit-responsive); transition-timing-function: var(--ease-out) }
.fs-agent-team .tm-b.is-lift { --dy: -8px; opacity: 0; transition-duration: var(--dur-exit-expressive); transition-timing-function: var(--ease-out) }
.fs-agent-team .tm-task { border-radius: 2px; z-index: 1 }
.fs-agent-team .tm-trace { position: absolute; border-radius: var(--r-control); background: color-mix(in oklab, var(--fg) 6%, transparent); box-shadow: var(--cut-shade);
  opacity: 0; transition: opacity var(--dur-responsive) var(--ease-responsive) }
.fs-agent-team .tm-trace.is-on { opacity: 1 }
@media (forced-colors: active) { .fs-agent-team .tm-bays, .fs-agent-team .tm-b, .fs-agent-team .tm-trace { border: 1px solid CanvasText } }`;
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-team",
    title: "Agent team",
    tagline: "Four agents handing one task along.",
    css: `
.fs-agent-team .tm { width: min(100%, 560px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 16px; -webkit-user-select: none; user-select: none }
.fs-agent-team.is-tile .tm { padding: 12px 16px; gap: 10px }
.fs-agent-team.is-tile .tm-agent { padding-block: 8px 6px; gap: 6px }
.fs-agent-team .tm-in { animation: tm-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes tm-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-team .tm-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0 }
.fs-agent-team .tm-head h3 { margin: 0; font: 500 14px/22px var(--font); white-space: nowrap }
.fs-agent-team .tm-state { font-size: 13px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-team .tm-tray { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; padding: 4px; border-radius: var(--r-surface);
  background: var(--tray); box-shadow: var(--tray-shade) }
.fs-agent-team .tm-pick { position: absolute; left: 4px; top: 4px; bottom: 4px; width: calc((100% - 8px - 6px) / 4); border-radius: var(--r-control);
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); transform: translateX(calc(var(--i) * (100% + 2px)));
  transition: transform var(--dur-responsive) var(--ease-responsive) }
.fs-agent-team .tm-agent { position: relative; display: grid; justify-items: center; gap: 8px; min-width: 0; padding: 12px 4px 10px; border: 0; border-radius: var(--r-control);
  background: none; color: var(--fg); font: inherit; cursor: pointer; text-align: center }
.fs-agent-team .tm-agent:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
.fs-agent-team .tm-bays { --c: 16px; --g: 3px }
${GLYPH_CSS}
.fs-agent-team .tm-name { display: grid; gap: 0; min-width: 0; max-width: 100% }
.fs-agent-team .tm-name b { font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-team .tm-name span { font-size: 12px; line-height: 16px; color: var(--fg-muted); text-wrap: balance; overflow-wrap: anywhere; transition: color var(--dur-instant) var(--ease-out) }
.fs-agent-team .tm-agent[data-tone="work"] .tm-name span { color: var(--fg) }
.fs-agent-team .tm-panel { display: grid; gap: 2px; min-height: 44px; min-width: 0 }
.fs-agent-team .tm-panel b { font-weight: 500 } .fs-agent-team .tm-pv { font-weight: 400 }
.fs-agent-team .tm-pd { font-size: 13px; color: var(--fg-muted) }
.fs-agent-team.is-tile .tm-panel { display: none }
.fs-agent-team .tm-foot { display: flex; align-items: center; justify-content: flex-end; gap: 12px; min-height: 32px }
.fs-agent-team .tm-btn { flex: none; height: 32px; padding: 0 14px; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-agent-team .tm-btn:hover { background: var(--surface-2) }
.fs-agent-team .tm-btn.is-primary { background: var(--accent); color: var(--accent-fg) }
.fs-agent-team .tm-btn.is-primary:hover { background: var(--accent-hover) }
.fs-agent-team .tm-btn:disabled { opacity: 0.5; cursor: default }
.fs-agent-team .tm-btn:not(:disabled):active, .fs-agent-team .tm-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
@container (min-width: 480px) { .fs-agent-team .tm-bays { --c: 18px; --g: 4px } }
@container (max-width: 360px) { .fs-agent-team .tm { padding: 16px } .fs-agent-team .tm-agent { padding-inline: 1px } .fs-agent-team .tm-bays { --c: 14px; --g: 3px } .fs-agent-team .tm-name b { font-size: 12px; letter-spacing: -0.01em } }
@media (forced-colors: active) { .fs-agent-team .tm-tray, .fs-agent-team .tm-btn { border: 1px solid CanvasText } .fs-agent-team .tm-agent[aria-selected="true"] { outline: 2px solid Highlight } }
`,
    mount(host, ctx) {
      const id = "tm" + ++uid;
      host.innerHTML = `
<section class="tm" aria-labelledby="${id}-h">
  <div class="tm-head tm-in" style="--i:0"><h3 id="${id}-h">Sign-up flow</h3><span class="tm-state"></span></div>
  <div class="tm-tray tm-in" style="--i:1" role="tablist" aria-label="Agents"><span class="tm-pick" aria-hidden="true"></span>
    ${AGENTS.map((a, i) => `<button class="tm-agent" type="button" role="tab" id="${id}-t${i}" aria-controls="${id}-p" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
      <span class="tm-bays" aria-hidden="true"></span>
      <span class="tm-name"><b>${a.name}</b><span></span></span></button>`).join("")}
  </div>
  <div class="tm-panel tm-in" style="--i:2" role="tabpanel" id="${id}-p"><b class="tm-pw"></b><span class="tm-pd"></span></div>
  <div class="tm-foot tm-in" style="--i:3"><button class="tm-btn" type="button"></button></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const tabs = [...host.querySelectorAll(".tm-agent")], pick = $(".tm-pick"), panel = $(".tm-panel"), stateEl = $(".tm-state"), btn = $(".tm-btn"), live = $("[role=status]");
      const reduced = ctx.reduced();
      if (reduced) host.querySelectorAll(".tm-in").forEach((el) => (el.style.animation = "none"));
      const team = AGENTS.map((a, i) => ({ a, g: glyph(tabs[i].querySelector(".tm-bays"), ctx, a.role), word: "", doing: "", sub: tabs[i].querySelector(".tm-name span") }));
      let sel = 0, handed = false, timers = [], phase = "run";
      const later = (ms, fn) => timers.push(ctx.after(ms, fn));
      const halt = () => { timers.forEach(clearTimeout); timers = []; };

      function paintPanel() {
        const t = team[sel];
        panel.setAttribute("aria-labelledby", tabs[sel].id);
        panel.querySelector(".tm-pw").innerHTML = `${t.a.name} · <span class="tm-pv">${t.word}</span>`;
        panel.querySelector(".tm-pd").textContent = t.doing;
      }
      function state(i, glyphId, word, doing) {
        const t = team[i]; t.word = word; t.doing = doing; t.sub.textContent = word;
        t.g.set(glyphId);
        tabs[i].dataset.tone = glyphId === "wait" ? "" : glyphId === "done" ? "done" : "work";
        tabs[i].setAttribute("aria-label", t.a.name + ", " + word);
        if (i === sel) paintPanel();
      }
      function select(i, focus) {
        sel = i; pick.style.setProperty("--i", i);
        tabs.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
        if (focus) tabs[i].focus();
        paintPanel();
      }
      tabs.forEach((t, i) => t.addEventListener("click", () => select(i), sig));
      $(".tm-tray").addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (d) { e.preventDefault(); select((sel + d + 4) % 4, true); }
        else if (e.key === "Home" || e.key === "End") { e.preventDefault(); select(e.key === "Home" ? 0 : 3, true); }
      }, sig);

      function start() {
        halt(); phase = "run";
        team.forEach((t, i) => state(i, "wait", "Waiting", i ? "Waiting for the " + AGENTS[i - 1].name : "Waiting for a task"));
        btn.textContent = "Approve"; btn.classList.remove("is-primary"); btn.disabled = true;
        stateEl.textContent = "In progress";
        let at = 300;
        AGENTS.forEach((a, i) => {
          later(at, () => {
            if (i > 0) { state(i - 1, "send", "Done", AGENTS[i - 1].done); later(450, () => state(i - 1, "done", "Done", AGENTS[i - 1].done)); }
            later(i ? 260 : 0, () => state(i, "take", a.steps[0][1], a.steps[0][2]));
            if (!handed) select(i);
            live.textContent = (i ? AGENTS[i - 1].name + " handed the task to the " : "The ") + a.name + (i ? "" : " took the task");
            stateEl.textContent = a.name + " working";
          });
          at += 860;
          a.steps.forEach(([g, word, doing, ms]) => { later(at, () => state(i, g, word, doing)); at += ms; });
        });
        later(at, () => {
          const r = AGENTS.length - 1;
          state(r, "send", "Done", AGENTS[r].done); later(450, () => state(r, "done", "Done", AGENTS[r].done));
          phase = "ask"; stateEl.textContent = "Waiting for you";
          btn.disabled = false; btn.classList.add("is-primary");
          live.textContent = "The Reviewer handed the task back. Approve is ready.";
          if (!handed && !reduced) later(2600, () => { if (handed) return; btn.classList.add("is-down"); later(120, () => { btn.classList.remove("is-down"); approve(); }); });
        });
      }
      function approve() {
        phase = "approved"; stateEl.textContent = "Approved"; live.textContent = "Approved";
        btn.textContent = "Run again"; btn.classList.remove("is-primary");
        if (!handed && !reduced) later(2600, () => { if (!handed) start(); });
      }
      btn.addEventListener("click", () => { if (phase === "ask") approve(); else if (phase === "approved") start(); }, sig);
      ctx.onHand(() => { handed = true; btn.classList.remove("is-down"); });

      if (reduced) {
        /* Still: the work handed back, waiting for you. */
        team.forEach((t, i) => state(i, "done", "Done", AGENTS[i].done));
        select(3); phase = "ask"; stateEl.textContent = "Waiting for you";
        btn.textContent = "Approve"; btn.classList.add("is-primary");
      } else start();
      return { destroy() { halt(); team.forEach((t) => t.g.stop()); } };
    },
  });
})();
