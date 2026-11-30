/* Agent Status, after litterthanlit/components (agent-status.tsx), redesigned in Press.
   An agent's run in a project, as one card. The task, the state as the title word (Thinking, Needs your OK, Using
   tools, Writing, Done, Stopped) with the run's live time beside it, and what it is doing now. Under them, the run's
   three phases as three slots: a slot fills as the run works through its phase, and it fills only when a chunk of
   tokens arrives, a step at a time on the responsive spring, so a stall is a slot that stops filling. A passed phase
   stays full. When a tool call waits on you, the command sits cut into the card (it is code) with Deny and Allow under
   it, Allow the one accent fill; the clock holds until you answer. Stop is a block with danger's words. Removed: the
   recorder, its frames, the latching lights and their flicker, the STOP key. */
(function () {
  const STEPS = [
    { phase: 0, state: "Thinking", line: "Reading checkout.spec.ts", dur: 1.8 },
    { phase: 0, state: "Thinking", line: "Comparing the last 5 failures", dur: 1.6 },
    { phase: 1, state: "Needs your OK", line: "Wants to run the checkout tests", wait: true },
    { phase: 1, state: "Using tools", line: "Running the checkout tests", dur: 2.2 },
    { phase: 2, state: "Writing", line: "Writing the fix in cart.ts", dur: 2.8 },
    { phase: 3, state: "Done", line: "Opened pull request #482", end: "done" },
  ];
  const PHASES = ["Think", "Use tools", "Write"];
  const fmt = (s, whole) => {
    const m = Math.floor(s / 60), r = s - m * 60;
    return m + ":" + (whole ? String(Math.floor(r)).padStart(2, "0") : r.toFixed(1).padStart(4, "0"));
  };

  FlatPlayer.register({
    slug: "agent-status",
    title: "Agent Status",
    tagline: "An agent's run: what it is doing, how long, and what it needs from you.",
    css: `
.fs-agent-status .as { width: min(100%, 440px); font-family: var(--font) }
.fs-agent-status .as-card { background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); padding: 16px }
.fs-agent-status .as-task { margin: 0; font-size: 13px; line-height: 20px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-status .as-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-top: 4px }
.fs-agent-status .as-state { margin: 0; font-size: 18px; font-weight: 500; line-height: 24px; letter-spacing: -0.015em; color: var(--fg); white-space: nowrap }
.fs-agent-status .as-state[data-end="done"] { color: var(--success) }
.fs-agent-status .as-clock { font-size: 14px; line-height: 24px; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-agent-status .as-line { margin: 2px 0 0; font-size: 13px; line-height: 20px; color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-status .as-phases { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 16px }
.fs-agent-status .as-slot { position: relative; height: 8px; border-radius: var(--r-control); background: var(--slot); box-shadow: var(--slot-shade); overflow: hidden }
.fs-agent-status .as-fill { position: absolute; inset: 0; border-radius: var(--r-control); background: var(--slot-fill); box-shadow: var(--slot-fill-shade); transform: translateX(-100%); will-change: transform }
.fs-agent-status .as-ph b { display: block; margin-top: 6px; font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg-muted); white-space: nowrap }
.fs-agent-status .as-ph[data-at] b { color: var(--fg) }
.fs-agent-status .as-ask { margin-top: 16px; display: grid; gap: 8px }
.fs-agent-status .as-ask[hidden] { display: none }
.fs-agent-status .as-code { display: block; padding: 8px 12px; border-radius: var(--r-control); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control);
  font: 400 13px/20px var(--mono); color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-status .as-acts { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; min-height: 32px }
.fs-agent-status .as-btn { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border-radius: var(--r-control); cursor: pointer;
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font); white-space: nowrap; -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-status .as-btn:hover { background: var(--surface-2) }
.fs-agent-status .as-btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-status .as-btn:active, .fs-agent-status .as-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-status .as-btn[data-tone="danger"] { color: var(--danger) }
.fs-agent-status .as-btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
.fs-agent-status .as-btn[data-tone="accent"]:hover { background: var(--accent-hover) }
.fs-agent-status.is-tile .as { width: min(100%, 300px) }
.fs-agent-status.is-tile .as-card { padding: 14px }
.fs-agent-status.is-tile .as-acts { margin-top: 12px }
.fs-agent-status.is-tile .as-ask, .fs-agent-status.is-tile .as-phases { margin-top: 12px }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced();
      host.innerHTML = `
<div class="as">
  <div class="as-card" role="group" aria-label="Fix the flaky checkout test">
    <p class="as-task">Fix the flaky checkout test · Harbor</p>
    <div class="as-head"><p class="as-state"></p><span class="as-clock" aria-hidden="true"></span></div>
    <p class="as-line"></p>
    <div class="as-phases">${PHASES.map((p) => `<div class="as-ph"><div class="as-slot" aria-hidden="true"><span class="as-fill"></span></div><b>${p}</b></div>`).join("")}</div>
    <div class="as-ask" hidden><code class="as-code">npm test -- checkout</code></div>
    <div class="as-acts"></div>
  </div>
  <p class="sr-only" aria-live="polite"></p>
</div>`;
      const $ = (s) => host.querySelector(s);
      const uid = "as-" + Math.random().toString(36).slice(2, 7), codeId = uid + "-code";
      $(".as-line").id = uid + "-line"; $(".as-code").id = codeId;
      const stateEl = $(".as-state"), clock = $(".as-clock"), lineEl = $(".as-line"), ask = $(".as-ask"), acts = $(".as-acts"), live = $("[aria-live]");
      const phs = [...host.querySelectorAll(".as-ph")];
      const fills = [...host.querySelectorAll(".as-fill")].map((el) => {
        const s = ctx.spring(0, (p) => { el.style.transform = `translateX(${((p - 1) * 100).toFixed(3)}%)`; }, { duration: 0.2, bounce: 0 });
        s.jump(0); return s;
      });
      let step = 0, inStep = 0, live_s = 0, ended = null, selfRun = true, nextChunk = 0, stepStart = [];

      /* Each phase's share of the run, so a slot is full when its phase is passed. */
      const phaseDur = [0, 1, 2].map((p) => STEPS.filter((s) => s.phase === p && s.dur).reduce((a, s) => a + s.dur, 0));
      const doneIn = (p) => STEPS.slice(0, step).filter((s) => s.phase === p && s.dur).reduce((a, s) => a + s.dur, 0);

      function button(label, tone, fn) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "as-btn"; b.textContent = label;
        if (tone) b.dataset.tone = tone;
        b.addEventListener("click", fn, { signal: S });
        return b;
      }
      function render(say) {
        const s = STEPS[step];
        const state = ended === "stopped" ? "Stopped" : s.state;
        stateEl.textContent = state;
        if (ended === "done") stateEl.dataset.end = "done"; else delete stateEl.dataset.end;
        lineEl.textContent = ended === "stopped" ? stoppedLine : s.line;
        ask.hidden = !(s.wait && !ended);
        phs.forEach((el, i) => { if (!ended && i === s.phase) el.dataset.at = ""; else delete el.dataset.at; });
        const had = acts.contains(document.activeElement);
        acts.textContent = "";
        if (ended) acts.append(button("Run again", null, () => restart()));
        else if (s.wait) {
          const deny = button("Deny", null, () => stop("You denied the checkout tests"));
          const allow = button("Allow", "accent", () => advance());
          allow.setAttribute("aria-describedby", lineEl.id + " " + codeId);
          acts.append(deny, allow);
        } else acts.append(button("Stop", "danger", () => stop("Stopped while " + s.state.toLowerCase())));
        if (had) acts.lastElementChild.focus();
        if (say) live.textContent = state + ": " + lineEl.textContent;
      }
      let stoppedLine = "";
      function advance() {
        if (ended) return;
        step = Math.min(STEPS.length - 1, step + 1); inStep = 0;
        const s = STEPS[step];
        for (let p = 0; p < 3; p++) if (p < s.phase) fills[p].set(1);
        if (s.end) { ended = s.end; }
        render(true);
      }
      function stop(why) { ended = "stopped"; stoppedLine = why; render(true); }
      function restart() {
        step = 0; inStep = 0; live_s = 0; ended = null; stoppedLine = "";
        fills.forEach((f) => f.set(0));
        render(true); tickClock(true);
      }
      function tickClock(force) {
        const txt = fmt(live_s, reduced);
        if (force || clock.textContent !== txt) clock.textContent = txt;
      }

      /* The run: time passes only while it is live, and a slot moves only when a chunk of tokens lands. */
      ctx.loop((dt) => {
        const s = STEPS[step];
        if (ended || s.wait) return;
        live_s += dt; inStep += dt; tickClock();
        if (inStep >= nextChunk) {
          nextChunk = inStep + 0.08 + Math.random() * 0.22 + (Math.random() < 0.08 ? 0.5 : 0);
          const p = s.phase, share = (doneIn(p) + Math.min(inStep, s.dur)) / phaseDur[p];
          fills[p].set(Math.min(1, share));
        }
        if (inStep >= s.dur) { nextChunk = 0; advance(); }
      });

      /* The ghost: it allows the tool call after a beat, and runs again after Done. The first hand ends it. */
      ctx.every(400, () => {
        if (!selfRun) return;
        const s = STEPS[step];
        if (!ended && s.wait) {
          inStep += 0.4;
          if (inStep >= 1.6) {
            const allow = acts.lastElementChild;
            if (allow) { allow.classList.add("is-down"); ctx.after(140, () => { allow.classList.remove("is-down"); if (selfRun) advance(); }); }
            inStep = -10;
          }
        } else if (ended) { inStep += 0.4; if (inStep >= 3) restart(); }
      });
      ctx.onHand(() => { selfRun = false; });

      if (reduced) { live_s = 3.4; step = 2; fills[0].jump(1); render(false); }
      else render(false);
      tickClock(true);

      if (!reduced && host.animate) {
        [$(".as-task"), $(".as-head"), lineEl, $(".as-phases"), acts].forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
            { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));
      }
      return { destroy() { fills.forEach((f) => f.stop()); } };
    },
  });
})();
