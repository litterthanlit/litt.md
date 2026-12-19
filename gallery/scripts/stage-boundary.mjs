/** Run in Chromium after opening variants. The accessibility shards already visit every
 * component in every world, in both themes and viewports. Materials also runs this
 * against its own routes and injects an invisible demo in its self-test. */
export function stageFailures() {
  const failures = [];
  for (const section of document.querySelectorAll('main section[data-arrive="stage"]:not([hidden])')) {
    if (!section.querySelector('[data-stage="demo"]')) failures.push("Missing demo frame");
  }
  const stages = document.querySelectorAll("[data-stage]");
  if (!stages.length) return failures;

  // Canvas resolves computed colours (including color-mix) and composites translucent fills.
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const paint = (color) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
  };
  const visible = (color) => {
    ctx.clearRect(0, 0, 1, 1);
    paint(color);
    return ctx.getImageData(0, 0, 1, 1).data[3] > 0;
  };
  const lightness = (fill) => {
    paint("white");
    paint(getComputedStyle(document.documentElement).backgroundColor);
    paint(getComputedStyle(document.body).backgroundColor);
    paint(fill);
    const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (c) => c / 255);
    return (Math.max(r, g, b) + Math.min(r, g, b)) / 2; // HSL lightness
  };
  const shadow = (value) => value.split(/,(?![^()]*\))/).some((layer) => {
    const color = layer.match(/(?:rgba?|oklch|oklab|color|hsla?)\([^()]*\)/)?.[0];
    return color && visible(color) && layer.match(/-?[\d.]+px/g)?.some((length) => parseFloat(length) !== 0);
  });
  const page = lightness("transparent");
  for (const stage of stages) {
    const style = getComputedStyle(stage);
    const edge = ["outline", "borderTop", "borderRight", "borderBottom", "borderLeft"].some(
      (side) => !["none", "hidden"].includes(style[side + "Style"]) && parseFloat(style[side + "Width"]) > 0 && visible(style[side + "Color"]),
    );
    if (edge || shadow(style.boxShadow) || Math.abs(lightness(style.backgroundColor) - page) >= 0.03) continue;
    const section = stage.closest("section");
    failures.push(`${stage.dataset.stage} has no visible boundary in ${section?.getAttribute("aria-label") || section?.getAttribute("aria-labelledby") || "main"}`);
  }
  return failures;
}
