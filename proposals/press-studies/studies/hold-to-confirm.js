/* Hold to Confirm, after litterthanlit/components, redesigned in Press: a deploy to production. A surface says what
   ships (project, branch, commit, its checks and what changes) and the state in a word. The action is a raised block,
   Hold to deploy. Hold it and it sinks under the hand while the accent comes up under its words from the left, so the
   block becomes the view's one accent fill as you hold; let go early and the fill runs back. Full, it deploys: the
   state says Deploying, then Live, and a quiet Roll back sits where the action was. The hold is the original's:
   1200 ms to fill, 220 ms to run back. */
(function () {
  const S = ".fs-hold-to-confirm";
  const DURATION = 1200, REWIND = 220, HOLD_LIT = 400, BUILD = 2200, LIVE = 4200;
  const COMMITS = [
    { project: "web", branch: "main", sha: "4f2a1c9", msg: "Fix focus ring on the nav", checks: 12, files: 3 },
    { project: "api", branch: "main", sha: "b81e03d", msg: "Rate limit the keys endpoint", checks: 18, files: 5 },
    { project: "docs", branch: "main", sha: "09c7f2a", msg: "New page for agent runs", checks: 6, files: 2 },
  ];
  let uid = 0;

  FlatPlayer.register({
    slug: "hold-to-confirm",
    title: "Hold to Confirm",
    tagline: "Hold to deploy to production.",
    css: `
${S} .hc { width: min(100%, 320px); display: grid; gap: 14px; padding: 16px; border-radius: var(--r-surface); background: var(--surface-1);
  box-shadow: var(--highlight), 0 0 0 1px var(--line); -webkit-user-select: none; user-select: none }
${S} .hc-top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px }
${S} .hc-top b { font-size: 14px; font-weight: 500; line-height: 20px; white-space: nowrap }
${S} .hc-state { font-size: 13px; line-height: 18px; color: var(--fg-muted); white-space: nowrap }
${S} .hc-state[data-s="Deploying"], ${S} .hc-state[data-s="Live"] { color: var(--fg) }
${S} .hc-what { display: grid; gap: 2px; min-width: 0; margin-top: -8px }
${S} .hc-what span { font-size: 13px; line-height: 18px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
${S} .hc-what .hc-ref { color: var(--fg) }
${S} .hc-what code { font: 400 12px var(--mono) }
${S} .hc-slot { position: relative; height: 44px }
${S} .hc-btn { position: absolute; inset: 0; padding: 0; border: 0; border-radius: var(--r-control); overflow: hidden; cursor: pointer;
  background: var(--block); color: var(--fg); font-size: 14px; font-weight: 500; box-shadow: var(--highlight), var(--block-lift);
  touch-action: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
${S} .hc-btn[hidden] { display: none }
${S} .hc-btn[data-pressed] { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
${S} .hc-btn > span, ${S} .hc-fill > span { position: absolute; inset: 0; display: grid; place-items: center; white-space: nowrap }
${S} .hc-fill { position: absolute; inset: 0; overflow: hidden; background: var(--accent); color: var(--accent-fg);
  box-shadow: inset 0 1px 0 color-mix(in oklab, white 22%, transparent); transform: translateX(calc((var(--p, 0) - 1) * 100%)) }
${S} .hc-fill > span { transform: translateX(calc((1 - var(--p, 0)) * 100%)) }
${S} .hc-done { position: absolute; inset: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px }
${S} .hc-done[hidden] { display: none }
${S} .hc-done span:focus { outline: none }
${S} .hc-done span { font-size: 14px; line-height: 20px; color: var(--fg-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
${S} .hc-back { flex: none; height: 32px; padding: 0 10px; border: 0; border-radius: var(--r-control); background: transparent; color: var(--fg-muted);
  font-size: 13px; font-weight: 500; cursor: pointer; transition: color var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
${S} .hc-back:hover { color: var(--fg); background: color-mix(in oklab, var(--fg) 6%, transparent) }
${S} .hc-back[hidden] { display: none }
@container (min-width: 520px) { ${S} .hc { width: 400px; padding: 20px; gap: 18px } ${S} .hc-what { margin-top: -10px } }
`,
    mount(host, ctx) {
      const id = "fs-hc-" + ++uid, reduced = ctx.reduced(), sig = { signal: ctx.signal };
      host.innerHTML = `
<div class="hc">
  <div class="hc-top"><b>Deploy to production</b><span class="hc-state"></span></div>
  <div class="hc-what" id="${id}-w"><span class="hc-ref"></span><span class="hc-msg"></span><span class="hc-checks"></span></div>
  <div class="hc-slot">
    <button class="hc-btn" type="button" aria-describedby="${id}-w ${id}-h"><span>Hold to deploy</span><span class="hc-fill" aria-hidden="true"><span>Hold to deploy</span></span></button>
    <div class="hc-done" hidden><span tabindex="-1"></span><button class="hc-back" type="button" hidden>Roll back</button></div>
  </div>
  <span class="sr-only" id="${id}-h">Press and hold for a second to deploy</span>
  <p class="sr-only" role="status" aria-live="polite"></p>
</div>`;
      const $ = (s) => host.querySelector(s);
      const state = $(".hc-state"), what = $(".hc-what"), btn = $(".hc-btn"), done = $(".hc-done"), doneText = done.querySelector("span");
      const back = $(".hc-back"), live = $("[role=status]"), slot = $(".hc-slot");
      let which = 0, phase = "Ready", next = 0;

      function settle(els) {
        if (reduced) return;
        els.forEach((el, i) => {
          el.style.opacity = "0";
          ctx.after(i * 40, () => ctx.spring(-8, (y) => { el.style.transform = `translateY(${y.toFixed(2)}px)`; el.style.opacity = String(Math.min(1, 1 + y / 8)); }, { duration: 0.35, bounce: 0.12 }).set(0));
        });
      }
      function paint() {
        const c = COMMITS[which];
        const ref = $(".hc-ref"); ref.textContent = c.project + " from " + c.branch + " at ";
        const code = document.createElement("code"); code.textContent = c.sha; ref.append(code);
        $(".hc-msg").textContent = c.msg;
        $(".hc-checks").textContent = c.checks + " checks passed · " + c.files + " files changed";
        state.textContent = state.dataset.s = phase === "Ready" ? "Ready to deploy" : phase;
        btn.hidden = phase !== "Ready"; done.hidden = phase === "Ready";
        doneText.textContent = phase === "Deploying" ? "Deploying " + c.sha + "…" : phase === "Live" ? c.project + " is live" : c.project + " rolled back";
        back.hidden = phase !== "Live";
      }
      paint(); settle([$(".hc-top"), what, slot]);

      /* The fill: comes up while held, runs back when let go, stays full a beat once the action has run. */
      let p = 0, holding = false, ghost = false, litUntil = 0, loop = null;
      const draw = () => btn.style.setProperty("--p", p.toFixed(4));
      function frame(dt, now) {
        if (holding) {
          p = Math.min(1, p + (dt * 1000) / DURATION);
          if (p >= 1) { holding = false; litUntil = now + HOLD_LIT; if (!ghost) confirm(); else btn.removeAttribute("data-pressed"); }
        } else if (now >= litUntil) p = Math.max(0, p - (dt * 1000) / REWIND);
        draw();
        if (holding || p > 0) return true;
        loop = null; return false;
      }
      const run = () => { if (!loop) loop = ctx.loop(frame); };
      function press(rehearsal) {
        if (phase !== "Ready" || holding || performance.now() < litUntil) return;
        ghost = !!rehearsal; holding = true; btn.setAttribute("data-pressed", ""); run();
      }
      function release() { if (!holding) return; holding = false; btn.removeAttribute("data-pressed"); run(); }
      function setPhase(ph, say) { phase = ph; paint(); if (say) live.textContent = say; }
      function confirm() {
        const c = COMMITS[which];
        ctx.after(reduced ? 0 : HOLD_LIT, () => {
          btn.removeAttribute("data-pressed"); p = 0; draw();
          const hadFocus = host.contains(document.activeElement);
          setPhase("Deploying", "Deploying " + c.project + " to production"); settle([done]);
          if (hadFocus && !ctx.tile) doneText.focus({ preventScroll: true });
          next = ctx.after(BUILD, () => {
            setPhase("Live", c.project + " is live. Roll back is available.");
            if (hadFocus && !ctx.tile) back.focus({ preventScroll: true });
            next = ctx.after(LIVE, () => { which = (which + 1) % COMMITS.length; const f = host.contains(document.activeElement); setPhase("Ready", ""); settle([what, slot]); if (f) btn.focus({ preventScroll: true }); });
          });
        });
      }
      back.addEventListener("click", () => {
        clearTimeout(next);
        setPhase("Rolled back", COMMITS[which].project + " rolled back to the last deploy");
        next = ctx.after(1800, () => { setPhase("Ready", ""); settle([slot]); btn.focus({ preventScroll: true }); });
      }, sig);

      btn.addEventListener("pointerdown", (e) => { if (e.button === 0) press(false); }, sig);
      for (const t of ["pointerup", "pointerleave", "pointercancel"]) btn.addEventListener(t, release, sig);
      btn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(false); } }, sig);
      btn.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") release(); }, sig);
      btn.addEventListener("contextmenu", (e) => e.preventDefault(), sig);
      btn.addEventListener("click", (e) => e.preventDefault(), sig);

      /* Rehearsal: a beat in, it holds to about six tenths and lets go, again every few seconds until a hand arrives. */
      let handed = false;
      ctx.onHand(() => { handed = true; if (ghost && holding) release(); });
      if (!reduced) {
        const rehearse = () => { if (handed || phase !== "Ready") return; press(true); ctx.after(DURATION * 0.6, () => { if (!handed && ghost) release(); }); };
        ctx.after(900, rehearse);
        ctx.every(3200, rehearse);
      }
    },
  });
})();
