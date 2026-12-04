/* Step Sequencer, after litterthanlit/components, redesigned in Press: a workspace's scheduled jobs for one day. Each
   job is a row of sixteen hours sunk into a tray, because these are choices; an hour the job runs at is a block raised
   out of its bay, so the pattern reads by depth before anything moves. A press, or a drag across a row, raises or
   lowers blocks. Preview walks a hairline through the day on the responsive spring, and each block it reaches sinks
   under it as that job runs, with the hour and the jobs said in words. Save is the one accent fill, and only while
   something has changed. Narrow views show eight hours and follow the hairline; the grid is one tab stop. */
(function () {
  const S = ".fs-step-sequencer";
  const JOBS = ["Backups", "Reports", "Indexing", "Clear cache"];
  const START = 8, HOURS = 16, PAGE = 8, WIDE = 520, TICK = 520; // first hour, hours, hours a page, px, ms an hour in a preview
  const PLAN = [[0, 12], [1], [2, 6, 10, 14], [5, 15]];
  const hour = (c) => String(START + c).padStart(2, "0") + ":00";
  const SETTLE = { duration: 529, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)" };
  let uid = 0;

  FlatPlayer.register({
    slug: "step-sequencer",
    title: "Step Sequencer",
    tagline: "A day of scheduled jobs, raised out of a tray.",
    css: `
${S} .sq { width: min(100%, 760px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); padding: 16px 20px }
${S} .sq-title { margin: 0; font: 500 18px/28px var(--font); letter-spacing: -0.015em }
${S} .sq-sub { margin: 0; color: var(--fg-muted); font-size: 13px; line-height: 20px }
${S} .sq-grid { --cols: ${HOURS}; position: relative; display: grid; grid-template-columns: 104px minmax(0, 1fr); row-gap: 8px; margin-top: 16px; outline: none }
${S} .sq-head, ${S} .sq-row { display: contents }
${S} .sq-hours { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); font-size: 12px; color: var(--fg-muted); line-height: 16px }
${S} .sq-hours span { padding-left: 3px; transition: color var(--dur-instant) var(--ease-out) }
${S} .sq-hours span.is-now { color: var(--fg); font-weight: 600 }
${S} .sq-name { align-self: center; font-size: 13px; font-weight: 500; line-height: 20px; padding-right: 12px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
${S} .sq-tray { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); height: 32px; padding: 2px; border-radius: var(--r-control);
  background: var(--tray); box-shadow: var(--tray-shade); touch-action: none }
${S} .sq-bay { position: relative; cursor: pointer; outline: none; -webkit-tap-highlight-color: transparent }
${S} .sq-bay + .sq-bay::before { content: ""; position: absolute; left: 0; top: 8px; bottom: 8px; width: 1px; background: var(--notch); opacity: 0.5 }
${S} .sq-bay:nth-child(4n+1)::before { opacity: 1 }
${S} .sq-block { position: absolute; inset: 0 1px; border-radius: calc(var(--r-control) - 2px); background: var(--block); box-shadow: var(--block-lift);
  opacity: 0; scale: 0.9; z-index: 1;
  transition: opacity var(--dur-exit-responsive) var(--ease-out), scale var(--dur-exit-responsive) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
${S} .sq-bay[aria-selected="true"] .sq-block { opacity: 1; scale: 1;
  transition: opacity var(--dur-responsive) var(--ease-responsive), scale var(--dur-responsive) var(--ease-responsive), box-shadow var(--dur-instant) var(--ease-out) }
${S} .sq-bay[aria-selected="true"]:active .sq-block, ${S} .sq-bay[aria-selected="true"].is-running .sq-block { scale: var(--press-scale); box-shadow: var(--block-press) }
${S} .sq-bay[aria-selected="true"].is-running .sq-block { background: color-mix(in oklab, var(--block), var(--fg) 4%) }
${S} .sq-bay:hover:not([aria-selected="true"])::after { content: ""; position: absolute; inset: 0 1px; border-radius: calc(var(--r-control) - 2px); background: color-mix(in oklab, var(--fg) 6%, transparent) }
${S} .sq-grid:focus-within .sq-bay.is-cursor { z-index: 2 }
${S} .sq-bay:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px; border-radius: calc(var(--r-control) - 2px) }
${S} .sq-bay.is-off-page, ${S} .sq-hours span.is-off-page { display: none }
${S} .sq-head-line { position: absolute; top: 20px; bottom: -4px; left: 0; width: 1px; background: var(--fg); pointer-events: none; opacity: 0;
  transition: opacity var(--dur-instant) var(--ease-out); z-index: 3 }
${S} .sq-head-line.is-on { opacity: 1 }
${S} .sq-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px 12px; margin-top: 16px; flex-wrap: wrap }
${S} .sq-status { margin: 0; font-size: 13px; line-height: 20px; color: var(--fg-muted); min-width: 0 }
${S} .sq-status b { color: var(--fg); font-weight: 500 }
${S} .sq-actions { display: flex; gap: 8px; margin-left: auto }
${S} .sq-btn { height: 32px; padding: 0 12px; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg); box-shadow: var(--highlight), var(--block-lift);
  font: 500 13px var(--font); cursor: pointer;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
${S} .sq-btn:hover:enabled { background: color-mix(in oklab, var(--block), var(--fg) 3%) }
${S} .sq-btn:active:enabled { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
${S} .sq-btn.is-primary:enabled { background: var(--accent); color: var(--accent-fg);
  box-shadow: inset 0 1px 0 color-mix(in oklab, white 22%, transparent), 0 0 0 1px color-mix(in oklab, var(--accent) 55%, transparent), 0 0 24px color-mix(in oklab, var(--accent) var(--glow-strength), transparent) }
${S} .sq-btn.is-primary:hover:enabled { background: var(--accent-hover) }
${S} .sq-btn:disabled { cursor: not-allowed; background: var(--surface-2); color: var(--fg-disabled); box-shadow: inset 0 0 0 1px var(--line) }
@media (forced-colors: active) { ${S} .sq-tray { border: 1px solid CanvasText } ${S} .sq-block { border: 1px solid CanvasText; background: Highlight } ${S} .sq-btn { border: 1px solid ButtonText } }
@container (max-width: ${WIDE - 1}px) {
  ${S} .sq { padding: 14px 14px }
  ${S} .sq-grid { --cols: ${PAGE}; grid-template-columns: 96px minmax(0, 1fr) }
}
${S}.is-tile .sq { padding: 12px 14px }
${S}.is-tile .sq-title { font-size: 14px; line-height: 22px }
${S}.is-tile .sq-sub, ${S}.is-tile .sq-actions { display: none }
${S}.is-tile .sq-grid { margin-top: 8px; row-gap: 6px }
${S}.is-tile .sq-tray { height: 28px }
${S}.is-tile .sq-foot { margin-top: 10px; min-height: 20px }
`,
    mount(host, ctx) {
      const id = "sq" + ++uid;
      host.innerHTML = `
<section class="sq" aria-labelledby="${id}-t">
  <h3 class="sq-title" id="${id}-t">Scheduled jobs</h3>
  <p class="sq-sub">Each job runs at the hours raised in its row.</p>
  <div class="sq-grid" role="grid" aria-labelledby="${id}-t" aria-describedby="${id}-s">
    <div class="sq-head" role="row"><span role="columnheader"><span class="sr-only">Job</span></span><div class="sq-hours" aria-hidden="true">${Array.from({ length: HOURS }, (_, c) => `<span>${c % 4 === 0 ? String(START + c).padStart(2, "0") : ""}</span>`).join("")}</div></div>
    ${JOBS.map((j, r) => `<div class="sq-row" role="row"><span class="sq-name" role="rowheader">${j}</span><div class="sq-tray">${Array.from({ length: HOURS }, (_, c) =>
      `<div class="sq-bay" role="gridcell" tabindex="-1" data-r="${r}" data-c="${c}" aria-label="${hour(c)}" aria-selected="false"><span class="sq-block"></span></div>`).join("")}</div></div>`).join("")}
    <span class="sq-head-line" aria-hidden="true"></span>
  </div>
  <div class="sq-foot">
    <p class="sq-status" id="${id}-s"></p>
    <div class="sq-actions"><button class="sq-btn" type="button" data-a="preview">Preview day</button><button class="sq-btn is-primary" type="button" data-a="save">Save</button></div>
  </div>
  <p class="sr-only" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const on = (el, type, fn, o) => el.addEventListener(type, fn, Object.assign({ signal: ctx.signal }, o));
      const grid = $(".sq-grid"), line = $(".sq-head-line"), status = $(".sq-status"), live = $("[aria-live]");
      const preview = $('[data-a="preview"]'), save = $('[data-a="save"]');
      const bays = JOBS.map((_, r) => [...host.querySelectorAll(`.sq-bay[data-r="${r}"]`)]);
      const labels = [...host.querySelectorAll(".sq-hours span")];
      if (ctx.tile) host.querySelectorAll("button").forEach((b) => (b.tabIndex = -1));

      const pattern = JOBS.map((_, r) => Array.from({ length: HOURS }, (_, c) => PLAN[r].includes(c)));
      let saved = JSON.stringify(pattern);
      let cursor = { r: 0, c: 0 }, head = -1, page = 0, playing = false, ghost = !ctx.reduced(), note = "";

      const wide = () => grid.clientWidth >= WIDE - 40;
      const runsAt = (c) => JOBS.filter((_, r) => pattern[r][c]);
      const count = () => pattern.reduce((n, row) => n + row.filter(Boolean).length, 0);
      function paint() {
        const narrow = !wide();
        bays.forEach((row, r) => row.forEach((b, c) => {
          b.setAttribute("aria-selected", String(pattern[r][c]));
          b.setAttribute("aria-label", `${JOBS[r]}, ${hour(c)}, ${pattern[r][c] ? "runs" : "off"}`);
          b.classList.toggle("is-running", c === head && pattern[r][c]);
          b.classList.toggle("is-off-page", narrow && Math.floor(c / PAGE) !== page);
          b.classList.toggle("is-cursor", r === cursor.r && c === cursor.c);
          b.tabIndex = r === cursor.r && c === cursor.c ? (ctx.tile ? -1 : 0) : -1;
        }));
        labels.forEach((l, c) => {
          l.classList.toggle("is-off-page", narrow && Math.floor(c / PAGE) !== page);
          l.classList.toggle("is-now", c === head);
          l.textContent = c === head || (c % 4 === 0 && !(head >= 0 && Math.abs(c - head) < 2 && c !== head)) ? String(START + c).padStart(2, "0") : "";
        });
        const dirty = JSON.stringify(pattern) !== saved;
        save.disabled = !dirty;
        preview.textContent = playing ? "Stop" : "Preview day";
        if (head >= 0) {
          const jobs = runsAt(head);
          status.innerHTML = `<b>${hour(head)}</b> ${jobs.length ? jobs.join(" and ").replace(/ and (?=.* and )/g, ", ") + (jobs.length > 1 ? " run" : " runs") : "Nothing runs"}`;
        } else status.textContent = note || `${count()} runs a day` + (dirty ? ", not saved" : "");
        placeLine();
      }
      /* The hairline sits on the left edge of the hour it is in, and moves on the responsive spring. */
      const spring = ctx.spring(0, (x) => (line.style.transform = `translateX(${x}px)`), { duration: 0.2, bounce: 0 });
      function placeLine() {
        if (head < 0) { line.classList.remove("is-on"); return; }
        const b = bays[0][head];
        if (b.classList.contains("is-off-page")) return;
        const gx = grid.getBoundingClientRect().left, bx = b.getBoundingClientRect().left;
        const x = Math.round(bx - gx);
        if (!line.classList.contains("is-on")) spring.jump(x); else spring.set(x);
        line.classList.add("is-on");
      }

      function setCell(r, c, v, say) {
        if (pattern[r][c] === v) return;
        pattern[r][c] = v; note = "";
        if (say) live.textContent = `${JOBS[r]} at ${hour(c)}, ${v ? "runs" : "off"}`;
        paint();
      }
      function focusCell(r, c) {
        cursor = { r: (r + JOBS.length) % JOBS.length, c: Math.max(0, Math.min(HOURS - 1, c)) };
        if (!wide()) page = Math.floor(cursor.c / PAGE);
        paint();
        bays[cursor.r][cursor.c].focus({ preventScroll: true });
      }

      /* A hand: a press raises or lowers a block; a drag along the tray paints the same way. */
      let paintTo = null;
      on(grid, "pointerdown", (e) => {
        const b = e.target.closest(".sq-bay"); if (!b || e.button !== 0) return;
        stopGhost();
        const r = +b.dataset.r, c = +b.dataset.c;
        paintTo = { r, v: !pattern[r][c] };
        cursor = { r, c }; setCell(r, c, paintTo.v, true); paint();
        b.focus({ preventScroll: true });
      });
      on(grid, "pointermove", (e) => {
        if (!paintTo) return;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const b = el && el.closest && el.closest(".sq-bay");
        if (b && +b.dataset.r === paintTo.r) setCell(paintTo.r, +b.dataset.c, paintTo.v, true);
      });
      on(window, "pointerup", () => (paintTo = null));
      on(grid, "keydown", (e) => {
        const { r, c } = cursor;
        const mv = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
        if (mv) { e.preventDefault(); focusCell(r + mv[0], c + mv[1]); return; }
        if (e.key === "Home") { e.preventDefault(); focusCell(r, 0); }
        if (e.key === "End") { e.preventDefault(); focusCell(r, HOURS - 1); }
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); setCell(r, c, !pattern[r][c], true); }
      });

      /* Preview walks the day, an hour every TICK ms, and stops at its end. */
      let timer = 0;
      function play(from) {
        clearInterval(timer);
        playing = true; head = from;
        if (!wide()) page = Math.floor(head / PAGE);
        paint();
        timer = ctx.every(TICK, () => {
          if (head >= HOURS - 1) { if (ghost) { head = 0; } else { stop(); return; } } else head++;
          if (!wide()) page = Math.floor(head / PAGE);
          paint();
        });
      }
      function stop() { clearInterval(timer); playing = false; head = -1; paint(); }
      on(preview, "click", () => (playing ? stop() : play(0)));
      on(save, "click", () => { saved = JSON.stringify(pattern); note = "Saved"; paint(); live.textContent = "Schedule saved"; save.blur(); preview.focus(); });

      /* The ghost walks the day and raises and lowers a block now and then, until a hand arrives. */
      const EDITS = [[3, 2, 9], [5, 1, 9], [9, 2, 9], [12, 1, 9]];
      let gt = 0, beat = 0;
      function stopGhost() { if (!ghost) return; ghost = false; clearInterval(gt); stop(); bays.flat().forEach((b) => b.classList.remove("is-running")); }
      ctx.onHand(stopGhost);

      on(window, "resize", () => paint());
      if (typeof ResizeObserver !== "undefined") { const ro = new ResizeObserver(() => paint()); ro.observe(grid); ctx.signal.addEventListener("abort", () => ro.disconnect()); }
      paint();
      if (!ctx.reduced()) {
        host.querySelectorAll(".sq-title, .sq-sub, .sq-name, .sq-tray, .sq-foot").forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: i * 40, fill: "backwards" }, SETTLE)));
        ctx.after(700, () => {
          if (!ghost) return;
          play(0);
          gt = ctx.every(TICK, () => {
            if (!ghost) return;
            beat++;
            const e = EDITS.find(([at]) => at === beat % 16);
            if (e) setCell(e[1], e[2], !pattern[e[1]][e[2]], false);
          });
        });
      }
      return { destroy() { clearInterval(timer); clearInterval(gt); } };
    },
  });
})();
