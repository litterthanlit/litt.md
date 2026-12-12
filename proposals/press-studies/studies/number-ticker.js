/* Number Ticker, after litterthanlit/components, redesigned in Press: a team plan's seats. You set the seats with a
   stepper (the count cut in, its − and + raised blocks you press), and the monthly total rolls to its new figure,
   digit by digit from the right, a stagger apart, on the responsive spring with no bounce: forward through 9 to 0
   when it grows, as a counter carries, back when it shrinks. The figure is 18px, the one title size; nothing is
   larger. Update plan is the one accent fill, and lies flat until there is something to update. Intl.NumberFormat
   does the currency. The card settles from above once; a ghost adds and removes seats until a hand arrives. */
(function () {
  const S = ".fs-number-ticker";
  const PRICE = 14.5, MIN = 1, MAX = 99;
  const FIGURES = Array.from({ length: 20 }, (_, i) => String(i % 10)); // two turns, so a digit can carry either way
  const ROLL = { duration: 0.2, bounce: 0 };
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const MINUS = "−";
  let uid = 0;

  FlatPlayer.register({
    slug: "number-ticker",
    title: "Number Ticker",
    tagline: "Set the seats; the total rolls to its new figure.",
    css: `
${S} .nt { width: min(100%, 420px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 4px 20px; text-align: left }
${S} .nt-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 0 }
${S} .nt-row + .nt-row { border-top: 1px solid var(--line) }
${S} .nt-name { display: grid; gap: 2px; min-width: 0 }
${S} .nt-name b { font-weight: 500 }
${S} .nt-name span, ${S} .nt-note { color: var(--fg-muted); font-size: 13px }
${S} .nt-step { display: flex; align-items: center; gap: 4px; flex: none }
${S} .nt-key { width: 32px; height: 32px; padding: 0; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift); display: grid; place-items: center; cursor: pointer; -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
${S} .nt-key svg { width: 12px; height: 12px; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; fill: none }
${S} .nt-key:hover { background: color-mix(in oklab, var(--block), var(--fg) 4%) }
${S} .nt-key:active, ${S} .nt-key.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
${S} .nt-key:disabled { background: var(--surface-2); color: var(--fg-disabled); box-shadow: inset 0 0 0 1px var(--line); transform: none; cursor: default }
${S} .nt-field { width: 52px; height: 32px; padding: 0; border: 0; border-radius: var(--r-control); background: var(--cut); color: var(--fg);
  box-shadow: inset 0 0 0 1px var(--line-control), var(--cut-shade); font: 500 14px/1 var(--font); text-align: center; font-variant-numeric: tabular-nums;
  -moz-appearance: textfield; appearance: textfield }
${S} .nt-field::-webkit-inner-spin-button, ${S} .nt-field::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0 }
${S} .nt-field:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
${S} .nt-total { display: grid; justify-items: end; gap: 2px; flex: none }
${S} .nt-num { margin: 0; display: flex; height: 24px; font: 500 18px/24px var(--font); letter-spacing: -0.015em; font-variant-numeric: tabular-nums }
${S} .nt-digit { position: relative; display: inline-block; height: 24px; overflow: hidden }
${S} .nt-digit > i { visibility: hidden; font-style: normal }
${S} .nt-strip { position: absolute; inset: 0 0 auto; display: flex; flex-direction: column; text-align: center; will-change: transform }
${S} .nt-strip span { height: 24px }
${S} .nt-per { color: var(--fg-muted); font-size: 13px; white-space: nowrap }
${S} .nt-note { min-width: 0 }
${S} .nt-go { flex: none; height: 32px; padding: 0 12px; border: 0; border-radius: var(--r-control); background: var(--accent); color: var(--accent-fg);
  font: 500 13px/1 var(--font); white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent;
  box-shadow: inset 0 1px 0 color-mix(in oklab, white 22%, transparent), 0 0 0 1px color-mix(in oklab, var(--accent) 55%, transparent),
    0 0 24px color-mix(in oklab, var(--accent) var(--glow-strength), transparent);
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
${S} .nt-go:hover { background: var(--accent-hover) }
${S} .nt-go:active { transform: scale(var(--press-scale)) }
${S} .nt-go:disabled { background: var(--surface-2); color: var(--fg-disabled); box-shadow: inset 0 0 0 1px var(--line); transform: none; cursor: default }
@container (max-width: 360px) {
  ${S} .nt { padding: 0 16px }
  ${S} .nt-row { padding: 12px 0 }
}
`,
    mount(host, ctx) {
      const id = "nt" + ++uid;
      host.innerHTML = `
<div class="nt">
  <div class="nt-row" data-settle>
    <label class="nt-name" for="${id}-f"><b>Seats</b><span>Team plan</span></label>
    <div class="nt-step">
      <button type="button" class="nt-key" data-by="-1" aria-label="Remove a seat" tabindex="-1"><svg viewBox="0 0 12 12"><path d="M2.5 6h7"/></svg></button>
      <input class="nt-field" id="${id}-f" type="number" inputmode="numeric" min="${MIN}" max="${MAX}" value="12">
      <button type="button" class="nt-key" data-by="1" aria-label="Add a seat" tabindex="-1"><svg viewBox="0 0 12 12"><path d="M2.5 6h7M6 2.5v7"/></svg></button>
    </div>
  </div>
  <div class="nt-row" data-settle>
    <span class="nt-name"><b>Monthly total</b><span class="nt-per"></span></span>
    <p class="nt-num"><span class="sr-only nt-said"></span><span class="nt-digits" aria-hidden="true" style="display:contents"></span></p>
  </div>
  <div class="nt-row" data-settle>
    <span class="nt-note"></span>
    <button type="button" class="nt-go">Update plan</button>
  </div>
  <p class="sr-only nt-live" aria-live="polite"></p>
</div>`;
      const $ = (s) => host.querySelector(s);
      const field = $(".nt-field"), digitsEl = $(".nt-digits"), said = $(".nt-said"), live = $(".nt-live");
      const per = $(".nt-per"), note = $(".nt-note"), go = $(".nt-go");
      const minus = $('[data-by="-1"]'), plus = $('[data-by="1"]');
      if (ctx.tile) { field.tabIndex = -1; go.tabIndex = -1; }

      /* Each digit is a strip of figures in a window as tall as a line, keyed from the right, so digits stay put when
         the figure grows a place. */
      const digits = new Map();
      function makeDigit(order) {
        const el = document.createElement("span");
        el.className = "nt-digit";
        el.innerHTML = "<i>0</i>";
        const strip = document.createElement("span");
        strip.className = "nt-strip";
        strip.innerHTML = FIGURES.map((f) => "<span>" + f + "</span>").join("");
        el.appendChild(strip);
        const d = { el, order, at: 0, target: 0, timer: 0 };
        d.spring = ctx.spring(0, (pos) => {
          d.at = pos;
          strip.style.transform = "translateY(" + (-pos * 5).toFixed(3) + "%)";
          if (pos === d.target && pos >= 10) { d.target = pos - 10; d.spring.jump(pos - 10); } // fold back onto the first turn
        }, ROLL);
        d.roll = (figure, dir) => {
          clearTimeout(d.timer);
          const from = Math.round(d.at) % 10;
          if (from === figure && Math.abs(d.at - Math.round(d.at)) < 0.01) return;
          if (ctx.reduced()) { d.target = figure; d.spring.jump(figure); return; }
          const start = dir < 0 && figure > from ? from + 10 : from;
          const to = dir > 0 && figure < from ? figure + 10 : figure;
          if (start !== from) d.spring.jump(start);
          d.timer = ctx.after(d.order * 40, () => { d.target = to; d.spring.set(to); });
        };
        return d;
      }

      const current = { seats: 12 };
      let seats = 12, total = seats * PRICE, saved = false, sayT = 0, savedT = 0;

      function paintDigits(dir, first) {
        const text = money.format(total);
        said.textContent = text + " a month";
        const chars = text.split("");
        const count = chars.filter((c) => /\d/.test(c)).length;
        let seen = 0;
        const nodes = [], keep = new Set();
        for (const c of chars) {
          if (!/\d/.test(c)) { const s = document.createElement("span"); s.textContent = c; nodes.push(s); continue; }
          const fromRight = count - seen++;
          keep.add(fromRight);
          let d = digits.get(fromRight);
          if (!d) {
            d = makeDigit(fromRight - 1); digits.set(fromRight, d);
            if (!first && !ctx.reduced()) d.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
          }
          d.next = Number(c);
          nodes.push(d.el);
        }
        for (const [k, d] of digits) if (!keep.has(k)) { d.spring.stop(); clearTimeout(d.timer); digits.delete(k); }
        digitsEl.replaceChildren(...nodes);
        if (!first) for (const d of digits.values()) d.roll(d.next, dir);
      }

      function paintNote() {
        const diff = (seats - current.seats) * PRICE;
        go.disabled = diff === 0;
        if (saved) note.textContent = "Saved for the next invoice.";
        else if (diff === 0) note.textContent = "Billed on the 1st.";
        else note.textContent = (diff > 0 ? "+" : MINUS) + money.format(Math.abs(diff)) + " a month";
      }

      function set(n, from) {
        n = Math.max(MIN, Math.min(MAX, Math.round(Number(n) || MIN)));
        const before = total;
        seats = n; total = n * PRICE; saved = false;
        if (from !== "field") field.value = String(n);
        minus.disabled = n <= MIN; plus.disabled = n >= MAX;
        per.textContent = n + " × " + money.format(PRICE);
        if (total !== before) paintDigits(total > before ? 1 : -1);
        paintNote();
        clearTimeout(sayT);
        sayT = ctx.after(500, () => (live.textContent = n + " seats, " + money.format(total) + " a month"));
      }

      for (const k of [minus, plus]) {
        k.addEventListener("click", () => set(seats + Number(k.dataset.by)), { signal: ctx.signal });
      }
      field.addEventListener("input", () => { if (field.value !== "") set(field.value, "field"); }, { signal: ctx.signal });
      field.addEventListener("change", () => set(field.value), { signal: ctx.signal });
      go.addEventListener("click", () => {
        current.seats = seats; saved = true; paintNote();
        live.textContent = "Plan updated to " + seats + " seats";
        clearTimeout(savedT);
        savedT = ctx.after(2400, () => { saved = false; paintNote(); });
      }, { signal: ctx.signal });

      // The figure mounts at zero and rolls to the total on the first frame; the card settles from above, once.
      per.textContent = seats + " × " + money.format(PRICE);
      paintDigits(1, true); paintNote();
      requestAnimationFrame(() => { if (!ctx.signal.aborted) for (const d of digits.values()) d.roll(d.next, 1); });
      if (!ctx.reduced()) host.querySelectorAll("[data-settle]").forEach((el, i) =>
        el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
          { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));

      // A ghost sets the seats: up a few, down one, a beat apart, never past 10 to 16; the first hand stops it.
      let ghost = !ctx.reduced(), k = 0;
      const plan = [1, 1, 1, -1, 1, -1, -1, -1];
      const tick = ctx.every(1500, () => {
        if (!ghost) return;
        const by = plan[k++ % plan.length], key = by > 0 ? plus : minus;
        key.classList.add("is-down");
        ctx.after(120, () => key.classList.remove("is-down"));
        set(seats + by);
      });
      ctx.onHand(() => { ghost = false; clearInterval(tick); });

      return { destroy() { for (const d of digits.values()) { d.spring.stop(); clearTimeout(d.timer); } } };
    },
  });
})();
