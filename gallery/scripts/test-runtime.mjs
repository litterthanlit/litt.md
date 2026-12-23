/** Browser regressions for prop changes and queued cart writes. Uses Playwright and a local fake store. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(path.join(process.env.A11Y_TOOLS || root, "package.json"));
const { chromium } = require("playwright");
const bundle = await build({
  absWorkingDir: root,
  stdin: {
    resolveDir: root,
    contents: `
      export { createElement as h } from "react";
      export { createRoot } from "react-dom/client";
      export { flushSync } from "react-dom";
      export { CardProgress } from "@/components/card";
      export { CHECKPOINTS, Checkpoints } from "@/components/checkpoints";
      export { ParallelAgents } from "@/components/parallel-agents";
      export { ShopifyCart, useShopifyCart } from "@/components/shopify-cart";
      export { RollingNumber } from "@/components/stat";
    `,
  },
  bundle: true,
  write: false,
  globalName: "parts",
  define: { __MATTER_UI_VERSION__: '"test"', "process.env.NODE_ENV": '"production"' },
});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: '<html data-material="flat"><body></body></html>' }));
  await page.goto("http://localhost/");
  const start = new Date("2026-01-01T00:00:00Z");
  await page.clock.install({ time: start });
  await page.addStyleTag({ path: path.resolve(root, "../skills/matter-ui/assets/tokens.css") });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate(() => {
    const { createRoot, flushSync, h, Checkpoints, CHECKPOINTS } = parts;
    const root = createRoot(document.body);
    window.show = (component, props) => flushSync(() => root.render(h(component, props)));
    window.historyOf = (length) => show(Checkpoints, { checkpoints: CHECKPOINTS.slice(0, length) });
    historyOf(0);
    historyOf(4);
  });
  const slider = page.getByRole("slider");
  assert.equal(await slider.getAttribute("aria-valuenow"), "0", "new history follows the latest turn");
  await slider.press("ArrowUp");
  await page.evaluate(() => historyOf(5));
  assert.equal(await slider.getAttribute("aria-valuenow"), "2", "preview keeps the selected turn on append");
  await slider.press("Enter");
  await page.getByRole("button", { name: "Redo" }).click();
  assert.equal(await slider.getAttribute("aria-valuenow"), "0", "redo clears the undo preview");
  assert.equal(await slider.getAttribute("aria-valuemax"), "5");

  await page.evaluate(() => {
    window.answers = [];
    show(parts.ParallelAgents, {
      agents: [
        { name: "Agent0", hue: "sky", state: "done", line: "Done it", progress: 1 },
        { name: "Agent1", hue: "violet", state: "waiting", question: "wants to run a migration" },
      ],
      onAnswer: (agent, answer) => answers.push(agent.name + " " + answer),
    });
  });
  assert.equal(await page.getByRole("button", { name: "Allow" }).count(), 1, "the agent that needs you has Allow inline");
  assert.equal(await page.getByRole("group", { name: "Crew" }).locator(":scope > [data-state]").first().getAttribute("data-state"), "waiting", "the agent that needs you comes first");
  await page.getByRole("button", { name: "Allow" }).click();
  assert.deepEqual(await page.evaluate(() => answers), ["Agent1 allow"], "a press answers once");

  /* A job's words may hold a RollingNumber, which keeps a hidden copy of its digits: the value is read once. */
  await page.evaluate(() => {
    const { h, CardProgress, RollingNumber } = parts;
    window.job = (value, done) =>
      show(CardProgress, { value, label: "Export", done, children: [done ? "Stopped at " : "Exporting, ", h(RollingNumber, { key: "n", value }), "%"] });
    job(40, false);
  });
  const bar = page.getByRole("progressbar", { name: "Export" });
  const status = page.locator('[data-card-progress] > [role="status"]');
  assert.equal(await bar.getAttribute("aria-valuetext"), "Exporting, 40%");
  await page.evaluate(() => job(90, false));
  await page.clock.runFor(1000);
  assert.equal(await bar.getAttribute("aria-valuetext"), "Exporting, 90%", "the hidden digits are not read");
  await page.evaluate(() => {
    window.said = [];
    const el = document.querySelector('[data-card-progress] > [role="status"]');
    new MutationObserver(() => el.textContent && said.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true });
    job(90, true);
  });
  await page.clock.runFor(1000);
  assert.equal(await status.textContent(), "Export: Stopped at 90%");
  assert.deepEqual(await page.evaluate(() => said), ["Export: Stopped at 90%"], "only the final words are said");

  await page.clock.resume();
  const calls = await page.evaluate(async () => {
    const { ShopifyCart, useShopifyCart, h } = parts;
    const log = [];
    let api, resume;
    const pause = new Promise((resolve) => { resume = resolve; });
    function Reader() {
      api = useShopifyCart();
      return null;
    }
    function store(key) {
      const cart = { id: key, cost: { subtotalAmount: { amount: "0", currencyCode: "USD" } }, lines: { nodes: [] } };
      const storefront = { async query(query, { id }) {
        const name = query.startsWith("query") ? "restore" : query.includes("cartCreate(") ? "cartCreate" : "cartLinesAdd";
        log.push([key, name, id ?? null]);
        if (name === "restore") {
          await pause;
          return { cart };
        }
        return { [name]: { cart, userErrors: [] } };
      } };
      show(ShopifyCart, { storageKey: key, storefront, children: h(Reader) });
    }
    localStorage.setItem("one", "one");
    store("one");
    const add = () => api.add({ variantId: "test" });
    let first;
    parts.flushSync(() => { first = add(); });
    if (!api.pending) throw new Error("queued add must be pending during restore");
    resume();
    await first;
    store("two");
    await Promise.all([add(), add()]);
    return log;
  });
  assert.deepEqual(calls, [["one", "restore", "one"], ["one", "cartLinesAdd", "one"], ["two", "cartCreate", null], ["two", "cartLinesAdd", "two"]]);
  assert.deepEqual(errors, []);
  console.log("Passed checkpoint rewind, merge cancellation, card progress words and cart queue checks.");
} finally {
  await browser.close();
}
