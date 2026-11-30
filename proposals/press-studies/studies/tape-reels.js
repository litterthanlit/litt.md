/* Tape Reels, in Press: a long job crossing time, as a point-in-time restore. A database keeps seven days of history in
   a slot; a cap rides it, and where you set the cap is the moment the restore goes back to. The slot's fill is the
   history replayed up to there. Restore (the one accent) starts the job, and its progress fills a thin slot of its own
   in uneven steps, as a restore reports it, on the responsive spring. The cap follows a hand 1:1 and settles on the
   nearest hour; arrows move it an hour, Page Up and Down a day. */
(function () {
  const HOURS = 168; // seven days
  const NOW = new Date(2026, 10, 29, 16, 0); // Sun 29 Nov, 16:00
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const at = (ago) => new Date(NOW.getTime() - ago * 3600e3);
  const hh = (d) => String(d.getHours()).padStart(2, "0") + ":00";
  const short = (ago) => { if (ago === 0) return "Now"; const d = at(ago); return DAYS[d.getDay()] + " " + d.getDate() + " " + MONTH[d.getMonth()] + ", " + hh(d); };
  const long = (ago) => { if (ago === 0) return "Now"; const d = at(ago); return DAYS_LONG[d.getDay()] + " " + d.getDate() + " " + MONTH_LONG[d.getMonth()] + ", " + hh(d); };
  const RESP = { duration: 0.2, bounce: 0 };
  const CAP = 8;
  let uid = 0;

  FlatPlayer.register({
    slug: "tape-reels",
    title: "Tape Reels",
    tagline: "A restore that goes back to the hour you set.",
    css: `
.fs-tape-reels .rs { width: min(100%, 460px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 20px; -webkit-user-select: none; user-select: none }
.fs-tape-reels.is-tile .rs { padding: 16px; gap: 16px }
.fs-tape-reels .rs-in { animation: rs-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes rs-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-tape-reels .rs-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0 }
.fs-tape-reels .rs-head div { display: grid; min-width: 0 }
.fs-tape-reels .rs-head b { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-tape-reels .rs-head span { font-size: 13px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-tape-reels .rs-state { flex: none; font-size: 13px; font-weight: 500; color: var(--fg-muted) }
.fs-tape-reels .rs-state[data-s="done"] { color: var(--success) }
.fs-tape-reels .rs-pick { display: grid; gap: 8px }
.fs-tape-reels .rs-label { display: flex; align-items: baseline; justify-content: space-between; gap: 12px }
.fs-tape-reels .rs-label span { font-size: 12px; font-weight: 600; color: var(--fg-muted) }
.fs-tape-reels .rs-label output { font-weight: 500; font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-tape-reels .rs-track { position: relative; height: 32px; touch-action: none; cursor: pointer }
.fs-tape-reels .rs-slot { position: absolute; left: 0; right: 0; top: 8px; height: 16px; border-radius: calc(var(--r-control) - 2px); background: var(--slot);
  overflow: hidden }
.fs-tape-reels .rs-slot::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade); pointer-events: none }
.fs-tape-reels .rs-fill { position: absolute; inset: 0; background: var(--slot-fill); transform: translateX(-100%) }
.fs-tape-reels .rs-notch { position: absolute; top: 30px; width: 1px; height: 4px; background: var(--notch); transform: translateX(-0.5px) }
.fs-tape-reels .rs-notch.is-home { height: 6px; background: var(--notch-home) }
.fs-tape-reels .rs-cap { position: absolute; left: 0; top: 2px; width: ${CAP}px; height: 28px; border-radius: var(--r-control); background: var(--cap);
  box-shadow: var(--cap-lift); outline: none; cursor: grab; transition: background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
.fs-tape-reels .rs-cap::before { content: ""; position: absolute; left: 3.5px; top: 9px; width: 1px; height: 10px; background: var(--cap-grip) }
.fs-tape-reels .rs-cap::after { content: ""; position: absolute; inset: -8px -18px }
.fs-tape-reels .rs-cap.is-held { background: var(--cap-held); box-shadow: var(--cap-press); cursor: grabbing }
.fs-tape-reels .rs-cap:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-tape-reels .rs-cap[aria-disabled="true"] { cursor: default }
.fs-tape-reels .rs-ends { display: flex; justify-content: space-between; font-size: 12px; color: var(--fg-muted) }
.fs-tape-reels .rs-foot { display: flex; align-items: center; gap: 16px; min-height: 32px }
.fs-tape-reels .rs-say { flex: 1 1 auto; min-width: 0; font-size: 13px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-tape-reels .rs-run { flex: 1 1 auto; min-width: 0; display: none; align-items: center; gap: 12px }
.fs-tape-reels .rs[data-phase="run"] .rs-run { display: flex }
.fs-tape-reels .rs[data-phase="run"] .rs-say { display: none }
.fs-tape-reels .rs-bar { position: relative; flex: 1 1 auto; height: 8px; border-radius: calc(var(--r-control) - 2px); background: var(--slot); overflow: hidden }
.fs-tape-reels .rs-bar::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade) }
.fs-tape-reels .rs-bar i { position: absolute; inset: 0; background: var(--fg); transform: translateX(-100%) }
.fs-tape-reels .rs-pct { flex: none; min-width: 3.2em; text-align: right; font-size: 13px; font-variant-numeric: tabular-nums; color: var(--fg-muted) }
.fs-tape-reels .rs-btn { flex: none; height: 32px; padding: 0 14px; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-tape-reels .rs-btn:hover { background: var(--surface-2) }
.fs-tape-reels .rs-btn.is-primary { background: var(--accent); color: var(--accent-fg) }
.fs-tape-reels .rs-btn.is-primary:hover { background: var(--accent-hover) }
.fs-tape-reels .rs-btn:active, .fs-tape-reels .rs-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
@container (max-width: 400px) { .fs-tape-reels .rs-sub { display: none } }
@media (forced-colors: active) { .fs-tape-reels .rs-slot, .fs-tape-reels .rs-bar, .fs-tape-reels .rs-cap, .fs-tape-reels .rs-btn { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const id = "rs-l" + ++uid;
      host.innerHTML = `
<section class="rs" aria-label="Restore database" data-phase="ready">
  <div class="rs-head rs-in" style="--i:0"><div><b>Restore prod-main</b><span class="rs-sub">Keeps 7 days of history</span></div><span class="rs-state"></span></div>
  <div class="rs-pick rs-in" style="--i:1">
    <div class="rs-label"><span id="${id}">Restore to</span><output aria-hidden="true"></output></div>
    <div class="rs-track">
      <div class="rs-slot"><span class="rs-fill"></span></div>
      <div class="rs-cap" role="slider" tabindex="0" aria-labelledby="${id}" aria-valuemin="0" aria-valuemax="${HOURS}"></div>
    </div>
    <div class="rs-ends" aria-hidden="true"><span>7 days ago</span><span>Now</span></div>
  </div>
  <div class="rs-foot rs-in" style="--i:2">
    <span class="rs-say"></span>
    <div class="rs-run"><div class="rs-bar" role="progressbar" aria-label="Restore" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="rs-pct" aria-hidden="true"></span></div>
    <button class="rs-btn" type="button"></button>
  </div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const root = $(".rs"), track = $(".rs-track"), cap = $(".rs-cap"), fill = $(".rs-fill"), out = $("output");
      const stateEl = $(".rs-state"), say = $(".rs-say"), bar = $(".rs-bar"), barFill = $(".rs-bar i"), pct = $(".rs-pct"), btn = $(".rs-btn"), live = $("[role=status]");
      if (ctx.reduced()) host.querySelectorAll(".rs-in").forEach((el) => (el.style.animation = "none"));

      /* Notches: one a day, and home at Now. */
      for (let d = 0; d <= 7; d++) {
        const n = document.createElement("span");
        n.className = "rs-notch" + (d === 7 ? " is-home" : "");
        n.style.left = `calc(${CAP / 2}px + (100% - ${CAP}px) * ${d / 7})`;
        track.appendChild(n);
      }

      let ago = 0, phase = "ready", restoredTo = null, handed = false;
      const width = () => track.clientWidth - CAP;
      /* The cap's place: fraction along the slot, 0 at seven days ago, 1 at now. */
      const capSpring = ctx.spring(1, (f) => {
        const w = width(), x = Math.round(f * w * 100) / 100;
        cap.style.transform = `translateX(${x}px)`;
        fill.style.transform = `translateX(${x + CAP / 2 - track.clientWidth}px)`;
      }, RESP);
      const progSpring = ctx.spring(0, (p) => { barFill.style.transform = `translateX(${(Math.min(1, p) - 1) * 100}%)`; }, RESP);
      new ResizeObserver(() => capSpring.jump(capSpring.value())).observe(track);

      function paint() {
        root.dataset.phase = phase;
        out.textContent = short(ago);
        cap.setAttribute("aria-valuenow", String(HOURS - ago));
        cap.setAttribute("aria-valuetext", long(ago));
        cap.setAttribute("aria-disabled", phase === "run" ? "true" : "false");
        stateEl.textContent = phase === "run" ? "Restoring" : phase === "done" ? "Restored" : "Ready";
        stateEl.dataset.s = phase;
        say.textContent = phase === "done" ? "Restored to " + short(restoredTo) : ago === 0 ? "Pick the hour to go back to" : "Goes back " + (ago >= 24 ? Math.floor(ago / 24) + "d " : "") + (ago % 24) + "h, into a new branch";
        btn.textContent = phase === "run" ? "Cancel" : "Restore";
        btn.classList.toggle("is-primary", phase !== "run");
        btn.disabled = phase !== "run" && ago === 0;
        btn.style.opacity = btn.disabled ? "0.5" : "";
      }
      function setAgo(v, how) {
        ago = Math.max(0, Math.min(HOURS, Math.round(v)));
        const f = 1 - ago / HOURS;
        if (how === "jump" || ctx.reduced()) capSpring.jump(f); else capSpring.set(f);
        if (phase === "done") phase = "ready";
        paint();
      }

      /* The hand: press on the cap and it is held where it was taken; press on the slot and the cap goes there. */
      let held = null;
      track.addEventListener("pointerdown", (e) => {
        if (phase === "run") return;
        const r = track.getBoundingClientRect();
        const onCap = e.target === cap;
        const grab = onCap ? e.clientX - r.left - capSpring.value() * width() : CAP / 2;
        held = { id: e.pointerId, grab, r };
        track.setPointerCapture(e.pointerId);
        cap.classList.add("is-held"); cap.focus({ preventScroll: true });
        if (!onCap) setAgo(HOURS * (1 - Math.min(1, Math.max(0, (e.clientX - r.left - CAP / 2) / width()))));
      }, sig);
      track.addEventListener("pointermove", (e) => {
        if (!held || e.pointerId !== held.id) return;
        const f = Math.min(1, Math.max(0, (e.clientX - held.r.left - held.grab) / width()));
        capSpring.jump(f);
        ago = Math.round(HOURS * (1 - f)); if (phase === "done") phase = "ready"; paint();
      }, sig);
      const release = (e) => { if (!held || e.pointerId !== held.id) return; held = null; cap.classList.remove("is-held"); setAgo(ago); };
      track.addEventListener("pointerup", release, sig);
      track.addEventListener("pointercancel", release, sig);
      cap.addEventListener("keydown", (e) => {
        if (phase === "run") return;
        const k = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1, PageDown: 24, PageUp: -24 }[e.key];
        if (k !== undefined) { e.preventDefault(); setAgo(ago + k); }
        else if (e.key === "Home") { e.preventDefault(); setAgo(HOURS); }
        else if (e.key === "End") { e.preventDefault(); setAgo(0); }
      }, sig);

      /* The job: progress arrives in uneven steps. */
      let job = 0, progress = 0;
      const stopJob = () => { if (job) clearInterval(job); job = 0; };
      function restore() {
        phase = "run"; progress = 0; progSpring.jump(0); paint();
        bar.setAttribute("aria-valuenow", "0"); pct.textContent = "0%";
        live.textContent = "Restoring to " + long(ago);
        job = ctx.every(260, () => {
          progress = Math.min(1, progress + 0.03 + Math.random() * 0.09);
          if (ctx.reduced()) progSpring.jump(progress); else progSpring.set(progress);
          const p = Math.round(progress * 100);
          bar.setAttribute("aria-valuenow", String(p)); pct.textContent = p + "%";
          if (progress < 1) return;
          stopJob(); ctx.after(320, () => { restoredTo = ago; phase = "done"; paint(); live.textContent = "Restored to " + long(ago); if (!handed) ghostAgain(); });
        });
      }
      btn.addEventListener("click", () => {
        if (phase === "run") { stopJob(); phase = "ready"; paint(); live.textContent = "Restore cancelled"; return; }
        if (ago > 0) restore();
      }, sig);

      /* The ghost: sets the cap back a day and a half, restores, then comes home and does it again. */
      const ghostTimers = [];
      const later = (ms, fn) => ghostTimers.push(ctx.after(ms, () => { if (!handed) fn(); }));
      function ghost() {
        later(500, () => setAgo(38));
        later(1300, () => setAgo(41));
        later(2000, () => { btn.classList.add("is-down"); });
        later(2120, () => { btn.classList.remove("is-down"); restore(); });
      }
      function ghostAgain() { later(2400, () => { setAgo(0); ghost(); }); }
      ctx.onHand(() => { handed = true; ghostTimers.forEach(clearTimeout); btn.classList.remove("is-down"); });

      setAgo(0, "jump");
      if (ctx.reduced()) { setAgo(41, "jump"); }
      else ghost();
      return { destroy() { stopJob(); capSpring.stop(); progSpring.stop(); } };
    },
  });
})();
