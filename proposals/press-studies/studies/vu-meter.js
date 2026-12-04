/* VU Meter, in Press: a level read against a limit, as a workspace's usage on its billing page. Three meters, each a
   slot that fills (requests, bandwidth, build minutes) with what is used of the plan, and a notch at 80% where the word
   Near limit starts. A tray picks the period, its block crossing on the responsive spring, and every fill moves to the
   new reading on the same spring with no bounce, a level with settled ballistics. This month's requests keep arriving
   while you look, so that meter creeps. Upgrade plan is the one accent. */
(function () {
  const METERS = [
    { id: "req", name: "Requests", of: 2e6, fmt: (v) => (v >= 1e6 ? (v / 1e6).toFixed(2) + "M" : Math.round(v / 1e3) + "K"), max: "2M" },
    { id: "bw", name: "Bandwidth", of: 100, fmt: (v) => Math.round(v) + " GB", max: "100 GB" },
    { id: "min", name: "Build minutes", of: 1000, fmt: (v) => Math.round(v).toLocaleString("en-US"), max: "1,000" },
  ];
  const PERIODS = [
    { id: "now", name: "This month", vals: [1.642e6, 38, 412] },
    { id: "last", name: "Last month", vals: [1.412e6, 52, 655] },
  ];
  const RESP = { duration: 0.2, bounce: 0 };
  const word = (f) => (f >= 1 ? "Over limit" : f >= 0.8 ? "Near limit" : "");
  let uid = 0;

  FlatPlayer.register({
    slug: "vu-meter",
    title: "VU Meter",
    tagline: "Usage that reads against the plan's limit.",
    css: `
.fs-vu-meter .us { width: min(100%, 440px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 20px; -webkit-user-select: none; user-select: none }
.fs-vu-meter.is-tile .us { padding: 14px 16px; gap: 12px }
.fs-vu-meter.is-tile .us-foot span { display: none }
.fs-vu-meter.is-tile .us-foot { justify-content: flex-end; padding-top: 0; box-shadow: none }
.fs-vu-meter .us-in { animation: us-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes us-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-vu-meter .us-head { display: flex; align-items: center; justify-content: space-between; gap: 12px }
.fs-vu-meter .us-head h3 { margin: 0; font: 500 14px/22px var(--font); white-space: nowrap }
.fs-vu-meter .us-tray { position: relative; display: grid; grid-template-columns: repeat(2, 1fr); padding: 2px; border-radius: var(--r-control);
  background: var(--tray); box-shadow: var(--tray-shade) }
.fs-vu-meter .us-block { position: absolute; top: 2px; left: 2px; bottom: 2px; width: calc(50% - 2px); border-radius: calc(var(--r-control) - 2px);
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); transition: transform var(--dur-responsive) var(--ease-responsive) }
.fs-vu-meter .us-tray[data-i="1"] .us-block { transform: translateX(100%) }
.fs-vu-meter .us-seg { position: relative; height: 28px; padding: 0 12px; border: 0; background: none; border-radius: calc(var(--r-control) - 2px);
  font: 500 13px var(--font); color: var(--fg-muted); cursor: pointer; white-space: nowrap; transition: color var(--dur-instant) var(--ease-out) }
.fs-vu-meter .us-seg:hover, .fs-vu-meter .us-seg[aria-checked="true"] { color: var(--fg) }
.fs-vu-meter .us-seg:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
.fs-vu-meter .us-list { display: grid; gap: 16px; margin: 0; padding: 0; list-style: none }
.fs-vu-meter.is-tile .us-list { gap: 10px }
.fs-vu-meter.is-tile .us-row { gap: 6px }
.fs-vu-meter .us-row { display: grid; gap: 8px }
.fs-vu-meter .us-line { display: flex; align-items: baseline; gap: 8px; font-size: 13px; min-width: 0 }
.fs-vu-meter .us-name { color: var(--fg); white-space: nowrap }
.fs-vu-meter .us-word { color: var(--warning); font-weight: 500; white-space: nowrap }
.fs-vu-meter .us-word[data-over] { color: var(--danger) }
.fs-vu-meter .us-num { margin-left: auto; font-variant-numeric: tabular-nums; white-space: nowrap; color: var(--fg) }
.fs-vu-meter .us-num b { font-weight: 500 }
.fs-vu-meter .us-num span { color: var(--fg-muted) }
.fs-vu-meter .us-slot { position: relative; height: 8px; border-radius: calc(var(--r-control) - 2px); background: var(--slot); overflow: hidden }
.fs-vu-meter .us-slot::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade) }
.fs-vu-meter .us-slot i { position: absolute; inset: 0; background: var(--slot-fill); transform: translateX(-100%) }
.fs-vu-meter .us-slot[data-near] i { background: var(--fg) }
.fs-vu-meter .us-slot b { position: absolute; top: 0; bottom: 0; left: 80%; width: 1px; background: var(--notch-home); z-index: 1 }
.fs-vu-meter .us-foot { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-top: 16px; box-shadow: inset 0 1px 0 var(--line) }
.fs-vu-meter .us-foot span { min-width: 0; font-size: 13px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-vu-meter .us-btn { flex: none; height: 32px; padding: 0 14px; border: 0; border-radius: var(--r-control); background: var(--accent); color: var(--accent-fg);
  box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-vu-meter .us-btn:hover { background: var(--accent-hover) }
.fs-vu-meter .us-btn:active { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
@container (max-width: 360px) { .fs-vu-meter .us-foot span { display: none } .fs-vu-meter .us-foot { justify-content: flex-end } }
@media (forced-colors: active) { .fs-vu-meter .us-slot, .fs-vu-meter .us-tray, .fs-vu-meter .us-btn { border: 1px solid CanvasText } .fs-vu-meter .us-seg[aria-checked="true"] { outline: 2px solid Highlight } }
`,
    mount(host, ctx) {
      const id = "us" + ++uid;
      host.innerHTML = `
<section class="us" aria-labelledby="${id}">
  <div class="us-head us-in" style="--i:0">
    <h3 id="${id}">Usage</h3>
    <div class="us-tray" role="radiogroup" aria-label="Period" data-i="0"><span class="us-block" aria-hidden="true"></span>
      ${PERIODS.map((p, i) => `<button class="us-seg" type="button" role="radio" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${p.name}</button>`).join("")}
    </div>
  </div>
  <ul class="us-list">
    ${METERS.map((m, i) => `<li class="us-row us-in" style="--i:${i + 1}">
      <div class="us-line"><span class="us-name">${m.name}</span><span class="us-word"></span><span class="us-num" aria-hidden="true"><b></b> <span>of ${m.max}</span></span></div>
      <div class="us-slot" role="meter" aria-label="${m.name}" aria-valuemin="0" aria-valuemax="100"><i></i><b aria-hidden="true"></b></div>
    </li>`).join("")}
  </ul>
  <div class="us-foot us-in" style="--i:4"><span>Pro plan, resets on 1 December</span><button class="us-btn" type="button">Upgrade plan</button></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const tray = host.querySelector(".us-tray"), segs = [...host.querySelectorAll(".us-seg")], live = host.querySelector("[role=status]");
      const rows = [...host.querySelectorAll(".us-row")];
      if (ctx.reduced()) host.querySelectorAll(".us-in").forEach((el) => (el.style.animation = "none"));
      const vals = PERIODS.map((p) => p.vals.slice());
      let period = 0, handed = false;

      const meters = rows.map((row, i) => {
        const m = METERS[i], slot = row.querySelector(".us-slot"), fill = slot.querySelector("i"), num = row.querySelector(".us-num b"), w = row.querySelector(".us-word");
        const sp = ctx.spring(0, (f) => { fill.style.transform = `translateX(${(Math.min(1, Math.max(0, f)) - 1) * 100}%)`; }, RESP);
        return {
          sp,
          show(v, jump) {
            const f = v / m.of, say = word(f);
            num.textContent = m.fmt(v);
            w.textContent = say; if (f >= 1) w.dataset.over = ""; else delete w.dataset.over;
            if (f >= 0.8) slot.dataset.near = ""; else delete slot.dataset.near;
            slot.setAttribute("aria-valuenow", String(Math.round(f * 100)));
            slot.setAttribute("aria-valuetext", m.fmt(v) + " of " + m.max + (say ? ", " + say.toLowerCase() : ""));
            if (jump || ctx.reduced()) sp.jump(f); else sp.set(f);
          },
        };
      });
      const paint = (jump) => meters.forEach((mt, i) => mt.show(vals[period][i], jump));

      function pick(i, focus) {
        period = i; tray.dataset.i = String(i);
        segs.forEach((s, k) => { s.setAttribute("aria-checked", String(k === i)); s.tabIndex = k === i ? 0 : -1; });
        if (focus) segs[i].focus();
        paint(false);
        live.textContent = PERIODS[i].name + ": " + METERS.map((m, k) => m.name + " " + m.fmt(vals[i][k])).join(", ");
      }
      segs.forEach((s, i) => s.addEventListener("click", () => pick(i), sig));
      tray.addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (d) { e.preventDefault(); pick((period + d + 2) % 2, true); }
      }, sig);

      /* Requests keep arriving this month: a creep every so often, the fill moving on the spring. */
      if (!ctx.reduced()) ctx.every(900, () => {
        const v = vals[0];
        v[0] = Math.min(METERS[0].of * 0.995, v[0] + 2000 + Math.random() * 6000);
        if (period === 0) meters[0].show(v[0], false);
      });

      /* The ghost looks at last month, then back. */
      let ghost = 0;
      const tick = () => { if (handed) return; pick(period ? 0 : 1); ghost = ctx.after(3200, tick); };
      ctx.onHand(() => { handed = true; clearTimeout(ghost); });

      paint(true);
      if (!ctx.reduced()) {
        meters.forEach((mt) => mt.sp.jump(0));
        ctx.after(160, () => paint(false));
        ghost = ctx.after(3000, tick);
      }
      return { destroy() { meters.forEach((mt) => mt.sp.stop()); } };
    },
  });
})();
