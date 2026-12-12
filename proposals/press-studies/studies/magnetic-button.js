/* Magnetic Button, after litterthanlit/components, redesigned in Press: an agent's deploy request, waiting on you.
   Approve is the one accent fill, and it has a little gravity, with weight: as a pointer comes near, the block leans
   toward it, at most 4px, its words a little further, and it settles back on the responsive spring with no bounce
   when the pointer goes. Heavy things do not wobble. Reject is a plain block that stays where it is. Pressed, each
   sinks under the hand. A decision is a word in the header, and Undo takes it back. A ghost pointer plays the
   request until a hand arrives. Under reduced motion nothing leans and nothing plays. */
(function () {
  const S = ".fs-magnetic-button";
  const REACH = 72, PULL = 0.14, MAX_X = 4, MAX_Y = 2; // px around the button that pull it; how far it may lean

  FlatPlayer.register({
    slug: "magnetic-button",
    title: "Magnetic Button",
    tagline: "Approve leans toward the hand, and settles with weight.",
    css: `
${S} .mb { position: relative; width: min(100%, 420px); background: var(--surface-1); border-radius: var(--r-surface);
  box-shadow: var(--highlight), 0 0 0 1px var(--line); padding: 16px 20px 20px; display: grid; gap: 4px; text-align: left; overflow: hidden }
${S} .mb-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px }
${S} .mb-head b { font-weight: 500 }
${S} .mb-state { color: var(--fg-muted); font-size: 13px; font-weight: 500 }
${S} .mb-state[data-s="approved"] { color: var(--success) }
${S} .mb-ask { margin: 0 }
${S} .mb-agent { color: var(--data-violet-text); font-weight: 500 }
${S} .mb-ask b { font-weight: 500 }
${S} .mb-meta { margin: 0; color: var(--fg-muted); font-size: 13px }
${S} .mb-act { display: flex; justify-content: flex-end; align-items: center; gap: 8px; min-height: 44px; margin-top: 12px }
${S} .mb-btn { position: relative; height: 32px; padding: 0 16px; border: 0; border-radius: var(--r-control); font: 500 13px/1 var(--font);
  white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation }
${S} .mb-btn > span { display: block; transition: transform var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out),
  background-color var(--dur-instant) var(--ease-out) }
${S} .mb-reject { padding: 0; background: transparent }
${S} .mb-reject > span { height: 32px; line-height: 32px; padding: 0 16px; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift) }
${S} .mb-reject:hover > span { background: color-mix(in oklab, var(--block), var(--fg) 4%) }
${S} .mb-reject:active > span { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
${S} .mb-approve { padding: 0; background: transparent; will-change: transform }
${S} .mb-approve > span { height: 32px; padding: 0 16px; border-radius: var(--r-control); background: var(--accent); color: var(--accent-fg);
  box-shadow: inset 0 1px 0 color-mix(in oklab, white 22%, transparent), 0 0 0 1px color-mix(in oklab, var(--accent) 55%, transparent),
    0 0 24px color-mix(in oklab, var(--accent) var(--glow-strength), transparent) }
${S} .mb-approve:hover > span { background: var(--accent-hover) }
${S} .mb-approve:active > span, ${S} .mb-approve.is-down > span { transform: scale(var(--press-scale)) }
${S} .mb-approve em { display: block; font-style: normal; line-height: 32px; will-change: transform }
${S} .mb-done { display: none; align-items: center; gap: 12px; color: var(--fg-muted); font-size: 13px }
${S} .mb.is-decided .mb-btn { display: none }
${S} .mb.is-decided .mb-done { display: flex }
${S} .mb-undo { height: 32px; padding: 0 4px; border: 0; background: transparent; color: var(--accent-text); font: 500 13px/1 var(--font); cursor: pointer }
${S} .mb-undo:hover { text-decoration: underline; text-underline-offset: 3px }
${S} .mb-ghost { position: absolute; left: 0; top: 0; width: 14px; height: 18px; pointer-events: none; opacity: 0; z-index: 2;
  transition: opacity var(--dur-exit-responsive) var(--ease-out) }
${S} .mb-ghost path { fill: var(--fg); stroke: var(--surface-1); stroke-width: 1.25; stroke-linejoin: round }
@container (max-width: 360px) {
  ${S} .mb { padding: 14px 16px 16px }
  ${S} .mb-act { margin-top: 8px }
}
`,
    mount(host, ctx) {
      host.innerHTML = `
<div class="mb">
  <div class="mb-head" data-settle><b>Deploy request</b><span class="mb-state" data-s="waiting">Waiting</span></div>
  <p class="mb-ask" data-settle><span class="mb-agent">Coder</span> wants to deploy <b>web</b> to production.</p>
  <p class="mb-meta" data-settle>3 files changed · Checks passed</p>
  <div class="mb-act" data-settle>
    <button type="button" class="mb-btn mb-reject"><span>Reject</span></button>
    <button type="button" class="mb-btn mb-approve"><span><em>Approve</em></span></button>
    <p class="mb-done"><span class="mb-said"></span><button type="button" class="mb-undo">Undo</button></p>
  </div>
  <svg class="mb-ghost" viewBox="0 0 14 18" aria-hidden="true"><path d="M1.5 1.5v13l3.4-3.1 2.3 5 2.2-1-2.3-4.9h4.6z"/></svg>
  <p class="sr-only" aria-live="polite"></p>
</div>`;
      const $ = (s) => host.querySelector(s);
      const card = $(".mb"), approve = $(".mb-approve"), reject = $(".mb-reject"), words = $(".mb-approve em");
      const state = $(".mb-state"), said = $(".mb-said"), undo = $(".mb-undo"), live = $("[aria-live]"), ghostEl = $(".mb-ghost");
      if (ctx.tile) host.querySelectorAll("button").forEach((b) => (b.tabIndex = -1));

      /* The lean: the button and its words on one responsive spring each axis, no bounce. */
      let px = 0, py = 0;
      const paint = () => {
        approve.style.transform = "translate(" + px.toFixed(2) + "px, " + py.toFixed(2) + "px)";
        words.style.transform = "translate(" + (px * 0.5).toFixed(2) + "px, " + (py * 0.5).toFixed(2) + "px)";
      };
      const LEAN = { duration: 0.2, bounce: 0 };
      const sx = ctx.spring(0, (v) => { px = v; paint(); }, LEAN), sy = ctx.spring(0, (v) => { py = v; paint(); }, LEAN);
      function lean(cx, cy) {
        if (ctx.reduced() || card.classList.contains("is-decided")) return;
        const r = approve.getBoundingClientRect();
        const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
        const out = Math.max(Math.abs(dx) - r.width / 2, Math.abs(dy) - r.height / 2, 0);
        if (out > REACH) { sx.set(0); sy.set(0); return; }
        const near = 1 - out / REACH; // stronger the closer it comes
        sx.set(Math.max(-MAX_X, Math.min(MAX_X, dx * PULL * near)));
        sy.set(Math.max(-MAX_Y, Math.min(MAX_Y, dy * PULL * near)));
      }
      const rest = () => { sx.set(0); sy.set(0); };

      function decide(how, by) {
        card.classList.add("is-decided");
        sx.jump(0); sy.jump(0);
        state.dataset.s = how;
        state.textContent = how === "approved" ? "Approved" : "Rejected";
        said.textContent = how === "approved" ? "Deploying web to production." : "Coder will not deploy.";
        live.textContent = how === "approved" ? "Approved. Deploying web to production." : "Rejected.";
        if (by === "hand" && !ctx.tile) undo.focus();
      }
      function reopen(by) {
        card.classList.remove("is-decided");
        state.dataset.s = "waiting"; state.textContent = "Waiting";
        live.textContent = "Waiting for your decision.";
        if (by === "hand" && !ctx.tile) approve.focus();
      }

      let ghost = !ctx.reduced();
      const stopGhost = () => { ghost = false; ghostEl.style.opacity = "0"; approve.classList.remove("is-down"); };
      card.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch" || ctx.tile) return;
        if (ghost) stopGhost(); // a real pointer is a hand: the ghost lets go for good
        lean(e.clientX, e.clientY);
      }, { signal: ctx.signal });
      card.addEventListener("pointerleave", () => { if (!ghost) rest(); }, { signal: ctx.signal });
      approve.addEventListener("click", () => decide("approved", "hand"), { signal: ctx.signal });
      reject.addEventListener("click", () => decide("rejected", "hand"), { signal: ctx.signal });
      undo.addEventListener("click", () => reopen("hand"), { signal: ctx.signal });

      if (!ctx.reduced()) host.querySelectorAll("[data-settle]").forEach((el, i) =>
        el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
          { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));

      /* The ghost: a pointer drifts in from the left, circles Approve, presses it, then takes it back with Undo. */
      if (ghost) {
        const cycle = 7.2; let t = 0;
        let lx = 0, ly = 0, from = null;
        const place = (gx, gy) => {
          lx = gx; ly = gy;
          ghostEl.style.transform = "translate(" + gx.toFixed(1) + "px, " + gy.toFixed(1) + "px)";
          const c = card.getBoundingClientRect();
          lean(c.left + gx, c.top + gy);
        };
        let pressed = false, undone = false;
        ctx.loop((dt) => {
          if (!ghost) return false;
          t = (t + dt) % cycle;
          const c = card.getBoundingClientRect(), r = approve.getBoundingClientRect(), u = undo.getBoundingClientRect();
          const ax = r.left - c.left + r.width / 2, ay = r.top - c.top + r.height / 2;
          const sx0 = c.width * 0.28, sy0 = c.height - 18;
          const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
          if (t < 0.3) { ghostEl.style.opacity = "0"; pressed = undone = false; }
          else ghostEl.style.opacity = "1";
          if (t < 2.4) { // drift toward it and round it
            const k = ease((t - 0.3) / 1.4);
            const wob = Math.max(0, t - 1.2);
            place(sx0 + (ax - 10 - sx0) * k + Math.sin(wob * 4) * 14 * Math.min(1, wob), sy0 + (ay - 20 - sy0) * k + Math.cos(wob * 4) * 6 * Math.min(1, wob));
          } else if (t < 3.0) { // onto it, and press
            place(ax - 4, ay - 4);
            if (t > 2.7 && !pressed) { pressed = true; approve.classList.add("is-down"); ctx.after(140, () => { approve.classList.remove("is-down"); if (ghost) decide("approved", "ghost"); }); }
          } else if (t < 5.2) { // over to Undo
            const k = ease((t - 4.2) / 0.6);
            const ux = u.width ? u.left - c.left + u.width / 2 : ax, uy = u.height ? u.top - c.top + u.height / 2 : ay;
            lx = ax - 4 + (ux - ax) * k; ly = ay - 4 + (uy - ay + 4) * k;
            ghostEl.style.transform = "translate(" + lx.toFixed(1) + "px, " + ly.toFixed(1) + "px)";
            from = null;
            if (t > 5.0 && !undone) { undone = true; reopen("ghost"); }
          } else { // and away
            if (!from) from = [lx, ly];
            const k = ease((t - 5.4) / 1.2);
            ghostEl.style.opacity = t > 6.6 ? "0" : "1";
            place(from[0] + (c.width - 24 - from[0]) * k, from[1] + (c.height - 20 - from[1]) * k * 0.4);
          }
        });
      }
      ctx.onHand(() => { stopGhost(); rest(); });

      return { destroy() { sx.stop(); sy.stop(); } };
    },
  });
})();
