/* Agent Shapes, in Press: an agent's live mark built from the world's own material, and the whole of its run said by
   it. Nine bays in a sunken tray, the agent's work drawn with raised blocks in them, and one word under it. Thinking,
   one block pressing slowly in the middle; searching, one block gliding bay to bay; planning, four blocks trading
   places; building, blocks settling from above and landing, bottom row first; running tools, the full set pressing in a
   wave across the diagonal; writing, blocks appearing in reading order; reviewing, a row pressing at a time from the top;
   waiting for you, eight blocks still around an empty middle; done, the full set settling once from above; failed,
   what is left sunk, two bays empty. Every move is a block crossing its tray on the responsive spring; only landings
   bounce. A run steps through by itself (the second run fails at its tools); opened, two keys step by hand. */
(function () {
  const PHASES = [
    { id: "think", word: "Thinking", doing: "About the onboarding flow" },
    { id: "search", word: "Searching", doing: "The design files" },
    { id: "plan", word: "Planning", doing: "Four screens" },
    { id: "build", word: "Building", doing: "The sign-up screen" },
    { id: "tools", word: "Running tools", doing: "Tests and lint" },
    { id: "write", word: "Writing", doing: "The summary" },
    { id: "review", word: "Reviewing", doing: "Its own changes" },
    { id: "wait", word: "Waiting for you", doing: "Approve to merge" },
    { id: "done", word: "Done", doing: "Merged in 41s" },
    { id: "fail", word: "Failed", doing: "2 tests did not pass" },
  ];
  const BY = Object.fromEntries(PHASES.map((p, i) => [p.id, i]));
  const RUN_OK = ["think", "search", "plan", "build", "tools", "write", "review", "wait", "done"];
  const RUN_FAIL = ["think", "search", "plan", "build", "tools", "fail"];
  const HOLD = { build: 4400, wait: 2600, done: 2600, fail: 2800, think: 2600 };

  /* The glyph: nine blocks in a tray, and how each phase moves them. */
  const SNAKE = [0, 1, 2, 5, 4, 3, 6, 7, 8, 7, 6, 3, 4, 5, 2, 1];
  const RING = [0, 1, 2, 5, 8, 7, 6, 3];
  const BUILD = [6, 7, 8, 3, 4, 5, 0, 1, 2];
  function glyph(root, ctx, cls) {
    root.innerHTML = Array.from({ length: 9 }, () => `<span class="${cls}"></span>`).join("");
    const B = [...root.children], reduced = ctx.reduced();
    const put = (b, bay) => { b.style.setProperty("--x", bay % 3); b.style.setProperty("--y", Math.floor(bay / 3)); };
    const on = (b, v) => b.classList.toggle("is-on", v);
    const all = (f) => B.forEach(f);
    const grid = () => all((b, i) => { put(b, i); on(b, true); });
    const clear = () => all((b) => { b.classList.remove("is-on", "is-down", "is-drop", "is-above"); b.classList.add("is-leave"); });
    const drop = (b) => { b.classList.remove("is-on", "is-drop", "is-leave", "is-down"); b.classList.add("is-above"); b.getBoundingClientRect(); b.classList.remove("is-above"); b.classList.add("is-drop", "is-on"); };
    const P = {
      think: { tick: 1100, draw(n) { all((b, i) => { put(b, 4); on(b, i === 0); }); B[0].classList.toggle("is-down", n % 2 === 1); } },
      search: { tick: 420, draw(n) { all((b, i) => on(b, i === 0)); put(B[0], SNAKE[n % SNAKE.length]); }, still() { all((b, i) => on(b, i === 0)); put(B[0], 3); } },
      plan: { tick: 900, draw(n) { all((b, i) => { on(b, i < 4); if (i < 4) put(b, RING[(i * 2 + n) % 8]); }); } },
      build: { tick: 180, draw(n) {
        const k = n % 24;
        if (k === 0) { all((b, i) => { put(b, BUILD[i]); b.classList.remove("is-on", "is-drop", "is-leave"); }); return; }
        if (k <= 9) { drop(B[k - 1]); return; }
        if (k === 22) clear();
      }, still() { all((b, i) => { put(b, BUILD[i]); on(b, true); }); } },
      tools: { tick: 150, draw(n) { all((b, i) => { put(b, i); on(b, true); b.classList.toggle("is-down", (i % 3) + Math.floor(i / 3) === n % 7); }); }, still: grid },
      write: { tick: 160, draw(n) {
        const k = n % 24;
        if (k === 0) { all((b, i) => { b.classList.remove("is-on", "is-leave"); if (i < 7) put(b, i); }); return; }
        if (k <= 7) { on(B[k - 1], true); return; }
        if (k === 22) clear();
      }, still() { all((b, i) => { put(b, i); on(b, i < 7); }); } },
      review: { tick: 420, draw(n) { all((b, i) => { put(b, i); on(b, true); b.classList.toggle("is-down", Math.floor(i / 3) === n % 4); }); }, still: grid },
      wait: { draw() { all((b, i) => { put(b, i); on(b, i !== 4); }); } },
      done: { draw() { all((b, i) => put(b, i)); all((b, i) => ctx.after(i * 40, () => { if (cur === "done") drop(b); })); }, still: grid },
      fail: { draw() { all((b, i) => { put(b, i); on(b, i !== 2 && i !== 7); b.classList.add("is-down"); }); } },
    };
    let timer = 0, cur = "";
    const stop = () => { if (timer) clearInterval(timer); timer = 0; };
    return {
      set(id) {
        stop(); cur = id;
        all((b) => b.classList.remove("is-down", "is-drop", "is-above", "is-leave"));
        const p = P[id];
        if (reduced) { (p.still || p.draw)(0); return; }
        let n = 0; p.draw(n++);
        if (p.tick) timer = ctx.every(p.tick, () => p.draw(n++));
      },
      stop,
    };
  }
  const GLYPH_CSS = (s, b) => `
${s} { position: relative; flex: none; width: calc(var(--c) * 3 + var(--g) * 2 + 8px); aspect-ratio: 1;
  border-radius: var(--r-surface); background: var(--tray); box-shadow: var(--tray-shade) }
${b} { position: absolute; left: 4px; top: 4px; width: var(--c); height: var(--c); border-radius: var(--r-control); background: var(--block);
  box-shadow: var(--highlight), var(--block-lift); opacity: 0;
  transform: translate(calc(var(--x) * (var(--c) + var(--g))), calc(var(--y) * (var(--c) + var(--g)))) scale(var(--s, 1));
  transition: transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive), box-shadow var(--dur-instant) var(--ease-out) }
${b}.is-on { opacity: 1 }
${b}.is-down { --s: 0.9; box-shadow: var(--highlight), var(--block-press) }
${b}.is-drop { transition-duration: var(--dur-expressive); transition-timing-function: var(--ease-expressive) }
${b}.is-above { transform: translate(calc(var(--x) * (var(--c) + var(--g))), calc(var(--y) * (var(--c) + var(--g)) - 8px)); transition: none }
${b}.is-leave { transition-duration: var(--dur-exit-responsive); transition-timing-function: var(--ease-out) }
@media (forced-colors: active) { ${s}, ${b} { border: 1px solid CanvasText } }`;
  let uid = 0;

  FlatPlayer.register({
    slug: "agent-shapes",
    title: "Agent Shapes",
    tagline: "An agent's whole run, drawn in blocks.",
    css: `
.fs-agent-shapes .sh { width: min(100%, 340px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 32px 24px 24px; display: grid; justify-items: center; gap: 20px; text-align: center; -webkit-user-select: none; user-select: none }
.fs-agent-shapes.is-tile .sh { padding: 20px 20px 16px; gap: 14px; width: min(100%, 280px) }
.fs-agent-shapes .sh-in { animation: sh-land var(--dur-expressive) var(--ease-expressive) both; animation-delay: calc(var(--i) * var(--stagger)) }
@keyframes sh-land { from { opacity: 0; transform: translateY(-8px) } }
.fs-agent-shapes .sh-bays { --c: 44px; --g: 6px }
.fs-agent-shapes.is-tile .sh-bays { --c: 34px; --g: 5px }
${GLYPH_CSS(".fs-agent-shapes .sh-bays", ".fs-agent-shapes .sh-b")}
.fs-agent-shapes .sh-word { display: grid; gap: 2px; min-width: 0; max-width: 100% }
.fs-agent-shapes .sh-word b { font: 500 18px/28px var(--font); letter-spacing: -0.015em; white-space: nowrap; transition: color var(--dur-instant) var(--ease-out) }
.fs-agent-shapes .sh-word b[data-id="fail"] { color: var(--danger) }
.fs-agent-shapes .sh-word span { font-size: 13px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-agent-shapes .sh-keys { display: flex; gap: 8px }
.fs-agent-shapes.is-tile .sh-keys { display: none }
.fs-agent-shapes .sh-key { width: 32px; height: 32px; display: grid; place-items: center; border: 0; border-radius: var(--r-pill); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift); cursor: pointer; transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-agent-shapes .sh-key:hover { background: var(--surface-2) }
.fs-agent-shapes .sh-key:active { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-agent-shapes .sh-key svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round }
@media (forced-colors: active) { .fs-agent-shapes .sh-key { border: 1px solid ButtonText } }
`,
    mount(host, ctx) {
      const id = "sh" + ++uid;
      host.innerHTML = `
<section class="sh" aria-labelledby="${id}">
  <div class="sh-bays sh-in" style="--i:0" role="img"></div>
  <div class="sh-word sh-in" style="--i:1"><b id="${id}"></b><span></span></div>
  <div class="sh-keys sh-in" style="--i:2">
    <button class="sh-key" type="button" aria-label="Previous phase"><svg viewBox="0 0 14 14"><path d="M9 3.5 5.5 7 9 10.5"/></svg></button>
    <button class="sh-key" type="button" aria-label="Next phase"><svg viewBox="0 0 14 14"><path d="M5 3.5 8.5 7 5 10.5"/></svg></button>
  </div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</section>`;
      const sig = { signal: ctx.signal };
      const $ = (s) => host.querySelector(s);
      const bays = $(".sh-bays"), word = $(".sh-word b"), doing = $(".sh-word span"), live = $("[role=status]");
      const [prev, next] = host.querySelectorAll(".sh-key");
      const reduced = ctx.reduced();
      if (reduced) host.querySelectorAll(".sh-in").forEach((el) => (el.style.animation = "none"));
      const g = glyph(bays, ctx, "sh-b");
      let at = 0, handed = false;

      function show(i, say) {
        at = (i + PHASES.length) % PHASES.length;
        const p = PHASES[at];
        word.textContent = p.word; word.dataset.id = p.id; doing.textContent = p.doing;
        bays.setAttribute("aria-label", "Atlas, " + p.word.toLowerCase());
        if (say) live.textContent = "Atlas: " + p.word + ", " + p.doing.toLowerCase();
        g.set(p.id);
      }
      prev.addEventListener("click", () => show(at - 1, true), sig);
      next.addEventListener("click", () => show(at + 1, true), sig);

      /* A run steps by itself: one that ends merged, then one that fails at its tools, and again. */
      let ghost = 0, runs = 0;
      function play(run, k) {
        if (handed) return;
        if (k >= run.length) { runs++; ghost = ctx.after(400, () => play(runs % 2 ? RUN_FAIL : RUN_OK, 0)); return; }
        show(BY[run[k]], false);
        ghost = ctx.after(HOLD[run[k]] || 3000, () => play(run, k + 1));
      }
      ctx.onHand(() => { handed = true; clearTimeout(ghost); });
      if (reduced) show(BY.build, false);
      else play(RUN_OK, ctx.tile ? 3 : 0);
      return { destroy() { g.stop(); } };
    },
  });
})();
