/* One-Time Code, after litterthanlit/components, redesigned in Press: the step before a workspace makes a new API key.
   One surface: six cells cut into it, because a code is something you type, and a raised block under them to send a
   new one. It is one real input laid over the cells, so paste ("482-913" lands as 482913), autofill, password
   managers, screen readers and native selection all work; the cells follow its selection. Each figure lands in its
   cell from a few px above, with weight, on the responsive spring. A right code says Verified and the cells lie
   still; a wrong one draws the cells' line in the danger tone and says so in words. Nothing shakes. */
(function () {
  const S = ".fs-one-time-code";
  const LENGTH = 6;
  const SETTLE = { duration: 529, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)" };
  const LAND = { duration: 425, easing: "cubic-bezier(0.25, 1, 0.4, 1)" };
  /* Codes as the email sends them; on the second round the ghost swaps two figures, then fixes them. */
  const ROUNDS = [{ sent: "482913" }, { sent: "730516", slip: "730561" }, { sent: "159260" }, { sent: "604871", slip: "604817" }];
  const VERIFY = 600, START = 900;
  const beat = () => 170 + Math.random() * 90;
  let uid = 0;

  FlatPlayer.register({
    slug: "one-time-code",
    title: "One-Time Code",
    tagline: "Six cells cut in, one real input over them.",
    css: `
${S} .oc { width: min(100%, 420px); background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line);
  padding: 20px }
${S} .oc-title { margin: 0; font: 500 18px/28px var(--font); letter-spacing: -0.015em }
${S} .oc-sub { margin: 2px 0 0; color: var(--fg-muted); font-size: 13px; line-height: 20px }
${S} .oc-field { position: relative; margin-top: 16px; border-radius: var(--r-control) }
${S} .oc-field:has(input:focus-visible) { outline: 2px solid var(--focus); outline-offset: 4px }
${S} .oc-cells { display: grid; grid-template-columns: repeat(${LENGTH}, minmax(0, 1fr)); gap: 8px }
${S} .oc-cell { position: relative; height: 44px; border-radius: var(--r-control); background: var(--cut);
  box-shadow: inset 0 0 0 1px var(--line-control), var(--cut-shade); display: grid; place-items: center; overflow: hidden;
  font-size: 18px; font-weight: 500; line-height: 1; color: var(--fg); font-variant-numeric: tabular-nums;
  transition: box-shadow var(--dur-instant) var(--ease-out), color var(--dur-instant) var(--ease-out) }
${S} .oc-cell:nth-child(3) { margin-right: 8px }
${S} .oc-cell.is-caret { box-shadow: inset 0 0 0 1px var(--focus), var(--cut-shade) }
${S} .oc-cell.is-selected { box-shadow: inset 0 0 0 1px var(--focus), var(--cut-shade); background: color-mix(in oklab, var(--cut), var(--accent) 10%) }
${S} .oc-fig { display: block }
${S} .oc-bar { position: absolute; left: 50%; top: 50%; width: 1px; height: 20px; translate: -50% -50%; background: var(--fg);
  animation: oc-blink 1.1s steps(1) infinite }
@keyframes oc-blink { 50% { opacity: 0 } }
@media (prefers-reduced-motion: reduce) { ${S} .oc-bar { animation: none } }
${S} .oc-cells[data-s="pending"] .oc-cell { color: var(--fg-muted) }
${S} .oc-cells[data-s="error"] .oc-cell { box-shadow: inset 0 0 0 1px var(--danger), var(--cut-shade) }
${S} .oc-cells[data-s="success"] .oc-cell { box-shadow: inset 0 0 0 1px var(--line-strong), var(--cut-shade) }
${S} .oc-input { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; margin: 0; padding: 0; border: 0; cursor: text;
  background: transparent; color: transparent; caret-color: transparent; font-size: 16px; outline: none; -webkit-text-fill-color: transparent }
${S} .oc-input::selection { background: transparent; color: transparent }
${S} .oc-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; min-height: 32px }
${S} .oc-status { margin: 0; font-size: 13px; line-height: 20px; color: var(--fg-muted) }
${S} .oc-status[data-s="error"] { color: var(--danger) }
${S} .oc-status[data-s="success"] { color: var(--success); font-weight: 500 }
${S} .oc-resend { flex: none; height: 32px; padding: 0 12px; border: 0; border-radius: var(--r-control); background: var(--block); color: var(--fg);
  box-shadow: var(--highlight), var(--block-lift); font: 500 13px var(--font); cursor: pointer;
  transition: transform var(--dur-instant) var(--ease-out), background-color var(--dur-instant) var(--ease-out), box-shadow var(--dur-instant) var(--ease-out) }
${S} .oc-resend:hover { background: color-mix(in oklab, var(--block), var(--fg) 3%) }
${S} .oc-resend:active { transform: scale(var(--press-scale)); box-shadow: var(--highlight), var(--block-press) }
@media (forced-colors: active) { ${S} .oc-cell { border: 1px solid CanvasText } ${S} .oc-resend { border: 1px solid ButtonText } }
@container (max-width: 380px) {
  ${S} .oc { padding: 16px }
  ${S} .oc-cells { gap: 6px }
  ${S} .oc-cell:nth-child(3) { margin-right: 4px }
  ${S} .oc-foot { flex-wrap: wrap }
}
${S}.is-tile .oc { padding: 16px }
${S}.is-tile .oc-title { font-size: 14px; line-height: 22px }
${S}.is-tile .oc-field { margin-top: 12px }
${S}.is-tile .oc-foot { margin-top: 12px }
`,
    mount(host, ctx) {
      const id = "oc" + ++uid;
      host.innerHTML = `
<section class="oc" aria-labelledby="${id}-t">
  <h3 class="oc-title" id="${id}-t">Confirm it's you</h3>
  <p class="oc-sub">Enter the code we emailed you to create the key.</p>
  <div class="oc-field">
    <div class="oc-cells" aria-hidden="true"></div>
    <input class="oc-input" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="${LENGTH}"
      spellcheck="false" autocorrect="off" autocapitalize="off" aria-label="Verification code" aria-describedby="${id}-s">
  </div>
  <div class="oc-foot">
    <p class="oc-status" id="${id}-s"></p>
    <button class="oc-resend" type="button">Send a new code</button>
  </div>
  <p class="sr-only" role="status"></p>
  <p class="sr-only" role="alert"></p>
</section>`;
      const $ = (s) => host.querySelector(s);
      const root = $(".oc"), cellsEl = $(".oc-cells"), input = $(".oc-input"), statusEl = $(".oc-status"), resend = $(".oc-resend");
      const statusLive = $('[role="status"]'), alertLive = $('[role="alert"]');
      const on = (el, type, fn) => el.addEventListener(type, fn, { signal: ctx.signal });
      if (ctx.tile) { input.tabIndex = -1; resend.tabIndex = -1; }
      const cells = Array.from({ length: LENGTH }, () => { const c = document.createElement("div"); c.className = "oc-cell"; cellsEl.appendChild(c); return c; });

      let code = "", sel = { start: 0, end: 0 }, status = "idle", engaged = false;
      let round = 0, ghost = true, edits = 0;
      const ghostTimers = [];
      const later = (ms, fn) => { const t = ctx.after(ms, fn); ghostTimers.push(t); return t; };
      const sentNow = () => ROUNDS[round % ROUNDS.length].sent;
      const WORDS = { idle: "The code works for 10 minutes.", pending: "Checking…", error: "That code didn't work. Try again.", success: "Verified. Creating the key…" };

      function render() {
        const start = Math.min(sel.start, code.length), end = Math.min(sel.end, code.length);
        const locked = status === "pending" || status === "success";
        const cursor = !locked && start === end && start < LENGTH && engaged ? start : -1;
        cellsEl.dataset.s = status;
        cells.forEach((c, i) => {
          const ch = code[i] || "";
          const fig = c.querySelector(".oc-fig");
          if ((fig ? fig.textContent : "") !== ch) {
            c.textContent = "";
            if (ch) { const f = document.createElement("span"); f.className = "oc-fig"; f.textContent = ch; c.appendChild(f); }
          }
          const bar = c.querySelector(".oc-bar");
          if (i === cursor && !ch) { if (!bar) { const b = document.createElement("span"); b.className = "oc-bar"; c.appendChild(b); } }
          else if (bar) bar.remove();
          c.classList.toggle("is-selected", engaged && start !== end && i >= start && i < end);
          c.classList.toggle("is-caret", i === cursor || (engaged && !locked && start === end && i === start && !!ch));
        });
        if (input.value !== code) input.value = code;
        input.readOnly = locked;
        input.setAttribute("aria-invalid", String(status === "error"));
        input.setAttribute("aria-busy", String(status === "pending"));
        statusEl.dataset.s = status;
        statusEl.textContent = WORDS[status];
        statusLive.textContent = status === "success" ? "Verified" : status === "pending" ? "Checking" : "";
        alertLive.textContent = status === "error" ? WORDS.error : "";
        if (document.activeElement === input && (input.selectionStart !== start || input.selectionEnd !== end)) input.setSelectionRange(start, end);
      }
      /* A figure lands in its cell from 6px above, with weight. */
      function land(i) {
        if (ctx.reduced()) return;
        const f = cells[i] && cells[i].querySelector(".oc-fig");
        f && f.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], LAND);
      }
      function commit(next, caret) {
        sel = { start: caret, end: caret };
        if (next !== code) {
          const prev = code;
          code = next;
          edits++;
          if (status === "error") status = "idle";
          render();
          for (let i = 0; i < LENGTH; i++) if (next[i] && next[i] !== prev[i]) land(i);
          if (next.length === LENGTH) verify(next);
          return;
        }
        render();
      }
      function insert(text, from, to) {
        const digits = String(text).replace(/\D/g, "");
        if (!digits || status === "pending" || status === "success") return false;
        if (digits.length >= LENGTH) { commit(digits.slice(0, LENGTH), LENGTH); return true; }
        let a = Math.min(from, code.length), b = Math.min(to, code.length);
        if (a === b && code.length >= LENGTH) { if (a >= LENGTH) return false; b = Math.min(LENGTH, a + digits.length); }
        const next = (code.slice(0, a) + digits + code.slice(b)).slice(0, LENGTH);
        commit(next, Math.min(next.length, a + digits.length));
        return true;
      }
      function erase(from, to) {
        if (status === "pending" || status === "success") return false;
        if (from === to) { if (from === 0) return false; from -= 1; }
        commit(code.slice(0, from) + code.slice(to), from);
        return true;
      }
      const reset = () => { code = ""; sel = { start: 0, end: 0 }; status = "idle"; render(); };
      const ghostPress = (k) => k === "back" ? erase(Math.min(sel.start, code.length), Math.min(sel.end, code.length))
        : k === "clear" ? reset() : insert(k, Math.min(sel.start, code.length), Math.min(sel.end, code.length));

      function type(keys, at) { let t = at; for (const k of keys) { later(t, () => ghostPress(k)); t += beat(); } return t; }
      function playRound(r, at) { if (!ghost) return; const { sent, slip } = ROUNDS[r % ROUNDS.length]; type([...(slip || sent)], at); }
      function verify(c) {
        status = "pending"; render();
        const r = round, sent = sentNow();
        ctx.after(VERIFY, () => {
          if (code !== c || status !== "pending") return;
          const ok = c === sent;
          status = ok ? "success" : "error"; render();
          if (!ghost) {
            const at = edits;
            if (ok) ctx.after(2600, () => { if (edits !== at) return; round = r + 1; reset(); });
            return;
          }
          if (ok) {
            later(1900, () => { round = r + 1; reset(); playRound(r + 1, 500); });
          } else {
            const t = type(["back", "back"], 1100);
            type([...sent.slice(4)], t + 160);
          }
        });
      }
      function takeOver() {
        if (!ghost) return;
        ghost = false;
        ghostTimers.forEach(clearTimeout);
        reset();
      }
      ctx.onHand(takeOver);
      on(root, "focusin", () => { takeOver(); engaged = true; render(); });
      on(root, "focusout", (e) => { if (!root.contains(e.relatedTarget)) { engaged = false; render(); } });

      on(input, "beforeinput", (e) => {
        if (e.inputType !== "insertText" || e.data == null || !e.cancelable) return;
        e.preventDefault();
        insert(e.data, input.selectionStart ?? code.length, input.selectionEnd ?? code.length);
      });
      on(input, "input", () => {
        const raw = input.value;
        const next = raw.replace(/\D/g, "").slice(0, LENGTH);
        commit(next, Math.min(next.length, raw.slice(0, input.selectionStart ?? raw.length).replace(/\D/g, "").length));
      });
      on(input, "paste", (e) => { e.preventDefault(); insert(e.clipboardData.getData("text"), input.selectionStart ?? code.length, input.selectionEnd ?? code.length); });
      const selectionChanged = () => {
        if (document.activeElement !== input) return;
        const a = input.selectionStart ?? 0, b = input.selectionEnd ?? 0;
        if (sel.start !== a || sel.end !== b) { sel = { start: a, end: b }; render(); }
      };
      on(input, "select", selectionChanged);
      on(document, "selectionchange", selectionChanged);
      /* A click lands on the cell under it: a filled one is selected, to be typed over. */
      on(input, "click", (e) => {
        if (e.detail > 1 || input.selectionStart !== input.selectionEnd) return;
        const i = cells.findIndex((c) => e.clientX < c.getBoundingClientRect().right);
        const at = Math.min(i === -1 ? LENGTH : i, code.length);
        input.setSelectionRange(at, at < code.length ? at + 1 : at);
        selectionChanged();
      });
      on(resend, "click", () => {
        round++; reset();
        statusLive.textContent = "We sent a new code";
        input.focus();
      });

      if (!ctx.tile && "OTPCredential" in window && navigator.credentials) {
        try {
          navigator.credentials.get({ otp: { transport: ["sms"] }, signal: ctx.signal })
            .then((cred) => { if (cred && cred.code && !ctx.signal.aborted) insert(cred.code, 0, LENGTH); }).catch(() => {});
        } catch (e) {}
      }

      render();
      if (!ctx.reduced()) {
        host.querySelectorAll(".oc-title, .oc-sub, .oc-cell, .oc-foot").forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], Object.assign({ delay: i * 40, fill: "backwards" }, SETTLE)));
      }
      if (ctx.reduced()) ghost = false;
      else playRound(0, START);
      return { destroy() { ghostTimers.forEach(clearTimeout); } };
    },
  });
})();
