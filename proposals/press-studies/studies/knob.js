/* Knob, after litterthanlit/components, redesigned in Press: an agent's settings. Coder, an agent in Harbor, has two
   dials: Effort (how long it thinks at each step) and Budget (what one run may spend). Each dial is a raised cap you
   turn, inside a slot that fills along its arc, with a notch at every step it stops on. The presets sit in a tray, the
   chosen one raised out of it. Picking a preset turns both dials to it on the spring, one after the other, lighting
   each notch as they pass it; a hand takes a dial at once (drag up or down, scroll, or the arrow keys), follows the
   hand one to one, holds where it is let go and settles onto the nearest step, and the tray reads Custom. Budget keeps
   the original's log taper, so the small sums get the fine steps. Under the dials, one line says what the two mean
   together. Only the indicator turns: the cap's light stays where the light is. */
(function () {
  const S = ".fs-knob";
  const DIALS = [
    { key: "effort", label: "Effort", steps: [0, 1, 2, 3, 4], say: (n) => `${EFFORT[n].w} · thinks up to ${EFFORT[n].t}`, short: (n) => `${EFFORT[n].w} · ${EFFORT[n].t}` },
    { key: "budget", label: "Budget", steps: [0.5, 1, 2, 3, 5, 8, 12, 20], say: (n) => `${money(n)} a run`, short: (n) => `${money(n)} a run` }, // log taper
  ];
  const PRESETS = [
    { key: "quick", label: "Quick", v: { effort: 0, budget: 1 } },
    { key: "balanced", label: "Balanced", v: { effort: 1, budget: 3 } },
    { key: "thorough", label: "Thorough", v: { effort: 3, budget: 12 } },
    { key: "custom", label: "Custom" },
  ];
  const EFFORT = [
    { w: "Low", t: "10s", cost: 0.05 }, { w: "Medium", t: "30s", cost: 0.15 }, { w: "High", t: "2m", cost: 0.5 },
    { w: "Very high", t: "5m", cost: 1.2 }, { w: "Max", t: "10m", cost: 2.5 },
  ];
  const money = (n) => "$" + n.toFixed(2);
  const SWEEP = 270, PX = 14, STAGGER = 90; // degrees, px of drag per step, ms between dials on a recall
  const SETTLE = { duration: 529, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)" };
  const C = 2 * Math.PI * 40, ARC = (C * SWEEP) / 360;
  const angle = (f) => -SWEEP / 2 + SWEEP * f; // 0 to 1 along the arc, in degrees from the top
  const pt = (deg, r) => { const a = (deg * Math.PI) / 180; return [50 + r * Math.sin(a), 50 - r * Math.cos(a)].map((n) => n.toFixed(2)); };
  let uid = 0;

  FlatPlayer.register({
    slug: "knob",
    title: "Knob",
    tagline: "An agent\u2019s effort and budget, on two dials.",
    css: `
${S} .kn { width: min(100%, 440px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); padding: 16px 20px 20px }
${S} .kn-title { margin: 0; font: 500 18px/28px var(--font); letter-spacing: -0.015em }
${S} .kn-sub { margin: 0; color: var(--fg-muted); font-size: 13px; line-height: 20px }
${S} .kn-tray { position: relative; display: grid; grid-template-columns: repeat(${PRESETS.length}, minmax(0, 1fr)); height: 32px; padding: 2px; margin-top: 16px;
  border-radius: var(--r-control); background: var(--tray); box-shadow: var(--tray-shade) }
${S} .kn-seg { position: relative; z-index: 1; border: 0; background: none; padding: 0 4px; font: 500 13px var(--font); color: var(--fg-muted); cursor: pointer;
  border-radius: calc(var(--r-control) - 2px); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  transition: color var(--dur-instant) var(--ease-out) }
${S} .kn-seg:hover, ${S} .kn-seg[aria-checked="true"] { color: var(--fg) }
${S} .kn-seg:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
${S} .kn-block { position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / ${PRESETS.length}); border-radius: calc(var(--r-control) - 2px);
  background: var(--block); box-shadow: var(--block-lift); translate: calc(var(--i, 0) * 100%) 0;
  transition: translate var(--dur-responsive) var(--ease-responsive), scale var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
${S} .kn-tray:has(.kn-seg:active) .kn-block { scale: var(--press-scale); box-shadow: var(--block-press) }
${S} .kn-dials { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 20px }
${S} .kn-dial { display: grid; justify-items: center; gap: 8px; min-width: 0 }
${S} .kn-knob { position: relative; width: 120px; aspect-ratio: 1; touch-action: none; cursor: ns-resize; border-radius: 50%; outline: none }
${S} .kn-knob:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
${S} .kn-knob svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible }
${S} .kn-track { fill: none; stroke: var(--slot); stroke-width: 7; stroke-linecap: round }
${S} .kn-fill { fill: none; stroke: var(--slot-fill); stroke-width: 7; stroke-linecap: round }
${S} .kn-notch { stroke: var(--notch); stroke-width: 1.5; stroke-linecap: round; transition: stroke var(--dur-instant) var(--ease-out) }
${S} .kn-notch.is-lit { stroke: var(--notch-home) }
${S} .kn-cap { position: absolute; inset: 24%; border-radius: 50%; background: var(--cap); box-shadow: var(--cap-lift);
  transition: scale var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
${S} .kn-knob.is-held .kn-cap { scale: var(--press-scale); background: var(--cap-held); box-shadow: var(--cap-press) }
${S} .kn-hand { position: absolute; inset: 24%; pointer-events: none }
${S} .kn-hand::before { content: ""; position: absolute; left: 50%; top: 10%; width: 2px; height: 22%; margin-left: -1px; border-radius: 1px; background: var(--fg) }
${S} .kn-label { font-size: 12px; font-weight: 600; color: var(--fg-muted); line-height: 16px }
${S} .kn-line { margin: 16px 0 0; padding-top: 12px; box-shadow: 0 -1px 0 var(--line); font-size: 13px; line-height: 20px; color: var(--fg-muted); text-align: center; text-wrap: balance }
${S} .kn-value { font-size: 14px; font-weight: 500; line-height: 22px; margin-top: -6px }
@media (forced-colors: active) { ${S} .kn-cap, ${S} .kn-tray, ${S} .kn-block { border: 1px solid CanvasText } ${S} .kn-fill { stroke: Highlight } ${S} .kn-hand::before { background: CanvasText } }
@container (max-width: 360px) {
  ${S} .kn { padding: 14px 14px 16px }
  ${S} .kn-knob { width: 104px }
}
${S}.is-tile .kn { padding: 12px 14px 12px }
${S}.is-tile .kn-title { font-size: 14px; line-height: 22px }
${S}.is-tile .kn-sub { display: none }
${S}.is-tile .kn-tray { margin-top: 8px }
${S}.is-tile .kn-dials { margin-top: 10px }
${S}.is-tile .kn-knob { width: 92px }
${S}.is-tile .kn-dial { gap: 4px }
${S}.is-tile .kn-value { margin-top: -4px }
${S}.is-tile .kn-line { display: none }
`,
    mount(host, ctx) {
      const id = "kn" + ++uid;
      const dialSvg = (d) => {
        const n = d.steps.length - 1;
        const notches = d.steps.map((_, i) => { const a = angle(i / n); const [x1, y1] = pt(a, 47), [x2, y2] = pt(a, 51); return `<line class="kn-notch" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join("");
        return `<svg viewBox="0 0 100 100" aria-hidden="true">
  <circle class="kn-track" cx="50" cy="50" r="40" stroke-dasharray="${ARC.toFixed(2)} ${C.toFixed(2)}" transform="rotate(135 50 50)"/>
  <circle class="kn-fill" cx="50" cy="50" r="40" stroke-dasharray="0 ${C.toFixed(2)}" transform="rotate(135 50 50)"/>
  ${notches}
</svg><span class="kn-cap"></span><span class="kn-hand"></span>`;
      };
      host.innerHTML = `
<section class="kn" aria-labelledby="${id}-t">
  <h3 class="kn-title" id="${id}-t">Coder</h3>
  <p class="kn-sub">An agent in Harbor. It writes and fixes code in its pull requests.</p>
  <div class="kn-tray" role="radiogroup" aria-label="Preset">
    <span class="kn-block" aria-hidden="true"></span>
    ${PRESETS.map((p) => `<button class="kn-seg" type="button" role="radio" aria-checked="false" data-p="${p.key}">${p.label}</button>`).join("")}
  </div>
  <div class="kn-dials">
    ${DIALS.map((d) => `<div class="kn-dial" data-d="${d.key}">
      <div class="kn-knob" role="slider" tabindex="0" aria-labelledby="${id}-${d.key}" aria-valuemin="${d.steps[0]}" aria-valuemax="${d.steps[d.steps.length - 1]}">${dialSvg(d)}</div>
      <span class="kn-label" id="${id}-${d.key}">${d.label}</span>
      <span class="kn-value" aria-hidden="true"></span>
    </div>`).join("")}
  </div>
  <p class="kn-line"></p>
  <p class="sr-only" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const on = (el, type, fn, o) => el.addEventListener(type, fn, Object.assign({ signal: ctx.signal }, o));
      const tray = $(".kn-tray"), block = $(".kn-block"), live = $("[aria-live]");
      const segs = [...host.querySelectorAll(".kn-seg")];
      const custom = { effort: 1, budget: 3 };
      let preset = "balanced";

      const dials = DIALS.map((d) => {
        const el = host.querySelector(`[data-d="${d.key}"]`);
        const knob = el.querySelector(".kn-knob"), fill = el.querySelector(".kn-fill"), hand = el.querySelector(".kn-hand");
        const notches = [...el.querySelectorAll(".kn-notch")], value = el.querySelector(".kn-value");
        const n = d.steps.length - 1;
        const dial = { d, knob, n, i: 0, f: 0 };
        /* f is where the indicator is, in steps (a float while it moves); i is the step it says. */
        dial.draw = (f) => {
          dial.f = f;
          const t = Math.max(0, Math.min(1, f / n));
          fill.setAttribute("stroke-dasharray", `${(ARC * t).toFixed(2)} ${C.toFixed(2)}`);
          hand.style.transform = `rotate(${angle(t).toFixed(2)}deg)`;
          notches.forEach((x, k) => x.classList.toggle("is-lit", k <= Math.round(f)));
          const i = Math.max(0, Math.min(n, Math.round(f)));
          if (i !== dial.shown) {
            dial.shown = i;
            const v = d.steps[i];
            value.textContent = d.short(v);
            knob.setAttribute("aria-valuenow", String(v));
            knob.setAttribute("aria-valuetext", d.say(v));
            if (dials.length === DIALS.length) sayLine();
          }
        };
        dial.spring = ctx.spring(0, dial.draw, { duration: 0.35, bounce: 0 });
        if (ctx.tile) knob.tabIndex = -1;
        return dial;
      });
      if (ctx.tile) segs.forEach((s) => (s.tabIndex = -1));
      const lineEl = $(".kn-line");
      /* What the two settings mean together, in one line. */
      function sayLine() {
        if (dials.some((x) => x.shown === undefined)) return;
        const e = EFFORT[dials[0].d.steps[dials[0].shown]], b = dials[1].d.steps[dials[1].shown];
        const n = Math.max(1, Math.floor(b / e.cost));
        lineEl.textContent = `About ${n} step${n === 1 ? "" : "s"} a run, each thinking up to ${e.t}, then it stops at ${money(b)} and asks.`;
      }
      const stepOf = (dial, v) => dial.d.steps.indexOf(v);

      function paintTray() {
        const k = PRESETS.findIndex((p) => p.key === preset);
        block.style.setProperty("--i", k);
        segs.forEach((s, j) => { s.setAttribute("aria-checked", String(j === k)); s.tabIndex = ctx.tile ? -1 : j === k ? 0 : -1; });
      }
      /* A recall turns each dial to its value on the spring, one after the other. */
      function recall(key, say) {
        preset = key; paintTray();
        const vals = key === "custom" ? custom : PRESETS.find((p) => p.key === key).v;
        dials.forEach((dial, j) => {
          const to = stepOf(dial, vals[dial.d.key]);
          dial.i = to;
          if (j === 0 || ctx.reduced()) dial.spring.set(to);
          else ctx.after(STAGGER, () => dial.i === to && dial.spring.set(to));
        });
        if (say) live.textContent = `${PRESETS.find((p) => p.key === key).label}: effort ${DIALS[0].say(vals.effort)}, budget ${DIALS[1].say(vals.budget)}`;
      }
      /* A hand on a dial makes the setting Custom. */
      function byHand(dial, i, say) {
        i = Math.max(0, Math.min(dial.n, i));
        dial.i = i;
        custom.effort = dials[0].d.steps[dials[0].i]; custom.budget = dials[1].d.steps[dials[1].i];
        if (preset !== "custom") { preset = "custom"; paintTray(); }
        if (say) live.textContent = `${dial.d.label} ${dial.d.say(dial.d.steps[i])}`;
      }

      segs.forEach((s, j) => {
        on(s, "click", () => { stopGhost(); recall(PRESETS[j].key, true); });
        on(s, "keydown", (e) => {
          const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!dir) return;
          e.preventDefault();
          const k = (j + dir + segs.length) % segs.length;
          segs[k].focus(); recall(PRESETS[k].key, true);
        });
      });
      for (const dial of dials) {
        const { knob } = dial;
        let start = null;
        on(knob, "pointerdown", (e) => {
          if (e.button !== 0) return;
          stopGhost();
          dial.spring.stop();
          start = { y: e.clientY, x: e.clientX, f: dial.f };
          knob.classList.add("is-held");
          knob.setPointerCapture(e.pointerId);
          knob.focus({ preventScroll: true });
          e.preventDefault();
        });
        on(knob, "pointermove", (e) => {
          if (!start) return;
          const f = Math.max(-0.3, Math.min(dial.n + 0.3, start.f + (start.y - e.clientY + (e.clientX - start.x)) / PX));
          dial.spring.jump(f);
          const i = Math.round(Math.max(0, Math.min(dial.n, f)));
          if (i !== dial.i) byHand(dial, i, false);
        });
        const end = () => {
          if (!start) return;
          start = null;
          knob.classList.remove("is-held");
          byHand(dial, Math.round(Math.max(0, Math.min(dial.n, dial.f))), true);
          dial.spring.set(dial.i);
        };
        on(knob, "pointerup", end); on(knob, "pointercancel", end);
        on(knob, "keydown", (e) => {
          const big = Math.max(2, Math.round(dial.n / 4));
          const to = { ArrowUp: dial.i + 1, ArrowRight: dial.i + 1, ArrowDown: dial.i - 1, ArrowLeft: dial.i - 1,
            PageUp: dial.i + big, PageDown: dial.i - big, Home: 0, End: dial.n }[e.key];
          if (to === undefined) return;
          e.preventDefault();
          byHand(dial, to, true);
          dial.spring.set(dial.i);
        });
        on(knob, "wheel", (e) => {
          e.preventDefault();
          stopGhost();
          byHand(dial, dial.i + (e.deltaY < 0 ? 1 : -1), true);
          dial.spring.set(dial.i);
        }, { passive: false });
      }

      /* The ghost recalls the presets in turn until a hand arrives. */
      const TOUR = ["thorough", "quick", "balanced"];
      let ghost = !ctx.reduced(), gt = 0, g = 0;
      function stopGhost() { if (!ghost) return; ghost = false; clearInterval(gt); }
      ctx.onHand(stopGhost);

      block.style.transition = "none";
      paintTray();
      dials.forEach((dial) => { const i = stepOf(dial, PRESETS[1].v[dial.d.key]); dial.i = i; dial.spring.jump(i); });
      requestAnimationFrame(() => (block.style.transition = ""));
      if (!ctx.reduced()) {
        host.querySelectorAll(".kn-title, .kn-sub, .kn-tray, .kn-dial").forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: i * 40, fill: "backwards" }, SETTLE)));
        ctx.after(900, () => { if (ghost) recall(TOUR[g++ % TOUR.length], false); });
        gt = ctx.every(2600, () => { if (ghost) recall(TOUR[g++ % TOUR.length], false); });
      }
      return { destroy() { clearInterval(gt); dials.forEach((d) => d.spring.stop()); } };
    },
  });
})();
