/* Fader, after litterthanlit/components, redesigned in Press.
   The product underneath is a project's autoscaling: how many instances each service runs. One card: the setting's
   name and its one main switch (Autoscaling, On or Off, the view's one accent fill), and a row per service (Web, API,
   Worker), each a slider set into the card: a slot that fills to the value and a cap riding in it. While autoscaling
   is on, the values are set from outside and the caps travel there on the motor, a slower spring with no bounce; take
   a cap and the motor lets go, it follows your hand 1:1, and the row says Manual. Near the default (4 instances, the
   longer notch) the cap holds a moment before it lets the hand pull clear; a double press sends it home on the motor.
   Each value is said in words: "6 instances". Removed: the console, the ridged cap, the engraved scale, the LCD,
   decibels and the mix; the automation became autoscaling, Touch mode became Manual. */
(function () {
  const MIN = 1, MAX = 24, HOME = 4, CATCH = 0.45, RELEASE = 1.1, DOUBLE = 320, CAP = 12;
  const MARKS = [1, 8, 16, 24];
  const MOTOR = { duration: 0.45, bounce: 0 }, SETTLE = { duration: 0.2, bounce: 0 };
  const SERVICES = [{ key: "web", label: "Web" }, { key: "api", label: "API" }, { key: "worker", label: "Worker" }];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const frac = (v) => (v - MIN) / (MAX - MIN);
  const words = (n) => n + (n === 1 ? " instance" : " instances");
  /* Traffic over a day, compressed: the morning rise, a lunch dip, the evening peak. */
  const load = (t, lag) => { const u = t - lag; return 0.5 + 0.32 * Math.sin(u * 0.55) + 0.18 * Math.sin(u * 1.3 + 1); };
  const want = { web: (t) => Math.round(3 + 14 * load(t, 0)), api: (t) => Math.round(2 + 11 * load(t, 0.5)), worker: (t) => Math.round(2 + 6 * load(t, 1.4)) };

  FlatPlayer.register({
    slug: "fader",
    title: "Fader",
    tagline: "Autoscaling sets each service until you take one.",
    css: `
.fs-fader .fd { width: min(100%, 440px); font-family: var(--font); user-select: none; -webkit-user-select: none }
.fs-fader .fd-card { background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); padding: 16px 16px 8px }
.fs-fader .fd-head { display: flex; align-items: center; justify-content: space-between; gap: 12px }
.fs-fader .fd-title { min-width: 0 }
.fs-fader .fd-title b { display: block; font-size: 14px; font-weight: 500; line-height: 20px; color: var(--fg) }
.fs-fader .fd-title span { display: block; font-size: 13px; line-height: 20px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-fader .fd-switch { all: unset; box-sizing: border-box; position: relative; flex: none; width: 72px; height: 32px; border-radius: var(--r-control); background: var(--tray); box-shadow: var(--tray-shade); cursor: pointer; -webkit-tap-highlight-color: transparent }
.fs-fader .fd-switch:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-fader .fd-switch .w { position: absolute; top: 0; bottom: 0; width: 36px; display: grid; place-items: center; font-size: 12px; font-weight: 500; color: var(--fg) }
.fs-fader .fd-switch .w-on { left: 0 } .fs-fader .fd-switch .w-off { right: 0 }
.fs-fader .fd-switch .k { position: absolute; top: 2px; left: 2px; width: 34px; height: 28px; border-radius: calc(var(--r-control) - 2px); background: var(--block); box-shadow: var(--highlight), var(--block-lift);
  transition: transform var(--dur-responsive) var(--ease-responsive), background-color var(--dur-instant) var(--ease-out) }
.fs-fader .fd-switch[aria-checked="true"] .k { transform: translateX(34px); background: var(--accent) }
.fs-fader .fd-switch:active .k { box-shadow: var(--highlight), var(--block-press) }
.fs-fader .fd-switch:active { transform: scale(var(--press-scale)) }
.fs-fader .fd-switch { transition: transform var(--dur-instant) var(--ease-out) }
.fs-fader .fd-rows { margin-top: 12px }
.fs-fader .fd-row { padding: 12px 0 8px; box-shadow: 0 -1px 0 var(--line) }
.fs-fader .fd-line { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 13px; line-height: 20px }
.fs-fader .fd-name { font-weight: 500; color: var(--fg) }
.fs-fader .fd-val { color: var(--fg); white-space: nowrap; font-variant-numeric: tabular-nums }
.fs-fader .fd-val span { color: var(--fg-muted) }
.fs-fader .fd-slider { position: relative; height: 36px; margin-top: 2px; cursor: pointer; touch-action: pan-y; border-radius: var(--r-control) }
.fs-fader .fd-slider:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-fader .fd-slot { position: absolute; left: 0; right: 0; top: 10px; height: 10px; border-radius: var(--r-control); background: var(--slot); box-shadow: var(--slot-shade); overflow: hidden }
.fs-fader .fd-fill { position: absolute; inset: 0; background: var(--slot-fill); will-change: transform }
.fs-fader .fd-cap { position: absolute; left: 0; top: 3px; width: ${CAP}px; height: 24px; border-radius: var(--r-control); background: var(--cap); box-shadow: var(--cap-lift); will-change: transform }
.fs-fader .fd-cap::after { content: ""; position: absolute; left: 50%; top: 7px; bottom: 7px; width: 1px; translate: -0.5px 0; background: var(--cap-grip) }
.fs-fader .fd-slider.is-held .fd-cap { background: var(--cap-held); box-shadow: var(--cap-press) }
.fs-fader .fd-notch { position: absolute; top: 29px; width: 1px; height: 4px; background: var(--notch); translate: -0.5px 0 }
.fs-fader .fd-notch.home { height: 7px; background: var(--notch-home) }
.fs-fader.is-tile .fd { width: min(100%, 300px) }
.fs-fader.is-tile .fd-card { padding: 12px 12px 4px }
.fs-fader.is-tile .fd-title span { display: none }
.fs-fader.is-tile .fd-rows { margin-top: 8px }
.fs-fader.is-tile .fd-row { padding: 6px 0 2px }
.fs-fader.is-tile .fd-slider { height: 30px; margin-top: 0 }
.fs-fader.is-tile .fd-slot { top: 8px } .fs-fader.is-tile .fd-cap { top: 1px } .fs-fader.is-tile .fd-notch { display: none }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), on = (el, t, f) => el.addEventListener(t, f, { signal: S });
      const uid = "fd-" + Math.random().toString(36).slice(2, 7);
      host.innerHTML = `
<div class="fd">
  <div class="fd-card">
    <div class="fd-head">
      <div class="fd-title"><b id="${uid}-t">Autoscaling</b><span>Harbor · production</span></div>
      <button type="button" class="fd-switch" role="switch" aria-labelledby="${uid}-t"><span class="w w-on" aria-hidden="true">On</span><span class="w w-off" aria-hidden="true">Off</span><span class="k" aria-hidden="true"></span></button>
    </div>
    <div class="fd-rows"></div>
  </div>
  <p class="sr-only" aria-live="polite"></p>
</div>`;
      const sw = host.querySelector(".fd-switch"), rowsEl = host.querySelector(".fd-rows"), live = host.querySelector("[aria-live]");
      let auto = !reduced, selfRun = !reduced, time = 0, downTarget = null;

      const rows = SERVICES.map(({ key, label }) => {
        const row = document.createElement("div");
        row.className = "fd-row";
        row.innerHTML = `<div class="fd-line"><span class="fd-name" id="${uid}-${key}">${label}</span><span class="fd-val" aria-hidden="true"></span></div>
<div class="fd-slider" role="slider" tabindex="0" aria-labelledby="${uid}-${key}" aria-valuemin="${MIN}" aria-valuemax="${MAX}">
  <div class="fd-slot"><span class="fd-fill"></span></div>
  ${MARKS.concat(HOME).map((m) => `<span class="fd-notch${m === HOME ? " home" : ""}" style="left: calc(${CAP / 2}px + ${frac(m).toFixed(4)} * (100% - ${CAP}px))"></span>`).join("")}
  <span class="fd-cap"></span>
</div>`;
        rowsEl.appendChild(row);
        const el = row.querySelector(".fd-slider"), fill = row.querySelector(".fd-fill"), cap = row.querySelector(".fd-cap"), val = row.querySelector(".fd-val");
        const r = { key, label, el, val, value: HOME, manual: !auto, drag: null, last: { at: -Infinity } };
        r.paint = (v) => {
          r.shown = v;
          const w = el.clientWidth || 1, x = frac(clamp(v, MIN, MAX)) * (w - CAP);
          cap.style.transform = `translateX(${x.toFixed(2)}px)`;
          fill.style.transform = `translateX(${(x + CAP / 2 - w).toFixed(2)}px)`;
        };
        r.motor = ctx.spring(HOME, r.paint, MOTOR);
        r.settle = ctx.spring(HOME, r.paint, SETTLE);
        r.pos = HOME; r.shown = HOME;
        return r;
      });

      function say(r) {
        r.val.innerHTML = words(r.value) + ` <span>· ${r.manual ? "Manual" : "Auto"}</span>`;
        r.el.setAttribute("aria-valuenow", String(r.value));
        r.el.setAttribute("aria-valuetext", words(r.value) + ", " + (r.manual ? "manual" : "set by autoscaling"));
      }
      /* Values from outside ride the motor; the hand's land where the hand is. */
      function set(r, v, how) {
        v = clamp(Math.round(v), MIN, MAX);
        const changed = v !== r.value;
        r.value = v; say(r);
        if (how === "motor") { r.settle.stop(); r.motor.jump(r.shown); r.motor.set(v); r.pos = v; }
        else if (how === "settle") { r.motor.stop(); r.settle.jump(r.shown); r.settle.set(v); r.pos = v; }
        return changed;
      }
      function own(r) { if (!r.manual) { r.manual = true; say(r); live.textContent = r.label + " is manual"; } }
      function paintSwitch() { sw.setAttribute("aria-checked", auto ? "true" : "false"); }
      function setAuto(next, quiet) {
        auto = next; paintSwitch();
        rows.forEach((r) => { r.manual = !auto; say(r); });
        if (auto) rows.forEach((r) => set(r, want[r.key](time), reduced ? "jump" : "motor"));
        if (auto && reduced) rows.forEach((r) => { r.pos = r.value; r.paint(r.value); });
        if (!quiet) live.textContent = auto ? "Autoscaling on" : "Autoscaling off, every service is manual";
      }

      ctx.every(500, () => {
        if (!auto) return;
        time += 0.5;
        rows.forEach((r) => {
          if (r.manual || r.drag) return;
          const v = want[r.key](time);
          if (v !== r.value) { set(r, v, reduced ? "jump" : "motor"); if (reduced) { r.pos = v; r.paint(v); } }
        });
      });

      /* The first hand ends the demo for good: autoscaling turns off unless that hand is on its switch. */
      window.addEventListener("pointerdown", (e) => { downTarget = e.target; }, { capture: true, signal: S });
      window.addEventListener("keydown", (e) => { downTarget = e.target; }, { capture: true, signal: S });
      ctx.onHand(() => { if (!selfRun) return; selfRun = false; if (auto && !(downTarget && sw.contains(downTarget))) setAuto(false); });
      on(sw, "click", () => setAuto(!auto));

      rows.forEach((r) => {
        const el = r.el;
        on(el, "keydown", (e) => {
          const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 4, PageDown: -4 }[e.key];
          const next = d !== undefined ? r.value + d : e.key === "Home" ? MIN : e.key === "End" ? MAX : null;
          if (next === null) return;
          e.preventDefault(); own(r); set(r, next, "settle");
        });
        on(el, "pointerdown", (e) => {
          if (e.button !== 0 || r.drag) return;
          el.setPointerCapture(e.pointerId);
          own(r);
          const dbl = e.timeStamp - r.last.at < DOUBLE; r.last = { at: dbl ? -Infinity : e.timeStamp };
          if (dbl) { set(r, HOME, "motor"); return; }
          const box = el.getBoundingClientRect(), travel = box.width - CAP;
          const at = (cx) => MIN + clamp((cx - box.left - CAP / 2) / travel, 0, 1) * (MAX - MIN);
          const capX = box.left + frac(r.shown) * travel;
          el.classList.add("is-held");
          let from;
          if (e.clientX >= capX - 8 && e.clientX <= capX + CAP + 8) { r.motor.stop(); r.settle.stop(); from = r.shown; r.pos = from; }
          else { from = at(e.clientX); r.settle.stop(); r.motor.jump(r.shown); r.motor.set(from); r.pos = from; set(r, from, "none"); }
          r.drag = { id: e.pointerId, x: e.clientX, from, travel, caught: Math.round(from) === HOME };
        });
        on(el, "pointermove", (e) => {
          const d = r.drag; if (!d || d.id !== e.pointerId) return;
          let raw = clamp(d.from + ((e.clientX - d.x) / d.travel) * (MAX - MIN), MIN, MAX);
          const off = Math.abs(raw - HOME);
          if (d.caught && off <= RELEASE) raw = HOME;
          else if (!d.caught && off <= CATCH) { d.caught = true; raw = HOME; }
          else d.caught = false;
          r.motor.stop(); r.settle.stop(); r.pos = raw; r.paint(raw);
          set(r, raw, "none");
        });
        const end = (e) => {
          const d = r.drag; if (!d || d.id !== e.pointerId) return;
          r.drag = null; el.classList.remove("is-held");
          set(r, r.pos, "settle");
          live.textContent = r.label + ", " + words(r.value);
        };
        on(el, "pointerup", end); on(el, "pointercancel", end);
      });
      const ro = new ResizeObserver(() => rows.forEach((r) => r.paint(r.pos))); ro.observe(rowsEl); S.addEventListener("abort", () => ro.disconnect());

      /* Power-up: under reduced motion a still, manual setting; otherwise autoscaling runs from the morning. */
      const still = { web: 6, api: 4, worker: 3 };
      rows.forEach((r) => { const v = reduced ? still[r.key] : HOME; r.value = v; r.pos = v; r.motor.jump(v); say(r); });
      paintSwitch();
      if (auto) ctx.after(300, () => { if (auto) rows.forEach((r) => { if (!r.manual) set(r, want[r.key](time), "motor"); }); });

      if (!reduced && host.animate) {
        [host.querySelector(".fd-head"), ...host.querySelectorAll(".fd-row")].forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
            { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));
      }
      return { destroy() { rows.forEach((r) => { r.motor.stop(); r.settle.stop(); }); } };
    },
  });
})();
