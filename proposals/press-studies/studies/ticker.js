/* Ticker, after litterthanlit/components (ticker.tsx), redesigned in Press: a team's deploy activity on one line of
   glass that floats over the deploys it reports on. Each message leads with its state as a word (Ready, Building,
   Failed) and the row it is about takes the same word as it arrives. A new message settles in from a few px above on
   the responsive spring while the old one leaves quicker; one that fits stays a moment, a longer one holds, runs
   along at a steady speed, holds at its end and settles back. A hand on the line pauses it; the two round blocks (and
   the arrows, Home and End on the line) step through the queue. Under reduced motion nothing runs along: a long
   message wraps onto a second line. Each message is said once. */
(function () {
  const S = ".fs-ticker";
  const DWELL = 2200, HOLD = 1000, SPEED = 56, GAP = 600; // ms, ms, px a second, ms after a long message settles back
  const LAND = { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)" };
  const LEAVE = { duration: 150, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" };
  const PROJECTS = [
    { key: "web", name: "web-app", branch: "main", state: "Ready" },
    { key: "api", name: "api", branch: "main", state: "Building" },
    { key: "docs", name: "docs", branch: "fix-nav", state: "Ready" },
    { key: "jobs", name: "jobs", branch: "main", state: "Ready" },
  ];
  const FEED = [
    { p: "api", state: "Ready", text: "api is live on production, built in 48s" },
    { p: "docs", state: "Building", text: "docs started building fix-nav for Mara" },
    { p: "web", state: "Failed", text: "web-app failed at Run tests on main: 3 checks in checkout.spec.ts did not pass" },
    { p: "docs", state: "Ready", text: "docs preview is ready at fix-nav.docs.preview.app" },
    { p: "web", state: "Building", text: "web-app is building again after Ana pushed a fix" },
    { p: "web", state: "Ready", text: "web-app is live on production, built in 1m 12s" },
    { p: "api", state: "Building", text: "api started building main after a dependency update" },
  ];
  const TONE = { Ready: "ok", Building: "", Failed: "bad" };
  let uid = 0;

  FlatPlayer.register({
    slug: "ticker",
    title: "Ticker",
    tagline: "Deploy activity on a line of glass over the deploys.",
    css: `
${S} .tk { position: relative; width: min(100%, 520px); padding-bottom: 24px }
${S} .tk-list { background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); padding: 12px 20px 8px }
${S} .tk-title { margin: 0 0 4px; font: 500 18px/28px var(--font); letter-spacing: -0.015em }
${S} .tk-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: 12px; padding: 9px 0; box-shadow: 0 -1px 0 var(--line) }
${S} .tk-name { font-weight: 500; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
${S} .tk-name small { margin-left: 8px; font-size: 13px; font-weight: 400; color: var(--fg-muted) }
${S} .tk-state { font-size: 13px; color: var(--fg-muted); transition: color var(--dur-instant) var(--ease-out) }
${S} [data-tone="ok"] { color: var(--success) } ${S} [data-tone="bad"] { color: var(--danger) }
${S} .tk-bar { position: absolute; left: 12px; right: 12px; bottom: 0; display: flex; align-items: center; gap: 8px; min-height: 52px; padding: 8px 8px 8px 16px;
  border-radius: var(--r-surface); background: var(--glass-bg); box-shadow: var(--shadow-float), inset 0 0 0 1px var(--glass-border);
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)); -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)) }
${S} .tk-line { flex: 1; min-width: 0; position: relative; outline: none; border-radius: var(--r-control) }
${S} .tk-line:focus-visible { outline: 2px solid var(--focus); outline-offset: 4px }
${S} .tk-clip { overflow: hidden; display: grid; mask-image: linear-gradient(90deg, #000 calc(100% - 16px), transparent); -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 16px), transparent) }
${S} .tk-clip.fits { mask-image: none; -webkit-mask-image: none }
${S} .tk-msg { grid-area: 1 / 1; white-space: nowrap; width: max-content; font-size: 13px; line-height: 20px; will-change: transform }
${S} .tk-word { flex: none; font-size: 13px; line-height: 20px; font-weight: 500 }
${S} .tk-count { flex: none; font-size: 12px; color: var(--fg-muted); min-width: 4.5ch; text-align: right }
${S} .tk-step { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border: 0; border-radius: var(--r-pill); background: var(--block);
  box-shadow: var(--highlight), var(--block-lift); color: var(--fg); cursor: pointer;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
${S} .tk-step:hover { background: color-mix(in oklab, var(--block), var(--fg) 3%) }
${S} .tk-step:active { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
${S} .tk-step svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round }
@media (prefers-reduced-motion: reduce) {
  ${S} .tk-msg { white-space: normal; width: auto }
  ${S} .tk-clip { mask-image: none; -webkit-mask-image: none }
}
@media (forced-colors: active) { ${S} .tk-bar, ${S} .tk-list { border: 1px solid CanvasText } ${S} .tk-step { border: 1px solid ButtonText } }
@container (max-width: 400px) {
  ${S} .tk-list { padding: 10px 14px 8px }
  ${S} .tk-bar { left: 6px; right: 6px; padding-left: 12px }
  ${S} .tk-count { display: none }
}
${S}.is-tile .tk-title { font-size: 14px; line-height: 22px }
${S}.is-tile .tk-row { padding: 5px 0 }
${S}.is-tile .tk-name small { display: none }
${S}.is-tile .tk-step { display: none }
${S}.is-tile .tk-bar { padding-right: 16px }
`,
    mount(host, ctx) {
      const id = "tk" + ++uid;
      const ARROW = (d) => `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="${d}"/></svg>`;
      host.innerHTML = `
<section class="tk" aria-labelledby="${id}-t">
  <div class="tk-list">
    <h3 class="tk-title" id="${id}-t">Deploys</h3>
    ${PROJECTS.map((p) => `<div class="tk-row" data-p="${p.key}"><span class="tk-name">${p.name}<small>${p.branch}</small></span><span class="tk-state"></span></div>`).join("")}
  </div>
  <div class="tk-bar" role="group" aria-label="Activity">
    <span class="tk-word" aria-hidden="true"></span>
    <div class="tk-line" tabindex="0" aria-roledescription="activity line" aria-describedby="${id}-c"><div class="tk-clip"></div></div>
    <span class="tk-count" id="${id}-c"></span>
    <button class="tk-step" type="button" data-d="-1" aria-label="Previous message">${ARROW("M9 3.5 5.5 7 9 10.5")}</button>
    <button class="tk-step" type="button" data-d="1" aria-label="Next message">${ARROW("M5 3.5 8.5 7 5 10.5")}</button>
  </div>
  <p class="sr-only" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const on = (el, type, fn) => el.addEventListener(type, fn, { signal: ctx.signal });
      const word = $(".tk-word"), bar = $(".tk-bar"), line = $(".tk-line"), clip = $(".tk-clip"), count = $(".tk-count"), live = $("[aria-live]");
      if (ctx.tile) host.querySelectorAll(".tk-line, .tk-step").forEach((el) => (el.tabIndex = -1));
      const stateOf = Object.fromEntries(PROJECTS.map((p) => [p.key, p.state]));
      const paintRows = () => PROJECTS.forEach((p) => {
        const el = host.querySelector(`[data-p="${p.key}"] .tk-state`);
        el.textContent = stateOf[p.key]; el.dataset.tone = TONE[stateOf[p.key]];
      });

      /* The queue grows as messages arrive; the line shows one at a time. */
      const queue = [];
      let at = -1, fed = 0, auto = !ctx.reduced(), paused = false, msg = null, x = 0, overflow = 0;
      let phase = "rest", t = 0; // rest (a message that fits, or one at its start), run, end, back
      const said = new Set();

      function show(i, dir) {
        if (i < 0 || i >= queue.length) return;
        at = i;
        const m = queue[i];
        const old = msg;
        msg = document.createElement("div");
        msg.className = "tk-msg";
        msg.textContent = m.text;
        word.textContent = m.state; word.dataset.tone = TONE[m.state];
        if (!ctx.reduced() && old) word.animate([{ opacity: 0, transform: `translateY(${dir < 0 ? 8 : -8}px)` }, { opacity: 1, transform: "none" }], LAND);
        clip.appendChild(msg);
        if (old) {
          if (ctx.reduced()) old.remove();
          else old.animate([{ opacity: 1, transform: old.style.transform || "none" }, { opacity: 0, transform: `translate(${x}px, ${dir < 0 ? -4 : 4}px)` }], LEAVE).finished.then(() => old.remove(), () => old.remove());
        }
        if (!ctx.reduced()) msg.animate([{ opacity: 0, transform: `translateY(${dir < 0 ? 8 : -8}px)` }, { opacity: 1, transform: "none" }], LAND);
        x = 0; phase = "rest"; t = 0;
        overflow = ctx.reduced() ? 0 : Math.max(0, Math.ceil(msg.scrollWidth - clip.clientWidth));
        clip.classList.toggle("fits", overflow === 0);
        count.textContent = `${i + 1} of ${queue.length}`;
        line.setAttribute("aria-label", `${m.state}: ${m.text}`);
        if (!said.has(m)) { said.add(m); live.textContent = `${PROJECTS.find((p) => p.key === m.p).name}, ${m.state}. ${m.text}`; }
      }
      function arrive() {
        const m = FEED[fed % FEED.length]; fed++;
        if (fed % FEED.length === 0) PROJECTS.forEach((p) => (stateOf[p.key] = p.state));
        queue.push(m);
        stateOf[m.p] = m.state; paintRows(); // a row takes the word of the newest message about it
        if (queue.length > 7) queue.shift();
        show(queue.length - 1, 1);
      }

      /* Time moves only the message: a steady run along, holds at each end, then the next arrival. */
      ctx.loop((dt) => {
        if (!msg || paused) return;
        t += dt * 1000;
        if (phase === "rest") {
          if (overflow > 0 && t >= HOLD) { phase = "run"; t = 0; }
          else if (overflow === 0 && auto && t >= DWELL) arrive();
        } else if (phase === "run") {
          x = -Math.min(overflow, (t / 1000) * SPEED);
          msg.style.transform = `translateX(${x}px)`;
          if (-x >= overflow) { phase = "end"; t = 0; }
        } else if (phase === "end") {
          if (t >= HOLD) {
            phase = "back"; t = 0;
            msg.animate([{ transform: `translateX(${x}px)` }, { transform: "none" }], LAND);
            x = 0; msg.style.transform = "";
          }
        } else if (phase === "back") {
          if (t >= 425 + GAP) { if (auto) arrive(); else { phase = "rest"; t = -1e9; } }
        }
      });

      const step = (d) => { auto = false; show(Math.max(0, Math.min(queue.length - 1, at + d)), d); };
      host.querySelectorAll(".tk-step").forEach((b) => on(b, "click", () => step(+b.dataset.d)));
      on(line, "keydown", (e) => {
        const k = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
        if (k) { e.preventDefault(); step(k); }
        if (e.key === "Home") { e.preventDefault(); auto = false; show(0, -1); }
        if (e.key === "End") { e.preventDefault(); auto = false; show(queue.length - 1, 1); }
      });
      /* A hand on the line holds it still. */
      const hold = (v) => () => { paused = v || bar.matches(":hover") || bar.contains(document.activeElement); };
      on(bar, "pointerenter", hold(true)); on(bar, "pointerleave", hold(false));
      on(bar, "focusin", hold(true)); on(bar, "focusout", () => requestAnimationFrame(hold(false)));
      ctx.onHand(() => { auto = false; });

      paintRows();
      /* Three messages already in the queue; the rest arrive while nobody touches it. */
      for (let i = 0; i < 3; i++) { const m = FEED[fed++]; queue.push(m); stateOf[m.p] = m.state; said.add(m); }
      paintRows();
      if (!ctx.reduced()) {
        host.querySelectorAll(".tk-title, .tk-row, .tk-bar").forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
            { delay: i * 40, fill: "backwards", duration: 529, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)" }));
      }
      requestAnimationFrame(() => show(2, 0));
      return null;
    },
  });
})();
