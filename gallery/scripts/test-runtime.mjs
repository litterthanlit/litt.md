/** Browser regressions for prop changes, queued cart writes and the Select's keys. Uses Playwright and a local fake store. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
      export { AddRow } from "@/components/add-row";
      export { Confirm } from "@/components/confirm";
      export { CHECKPOINTS, Checkpoints } from "@/components/checkpoints";
      export { Dialog, DialogDrawer } from "@/components/dialog";
      export { Popover } from "@/components/popover";
      export { ParallelAgents } from "@/components/parallel-agents";
      export { Select } from "@/components/select";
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

/** The store blocks as someone who copied them has them: the sample at the top swapped for their own. And a Lightbox
    gives the focus back to what opened it. */
async function store() {
  const swaps = { collection: /const PRODUCTS\b[^=]*= \[\n[\s\S]*?\n\];/, product: /const PRODUCT: Product = \{\n[\s\S]*?\n\};/ };
  const swapped = await build({
    absWorkingDir: root,
    stdin: {
      resolveDir: root,
      contents: `
        export { createElement as h, useState } from "react";
        export { createRoot } from "react-dom/client";
        export { Collection } from "@/blocks/collection";
        export { ProductPage } from "@/blocks/product";
        export { Lightbox } from "@/components/lightbox";
      `,
    },
    bundle: true,
    write: false,
    globalName: "shop",
    define: { __MATTER_UI_VERSION__: '"test"', "process.env.NODE_ENV": '"production"' },
    plugins: [{
      name: "swap-the-samples",
      setup(b) {
        b.onLoad({ filter: /blocks[\\/](collection|product)\.tsx$/ }, ({ path: file }) => {
          const name = path.basename(file, ".tsx");
          const source = readFileSync(file, "utf8");
          assert.match(source, swaps[name], `${name}: the sample to swap is where the test looks`);
          const own = name === "product" ? "const PRODUCT: Product = (window as any).own.product;" : "const PRODUCTS: CollectionProduct[] = (window as any).own.collection;";
          return { contents: source.replace(swaps[name], own), loader: "tsx" };
        });
      },
    }],
  });
  const image = { src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", alt: "My print" };
  const variant = { id: "v", title: "A3", available: true, price: { amount: 40, currencyCode: "EUR" }, options: {} };
  const mine = (images) => ({ id: "mine", handle: "mine", title: "Mine", images, options: [], variants: [variant] });
  const errors = [];
  const open = async (images) => {
    const page = await browser.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: '<html data-material="matte"><body><div id="root"></div></body></html>' }));
    await page.goto("http://localhost/");
    await page.addStyleTag({ path: path.resolve(root, "../skills/matter-ui/assets/tokens.css") });
    await page.evaluate((product) => { window.own = { product, collection: [product] }; }, mine(images));
    await page.addScriptTag({ content: swapped.outputFiles[0].text });
    return page;
  };
  const render = (page, name) => page.evaluate((n) => shop.createRoot(document.getElementById("root")).render(shop.h(shop[n])), name);

  for (const [name, images] of [["Collection", [image]], ["ProductPage", [image]], ["Collection", []], ["ProductPage", []]]) {
    const page = await open(images);
    await render(page, name);
    await page.getByRole("heading", { level: 1 }).waitFor();
    const where = `${name} with ${images.length} of your own pictures`;
    if (name === "ProductPage") assert.equal(await page.getByRole("button", { name: "My print" }).count(), images.length, `${where}: its picture opens, and no picture offers nothing to open`);
    else assert.equal(await page.locator("li img").count(), images.length, where);
    await page.close();
  }
  assert.deepEqual(errors, []);

  const page = await open([image]);
  await page.evaluate((item) => {
    const { h, useState, Lightbox } = shop;
    function Demo() {
      const [index, setIndex] = useState(null);
      return h("div", null,
        h("div", null, h("button", { onClick: () => setIndex(0) }, "Open"), h("button", null, "Beside")),
        h("button", { onClick: () => setIndex(0) }, "Named"),
        h("button", { id: "target" }, "Target"),
        h(Lightbox, { label: "Set", items: [item], index, onIndexChange: setIndex, returnFocus: window.named }));
    }
    window.again = () => { document.getElementById("root").replaceWith(Object.assign(document.createElement("div"), { id: "root" })); shop.createRoot(document.getElementById("root")).render(h(Demo)); };
    again();
  }, image);
  const shut = async (opener) => {
    await page.getByRole("button", { name: opener, exact: true }).press("Enter");
    await page.getByRole("dialog").waitFor();
    assert.equal(await page.getByRole("button", { name: /Previous|Next/ }).count(), 0, "one picture has no arrows");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement !== document.body);
    return page.evaluate(() => document.activeElement.textContent);
  };
  assert.equal(await shut("Open"), "Open", "closing gives the focus back to what opened it");
  await page.evaluate(() => { window.named = () => document.getElementById("target"); again(); });
  assert.equal(await shut("Named"), "Target", "returnFocus still wins");
  await page.evaluate(() => { window.named = undefined; again(); });
  await page.evaluate(() => again());
  await page.getByRole("button", { name: "Open", exact: true }).press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent === "Open").remove());
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement.textContent === "Beside");
  assert.deepEqual(errors, []);
  await page.close();
}

/** AddRow inside what a product puts it in: an overlay that closes on Escape, a form that submits on Enter, and a hand
    that misses the field. Each runs on a fresh page. */
async function addRow() {
  const open = async (material, markup, width = 1280) => {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: `<html data-material="${material}"><body>${markup}</body></html>` }));
    await page.goto("http://localhost/");
    await page.addStyleTag({ path: path.resolve(root, "../skills/matter-ui/assets/tokens.css") });
    // No Tailwind here: only what decides where the row can be pressed, its two layers in one cell and the unseen one out of reach.
    await page.addStyleTag({ content: ".relative { position: relative } .invisible { visibility: hidden } li[data-add-row] { display: grid } li[data-add-row] > :is(button, button + div) { grid-area: 1 / 1 }" });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => {
      window.added = [];
      window.closes = 0;
      window.submits = 0;
      window.list = () => parts.h("ul", null, parts.h(parts.AddRow, { label: "New folder", first: "Make your first folder", empty: true, onAdd: (name) => { added.push(name); } }));
    });
    const row = page.getByRole("button", { name: /New folder|Make your first folder/ });
    const field = page.getByRole("textbox", { name: "New folder" });
    return { page, errors, row, field };
  };
  const count = (page, key) => page.evaluate((k) => window[k], key);

  for (const [material, part, width] of [["matte", "Dialog", 1280], ["press", "Dialog", 1280], ["plain", "Dialog", 1280], ["matte", "DialogDrawer", 1280], ["matte", "Popover", 1280], ["matte", "Popover", 390]]) {
    const { page, errors, row, field } = await open(material, "<div id=\"root\"></div>", width);
    await page.evaluate((name) => {
      const props = { title: "Folders", open: true, onOpenChange: (on) => { if (!on) closes++; } };
      if (name === "Popover") props.trigger = parts.h("button", { type: "button" }, "Folders");
      parts.createRoot(document.getElementById("root")).render(parts.h(parts[name], props, list()));
    }, part);
    const where = `${part} at ${width}, ${material}`;
    await row.click();
    await field.pressSequentially("Trav");
    await page.keyboard.press("Escape");
    assert.equal(await count(page, "closes"), 0, `${where}: the first Escape leaves the overlay open`);
    assert.equal(await field.count(), 0, `${where}: the first Escape closes the field`);
    assert.equal(await row.evaluate((e) => e === document.activeElement), true, `${where}: the first Escape returns focus to the row`);
    await page.keyboard.press("Escape");
    assert.equal(await count(page, "closes"), 1, `${where}: the next Escape closes the overlay`);
    assert.deepEqual(errors, []);
    await page.close();
  }

  {
    const { page, errors, row, field } = await open("matte", "<div id=\"root\"></div>");
    // A React form around the list, as a settings page has: a submit from anything inside it reaches its onSubmit.
    await page.evaluate(() => {
      const form = parts.h("form", { onSubmit: (e) => { e.preventDefault(); submits++; } }, list(), parts.h("button", null, "Save"));
      parts.createRoot(document.getElementById("root")).render(form);
    });
    await row.click();
    assert.equal(await page.locator("form form").count(), 0, "in a form: the row brings no form of its own");
    await field.fill("Travel");
    await page.keyboard.press("Enter");
    assert.deepEqual(await count(page, "added"), ["Travel"], "in a form: Enter adds");
    await field.fill("Brand");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    assert.deepEqual(await count(page, "added"), ["Travel", "Brand"], "in a form: Add adds");
    await field.fill("にほん");
    await field.dispatchEvent("keydown", { key: "Enter", isComposing: true });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 229, text: "\r" });
    assert.deepEqual(await count(page, "added"), ["Travel", "Brand"], "in a form: Enter while composing adds nothing");
    await field.fill("");
    await page.keyboard.press("Enter");
    assert.equal(await count(page, "submits"), 0, "in a form: nothing the row does submits the form around it");
    assert.deepEqual(errors, []);
    await page.close();
  }

  {
    const { page, errors, row, field } = await open("matte", "<div id=\"root\"></div>");
    await page.evaluate(() => parts.createRoot(document.getElementById("root")).render(list()));
    const icon = page.locator("li[data-add-row] svg >> visible=true").first();
    const kept = async (what, value) => {
      assert.equal(await field.count(), 1, `${what}: the row stays open`);
      assert.equal(await field.evaluate((e) => e === document.activeElement), true, `${what}: focus stays in the field`);
      assert.equal(await field.inputValue(), value, `${what}: what was typed stays`);
    };
    await row.locator("svg").dblclick();
    await kept("a double press on the closed row's plus", "");
    for (const value of ["", "Trav"]) {
      await field.fill(value);
      await icon.click();
      await kept("a press on the plus", value);
      await icon.dblclick();
      await kept("a double press on the plus", value);
      const box = await field.evaluate((e) => { const r = e.closest("li > :first-child, li > form, li > div").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      for (const [x, y] of [[box.x + 1, box.y + 1], [box.x + box.w - 2, box.y + box.h - 2]]) {
        await page.mouse.click(x, y);
        await kept("a press on the row's edge", value);
      }
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
}

/** Every way to pick from a Select, in a form, in one world: it picks, closes and gives focus back, and never submits.
    Enter goes first: once a mouse has pressed the trigger, Radix ignores the click that a key makes on it. */
async function selectKeys(material) {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: `<html data-material="${material}"><body><div id="root"></div></body></html>` }));
  await page.goto("http://localhost/");
  await page.addStyleTag({ path: path.resolve(root, "../skills/matter-ui/assets/tokens.css") });
  // No Tailwind here: only what keeps the gliding highlight from covering the row a mouse presses.
  await page.addStyleTag({ content: ".relative { position: relative } .absolute { position: absolute } .pointer-events-none { pointer-events: none }" });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate(() => {
    window.picks = [];
    window.submits = 0;
    const options = ["Designer", "Developer", "Manager", "Owner"].map((label) => ({ value: label.toLowerCase(), label }));
    const select = parts.h(parts.Select, { label: "Role", name: "role", options, defaultValue: "designer", onValueChange: (v) => picks.push(v) });
    const form = parts.h("form", { onSubmit: (e) => { e.preventDefault(); submits++; } }, select, parts.h("button", null, "Save"));
    parts.createRoot(document.getElementById("root")).render(form);
  });
  const trigger = page.locator('button[role="combobox"]');
  const list = page.getByRole("listbox");
  const lit = (name) => page.locator('[role="option"][data-highlighted]', { hasText: name }).waitFor();
  const open = async (key, current) => {
    await trigger.press(key);
    await lit(current);
  };
  const closed = async (how, value, picks) => {
    const where = `Select in ${material}, ${how}`;
    assert.equal(await trigger.getAttribute("aria-expanded"), "false", `${where}: the list closes`);
    await list.waitFor({ state: "detached" });
    assert.equal(await trigger.evaluate((e) => e === document.activeElement), true, `${where}: focus is on the trigger`);
    assert.equal(await page.evaluate(() => new FormData(document.querySelector("form")).get("role")), value, `${where}: the form's value`);
    assert.deepEqual(await page.evaluate(() => picks.splice(0)), picks, `${where}: what onValueChange was given`);
    assert.equal(await page.evaluate(() => submits), 0, `${where}: the form is not submitted`);
  };

  await open("ArrowDown", "Designer");
  await page.keyboard.press("ArrowDown");
  await lit("Developer");
  await page.keyboard.press("Enter");
  await closed("Enter", "developer", ["developer"]);

  await open("Enter", "Developer");
  await page.keyboard.press("Enter");
  await closed("Enter on the current option", "developer", []);

  await open("Enter", "Developer");
  await page.keyboard.type("ow");
  await lit("Owner");
  await page.keyboard.press("Enter");
  await closed("typing, then Enter", "owner", ["owner"]);

  await open("Enter", "Owner");
  await page.keyboard.press("ArrowUp");
  await lit("Manager");
  await page.keyboard.press("Space");
  await closed("Space", "manager", ["manager"]);

  await open("Enter", "Manager");
  await page.keyboard.press("ArrowUp");
  await lit("Developer");
  await page.keyboard.press("Escape");
  await closed("Escape", "manager", []);

  await page.keyboard.press("o");
  await closed("typing on the closed trigger", "owner", ["owner"]);

  await trigger.click();
  await page.getByRole("option", { name: "Designer" }).click();
  await closed("the mouse", "designer", ["designer"]);

  assert.deepEqual(errors, []);
  await page.close();
}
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
        { name: "Agent0", hue: "sky", state: "done", line: "Done it" },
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
  await addRow();
  await store();
  const keys = await Promise.allSettled(["press", "flat", "device", "plain", "rack", "heat", "matte"].map(selectKeys));
  assert.deepEqual(keys.filter((k) => k.status === "rejected").map((k) => k.reason.message), []);

  // Matte's corner is the host's --radius, and a stock shadcn app writes it in rem.
  for (const radius of ["0.625rem", "calc(0.5rem + 2px)", "10px"]) {
    const host = await browser.newPage();
    host.on("pageerror", (e) => errors.push(`--radius: ${radius}: ${e.message}`));
    await host.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: '<html data-material="matte"><body><div id="root"></div></body></html>' }));
    await host.goto("http://localhost/");
    await host.addStyleTag({ path: path.resolve(root, "../skills/matter-ui/assets/tokens.css") });
    await host.addStyleTag({ content: `:root { --radius: ${radius}; }` });
    await host.addScriptTag({ content: bundle.outputFiles[0].text });
    await host.evaluate(() => {
      const { createRoot, flushSync, h, Confirm } = parts;
      flushSync(() => createRoot(document.getElementById("root")).render(h(Confirm, { label: "Slide to publish", onConfirm: () => {} })));
    });
    assert.ok(await host.getByRole("button").count(), `Confirm draws with --radius: ${radius}`);
    assert.equal(await host.locator("html > div").count(), 0, "nothing is left behind by the measuring");
    await host.close();
  }
  assert.deepEqual(errors, []);
  console.log("Passed checkpoint rewind, merge cancellation, card progress words, cart queue, add row, select keys, store swap, lightbox focus and host radius checks.");
} finally {
  await browser.close();
}
