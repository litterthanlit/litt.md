/* Review changes, in Press: what an agent changed, laid out for you to decide, where depth is the decision. The files
   sit in a tray (you pick one), the chosen file raised out of it. Each hunk of its diff stands raised as a block while
   it waits for you; Accept presses it down flush with the card (it becomes the file), Reject sinks it and cuts it in,
   folded to one line, kept as it was. Lines read without colour: a + or − in their own column, the line number beside,
   and only a quiet tint. Apply (the one accent) waits until nothing is left to decide; then the diff resolves into the
   new file: removed lines leave, added lines lose their mark. A ghost reviews until a hand arrives (accepts, rejects the
   stray grace-period change, applies); after that, Review again starts over. A, R and U answer the hunk you are in. */
(function () {
  const L = (k, t) => [k, t];
  const FILES = [
    { name: "refunds.ts", path: "src/billing/refunds.ts", hunks: [
      { name: "imports", start: 1, note: "Days, and the new prorate", lines: [
        L(" ", 'import { Invoice } from "./types";'), L("-", 'import { monthsLeft } from "./dates";'),
        L("+", 'import { daysLeft } from "./dates";'), L("+", 'import { prorate } from "./prorate";')] },
      { name: "GRACE_DAYS", start: 9, note: "Drops the grace period", lines: [
        L(" ", "// Refunds inside the grace period are full."), L("-", "const GRACE_DAYS = 3;"), L("+", "const GRACE_DAYS = 0;")] },
      { name: "refundFor()", start: 42, note: "By days left, not months", lines: [
        L(" ", "export function refundFor(invoice: Invoice, at: Date) {"),
        L("-", "  const months = monthsLeft(invoice.period, at);"), L("-", "  return invoice.total * (months / 12);"),
        L("+", "  const days = daysLeft(invoice.period, at);"), L("+", "  return prorate(invoice.total, days, invoice.period.days);"),
        L(" ", "}")] },
    ] },
    { name: "prorate.ts", path: "src/billing/prorate.ts", hunks: [
      { name: "prorate()", start: 1, note: "New file", lines: [
        L("+", "export function prorate(total: number, days: number, of: number) {"),
        L("+", "  const share = Math.min(1, Math.max(0, days / of));"),
        L("+", "  return Math.round(total * share * 100) / 100;"), L("+", "}")] },
    ] },
    { name: "refunds.test.ts", path: "src/billing/refunds.test.ts", hunks: [
      { name: 'describe("refundFor")', start: 18, note: "One new test", lines: [
        L(" ", 'describe("refundFor", () => {'), L("+", '  it("refunds by day, not by month", () => {'),
        L("+", "    const inv = invoice({ total: 300, days: 30 });"), L("+", "    expect(refundFor(inv, day(20))).toBe(100);"),
        L("+", "  });")] },
    ] },
  ];
  const count = (h, k) => h.lines.filter((l) => l[0] === k).length;
  const span = (h) => { const n = h.lines.filter((l) => l[0] !== "-").length; return h.start + "–" + (h.start + n - 1); };
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const PLUS = "+", MINUS = "−";
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-diff",
    title: "Review changes",
    tagline: "An agent's changes, where depth is your decision.",
    css: `
.fs-agent-diff .df { position: relative; width: min(100%, 780px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 16px; -webkit-user-select: none; user-select: none }
.fs-agent-diff .df-in { animation: df-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes df-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-diff .df-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; min-width: 0 }
.fs-agent-diff .df-head h3 { margin: 0; font: 500 14px/22px var(--font) }
.fs-agent-diff .df-head span { font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-diff .df-body { display: grid; grid-template-columns: 212px minmax(0, 1fr); gap: 16px; align-items: start }
/* The files: a choice, so a tray, the chosen one raised out of it (radius 8 less its 4px inset). */
.fs-agent-diff .df-files { display: grid; gap: 2px; padding: 4px; border-radius: var(--r-surface); background: var(--tray); box-shadow: var(--tray-shade) }
.fs-agent-diff .df-file { all: unset; box-sizing: border-box; display: grid; gap: 1px; padding: 7px 10px; border-radius: var(--r-control); cursor: pointer; min-width: 0;
  transition: background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-responsive) var(--ease-responsive), transform var(--dur-instant) var(--ease-out) }
.fs-agent-diff .df-file:hover:not([aria-selected="true"]) { background: color-mix(in oklab, var(--fg) 4%, transparent) }
.fs-agent-diff .df-file[aria-selected="true"] { background: var(--block); box-shadow: var(--highlight), var(--block-lift) }
.fs-agent-diff .df-file:active { transform: scale(var(--press-scale)) }
.fs-agent-diff .df-file:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px }
.fs-agent-diff .df-file code { font: 400 12px/18px var(--mono); letter-spacing: -0.02em; color: var(--fg) }
.fs-agent-diff .df-file span { font-size: 12px; line-height: 16px; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-agent-diff .df-path { display: none; margin: 0; font-size: 12px; line-height: 18px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-diff .df-path code { font: 400 12px/18px var(--mono); letter-spacing: -0.02em; color: var(--fg); overflow-wrap: anywhere }
.fs-agent-diff .df-panel { display: grid; gap: 8px; min-width: 0 }
.fs-agent-diff .df-hunks { display: grid; gap: 10px; align-content: start; min-width: 0; min-height: 372px }
.fs-agent-diff .df-hunks.is-swap > * { animation: df-swap var(--dur-responsive) var(--ease-responsive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes df-swap { from { opacity: 0; transform: translateY(4px) } }
/* A hunk: raised while it waits for you, flush once accepted, cut in and folded once rejected. */
.fs-agent-diff .df-hunk { min-width: 0; border-radius: var(--r-surface); background: var(--block); box-shadow: var(--highlight), var(--block-lift); outline: none;
  transition: background-color var(--dur-responsive) var(--ease-responsive), box-shadow var(--dur-responsive) var(--ease-responsive), transform var(--dur-responsive) var(--ease-responsive) }
.fs-agent-diff .df-hunk[data-state="accepted"] { background: var(--surface-1); box-shadow: 0 0 0 1px var(--line) }
.fs-agent-diff .df-hunk[data-state="rejected"] { background: var(--df-cut); box-shadow: var(--cut-shade) }
.fs-agent-diff { --df-cut: var(--surface-2) }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .fs-agent-diff { --df-cut: var(--cut) } }
:root[data-theme="dark"] .fs-agent-diff { --df-cut: var(--cut) }
.fs-agent-diff .df-hunk.is-sink { transform: scale(0.99) }
.fs-agent-diff .df-hh { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 12px; padding: 8px 8px 8px 12px; min-height: 48px; box-sizing: border-box }
.fs-agent-diff .df-ht { display: contents }
.fs-agent-diff .df-ht code { grid-area: 1 / 1; align-self: end; font: 500 12px/18px var(--mono); letter-spacing: -0.02em; overflow-wrap: anywhere }
.fs-agent-diff .df-ht span { grid-area: 2 / 1; align-self: start; font-size: 12px; line-height: 16px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-diff .df-hunk[data-state="rejected"] .df-ht code { color: var(--fg-muted) }
.fs-agent-diff .df-acts { grid-area: 1 / 2 / 3 / 3; display: flex; align-items: center; gap: 8px }
.fs-agent-diff .df-word { font-size: 13px; font-weight: 500; color: var(--fg-muted) }
.fs-agent-diff .df-word:empty { display: none }
.fs-agent-diff .df-code { margin: 0; padding: 4px 0 6px; box-shadow: inset 0 1px 0 var(--line); font: 400 12px/18px var(--mono); letter-spacing: -0.02em; min-width: 0;
  transition: opacity var(--dur-responsive) var(--ease-responsive) }
.fs-agent-diff .df-hunk[data-state="rejected"] .df-code { display: none }
.fs-agent-diff .df-hunk.is-fold .df-code { opacity: 0; transition: opacity var(--dur-exit-responsive) var(--ease-out) }
.fs-agent-diff .df-l { display: grid; grid-template-columns: 34px 16px minmax(0, 1fr); padding-right: 12px; transition: background-color var(--dur-instant) var(--ease-out), opacity var(--dur-exit-responsive) var(--ease-out), transform var(--dur-responsive) var(--ease-responsive) }
.fs-agent-diff .df-l[data-k="+"] { background: color-mix(in oklab, var(--success) var(--df-tint), transparent) }
.fs-agent-diff .df-l[data-k="-"] { background: color-mix(in oklab, var(--danger) var(--df-tint), transparent) }
.fs-agent-diff .df-l[data-k="-"] .df-t { color: var(--fg-muted) }
.fs-agent-diff .df-l.is-out { opacity: 0 }
.fs-agent-diff { --df-tint: 9% }
.fs-agent-diff .df-n { text-align: right; padding-right: 8px; color: var(--fg-muted); opacity: 0.7; font-variant-numeric: tabular-nums }
.fs-agent-diff .df-s { text-align: center; color: var(--fg-muted); transition: opacity var(--dur-instant) var(--ease-out) }
.fs-agent-diff .df-l[data-k="+"] .df-s, .fs-agent-diff .df-l[data-k="-"] .df-s { color: var(--fg); font-weight: 500 }
.fs-agent-diff .df-t { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0 }
.fs-agent-diff .df-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: 32px; min-width: 0 }
.fs-agent-diff .df-say { flex: 1 1 200px; min-width: 0; font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-diff .df-btns { display: flex; gap: 8px; margin-left: auto }
.fs-agent-diff .df-btn { all: unset; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 12px;
  border-radius: var(--r-control); background: var(--block); color: var(--fg); box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer; white-space: nowrap;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
.fs-agent-diff .df-btn:hover { background: var(--surface-2) }
.fs-agent-diff .df-btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-diff .df-btn:active, .fs-agent-diff .df-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-diff .df-btn[hidden] { display: none }
.fs-agent-diff .df-btn.is-primary { background: var(--accent); color: var(--accent-fg) }
.fs-agent-diff .df-btn.is-primary:hover { background: var(--accent-hover) }
.fs-agent-diff .df-btn[disabled] { cursor: default; background: var(--surface-2); color: var(--fg-disabled); box-shadow: 0 0 0 1px var(--line); transform: none }
/* Narrow: the files become a row of tabs over the diff, and the chosen file's path and count sit under them. */
@container (max-width: 640px) {
  .fs-agent-diff .df { padding: 16px; gap: 12px }
  .fs-agent-diff .df-body { grid-template-columns: minmax(0, 1fr); gap: 10px }
  .fs-agent-diff .df-files { display: flex; overflow: hidden }
  .fs-agent-diff .df-file { flex: 1 1 auto; justify-items: center; padding: 6px 8px }
  .fs-agent-diff .df-file span { display: none }
  .fs-agent-diff .df-path { display: block }
  .fs-agent-diff .df-hunks { min-height: 0 }
  .fs-agent-diff .df-hh { padding-left: 10px; row-gap: 2px }
  .fs-agent-diff .df-acts { grid-area: 1 / 2 }
  .fs-agent-diff .df-ht span { grid-area: 2 / 1 / 3 / 3 }
  .fs-agent-diff .df-l { grid-template-columns: 28px 14px minmax(0, 1fr); padding-right: 8px }
  .fs-agent-diff .df-code { line-height: 16px; padding: 2px 0 4px }
  .fs-agent-diff .df-head span { display: none }
  .fs-agent-diff:not(.is-tile) .df-hunks { max-height: 392px; overflow-y: auto; overscroll-behavior: contain; padding: 1px 1px 4px; margin: -1px; scrollbar-width: thin }
}
/* The tile: one file's hunks in a window that slides to the one being reviewed. */
.fs-agent-diff.is-tile .df { padding: 12px 14px; gap: 8px; width: min(100%, 320px) }
.fs-agent-diff.is-tile .df-head span, .fs-agent-diff.is-tile .df-path, .fs-agent-diff.is-tile .df-say { display: none }
.fs-agent-diff.is-tile .df-head h3 { font-size: 13px; line-height: 18px }
.fs-agent-diff.is-tile .df-file { padding: 4px 6px } .fs-agent-diff.is-tile .df-file code { font-size: 11px }
.fs-agent-diff.is-tile .df-panel { height: 118px; overflow: hidden } .fs-agent-diff.is-tile .df-hunks { min-height: 0 }
.fs-agent-diff.is-tile .df-hunks { transform: translateY(calc(var(--scroll, 0) * -1px)); transition: transform var(--dur-responsive) var(--ease-responsive); padding: 1px }
.fs-agent-diff.is-tile .df-hh { min-height: 0; padding: 4px 4px 4px 8px; column-gap: 8px }
.fs-agent-diff.is-tile .df-ht span { display: none }
.fs-agent-diff.is-tile .df-btn { height: 26px; padding: 0 8px; font-size: 12px }
.fs-agent-diff.is-tile .df-code { font-size: 11px; line-height: 16px }
.fs-agent-diff.is-tile .df-l { grid-template-columns: 22px 12px minmax(0, 1fr); padding-right: 6px }
.fs-agent-diff.is-tile .df-t { white-space: pre; overflow: hidden }
.fs-agent-diff.is-tile .df-foot { min-height: 26px }
@media (forced-colors: active) { .fs-agent-diff .df-files, .fs-agent-diff .df-hunk, .fs-agent-diff .df-btn { border: 1px solid CanvasText }
  .fs-agent-diff .df-hunk[data-state="rejected"] { border-style: dashed } .fs-agent-diff .df-file[aria-selected="true"] { outline: 2px solid Highlight } }
`,
    mount(host, ctx) {
      const id = "df" + ++uid;
      const files = FILES.map((f) => ({ ...f, hunks: f.hunks.map((h) => ({ ...h, state: "pending" })) }));
      const all = () => files.flatMap((f) => f.hunks);
      const adds = all().reduce((s, h) => s + count(h, "+"), 0), dels = all().reduce((s, h) => s + count(h, "-"), 0);
      host.innerHTML = `
<section class="df" aria-labelledby="${id}">
  <div class="df-head df-in" style="--i:0"><h3 id="${id}">Prorate refunds by day</h3><span>Atlas changed ${files.length} files · ${PLUS}${adds} ${MINUS}${dels}</span></div>
  <div class="df-body">
    <div class="df-files df-in" style="--i:1" role="tablist" aria-label="Changed files">
      ${files.map((f, i) => `<button class="df-file" type="button" role="tab" id="${id}-t${i}" aria-controls="${id}-p"><code>${f.name}</code><span></span></button>`).join("")}
    </div>
    <div class="df-panel df-in" style="--i:2" role="tabpanel" id="${id}-p"><p class="df-path"><code></code> <span></span></p><div class="df-hunks"></div></div>
  </div>
  <div class="df-foot df-in" style="--i:3"><span class="df-say"></span><span class="df-btns"><button class="df-btn df-again" type="button" hidden>Review again</button><button class="df-btn df-apply is-primary" type="button"></button></span></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const tabs = [...host.querySelectorAll(".df-file")], panel = $(".df-panel"), list = $(".df-hunks"), pathEl = $(".df-path code"), pathFact = $(".df-path span");
      const sayEl = $(".df-say"), live = $("[role=status]"), applyBtn = $(".df-apply"), againBtn = $(".df-again");
      const reduced = ctx.reduced();
      if (reduced) host.querySelectorAll(".df-in").forEach((el) => (el.style.animation = "none"));
      let cur = 0, applied = false, handed = false, timers = [];
      const later = (ms, fn) => timers.push(ctx.after(ms, fn));
      const say = (t, quiet) => { sayEl.textContent = t; if (!quiet) live.textContent = t; };
      const left = (f) => (f ? f.hunks : all()).filter((h) => h.state === "pending").length;
      const accepted = () => all().filter((h) => h.state === "accepted").length;
      const fileFact = (f) => {
        const a = f.hunks.reduce((s, h) => s + count(h, "+"), 0), d = f.hunks.reduce((s, h) => s + count(h, "-"), 0), n = left(f);
        const lines = `${PLUS}${a}${d ? " " + MINUS + d : ""}`;
        return lines + " · " + (applied ? "Applied" : n ? n + " to review" : "Reviewed");
      };

      /* Move what changed place on the responsive spring (first, last, invert, play). */
      function flip(els, change) {
        const first = new Map(els.map((el) => [el, el.getBoundingClientRect()]));
        change();
        if (reduced) return;
        els.forEach((el) => {
          if (!el.isConnected) return;
          const a = first.get(el), b = el.getBoundingClientRect(), dy = a.top - b.top;
          if (Math.abs(dy) < 0.5) return;
          el.style.transition = "none"; el.style.transform = `translateY(${dy}px)`; el.getBoundingClientRect();
          el.style.transition = ""; el.style.transform = "";
        });
      }
      function lineHTML(h, applyNow) {
        let n = h.start;
        return h.lines.filter((l) => !(applyNow && h.state === "accepted" && l[0] === "-")).map(([k, t]) => {
          const kk = applyNow && h.state === "accepted" ? " " : k;
          const num = k === "-" ? "" : n++;
          const sign = kk === "+" ? PLUS : kk === "-" ? MINUS : "";
          return `<div class="df-l" data-k="${kk}"><span class="df-n">${num}</span><span class="df-s" aria-hidden="true">${sign}</span><span class="df-t">${k === "-" && kk !== " " ? '<span class="sr-only">Removed: </span>' : k === "+" && kk !== " " ? '<span class="sr-only">Added: </span>' : ""}${esc(t)}</span></div>`;
        }).join("");
      }
      function hunkEl(h, i) {
        const el = document.createElement("div");
        el.className = "df-hunk"; el.setAttribute("role", "group"); el.style.setProperty("--i", i);
        el.setAttribute("aria-labelledby", `${id}-h${i}`);
        el.innerHTML = `<div class="df-hh"><span class="df-ht"><code id="${id}-h${i}"></code><span></span></span>
          <span class="df-acts"><span class="df-word"></span><button class="df-btn df-rej" type="button">Reject</button><button class="df-btn df-acc" type="button">Accept</button><button class="df-btn df-undo" type="button">Undo</button></span></div>
          <div class="df-code">${lineHTML(h, applied)}</div>`;
        el.querySelector("code").textContent = h.name;
        h.el = el;
        el.querySelector(".df-acc").addEventListener("click", () => decide(h, "accepted", true), sig);
        el.querySelector(".df-rej").addEventListener("click", () => decide(h, "rejected", true), sig);
        el.querySelector(".df-undo").addEventListener("click", () => decide(h, "pending", true), sig);
        paintHunk(h);
        return el;
      }
      function paintHunk(h) {
        const el = h.el; if (!el) return;
        el.dataset.state = h.state;
        const a = count(h, "+"), d = count(h, "-");
        el.querySelector(".df-ht span").textContent = h.state === "rejected" ? `Lines ${span(h)} · kept as it was` : `Lines ${span(h)} · ${h.note}`;
        el.querySelector(".df-word").textContent = h.state === "pending" ? "" : applied ? (h.state === "accepted" ? "Applied" : "Rejected") : h.state === "accepted" ? "Accepted" : "Rejected";
        el.querySelector(".df-acc").hidden = el.querySelector(".df-rej").hidden = h.state !== "pending" || applied;
        el.querySelector(".df-undo").hidden = h.state === "pending" || applied;
        el.querySelector(".df-acc").setAttribute("aria-label", `Accept ${h.name}`);
        el.querySelector(".df-rej").setAttribute("aria-label", `Reject ${h.name}`);
        el.querySelector(".df-undo").setAttribute("aria-label", `Undo ${h.name}`);
        el.querySelector(".df-code").setAttribute("aria-label", [d && d + (d === 1 ? " line" : " lines") + " removed", a && a + (a === 1 ? " line" : " lines") + " added"].filter(Boolean).join(", "));
      }
      function paint() {
        tabs.forEach((t, i) => {
          const on = i === cur;
          t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
          t.querySelector("span").textContent = fileFact(files[i]);
          t.setAttribute("aria-label", `${files[i].name}, ${fileFact(files[i]).replace(PLUS, "plus ").replace(MINUS, "minus ")}`);
        });
        const f = files[cur];
        pathEl.textContent = f.path; pathFact.textContent = "· " + fileFact(f);
        panel.setAttribute("aria-labelledby", `${id}-t${cur}`);
        const n = left(), acc = accepted();
        applyBtn.hidden = applied; againBtn.hidden = !applied;
        applyBtn.disabled = n > 0 || acc === 0;
        applyBtn.textContent = acc && !n ? `Apply ${acc} ${acc === 1 ? "change" : "changes"}` : "Apply";
        f.hunks.forEach(paintHunk);
        follow();
      }
      function hint() {
        if (applied) return;
        const n = left();
        if (n) { const here = left(files[cur]); say(here ? `${n} ${n === 1 ? "change" : "changes"} left to review` : `${files[cur].name} reviewed. ${n} left in ${files.filter((f) => left(f)).map((f) => f.name).join(", ")}`, true); }
        else say(accepted() ? "All reviewed. Apply when you are ready" : "Every change rejected. Nothing to apply", true);
      }
      function render(swap) {
        list.textContent = "";
        files[cur].hunks.forEach((h, i) => list.appendChild(hunkEl(h, i)));
        if (swap && !reduced) { list.classList.remove("is-swap"); list.getBoundingClientRect(); list.classList.add("is-swap"); }
        paint();
      }
      list.addEventListener("animationend", (e) => { if (e.target.parentNode === list) list.classList.remove("is-swap"); }, sig);
      /* In the tile, the window slides to the hunk under review. */
      function follow() {
        if (!ctx.tile) {
          if (list.scrollHeight <= list.clientHeight + 1) return;
          const h = files[cur].hunks.find((x) => x.state === "pending");
          if (h && h.el) list.scrollTo({ top: Math.max(0, h.el.offsetTop - list.offsetTop - 1), behavior: reduced ? "auto" : "smooth" });
          return;
        }
        const hs = files[cur].hunks, h = hs.find((x) => x.state === "pending") || hs[hs.length - 1];
        list.style.setProperty("--scroll", h && h.el ? Math.max(0, h.el.offsetTop - list.firstElementChild.offsetTop) : 0);
      }
      function pick(i, focus) {
        if (i === cur) return;
        cur = (i + files.length) % files.length; render(true);
        if (focus) tabs[cur].focus();
        hint();
      }
      function decide(h, state, byHand) {
        if (applied || h.state === state) return;
        const was = h.state, el = h.el, hs = files[cur].hunks.map((x) => x.el);
        const after = () => {
          flip(hs, () => { h.state = state; paint(); });
          live.textContent = state === "pending" ? `${h.name}: back to review` : `${h.name}: ${state}`;
          hint();
          if (byHand) {
            const next = files[cur].hunks.find((x) => x.state === "pending");
            const to = state === "pending" ? el.querySelector(".df-acc") : next ? next.el.querySelector(".df-acc") : el.querySelector(".df-undo");
            to && to.focus();
          }
        };
        if (reduced) { after(); return; }
        if (state === "accepted") { el.classList.add("is-sink"); ctx.after(120, () => el.classList.remove("is-sink")); after(); }
        else if (state === "rejected") { el.classList.add("is-fold"); ctx.after(150, () => { el.classList.remove("is-fold"); after(); }); }
        else if (was === "rejected") { after(); const c = el.querySelector(".df-code"); c.style.opacity = "0"; c.getBoundingClientRect(); c.style.opacity = ""; }
        else after();
      }
      /* Apply: the diff resolves into the new file. Removed lines leave quickly, the rest close up, added lines lose their mark. */
      function apply() {
        if (applied || left() || !accepted()) return;
        const acc = accepted(), rej = all().filter((h) => h.state === "rejected").length;
        const finish = () => {
          const hadFocus = host.contains(document.activeElement);
          applied = true;
          const els = files[cur].hunks.map((h) => h.el);
          flip(els, () => render(false));
          say(`Applied ${acc} ${acc === 1 ? "change" : "changes"} to ${files.filter((f) => f.hunks.some((h) => h.state === "accepted")).length} files${rej ? ", " + rej + " rejected" : ""}`);
          if (hadFocus && !ctx.tile) againBtn.focus({ preventScroll: true });
        };
        if (reduced) { finish(); return; }
        const gone = [...list.querySelectorAll('.df-hunk[data-state="accepted"] .df-l[data-k="-"]')];
        list.querySelectorAll('.df-hunk[data-state="accepted"] .df-l[data-k="+"]').forEach((l) => { l.dataset.k = " "; l.querySelector(".df-s").style.opacity = "0"; });
        gone.forEach((l) => l.classList.add("is-out"));
        ctx.after(gone.length ? 160 : 0, () => {
          const lines = [...list.querySelectorAll(".df-l, .df-hh")], hs = files[cur].hunks.map((h) => h.el);
          flip(lines.concat(hs), () => gone.forEach((l) => l.remove()));
          ctx.after(gone.length ? 260 : 0, finish);
        });
      }
      function reset(say0) {
        timers.forEach(clearTimeout); timers = [];
        applied = false; all().forEach((h) => (h.state = "pending")); cur = 0; render(true); hint();
        if (say0) live.textContent = "Review again: 5 changes in 3 files";
      }

      tabs.forEach((t, i) => t.addEventListener("click", () => pick(i, false), sig));
      $(".df-files").addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (d) { e.preventDefault(); pick(cur + d, true); }
        else if (e.key === "Home" || e.key === "End") { e.preventDefault(); pick(e.key === "Home" ? 0 : files.length - 1, true); }
      }, sig);
      list.addEventListener("keydown", (e) => {
        const el = e.target.closest(".df-hunk"); if (!el || e.metaKey || e.ctrlKey || e.altKey) return;
        const h = files[cur].hunks.find((x) => x.el === el); if (!h) return;
        const st = { a: "accepted", r: "rejected", u: "pending" }[e.key.toLowerCase()];
        if (st) { e.preventDefault(); decide(h, st, true); }
      }, sig);
      applyBtn.addEventListener("click", apply, sig);
      againBtn.addEventListener("click", () => { reset(true); ctx.after(0, () => tabs[0].focus()); }, sig);

      /* The ghost: it reads each hunk, accepts the work, rejects the stray grace-period change, and applies. Then again. */
      const press = (btn, fn) => { if (!btn) return fn(); btn.classList.add("is-down"); later(140, () => { btn.classList.remove("is-down"); fn(); }); };
      const H = (f, k) => files[f].hunks[k];
      const SCRIPT = [
        () => press(H(0, 0).el.querySelector(".df-acc"), () => decide(H(0, 0), "accepted")),
        () => press(H(0, 1).el.querySelector(".df-rej"), () => decide(H(0, 1), "rejected")),
        () => press(H(0, 2).el.querySelector(".df-acc"), () => decide(H(0, 2), "accepted")),
        () => press(tabs[1], () => pick(1)),
        () => press(H(1, 0).el.querySelector(".df-acc"), () => decide(H(1, 0), "accepted")),
        () => press(tabs[2], () => pick(2)),
        () => press(H(2, 0).el.querySelector(".df-acc"), () => decide(H(2, 0), "accepted")),
        () => press(applyBtn, apply),
      ];
      function ghost(k) {
        if (handed) return;
        if (k >= SCRIPT.length) { later(3600, () => { if (!handed) { reset(false); later(1200, () => ghost(0)); } }); return; }
        SCRIPT[k]();
        later(k === 2 || k === 4 ? 1000 : 1500, () => ghost(k + 1));
      }
      ctx.onHand(() => { handed = true; timers.forEach(clearTimeout); timers = []; host.querySelectorAll(".is-down").forEach((b) => b.classList.remove("is-down")); });

      render(false);
      if (reduced) { H(0, 0).state = "accepted"; H(0, 1).state = "rejected"; paint(); hint(); }
      else { hint(); later(ctx.tile ? 900 : 1600, () => ghost(0)); }
      return { destroy() { timers.forEach(clearTimeout); } };
    },
  });
})();
