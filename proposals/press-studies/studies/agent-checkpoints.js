/* Checkpoints, in Press: a session's changes, one checkpoint each, oldest at the top, and a way back. Picking where to
   go back to is a choice, so the checkpoint you pick is raised out of the card as a block; every checkpoint after it
   (what rewinding would undo) sinks, cut into the card, and the files it would put back are listed under it. Each
   change carries its weight as depth: five small cells per checkpoint, the lines it added as raised cells and the lines
   it removed as cells cut in, so a big rewrite and a one-line fix read apart without colour. Rewind (the one accent)
   presses the sunk checkpoints down and they fall away; one quiet line keeps them, with Redo, which settles them back.
   The list is one tab stop: Up and Down pick, Home and End go to the ends. */
(function () {
  const CPS = [
    { name: "Add a failing test for the total", files: [["src/cart.test.ts", 24, 0]] },
    { name: "Round each line, not the total", files: [["src/cart.ts", 12, 4]] },
    { name: "Move tax into its own module", files: [["src/cart.ts", 6, 18], ["src/tax.ts", 25, 0]] },
    { name: "Rename <code>total</code> to <code>grandTotal</code>", say: "Rename total to grandTotal", files: [["src/cart.ts", 3, 3], ["src/checkout.tsx", 4, 4], ["src/receipt.tsx", 2, 2]] },
    { name: "Format prices with <code>Intl</code>", say: "Format prices with Intl", files: [["src/format.ts", 16, 22], ["src/receipt.tsx", 3, 5]] },
    { name: "Update the receipt snapshot", files: [["src/receipt.test.tsx.snap", 40, 38]] },
  ];
  CPS.forEach((c) => {
    c.say = c.say || c.name;
    c.add = c.files.reduce((a, f) => a + f[1], 0); c.del = c.files.reduce((a, f) => a + f[2], 0);
    const t = c.add + c.del, n = t < 12 ? 2 : t < 30 ? 3 : t < 60 ? 4 : 5;
    c.cells = Math.round((n * c.add) / t); c.cuts = n - c.cells;
  });
  const base = (p) => p.split("/").pop();
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-checkpoints",
    title: "Checkpoints",
    tagline: "Every change the agent made, and a way back.",
    css: `
.fs-agent-checkpoints .ck { width: min(100%, 520px); min-width: 0; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 16px; display: grid; gap: 12px; font-family: var(--font); -webkit-user-select: none; user-select: none }
.fs-agent-checkpoints .ck-in { animation: ck-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes ck-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-checkpoints .ck-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 0 4px }
.fs-agent-checkpoints .ck-head b { font-size: 14px; font-weight: 500; line-height: 20px }
.fs-agent-checkpoints .ck-head span { font-size: 13px; line-height: 20px; color: var(--fg-muted); white-space: nowrap; font-variant-numeric: tabular-nums }
.fs-agent-checkpoints code { font: 400 0.93em var(--mono) }

.fs-agent-checkpoints .ck-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; outline: none; border-radius: var(--r-control) }
.fs-agent-checkpoints .ck-list:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-checkpoints .cp { position: relative; display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; align-items: center; column-gap: 10px; min-height: 52px; padding: 6px 10px 6px 8px;
  border-radius: var(--r-control); cursor: pointer;
  transition: transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
.fs-agent-checkpoints .cp::after { content: ""; position: absolute; left: 8px; right: 8px; bottom: -1px; height: 1px; background: var(--line); pointer-events: none; transition: opacity var(--dur-instant) var(--ease-out) }
.fs-agent-checkpoints .cp:last-child::after, .fs-agent-checkpoints .cp.is-pick::after, .fs-agent-checkpoints .cp:has(+ .is-pick)::after,
.fs-agent-checkpoints .cp.is-undo::after { opacity: 0 }
.fs-agent-checkpoints .cp:hover { background: var(--surface-2) }
.fs-agent-checkpoints .cp.is-pick { background: var(--block); box-shadow: var(--highlight), var(--block-lift); z-index: 1 }
.fs-agent-checkpoints .cp.is-undo { background: var(--slot); box-shadow: var(--cut-shade) }
.fs-agent-checkpoints .cp.is-undo .cp-name, .fs-agent-checkpoints .cp.is-undo .cp-n { color: var(--fg-muted) }
.fs-agent-checkpoints .cp.is-press { transform: scale(var(--press-scale)) }
.fs-agent-checkpoints .cp.is-fall { opacity: 0; transform: translateY(8px) scale(var(--press-scale));
  transition: transform var(--dur-exit-expressive) var(--ease-out), opacity var(--dur-exit-expressive) var(--ease-out) }
.fs-agent-checkpoints .cp.is-above { opacity: 0; transform: translateY(-8px); transition: none }
.fs-agent-checkpoints .cp[hidden] { display: none }
.fs-agent-checkpoints .cp-n { align-self: start; padding-top: 2px; font-size: 12px; line-height: 18px; color: var(--fg-muted); font-variant-numeric: tabular-nums; text-align: right }
.fs-agent-checkpoints .cp-text { display: grid; min-width: 0 }
.fs-agent-checkpoints .cp-name { font-size: 14px; line-height: 20px; color: var(--fg); transition: color var(--dur-instant) var(--ease-out) }
.fs-agent-checkpoints .cp-files { font: 400 12px/18px var(--mono); color: var(--fg-muted); overflow-wrap: anywhere }
.fs-agent-checkpoints .cp-side { display: grid; justify-items: end; gap: 4px }
.fs-agent-checkpoints .cp-now { font-size: 12px; font-weight: 500; line-height: 16px; color: var(--fg-muted) }
.fs-agent-checkpoints .cp-stat { display: flex; align-items: center; gap: 8px }
.fs-agent-checkpoints .cp-num { font-size: 12px; line-height: 16px; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap; min-width: 52px; text-align: right }

/* The weight of a change: raised cells for lines added, cells cut in for lines removed, flat for the rest. */
.fs-agent-checkpoints .wt { display: flex; gap: 3px }
.fs-agent-checkpoints .wt i { width: 8px; height: 8px; border-radius: 2px; box-shadow: inset 0 0 0 1px var(--line) }
.fs-agent-checkpoints .wt i.a { background: var(--cap); box-shadow: var(--cap-lift) }
.fs-agent-checkpoints .wt i.d { background: color-mix(in oklab, var(--fg) 14%, transparent); box-shadow: inset 0 1px 1.5px rgba(0, 0, 0, 0.3) }

/* What a rewind undoes, said once, under the list. */
.fs-agent-checkpoints .ck-after { display: grid; gap: 12px }
.fs-agent-checkpoints .ck-gone { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; padding: 0 4px 0 38px; font-size: 13px; color: var(--fg-muted) }
.fs-agent-checkpoints .ck-gone[hidden] { display: none }
.fs-agent-checkpoints .ck-what { display: grid; gap: 6px; padding: 12px 4px 0; box-shadow: 0 -1px 0 var(--line) }
.fs-agent-checkpoints .ck-what p { margin: 0; font-size: 13px; line-height: 18px; color: var(--fg-muted) }
.fs-agent-checkpoints .ck-what p b { font-weight: 500; color: var(--fg) }
.fs-agent-checkpoints .ck-files { list-style: none; margin: 0; padding: 0; display: grid }
.fs-agent-checkpoints .ck-files li { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 3px 0; font-size: 12px; line-height: 18px }
.fs-agent-checkpoints .ck-files code { color: var(--fg); overflow-wrap: anywhere; min-width: 0 }
.fs-agent-checkpoints .ck-files span { flex: none; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-checkpoints .ck-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 0 4px }

.fs-agent-checkpoints .btn { all: unset; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 14px; border-radius: var(--r-control); cursor: pointer;
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font); white-space: nowrap; -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-agent-checkpoints .btn:hover { background: var(--surface-2) }
.fs-agent-checkpoints .btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-checkpoints .btn:not([disabled]):active, .fs-agent-checkpoints .btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-checkpoints .btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
.fs-agent-checkpoints .btn[data-tone="accent"]:hover { background: var(--accent-hover) }
.fs-agent-checkpoints .btn[disabled] { cursor: default; background: var(--surface-2); color: var(--fg-disabled); box-shadow: 0 0 0 1px var(--line) }
.fs-agent-checkpoints .btn.sm { height: 28px; padding: 0 10px; font-size: 12px }

.fs-agent-checkpoints.is-tile .ck { width: min(100%, 310px); padding: 10px; gap: 6px }
.fs-agent-checkpoints.is-tile .ck-head span, .fs-agent-checkpoints.is-tile .cp-files, .fs-agent-checkpoints.is-tile .cp-num, .fs-agent-checkpoints.is-tile .cp-now,
.fs-agent-checkpoints.is-tile .ck-what, .fs-agent-checkpoints.is-tile .ck-gone { display: none }
.fs-agent-checkpoints.is-tile .cp { min-height: 0; padding: 4px 8px 4px 4px; column-gap: 6px; grid-template-columns: 14px minmax(0, 1fr) auto }
.fs-agent-checkpoints.is-tile .cp-name { font-size: 12px; line-height: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-checkpoints.is-tile .cp-n { font-size: 11px; padding-top: 0 }
.fs-agent-checkpoints.is-tile .ck-foot .btn { height: 28px; font-size: 12px; padding: 0 12px }
@container (max-width: 420px) { .fs-agent-checkpoints .ck { padding: 12px } .fs-agent-checkpoints .cp-num { min-width: 0 } .fs-agent-checkpoints .cp-stat { flex-direction: column-reverse; align-items: flex-end; gap: 4px } .fs-agent-checkpoints .ck-gone { padding-left: 4px } }
@media (forced-colors: active) { .fs-agent-checkpoints .cp.is-pick, .fs-agent-checkpoints .wt i, .fs-agent-checkpoints .btn { border: 1px solid CanvasText } .fs-agent-checkpoints .cp.is-undo { border: 1px dashed CanvasText } }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), on = (el, t, f) => el.addEventListener(t, f, { signal: S });
      const id = "ck" + ++uid;
      host.innerHTML = `
<section class="ck" aria-labelledby="${id}">
  <div class="ck-head ck-in" style="--i:0"><b id="${id}">Checkpoints</b><span></span></div>
  <ol class="ck-list ck-in" style="--i:1" role="listbox" tabindex="0" aria-labelledby="${id}">${CPS.map((c, i) => `<li class="cp" role="option" id="${id}-o${i}">
    <span class="cp-n" aria-hidden="true">${i + 1}</span>
    <span class="cp-text"><span class="cp-name">${c.name}</span><span class="cp-files">${c.files.map((f) => base(f[0])).join(", ")}</span></span>
    <span class="cp-side"><span class="cp-now"></span><span class="cp-stat"><span class="wt" aria-hidden="true">${Array.from({ length: 5 }, (_, k) => `<i class="${k < c.cells ? "a" : k < c.cells + c.cuts ? "d" : ""}"></i>`).join("")}</span>
      <span class="cp-num">+${c.add} −${c.del}</span></span></span></li>`).join("")}</ol>
  <div class="ck-after ck-in" style="--i:2">
    <div class="ck-gone" hidden><span></span><button type="button" class="btn sm">Redo</button></div>
    <div class="ck-what"><p></p><ul class="ck-files"></ul></div>
    <div class="ck-foot"><button type="button" class="btn ck-rewind"></button></div>
  </div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const list = $(".ck-list"), opts = [...list.children], meta = $(".ck-head span"), after = $(".ck-after");
      const gone = $(".ck-gone"), goneText = gone.querySelector("span"), redoBtn = gone.querySelector("button");
      const whatP = $(".ck-what p"), files = $(".ck-files"), rewindBtn = $(".ck-rewind"), live = $("[role=status]");
      if (reduced) host.querySelectorAll(".ck-in").forEach((el) => (el.style.animation = "none"));
      let now = CPS.length - 1, pick = now, last = null, busy = false, handed = false, timers = [];
      const later = (ms, fn) => { const t = ctx.after(ms, fn); timers.push(t); return t; };
      const plural = (k, w) => `${k} ${w}${k === 1 ? "" : "s"}`;

      /* The files a span of checkpoints touched, with the lines each added and removed. */
      function touched(from, to) {
        const m = new Map();
        for (let i = from; i <= to; i++) CPS[i].files.forEach(([p, a, d]) => { const v = m.get(p) || [0, 0]; m.set(p, [v[0] + a, v[1] + d]); });
        return [...m];
      }
      function paint() {
        opts.forEach((o, i) => {
          o.hidden = i > now;
          o.classList.toggle("is-pick", i === pick);
          o.classList.toggle("is-undo", i > pick && i <= now);
          o.setAttribute("aria-selected", String(i === pick));
          const c = CPS[i];
          o.querySelector(".cp-now").textContent = i === now ? "Now" : "";
          o.setAttribute("aria-label", `${i + 1}. ${c.say}. ${c.files.map((f) => base(f[0])).join(", ")}. ${c.add} lines added, ${c.del} removed${i === now ? ". Now" : i > pick ? ". Rewinding undoes this" : ""}`);
        });
        list.setAttribute("aria-activedescendant", `${id}-o${pick}`);
        meta.textContent = `${plural(now + 1, "checkpoint")} · 14 min`;
        const undo = now - pick;
        if (undo > 0) {
          const t = touched(pick + 1, now);
          whatP.innerHTML = `<b>Rewind to ${pick + 1}</b> undoes ${plural(undo, "checkpoint")} and puts ${plural(t.length, "file")} back.`;
          files.innerHTML = t.map(([p, [a, d]]) => `<li><code>${p}</code><span aria-label="${a} added and ${d} removed lines undone">+${a} −${d}</span></li>`).join("");
          rewindBtn.disabled = false; rewindBtn.dataset.tone = "accent"; rewindBtn.textContent = `Rewind to ${pick + 1}`;
        } else {
          whatP.innerHTML = last ? `Rewound to ${now + 1}. ${plural(last.files.length, "file")} went back.` : "Pick a checkpoint to see what rewinding to it undoes.";
          files.innerHTML = last ? last.files.map(([p]) => `<li><code>${p}</code><span>Reverted</span></li>`).join("") : "";
          rewindBtn.disabled = true; delete rewindBtn.dataset.tone; rewindBtn.textContent = "Rewind";
        }
        gone.hidden = !last;
        if (last) goneText.textContent = `${plural(last.to - last.from + 1, "checkpoint")} undone`;
      }
      function choose(i, say) {
        i = Math.max(0, Math.min(now, i));
        if (i === pick) return;
        pick = i; paint();
        if (say) live.textContent = now - pick ? `${pick + 1}, ${CPS[pick].say}. Rewinding undoes ${plural(now - pick, "checkpoint")}.` : `${pick + 1}, ${CPS[pick].say}. Now.`;
      }

      /* Everything below the list moves to its new place from where it was, so nothing jumps. */
      function flip(change) {
        const y0 = after.getBoundingClientRect().top;
        change();
        if (reduced || !after.animate) return;
        const d = y0 - after.getBoundingClientRect().top;
        if (d) after.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)" });
      }
      function rewind() {
        if (busy || pick >= now) return;
        busy = true;
        const from = pick + 1, to = now, sunk = opts.slice(from, to + 1);
        const fin = () => {
          flip(() => {
            sunk.forEach((o) => o.classList.remove("is-press", "is-fall"));
            last = { from, to, files: touched(from, to).map(([p]) => [p]) };
            now = pick; paint();
          });
          busy = false;
          live.textContent = `Rewound to ${now + 1}. ${plural(last.files.length, "file")} reverted. Redo is ready.`;
          if (document.activeElement === rewindBtn || document.activeElement === document.body) redoBtn.focus({ preventScroll: true });
        };
        if (reduced) { fin(); return; }
        sunk.forEach((o) => o.classList.add("is-press"));
        later(110, () => sunk.slice().reverse().forEach((o, k) => later(k * 40, () => o.classList.add("is-fall"))));
        later(110 + sunk.length * 40 + 263, fin);
      }
      function redo() {
        if (busy || !last) return;
        const back = opts.slice(last.from, last.to + 1), to = last.to;
        flip(() => { now = to; pick = to; last = null; paint(); });
        if (!reduced) back.forEach((o, k) => { o.classList.add("is-above"); o.getBoundingClientRect(); later(k * 40, () => o.classList.remove("is-above")); });
        live.textContent = `Redone. Now at ${now + 1}, ${CPS[now].say}.`;
        if (document.activeElement === redoBtn || document.activeElement === document.body) list.focus({ preventScroll: true });
      }

      on(list, "click", (e) => { const o = e.target.closest(".cp"); if (o && !o.hidden) { choose(opts.indexOf(o), true); list.focus({ preventScroll: true }); } });
      on(list, "keydown", (e) => {
        const to = { ArrowUp: pick - 1, ArrowDown: pick + 1, Home: 0, End: now }[e.key];
        if (to !== undefined) { e.preventDefault(); choose(to, true); }
      });
      on(rewindBtn, "click", rewind);
      on(redoBtn, "click", redo);
      ctx.onHand(() => { handed = true; host.querySelectorAll(".is-down").forEach((b) => b.classList.remove("is-down")); });

      /* The ghost walks back a checkpoint at a time, rewinds, then redoes, and again with another. */
      const press = (b, fn) => { b.classList.add("is-down"); later(120, () => { b.classList.remove("is-down"); fn(); }); };
      const TARGETS = [2, 3, 1];
      let round = 0;
      function ghost() {
        if (handed) return;
        const target = TARGETS[round++ % TARGETS.length];
        let at = 900;
        for (let i = now - 1; i >= target; i--) { const k = i; later(at, () => { if (!handed) choose(k); }); at += 420; }
        later(at + 1100, () => { if (!handed) press(rewindBtn, rewind); });
        later(at + 3600, () => { if (!handed) press(redoBtn, redo); });
        later(at + 5600, ghost);
      }
      if (reduced) { pick = 2; paint(); }
      else { paint(); ghost(); }
      return { destroy() { timers.forEach(clearTimeout); } };
    },
  });
})();
