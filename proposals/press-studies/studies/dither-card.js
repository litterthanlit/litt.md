/* Dither Card, after litterthanlit/components, redesigned in Press: a workspace's project picker. The three projects sit
   in a tray, because you choose among them, and the current one is raised out of it as a block that carries its picture
   (its creature in three-tone ordered dither, drawn in the project's own data hue: the art is content and the hue is its
   identity). Picking another moves the block across the tray on the responsive spring; a press sinks it and sends a
   ring through the dots. The pictures of the projects you have not picked lie still in the tray. The shader is the
   original's. */
(function () {
  const S = ".fs-dither-card";
  const VERTEX = "attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }";
  const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uHover; uniform vec3 uRipple; uniform float uPattern; uniform vec3 uInk;
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return v; }
float contour(float x, float n, float sharp) { return pow(abs(cos(x * n * 3.14159)), sharp); }
float ellipse(vec2 p, vec2 c, vec2 r) { return length((p - c) / r) - 1.0; }
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float wing(vec2 q, vec2 c, vec2 r, float tilt, vec2 eye) {
  vec2 w = rot(tilt) * (q - c); float d = length(w / r) - 1.0; if (d > 0.0) return 0.0;
  float veins = contour(atan(q.y, q.x) * 0.9, 3.0, 24.0) * 0.25; float rim = smoothstep(-0.28, -0.16, d);
  float e = length(q - eye); float spot = smoothstep(0.045, 0.035, e) - smoothstep(0.025, 0.017, e) * 0.85;
  return clamp(0.36 + veins + rim * 0.62 + spot * 0.6, 0.0, 1.0); }
float butterfly(vec2 p, float t, float hair) {
  p.y -= sin(t * 0.9) * 0.025; float flap = 0.3 + 0.7 * abs(cos(t * 2.4)); vec2 q = vec2(abs(p.x) / flap, p.y);
  float v = max(wing(q, vec2(0.15, 0.08), vec2(0.17, 0.12), -0.5, vec2(0.2, 0.12)), wing(q, vec2(0.11, -0.1), vec2(0.11, 0.085), 0.6, vec2(0.13, -0.12)));
  float body = step(abs(p.x), max(0.016, hair)) * step(-0.17, p.y) * step(p.y, 0.15);
  vec2 a = vec2(abs(p.x), p.y - 0.15);
  float antenna = step(abs(a.x - a.y * 0.55), max(0.006, hair)) * step(0.0, a.y) * step(a.y, 0.12);
  float tip = step(length(a - vec2(0.066, 0.12)), max(0.014, hair * 1.5));
  return max(v, max(body, max(antenna, tip))); }
float jellyfish(vec2 p, float t, float hair) {
  float pulse = sin(t * 2.2); p.y -= 0.04 + pulse * 0.02;
  vec2 c = vec2(0.0, 0.08); vec2 r = vec2(0.24 - pulse * 0.025, 0.2 + pulse * 0.02);
  float hem = c.y - 0.02 + 0.012 * sin(p.x * 70.0); float d = ellipse(p, c, r); float bell = 0.0;
  if (d < 0.0 && p.y > hem) { float depth = (p.y - hem) / r.y; bell = 0.32 + contour(d, 4.0, 10.0) * 0.4 + smoothstep(-0.18, -0.06, d) * 0.5 + (1.0 - depth) * 0.12; }
  float tent = 0.0;
  for (int i = 0; i < 6; i++) { float fi = float(i); float x0 = -0.17 + fi * 0.068; float len = 0.34 + 0.08 * sin(fi * 2.3); float y = hem - p.y;
    float sway = sin(y * 16.0 - t * 2.6 + fi * 1.7) * 0.03 * smoothstep(0.0, 0.2, y);
    float width = max(mix(0.009, 0.003, clamp(y / len, 0.0, 1.0)), hair);
    tent = max(tent, step(abs(p.x - x0 - sway), width) * step(0.0, y) * step(y, len)); }
  return clamp(max(bell, tent), 0.0, 1.0); }
float bloom(vec2 p, float t) {
  float breathe = 1.0 + sin(t * 1.3) * 0.04; p /= breathe; float r = length(p), a = atan(p.y, p.x); float spin = t * 0.25;
  float outer = 0.3 * (0.45 + 0.55 * pow(abs(cos(a * 2.5 + spin)), 0.7));
  float inner = 0.19 * (0.5 + 0.5 * pow(abs(cos(a * 2.5 - spin * 1.4 + 0.63)), 0.7));
  float v = 0.0;
  if (r < outer) v = 0.3 + smoothstep(outer - 0.05, outer - 0.015, r) * 0.6 + contour(a * 0.8 + spin * 0.32, 4.0, 30.0) * 0.12;
  if (r < inner) v = 0.5 + smoothstep(inner - 0.04, inner - 0.01, r) * 0.5;
  if (r < 0.065) v = 0.55 + 0.45 * step(0.5, fract(r * 40.0 - t * 0.3 + sin(a * 8.0) * 0.1));
  return v; }
float field(vec2 uv, float t) {
  float aspect = uRes.x / uRes.y; float fit = min(aspect, 1.0) * 1.3; vec2 p = (uv - 0.5) * vec2(aspect, 1.0) / fit;
  float hair = 0.5 / (uRes.y * fit); float ground = smoothstep(0.45, 0.9, fbm(uv * 3.0 + t * 0.05)) * 0.22;
  float shape = uPattern < 0.5 ? butterfly(p, t, hair) : uPattern < 1.5 ? jellyfish(p, t, hair) : bloom(p, t);
  return max(ground, shape); }
void main() {
  vec2 px = gl_FragCoord.xy; vec2 uv = px / uRes; float v = field(uv, uTime) * 0.86;
  float r = uRes.y * 0.42; float d = distance(px, uMouse); float light = exp(-(d * d) / (r * r)) * uHover;
  float ring = 0.0;
  if (uRipple.z >= 0.0) { float rad = uRipple.z * uRes.y * 1.4; float rd = abs(distance(px, uRipple.xy) - rad); ring = smoothstep(uRes.y * 0.03, 0.0, rd) * exp(-uRipple.z * 2.2); }
  float threshold = bayer8(px); float level = clamp(v + light * 0.55 + ring, 0.0, 1.0);
  float scaled = level * 2.0; float tone = min(2.0, floor(scaled) + step(threshold, fract(scaled)));
  float alpha = tone > 1.5 ? 1.0 : tone > 0.5 ? mix(0.3, 0.55, max(light, ring)) : light * 0.07;
  gl_FragColor = vec4(uInk * alpha, alpha); }`;

  const PATTERNS = { butterfly: 0, jellyfish: 1, bloom: 2 };
  const START = { butterfly: (4 * Math.PI) / 2.4, jellyfish: (3.5 * Math.PI) / 2.2, bloom: 3 };
  const PROJECTS = [
    { name: "Atlas", line: "Web app", hue: "blue", pattern: "butterfly" },
    { name: "Field notes", line: "Docs site", hue: "teal", pattern: "jellyfish" },
    { name: "Harbor", line: "Mobile app", hue: "violet", pattern: "bloom" },
  ];
  const PIXEL = 2, STEP = 2600;

  let swatch = null;
  function readInk(el) {
    swatch = swatch || document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!swatch) return [0.2, 0.4, 0.8];
    swatch.clearRect(0, 0, 1, 1); swatch.fillStyle = "#000"; swatch.fillStyle = getComputedStyle(el).color; swatch.fillRect(0, 0, 1, 1);
    const d = swatch.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  }

  function makeField(holder, pattern) {
    const canvas = document.createElement("canvas");
    holder.appendChild(canvas);
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    const state = { time: START[pattern], hover: 0, hoverTarget: 0, mouse: [0, 0], ripple: [0, 0, -1] };
    if (!gl) return { state, draw() {}, resize() {}, ink() {}, centre: () => [0, 0], toLocal: () => [0, 0], dispose() {} };
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const program = gl.createProgram();
    gl.attachShader(program, sh(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, sh(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(program, n);
    const U = { res: u("uRes"), time: u("uTime"), mouse: u("uMouse"), hover: u("uHover"), ripple: u("uRipple"), pattern: u("uPattern"), ink: u("uInk") };
    const centre = () => [canvas.width / 2, canvas.height / 2];
    const f = {
      state, centre,
      ink() { gl.uniform3fv(U.ink, readInk(canvas)); },
      resize() {
        canvas.width = Math.max(1, Math.round(canvas.clientWidth / PIXEL)); canvas.height = Math.max(1, Math.round(canvas.clientHeight / PIXEL));
        gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.res, canvas.width, canvas.height);
        if (!state.hoverTarget) state.mouse = centre();
      },
      draw() {
        gl.uniform1f(U.time, state.time); gl.uniform2fv(U.mouse, state.mouse); gl.uniform1f(U.hover, state.hover);
        gl.uniform3fv(U.ripple, state.ripple); gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      toLocal(e) {
        const r = canvas.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * canvas.width, (1 - (e.clientY - r.top) / r.height) * canvas.height];
      },
      dispose() { const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); canvas.remove(); },
    };
    gl.uniform1f(U.pattern, PATTERNS[pattern]);
    f.ink(); f.resize(); f.draw();
    return f;
  }

  let uid = 0;
  FlatPlayer.register({
    slug: "dither-card",
    title: "Dither Card",
    tagline: "The picked project stands raised.",
    css: `
${S} .dc { width: min(100%, 300px); display: grid; gap: 8px; -webkit-user-select: none; user-select: none }
${S} .dc-label { font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg-muted); padding: 0 2px }
${S} .dc-tray { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 4px; border-radius: var(--r-surface);
  background: var(--tray); box-shadow: var(--tray-shade) }
${S} .dc-thumb { position: absolute; left: 4px; top: 4px; bottom: 4px; width: calc((100% - 8px) / 3); border-radius: var(--r-control);
  background: var(--block); box-shadow: var(--highlight), var(--block-lift); transform: translateX(calc(var(--x, 0) * 100%)) scale(var(--s, 1));
  transition: box-shadow var(--dur-instant) var(--ease-out) }
${S} .dc-thumb.is-pressed { box-shadow: var(--highlight), var(--block-press) }
${S} .dc-opt { position: relative; display: grid; gap: 6px; padding: 6px 6px 8px; border: 0; border-radius: var(--r-control); background: none; text-align: left;
  color: var(--fg-muted); cursor: pointer; min-width: 0; -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none;
  transition: color var(--dur-instant) var(--ease-out) }
${S} .dc-opt[aria-checked="true"] { color: var(--fg) }
${S} .dc-opt:hover { color: var(--fg) }
${S} .dc-opt:focus-visible { outline: 2px solid var(--focus); outline-offset: 0 }
${S} .dc-art { display: block; aspect-ratio: 4 / 3; border-radius: 2px; overflow: hidden; opacity: 0.5; transition: opacity var(--dur-instant) var(--ease-out) }
${S} .dc-opt[aria-checked="true"] .dc-art, ${S} .dc-opt:hover .dc-art { opacity: 1 }
${S} .dc-art canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated }
${S} .dc-art[data-hue="blue"] { color: var(--data-blue) }
${S} .dc-art[data-hue="teal"] { color: var(--data-teal) }
${S} .dc-art[data-hue="violet"] { color: var(--data-violet) }
${S} .dc-name { display: block; padding: 0 2px; font-size: 13px; font-weight: 500; line-height: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
${S} .dc-line { display: block; padding: 0 2px; margin-top: -6px; font-size: 12px; line-height: 16px; color: var(--fg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
@container (min-width: 520px) {
  ${S} .dc { width: 480px; gap: 10px }
  ${S} .dc-opt { padding: 8px 8px 10px; gap: 8px }
  ${S} .dc-name { font-size: 14px; line-height: 20px } ${S} .dc-line { font-size: 13px; line-height: 18px; margin-top: -8px }
}
`,
    mount(host, ctx) {
      const id = "fs-dc-" + ++uid, reduced = ctx.reduced(), sig = { signal: ctx.signal };
      host.innerHTML = `
<div class="dc">
  <span class="dc-label" id="${id}-l">Project</span>
  <div class="dc-tray" role="radiogroup" aria-labelledby="${id}-l">
    <span class="dc-thumb" aria-hidden="true"></span>
    ${PROJECTS.map((p, i) => `<button type="button" class="dc-opt" role="radio" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}" draggable="false">
      <span class="dc-art" data-hue="${p.hue}" aria-hidden="true"></span><span class="dc-name">${p.name}</span><span class="dc-line">${p.line}</span></button>`).join("")}
  </div>
  <p class="sr-only" aria-live="polite"></p>
</div>`;
      const opts = [...host.querySelectorAll(".dc-opt")], thumb = host.querySelector(".dc-thumb"), live = host.querySelector("[aria-live]");
      const fields = opts.map((o, i) => makeField(o.querySelector(".dc-art"), PROJECTS[i].pattern));
      const move = ctx.spring(0, (x) => thumb.style.setProperty("--x", x.toFixed(4)), { duration: 0.2, bounce: 0 });
      const sink = ctx.spring(1, (s) => thumb.style.setProperty("--s", s.toFixed(4)), { duration: 0.2, bounce: 0 });
      let at = 0;

      function pick(i, say) {
        if (i === at) return;
        opts[at].setAttribute("aria-checked", "false"); opts[at].tabIndex = -1;
        at = i;
        opts[i].setAttribute("aria-checked", "true"); opts[i].tabIndex = 0;
        move.set(i);
        if (say) live.textContent = PROJECTS[i].name + " selected";
        if (reduced) fields.forEach(still);
      }
      function still(f, i) { f.state.hover = f.state.hoverTarget ? 1 : 0; f.draw(); }
      function ring(i, e) { if (reduced) return; const f = fields[i]; f.state.ripple = [...(e ? f.toLocal(e) : f.centre()), 0]; }

      opts.forEach((o, i) => {
        const f = fields[i], art = o.querySelector(".dc-art");
        o.addEventListener("pointerdown", (e) => {
          if (e.button !== 0) return;
          takeOver(); pick(i, true); ring(i, e);
          thumb.classList.add("is-pressed"); sink.set(0.98);
        }, sig);
        art.addEventListener("pointermove", (e) => { f.state.mouse = f.toLocal(e); f.state.hoverTarget = 1; if (reduced) still(f); }, sig);
        art.addEventListener("pointerleave", () => { f.state.hoverTarget = 0; if (reduced) still(f); }, sig);
        o.addEventListener("click", () => { pick(i, true); }, sig);
      });
      const lift = () => { thumb.classList.remove("is-pressed"); sink.set(1); };
      for (const t of ["pointerup", "pointercancel", "pointerleave"]) host.addEventListener(t, lift, sig);

      host.querySelector(".dc-tray").addEventListener("keydown", (e) => {
        const k = e.key, n = opts.length;
        let j = k === "ArrowRight" || k === "ArrowDown" ? (at + 1) % n : k === "ArrowLeft" || k === "ArrowUp" ? (at + n - 1) % n : k === "Home" ? 0 : k === "End" ? n - 1 : -1;
        if (k === " " || k === "Enter") { e.preventDefault(); ring(at); return; }
        if (j < 0) return;
        e.preventDefault(); takeOver(); pick(j, true); opts[j].focus(); ring(j);
      }, sig);

      /* The self-run: a beat apart, the block moves to the next project and its picture rings once. */
      let ghost = !reduced, timer = 0;
      function walk() { if (!ghost) return; const j = (at + 1) % opts.length; pick(j, false); ring(j); timer = ctx.after(STEP, walk); }
      function takeOver() { if (!ghost) return; ghost = false; clearTimeout(timer); }
      ctx.onHand(takeOver);

      /* The set settles from above and lands, once. */
      if (!reduced) opts.forEach((o, i) => {
        o.style.opacity = "0";
        ctx.after(i * 40, () => { const s = ctx.spring(-8, (y) => { o.style.transform = `translateY(${y.toFixed(2)}px)`; o.style.opacity = String(Math.min(1, 1 + y / 8)); }, { duration: 0.35, bounce: 0.12 }); s.set(0); });
      });

      if (reduced) fields.forEach(still);
      else {
        timer = ctx.after(1400, walk);
        ctx.loop((dt) => {
          fields.forEach((f, i) => {
            const s = f.state;
            s.hover += (s.hoverTarget - s.hover) * (1 - Math.exp(-dt * (s.hoverTarget > s.hover ? 10 : 5)));
            if (!s.hoverTarget) s.mouse = f.centre();
            /* Only the current project's picture lives; the others lie still in the tray until a hand is over them. */
            s.time += dt * ((i === at ? 0.4 : 0) + s.hover * 1.1);
            if (s.ripple[2] >= 0) { s.ripple[2] += dt; if (s.ripple[2] > 1.6) s.ripple[2] = -1; }
            f.draw();
          });
        });
      }

      const reink = () => fields.forEach((f) => { f.ink(); f.draw(); });
      const mo = new MutationObserver(reink);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change", reink, sig);
      const ro = new ResizeObserver(() => fields.forEach((f) => { f.resize(); f.draw(); }));
      opts.forEach((o) => ro.observe(o.querySelector(".dc-art")));
      return { destroy() { mo.disconnect(); ro.disconnect(); move.stop(); sink.stop(); fields.forEach((f) => f.dispose()); } };
    },
  });
})();
