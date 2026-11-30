/* Gradient Keys, after litterthanlit/components, redesigned in Press.
   The product underneath is a project's cover setting: the card a project shows on its workspace's home, with its
   header art (the original's long exposure, streaks of a traditional Japanese palette flowing along their curves)
   and, under it, the three covers to pick from in a tray, the chosen one raised out of it as a block that slides
   across on the responsive spring. The art crossfades to the new palette on the same spring. Kept: the keys are
   radios (one tab stop, arrows), the selection steps every 2s by itself until a hand arrives. Removed: the launcher
   window, the plate, the press ring, the hardware keys. */
(function () {
  const PALETTES = [
    { id: "wakatake", name: "Wakatake", line: "Young bamboo",
      base: [[18, 46, 34], [44, 96, 68]], streaks: [[104, 190, 141], [166, 214, 160], [58, 132, 90], [214, 238, 204]] },
    { id: "ai", name: "Ai", line: "Indigo to asagi",
      base: [[14, 24, 60], [30, 70, 104]], streaks: [[40, 78, 160], [72, 148, 160], [134, 192, 204], [206, 232, 238]] },
    { id: "sakura", name: "Sakura", line: "Cherry to gofun",
      base: [[132, 70, 94], [214, 150, 168]], streaks: [[252, 222, 226], [238, 168, 186], [198, 108, 140], [255, 250, 242]] },
  ];
  const rgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  /* Fixed streaks, one set for every palette, so a change reads as the same exposure in new light. */
  const STREAKS = Array.from({ length: 34 }, (_, i) => {
    const r = (n) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    return { y: r(1) * 1.3 - 0.15, bend: 0.12 + r(2) * 0.3, w: 0.6 + r(3) * 3.2, a: 0.25 + r(4) * 0.5, c: i % 4, dash: 60 + r(5) * 180, gap: 20 + r(6) * 70, speed: 6 + r(7) * 16, phase: r(8) * 100 };
  });
  const W = 192, H = 96;

  function paint(g, pal, t, alpha) {
    g.globalAlpha = alpha;
    const bg = g.createLinearGradient(0, H, W, 0);
    bg.addColorStop(0, rgb(pal.base[0], 1)); bg.addColorStop(1, rgb(pal.base[1], 1));
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.lineCap = "round";
    for (const s of STREAKS) {
      g.beginPath();
      const y0 = s.y * H;
      g.moveTo(-10, y0 + H * s.bend * 0.6);
      g.bezierCurveTo(W * 0.35, y0 + H * s.bend * 0.2, W * 0.65, y0 - H * s.bend * 0.3, W + 10, y0 - H * s.bend);
      g.strokeStyle = rgb(pal.streaks[s.c], s.a * alpha);
      g.lineWidth = s.w;
      g.setLineDash([s.dash, s.gap]);
      g.lineDashOffset = -(s.phase + t * s.speed);
      g.globalAlpha = 1;
      g.stroke();
      g.globalAlpha = alpha;
    }
    g.setLineDash([]);
    g.globalAlpha = 1;
  }

  FlatPlayer.register({
    slug: "gradient-keys",
    title: "Gradient Keys",
    tagline: "Pick a project's cover: long exposures in Japanese palettes.",
    css: `
.fs-gradient-keys .gk { width: min(100%, 440px); font-family: var(--font); user-select: none; -webkit-user-select: none }
.fs-gradient-keys .gk-card { background: var(--surface-1); border-radius: var(--r-surface); box-shadow: var(--highlight), 0 0 0 1px var(--line); padding: 4px 4px 16px }
.fs-gradient-keys .gk-cover { position: relative; display: block; width: 100%; aspect-ratio: 2 / 1; border-radius: var(--r-control); overflow: hidden; background: var(--surface-3) }
.fs-gradient-keys .gk-cover canvas { display: block; width: 100%; height: 100%; filter: blur(1.5px); transform: scale(1.04) }
.fs-gradient-keys .gk-meta { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 12px 12px 0 }
.fs-gradient-keys .gk-name { font-size: 14px; font-weight: 500; line-height: 20px; color: var(--fg); white-space: nowrap }
.fs-gradient-keys .gk-sub { font-size: 13px; line-height: 20px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0 }
.fs-gradient-keys .gk-field { margin: 16px 12px 0; padding: 0; border: 0; min-width: 0 }
.fs-gradient-keys .gk-legend { padding: 0; margin: 0 0 8px; font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg-muted) }
.fs-gradient-keys .gk-tray { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); padding: 2px; border-radius: var(--r-control); background: var(--tray); box-shadow: var(--tray-shade) }
.fs-gradient-keys .gk-tray:has(input:focus-visible) { outline: 2px solid var(--focus); outline-offset: 2px }
.fs-gradient-keys .gk-block { position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / 3); border-radius: calc(var(--r-control) - 2px);
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); will-change: transform }
.fs-gradient-keys .gk-tray:active .gk-block { box-shadow: var(--highlight), var(--block-press) }
.fs-gradient-keys .gk-key { position: relative; display: flex; align-items: center; justify-content: center; gap: 8px; height: 36px; padding: 0 8px; cursor: pointer; min-width: 0;
  font-size: 13px; font-weight: 500; color: var(--fg-muted); transition: color var(--dur-instant) var(--ease-out); -webkit-tap-highlight-color: transparent }
.fs-gradient-keys .gk-key:has(input:checked) { color: var(--fg) }
.fs-gradient-keys .gk-key input { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; pointer-events: none }
.fs-gradient-keys .gk-chip { flex: none; width: 14px; height: 14px; border-radius: 2px; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12) }
.fs-gradient-keys .gk-key span:last-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.fs-gradient-keys.is-tile .gk { width: min(100%, 300px) }
.fs-gradient-keys.is-tile .gk-cover { aspect-ratio: 2.3 / 1 }
.fs-gradient-keys.is-tile .gk-card { padding-bottom: 12px }
.fs-gradient-keys.is-tile .gk-meta { padding-top: 10px }
.fs-gradient-keys.is-tile .gk-field { margin-top: 10px }
.fs-gradient-keys.is-tile .gk-legend { display: none }
.fs-gradient-keys.is-tile .gk-key { height: 32px; font-size: 12px; gap: 6px }
@container (max-width: 340px) { .fs-gradient-keys .gk-chip { display: none } }
.fs-gradient-keys.is-tile .gk-chip { display: none }
`,
    mount(host, ctx) {
      const S = ctx.signal, reduced = ctx.reduced();
      const name = "gk-" + Math.random().toString(36).slice(2, 7);
      host.innerHTML = `
<div class="gk">
  <div class="gk-card">
    <div class="gk-cover" role="img"><canvas width="${W}" height="${H}"></canvas></div>
    <div class="gk-meta"><span class="gk-name">Harbor</span><span class="gk-sub"></span></div>
    <fieldset class="gk-field">
      <legend class="gk-legend">Cover</legend>
      <div class="gk-tray"><span class="gk-block" aria-hidden="true"></span>
        ${PALETTES.map((p, i) => {
          const a = p.streaks[0], b = p.base[1];
          return `<label class="gk-key"><input type="radio" name="${name}" value="${i}"${i === 1 ? " checked" : ""}><span class="gk-chip" style="background:linear-gradient(135deg, ${rgb(b, 1)}, ${rgb(a, 1)})" aria-hidden="true"></span><span>${p.name}</span></label>`;
        }).join("")}
      </div>
    </fieldset>
  </div>
  <p class="sr-only" aria-live="polite"></p>
</div>`;
      const cover = host.querySelector(".gk-cover"), canvas = host.querySelector("canvas"), g = canvas.getContext("2d");
      const block = host.querySelector(".gk-block"), sub = host.querySelector(".gk-sub"), live = host.querySelector("[aria-live]");
      const inputs = [...host.querySelectorAll("input")];
      let cur = 1, prev = 1, mixT = 1, time = 0, selfRun = true;

      const slide = ctx.spring(cur, (x) => { block.style.transform = `translateX(${(x * 100).toFixed(3)}%)`; }, { duration: 0.2, bounce: 0 });
      slide.jump(cur);
      const fade = ctx.spring(1, (x) => { mixT = x; if (reduced) draw(); }, { duration: 0.2, bounce: 0 });
      function draw() {
        paint(g, PALETTES[prev], time, 1);
        if (mixT < 1 && prev !== cur) paint(g, PALETTES[cur], time, mixT);
        else paint(g, PALETTES[cur], time, 1);
      }
      function choose(i, say) {
        if (i === cur) return;
        prev = cur; cur = i;
        inputs[i].checked = true;
        slide.set(i);
        fade.jump(0); fade.set(1);
        const p = PALETTES[i];
        sub.textContent = p.name + " · " + p.line;
        cover.setAttribute("aria-label", "Cover, " + p.name + ", " + p.line.toLowerCase());
        if (say) live.textContent = "Cover set to " + p.name;
      }
      {
        const p = PALETTES[cur];
        sub.textContent = p.name + " · " + p.line;
        cover.setAttribute("aria-label", "Cover, " + p.name + ", " + p.line.toLowerCase());
      }
      inputs.forEach((inp, i) => inp.addEventListener("change", () => { if (inp.checked) choose(i, true); }, { signal: S }));

      draw();
      if (!reduced) ctx.loop((dt) => { time += dt; draw(); });

      ctx.onHand(() => { selfRun = false; });
      if (!reduced) ctx.every(2000, () => { if (selfRun) choose((cur + 1) % PALETTES.length, false); });

      if (!reduced && host.animate) {
        [host.querySelector(".gk-cover"), host.querySelector(".gk-meta"), host.querySelector(".gk-field")].forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
            { duration: 529, delay: i * 40, easing: "cubic-bezier(0.3, 1.25, 0.45, 1)", fill: "backwards" }));
      }
      return { destroy() { slide.stop(); fade.stop(); } };
    },
  });
})();
