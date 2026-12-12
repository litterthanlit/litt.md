/* Switch, after litterthanlit/components, redesigned in Press: a project's deploy settings. One surface, three rows,
   each a switch as the gallery draws it: a raised block in a sunken tray, the word On or Off set in the tray's floor,
   so travel is what uncovers the state. Automatic deploys is the one main switch, and its block fills with the accent
   when on; the two rows under it depend on it and lie flat, disabled, while it is off. Under a finger the block follows
   one to one, gives a little past either end, and lands by where it is and how fast it was moving when let go, on the
   responsive spring. A press sinks it (0.98) and its cast tightens. The rows settle from above once, as a set. */
(function () {
  const S = ".fs-switch";
  const TRAVEL = 44, SLOP = 4, GIVE = 6, FLICK = 0.3; // px, px, px past an end, px per ms
  const SETTLE = { duration: 529, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)" };
  const ROWS = [
    { key: "auto", label: "Automatic deploys", desc: "Deploy main each time it changes.", main: true, on: true },
    { key: "preview", label: "Preview deploys", desc: "Build every pull request at its own address.", on: true },
    { key: "comment", label: "Comment on pull requests", desc: "Post the preview's link when it is ready.", on: false },
  ];
  /* The ghost: which row flips, and when (ms after the last step). */
  const PLAN = [[1100, "comment"], [1500, "preview"], [1500, "auto"], [1900, "auto"], [1300, "preview"], [1400, "comment"]];
  let uid = 0;

  FlatPlayer.register({
    slug: "switch",
    title: "Switch",
    tagline: "Deploy settings, a block in a tray that you can flick.",
    css: `
${S} .sw { width: min(100%, 460px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 16px 20px 4px }
${S} .sw-title { margin: 0; font: 500 18px/28px var(--font); letter-spacing: -0.015em }
${S} .sw-sub { margin: 0 0 8px; color: var(--fg-muted); font-size: 13px; line-height: 20px }
${S} .sw-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 16px; padding: 14px 0;
  box-shadow: 0 -1px 0 var(--line) }
${S} .sw-label { font-weight: 500; line-height: 22px; transition: color var(--dur-instant) var(--ease-out) }
${S} .sw-desc { grid-column: 1; color: var(--fg-muted); font-size: 13px; line-height: 20px; transition: color var(--dur-instant) var(--ease-out) }
${S} .sw-row.is-off .sw-label, ${S} .sw-row.is-off .sw-desc { color: var(--fg-disabled) }
${S} .sw-tray { grid-column: 2; grid-row: 1 / span 2; position: relative; width: 92px; height: 32px; padding: 2px; border: 0; border-radius: var(--r-control);
  background: var(--tray); box-shadow: var(--tray-shade); overflow: hidden; cursor: pointer; touch-action: pan-y; -webkit-tap-highlight-color: transparent;
  display: flex; align-items: center; transition: background-color var(--dur-instant) var(--ease-out) }
${S} .sw-tray:hover:enabled { background: color-mix(in oklab, var(--tray), var(--fg) 4%) }
${S} .sw-tray:disabled { cursor: not-allowed; background: var(--tray); box-shadow: none }
${S} .sw-word { position: absolute; inset: 0 auto 0 0; width: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 500;
  color: var(--fg); pointer-events: none; user-select: none; transition: opacity var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
${S} .sw-word.is-off-word { left: 50% }
${S} .sw-tray:disabled .sw-word { color: var(--fg-disabled) }
${S} .sw-tray[aria-checked="true"] .is-off-word, ${S} .sw-tray[aria-checked="false"] .is-on-word { opacity: 0 }
${S} .sw-block { position: relative; width: 44px; height: 28px; border-radius: calc(var(--r-control) - 2px); background: var(--block);
  box-shadow: var(--block-lift); pointer-events: none; translate: var(--x, 0px) 0;
  transition: translate var(--dur-responsive) var(--ease-responsive), scale var(--dur-instant) var(--ease-out),
    background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
${S} .sw-tray.is-held .sw-block { transition: scale var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
${S} .sw-tray:active:enabled .sw-block, ${S} .sw-tray.is-held .sw-block, ${S} .sw-tray.is-pressed .sw-block { scale: var(--press-scale); box-shadow: var(--block-press) }
${S} .sw-tray.is-main[aria-checked="true"]:enabled .sw-block { background: var(--accent); box-shadow: inset 0 1px 0 color-mix(in oklab, white 22%, transparent), var(--block-lift) }
${S} .sw-tray.is-main[aria-checked="true"]:enabled:active .sw-block { box-shadow: inset 0 1px 0 color-mix(in oklab, white 22%, transparent), var(--block-press) }
${S} .sw-tray:disabled .sw-block { background: var(--surface-1); box-shadow: none }
@media (forced-colors: active) { ${S} .sw-tray { border: 1px solid ButtonText } ${S} .sw-block { border: 1px solid ButtonText }
  ${S} .sw-tray[aria-checked="true"] .sw-block { background: Highlight } }
@container (max-width: 380px) {
  ${S} .sw { padding: 12px 14px 2px }
  ${S} .sw-row { padding: 11px 0; gap: 2px 12px }
}
${S}.is-tile .sw { padding: 12px 16px 0 }
${S}.is-tile .sw-title { font-size: 14px; line-height: 22px }
${S}.is-tile .sw-sub, ${S}.is-tile .sw-desc { display: none }
${S}.is-tile .sw-row { padding: 10px 0 }
${S}.is-tile .sw-row:first-of-type { margin-top: 6px }
`,
    mount(host, ctx) {
      const id = "sw" + ++uid;
      host.innerHTML = `
<section class="sw" aria-labelledby="${id}-t">
  <h3 class="sw-title" id="${id}-t">Deploys</h3>
  <p class="sw-sub">web-app, on main</p>
  ${ROWS.map((r) => `
  <div class="sw-row" data-k="${r.key}">
    <span class="sw-label" id="${id}-${r.key}">${r.label}</span>
    <span class="sw-desc" id="${id}-${r.key}-d">${r.desc}</span>
    <button class="sw-tray${r.main ? " is-main" : ""}" type="button" role="switch" aria-checked="false" aria-labelledby="${id}-${r.key}" aria-describedby="${id}-${r.key}-d">
      <span class="sw-word is-on-word" aria-hidden="true">On</span><span class="sw-word is-off-word" aria-hidden="true">Off</span><span class="sw-block"></span>
    </button>
  </div>`).join("")}
  <p class="sr-only" aria-live="polite"></p>
</section>`;
      const on = (el, type, fn, o) => el.addEventListener(type, fn, Object.assign({ signal: ctx.signal }, o));
      const live = host.querySelector("[aria-live]");
      const state = Object.fromEntries(ROWS.map((r) => [r.key, r.on]));
      const rows = ROWS.map((r) => {
        const el = host.querySelector(`[data-k="${r.key}"]`);
        const tray = el.querySelector(".sw-tray"), block = el.querySelector(".sw-block");
        if (ctx.tile) tray.tabIndex = -1;
        return { r, el, tray, block };
      });
      const setX = (row, x) => row.block.style.setProperty("--x", x + "px");

      function paint() {
        const main = state.auto;
        for (const row of rows) {
          const v = state[row.r.key], off = !row.r.main && !main;
          row.tray.setAttribute("aria-checked", String(v));
          row.tray.disabled = off;
          row.el.classList.toggle("is-off", off);
          if (!row.tray.classList.contains("is-held")) setX(row, v ? TRAVEL : 0);
        }
      }
      function set(key, v, say) {
        if (state[key] === v) { paint(); return; }
        state[key] = v;
        paint();
        if (say) live.textContent = ROWS.find((r) => r.key === key).label + (v ? " on" : " off");
      }

      /* A hand: a press that does not travel is a click (which the button sends itself, keys too); past 4px it is a drag. */
      for (const row of rows) {
        const { tray, r } = row;
        let start = null, dragged = false, swallow = false, samples = [];
        on(tray, "pointerdown", (e) => {
          if (tray.disabled || e.button !== 0) return;
          start = { x: e.clientX, base: state[r.key] ? TRAVEL : 0 };
          dragged = false; samples = [{ x: e.clientX, t: e.timeStamp }];
          tray.setPointerCapture(e.pointerId);
        });
        on(tray, "pointermove", (e) => {
          if (!start) return;
          const dx = e.clientX - start.x;
          if (!dragged && Math.abs(dx) < SLOP) return;
          if (!dragged) { dragged = true; tray.classList.add("is-held"); }
          let x = start.base + dx;
          if (x < 0) x = -GIVE * (1 - Math.exp(x / (GIVE * 2.5)));
          if (x > TRAVEL) x = TRAVEL + GIVE * (1 - Math.exp(-(x - TRAVEL) / (GIVE * 2.5)));
          setX(row, x);
          const hit = x > TRAVEL / 2;
          tray.setAttribute("aria-checked", String(hit)); // the uncovered word follows the block under the hand
          samples.push({ x: e.clientX, t: e.timeStamp }); if (samples.length > 5) samples.shift();
        });
        /* Let go: where the block is decides, unless it was flicked, then the flick does. */
        const end = (cancel) => {
          if (!start) return;
          start = null;
          if (!dragged) return;
          tray.classList.remove("is-held");
          swallow = !cancel;
          const a = samples[0], b = samples[samples.length - 1], v = b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
          const x = parseFloat(row.block.style.getPropertyValue("--x")) || 0;
          let next = x > TRAVEL / 2;
          if (!cancel && Math.abs(v) > FLICK) next = v > 0;
          state[r.key] = !next; // force set() to say it, even when the block lands where it began
          set(r.key, next, true);
        };
        on(tray, "pointerup", () => end(false));
        on(tray, "pointercancel", () => end(true));
        on(tray, "click", () => {
          if (swallow) { swallow = false; return; }
          if (tray.disabled) return;
          set(r.key, !state[r.key], true);
        });
      }

      /* The ghost flips the rows in turn, pressing each block as it goes, until a hand arrives. */
      let ghost = !ctx.reduced(), step = 0, timer = 0;
      function next() {
        if (!ghost) return;
        const [ms, key] = PLAN[step % PLAN.length];
        timer = ctx.after(ms, () => {
          if (!ghost) return;
          const row = rows.find((x) => x.r.key === key);
          if (row.tray.disabled) { step++; next(); return; }
          row.tray.classList.add("is-pressed");
          ctx.after(140, () => { row.tray.classList.remove("is-pressed"); if (ghost) set(key, !state[key], false); step++; next(); });
        });
      }
      ctx.onHand(() => { ghost = false; clearTimeout(timer); rows.forEach((x) => x.tray.classList.remove("is-pressed")); });

      /* No travel on the first paint: the blocks start where they are. */
      rows.forEach((x) => (x.block.style.transition = "none"));
      paint();
      requestAnimationFrame(() => rows.forEach((x) => (x.block.style.transition = "")));
      if (!ctx.reduced()) {
        host.querySelectorAll(".sw-title, .sw-sub, .sw-row").forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: i * 40, fill: "backwards" }, SETTLE)));
      }
      next();
      return { destroy() { ghost = false; clearTimeout(timer); } };
    },
  });
})();
