/* Agent Loaders, in Press: what floats is glass. An agent drafts the summary of a release note, and its status floats
   over the page on a glass bar, with the real notes running on under it. The bar changes its loader with the work, each
   one drawn in Press's own material: reading, a short fill gliding along a slot that cannot know its end; thinking,
   three small blocks pressing in turn on the glass; writing, a ring turning while the draft writes itself into the page behind a
   caret, in the muted ink of something not yet yours. Done, Insert (the one accent) takes the draft into the page in
   full ink. Stop holds it where it is. Each loader is a status with its words; reduced motion holds them still. */
(function () {
  const PHASES = [
    { id: "read", say: "Reading 12 pull requests", ms: 2400 },
    { id: "think", say: "Thinking", ms: 2000 },
    { id: "write", say: "Writing the summary", ms: 0 },
  ];
  const DRAFT = "This release makes the dashboard faster to open, adds usage alerts at 80% of a plan, and fixes three billing bugs.";
  const words = DRAFT.split(/(?<=\s)/);
  const NOTES = [
    "Dashboard loads in half the time on large workspaces.",
    "Usage alerts: an email and a banner at 80% of any limit.",
    "Invoices show seats added mid-month on their own line.",
    "Fixed a rounding error in prorated refunds.",
    "Fixed invites expiring a day early in some time zones.",
    "API keys can be scoped to a single project.",
  ];
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-loaders",
    title: "Agent Loaders",
    tagline: "An agent's status, floating over the page it works on.",
    css: `
.fs-agent-loaders .al { position: relative; width: min(100%, 480px); height: 360px; background: var(--surface-1); border-radius: var(--r-surface);
  box-shadow: var(--highlight), 0 0 0 1px var(--line); overflow: hidden; -webkit-user-select: none; user-select: none }
.fs-agent-loaders.is-tile .al { height: 236px }
.fs-agent-loaders .al-doc { padding: 20px 20px 0; display: grid; gap: 12px }
.fs-agent-loaders.is-tile .al-doc { padding: 16px 16px 0; gap: 8px }
.fs-agent-loaders .al-doc h3 { margin: 0; font: 500 14px/22px var(--font) }
.fs-agent-loaders .al-label { font-size: 12px; font-weight: 600; color: var(--fg-muted) }
.fs-agent-loaders .al-draft { margin: 0; min-height: 66px; color: var(--fg-muted); transition: color var(--dur-instant) var(--ease-out) }
.fs-agent-loaders .al-draft.is-in { color: var(--fg) }
.fs-agent-loaders .al-draft:empty::before { content: "Atlas will write the summary here."; color: var(--fg-muted) }
.fs-agent-loaders.is-tile .al-draft { min-height: 44px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden }
.fs-agent-loaders .al-caret { display: inline-block; width: 2px; height: 1.05em; margin-left: 1px; vertical-align: -0.15em; border-radius: 1px; background: var(--fg) }
.fs-agent-loaders .al-notes { margin: 0; padding: 0 0 0 18px; display: grid; gap: 6px; color: var(--fg) }
.fs-agent-loaders .al-notes li::marker { color: var(--fg-muted) }
.fs-agent-loaders.is-tile .al-label, .fs-agent-loaders.is-tile .al-notes li:nth-child(n+4) { display: none }
/* The glass: it floats over the notes, so they run on under it. */
.fs-agent-loaders .al-glass { position: absolute; left: 12px; right: 12px; bottom: 12px; display: flex; align-items: center; gap: 12px; height: 48px; padding: 0 8px 0 14px;
  border-radius: var(--r-surface); background: var(--glass-bg); -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)); box-shadow: var(--highlight), var(--shadow-float);
  animation: al-rise var(--dur-expressive) var(--ease-expressive) both }
@keyframes al-rise { from { opacity: 0; transform: translateY(6px) scale(0.98) } }
.fs-agent-loaders .al-icon { flex: none; width: 28px; height: 20px; display: grid; place-items: center }
.fs-agent-loaders .al-icon > * { grid-area: 1 / 1; opacity: 0; transition: opacity var(--dur-exit-responsive) var(--ease-out) }
.fs-agent-loaders .al[data-p="read"] .al-i-read, .fs-agent-loaders .al[data-p="think"] .al-i-think, .fs-agent-loaders .al[data-p="write"] .al-i-write,
.fs-agent-loaders .al[data-p="done"] .al-i-done, .fs-agent-loaders .al[data-p="stop"] .al-i-done { opacity: 1; transition: opacity var(--dur-responsive) var(--ease-responsive) }
/* Reading: a short fill gliding along a slot. */
.fs-agent-loaders .al-i-read { position: relative; width: 28px; height: 6px; border-radius: 2px; background: var(--slot); overflow: hidden }
.fs-agent-loaders .al-i-read::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--slot-shade) }
.fs-agent-loaders .al-i-read i { position: absolute; top: 0; bottom: 0; left: 0; width: 10px; background: var(--fg); animation: al-glide 1100ms var(--ease-responsive) infinite alternate }
@keyframes al-glide { from { transform: translateX(-2px) } to { transform: translateX(20px) } }
/* Thinking: three small blocks pressing in turn. */
.fs-agent-loaders .al-i-think { display: flex; gap: 2px; padding: 2px }
.fs-agent-loaders .al-i-think i { width: 7px; height: 7px; border-radius: 2px; background: var(--block); box-shadow: var(--highlight), var(--block-lift);
  animation: al-press 900ms var(--ease-out) infinite }
.fs-agent-loaders .al-i-think i:nth-child(2) { animation-delay: 150ms } .fs-agent-loaders .al-i-think i:nth-child(3) { animation-delay: 300ms }
@keyframes al-press { 0%, 60%, 100% { transform: none; opacity: 1 } 25% { transform: translateY(1px) scale(0.8); opacity: 0.55 } }
/* Writing: a ring turning. */
.fs-agent-loaders .al-i-write { width: 16px; height: 16px; animation: al-turn 800ms linear infinite }
.fs-agent-loaders .al-i-write circle { fill: none; stroke-width: 2 }
@keyframes al-turn { to { transform: rotate(1turn) } }
.fs-agent-loaders .al-i-done { width: 16px; height: 16px; fill: none; stroke: var(--fg); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round }
.fs-agent-loaders .al-say { flex: 1 1 auto; min-width: 0; font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-loaders .al-secs { flex: none; font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums }
.fs-agent-loaders .al-btn { flex: none; height: 32px; padding: 0 12px; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
.fs-agent-loaders .al-btn:hover { background: var(--surface-2) }
.fs-agent-loaders .al-btn.is-primary { background: var(--accent); color: var(--accent-fg) }
.fs-agent-loaders .al-btn.is-primary:hover { background: var(--accent-hover) }
.fs-agent-loaders .al-btn:active, .fs-agent-loaders .al-btn.is-down { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
@media (prefers-reduced-motion: reduce) { .fs-agent-loaders .al-icon *, .fs-agent-loaders .al-glass { animation: none !important } }
@media (forced-colors: active) { .fs-agent-loaders .al-glass, .fs-agent-loaders .al-btn, .fs-agent-loaders .al-i-think i { border: 1px solid CanvasText } }
`,
    mount(host, ctx) {
      const id = "al" + ++uid;
      host.innerHTML = `
<section class="al" aria-labelledby="${id}" data-p="read">
  <div class="al-doc">
    <h3 id="${id}">Release notes, v2.4</h3>
    <span class="al-label">Summary</span>
    <p class="al-draft"></p>
    <ul class="al-notes">${NOTES.map((n) => `<li>${n}</li>`).join("")}</ul>
  </div>
  <div class="al-glass">
    <span class="al-icon" aria-hidden="true">
      <span class="al-i-read"><i></i></span>
      <span class="al-i-think"><i></i><i></i><i></i></span>
      <svg class="al-i-write" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" stroke="var(--surface-3)"/><path d="M8 1.5A6.5 6.5 0 0 1 14.5 8" fill="none" stroke="var(--fg)" stroke-width="2" stroke-linecap="round"/></svg>
      <svg class="al-i-done" viewBox="0 0 16 16"><path d="m3.5 8.4 3 2.9 6-6.3"/></svg>
    </span>
    <span class="al-say"></span><span class="al-secs" aria-hidden="true"></span>
    <button class="al-btn" type="button"></button>
  </div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const live = $("[role=status]"), root = $(".al"), draft = $(".al-draft"), say = $(".al-say"), secs = $(".al-secs"), btn = $(".al-btn");
      const reduced = ctx.reduced();
      let timers = [], clock = 0, t0 = 0, phase = "idle", n = 0, handed = false;
      const later = (ms, fn) => { timers.push(ctx.after(ms, fn)); };
      const halt = () => { timers.forEach(clearTimeout); timers = []; if (clock) clearInterval(clock); clock = 0; };
      const s = () => Math.floor((performance.now() - t0) / 1000) + "s";
      const caret = '<span class="al-caret" aria-hidden="true"></span>';

      function set(p, words) { phase = p; root.dataset.p = p; say.textContent = words; live.textContent = words; }
      function step(i) {
        const p = PHASES[i];
        set(p.id, p.say);
        btn.textContent = "Stop"; btn.classList.remove("is-primary");
        if (p.id !== "write") { later(p.ms, () => step(i + 1)); return; }
        const write = () => {
          n++; draft.innerHTML = words.slice(0, n).join("") + (n < words.length ? caret : "");
          if (n < words.length) later(70, write); else finish();
        };
        later(200, write);
      }
      function finish() {
        if (clock) clearInterval(clock); clock = 0;
        set("done", "Draft ready"); secs.textContent = s();
        btn.textContent = "Insert"; btn.classList.add("is-primary");
        if (!handed && !reduced) later(2600, () => { if (handed) return; btn.classList.add("is-down"); later(120, () => { btn.classList.remove("is-down"); insert(); }); });
      }
      function insert() {
        draft.classList.add("is-in");
        set("stop", "Inserted"); btn.textContent = "Run again"; btn.classList.remove("is-primary");
        if (!handed && !reduced) later(2400, () => { if (!handed) run(0); });
      }
      function run(from) {
        halt(); n = 0; draft.textContent = ""; draft.classList.remove("is-in");
        t0 = performance.now(); secs.textContent = "0s";
        clock = ctx.every(250, () => (secs.textContent = s()));
        step(from || 0);
      }
      btn.addEventListener("click", () => {
        if (phase === "read" || phase === "think" || phase === "write") {
          halt();
          draft.innerHTML = words.slice(0, n).join("");
          set("stop", "Stopped"); btn.textContent = "Run again";
        } else if (phase === "done") insert();
        else run(0);
      }, sig);
      ctx.onHand(() => { handed = true; btn.classList.remove("is-down"); });

      if (reduced) {
        /* Still: the draft written and waiting for Insert. */
        t0 = performance.now() - 9000; n = words.length; draft.textContent = DRAFT; finish();
      } else run(ctx.tile ? 1 : 0);
      return { destroy() { halt(); } };
    },
  });
})();
