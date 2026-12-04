/* Agent inbox, in Press: what a workspace's agents need from you, one request at a time. The request in front of you is
   raised out of the card as a block: the agent (told apart by its glyph, the shape agent-team gives it, in neutral ink), what it asks in plain words, the exact
   command or files cut into it (they are code), Deny and Allow (the one accent fill), and, where a standing yes makes
   sense, a checkbox to allow it for this session. The rest wait below on the card, one quiet line each, a hairline between. Answer
   one and it leaves quickly (no bounce); the next rises out of the list into its place on the responsive spring. The
   count says what is left. A and D answer from the keyboard; the buttons are real buttons. */
(function () {
  const REQUESTS = [
    { who: "Coder", role: "build", age: "now", ask: "wants to run a command", code: "npm test -- checkout", short: "Run", shortCode: "npm test", session: "Allow npm test for this session" },
    { who: "Researcher", role: "search", age: "2m", ask: "wants to read 3 files outside the repo", code: "~/notes/pricing.md, ~/notes/plans.md, ~/notes/usage.csv", short: "Read 3 files outside the repo", session: "Allow reading outside the repo for this session" },
    { who: "Coder", role: "build", age: "4m", ask: "wants to publish a release", code: "npm publish", short: "Run", shortCode: "npm publish" },
    { who: "Reviewer", role: "review", age: "9m", ask: "asks to merge a pull request", code: "#212 Fix the checkout total", short: "Merge", shortCode: "#212" },
  ];
  /* Each agent's glyph, after agent-team.js: the same objects in its tray, redrawn for 20px in neutral ink so they
     still read apart at that size (the gaps opened up). Planner, three bars of different lengths; Researcher, one
     small cap in an empty tray; Coder, a course of offset bricks; Reviewer, a 3x3 grid. Blocks are [x, y, w, h] in px
     inside the 14px tray. */
  const SHAPES = {
    plan: [[0, 1, 14, 2.6], [0, 5.7, 9, 2.6], [0, 10.4, 12, 2.6]],
    search: [[4.5, 4.5, 5, 5]],
    build: [[0, 0.5, 6.2, 3.6], [7.8, 0.5, 6.2, 3.6], [0, 5.2, 2.4, 3.6], [4, 5.2, 6, 3.6], [11.6, 5.2, 2.4, 3.6], [0, 9.9, 6.2, 3.6], [7.8, 9.9, 6.2, 3.6]],
    review: Array.from({ length: 9 }, (_, i) => [(i % 3) * 5.2, Math.floor(i / 3) * 5.2, 3.6, 3.6]),
  };
  const glyph = (role) => `<svg class="gl" viewBox="0 0 20 20" aria-hidden="true"><rect class="fr" x="0.5" y="0.5" width="19" height="19" rx="4"/>`
    + SHAPES[role].map(([x, y, w, h]) => `<rect class="bk" x="${3 + x}" y="${3 + y}" width="${w}" height="${h}" rx="0.6"/>`).join("") + `</svg>`;
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-queue",
    title: "Agent inbox",
    tagline: "What your agents need from you, one request at a time.",
    css: `
.fs-agent-queue .aq { width: min(100%, 460px); min-width: 0; max-width: 100%; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 16px; font-family: var(--font) }
.fs-agent-queue .aq-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px }
.fs-agent-queue .aq-head b { font-size: 14px; font-weight: 500; line-height: 20px }
.fs-agent-queue .aq-count { font-size: 13px; line-height: 20px; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-agent-queue .aq-top { margin-top: 12px; min-height: 0 }
.fs-agent-queue .rq { padding: 12px; border-radius: var(--r-control); background: var(--block); box-shadow: var(--highlight), var(--block-lift); outline: none }
.fs-agent-queue .rq-who { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 14px; line-height: 20px }
.fs-agent-queue .gl { flex: none; width: 20px; height: 20px; display: block }
.fs-agent-queue .gl .fr { fill: var(--tray); stroke: none }
.fs-agent-queue .gl .bk { fill: var(--fg-muted) }
.fs-agent-queue .rq-who b { font-weight: 500; flex: none }
.fs-agent-queue .rq-who span:last-child { color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0 }
.fs-agent-queue .rq code { display: block; margin-top: 10px; padding: 8px 10px; border-radius: var(--r-control); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control);
  font: 400 13px/20px var(--mono); color: var(--fg); overflow-wrap: anywhere }
.fs-agent-queue .rq-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; margin-top: 12px }
.fs-agent-queue .chk { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 13px; line-height: 18px; color: var(--fg); cursor: pointer }
.fs-agent-queue .chk input { appearance: none; -webkit-appearance: none; flex: none; margin: 0; width: 16px; height: 16px; border-radius: var(--r-control); background: var(--cut);
  box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control); display: grid; place-items: center; cursor: pointer; transition: background-color var(--dur-instant) var(--ease-out) }
.fs-agent-queue .chk input:checked { background: var(--fg); box-shadow: inset 0 0 0 1px var(--fg) }
.fs-agent-queue .chk input:checked::after { content: ""; width: 8px; height: 4px; border: solid var(--canvas); border-width: 0 0 1.5px 1.5px; transform: translateY(-1px) rotate(-45deg) }
.fs-agent-queue .chk input:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-queue .acts { display: flex; gap: 8px; margin-left: auto }
.fs-agent-queue .btn { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border-radius: var(--r-control); cursor: pointer;
  background: var(--surface-2); box-shadow: var(--highlight), var(--block-lift); color: var(--fg); font: 500 13px var(--font); white-space: nowrap; -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-queue .btn:hover { background: var(--surface-3) }
.fs-agent-queue .btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-agent-queue .btn:active, .fs-agent-queue .btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-queue .btn[data-tone="accent"] { background: var(--accent); color: var(--accent-fg) }
.fs-agent-queue .btn[data-tone="accent"]:hover { background: var(--accent-hover) }
.fs-agent-queue .btn kbd { font: 400 12px/1 var(--mono); opacity: 0.7 }
.fs-agent-queue .aq-tray { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 0 }
.fs-agent-queue .aq-tray[hidden] { display: none }
.fs-agent-queue .aq-tray li { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; align-items: center; column-gap: 8px; height: 40px; padding: 0 12px; font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-agent-queue .aq-tray li + li { box-shadow: 0 -1px 0 var(--line) }
.fs-agent-queue .aq-tray .tx { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-queue .aq-tray .tx b { font-weight: 500; color: var(--fg); margin-right: 6px }
.fs-agent-queue .aq-tray .tx code { font: 400 12px/20px var(--mono); color: var(--fg-muted) }
.fs-agent-queue .aq-tray .age { font-size: 12px; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-agent-queue .aq-empty { padding: 24px 12px; text-align: center }
.fs-agent-queue .aq-empty p { margin: 0 0 12px; font-size: 13px; color: var(--fg-muted) }
.fs-agent-queue .aq-empty b { display: block; font-size: 14px; font-weight: 500; color: var(--fg) }
.fs-agent-queue.is-tile .aq { width: min(100%, 300px); padding: 12px }
.fs-agent-queue.is-tile .aq-top { margin-top: 8px }
.fs-agent-queue.is-tile .rq { padding: 10px }
.fs-agent-queue.is-tile .rq code { margin-top: 8px; padding: 6px 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-queue.is-tile .chk { display: none }
.fs-agent-queue.is-tile .rq-foot { margin-top: 10px }
.fs-agent-queue.is-tile .btn kbd { display: none }
.fs-agent-queue.is-tile .aq-tray li:nth-child(n+2) { display: none }
@media (forced-colors: active) { .fs-agent-queue .rq { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), on = (el, t, f) => el.addEventListener(t, f, { signal: S });
      const id = "aq" + ++uid;
      host.innerHTML = `
<section class="aq" aria-labelledby="${id}">
  <div class="aq-head"><b id="${id}">Inbox</b><span class="aq-count"></span></div>
  <div class="aq-top"></div>
  <ul class="aq-tray" aria-label="Waiting"></ul>
  <p class="sr-only" aria-live="polite"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const top = $(".aq-top"), tray = $(".aq-tray"), count = $(".aq-count"), live = $("[aria-live]");
      let queue = [], selfRun = !reduced, busy = false;
      const esc = (t) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

      function card(r, n) {
        const c = document.createElement("div");
        c.className = "rq"; c.setAttribute("role", "group"); c.tabIndex = -1;
        c.setAttribute("aria-label", `${r.who} ${r.ask}`);
        c.innerHTML = `<div class="rq-who">${glyph(r.role)}<b>${r.who}</b><span>${esc(r.ask)}</span></div>
<code id="${id}-c${n}">${esc(r.code)}</code>
<div class="rq-foot">${r.session ? `<label class="chk"><input type="checkbox">${esc(r.session)}</label>` : ""}
<div class="acts"><button type="button" class="btn" data-a="deny" aria-keyshortcuts="D" aria-describedby="${id}-c${n}">Deny <kbd aria-hidden="true">D</kbd></button><button type="button" class="btn" data-tone="accent" data-a="allow" aria-keyshortcuts="A" aria-describedby="${id}-c${n}">Allow <kbd aria-hidden="true">A</kbd></button></div></div>`;
        return c;
      }
      let n = 0;
      function render(arrive) {
        const r = queue[0];
        top.textContent = "";
        if (!r) {
          top.innerHTML = `<div class="aq-empty"><p><b>Nothing needs you</b>Agents ask here when they need you.</p><button type="button" class="btn" data-a="again">Show the requests again</button></div>`;
        } else {
          const c = card(r, ++n); top.appendChild(c);
          if (arrive && !reduced && c.animate) c.animate([{ opacity: 0.4, transform: "translateY(12px) scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)" });
        }
        tray.innerHTML = queue.slice(1).map((q) => `<li>${glyph(q.role)}<span class="tx"><b>${q.who}</b>${esc(q.short)}${q.shortCode ? ` <code>${esc(q.shortCode)}</code>` : ""}</span><span class="age" aria-label="waiting ${q.age === "now" ? "since now" : q.age.replace("m", " minutes")}">${q.age}</span></li>`).join("");
        tray.hidden = queue.length < 2;
        count.textContent = queue.length ? `${queue.length} waiting` : "All clear";
      }
      function answer(kind) {
        const r = queue[0]; if (!r || busy) return;
        const c = top.querySelector(".rq"), hadFocus = host.contains(document.activeElement) && document.activeElement !== document.body;
        const box = c.querySelector("input"), forSession = box && box.checked;
        busy = true;
        live.textContent = (kind === "allow" ? "Allowed " : "Denied ") + r.who + ": " + r.short + (r.shortCode ? " " + r.shortCode : "") + (forSession && kind === "allow" ? ", for this session" : "") + ". " + (queue.length - 1 ? queue.length - 1 + " waiting" : "Nothing else waiting");
        const next = () => {
          busy = false; queue.shift(); render(true);
          if (hadFocus) { const t = top.querySelector('[data-a="allow"], [data-a="again"]'); if (t) t.focus({ preventScroll: true }); }
        };
        if (reduced || !c.animate) next();
        else c.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateY(-8px) scale(0.98)` }], { duration: 150, easing: "ease-out", fill: "forwards" }).finished.then(next, next);
      }
      on(top, "click", (e) => {
        const b = e.target.closest("[data-a]"); if (!b) return;
        if (b.dataset.a === "again") { queue = REQUESTS.slice(); render(true); const t = top.querySelector('[data-a="allow"]'); if (t) t.focus({ preventScroll: true }); live.textContent = queue.length + " waiting"; }
        else answer(b.dataset.a);
      });
      on(host, "keydown", (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
        const k = e.key.toLowerCase();
        if (k !== "a" && k !== "d") return;
        if (!queue.length) return;
        e.preventDefault();
        const b = top.querySelector(`[data-a="${k === "a" ? "allow" : "deny"}"]`);
        b.classList.add("is-down"); ctx.after(100, () => b.classList.remove("is-down"));
        answer(k === "a" ? "allow" : "deny");
      });

      queue = REQUESTS.slice(); render(false);

      /* The ghost answers each request after a beat and brings them back; the first hand stops it. */
      const PLAN = ["allow", "allow", "deny", "allow"];
      let k = 0;
      ctx.every(2200, () => {
        if (!selfRun) return;
        if (!queue.length) { queue = REQUESTS.slice(); k = 0; render(true); return; }
        const kind = PLAN[k++ % PLAN.length];
        const box = top.querySelector("input");
        if (box && kind === "allow" && k === 2) box.checked = true;
        const b = top.querySelector(`[data-a="${kind}"]`);
        if (!b) return;
        b.classList.add("is-down");
        ctx.after(140, () => { b.classList.remove("is-down"); if (selfRun) answer(kind); });
      });
      ctx.onHand(() => { selfRun = false; });

      if (!reduced && host.animate) {
        [$(".aq-head"), top, tray].forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
            { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));
      }
    },
  });
})();
