/* Copy Button, after litterthanlit/components (copy-button.tsx), redesigned in Press: a workspace's API key. The key
   sits cut into the card, as text you could select, and Copy is a raised block beside it. A press sinks the block
   under the hand and copies the key; the block answers in words: "Copy" sinks away and "Copied" settles in from
   above with a check, on the responsive spring, no bounce, and after a beat it goes back the same way. The block is
   as wide as its longer word, so nothing beside it moves. A polite line says it once. Untouched, a ghost presses Copy
   now and then (nothing reaches the clipboard); the first hand stops it. Under reduced motion the words swap at once. */
(function () {
  const S = ".fs-copy-button";
  const KEY = "lt_live_4f9Kc2RqW8mZ3xT7vB1n";
  const HOLD = 1800;
  const IN = { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)" }, OUT = { duration: 150, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
  let uid = 0;

  FlatPlayer.register({
    slug: "copy-button",
    title: "Copy Button",
    tagline: "A key cut into the card, a block that copies it.",
    css: `
${S} .cb { width: min(100%, 460px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 16px 20px 20px; display: grid; gap: 12px; text-align: left }
${S} .cb-head { display: grid; gap: 2px }
${S} .cb-head b { font-weight: 500 }
${S} .cb-head span { color: var(--fg-muted); font-size: 13px }
${S} .cb-row { display: flex; gap: 8px; min-width: 0 }
${S} .cb-key { flex: 1; min-width: 0; height: 32px; padding: 0 10px; border: 0; border-radius: var(--r-control); background: var(--cut); color: var(--fg);
  box-shadow: inset 0 0 0 1px var(--line-control), var(--cut-shade); font: 400 12px/32px var(--mono); text-overflow: ellipsis }
${S} .cb-key:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
${S} .cb-copy { flex: none; position: relative; height: 32px; padding: 0; border: 0; background: transparent; color: var(--fg); cursor: pointer;
  font: 500 13px/1 var(--font); -webkit-tap-highlight-color: transparent; touch-action: manipulation }
${S} .cb-face { display: grid; height: 32px; padding: 0 12px; border-radius: var(--r-control); background: var(--block);
  box-shadow: var(--highlight), var(--block-lift); overflow: hidden;
  transition: transform var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
${S} .cb-copy:hover .cb-face { background: color-mix(in oklab, var(--block), var(--fg) 4%) }
${S} .cb-copy:active .cb-face, ${S} .cb-copy.is-down .cb-face { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
${S} .cb-say { grid-area: 1 / 1; display: flex; align-items: center; gap: 6px; white-space: nowrap }
${S} .cb-say[data-w="done"] { visibility: hidden }
${S} .cb-say svg { width: 14px; height: 14px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round }
@container (max-width: 360px) {
  ${S} .cb { padding: 14px 16px 16px }
}
`,
    mount(host, ctx) {
      const id = "cb" + ++uid;
      host.innerHTML = `
<div class="cb">
  <div class="cb-head" data-settle><b><label for="${id}-k">Production key</label></b><span>Created 12 Nov · Last used 2 hours ago</span></div>
  <div class="cb-row" data-settle>
    <input class="cb-key" id="${id}-k" type="text" readonly value="${KEY}" spellcheck="false" autocomplete="off">
    <button type="button" class="cb-copy" aria-label="Copy production key">
      <span class="cb-face">
        <span class="cb-say" data-w="copy" aria-hidden="true"><svg viewBox="0 0 14 14"><rect x="4.5" y="4.5" width="7" height="7" rx="1.5"/><path d="M9.5 2.5h-5a2 2 0 0 0-2 2v5"/></svg>Copy</span>
        <span class="cb-say" data-w="done" aria-hidden="true"><svg viewBox="0 0 14 14"><path d="M3 7.4 5.8 10 11 4"/></svg>Copied</span>
      </span>
    </button>
  </div>
  <p class="sr-only" aria-live="polite"></p>
</div>`;
      const $ = (s) => host.querySelector(s);
      const btn = $(".cb-copy"), key = $(".cb-key"), live = $("[aria-live]");
      const copyW = $('[data-w="copy"]'), doneW = $('[data-w="done"]');
      if (ctx.tile) { btn.tabIndex = -1; key.tabIndex = -1; }

      /* Swap the words: the one going sinks 4px and fades on the exit tier; the one coming settles from 4px above. */
      let showing = "copy", back = 0;
      function swap(to) {
        if (to === showing) return;
        const goEl = showing === "copy" ? copyW : doneW, comeEl = to === "copy" ? copyW : doneW;
        showing = to;
        comeEl.style.visibility = "visible";
        btn.setAttribute("aria-label", to === "copy" ? "Copy production key" : "Copied production key");
        if (ctx.reduced()) { goEl.style.visibility = "hidden"; return; }
        goEl.getAnimations().forEach((a) => a.cancel()); comeEl.getAnimations().forEach((a) => a.cancel());
        const out = goEl.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(4px)" }], Object.assign({ fill: "forwards" }, OUT));
        out.onfinish = () => { if (showing !== (goEl === copyW ? "copy" : "done")) { goEl.style.visibility = "hidden"; out.cancel(); } };
        comeEl.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], IN);
      }
      function copy(byHand) {
        if (byHand && navigator.clipboard) navigator.clipboard.writeText(KEY).catch(() => {});
        swap("done");
        live.textContent = "Copied production key";
        clearTimeout(back);
        back = ctx.after(HOLD, () => { swap("copy"); live.textContent = ""; });
      }
      btn.addEventListener("click", () => copy(true), { signal: ctx.signal });
      key.addEventListener("focus", () => key.select(), { signal: ctx.signal });

      // The block is as wide as its longer word, so it never changes width.
      const fit = () => { const w = Math.max(copyW.scrollWidth, doneW.scrollWidth); if (w) btn.querySelector(".cb-face").style.minWidth = w + 24 + "px"; };
      fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted) fit(); });

      if (!ctx.reduced()) host.querySelectorAll("[data-settle]").forEach((el, i) =>
        el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
          { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));

      // A ghost presses Copy now and then; nothing reaches the clipboard. The first hand stops it for good.
      let ghost = !ctx.reduced();
      const press = () => {
        if (!ghost) return;
        btn.classList.add("is-down");
        ctx.after(130, () => { btn.classList.remove("is-down"); if (ghost) copy(false); });
      };
      ctx.after(1100, press);
      const tick = ctx.every(4200, press);
      ctx.onHand(() => { ghost = false; clearInterval(tick); btn.classList.remove("is-down"); });

      return { destroy() { clearTimeout(back); } };
    },
  });
})();
