/* Context window, in Press: an agent's memory, where depth is age, laid out so it reads in two seconds. The tray holds
   three age bands, top to bottom, each with a quiet label: Now (raised, just read or used), Earlier (flush with the
   tray), Fading (cut into it). Every turn, a piece that has not been used moves down a band and settles into place.
   Each piece says two things, never cut short: its name in ink (mono for a command) and one fact in the muted ink
   (412 lines · 18k, 14 matches, a short quote). Pinned things never sink and carry a grip. While the agent answers,
   what it cites lifts for a beat and comes back up to Now, so you see it reach into memory. Near the auto-compact
   notch the Fading band presses together into one summary piece. A token track with the notch, a turn ruler with now,
   and a glass card on hover or focus give the detail; Compact is the one accent, and after a hand Next turn plays the
   session a turn at a press. The tray is one tab stop: arrows move, Enter selects, Delete removes, P pins. */
(function () {
  const LIMIT = 200, AUTO = 160;
  const TURNS = 12;
  const BANDS = ["Now", "Earlier", "Fading"];
  const S = (kind, name, k, more) => Object.assign({ kind, name, k }, more);
  /* The session the ghost plays: each turn, what arrives and what the agent reaches back for. */
  const SCRIPT = [
    [1, [S("system", "System prompt", 8, { pin: true }), S("chat", "You", 2, { frag: "Prorate refunds by day" })], []],
    [2, [S("file", "billing.ts", 18, { lines: 412 }), S("file", "refunds.ts", 12, { lines: 236 })], []],
    [3, [S("tool", "grep prorate", 6, { out: "14 matches" })], []],
    [4, [S("file", "invoice.tsx", 14, { lines: 318 }), S("image", "invoice.png", 9, {})], []],
    [5, [S("chat", "Atlas", 3, { frag: "Split by month today" })], ["billing.ts", "refunds.ts"]],
    [6, [S("tool", "npm test", 28, { out: "3 failed · 41 passed" })], []],
    [7, [S("file", "usage.ts", 16, { lines: 290 })], ["refunds.ts"]],
    [8, [S("chat", "You", 2, { frag: "Seats too" })], ["invoice.tsx"]],
    [9, [S("file", "seats.ts", 14, { lines: 264 })], []],
    [10, [S("file", "webhooks.ts", 30, { lines: 377 })], ["usage.ts"]],
    [11, [S("chat", "Atlas", 4, { frag: "Done, seats included" })], ["seats.ts", "Summary"]],
    [12, [S("tool", "npm test", 8, { out: "44 passed" })], ["webhooks.ts"]],
  ];
  const KIND = { system: "System prompt", file: "File", tool: "Tool result", chat: "Conversation", image: "Image", summary: "Summary" };
  const depth = (it, turn) => (it.pin ? 0 : turn - it.used <= 1 ? 0 : turn - it.used <= 4 ? 1 : 2);
  const fact = (it) => it.kind === "file" ? it.lines + " lines · " + it.k + "k" : it.kind === "tool" ? it.out : it.kind === "chat" ? "“" + it.frag + "”"
    : it.kind === "image" ? "Image · " + it.k + "k" : it.kind === "system" ? "Pinned · " + it.k + "k" : it.holds + " · " + it.k + "k";
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-context",
    title: "Context window",
    tagline: "An agent's memory, where depth is age.",
    css: `
.fs-agent-context .cx { position: relative; width: min(100%, 580px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px; display: grid; gap: 12px; -webkit-user-select: none; user-select: none }
.fs-agent-context.is-tile .cx { padding: 14px 16px; gap: 8px }
.fs-agent-context .cx-in { animation: cx-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes cx-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-context .cx-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0 }
.fs-agent-context .cx-head h3 { margin: 0; font: 500 14px/22px var(--font); white-space: nowrap }
.fs-agent-context .cx-fig { font-size: 14px; font-variant-numeric: tabular-nums; white-space: nowrap }
.fs-agent-context .cx-fig b { font-weight: 500 } .fs-agent-context .cx-fig span { color: var(--fg-muted) }
/* The track: what is used of the window, and the notch where it compacts by itself. */
.fs-agent-context .cx-trackrow { position: relative; margin-top: -4px }
.fs-agent-context .cx-track { position: relative; height: 6px; border-radius: 2px; background: var(--slot); overflow: hidden }
.fs-agent-context .cx-track::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade) }
.fs-agent-context .cx-track i { position: absolute; inset: 0; background: var(--fg); transform: translateX(calc((var(--p, 0) - 1) * 100%));
  transition: transform var(--dur-responsive) var(--ease-responsive) }
.fs-agent-context .cx-notch { position: absolute; top: -3px; left: 80%; width: 1px; height: 12px; background: var(--notch-home) }
/* The depth ladder: raised (Now), flush (Earlier), cut in (Fading). Dark lifts the raised face toward the cap and sets
   flush at the block's own face, so the three steps part as clearly as in light. */
.fs-agent-context { --cx-up: var(--block); --cx-flush: var(--block); --cx-flush-edge: var(--highlight);
  --cx-cut: var(--slot); --cx-cut-fact: color-mix(in oklab, var(--fg-muted) 75%, var(--fg)) }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .fs-agent-context { --cx-up: color-mix(in oklab, var(--block) 40%, var(--cap));
  --cx-flush: color-mix(in oklab, var(--block) 75%, var(--tray)); --cx-cut: var(--slot); --cx-cut-fact: var(--fg-muted) } }
:root[data-theme="dark"] .fs-agent-context { --cx-up: color-mix(in oklab, var(--block) 40%, var(--cap));
  --cx-flush: color-mix(in oklab, var(--block) 75%, var(--tray)); --cx-cut: var(--slot); --cx-cut-fact: var(--fg-muted) }
/* The tray: three age bands, top to bottom. */
.fs-agent-context .cx-tray { display: grid; gap: 4px; padding: 8px; border-radius: var(--r-surface); background: var(--tray); box-shadow: var(--tray-shade); outline: none }
.fs-agent-context .cx-band { display: grid; grid-template-columns: 56px 1fr; align-items: start; gap: 8px; min-height: 50px; padding: 2px 0 }
.fs-agent-context .cx-band + .cx-band { box-shadow: 0 -1px 0 color-mix(in oklab, var(--fg) 6%, transparent); padding-top: 6px }
.fs-agent-context .cx-blabel { padding-top: 6px; font-size: 12px; font-weight: 600; color: var(--fg-muted) }
.fs-agent-context .cx-row { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; min-height: 46px }
.fs-agent-context .cx-b { position: relative; flex: 0 0 auto; max-width: 100%; display: grid; gap: 0; padding: 6px 10px; border: 0; border-radius: var(--r-control);
  text-align: left; font: 400 12px/16px var(--font); color: var(--fg); cursor: pointer; white-space: nowrap;
  background: var(--cx-up); box-shadow: var(--highlight), var(--block-lift);
  transition: background-color var(--dur-responsive) var(--ease-responsive), box-shadow var(--dur-responsive) var(--ease-responsive),
    transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive) }
.fs-agent-context .cx-b[data-d="1"] { background: var(--cx-flush); box-shadow: var(--cx-flush-edge) }
.fs-agent-context .cx-b[data-d="2"] { background: var(--cx-cut); box-shadow: var(--slot-shade) }
.fs-agent-context .cx-b:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px }
.fs-agent-context .cx-b[aria-selected="true"] { outline: 1.5px solid var(--fg); outline-offset: 1px }
.fs-agent-context .cx-b.is-new { animation: cx-land var(--dur-expressive) var(--ease-expressive) both }
.fs-agent-context .cx-b.is-cite { animation: cx-cite var(--dur-expressive) var(--ease-expressive) }
@keyframes cx-cite { 40% { transform: translateY(-3px) } }
.fs-agent-context .cx-b.is-press { transform: scale(0.96) }
.fs-agent-context .cx-b.is-out { opacity: 0; transform: scale(0.92); transition-duration: var(--dur-exit-responsive); transition-timing-function: var(--ease-out) }
.fs-agent-context .p-name { display: flex; align-items: center; gap: 6px; font-size: 13px; line-height: 18px; font-weight: 500 }
.fs-agent-context .p-name code { font: 400 12px/18px var(--mono); letter-spacing: -0.02em }
.fs-agent-context .p-fact { color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-context .cx-b[data-d="2"] .p-fact { color: var(--cx-cut-fact) }
.fs-agent-context .p-thumb { width: 16px; height: 12px; border-radius: 2px; box-shadow: inset 0 0 0 1px var(--line-strong);
  background: repeating-linear-gradient(135deg, color-mix(in oklab, var(--fg) 35%, transparent) 0 1px, transparent 1px 4px) }
.fs-agent-context .p-grip { width: 10px; height: 5px; margin-left: 4px; border-block: 1px solid var(--fg-muted) }
.fs-agent-context.is-tile .cx-tray { padding: 6px; gap: 2px }
.fs-agent-context.is-tile .cx-band { grid-template-columns: 44px 1fr; min-height: 0; gap: 6px }
.fs-agent-context.is-tile .cx-row { min-height: 26px; gap: 4px; flex-wrap: nowrap; overflow: hidden; padding: 2px 0 4px; -webkit-mask-image: linear-gradient(90deg, black 85%, transparent); mask-image: linear-gradient(90deg, black 85%, transparent) }
.fs-agent-context.is-tile .cx-b { padding: 3px 7px } .fs-agent-context.is-tile .p-fact { display: none }
.fs-agent-context.is-tile .p-name { font-size: 12px; line-height: 18px } .fs-agent-context.is-tile .cx-blabel { padding-top: 3px }
/* The turn ruler. */
.fs-agent-context .cx-ruler { position: relative; display: grid; grid-template-columns: repeat(${TURNS}, 1fr); height: 14px; margin: 0 6px }
.fs-agent-context .cx-ruler span { justify-self: center; width: 1px; height: 5px; background: var(--notch); transition: height var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-context .cx-ruler span.is-past { background: var(--notch-home) }
.fs-agent-context .cx-ruler span.is-mark { height: 10px; background: var(--fg) }
.fs-agent-context .cx-now { position: absolute; top: -2px; left: 0; width: calc(100% / ${TURNS}); display: grid; justify-items: center; transform: translateX(calc(var(--t, 0) * 100%));
  transition: transform var(--dur-responsive) var(--ease-responsive) }
.fs-agent-context .cx-now::before { content: ""; width: 6px; height: 12px; border-radius: 2px; background: var(--cap); box-shadow: var(--cap-lift) }
.fs-agent-context .cx-turns { display: flex; justify-content: space-between; font-size: 12px; color: var(--fg-muted); font-variant-numeric: tabular-nums; margin: -6px 0 0 }
.fs-agent-context.is-tile .cx-turns, .fs-agent-context.is-tile .cx-foot { display: none }
.fs-agent-context .cx-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: 32px; min-width: 0 }
.fs-agent-context .cx-say { flex: 1 1 160px; min-width: 0; font-size: 13px; color: var(--fg-muted) }
.fs-agent-context .cx-btns { display: flex; gap: 8px; margin-left: auto }
.fs-agent-context .cx-btn { flex: none; height: 32px; padding: 0 12px; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer; transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-context .cx-btn:hover { background: var(--surface-2) }
.fs-agent-context .cx-btn[hidden] { display: none }
.fs-agent-context .cx-btn.is-primary { background: var(--accent); color: var(--accent-fg) }
.fs-agent-context .cx-btn.is-primary:hover { background: var(--accent-hover) }
.fs-agent-context .cx-btn:disabled { opacity: 0.5; cursor: default }
.fs-agent-context .cx-btn:not(:disabled):active { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
/* The glass card: detail on demand. */
.fs-agent-context .cx-pop { position: absolute; left: 0; top: 0; z-index: 2; display: grid; gap: 2px; width: max-content; max-width: 260px; padding: 8px 12px; border-radius: var(--r-surface);
  background: var(--glass-bg); -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)); backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--highlight), var(--shadow-float); font-size: 13px; pointer-events: none; opacity: 0; transform: translate(var(--x), calc(var(--y) + 4px)) scale(0.98);
  transition: opacity var(--dur-exit-responsive) var(--ease-out), transform var(--dur-exit-responsive) var(--ease-out) }
.fs-agent-context .cx-pop.is-on { opacity: 1; transform: translate(var(--x), var(--y)); transition: opacity var(--dur-responsive) var(--ease-responsive), transform var(--dur-responsive) var(--ease-responsive) }
.fs-agent-context .cx-pop.is-snap { transition: none }
.fs-agent-context .cx-pop b { font-weight: 500 }
.fs-agent-context .cx-pop span { color: var(--fg-muted); font-variant-numeric: tabular-nums }
@container (max-width: 420px) { .fs-agent-context .cx { padding: 16px } .fs-agent-context .cx-band { grid-template-columns: 1fr; gap: 4px } .fs-agent-context .cx-blabel { padding-top: 0 } }
@media (forced-colors: active) { .fs-agent-context .cx-tray, .fs-agent-context .cx-b, .fs-agent-context .cx-btn, .fs-agent-context .cx-track { border: 1px solid CanvasText }
  .fs-agent-context .cx-b[data-d="2"] { border-style: dashed } .fs-agent-context .cx-b[aria-selected="true"] { outline: 2px solid Highlight } }
`,
    mount(host, ctx) {
      const id = "cx" + ++uid;
      host.innerHTML = `
<section class="cx" aria-labelledby="${id}">
  <div class="cx-head cx-in" style="--i:0"><h3 id="${id}">Context</h3><span class="cx-fig"><b></b> <span>of ${LIMIT}k</span></span></div>
  <div class="cx-trackrow cx-in" style="--i:0"><div class="cx-track" aria-hidden="true"><i></i></div><span class="cx-notch" aria-hidden="true"></span></div>
  <div class="cx-tray cx-in" style="--i:1" role="listbox" aria-label="In context" tabindex="-1">
    ${BANDS.map((b, i) => `<div class="cx-band" role="group" aria-labelledby="${id}-b${i}"><span class="cx-blabel" id="${id}-b${i}">${b}</span><div class="cx-row"></div></div>`).join("")}
  </div>
  <div class="cx-ruler cx-in" style="--i:2" aria-hidden="true">${"<span></span>".repeat(TURNS)}<b class="cx-now"></b></div>
  <div class="cx-turns cx-in" style="--i:2" aria-hidden="true"><span>Turn 1</span><span class="cx-turn-now"></span></div>
  <div class="cx-foot cx-in" style="--i:3"><span class="cx-say"></span><span class="cx-btns"><button class="cx-btn cx-pin" type="button" hidden></button><button class="cx-btn cx-rm" type="button" hidden>Remove</button><button class="cx-btn cx-next" type="button">Next turn</button><button class="cx-btn cx-compact is-primary" type="button">Compact</button></span></div>
  <div class="cx-pop" aria-hidden="true"><b></b><span class="cx-pk"></span><span class="cx-pt"></span></div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const card = $(".cx"), tray = $(".cx-tray"), rows = [...host.querySelectorAll(".cx-row")], fig = $(".cx-fig b"), track = $(".cx-track");
      const ticks = [...host.querySelectorAll(".cx-ruler span")], now = $(".cx-now"), turnNow = $(".cx-turn-now"), sayEl = $(".cx-say"), live = $("[role=status]"), pop = $(".cx-pop");
      const pinBtn = $(".cx-pin"), rmBtn = $(".cx-rm"), compactBtn = $(".cx-compact"), nextBtn = $(".cx-next");
      const reduced = ctx.reduced();
      if (reduced) host.querySelectorAll(".cx-in").forEach((el) => (el.style.animation = "none"));

      let items = [], turn = 0, selIt = null, focusIt = null, handed = false, timers = [], n = 0, compacting = false, peeking = null;
      const later = (ms, fn) => timers.push(ctx.after(ms, fn));
      const total = () => items.reduce((s, it) => s + it.k, 0);
      const say = (t) => { sayEl.textContent = t; live.textContent = t; };
      /* The order a reader meets them: Now, then Earlier, then Fading, each in arrival order. */
      const ordered = () => [0, 1, 2].flatMap((d) => items.filter((it) => depth(it, turn) === d));

      /* Move the pieces to their new places on the responsive spring (first, last, invert, play). */
      function flip(change) {
        const first = new Map(items.map((it) => [it.el, it.el.getBoundingClientRect()]));
        change();
        if (reduced) return;
        items.forEach((it) => {
          const a = first.get(it.el); if (!a || !it.el.isConnected) return;
          const b = it.el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
          if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
          it.el.style.transition = "none"; it.el.style.transform = `translate(${dx}px, ${dy}px)`;
          it.el.getBoundingClientRect();
          it.el.style.transition = ""; it.el.style.transform = "";
        });
      }
      function make(it, fresh) {
        const el = document.createElement("button");
        el.type = "button"; el.className = "cx-b" + (fresh && !reduced ? " is-new" : ""); el.setAttribute("role", "option"); el.id = id + "-" + n++;
        el.dataset.kind = it.kind;
        el.innerHTML = `<span class="p-name">${it.kind === "image" ? '<span class="p-thumb"></span>' : ""}${it.kind === "tool" ? "<code></code>" : "<span class=\"p-n\"></span>"}${it.pin ? '<span class="p-grip"></span>' : ""}</span><span class="p-fact"></span>`;
        el.querySelector("code, .p-n").textContent = it.name;
        it.el = el; paintFact(it);
        el.addEventListener("click", () => { focusIt = it; select(selIt === it ? null : it); }, sig);
        el.addEventListener("pointerenter", () => peek(it), sig);
        el.addEventListener("pointerleave", () => peek(null), sig);
        el.addEventListener("focus", () => { focusIt = it; if (el.matches(":focus-visible")) peek(it); }, sig);
        el.addEventListener("blur", () => peek(null), sig);
        el.addEventListener("animationend", () => el.classList.remove("is-new", "is-cite"), sig);
        return it;
      }
      function paintFact(it) {
        it.el.querySelector(".p-fact").textContent = fact(it);
        const g = it.el.querySelector(".p-grip");
        if (it.pin && !g) it.el.querySelector(".p-name").insertAdjacentHTML("beforeend", '<span class="p-grip"></span>');
        if (!it.pin && g) g.remove();
      }
      function label(it) { return `${it.kind === "chat" ? it.name + ": " + it.frag : it.name}, ${KIND[it.kind]}, ${it.k}k, ${it.kind === "summary" ? "made at turn " + it.read : "read at turn " + it.read + ", last used turn " + it.used}${it.pin ? ", pinned" : ""}`; }
      /* Put every piece in its band, in order; anything that changes band settles there on the spring. */
      function place() { const o = ordered(); o.forEach((it) => { const row = rows[depth(it, turn)]; row.appendChild(it.el); }); }
      function paint() {
        const t = total();
        fig.textContent = t + "k";
        track.style.setProperty("--p", (t / LIMIT).toFixed(3));
        tray.setAttribute("aria-label", `In context, ${t}k of ${LIMIT}k, compacts by itself at ${AUTO}k`);
        ticks.forEach((s, i) => s.classList.toggle("is-past", i < turn));
        now.style.setProperty("--t", Math.max(0, turn - 1));
        turnNow.textContent = "Now, turn " + turn;
        flip(place);
        const o = ordered(); if (!o.includes(focusIt)) focusIt = o[0] || null;
        items.forEach((it) => {
          it.el.dataset.d = depth(it, turn);
          it.el.setAttribute("aria-label", label(it));
          it.el.setAttribute("aria-selected", String(it === selIt));
          it.el.tabIndex = it === focusIt ? 0 : -1;
          paintFact(it);
        });
        const s = items.includes(selIt) ? selIt : null;
        pinBtn.hidden = rmBtn.hidden = !s;
        if (s) { pinBtn.textContent = s.pin ? "Unpin" : "Pin"; rmBtn.disabled = !!s.pin; }
        compactBtn.disabled = compactable(1).length < 2;
      }
      function select(it) { selIt = it; paint(); if (it) say(it.name + " selected"); }

      /* Detail on demand: a glass card over the tray, and the turns it was read and last used marked on the ruler. */
      function peek(it) {
        if (ctx.tile) return;
        ticks.forEach((s) => s.classList.remove("is-mark"));
        if (!it || !items.includes(it)) { peeking = null; pop.classList.remove("is-on"); return; }
        pop.querySelector("b").textContent = it.kind === "chat" ? it.name + ": “" + it.frag + "”" : it.name;
        pop.querySelector(".cx-pk").textContent = KIND[it.kind] + " · " + it.k + "k" + (it.lines ? " · " + it.lines + " lines" : "") + (it.holds ? " · " + it.holds : "");
        pop.querySelector(".cx-pt").textContent = it.kind === "summary" ? "Made at turn " + it.read : "Read at turn " + it.read + " · last used turn " + it.used + (it.pin ? " · pinned" : "");
        (it.kind === "summary" ? [it.read] : [it.read, it.used]).forEach((t) => ticks[t - 1] && ticks[t - 1].classList.add("is-mark"));
        const c = card.getBoundingClientRect(), r = it.el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
        const x = Math.round(Math.min(Math.max(8, r.left - c.left + r.width / 2 - pw / 2), c.width - pw - 8));
        let y = Math.round(r.top - c.top - ph - 6); if (y < 8) y = Math.round(r.bottom - c.top + 6);
        if (!peeking) { pop.classList.add("is-snap"); pop.style.setProperty("--x", x + "px"); pop.style.setProperty("--y", y + "px"); pop.getBoundingClientRect(); pop.classList.remove("is-snap"); }
        else { pop.style.setProperty("--x", x + "px"); pop.style.setProperty("--y", y + "px"); }
        peeking = it; pop.classList.add("is-on");
      }

      function add(spec) {
        const it = make(Object.assign({}, spec, { read: turn, used: turn }), true);
        items.push(it); rows[0].appendChild(it.el);
        paint();
        say((it.kind === "file" ? "Read " + it.name : it.kind === "tool" ? "Ran " + it.name + ": " + it.out : it.kind === "image" ? "Looked at " + it.name : it.kind === "system" ? "Loaded the system prompt" : it.name === "You" ? "You: " + it.frag : "Atlas replied") + ", " + it.k + "k");
      }
      function cite(name) {
        const it = items.slice().reverse().find((x) => x.name === name); if (!it) return;
        const was = depth(it, turn); it.used = turn; paint();
        if (!reduced) { it.el.classList.remove("is-cite"); it.el.getBoundingClientRect(); it.el.classList.add("is-cite"); }
        say((was === 2 ? "Reached back to " : "Used ") + it.name);
      }
      function compactable(min) { return items.filter((x) => !x.pin && x.kind !== "chat" && x.kind !== "summary" && depth(x, turn) >= min); }
      function compact(auto) {
        if (compacting) return;
        let old = compactable(2); if (old.length < 2) old = compactable(1);
        if (old.length < 2) return;
        compacting = true;
        const files = old.filter((x) => x.kind === "file" || x.kind === "image").length, tools = old.filter((x) => x.kind === "tool").length;
        const holds = [files && files + (files === 1 ? " file" : " files"), tools && tools + (tools === 1 ? " tool result" : " tool results")].filter(Boolean).join(", ");
        const k = Math.max(4, Math.round(old.reduce((s, x) => s + x.k, 0) * 0.16));
        const slab = make({ kind: "summary", name: "Summary", k, holds, read: turn, used: turn - 5 }, true);
        if (old.includes(selIt)) selIt = null;
        if (old.includes(peeking)) peek(null);
        const freed = old.reduce((s, x) => s + x.k, 0) - k;
        const swap = () => {
          const at = Math.min(...old.map((x) => items.indexOf(x)).filter((i) => i >= 0));
          old.forEach((x) => { const i = items.indexOf(x); if (i >= 0) items.splice(i, 1); x.el.remove(); });
          items.splice(Number.isFinite(at) ? at : items.length, 0, slab);
          compacting = false; paint();
          say(`${auto ? "Near the notch, compacted " : "Compacted "}${holds} into a summary, ${freed}k freed`);
        };
        if (reduced) { swap(); return; }
        old.forEach((x) => x.el.classList.add("is-press"));
        ctx.after(450, () => { old.forEach((x) => x.el.classList.add("is-out")); ctx.after(170, swap); });
      }
      function remove(it) {
        if (!it || it.pin) { if (it) say(it.name + " is pinned. Unpin it to remove it"); return; }
        if (selIt === it) selIt = null; if (peeking === it) peek(null);
        const go = () => { const o = ordered(), i = o.indexOf(it); items.splice(items.indexOf(it), 1); it.el.remove(); focusIt = o[i + 1] || o[i - 1] || null; paint(); focusIt && focusIt.el.focus(); };
        say("Removed " + it.name + ", " + it.k + "k");
        if (reduced) go(); else { it.el.classList.add("is-out"); ctx.after(150, go); }
      }
      function togglePin(it) { if (!it) return; it.pin = !it.pin; if (!it.pin) it.used = turn; paint(); say((it.pin ? "Pinned " : "Unpinned ") + it.name); }

      tray.addEventListener("keydown", (e) => {
        const o = ordered(); if (!o.length) return;
        const i = Math.max(0, o.indexOf(focusIt));
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        const go = (j) => { focusIt = o[j]; paint(); focusIt.el.focus(); };
        if (d) { e.preventDefault(); go(Math.max(0, Math.min(o.length - 1, i + d))); }
        else if (e.key === "Home" || e.key === "End") { e.preventDefault(); go(e.key === "Home" ? 0 : o.length - 1); }
        else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(o[i]); }
        else if (e.key === "p" || e.key === "P") { e.preventDefault(); togglePin(o[i]); }
      }, sig);
      pinBtn.addEventListener("click", () => togglePin(selIt), sig);
      rmBtn.addEventListener("click", () => remove(selIt), sig);
      compactBtn.addEventListener("click", () => compact(false), sig);

      /* The session: each turn everything ages a step, new things arrive, the agent reaches back for what it needs,
         and near the notch it compacts. The ghost plays it, then starts a new session; a hand stops it where it is. */
      function playTurn(k, instant) {
        const [t, arrive, cites] = SCRIPT[k];
        turn = t; paint();
        const steps = [];
        arrive.forEach((spec) => steps.push(() => add(spec)));
        cites.forEach((name) => steps.push(() => cite(name)));
        steps.push(() => { if (total() >= AUTO) compact(true); });
        if (instant) { steps.forEach((f) => f()); return 0; }
        steps.forEach((f, i) => later(500 + i * 800, f));
        return 500 + steps.length * 800 + 600;
      }
      let ki = 0, busy = false;
      const paintNext = () => { nextBtn.textContent = ki >= SCRIPT.length ? "New session" : "Next turn"; nextBtn.disabled = busy; };
      function session(k) {
        if (handed) return;
        if (k >= SCRIPT.length) { ki = k; paintNext(); later(3200, () => { if (!handed) reset(); }); return; }
        ki = k + 1; paintNext();
        const ms = playTurn(k, false);
        later(ms, () => session(k + 1));
      }
      function clear() { timers.forEach(clearTimeout); timers = []; rows.forEach((r) => (r.textContent = "")); items = []; turn = 0; ki = 0; selIt = null; focusIt = null; compacting = false; peek(null); paint(); }
      function reset() { clear(); session(0); }
      /* By hand: one turn a press, with its reads, citations, aging and, at the notch, compaction. */
      nextBtn.addEventListener("click", () => {
        if (busy) return;
        if (ki >= SCRIPT.length) { clear(); say("New session"); }
        const k = ki++;
        if (reduced) { playTurn(k, true); paintNext(); return; }
        busy = true; paintNext();
        const ms = playTurn(k, false);
        later(Math.max(0, ms - 600), () => { busy = false; paintNext(); });
      }, sig);
      ctx.onHand(() => { handed = true; timers.forEach(clearTimeout); timers = []; busy = false; paintNext(); });

      if (reduced) { for (let k = 0; k < 11; k++) playTurn(k, true); ki = 11; paint(); paintNext(); }
      else if (ctx.tile) { for (let k = 0; k < 7; k++) playTurn(k, true); ki = 7; items.forEach((it) => it.el.classList.remove("is-new", "is-cite")); paint(); later(600, () => session(7)); }
      else reset();
      return { destroy() { timers.forEach(clearTimeout); } };
    },
  });
})();
