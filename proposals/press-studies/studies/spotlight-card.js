/* Spotlight Card, after litterthanlit/components, redesigned in Press. Press's light never follows a cursor (it falls
   from above, still), so what follows the pointer here is glass: a usage card, fourteen days of agent runs, each day a
   bar standing on a hairline baseline, and a glass readout that rides over the bars under the pointer, 1:1, saying the day and
   its count. The bars under it blur through the glass. Let go and it settles on the nearest day on the responsive
   spring. The card is one slider to a keyboard: the arrows step the days. */
(function () {
  const S = ".fs-spotlight-card";
  const RUNS = [820, 940, 1010, 1102, 1240, 610, 540, 1180, 1320, 1290, 1482, 700, 650, 1388];
  const MAX = 1600;
  const fmt = (n) => n.toLocaleString("en-US");
  const DAYS = RUNS.map((_, i) => { const d = new Date(2026, 10, 16 + i); return i === RUNS.length - 1 ? "Today" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }); });
  let uid = 0;

  FlatPlayer.register({
    slug: "spotlight-card",
    title: "Spotlight Card",
    tagline: "A glass readout that follows your pointer.",
    css: `
${S} .sp { width: min(100%, 340px); padding: 12px 12px 10px; border-radius: var(--r-surface); background: var(--surface-1);
  box-shadow: var(--highlight), 0 0 0 1px var(--line); -webkit-user-select: none; user-select: none }
${S} .sp-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px }
${S} .sp-head b { display: block; font-size: 14px; font-weight: 500; line-height: 20px }
${S} .sp-head span { display: block; font-size: 13px; line-height: 18px; color: var(--fg-muted) }
${S} .sp-total { text-align: right; white-space: nowrap }
${S} .sp-total b { font-size: 18px; line-height: 24px; letter-spacing: -0.01em }
${S} .sp-chart { position: relative; height: 120px; margin-top: 12px; border-radius: var(--r-control); touch-action: pan-y; cursor: default }
${S} .sp-chart:focus-visible { outline: 2px solid var(--focus); outline-offset: 4px }
${S} .sp-bars { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(${RUNS.length}, minmax(0, 1fr)); gap: 4px; box-shadow: 0 1px 0 var(--line) }
${S} .sp-slot { position: relative; overflow: hidden }
${S} .sp-fill { position: absolute; inset: 0; background: var(--data-blue); border-radius: 2px 2px 0 0; transform: translateY(calc((1 - var(--v)) * 100%));
  opacity: 0.4; transition: opacity var(--dur-instant) var(--ease-out) }
${S} .sp-slot.is-at .sp-fill { opacity: 1 }
${S} .sp-read { position: absolute; left: 0; top: 4px; display: grid; padding: 6px 10px; border-radius: var(--r-surface); white-space: nowrap;
  background: var(--glass-bg); -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)); backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--highlight), var(--shadow-float); pointer-events: none; will-change: transform }
${S} .sp-read span { font-size: 12px; line-height: 16px; color: var(--fg-muted) }
${S} .sp-read b { font-size: 13px; font-weight: 500; line-height: 18px }
${S} .sp-axis { display: flex; justify-content: space-between; margin-top: 6px; font-size: 12px; line-height: 16px; color: var(--fg-muted) }
@container (min-width: 520px) {
  ${S} .sp { width: 480px; padding: 16px 16px 12px }
  ${S} .sp-chart { height: 168px; margin-top: 16px }
  ${S} .sp-bars { gap: 6px }
  ${S} .sp-axis { margin-top: 8px }
}
`,
    mount(host, ctx) {
      const id = "fs-sp-" + ++uid, reduced = ctx.reduced(), sig = { signal: ctx.signal }, n = RUNS.length;
      const total = RUNS.reduce((a, b) => a + b, 0);
      host.innerHTML = `
<div class="sp">
  <div class="sp-head"><div><b id="${id}-t">Agent runs</b><span>Last 14 days</span></div><div class="sp-total"><b>${fmt(total)}</b><span>runs</span></div></div>
  <div class="sp-chart" role="slider" tabindex="0" aria-labelledby="${id}-t" aria-valuemin="1" aria-valuemax="${n}">
    <div class="sp-bars" aria-hidden="true">${RUNS.map((r) => `<span class="sp-slot"><span class="sp-fill" style="--v:${(r / MAX).toFixed(3)}"></span></span>`).join("")}</div>
    <div class="sp-read" aria-hidden="true"><span></span><b></b></div>
  </div>
  <div class="sp-axis" aria-hidden="true"><span>${DAYS[0]}</span><span>Today</span></div>
</div>`;
      const chart = host.querySelector(".sp-chart"), read = host.querySelector(".sp-read"), slots = [...host.querySelectorAll(".sp-slot")];
      const day = read.querySelector("span"), val = read.querySelector("b");
      let at = -1;

      const W = () => chart.clientWidth;
      const centre = (i) => ((i + 0.5) / n) * W();
      function place(x) {
        const w = W(), rw = read.offsetWidth;
        const i = Math.max(0, Math.min(n - 1, Math.floor((x / w) * n)));
        const left = Math.max(0, Math.min(w - rw, x - rw / 2));
        read.style.transform = `translateX(${left.toFixed(2)}px)`;
        if (i !== at) {
          if (at >= 0) slots[at].classList.remove("is-at");
          at = i; slots[i].classList.add("is-at");
          day.textContent = DAYS[i]; val.textContent = fmt(RUNS[i]) + " runs";
          chart.setAttribute("aria-valuenow", String(i + 1));
          chart.setAttribute("aria-valuetext", DAYS[i] + ", " + fmt(RUNS[i]) + " runs");
          /* The readout's width follows its words, so place it again with the new width. */
          const rw2 = read.offsetWidth; if (rw2 !== rw) read.style.transform = `translateX(${Math.max(0, Math.min(w - rw2, x - rw2 / 2)).toFixed(2)}px)`;
        }
      }
      const x = ctx.spring(0, place, { duration: 0.2, bounce: 0 });
      x.jump(centre(n - 1));

      /* The hand: the readout follows it 1:1, and settles on the nearest day when it lets go. */
      const local = (e) => e.clientX - chart.getBoundingClientRect().left;
      let held = false;
      chart.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || held) { takeOver(); x.jump(Math.max(0, Math.min(W(), local(e)))); } }, sig);
      chart.addEventListener("pointerdown", (e) => { takeOver(); held = true; x.jump(local(e)); }, sig);
      const settle = () => { held = false; x.set(centre(at)); };
      for (const t of ["pointerup", "pointercancel", "pointerleave"]) chart.addEventListener(t, settle, sig);
      chart.addEventListener("keydown", (e) => {
        const k = e.key;
        const j = k === "ArrowRight" || k === "ArrowUp" ? at + 1 : k === "ArrowLeft" || k === "ArrowDown" ? at - 1 : k === "Home" ? 0 : k === "End" ? n - 1 : null;
        if (j === null) return;
        e.preventDefault(); takeOver(); x.set(centre(Math.max(0, Math.min(n - 1, j))));
      }, sig);

      /* The self-run: the readout walks the fortnight a day at a time, then rests on today, until a hand arrives. */
      let ghost = !reduced, timer = 0, step = 0;
      function walk() {
        if (!ghost) return;
        x.set(centre(step));
        const last = step === n - 1;
        step = last ? 0 : step + 1;
        timer = ctx.after(last ? 2400 : 520, walk);
      }
      function takeOver() { if (!ghost) return; ghost = false; clearTimeout(timer); }
      ctx.onHand(takeOver);
      if (!reduced) timer = ctx.after(1200, walk);

      /* The card's two rows settle from above and land, once. */
      if (!reduced) [host.querySelector(".sp-head"), chart].forEach((el, i) => {
        el.style.opacity = "0";
        ctx.after(i * 40, () => ctx.spring(-8, (y) => { el.style.transform = `translateY(${y.toFixed(2)}px)`; el.style.opacity = String(Math.min(1, 1 + y / 8)); }, { duration: 0.35, bounce: 0.12 }).set(0));
      });

      const ro = new ResizeObserver(() => { if (!held) x.jump(centre(at)); });
      ro.observe(chart);
      return { destroy() { ro.disconnect(); x.stop(); } };
    },
  });
})();
