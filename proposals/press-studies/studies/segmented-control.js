/* Segmented Control, after litterthanlit/components, redesigned in Press: a project's environment picker. The three
   environments sit in a tray, and the chosen one is a raised block set 2px into it, its corners the tray's less the
   inset. Picking another moves the block across the tray on the responsive spring, no bounce; a hand can also take the block
   and drag it, 1:1, and let go to land on the nearer environment. The variables of that environment are listed under
   it, the values arriving where they stand. One tab stop, arrows, Home and End; a polite line says what changed. */
(function () {
  const S = ".fs-segmented-control";
  const ENVS = [
    { id: "production", label: "Production", vars: [["DATABASE_URL", "postgres://db.internal:5432/web"], ["STRIPE_KEY", null], ["LOG_LEVEL", "warn"]] },
    { id: "preview", label: "Preview", vars: [["DATABASE_URL", "postgres://preview.internal:5432/web"], ["STRIPE_KEY", null], ["LOG_LEVEL", "info"]] },
    { id: "development", label: "Development", vars: [["DATABASE_URL", "postgres://localhost:5432/web"], ["STRIPE_KEY", null], ["LOG_LEVEL", "debug"]] },
  ];
  const SLOP = 4;
  let uid = 0;

  FlatPlayer.register({
    slug: "segmented-control",
    title: "Segmented Control",
    tagline: "Pick an environment: the block crosses its tray, or drag it.",
    css: `
${S} .sc { width: min(100%, 440px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 16px 20px 8px; display: grid; gap: 12px; text-align: left }
${S} .sc > * { min-width: 0 }
${S} .sc-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px }
${S} .sc-head b { font-weight: 500 }
${S} .sc-head span { color: var(--fg-muted); font-size: 13px }
${S} .sc-tray { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); height: 32px; padding: 2px; border-radius: var(--r-control);
  background: var(--tray); box-shadow: var(--tray-shade); touch-action: pan-y; -webkit-user-select: none; user-select: none }
${S} .sc-block { position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / 3); border-radius: calc(var(--r-control) - 2px);
  pointer-events: none; will-change: transform }
${S} .sc-block > i { display: block; height: 100%; border-radius: inherit; background: var(--block); box-shadow: var(--highlight), var(--block-lift);
  transition: transform var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
${S} .sc-tray.is-held .sc-block > i { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
${S} .sc-opt { position: relative; min-width: 0; padding: 0 8px; border: 0; border-radius: calc(var(--r-control) - 2px); background: transparent;
  color: var(--fg-muted); font: 500 12px/1 var(--font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer;
  -webkit-tap-highlight-color: transparent; transition: color var(--dur-instant) var(--ease-out) }
${S} .sc-opt:hover, ${S} .sc-opt[aria-checked="true"] { color: var(--fg) }
${S} .sc-opt[aria-checked="true"] { cursor: grab }
${S} .sc-tray.is-dragging .sc-opt { cursor: grabbing }
${S} .sc-opt:focus-visible { outline-offset: 0 }
${S} .sc-list { margin: 0; padding: 0; list-style: none }
${S} .sc-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 36px; padding: 6px 0 }
${S} .sc-row + .sc-row { border-top: 1px solid var(--line) }
${S} .sc-row code { font: 400 12px/18px var(--mono); flex: none }
${S} .sc-val { min-width: 0; color: var(--fg-muted); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right }
${S} .sc-val code { color: var(--fg-muted) }
@container (max-width: 360px) {
  ${S} .sc { padding: 14px 16px 4px; gap: 10px }
  ${S} .sc-row { min-height: 34px; padding: 4px 0 }
}
`,
    mount(host, ctx) {
      const id = "sc" + ++uid;
      host.innerHTML = `
<div class="sc">
  <div class="sc-head" data-settle><b id="${id}-t">Environment variables</b><span>web</span></div>
  <div class="sc-tray" role="radiogroup" aria-labelledby="${id}-t" data-settle>
    <span class="sc-block" aria-hidden="true"><i></i></span>
    ${ENVS.map((e) => `<button type="button" class="sc-opt" role="radio" data-id="${e.id}">${e.label}</button>`).join("")}
  </div>
  <ul class="sc-list" data-settle></ul>
  <p class="sr-only" aria-live="polite"></p>
</div>`;
      const tray = host.querySelector(".sc-tray"), block = host.querySelector(".sc-block"), list = host.querySelector(".sc-list");
      const live = host.querySelector("[aria-live]"), opts = [...host.querySelectorAll(".sc-opt")];

      const step = () => (tray.clientWidth - 4) / ENVS.length;
      const x = ctx.spring(0, (v) => (block.style.transform = "translateX(" + v.toFixed(2) + "px)"), { duration: 0.2, bounce: 0 });

      let at = 0;
      function paintList(animate) {
        const env = ENVS[at];
        list.innerHTML = env.vars.map(([k, v]) =>
          `<li class="sc-row"><code>${k}</code><span class="sc-val">${v === null ? "Encrypted" : "<code>" + v + "</code>"}</span></li>`).join("");
        if (animate && !ctx.reduced()) list.querySelectorAll(".sc-val").forEach((el) =>
          el.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)" }));
      }
      function select(i, opts2) {
        const o = opts2 || {};
        const changed = i !== at;
        at = i;
        opts.forEach((b, j) => { b.setAttribute("aria-checked", String(j === i)); b.tabIndex = ctx.tile ? -1 : j === i ? 0 : -1; });
        if (o.jump || ctx.reduced()) x.jump(i * step()); else x.set(i * step());
        if (changed) { paintList(!o.jump); live.textContent = ENVS[i].label + ", " + ENVS[i].vars.length + " variables"; }
        if (o.focus) opts[i].focus();
      }

      /* A hand on the chosen block: it sinks, and past a few px it follows the hand 1:1 and lands on the nearer bay. */
      let hand = null, swallow = false;
      tray.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const seg = e.target.closest(".sc-opt");
        if (!seg || opts.indexOf(seg) !== at) return;
        hand = { id: e.pointerId, x0: e.clientX, from: at * step(), moved: false };
        tray.classList.add("is-held");
      }, { signal: ctx.signal });
      tray.addEventListener("pointermove", (e) => {
        if (!hand || hand.id !== e.pointerId) return;
        const dx = e.clientX - hand.x0;
        if (!hand.moved) {
          if (Math.abs(dx) < SLOP) return;
          hand.moved = true; tray.classList.add("is-dragging");
          try { tray.setPointerCapture(e.pointerId); } catch (err) {}
        }
        const max = (ENVS.length - 1) * step();
        x.jump(Math.max(0, Math.min(max, hand.from + dx)));
      }, { signal: ctx.signal });
      const letGo = (e) => {
        if (!hand || hand.id !== e.pointerId) return;
        const moved = hand.moved;
        hand = null;
        tray.classList.remove("is-held", "is-dragging");
        if (moved) { swallow = true; select(Math.round(x.value() / step())); ctx.after(0, () => (swallow = false)); }
      };
      tray.addEventListener("pointerup", letGo, { signal: ctx.signal });
      tray.addEventListener("pointercancel", letGo, { signal: ctx.signal });

      opts.forEach((b, i) => b.addEventListener("click", () => { if (!swallow) select(i); }, { signal: ctx.signal }));
      tray.addEventListener("keydown", (e) => {
        const n = ENVS.length;
        const next = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: n - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        select((next + n) % n, { focus: true });
      }, { signal: ctx.signal });

      /* The control resizing (fonts, a phone turning) moves the block at once, never on a spring. */
      let lastW = tray.clientWidth;
      const ro = new ResizeObserver(() => { if (tray.clientWidth === lastW) return; lastW = tray.clientWidth; x.jump(at * step()); });
      ro.observe(tray);

      at = -1; select(0, { jump: true });
      if (!ctx.reduced()) host.querySelectorAll("[data-settle]").forEach((el, i) =>
        el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
          { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));

      // A ghost picks the environments in turn, a beat apart, until a hand arrives.
      let ghost = !ctx.reduced(), k = 0;
      const order = [1, 2, 0];
      const tick = ctx.every(2200, () => { if (ghost) select(order[k++ % order.length]); });
      ctx.onHand(() => { ghost = false; clearInterval(tick); });

      return { destroy() { ro.disconnect(); x.stop(); } };
    },
  });
})();
