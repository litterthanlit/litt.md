/* Toast Stack, after litterthanlit/components, redesigned in Press. The product is a team's deploys: one surface lists
   its four projects with each one's state in words, and Deploy (the view's one accent block) ships the next. Each
   deploy says itself twice, as it starts and as it goes live, in toasts of glass that float over the list's lower rows,
   so the rows blur through them. The newest sits in front and the older ones tuck behind it, a step up and a step
   smaller; hover or focus fans them out on the responsive spring and pauses every timer, so nothing goes mid-read.
   A toast rises a few px and settles as it arrives, and leaves quicker. */
(function () {
  const S = ".fs-toast-stack";
  const GAP = 8, PEEK = 10, DURATION = 5000, BUILD = 2600;
  const PROJECTS = [
    { name: "web", branch: "main", url: "atlas.app", secs: 38 },
    { name: "api", branch: "main", url: "api.atlas.app", secs: 52 },
    { name: "docs", branch: "fix-nav", url: "docs.atlas.app", secs: 21 },
    { name: "admin", branch: "main", url: "admin.atlas.app", secs: 44 },
  ];
  const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>';

  FlatPlayer.register({
    slug: "toast-stack",
    title: "Toast Stack",
    tagline: "Deploy toasts that fan out when you look.",
    css: `
${S} .ts { position: relative; width: min(100%, 360px); height: 230px; border-radius: var(--r-surface); background: var(--surface-1);
  box-shadow: var(--highlight), 0 0 0 1px var(--line); overflow: hidden }
${S} .ts-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 12px 8px 16px }
${S} .ts-head b { font-size: 14px; font-weight: 500; line-height: 20px }
${S} .ts-deploy { height: 32px; padding: 0 12px; border: 0; border-radius: var(--r-control); background: var(--accent); color: var(--accent-fg);
  font-size: 13px; font-weight: 500; cursor: pointer; -webkit-tap-highlight-color: transparent;
  box-shadow: inset 0 1px 0 color-mix(in oklab, white 22%, transparent), var(--block-lift);
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
${S} .ts-deploy:hover { background: var(--accent-hover) }
${S} .ts-deploy:active, ${S} .ts-deploy.is-pressed { transform: scale(var(--press-scale)) }
${S} .ts-rows { list-style: none; margin: 0; padding: 0 16px }
${S} .ts-rows li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: 2px 12px; padding: 8px 0; box-shadow: 0 -1px 0 var(--line) }
${S} .ts-name { font-size: 14px; font-weight: 500; line-height: 20px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
${S} .ts-name small { margin-left: 6px; font: 400 12px var(--mono); color: var(--fg-muted) }
${S} .ts-state { font-size: 13px; line-height: 18px; color: var(--fg-muted); text-align: right; white-space: nowrap }
${S} .ts-state[data-s="Building"] { color: var(--fg) }
${S} .ts-area { position: absolute; left: 8px; right: 8px; bottom: 8px }
${S} .ts-area ol { position: relative; margin: 0; padding: 0; list-style: none }
${S} .ts-toast { position: absolute; left: 0; right: 0; bottom: 0; transform-origin: bottom center; border-radius: var(--r-surface);
  background: var(--glass-bg); -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)); backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--highlight), var(--shadow-float); opacity: 0; transform: translateY(6px) scale(0.98);
  transition: transform var(--dur-responsive) var(--ease-responsive), opacity var(--dur-responsive) var(--ease-responsive) }
${S} .ts-toast.is-leaving { transition: transform var(--dur-exit-responsive) var(--ease-out), opacity var(--dur-exit-responsive) var(--ease-out); pointer-events: none }
${S} .ts-in { display: flex; align-items: flex-start; gap: 8px; padding: 10px 6px 10px 12px; transition: opacity var(--dur-instant) var(--ease-out) }
${S} .ts-toast.is-behind .ts-in { opacity: 0 }
${S} .ts-text { flex: 1; min-width: 0 }
${S} .ts-title { margin: 0; font-size: 13px; font-weight: 500; line-height: 18px }
${S} .ts-body { margin: 0; font-size: 13px; line-height: 18px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
${S} .ts-x { flex: none; width: 28px; height: 28px; margin-top: -2px; padding: 0; border: 0; border-radius: var(--r-pill); display: grid; place-items: center;
  background: none; color: var(--fg-muted); cursor: pointer; transition: color var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
${S} .ts-x svg { width: 14px; height: 14px }
${S} .ts-x:hover { color: var(--fg); background: color-mix(in oklab, var(--fg) 6%, transparent) }
${S} .ts-x:focus-visible { outline-offset: 0 }
@container (min-width: 520px) {
  ${S} .ts { width: 440px; height: 272px }
  ${S} .ts-head { padding: 16px 16px 12px 20px } ${S} .ts-rows { padding: 0 20px } ${S} .ts-rows li { padding: 10px 0 }
  ${S} .ts-area { left: 12px; right: 12px; bottom: 12px }
}
`,
    mount(host, ctx) {
      const sig = { signal: ctx.signal }, reduced = ctx.reduced();
      host.innerHTML = `
<div class="ts">
  <div class="ts-head"><b>Deploys</b><button type="button" class="ts-deploy">Deploy web</button></div>
  <ul class="ts-rows" aria-label="Projects">${PROJECTS.map((p) => `<li><span class="ts-name">${p.name}<small>${p.branch}</small></span><span class="ts-state" data-s="Ready">Ready</span></li>`).join("")}</ul>
  <section class="ts-area" aria-label="Notifications"><ol role="status" aria-live="polite"></ol></section>
</div>`;
      const deploy = host.querySelector(".ts-deploy"), section = host.querySelector(".ts-area"), ol = host.querySelector("ol");
      const states = [...host.querySelectorAll(".ts-state")];
      let toasts = [], next = 0, expanded = false, visible = 3, timersOn = !reduced, ghost = !reduced;

      function arm(t) {
        if (!timersOn || expanded || t.timer || t.leaving) return;
        t.started = performance.now(); t.timer = ctx.after(t.remaining, () => dismiss(t));
      }
      function disarm(t) {
        if (!t.timer) return;
        clearTimeout(t.timer); t.timer = 0; t.remaining = Math.max(500, t.remaining - (performance.now() - t.started));
      }

      /* Newest in front at the bottom; the older ones tuck behind, a step up and a step smaller, or fan out upward. */
      function layout() {
        const live = toasts.filter((t) => !t.leaving).reverse();
        live.forEach((t) => { t.h = t.inner.offsetHeight; });
        const front = live[0] ? live[0].h : 0;
        const shown = live.slice(0, visible);
        ol.style.height = (expanded ? shown.reduce((s, t, i) => s + t.h + (i ? GAP : 0), 0) : front + PEEK * Math.max(0, shown.length - 1)) + "px";
        let offset = 0;
        live.forEach((t, i) => {
          const hidden = i >= visible, y = expanded ? -offset : -i * PEEK, s = expanded ? 1 : 1 - i * 0.04;
          offset += t.h + GAP;
          Object.assign(t.el.style, { transform: `translateY(${y}px) scale(${s})`, opacity: hidden ? "0" : "1", zIndex: String(100 - i),
            height: (expanded || i === 0 ? t.h : front) + "px", pointerEvents: hidden ? "none" : "auto" });
          t.el.classList.toggle("is-behind", !expanded && i > 0);
          t.el.inert = hidden || (!expanded && i > 0);
        });
      }

      function add(title, body) {
        const t = { remaining: DURATION, timer: 0, leaving: false };
        const li = document.createElement("li");
        li.className = "ts-toast";
        li.innerHTML = '<div class="ts-in"><div class="ts-text"><p class="ts-title"></p><p class="ts-body"></p></div><button type="button" class="ts-x"></button></div>';
        li.querySelector(".ts-title").textContent = title; li.querySelector(".ts-body").textContent = body;
        const x = li.querySelector(".ts-x"); x.innerHTML = X; x.setAttribute("aria-label", "Dismiss: " + title);
        x.addEventListener("click", () => dismiss(t), sig);
        t.el = li; t.inner = li.firstChild;
        ol.appendChild(li); toasts.push(t);
        if (reduced) layout(); else { li.getBoundingClientRect(); requestAnimationFrame(() => { if (!ctx.signal.aborted) layout(); }); }
        arm(t);
      }
      function dismiss(t) {
        if (t.leaving) return;
        disarm(t); t.leaving = true;
        const hadFocus = t.el.contains(document.activeElement);
        t.el.classList.add("is-leaving"); t.el.style.opacity = "0"; t.el.style.transform += " translateY(4px) scale(0.98)";
        layout();
        if (hadFocus) { const f = toasts.filter((u) => !u.leaving).pop(); (f ? f.el.querySelector(".ts-x") : deploy).focus(); }
        ctx.after(reduced ? 0 : 160, () => { t.el.remove(); toasts = toasts.filter((u) => u !== t); });
      }
      function setExpanded(on) { if (on === expanded) return; expanded = on; toasts.forEach(on ? disarm : arm); layout(); }
      section.addEventListener("pointerenter", () => setExpanded(true), sig);
      section.addEventListener("pointerleave", () => setExpanded(false), sig);
      section.addEventListener("focusin", () => setExpanded(true), sig);
      section.addEventListener("focusout", (e) => { if (!section.contains(e.relatedTarget)) setExpanded(false); }, sig);

      /* A deploy: the row says Building, a toast says it started, and a beat later another says it is live. */
      let which = 0;
      function ship() {
        const i = which, p = PROJECTS[i];
        which = (which + 1) % PROJECTS.length;
        deploy.textContent = "Deploy " + PROJECTS[which].name;
        states[i].textContent = states[i].dataset.s = "Building";
        add("Deploying " + p.name, "From " + p.branch + ", started just now");
        ctx.after(BUILD, () => { states[i].textContent = states[i].dataset.s = "Ready"; add(p.name + " is live", p.url + " · built in " + p.secs + "s"); });
      }
      deploy.addEventListener("click", ship, sig);

      const ro = new ResizeObserver(() => { const v = host.clientWidth < 500 ? 2 : 3; if (v !== visible) { visible = v; layout(); } });
      ro.observe(host); visible = host.clientWidth < 500 ? 2 : 3;

      /* The self-run: it deploys, the toasts stack, a ghost looks at them, then it keeps deploying until a hand arrives. */
      ctx.onHand(() => {
        if (ghost) { ghost = false; if (!section.matches(":hover") && !section.contains(document.activeElement)) setExpanded(false); }
        if (!timersOn) { timersOn = true; toasts.forEach(arm); }
      });
      const press = () => { deploy.classList.add("is-pressed"); ctx.after(110, () => deploy.classList.remove("is-pressed")); ship(); };
      if (reduced) { add("api is live", "api.atlas.app · built in 52s"); add("web is live", "atlas.app · built in 38s"); }
      else {
        ctx.after(500, () => ghost && press());
        ctx.after(1300, () => ghost && press());
        ctx.after(4400, () => ghost && setExpanded(true));
        ctx.after(6400, () => { if (!ghost) return; setExpanded(false); ctx.every(3600, () => ghost && press()); });
      }

      /* The panel's rows settle from above and land, once. */
      if (!reduced) [host.querySelector(".ts-head"), ...host.querySelectorAll(".ts-rows li")].forEach((el, i) => {
        el.style.opacity = "0";
        ctx.after(i * 40, () => ctx.spring(-8, (y) => { el.style.transform = `translateY(${y.toFixed(2)}px)`; el.style.opacity = String(Math.min(1, 1 + y / 8)); }, { duration: 0.35, bounce: 0.12 }).set(0));
      });
      return { destroy() { ro.disconnect(); } };
    },
  });
})();
