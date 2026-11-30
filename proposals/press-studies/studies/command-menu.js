/* Command Menu, after litterthanlit/components, redesigned in Press.
   A workspace's ⌘K palette, floating as glass over the project page it was opened from (the page is real content,
   so the glass has something to be glass over). The query is typed into a field cut into the glass; the results sit
   under it in groups (Commands, Projects, People, Agents), and the current row is raised out of the list as a block
   that glides from row to row on the responsive spring, never bouncing. Typing changes the list at once and the block
   jumps to the first row. Enter runs the row: the palette leaves quicker than it came and the page says what
   happened, in words. The matching is the original's idea: each word of the query must appear in order in a label,
   scored for starts, word starts and runs. Combobox and listbox, the caret never leaves the field, a quiet count.
   Removed: the player's screen, the accent bar and its clipped white copy of the rows, the 2,400 takes. */
(function () {
  const ITEMS = [
    ["Commands", "New project"], ["Commands", "Invite a member"], ["Commands", "Create an API key"], ["Commands", "Deploy main to production"],
    ["Commands", "Open billing"], ["Commands", "Open usage"], ["Commands", "Rotate the signing secret"],
    ["Projects", "Harbor"], ["Projects", "Atlas"], ["Projects", "Lumen"], ["Projects", "Quarry"],
    ["People", "Ada Park"], ["People", "Rui Santos"], ["People", "Mira Chen"],
    ["Agents", "Scribe, writes release notes"], ["Agents", "Triage, sorts new issues"],
  ].map(([group, label], i) => ({ group, label, id: i }));
  const DONE = { "Commands": (l) => l.replace(/^Open /, "Opened ").replace(/^New project$/, "Started a new project").replace(/^Invite a member$/, "Opened the invite form")
    .replace(/^Create an API key$/, "Created an API key").replace(/^Deploy main to production$/, "Deploying main to production").replace(/^Rotate the signing secret$/, "Rotated the signing secret"),
    "Projects": (l) => "Opened " + l, "People": (l) => "Opened " + l + "'s profile", "Agents": (l) => "Opened " + l.split(",")[0] };

  /* The best way the query's words fit the label: each word in order, its letters in order; a letter scores more at
     the label's start, at a word's start and in a run. Null when a word does not fit. */
  function score(label, query) {
    const L = label.toLowerCase(), words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let from = 0, total = 0;
    for (const w of words) {
      let best = null;
      for (let s = from; s < L.length; s++) {
        if (L[s] !== w[0]) continue;
        let i = s, sc = 0, prev = -2, ok = true;
        for (const ch of w) {
          while (i < L.length && L[i] !== ch) i++;
          if (i >= L.length) { ok = false; break; }
          sc += 1 + (i === 0 ? 4 : /[\s,]/.test(L[i - 1]) ? 3 : 0) + (i === prev + 1 ? 2 : 0);
          prev = i; i++;
        }
        if (ok && (!best || sc > best.sc)) best = { sc, end: i };
      }
      if (!best) return null;
      total += best.sc; from = best.end;
    }
    return total;
  }
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || "");

  FlatPlayer.register({
    slug: "command-menu",
    title: "Command Menu",
    tagline: "One box for every command, project, person and agent in a workspace.",
    css: `
.fs-command-menu .cm { position: relative; width: min(100%, 600px); height: 420px; font-family: var(--font) }
.fs-command-menu.is-tile .cm { height: 236px; width: min(100%, 320px) }
.fs-command-menu .cm-page { position: absolute; inset: 0; background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); padding: 16px; overflow: hidden }
.fs-command-menu .cm-top { display: flex; align-items: center; justify-content: space-between; gap: 12px }
.fs-command-menu .cm-top h3 { margin: 0; font-size: 14px; font-weight: 500; line-height: 20px }
.fs-command-menu .cm-said { margin: 2px 0 0; min-height: 20px; font-size: 13px; line-height: 20px; color: var(--fg-muted) }
.fs-command-menu .cm-open { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 8px 0 12px; border-radius: var(--r-control); cursor: pointer;
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); color: var(--fg); -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out) }
.fs-command-menu .cm-open:hover { background: var(--surface-2) }
.fs-command-menu .cm-open:active { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
.fs-command-menu .cm-open:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-command-menu kbd { font: 400 12px/1 var(--mono); color: var(--fg-muted) }
.fs-command-menu .cm-rows { list-style: none; margin: 16px 0 0; padding: 0 }
.fs-command-menu .cm-rows li { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; box-shadow: 0 -1px 0 var(--line); font-size: 13px; line-height: 20px }
.fs-command-menu .cm-rows li span:last-child { color: var(--fg-muted); white-space: nowrap }
.fs-command-menu .cm-rows li span:first-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0 }
.fs-command-menu .cm-glass { position: absolute; left: 50%; top: 56px; width: min(calc(100% - 32px), 480px); translate: -50% 0; border-radius: var(--r-surface);
  background: var(--glass-bg); -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)); backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--highlight), var(--shadow-float); padding: 8px }
.fs-command-menu.is-tile .cm-glass { top: 44px; width: calc(100% - 24px) }
.fs-command-menu .cm-glass[hidden] { display: none }
.fs-command-menu .cm-field { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 12px; border-radius: var(--r-control); background: var(--cut); box-shadow: var(--cut-shade), inset 0 0 0 1px var(--line-control) }
.fs-command-menu .cm-field:focus-within { outline: 2px solid var(--focus); outline-offset: 1px }
.fs-command-menu .cm-field svg { flex: none; width: 14px; height: 14px; fill: none; stroke: var(--fg-muted); stroke-width: 1.5; stroke-linecap: round }
.fs-command-menu .cm-field input { all: unset; flex: 1; min-width: 0; font: 400 14px/20px var(--font); color: var(--fg) }
.fs-command-menu .cm-field input::placeholder { color: var(--fg-muted) }
.fs-command-menu .cm-list { position: relative; margin-top: 8px; padding: 2px; border-radius: var(--r-control); background: var(--tray); box-shadow: var(--tray-shade); max-height: 240px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin }
.fs-command-menu.is-tile .cm-list { max-height: 120px; overflow: hidden }
.fs-command-menu .cm-block { position: absolute; left: 2px; right: 2px; top: 0; height: 36px; border-radius: calc(var(--r-control) - 2px); background: var(--block); box-shadow: var(--highlight), var(--block-lift); will-change: transform; pointer-events: none }
.fs-command-menu .cm-block[hidden] { display: none }
.fs-command-menu .cm-group { position: relative; padding: 10px 12px 4px; font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg-muted) }
.fs-command-menu .cm-opt { position: relative; display: flex; align-items: center; height: 36px; padding: 0 12px; font-size: 14px; color: var(--fg-muted); cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  transition: color var(--dur-instant) var(--ease-out) }
.fs-command-menu .cm-opt[aria-selected="true"] { color: var(--fg) }
.fs-command-menu .cm-opt span { overflow: hidden; text-overflow: ellipsis }
.fs-command-menu .cm-empty { padding: 24px 12px; text-align: center; font-size: 13px; color: var(--fg-muted) }
.fs-command-menu .cm-count { padding: 8px 12px 2px; font-size: 12px; line-height: 16px; color: var(--fg-muted); margin-top: 4px }
.fs-command-menu.is-tile .cm-count { display: none }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced(), on = (el, t, f, o) => el.addEventListener(t, f, Object.assign({ signal: S }, o));
      const uid = "cm-" + Math.random().toString(36).slice(2, 7);
      host.innerHTML = `
<div class="cm">
  <div class="cm-page">
    <div class="cm-top"><h3>Harbor</h3><button type="button" class="cm-open" aria-haspopup="dialog">Search <kbd>${isMac ? "⌘K" : "Ctrl K"}</kbd></button></div>
    <p class="cm-said" aria-live="polite"></p>
    <ul class="cm-rows" aria-label="Recent deploys">
      <li><span>main · Fix the checkout total</span><span>Ready</span></li>
      <li><span>main · Add the usage chart</span><span>Ready</span></li>
      <li><span>preview · Rename workspace plans</span><span>Building</span></li>
      <li><span>main · Bump the API client</span><span>Ready</span></li>
      <li><span>main · Cache the plan lookup</span><span>Ready</span></li>
      <li><span>preview · Try the new invite flow</span><span>Failed</span></li>
    </ul>
  </div>
  <div class="cm-glass" role="dialog" aria-label="Command menu">
    <label class="cm-field"><svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.25"/><path d="M9.2 9.2 12 12"/></svg>
      <input type="text" role="combobox" aria-expanded="true" aria-controls="${uid}-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Search or run a command" aria-label="Search or run a command"></label>
    <div class="cm-list" id="${uid}-list" role="listbox" aria-label="Results"><span class="cm-block" aria-hidden="true"></span></div>
    <div class="cm-count" aria-hidden="true"></div>
  </div>
  <p class="sr-only" aria-live="polite" data-count></p>
</div>`;
      const $ = (s) => host.querySelector(s);
      const glass = $(".cm-glass"), input = $("input"), list = $(".cm-list"), block = $(".cm-block"), countEl = $(".cm-count"), said = $(".cm-said"), opener = $(".cm-open"), srCount = $("[data-count]");
      let rows = [], sel = 0, isOpen = true, selfRun = true;
      const glide = ctx.spring(0, (y) => { block.style.transform = `translateY(${y.toFixed(2)}px)`; }, { duration: 0.2, bounce: 0 });

      function filter() {
        const q = input.value;
        let found = ITEMS.map((it) => ({ it, s: q.trim() ? score(it.label, q) : 0 })).filter((x) => x.s !== null);
        const groups = [...new Set(ITEMS.map((i) => i.group))];
        found = groups.flatMap((g) => found.filter((x) => x.it.group === g).sort((a, b) => b.s - a.s));
        [...list.querySelectorAll(".cm-group, .cm-opt, .cm-empty")].forEach((el) => el.remove());
        rows = [];
        let last = "";
        for (const { it } of found) {
          if (it.group !== last) { last = it.group; const h = document.createElement("div"); h.className = "cm-group"; h.setAttribute("role", "presentation"); h.textContent = it.group; list.appendChild(h); }
          const o = document.createElement("div");
          o.className = "cm-opt"; o.id = uid + "-o" + it.id; o.setAttribute("role", "option"); o.setAttribute("aria-selected", "false");
          o.innerHTML = "<span></span>"; o.firstChild.textContent = it.label;
          o._it = it; list.appendChild(o); rows.push(o);
        }
        if (!rows.length) { const e = document.createElement("div"); e.className = "cm-empty"; e.textContent = "Nothing matches “" + q.trim() + "”"; list.appendChild(e); }
        const n = rows.length;
        countEl.textContent = n === 1 ? "1 result" : n + " results";
        srCount.textContent = q.trim() ? countEl.textContent : "";
        list.scrollTop = 0;
        select(0, false);
      }
      function select(i, smooth) {
        if (!rows.length) { block.hidden = true; input.removeAttribute("aria-activedescendant"); return; }
        block.hidden = false;
        sel = (i + rows.length) % rows.length;
        rows.forEach((r, k) => r.setAttribute("aria-selected", k === sel ? "true" : "false"));
        const r = rows[sel];
        input.setAttribute("aria-activedescendant", r.id);
        if (smooth) glide.set(r.offsetTop); else glide.jump(r.offsetTop);
        const top = r.offsetTop, bottom = top + r.offsetHeight, head = r.previousElementSibling && r.previousElementSibling.classList.contains("cm-group") ? r.previousElementSibling.offsetHeight : 0;
        if (top - head < list.scrollTop) list.scrollTop = top - head;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
      }
      function run(i) {
        const r = rows[i]; if (!r) return;
        said.textContent = DONE[r._it.group](r._it.label) + ".";
        close(true);
      }
      function open(fromHand) {
        if (isOpen) return;
        isOpen = true; glass.hidden = false; input.value = ""; filter();
        if (!reduced && glass.animate) glass.animate([{ opacity: 0, transform: "translateY(4px) scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)" });
        if (fromHand) input.focus({ preventScroll: true });
      }
      function close(back) {
        if (!isOpen) return;
        isOpen = false;
        const hadFocus = glass.contains(document.activeElement);
        const done = () => { if (!isOpen) glass.hidden = true; };
        if (!reduced && glass.animate) glass.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(4px) scale(0.98)" }], { duration: 150, easing: "ease-out" }).finished.then(done, done);
        else done();
        if (back && hadFocus) opener.focus({ preventScroll: true });
      }

      on(input, "input", filter);
      on(input, "keydown", (e) => {
        if (e.isComposing) return;
        if (e.key === "ArrowDown") { e.preventDefault(); select(sel + 1, true); }
        else if (e.key === "ArrowUp") { e.preventDefault(); select(sel - 1, true); }
        else if (e.key === "Home" && e.ctrlKey) { e.preventDefault(); select(0, true); }
        else if (e.key === "Enter") { e.preventDefault(); run(sel); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (input.value) { input.value = ""; filter(); } else close(true); }
      });
      on(list, "mousedown", (e) => e.preventDefault());
      on(list, "pointermove", (e) => { const o = e.target.closest(".cm-opt"); if (o) { const i = rows.indexOf(o); if (i !== sel) select(i, true); } });
      on(list, "click", (e) => { const o = e.target.closest(".cm-opt"); if (o) run(rows.indexOf(o)); });
      on(opener, "click", () => open(true));
      on(host, "keydown", (e) => { if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (isOpen) close(true); else open(true); } });
      on(input, "focus", () => { selfRun = false; });

      filter();

      /* The ghost types a few searches and walks the rows; the first hand stops it where it is. */
      const SCRIPT = [["inv", 0], ["", 0], ["bil", 0], ["", 0], ["ada", 0], ["", 0], ["dep", 1]];
      let k = 0;
      function ghost() {
        if (!selfRun || reduced) return;
        const [word, moves] = SCRIPT[k % SCRIPT.length]; k++;
        if (!word) { ctx.after(900, () => { if (!selfRun) return; input.value = ""; filter(); ctx.after(500, () => { if (!selfRun) return; select(1, true); ctx.after(500, () => { if (selfRun) { select(2, true); ctx.after(700, ghost); } }); }); }); return; }
        let c = 0;
        const type = () => {
          if (!selfRun) return;
          input.value = word.slice(0, ++c); filter();
          if (c < word.length) ctx.after(140, type);
          else ctx.after(600, () => { if (!selfRun) return; if (moves) select(sel + moves, true); ctx.after(900, ghost); });
        };
        type();
      }
      ctx.onHand(() => { selfRun = false; });
      ctx.after(700, ghost);

      if (!reduced && host.animate) {
        glass.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: 529, delay: 80, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" });
      }
      return { destroy() { glide.stop(); } };
    },
  });
})();
