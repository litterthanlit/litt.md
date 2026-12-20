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
      export { CHECKPOINTS, CheckpointRewind } from "@/components/checkpoint-rewind";
      export { ParallelAgents } from "@/components/parallel-agents";
      export { ShopifyCart, useShopifyCart } from "@/components/shopify-cart";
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
    const { createRoot, flushSync, h, CheckpointRewind, CHECKPOINTS } = parts;
    const root = createRoot(document.body);
    window.show = (component, props) => flushSync(() => root.render(h(component, props)));
    window.historyOf = (length) => show(CheckpointRewind, { checkpoints: CHECKPOINTS.slice(0, length) });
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
    window.merges = 0;
    window.merge = (states, merged = false) =>
      show(parts.ParallelAgents, {
        title: "Fix checkout retry",
        agents: states.map((state, i) => ({ name: "Agent" + i, hue: "sky", state, progress: state === "done" ? 1 : 0.5 })),
        done: states.filter((s) => s === "done").length,
        total: states.length,
        merged,
        onMerge: () => merges++,
      });
    merge(["done", "working"]);
  });
  const mergeKey = page.getByRole("button", { name: "Merge" });
  assert.equal(await mergeKey.isDisabled(), true, "Merge waits while an agent still works");
  await page.evaluate(() => merge(["done", "done"]));
  assert.equal(await mergeKey.isDisabled(), false, "Merge is offered once every agent is done");
  await page.evaluate(() => merge(["done", "done", "working"]));
  assert.equal(await mergeKey.isDisabled(), true, "a new agent still working takes Merge away again");
  assert.equal(await page.evaluate(() => merges), 0, "nothing merged without a press");
  await page.evaluate(() => merge(["done", "done"]));
  await mergeKey.click();
  assert.equal(await page.evaluate(() => merges), 1, "a press merges once");
  await page.evaluate(() => merge(["done", "done"], true));
  assert.equal(await page.getByRole("button", { name: "Merge" }).count(), 0, "once merged the button gives way to the word");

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
  console.log("Passed checkpoint rewind, merge cancellation and cart queue checks.");
} finally {
  await browser.close();
}
