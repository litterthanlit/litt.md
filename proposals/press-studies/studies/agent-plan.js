/* Agent plan, in Press: an agent's plan before it runs. The steps are raised blocks standing on the card (no tray: there is no choice here), one per row, in
   the order the agent will take them. Take a step by its body and it lifts (its cast grows) and follows the hand 1:1;
   the steps it passes settle out of its way on the responsive spring, and let go it settles into its place. The grip
   is also a button for the keys (Up and Down move the step). A step can be removed, and Run plan (the one accent fill)
   runs them in order: the step running says Running, and a step that is done presses down and lies
   flush with the card, its word Done. A step that fails says Failed in danger's words with Retry beside it. */
(function () {
  const START = [
    { id: "read", text: "Read the failing test" },
    { id: "patch", text: "Patch cart.ts" },
    { id: "cause", text: "Find the cause" },
    { id: "test", text: "Run tests" },
    { id: "pr", text: "Open a pull request" },
  ];
  const STEP_MS = 1200, GAP = 4;
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-plan",
    title: "Agent plan",
    tagline: "An agent's plan before it runs: reorder it, trim it, run it.",
    css: `
.fs-agent-plan .ap { width: min(100%, 460px); min-width: 0; max-width: 100%; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 16px; font-family: var(--font); -webkit-user-select: none; user-select: none }
.fs-agent-plan .ap-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-width: 0 }
.fs-agent-plan .ap-title { min-width: 0 }
.fs-agent-plan .ap-title b { display: block; font-size: 14px; font-weight: 500; line-height: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-plan .ap-title span { display: block; font-size: 13px; line-height: 20px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-plan .ap-title span[data-tone="danger"] { color: var(--danger) }
.fs-agent-plan .btn { all: unset; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 12px; border-radius: var(--r-control); cursor: pointer;
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font); white-space: nowrap; -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-plan .btn:hover { background: var(--surface-2) }
.fs-agent-plan .btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-plan .btn:active, .fs-agent-plan .btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-plan .btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
.fs-agent-plan .btn[data-tone="accent"]:hover { background: var(--accent-hover) }
.fs-agent-plan .btn[disabled] { cursor: default; background: var(--surface-2); color: var(--fg-disabled); box-shadow: 0 0 0 1px var(--line); transform: none }
.fs-agent-plan .btn.sm { height: 28px; padding: 0 10px; font-size: 12px }
.fs-agent-plan .ap-tray { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: ${GAP}px }
.fs-agent-plan .st { --h: 40px; position: relative; display: flex; align-items: center; gap: 8px; height: var(--h); padding: 0 6px 0 4px; border-radius: var(--r-control);
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); touch-action: none; cursor: grab;
  transition: transform var(--dur-responsive) var(--ease-responsive), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), opacity var(--dur-exit-responsive) var(--ease-out) }
.fs-agent-plan .st.is-held { z-index: 2; cursor: grabbing; transition: none; box-shadow: var(--cap-lift) }
.fs-agent-plan .st.is-still { transition: none }
.fs-agent-plan .st.is-gone { opacity: 0; transform: scale(0.98) }
.fs-agent-plan .st[data-state="done"] { background: transparent; box-shadow: none; transform: scale(0.98) }
.fs-agent-plan .st[data-state="done"] .st-text { color: var(--fg-muted) }
.fs-agent-plan .grip { all: unset; box-sizing: border-box; flex: none; width: 24px; height: 32px; display: grid; place-items: center; border-radius: calc(var(--r-control) - 2px); cursor: grab; color: var(--fg-muted) }
.fs-agent-plan .grip svg { width: 10px; height: 12px; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round }
.fs-agent-plan .grip:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px }
.fs-agent-plan .st-n { flex: none; width: 16px; font-size: 12px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-plan .st-text { flex: 1; min-width: 0; font-size: 14px; line-height: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-plan .st-word { flex: none; font-size: 12px; font-weight: 500; color: var(--fg-muted) }
.fs-agent-plan .st[data-state="running"] .st-word { color: var(--fg) }
.fs-agent-plan .st[data-state="failed"] .st-word { color: var(--danger) }
.fs-agent-plan .x { all: unset; box-sizing: border-box; flex: none; width: 28px; height: 28px; display: grid; place-items: center; border-radius: var(--r-pill); cursor: pointer; color: var(--fg-muted);
  transition: color var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-plan .x:hover { color: var(--fg); background: var(--surface-2) }
.fs-agent-plan .x:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px }
.fs-agent-plan .x svg { width: 10px; height: 10px; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round }
.fs-agent-plan .grip[hidden], .fs-agent-plan .x[hidden] { display: none }
.fs-agent-plan .ap-empty { padding: 20px 12px; text-align: center; font-size: 13px; color: var(--fg-muted) }
.fs-agent-plan.is-tile .ap { width: min(100%, 300px); padding: 12px }
.fs-agent-plan.is-tile .ap-title span { display: none }
.fs-agent-plan.is-tile .ap-tray { margin-top: 8px }
.fs-agent-plan.is-tile .st { --h: 28px }
.fs-agent-plan.is-tile .st-text { font-size: 13px }
.fs-agent-plan.is-tile .x, .fs-agent-plan.is-tile .grip { height: 24px }
@media (forced-colors: active) { .fs-agent-plan .st { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), on = (el, t, f, o) => el.addEventListener(t, f, Object.assign({ signal: S }, o));
      const id = "ap" + ++uid;
      host.innerHTML = `
<section class="ap" aria-labelledby="${id}">
  <div class="ap-head"><div class="ap-title"><b id="${id}">Fix the flaky checkout test</b><span></span></div><button type="button" class="btn ap-run"></button></div>
  <ol class="ap-tray" aria-label="Plan"></ol>
  <p class="sr-only" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const tray = $(".ap-tray"), sub = $(".ap-title span"), runBtn = $(".ap-run"), live = $("[aria-live]");
      let steps = [], mode = "edit", cur = -1, failedOnce = false, selfRun = !reduced, runTimer = 0;
      const GRIP = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M1 3h8M1 6h8M1 9h8"/></svg>';
      const X = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg>';

      function make(s) {
        const li = document.createElement("li");
        li.className = "st"; li._s = s; s.el = li; s.state = "todo";
        li.innerHTML = `<button type="button" class="grip">${GRIP}</button><span class="st-n" aria-hidden="true"></span><span class="st-text"></span><span class="st-word"></span><button type="button" class="x" aria-label="Remove ${s.text}">${X}</button>`;
        li.querySelector(".st-text").textContent = s.text;
        return li;
      }
      function paint() {
        steps.forEach((s, i) => {
          const el = s.el;
          el.dataset.state = s.state;
          el.querySelector(".st-n").textContent = i + 1;
          const g = el.querySelector(".grip"), x = el.querySelector(".x"), w = el.querySelector(".st-word");
          g.setAttribute("aria-label", `Move ${s.text}, step ${i + 1} of ${steps.length}`);
          g.hidden = mode !== "edit"; x.hidden = mode !== "edit";
          w.textContent = { todo: "", running: "Running", done: "Done", failed: "Failed" }[s.state];
          let r = el.querySelector(".retry");
          if (s.state === "failed" && !r) { r = document.createElement("button"); r.type = "button"; r.className = "btn sm retry"; r.textContent = "Retry"; r.setAttribute("aria-label", "Retry " + s.text); el.appendChild(r); }
          if (s.state !== "failed" && r) r.remove();
        });
        if (!steps.length && !tray.querySelector(".ap-empty")) tray.innerHTML = '<li class="ap-empty">No steps left</li>';
        const n = steps.length;
        const failed = steps.find((s) => s.state === "failed");
        sub.dataset.tone = failed ? "danger" : "";
        sub.textContent = mode === "edit" ? `Atlas · ${n} ${n === 1 ? "step" : "steps"}` : mode === "done" ? "Done, every step passed"
          : failed ? `Step ${steps.indexOf(failed) + 1} failed` : `Running step ${cur + 1} of ${n}`;
        const had = runBtn === document.activeElement;
        runBtn.textContent = mode === "edit" ? "Run plan" : mode === "done" ? "Plan again" : "Stop";
        if (mode === "edit") runBtn.dataset.tone = "accent"; else delete runBtn.dataset.tone;
        runBtn.disabled = mode === "edit" && !n;
        if (had) runBtn.focus();
      }

      /* Move a step from one place to another; everything that changed place settles there from where it was. */
      function flip(change) {
        const before = new Map(steps.map((s) => [s, s.el.getBoundingClientRect().top]));
        change();
        steps.forEach((s) => tray.appendChild(s.el));
        steps.forEach((s) => {
          const was = before.get(s); if (was === undefined) return;
          const d = was - s.el.getBoundingClientRect().top + (s.dragDy || 0);
          s.dragDy = 0;
          if (!d || reduced) { s.el.style.transform = ""; return; }
          s.el.classList.add("is-still"); s.el.style.transform = `translateY(${d}px)`;
          s.el.getBoundingClientRect();
          s.el.classList.remove("is-still"); s.el.style.transform = "";
        });
        paint();
      }
      function move(s, to, say) {
        const from = steps.indexOf(s); to = Math.max(0, Math.min(steps.length - 1, to));
        if (from === to) { paint(); return false; }
        flip(() => { steps.splice(from, 1); steps.splice(to, 0, s); });
        if (say) live.textContent = `${s.text}, step ${to + 1} of ${steps.length}`;
        return true;
      }
      function remove(s) {
        if (mode !== "edit") return;
        const i = steps.indexOf(s), hadFocus = s.el.contains(document.activeElement);
        s.el.classList.add("is-gone");
        live.textContent = "Removed " + s.text;
        ctx.after(reduced ? 0 : 150, () => {
          flip(() => { steps.splice(steps.indexOf(s), 1); s.el.remove(); });
          if (hadFocus) { const n = steps[Math.min(i, steps.length - 1)]; (n ? n.el.querySelector(".x") : runBtn).focus(); }
        });
      }

      /* The run: one step at a time; Run tests fails the first time, so Retry has something to do. */
      function tick() {
        const s = steps[cur];
        if (!s) { mode = "done"; paint(); live.textContent = "Plan done"; return; }
        if (s.id === "test" && !failedOnce) { failedOnce = true; s.state = "failed"; paint(); live.textContent = s.text + " failed"; return; }
        s.state = "done"; cur++;
        if (steps[cur]) { steps[cur].state = "running"; live.textContent = "Running " + steps[cur].text; }
        paint();
        runTimer = ctx.after(steps[cur] ? STEP_MS : 400, tick);
      }
      function run() {
        mode = "run"; cur = 0; failedOnce = false;
        steps.forEach((s) => (s.state = "todo")); steps[0].state = "running";
        paint(); live.textContent = "Running " + steps[0].text;
        runTimer = ctx.after(STEP_MS, tick);
      }
      function retry(s) { s.state = "running"; paint(); live.textContent = "Retrying " + s.text; runTimer = ctx.after(STEP_MS, tick); }
      function reset(list) {
        clearTimeout(runTimer);
        mode = "edit"; cur = -1;
        tray.textContent = "";
        steps = (list || START).map((s) => ({ id: s.id, text: s.text }));
        steps.forEach((s) => tray.appendChild(make(s)));
        paint();
      }
      on(runBtn, "click", () => {
        if (mode === "edit") { if (steps.length) run(); }
        else if (mode === "done") reset(steps);
        else { clearTimeout(runTimer); mode = "edit"; steps.forEach((s) => (s.state = "todo")); paint(); live.textContent = "Plan stopped"; }
      });
      on(tray, "click", (e) => {
        const li = e.target.closest(".st"); if (!li) return;
        if (e.target.closest(".x")) remove(li._s);
        if (e.target.closest(".retry")) retry(li._s);
      });
      on(tray, "keydown", (e) => {
        const g = e.target.closest(".grip"); if (!g) return;
        const s = g.closest(".st")._s, i = steps.indexOf(s);
        const to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: steps.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); move(s, to, true); g.focus();
      });

      /* The hand: a step lifts and follows 1:1; the others make room; let go, it settles into its place. */
      let drag = null;
      on(tray, "pointerdown", (e) => {
        const li = e.target.closest(".st");
        if (!li || mode !== "edit" || e.button !== 0 || e.target.closest(".x")) return;
        const s = li._s, rows = steps.map((t) => t.el.getBoundingClientRect());
        drag = { s, id: e.pointerId, y0: e.clientY, from: steps.indexOf(s), to: steps.indexOf(s), pitch: rows[0].height + GAP, moved: false };
        li.setPointerCapture(e.pointerId);
      });
      on(tray, "pointermove", (e) => {
        if (!drag || drag.id !== e.pointerId) return;
        const dy = e.clientY - drag.y0;
        if (!drag.moved && Math.abs(dy) < 3) return;
        drag.moved = true; drag.s.el.classList.add("is-held");
        drag.s.el.style.transform = `translateY(${dy}px)`;
        const to = Math.max(0, Math.min(steps.length - 1, drag.from + Math.round(dy / drag.pitch)));
        drag.to = to;
        steps.forEach((t, i) => {
          if (t === drag.s) return;
          const shift = drag.from < to && i > drag.from && i <= to ? -drag.pitch : drag.from > to && i < drag.from && i >= to ? drag.pitch : 0;
          t.el.style.transform = shift ? `translateY(${shift}px)` : "";
        });
      });
      const end = (e) => {
        if (!drag || drag.id !== e.pointerId) return;
        const d = drag; drag = null;
        d.s.el.classList.remove("is-held");
        if (!d.moved) return;
        const dy = e.clientY - d.y0;
        steps.forEach((t) => { if (t !== d.s) { t.el.classList.add("is-still"); t.el.style.transform = ""; } });
        d.s.el.style.transform = "";
        d.s.dragDy = dy;
        if (!move(d.s, d.to, true)) {
          d.s.el.classList.add("is-still"); d.s.el.style.transform = `translateY(${dy}px)`; d.s.el.getBoundingClientRect();
          d.s.el.classList.remove("is-still"); d.s.el.style.transform = ""; d.s.dragDy = 0;
        }
        steps.forEach((t) => t.el.classList.remove("is-still"));
      };
      on(tray, "pointerup", end); on(tray, "pointercancel", end);

      reset();

      /* The ghost: it moves Find the cause above the patch, runs the plan, retries the failed tests, and starts over. */
      const press = (b, then) => { if (!selfRun || !b) return; b.classList.add("is-down"); ctx.after(140, () => { b.classList.remove("is-down"); if (selfRun) then(); }); };
      function ghost() {
        if (!selfRun) return;
        ctx.after(1400, () => {
          if (!selfRun) return;
          move(steps.find((s) => s.id === "cause"), 1, false);
          ctx.after(1200, () => press(runBtn, () => { run(); wait(); }));
        });
      }
      function wait() {
        if (!selfRun) return;
        const f = steps.find((s) => s.state === "failed");
        if (f) { ctx.after(1100, () => press(f.el.querySelector(".retry"), () => { retry(f); wait(); })); return; }
        if (mode === "done") { ctx.after(2600, () => { if (selfRun) { reset(); ghost(); } }); return; }
        ctx.after(300, wait);
      }
      ctx.onHand(() => { selfRun = false; });
      ghost();

      if (!reduced && host.animate) {
        [$(".ap-head"), ...tray.children].forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
            { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));
      }
    },
  });
})();
