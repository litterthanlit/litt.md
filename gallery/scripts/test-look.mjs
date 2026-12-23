#!/usr/bin/env node
/**
 * A look and its link, under Node, with no build: src/gallery/look.ts, the hand copy of its grammar that paints
 * index.html before any script, and the accents tokens.css answers.
 *
 *   npm run test:look
 *
 * It fails when:
 * - a look does not survive its own link, or anything but its spellings (and the links from before decision 14) reads as a look,
 * - the address keeps more than the look on a new page entry, or loses another parameter when the look changes,
 * - index.html's scripts before #root paint anything but the address's world in its own accent (worldOfHash in look.ts),
 *   whatever is saved or linked (plans/019: each world is closed),
 * - tokens.css answers a data-accent that ACCENTS does not name, or ACCENTS names one tokens.css does not answer,
 * - a look's Copy setup asks for an edit it does not need, or misses one it does.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

/* look.ts imports nothing, so a plain transpile runs it, as gen-llms.mjs runs copy-prompt.ts. */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "matter-look-"));
const file = path.join(tmp, "look.mjs");
fs.writeFileSync(file, ts.transpileModule(read("src/gallery/look.ts"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText);
const L = await import(pathToFileURL(file).href);
fs.rmSync(tmp, { recursive: true, force: true });

const problems = [];
const passed = [];
const check = (ok, claim) => (ok ? passed : problems).push(claim);
const SITE = "https://matterui.dev";

/* ---------- the link ---------- */
check(L.LOOKS.length === 52 && new Set(L.LOOKS.map(L.encodeLook)).size === 52, `fifty-two looks, fifty-two spellings (${L.LOOKS.map(L.encodeLook).join(", ")})`);
check(L.encodeLook(L.GALLERY_LOOK) === "matte" && L.encodeLook(L.REGISTRY_LOOK) === "press", "the gallery opens in calm (Matte), the registry installs press, each the world's own accent");
check(L.sameLook(L.decodeLook("pink-fun"), { accent: "pink", material: "press", fun: true }), "a link from before Flat reads as press");
check(L.encodeLook(L.decodeLook("blue4")) === "press" && L.encodeLook(L.decodeLook("mono-matte")) === "matte" && L.encodeLook(L.decodeLook("mono-matte-fun")) === "matte-fun", "a link naming a world's own accent reads as the world alone: blue4 is press, mono-matte is matte");
check(L.encodeLook(L.decodeLook("blue4-flat")) === "blue4-flat" && L.encodeLook(L.decodeLook("mono-flat")) === "mono-flat" && L.encodeLook(L.decodeLook("blue4-device")) === "blue4-device", "Blue 4 or Monochrome asked for on Depth (or Blue 4 on Device) is its own look");
check(L.sameLook({ accent: "mono", material: "matte", fun: false }, L.GALLERY_LOOK) && !L.sameLook({ accent: "mono", material: "press", fun: false }, L.REGISTRY_LOOK), "Monochrome asked for on Matte is its own, and on Press is not");
const depth = L.materialOf("flat");
check(depth.tagline.includes("Glass you can touch") && /press.*type.*slide/i.test(depth.foundations.light),
  "Depth describes glass for pressing, typing and sliding");
check(L.accentName("world", "press") === "Blue 4" && L.accentName("world", "flat") === "Depth blue" && L.accentName("world", "device") === "Monochrome with orange lamps" && L.accentName("world", "plain") === "Link blue" && L.accentName("world", "rack") === "Yellow" && L.accentName("world", "heat") === "Amber", "each world names its own accent");
check(L.accentsIn("plain").map((a) => a.id).join() === "world,blue4,mono,pink", "Plain offers link blue first, then every other accent");
check(L.encodeLook({ accent: "pink", material: "plain", fun: false }) === "pink-plain" && L.encodeLook(L.decodeLook("plain")) === "plain", "Plain spells -plain, and alone for link blue");
check(JSON.stringify(L.lookAttributes({ accent: "world", material: "plain" }, false)) === JSON.stringify({ "data-theme": "light", "data-material": "plain" }), "Plain's own link blue is the material and nothing else");
check(L.accentsIn("press").map((a) => a.id).join() === "world,mono,pink" && L.accentsIn("flat").map((a) => a.id).join() === "world,blue4,mono,pink" && L.accentsIn("device").map((a) => a.id).join() === "world,blue4,mono,pink", "a picker offers the world's own first, then every other accent");
check(L.decodeLook("pink-fun-flat") === null, "the material comes before the motion in a slug");
check(L.decodeLook("pink-fun-device") === null && L.decodeLook("pink-flat-device") === null, "one material per slug, before the motion");
check(L.encodeLook({ accent: "mono", material: "device", fun: true }) === "mono-device-fun", "Device spells -device");
check(L.encodeLook({ accent: "pink", material: "rack", fun: true }) === "pink-rack-fun" && L.encodeLook(L.decodeLook("rack")) === "rack" && L.decodeLook("pink-rack-device") === null, "Rack spells -rack, and one material per slug");
check(L.encodeLook({ accent: "mono", material: "heat", fun: true }) === "mono-heat-fun" && L.encodeLook(L.decodeLook("heat")) === "heat" && L.decodeLook("pink-heat-rack") === null, "Heat spells -heat, and one material per slug");
check(L.accentsIn("heat").map((a) => a.id).join() === "world,blue4,mono,pink", "Heat's amber is its own, so it offers every other accent");
check(L.accentsIn("rack").map((a) => a.id).join() === "world,blue4,mono,pink", "Rack's yellow is its own, so it offers every other accent");
for (const look of L.LOOKS) {
  const back = L.decodeLook(L.encodeLook(look));
  check(back !== null && L.sameLook(back, look), `${L.encodeLook(look)} reads back as ${L.lookWords(look)}`);
  check(encodeURIComponent(L.encodeLook(look)) === L.encodeLook(look), `${L.encodeLook(look)} needs no encoding in an address`);
}
for (const raw of ["green", "pink-fun-x", "flat-flat", "press-flat", "world", "world-flat", "pink-flat-flat", "mono-press", "PINK", "", "fun", "pink,fun", "pink fun", " pink", "blue", "-fun", null, undefined]) {
  check(L.decodeLook(raw) === null, `${JSON.stringify(raw)} is not a look`);
}
check(L.sameLook(L.lookFromSearch("?status=ready&look=pink-fun"), { accent: "pink", material: "press", fun: true }), "the look reads from a query that holds other parameters");
check(L.lookSearch("?status=ready&look=mono-fun&q=x") === "?look=mono-fun", "a new page entry keeps the look and nothing else");
check(L.lookSearch("?status=ready&look=green") === "" && L.lookSearch("") === "", "a new page entry keeps nothing when the address names no look");
check(
  L.withLook("https://x.test/?status=ready#table", { accent: "pink", material: "press", fun: false }) === "https://x.test/?status=ready&look=pink#table",
  "setting the look keeps the other parameters and the hash",
);
check(L.withLook("https://x.test/?look=pink&status=ready#table", null) === "https://x.test/?status=ready#table", "removing the look keeps the other parameters and the hash");
check(L.withLook("https://x.test/?look=pink#button", null) === "https://x.test/#button", "removing the only parameter leaves no bare ?");
check(L.withLook("https://x.test/?q=a%20b#table", null) === "https://x.test/?q=a%20b#table", "an address with no look comes back as it was");

/* ---------- the first paint ---------- */
const html = read("index.html");
const body = html.slice(html.indexOf("<body>"), html.indexOf('<div id="root">'));
const scripts = [...body.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
/** What index.html's scripts paint before the app: the data-accent on <body> (none is the world's own) and the
    data-material on <html> (undefined is Press). */
function paint(search, saved, pathname = "/", hash = "") {
  const dataset = {}, rootDataset = {};
  const document = {
    body: { dataset, style: { setProperty() {} } },
    documentElement: { dataset: rootDataset, style: { setProperty() {} } },
    head: { appendChild() {} },
    createElement: () => ({ setAttribute() {} }),
  };
  const localStorage = { getItem: (k) => (k === "matter-gallery:customize" && saved ? JSON.stringify(saved) : null) };
  const context = vm.createContext({ document, localStorage, location: { search, pathname, hash }, URLSearchParams });
  for (const s of scripts) vm.runInContext(s, context);
  return `${dataset.accent ?? "none"}/${rootDataset.material ?? "press"}`;
}
/* Each world is closed (plans/019): whatever was saved or linked, the first paint is the address's world, in its own
   accent (no data-accent), and every other page the gallery's, Flat. look.ts's worldOfPath says which. */
const modelOf = (pathname, hash) => `none/${L.worldOfPath(pathname, hash)}`;
const saves = [null, { accent: "pink" }, { accent: "blue4", material: "press" }, { accent: "mono", material: "device" }, { material: "heat" }, { radius: 28, face: { id: "x", stack: "serif" } }];
const links = ["", ...L.LOOKS.map((l) => `?look=${L.encodeLook(l)}`), "?look=blue4", "?look=PINK", "?look=pink-fun-x"];
const locations = [
  ["/", ""],
  ["/overview", ""],
  ["/press", ""],
  ["/flat", ""],
  ["/depth", ""],
  ["/systems/depth/button", "#device"],
  ["/device", ""],
  ["/plain", ""],
  ["/rack", ""],
  ["/heat", ""],
  ["/device/button", ""],
  ["/systems/device/button", ""],
  ["/systems/press", ""],
  ["/flat/take/plan-card", ""],
  ["/rack/select", ""],
  ["/playground/device", ""],
  ["/button", ""],
  ["/heat-x", ""],
  ["/devices", ""],
  ["/", "#press"],
  ["/", "#device/button"],
  ["/", "#rack/select"],
];
check(scripts.length >= 1, `index.html paints with ${scripts.length} scripts before #root`);
let firstPaintOk = 0;
for (const [pathname, hash] of locations)
  for (const saved of saves)
    for (const search of links) {
      const got = paint(search, saved, pathname, hash), want = modelOf(pathname, hash);
      if (got === want) firstPaintOk++;
      else check(false, `${pathname}${hash} with "${search}" and ${saved ? JSON.stringify(saved) : "nothing"} saved paints ${want} (index.html: ${got})`);
    }
check(firstPaintOk === locations.length * saves.length * links.length, `${firstPaintOk} first paints, every one the address's world in its own accent, whatever was saved or linked`);
check(
  L.worldOfPath("/device/button", "") === "device" &&
    L.worldOfPath("/systems/device/button", "") === "device" &&
    L.worldOfHash("#device/button") === "device" &&
    L.worldOfHash("#devices") === "matte" &&
    L.worldOfHash("") === "matte" &&
    L.worldOfHash("#press") === "press",
  "worldOfPath and worldOfHash read the world from clean paths, /systems/* paths, and legacy hashes, defaulting to Matte",
);

for (const [id, path] of [["flat", "depth"], ["flat/button", "depth/button"], ["flat/dashboard", "depth/dashboard"], ["flat/settings", "depth/settings"], ["press/button", "press/button"]]) {
  check(L.publicRoute(id) === path && L.internalRoute(path) === id, `route round trip for ${path}`);
}
check(L.worldPageOf("/systems/depth/button")?.name === "Depth", "Depth resolves under the systems mount");

/* ---------- the accents tokens.css answers ---------- */
const answered = new Set([...read("../skills/matter-ui/assets/tokens.css").matchAll(/\[data-accent="([^"]+)"\]/g)].map((m) => m[1]));
const named = L.ACCENTS.map((a) => a.attribute).filter((a) => a !== null);
check(L.ACCENTS.filter((a) => a.attribute === null).length === 1, "exactly one accent is tokens.css with no attribute");
check([...answered].every((x) => named.includes(x)), `every data-accent tokens.css answers is an accent here (${[...answered].join(", ")})`);
check(named.every((x) => answered.has(x)), `every accent's data-accent has its block in tokens.css (${named.join(", ")})`);
check(L.ACCENTS.find((a) => a.id === L.REGISTRY_LOOK.accent)?.attribute === null, "the registry's look is the accent with no attribute");
const materialsAnswered = new Set([...read("../skills/matter-ui/assets/tokens.css").matchAll(/\[data-material="(\w+)"\]/g)].map((m) => m[1]));
const materialsNamed = L.MATERIALS.map((m) => m.attribute).filter((a) => a !== null);
check(materialsNamed.length === materialsAnswered.size && materialsNamed.every((x) => materialsAnswered.has(x)), `tokens.css answers exactly the materials here (${[...materialsAnswered].join(", ")})`);
check(L.MATERIALS.find((m) => m.id === L.REGISTRY_LOOK.material)?.attribute === null, "the registry's look is the material with no attribute");
check(JSON.stringify(L.lookAttributes({ accent: "blue4", material: "flat" }, true)) === JSON.stringify({ "data-theme": "dark", "data-accent": "blue", "data-material": "flat" }), "a nested scope carries the material, and Blue 4 asked for on Flat");
check(JSON.stringify(L.lookAttributes({ accent: "world", material: "flat" }, false)) === JSON.stringify({ "data-theme": "light", "data-material": "flat" }), "Depth's own Depth blue is the material and nothing else");
check(JSON.stringify(L.lookAttributes({ accent: "mono", material: "flat" }, false)) === JSON.stringify({ "data-theme": "light", "data-accent": "mono", "data-material": "flat" }), "Monochrome asked for on Flat carries data-accent=\"mono\"");
check(JSON.stringify(L.lookAttributes({ accent: "pink", material: "device" }, false)) === JSON.stringify({ "data-theme": "light", "data-accent": "pink", "data-material": "device" }), "a nested scope carries Device");
check(JSON.stringify(L.lookAttributes({ accent: "blue4", material: "press" }, false)) === JSON.stringify({ "data-theme": "light" }), "Blue 4 on press is a theme and nothing else");
check(JSON.stringify(L.lookAttributes({ accent: "world", material: "device" }, false)) === JSON.stringify({ "data-theme": "light", "data-material": "device" }), "Device's own orange is the material and nothing else");

/* ---------- what a look asks a project to change ---------- */
check(L.lookStep(L.REGISTRY_LOOK, SITE) === null && L.lookNote(L.REGISTRY_LOOK) === null, "the registry's own look asks for no step and no note");
for (const look of L.LOOKS) {
  const slug = L.encodeLook(look);
  const attribute = L.accentAttribute(look.accent, look.material);
  const setup = L.lookSetup(look, SITE);
  const asks = (text) => [/data-accent="(\w+)"/.exec(text)?.[1] ?? null, text.includes("<FunMode>"), /data-material="(\w+)"/.exec(text)?.[1] ?? "press"];
  const [setupAttr, setupFun, setupMaterial] = asks(setup);
  check(setupMaterial === look.material, `${slug}: Copy setup asks for data-material="${look.material}" exactly when the look is ${look.material}`);
  if (look.material !== "press") check(new RegExp(`needs data-material="${look.material}" too`).test(setup), `${slug}: Copy setup says a nested theme needs data-material too`);
  if (look.material === "device") check(setup.includes("Geist Mono"), `${slug}: Copy setup says Device sets the glass in Geist Mono`);
  if (look.material === "rack") check(setup.includes("Inter"), `${slug}: Copy setup says Rack sets Inter`);
  if (look.material === "heat") check(setup.includes("Saira") && setup.includes("wdth 75 to 125"), `${slug}: Copy setup says Heat sets Saira with its width axis`);
  const black = L.lookSetup(look, SITE, true);
  if (look.material === "heat") check(black.includes('data-theme="dark" on <html>') && !setup.includes('data-theme="dark"'), `${slug}: Copy setup asks for black by day only when it is chosen`);
  else check(black === setup, `${slug}: black by day is Heat's alone`);
  check(setupAttr === attribute && setupFun === look.fun, `${slug}: Copy setup asks for ${attribute ? `data-accent="${attribute}"` : "no attribute"} and ${look.fun ? "<FunMode>" : "no <FunMode>"}`);
  check(setup.includes(`${SITE}/r/matter.json`) && setup.includes(`${SITE}/r/motion.json`) === look.fun, `${slug}: Copy setup installs matter${look.fun ? " and motion" : ""}`);
  /* Measured in built hosts: each of these on a nested element puts Blue 4 back under it. */
  if (attribute) check(['class="dark"', 'class="light"', "data-theme"].every((root) => setup.includes(root)), `${slug}: Copy setup says a nested class="dark", class="light" or data-theme needs the attribute too`);
  check(setup.endsWith(`See it: ${SITE}/?look=${slug}`), `${slug}: Copy setup ends with the link to the look`);
  const step = L.lookStep(look, SITE);
  if (L.sameLook(look, L.REGISTRY_LOOK)) continue;
  const [stepAttr, stepFun, stepMaterial] = asks(step);
  check(stepAttr === attribute && stepFun === look.fun && stepMaterial === look.material, `${slug}: the Copy prompt's step asks for the same edits`);
}
check(L.lookInApp({ accent: "pink", material: "press", fun: true }) === 'In your app: data-accent="pink" on <html>, and <FunMode> around the app.', "the panel says Pink and fun mode's edits in one line");
check(L.lookInApp({ accent: "pink", material: "flat", fun: true }) === 'In your app: data-accent="pink" and data-material="flat" on <html>, and <FunMode> around the app.', "the panel says all three edits in one line");
check(L.lookNote(L.GALLERY_LOOK) === "This page shows Monochrome, matte material, calm motion. The registry installs Blue 4 and press material.", "the Install note names the material");

for (const p of passed) console.log(`✓ ${p}`);
if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  console.error(`\nlook: ${problems.length} problem${problems.length === 1 ? "" : "s"}.`);
  process.exit(1);
}
console.log(`\nlook: ${passed.length} claims hold.`);
