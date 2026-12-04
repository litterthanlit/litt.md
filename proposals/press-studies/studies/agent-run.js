/* Agent Run, in Press: one agent turn, start to finish, ending in a change you approve. Your request sits in a quiet
   bubble. The turn says what it is doing and for how long; each tool step settles in from above as it starts, and while
   it runs a thin slot beside it fills in uneven steps, the slot giving way to its result when it is done. The work then
   folds into "Worked for 4s" (open it again with the disclosure), the answer writes in behind a caret, and Apply
   changes, the one accent, waits for you. Screen readers hear each phase, not every word. */
(function () {
  const ASK = "Make the segmented control spring between options";
  const STEPS = [
    { label: "Read segmented.tsx", detail: "321 lines" },
    { label: "Search for createSpring", detail: "4 results" },
    { label: "Edit segmented.tsx", detail: '<span class="ar-add">+18</span> <span class="ar-del">−9</span>', say: "18 lines added, 9 removed" },
  ];
  const ANSWER = "The block now crosses the tray on a spring. Position and size move separately, so quick clicks flow into each other instead of restarting.";
  const words = ANSWER.split(/(?<=\s)/);
  const THINK = 1300, STEP = 1100, WORD = 45;
  const RESP = { duration: 0.2, bounce: 0 };
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-run",
    title: "Agent Run",
    tagline: "Think, run tools, fold it away, then approve.",
    css: `
.fs-agent-run .ar { width: min(100%, 460px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 12px; -webkit-user-select: none; user-select: none }
.fs-agent-run.is-tile .ar { padding: 16px; gap: 8px }
.fs-agent-run .ar-ask { justify-self: end; max-width: 85%; margin: 0 0 4px; padding: 8px 12px; border-radius: var(--r-surface); background: var(--surface-2) }
.fs-agent-run.is-tile .ar-ask { display: none }
.fs-agent-run .ar-head { display: flex; align-items: center; gap: 8px; height: 32px; margin: 0 -8px; padding: 0 8px; border: 0; border-radius: var(--r-control);
  background: none; text-align: left; color: var(--fg-muted); cursor: default; transition: background-color var(--dur-instant) var(--ease-out) }
.fs-agent-run .ar-head[aria-expanded] { cursor: pointer }
.fs-agent-run .ar-head[aria-expanded]:hover { background: var(--surface-2) }
.fs-agent-run .ar-now { flex: 1 1 auto; min-width: 0; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-run .ar-head[aria-expanded] .ar-now { font-weight: 400 }
.fs-agent-run .ar-secs { flex: none; font-size: 13px; font-variant-numeric: tabular-nums }
.fs-agent-run .ar-chev { flex: none; width: 14px; height: 14px; display: none; transition: transform var(--dur-instant) var(--ease-out) }
.fs-agent-run .ar-head[aria-expanded] .ar-chev { display: block }
.fs-agent-run .ar-head[aria-expanded] .ar-secs { display: none }
.fs-agent-run .ar-head[aria-expanded="true"] .ar-chev { transform: rotate(90deg) }
.fs-agent-run .ar-steps { margin: 0; padding: 0; list-style: none; display: grid }
.fs-agent-run .ar-steps[hidden] { display: none }
.fs-agent-run .ar-step { display: flex; align-items: center; gap: 12px; min-height: 32px; box-shadow: inset 0 -1px 0 var(--line) }
.fs-agent-run .ar-step:first-child { box-shadow: inset 0 1px 0 var(--line), inset 0 -1px 0 var(--line) }
.fs-agent-run .ar-step.is-in { animation: ar-land var(--dur-expressive) var(--ease-expressive) both }
@keyframes ar-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-run .ar-label { flex: 1 1 auto; min-width: 0; font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-run .ar-slot { flex: none; position: relative; width: 64px; height: 6px; border-radius: 2px; background: var(--slot); overflow: hidden }
.fs-agent-run .ar-slot::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade) }
.fs-agent-run .ar-slot i { position: absolute; inset: 0; background: var(--fg); transform: translateX(-100%) }
.fs-agent-run .ar-detail { flex: none; font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums; animation: ar-fade var(--dur-responsive) var(--ease-responsive) both }
@keyframes ar-fade { from { opacity: 0 } }
.fs-agent-run .ar-add { color: var(--success) } .fs-agent-run .ar-del { color: var(--danger) }
.fs-agent-run .ar-answer { margin: 4px 0 0; min-height: 0 }
.fs-agent-run.is-tile .ar-answer { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden }
.fs-agent-run .ar-caret { display: inline-block; width: 2px; height: 1.05em; margin-left: 1px; vertical-align: -0.15em; border-radius: 1px; background: var(--fg) }
.fs-agent-run .ar-foot { display: flex; align-items: center; justify-content: flex-end; gap: 12px; min-height: 32px; margin-top: 4px }
.fs-agent-run .ar-foot[hidden] { display: none }
.fs-agent-run .ar-foot.is-in { animation: ar-land var(--dur-expressive) var(--ease-expressive) both }
.fs-agent-run .ar-word { margin-right: auto; font-size: 13px; color: var(--fg-muted) }
.fs-agent-run .ar-btn { flex: none; height: 32px; padding: 0 14px; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-agent-run .ar-btn:hover { background: var(--surface-2) }
.fs-agent-run .ar-btn.is-primary { background: var(--accent); color: var(--accent-fg) }
.fs-agent-run .ar-btn.is-primary:hover { background: var(--accent-hover) }
.fs-agent-run .ar-btn:active, .fs-agent-run .ar-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
@media (forced-colors: active) { .fs-agent-run .ar-slot, .fs-agent-run .ar-btn { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const id = "ar" + ++uid;
      host.innerHTML = `
<section class="ar" aria-label="Agent turn">
  <p class="ar-ask">${ASK}</p>
  <button class="ar-head" type="button" aria-controls="${id}"><span class="ar-now"></span><span class="ar-secs"></span>
    <svg class="ar-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  <ol class="ar-steps" id="${id}"></ol>
  <p class="ar-answer"></p>
  <div class="ar-foot" hidden><span class="ar-word"></span><button class="ar-btn" type="button"></button></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const head = $(".ar-head"), now = $(".ar-now"), secs = $(".ar-secs"), list = $(".ar-steps"), answer = $(".ar-answer");
      const foot = $(".ar-foot"), word = $(".ar-word"), btn = $(".ar-btn"), live = $("[role=status]");
      const reduced = ctx.reduced();
      let timers = [], t0 = 0, clock = 0, phase = "idle", handed = false;
      const later = (ms, fn) => { timers.push(ctx.after(ms, fn)); };
      const stopAll = () => { timers.forEach(clearTimeout); timers = []; if (clock) clearInterval(clock); clock = 0; };
      const elapsed = () => Math.max(1, Math.round((performance.now() - t0) / 1000));

      function addStep(s, done) {
        const li = document.createElement("li");
        li.className = "ar-step" + (reduced || done ? "" : " is-in");
        li.innerHTML = `<span class="ar-label">${s.label}</span><span class="ar-slot" aria-hidden="true"><i></i></span>`;
        list.appendChild(li);
        const fill = li.querySelector(".ar-slot i");
        const sp = ctx.spring(0, (p) => { fill.style.transform = `translateX(${(Math.min(1, p) - 1) * 100}%)`; }, RESP);
        return {
          go(p) { reduced ? sp.jump(p) : sp.set(p); },
          finish() { sp.stop(); li.querySelector(".ar-slot").outerHTML = `<span class="ar-detail"${s.say ? ` aria-label="${s.say}"` : ""}>${s.detail}</span>`; },
        };
      }
      function setFold(open) { head.setAttribute("aria-expanded", String(open)); list.hidden = !open; }

      function start() {
        stopAll();
        phase = "think"; t0 = performance.now();
        list.textContent = ""; list.hidden = false; answer.textContent = ""; foot.hidden = true; foot.classList.remove("is-in");
        head.removeAttribute("aria-expanded"); head.setAttribute("aria-disabled", "true");
        now.textContent = "Thinking"; secs.textContent = "0s"; live.textContent = "Thinking";
        clock = ctx.every(250, () => { secs.textContent = Math.floor((performance.now() - t0) / 1000) + "s"; });
        let at = THINK;
        STEPS.forEach((s, i) => {
          later(at, () => {
            phase = "tools"; now.textContent = "Working"; live.textContent = s.label;
            const st = addStep(s);
            [0.2, 0.45, 0.6, 0.85, 1].forEach((p, k) => later(120 + k * ((STEP - 260) / 5) + Math.random() * 60, () => st.go(p)));
            later(STEP - 40, () => st.finish());
          });
          at += STEP;
        });
        later(at, () => {
          phase = "answer"; if (clock) clearInterval(clock); clock = 0;
          const s = elapsed();
          now.textContent = "Worked for " + s + "s"; head.removeAttribute("aria-disabled"); setFold(false);
          live.textContent = "Worked for " + s + " seconds, writing the answer";
          let n = 0; const caret = '<span class="ar-caret" aria-hidden="true"></span>';
          const write = () => {
            n++; answer.innerHTML = words.slice(0, n).join("") + (n < words.length ? caret : "");
            if (n < words.length) later(WORD, write); else done();
          };
          if (reduced) { answer.textContent = ANSWER; done(); } else write();
        });
      }
      function done() {
        phase = "done"; live.textContent = ANSWER + " Apply changes is ready.";
        word.textContent = "1 file changed"; btn.textContent = "Apply changes"; btn.classList.add("is-primary");
        foot.hidden = false; if (!reduced) foot.classList.add("is-in");
        if (!handed && !reduced) later(2800, () => { if (handed) return; btn.classList.add("is-down"); later(120, () => { btn.classList.remove("is-down"); apply(); }); });
      }
      function apply() {
        phase = "applied"; word.textContent = "Applied to segmented.tsx"; btn.textContent = "Run again"; btn.classList.remove("is-primary");
        live.textContent = "Changes applied";
        if (!handed && !reduced) later(2600, () => { if (!handed) start(); });
      }
      head.addEventListener("click", () => { if (head.hasAttribute("aria-expanded")) setFold(head.getAttribute("aria-expanded") !== "true"); }, sig);
      btn.addEventListener("click", () => { if (phase === "done") apply(); else if (phase === "applied") start(); }, sig);
      ctx.onHand(() => { handed = true; btn.classList.remove("is-down"); });

      if (reduced || ctx.tile) {
        /* Still (and the wall's first look): the turn already done, folded, the answer written, waiting for you. */
        t0 = performance.now() - 4000; STEPS.forEach((s) => addStep(s, true).finish());
        now.textContent = "Worked for 4s"; setFold(false); answer.textContent = ANSWER; done();
      } else later(400, start);
      return { destroy() { stopAll(); } };
    },
  });
})();
