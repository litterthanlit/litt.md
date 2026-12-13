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
      export { WORKTREES, WorktreeMerge } from "@/components/worktree-merge";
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
    window.merge = (worktrees = parts.WORKTREES, target = "main") =>
      show(parts.WorktreeMerge, { worktrees, target, holdMs: 200, onMerge: () => merges++ });
    merge();
  });
  // Stop wall time so a slow runner cannot finish a hold before the prop change.
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  const pill = page.locator("[data-part=pill]");
  const hold = async (ms) => {
    await pill.focus();
    await page.keyboard.down("Enter");
    await page.clock.runFor(ms);
  };
  await hold(100);
  await page.evaluate(() => merge(undefined, "other"));
  await page.clock.runFor(450);
  await page.keyboard.up("Enter");
  assert.equal(await page.evaluate(() => merges), 0, "changing target cancels a hold");
  await hold(240);
  await page.evaluate(() => merge([]));
  await page.clock.runFor(200);
  await page.keyboard.up("Enter");
  assert.equal(await page.evaluate(() => merges), 0, "empty worktrees cancel the pending commit");
  assert.equal(await pill.getAttribute("aria-disabled"), "true");
  await page.evaluate(() => merge());
  await hold(450);
  await page.keyboard.up("Enter");
  assert.equal(await page.evaluate(() => merges), 1, "an uninterrupted hold commits once");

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
