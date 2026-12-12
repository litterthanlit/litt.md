/* Type to Confirm, in Press: deleting a project from its settings. A surface names what goes with it, then a field
   cut into the panel asks for the project's name. What you have typed that matches reads in the ink and the rest stays
   muted, and when the whole name matches, the word Matches settles into the field. Delete, the one danger fill (a
   destructive confirm is the one place it is allowed), stays disabled until then. Deleted, the row says so, with Undo. */
(function () {
  const S = ".fs-type-to-confirm";
  const PROJECTS = [
    { name: "atlas-staging", what: "14 deploys, 3 API keys and its domain" },
    { name: "docs-preview", what: "6 deploys and 1 API key" },
    { name: "old-api", what: "52 deploys, 4 API keys and its domain" },
  ];
  let uid = 0;

  FlatPlayer.register({
    slug: "type-to-confirm",
    title: "Type to Confirm",
    tagline: "Type the name to delete.",
    css: `
${S} .tc { width: min(100%, 340px); display: grid; gap: 14px; padding: 16px; border-radius: var(--r-surface); background: var(--surface-1);
  box-shadow: var(--highlight), 0 0 0 1px var(--line) }
${S} .tc-say { display: grid; gap: 2px; min-width: 0 }
${S} .tc-say b { font-size: 14px; font-weight: 500; line-height: 20px }
${S} .tc-say span { font-size: 13px; line-height: 18px; color: var(--fg-muted) }
${S} code { font: 400 12px var(--mono); color: var(--fg) }
${S} .tc-form { display: grid; gap: 6px; min-width: 0 }
${S} .tc-label { font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg-muted) }
${S} .tc-label code { font-weight: 500 }
${S} .tc-row { position: relative; display: flex; gap: 8px; height: 44px }
${S} .tc-field { position: relative; flex: 1; min-width: 0; border-radius: var(--r-control); background: var(--cut);
  box-shadow: inset 0 0 0 1px var(--line-control), var(--cut-shade); transition: box-shadow var(--dur-instant) var(--ease-out) }
${S} .tc-field:focus-within { box-shadow: inset 0 0 0 1.5px var(--focus), var(--cut-shade) }
${S} .tc-input, ${S} .tc-mirror { position: absolute; inset: 0; margin: 0; padding: 0 12px; border: 0; font: 400 13px/44px var(--mono); letter-spacing: 0; white-space: pre }
${S} .tc-input { width: 100%; background: transparent; color: transparent; caret-color: var(--fg); outline: none; -webkit-text-fill-color: transparent }
${S} .tc-input::placeholder { color: var(--fg-muted); -webkit-text-fill-color: var(--fg-muted); font-family: var(--font); font-size: 14px }
${S} .tc-input::selection { background: color-mix(in oklab, var(--accent) 24%, transparent) }
${S} .tc-mirror { pointer-events: none; color: var(--fg-muted); overflow: hidden }
${S} .tc-mirror b { font-weight: 400; color: var(--fg) }
${S} .tc-match { position: absolute; right: 10px; top: 0; bottom: 0; display: flex; align-items: center; gap: 4px; font-size: 12px; line-height: 16px;
  color: var(--fg-muted); pointer-events: none }
${S} .tc-match[hidden] { display: none }
${S} .tc-match svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round }
${S} .tc-del { flex: none; height: 44px; padding: 0 16px; border: 0; border-radius: var(--r-control); font-size: 14px; font-weight: 500; cursor: pointer;
  background: var(--danger); color: var(--danger-fg); box-shadow: inset 0 1px 0 color-mix(in oklab, white 22%, transparent);
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
${S} .tc-del:hover:enabled { background: color-mix(in oklab, var(--danger), var(--fg) 10%) }
${S} .tc-del:active:enabled, ${S} .tc-del.is-pressed { transform: scale(var(--press-scale)) }
${S} .tc-del:disabled { background: var(--surface-2); color: var(--fg-disabled); box-shadow: inset 0 0 0 1px var(--line); cursor: not-allowed }
${S} .tc-done { display: flex; align-items: center; justify-content: space-between; gap: 12px; height: 44px }
${S} .tc-done[hidden], ${S} .tc-row[hidden] { display: none }
${S} .tc-done span { font-size: 14px; line-height: 20px; color: var(--fg-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
${S} .tc-done span:focus { outline: none }
${S} .tc-undo { flex: none; height: 32px; padding: 0 12px; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  font-size: 13px; font-weight: 500; cursor: pointer; box-shadow: var(--highlight), var(--block-lift);
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
${S} .tc-undo:hover { background: var(--surface-2) }
${S} .tc-undo:active { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
@container (min-width: 520px) { ${S} .tc { width: 420px; padding: 20px; gap: 18px } }
`,
    mount(host, ctx) {
      const id = "fs-tc-" + ++uid, reduced = ctx.reduced(), sig = { signal: ctx.signal };
      host.innerHTML = `
<div class="tc">
  <div class="tc-say"><b>Delete project</b><span id="${id}-d"></span></div>
  <div class="tc-form">
    <label class="tc-label" for="${id}-i"></label>
    <div class="tc-row">
      <div class="tc-field"><span class="tc-mirror" aria-hidden="true"></span>
        <input class="tc-input" id="${id}-i" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="32" aria-describedby="${id}-d">
        <span class="tc-match" hidden><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.5l4.5-5"/></svg>Matches</span></div>
      <button class="tc-del" type="button" disabled>Delete</button>
    </div>
    <div class="tc-done" hidden><span tabindex="-1"></span><button class="tc-undo" type="button">Undo</button></div>
  </div>
  <p class="sr-only" role="status" aria-live="polite"></p>
</div>`;
      const $ = (s) => host.querySelector(s);
      const desc = $(".tc-say span"), label = $(".tc-label"), input = $(".tc-input"), mirror = $(".tc-mirror"), match = $(".tc-match");
      const del = $(".tc-del"), row = $(".tc-row"), done = $(".tc-done"), doneText = done.querySelector("span"), undo = $(".tc-undo"), live = $("[role=status]");
      let which = 0, matched = false;
      const target = () => PROJECTS[which].name;

      function settle(els) {
        if (reduced) return;
        els.forEach((el, i) => {
          el.style.opacity = "0";
          ctx.after(i * 40, () => ctx.spring(-8, (y) => { el.style.transform = `translateY(${y.toFixed(2)}px)`; el.style.opacity = String(Math.min(1, 1 + y / 8)); }, { duration: 0.35, bounce: 0.12 }).set(0));
        });
      }
      function paint() {
        const p = PROJECTS[which];
        desc.replaceChildren("Deletes ", Object.assign(document.createElement("code"), { textContent: p.name }), " with its " + p.what + ".");
        label.replaceChildren("Type ", Object.assign(document.createElement("code"), { textContent: p.name }), " to confirm");
        doneText.textContent = p.name + " deleted";
      }
      /* The matched part of what is typed reads in the ink, the rest stays muted. */
      function sync() {
        const v = input.value, t = target();
        let k = 0; while (k < v.length && k < t.length && v[k] === t[k]) k++;
        const b = document.createElement("b"); b.textContent = v.slice(0, k);
        mirror.replaceChildren(b, v.slice(k));
        mirror.scrollLeft = input.scrollLeft;
        const now = v === t;
        if (now !== matched) {
          matched = now; del.disabled = !now; match.hidden = !now;
          if (now) { settle([match]); live.textContent = "Name matches. Delete is available."; }
        }
      }
      paint(); sync(); settle([$(".tc-say"), $(".tc-form")]);

      function remove() {
        if (!matched) return;
        const name = target(), hadFocus = host.contains(document.activeElement);
        row.hidden = true; done.hidden = false; label.hidden = true; settle([done]);
        input.value = ""; sync();
        live.textContent = name + " deleted. Undo is available.";
        if (hadFocus && !ctx.tile) undo.focus({ preventScroll: true });
      }
      function restore(next) {
        if (next) which = (which + 1) % PROJECTS.length;
        paint(); row.hidden = false; done.hidden = true; label.hidden = false; settle([row]);
      }
      input.addEventListener("input", sync, sig);
      input.addEventListener("scroll", () => (mirror.scrollLeft = input.scrollLeft), sig);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); remove(); } }, sig);
      del.addEventListener("click", remove, sig);
      undo.addEventListener("click", () => { restore(false); live.textContent = target() + " restored"; input.focus({ preventScroll: true }); }, sig);

      /* The self-run: a ghost types the name a letter at a time, presses Delete, and a beat later the next project comes
         in; until a hand arrives, which clears whatever the ghost had typed. */
      let ghost = !reduced, timer = 0;
      function type(i) {
        if (!ghost) return;
        const t = target();
        if (i <= t.length) { input.value = t.slice(0, i); sync(); timer = ctx.after(i === 0 ? 600 : 70 + ((i * 37) % 60), () => type(i + 1)); return; }
        timer = ctx.after(700, () => {
          if (!ghost) return;
          del.classList.add("is-pressed"); ctx.after(110, () => del.classList.remove("is-pressed"));
          remove();
          timer = ctx.after(2600, () => { if (ghost) { restore(true); type(0); } });
        });
      }
      ctx.onHand(() => {
        if (!ghost) return;
        ghost = false; clearTimeout(timer);
        if (row.hidden) restore(true); else { input.value = ""; sync(); }
      });
      if (!reduced) timer = ctx.after(900, () => type(0));
    },
  });
})();
