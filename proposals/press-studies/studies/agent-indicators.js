/* Agent Indicators, after litterthanlit/components, redesigned in Press.
   What an agent in a workspace is doing, as one card: the agent and its project, the phase as the title word
   (Thinking, Searching, Reading, Reasoning, Running, Writing), what it is working on, and a slot under them that
   fills its own way for each phase. Work fills, so it sits in a slot (material.md): thinking sways a short fill
   across it, searching seeks a narrow one from place to place on the responsive spring, reading takes the fill in
   bursts, reasoning weighs two fills toward each other, running latches the slot's steps one by one, writing lays the
   fill down steadily. Only transforms and opacity move. Open, the six phases sit in a tray to pick from, the chosen
   one raised out of it. Removed: the seven segments, the tuner, the VU ballistics, the dot matrix, the step lights
   and the reels; one frame loop draws the one slot. */
(function () {
  const PHASES = [
    { id: "thinking", word: "Thinking", line: "Planning the release notes" },
    { id: "searching", word: "Searching", line: "Merged pull requests since 2.3" },
    { id: "reading", word: "Reading", line: "14 pull requests" },
    { id: "reasoning", word: "Reasoning", line: "What to lead with" },
    { id: "running", word: "Running", line: "The changelog check" },
    { id: "writing", word: "Writing", line: "The draft, section 2 of 4" },
  ];
  const CELLS = 8;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x, 0, 1));

  FlatPlayer.register({
    slug: "agent-indicators",
    title: "Agent Indicators",
    tagline: "What an agent is doing, said in a word and filled in a slot.",
    css: `
.fs-agent-indicators .ai { width: min(100%, 420px); display: grid; gap: 16px; font-family: var(--font); user-select: none; -webkit-user-select: none }
.fs-agent-indicators .ai-card { background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); padding: 16px }
.fs-agent-indicators .ai-who { display: flex; align-items: center; gap: 8px; min-width: 0 }
.fs-agent-indicators .ai-av { flex: none; width: 24px; height: 24px; border-radius: var(--r-pill); display: grid; place-items: center;
  background: color-mix(in oklab, var(--data-violet) var(--tint-strength), var(--surface-1)); color: var(--data-violet-text); font-size: 12px; font-weight: 600 }
.fs-agent-indicators .ai-name { font-size: 13px; font-weight: 500; color: var(--fg); white-space: nowrap }
.fs-agent-indicators .ai-proj { font-size: 13px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0 }
.fs-agent-indicators .ai-word { margin: 16px 0 0; font-size: 18px; font-weight: 500; line-height: 24px; letter-spacing: -0.015em; color: var(--fg) }
.fs-agent-indicators .ai-line { margin: 2px 0 0; font-size: 13px; line-height: 20px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-indicators .ai-slot { position: relative; margin-top: 16px; height: 12px; border-radius: var(--r-control); background: var(--slot); box-shadow: var(--slot-shade); overflow: hidden }
.fs-agent-indicators .ai-slot > * { position: absolute; top: 0; bottom: 0; left: 0; border-radius: var(--r-control); background: var(--slot-fill); box-shadow: var(--slot-fill-shade); will-change: transform; opacity: 0 }
.fs-agent-indicators .ai-fill { width: 100% }
.fs-agent-indicators .ai-cells { width: 100%; display: grid; grid-template-columns: repeat(${CELLS}, 1fr); gap: 2px; background: none; box-shadow: none; padding: 0 }
.fs-agent-indicators .ai-cells i { border-radius: var(--r-control); background: var(--slot-fill); box-shadow: var(--slot-fill-shade); opacity: 0; transition: opacity var(--dur-instant) var(--ease-out) }
.fs-agent-indicators .ai-cells i.on { opacity: 1 }
.fs-agent-indicators .ai-pick { margin: 0; padding: 0; border: 0; min-width: 0 }
.fs-agent-indicators .ai-legend { padding: 0; margin: 0 0 8px; font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg-muted) }
.fs-agent-indicators .ai-tray { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); padding: 2px; border-radius: var(--r-control); background: var(--tray); box-shadow: var(--tray-shade) }
.fs-agent-indicators .ai-tray:has(input:focus-visible) { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-indicators .ai-block { position: absolute; top: 2px; left: 2px; width: calc((100% - 4px) / 3); height: calc((100% - 4px) / 2); border-radius: calc(var(--r-control) - 2px);
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); will-change: transform }
.fs-agent-indicators .ai-tray:active .ai-block { box-shadow: var(--highlight), var(--block-press) }
.fs-agent-indicators .ai-key { position: relative; display: grid; place-items: center; height: 36px; padding: 0 6px; cursor: pointer; font-size: 13px; font-weight: 500; color: var(--fg-muted);
  transition: color var(--dur-instant) var(--ease-out); -webkit-tap-highlight-color: transparent; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0 }
.fs-agent-indicators .ai-key:has(input:checked) { color: var(--fg) }
.fs-agent-indicators .ai-key input { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; pointer-events: none }
.fs-agent-indicators.is-tile .ai { width: min(100%, 290px) }
.fs-agent-indicators.is-tile .ai-pick { display: none }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced();
      const name = "ai-" + Math.random().toString(36).slice(2, 7);
      host.innerHTML = `
<div class="ai">
  <div class="ai-card">
    <div class="ai-who"><span class="ai-av" aria-hidden="true">S</span><span class="ai-name">Scribe</span><span class="ai-proj">in Harbor</span></div>
    <p class="ai-word"></p>
    <p class="ai-line"></p>
    <div class="ai-slot" role="progressbar">
      <span class="ai-fill"></span><span class="ai-a"></span><span class="ai-b"></span>
      <span class="ai-cells">${"<i></i>".repeat(CELLS)}</span>
    </div>
  </div>
  <fieldset class="ai-pick">
    <legend class="ai-legend">Phase</legend>
    <div class="ai-tray"><span class="ai-block" aria-hidden="true"></span>
      ${PHASES.map((p, i) => `<label class="ai-key"><input type="radio" name="${name}" value="${i}"${i === 0 ? " checked" : ""}>${p.word}</label>`).join("")}
    </div>
  </fieldset>
  <p class="sr-only" aria-live="polite"></p>
</div>`;
      const $ = (s) => host.querySelector(s);
      const word = $(".ai-word"), line = $(".ai-line"), slot = $(".ai-slot"), live = $("[aria-live]");
      const fill = $(".ai-fill"), a = $(".ai-a"), b = $(".ai-b"), cellsBox = $(".ai-cells"), cells = [...host.querySelectorAll(".ai-cells i")];
      const block = $(".ai-block"), inputs = [...host.querySelectorAll("input")];
      let cur = 0, t = 0, selfRun = true;
      const st = { seek: null, seekTo: 0.4, nextSeek: 0, read: null, readTo: 0, nextRead: 0, readDone: 0 };

      const bx = ctx.spring(0, (x) => { block.style.setProperty("--x", x); place(); }, { duration: 0.2, bounce: 0 });
      const by = ctx.spring(0, (y) => { block.style.setProperty("--y", y); place(); }, { duration: 0.2, bounce: 0 });
      function place() { block.style.transform = `translate(${(bx.value() * 100).toFixed(3)}%, ${(by.value() * 100).toFixed(3)}%)`; }

      const W = () => slot.clientWidth || 1;
      const show = (els) => [fill, a, b, cellsBox].forEach((el) => { el.style.opacity = els.includes(el) ? 1 : 0; });
      const at = (el, frac) => { el.style.transform = `translateX(${(frac * W()).toFixed(2)}px)`; };

      function setup() {
        const id = PHASES[cur].id;
        cells.forEach((c) => c.classList.remove("on"));
        if (id === "thinking") { a.style.width = "28%"; show([a]); }
        if (id === "searching") { a.style.width = "14%"; show([a]); st.nextSeek = t; }
        if (id === "reading") { show([fill]); st.read.jump(0); st.readTo = 0; st.nextRead = t + 0.3; }
        if (id === "reasoning") { a.style.width = "22%"; b.style.width = "22%"; show([a, b]); }
        if (id === "running") { show([cellsBox]); }
        if (id === "writing") { show([fill]); }
        frame();
      }
      st.seek = ctx.spring(0.4, (x) => { if (PHASES[cur].id === "searching") at(a, x * 0.86); }, { duration: 0.35, bounce: 0 });
      st.read = ctx.spring(0, (p) => { if (PHASES[cur].id === "reading") at(fill, p - 1); }, { duration: 0.2, bounce: 0 });

      /* One frame: each phase is a function of time. Under reduced motion it is drawn once, at a telling moment. */
      function frame() {
        const id = PHASES[cur].id;
        if (id === "thinking") at(a, ease((Math.sin(t * 1.6) + 1) / 2) * 0.72);
        if (id === "searching") {
          if (reduced) { at(a, 0.4 * 0.86); return; }
          if (t >= st.nextSeek) { let n; do { n = Math.random(); } while (Math.abs(n - st.seek.target()) < 0.25); st.seek.set(n); st.nextSeek = t + 0.55 + Math.random() * 0.5; }
        }
        if (id === "reading") {
          if (reduced) { at(fill, 0.6 - 1); return; }
          if (t >= st.nextRead) {
            if (st.readTo >= 1) { st.read.jump(0); st.readTo = 0; st.nextRead = t + 0.5; }
            else { st.readTo = Math.min(1, st.readTo + 0.08 + Math.random() * 0.14); st.read.set(st.readTo); st.nextRead = t + (st.readTo >= 1 ? 0.9 : 0.35 + Math.random() * 0.35); }
          }
        }
        if (id === "reasoning") { const d = reduced ? 0.12 : ease((Math.sin(t * 2.1) + 1) / 2) * 0.27; at(a, d); at(b, 1 - 0.22 - d); }
        if (id === "running") { const n = reduced ? 5 : Math.floor((t * 3) % (CELLS + 2)); cells.forEach((c, i) => c.classList.toggle("on", i < n)); }
        if (id === "writing") { const p = reduced ? 0.55 : (t % 4.5) / 4; at(fill, Math.min(1, p) - 1); }
      }

      function choose(i, say) {
        cur = i;
        inputs[i].checked = true;
        bx.set(i % 3); by.set(Math.floor(i / 3));
        const p = PHASES[i];
        word.textContent = p.word; line.textContent = p.line;
        slot.setAttribute("aria-label", "Scribe is " + p.word.toLowerCase());
        if (say) live.textContent = "Scribe is " + p.word.toLowerCase() + ": " + p.line;
        setup();
      }
      inputs.forEach((inp, i) => inp.addEventListener("change", () => { if (inp.checked) choose(i, true); }, { signal: S }));
      const ro = new ResizeObserver(() => frame()); ro.observe(slot); S.addEventListener("abort", () => ro.disconnect());

      choose(0, false);
      bx.jump(0); by.jump(0);
      if (!reduced) {
        ctx.loop((dt) => { t += dt; frame(); });
        ctx.every(3200, () => { if (selfRun) choose((cur + 1) % PHASES.length, false); });
      }
      ctx.onHand(() => { selfRun = false; });

      if (!reduced && host.animate) {
        [$(".ai-who"), word, line, slot, $(".ai-pick")].forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
            { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));
      }
      return { destroy() { bx.stop(); by.stop(); st.seek.stop(); st.read.stop(); } };
    },
  });
})();
