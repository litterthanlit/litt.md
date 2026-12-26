#!/usr/bin/env node
/**
 * The gallery's docs as Markdown, for coding agents. Writes into public/ (gitignored), which Vite copies into the build:
 *
 *   public/docs/<page>.md   one per docs page: install, usage, use and skip, props, keyboard, accessibility, motion
 *   public/llms.txt         what matter is, how to install it, and a link to every page (llmstxt.org)
 *   public/llms-full.txt    every docs page in one file
 *   public/changelog.md     gallery/CHANGELOG.md as it is
 *
 * Served at https://matterui.dev/docs/button.md, /llms.txt, /llms-full.txt and /changelog.md. The gallery routes by
 * hash (/#button), which cannot take a .md suffix, so the Markdown pages have paths of their own.
 *
 *   node scripts/gen-llms.mjs            write them
 *   node scripts/gen-llms.mjs --check    fail if they are missing or stale
 *
 * Nothing is written twice. A page's words come from its own `export const meta` and `export const docs` (read as plain
 * object literals, as the page-meta plugin in vite.config.ts reads meta), the props from src/generated/docs.json
 * (gen-docs.mjs), the versions from registry.lock.json (gen-registry.mjs), and the install and usage lines from the same
 * functions the Copy prompt uses (src/gallery/docs/copy-prompt.ts, transpiled on the fly), and the Looks section from
 * the one Customize's Copy setup uses (src/gallery/look.ts, the same way). So prebuild and verify run it after
 * gen-registry.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { depthItems } from "./depth-registry.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pagesDir = path.join(root, "src", "gallery", "pages");
const publicDir = path.join(root, "public");
const check = process.argv.includes("--check");
const ORIGIN = "https://matterui.dev";
const REPO = "https://github.com/litterthanlit/matter-ui";
const read = (f) => fs.readFileSync(f, "utf8");
const fail = (msg) => {
  console.error(`gen-llms: ${msg}`);
  process.exit(1);
};

/* ------------------------------------------------------------- the inputs */

/** The `{ … }` that starts at src[start], found by counting braces (strings, templates and comments skipped). */
function objectAt(src, start) {
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      for (i++; i < src.length && src[i] !== ch; i++) if (src[i] === "\\") i++;
    } else if (ch === "/" && src[i + 1] === "/") {
      i = src.indexOf("\n", i);
      if (i < 0) break;
    } else if (ch === "/" && src[i + 1] === "*") {
      i = src.indexOf("*/", i) + 1;
      if (i < 1) break;
    } else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return src.slice(start, i + 1);
  }
  return null;
}

/** `export const <name> = { … }` in a page, as data. Undefined when the page has none. */
function literal(file, src, name) {
  const head = new RegExp(`^export\\s+const\\s+${name}\\b[^=]*=\\s*(?=\\{)`, "m").exec(src);
  if (!head) return undefined;
  const text = objectAt(src, head.index + head[0].length);
  if (!text) fail(`${path.relative(root, file)}: ${name} never closes`);
  try {
    return new Function(`return (${text})`)();
  } catch (e) {
    return fail(`${path.relative(root, file)}: ${name} must be a plain object literal, so it can be read without running the page (${e.message})`);
  }
}

const docsJson = path.join(root, "src", "generated", "docs.json");
if (!fs.existsSync(docsJson)) fail("src/generated/docs.json is missing. Run npm run gen:docs first.");
const componentDocs = JSON.parse(read(docsJson));
const lockFile = path.join(root, "registry.lock.json");
if (!fs.existsSync(lockFile)) fail("registry.lock.json is missing. Run npm run gen:registry first.");
const lock = JSON.parse(read(lockFile));

/** copy-prompt.ts imports only types and the rest import nothing, so a plain transpile runs each under Node. */
async function loadModule(...file) {
  const src = read(path.join(root, "src", "gallery", ...file));
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "matter-llms-")), path.basename(file.at(-1), ".ts") + ".mjs");
  fs.writeFileSync(tmp, js);
  try {
    return await import(pathToFileURL(tmp).href);
  } finally {
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  }
}

function readPages() {
  const pages = [];
  for (const f of fs.readdirSync(pagesDir).filter((x) => x.endsWith(".tsx")).sort()) {
    const file = path.join(pagesDir, f);
    const src = read(file);
    const meta = literal(file, src, "meta");
    if (!meta) fail(`${f}: no meta`);
    const docs = literal(file, src, "docs");
    if (docs) {
      for (const stem of docs.components) if (!componentDocs[stem]) fail(`${f}: docs.components names "${stem}", which src/generated/docs.json does not have`);
    }
    pages.push({ file: `gallery/src/gallery/pages/${f}`, meta, docs, study: /^export\s+const\s+study\b/m.test(src) });
  }
  return pages.sort((a, b) => a.meta.order - b.meta.order);
}

/* ----------------------------------------------------------- the Markdown */

const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n+/g, " ");
const code = (s) => (s ? "`" + String(s).replace(/`/g, "'") + "`" : "");
const bullets = (items) => items.map((i) => `- ${i}`).join("\n");
const TIER_WORDS = {
  instant: "instant (a short ease-out tween for hover, press and toggles)",
  responsive: "responsive (a spring with no bounce, for menus, tabs, tooltips and the gliding highlight)",
  expressive: "expressive (the one signature moment in a view, such as a dialog or a list entrance)",
};
const REDUCED_MOTION =
  "Under `prefers-reduced-motion` every duration, travel and stagger is zero, in CSS and in the springs, and the components need no provider for it. CI opens every gallery page and the overlays on it with reduced motion on, and fails if anything is still moving one frame later.";

function propsSection(stems, docs, cp) {
  const comps = stems.map((s) => componentDocs[s]);
  const out = [];
  for (const e of cp.documentedExports(docs, comps)) {
    const doc = componentDocs[e.stem].exports.find((x) => x.name === e.name);
    const lines = [`### ${e.name}`];
    if (doc.description) lines.push(doc.description);
    if (doc.extends) lines.push(`Also takes: ${doc.extends}.`);
    if (doc.props.length) {
      lines.push(
        [
          "| Prop | Type | Default | Description |",
          "| --- | --- | --- | --- |",
          ...doc.props.map((p) => `| ${code(p.name)}${p.required ? " (required)" : ""} | ${cell(code(p.type))} | ${cell(code(p.default))} | ${cell(p.description)} |`),
        ].join("\n"),
      );
    } else if (doc.kind === "component") lines.push("No props of its own.");
    out.push(lines.join("\n\n"));
  }
  return out.join("\n\n");
}

/** The materials a page belongs to alone (meta.worlds of length one), as look.ts names them; none for a part in every world. */
const ownWorld = (meta, look) => (meta.worlds?.length === 1 ? look.MATERIALS.find((m) => m.id === meta.worlds[0]) : undefined);

function pageMarkdown(page, cp, look) {
  const { meta, docs } = page;
  const own = ownWorld(meta, look);
  const comps = docs.components.map((s) => componentDocs[s]);
  const first = docs.components[0];
  const versions = docs.components.map((s) => `${s} ${lock.items[s]?.version ?? "(not in the registry)"}`).join(", ");
  const parts = [
    `# ${meta.title}`,
    `> ${meta.summary}`,
    `Part of Matter UI, Nick's design language, as a shadcn registry for React and Tailwind CSS v4. Version: ${versions}. Live demo: ${ORIGIN}/${meta.id}. Source: ${REPO}/blob/main/${componentDocs[first].file}. Changes: ${ORIGIN}/changelog.md.`,
    "## Install",
    ...worldLead(meta, comps, docs, cp, look),
    `For every world's body in one install, for an app that draws more than one world:`,
    "```bash\n" + cp.installCommands(comps, undefined, docs) + "\n```",
    ...(own ? [own.attribute ? `Needs \`data-material="${own.attribute}"\` on \`<html>\`.` : "Needs no data-material attribute: Press is the default."] : []),
    worldInstalls(meta, cp.installStems(comps, docs), look),
    `Every token it brings is prefixed with matter (\`--matter-accent\`, \`bg-matter-surface-1\`), so nothing in the project changes. With ${code(cp.REGISTRIES_ENTRY)} in components.json the all-worlds install is \`${cp.shortInstallCommand(comps, docs)}\`, and one world's puts its name in front, as in \`@matter/matte/button\`. Outside Matte, for Matter UI's fonts, heading weights and focus ring across the whole app, also add ${code(cp.registryUrl("base-styles"))}.`,
    "## Usage",
    "```tsx\n" + cp.usageSnippet(docs, comps) + "\n```",
    "## Use it when",
    bullets(docs.use),
    "## Skip it when",
    bullets(docs.skip),
    "## Props",
    propsSection(docs.components, docs, cp),
  ];
  if (docs.keyboard?.length) {
    parts.push("## Keyboard", ["| Keys | What it does |", "| --- | --- |", ...docs.keyboard.map(([keys, does]) => `| ${keys.map(code).join(" or ")} | ${cell(does)} |`)].join("\n"));
  }
  parts.push("## Accessibility", bullets(docs.a11y));
  parts.push(
    "## Motion",
    meta.tiers.length ? `Tiers: ${meta.tiers.map((t) => TIER_WORDS[t]).join("; ")}. Only transform and opacity animate, plus color fades on the instant tier.` : "None.",
    REDUCED_MOTION,
  );
  if (meta.mechanism) parts.push("## How it moves", meta.mechanism);
  return parts.join("\n\n") + "\n";
}

/** Matte's install where the part is in Matte, since the gallery opens there, or the part's first world's: most apps have one world. */
const firstWorld = (meta) => (!meta.worlds || meta.worlds.includes("matte") ? "matte" : meta.worlds[0]);

function worldLead(meta, comps, docs, cp, look) {
  const w = look.MATERIALS.find((m) => m.id === firstWorld(meta));
  const setup = cp.setupCommand(w.id);
  return [
    `Needs a shadcn project (\`npx shadcn@latest init\`) with Tailwind CSS v4. For ${w.name}${w.attribute ? `, with \`data-material="${w.attribute}"\` on \`<html>\` (app/layout.tsx in Next.js)` : ""}:`,
    "```bash\n" + (setup ? `# once per app\n${setup}\n# this part\n` : "") + cp.installCommands(comps, w.id, docs) + "\n```",
    ...(setup ? [`The first command is Matte's setup. ${cp.SETUP_WORDS}`] : []),
    cp.oneWorldWords(w.name),
  ];
}

/** A part's install per world (gen-registry.mjs): r/<world>/<part>.json, with that world's body alone. */
function worldInstalls(meta, stems, look) {
  const worlds = look.MATERIALS.filter((m) => !meta.worlds || meta.worlds.includes(m.id));
  const urls = worlds.map((m) => {
    const items = stems.map((stem) => code(`${ORIGIN}/r/${m.id}/${stem}.json`));
    return `${m.name} ${items.join(" + ")}`;
  });
  return `For a single world, install all the items listed for it. ${urls.join(", ")}.${worlds.some((m) => m.attribute) ? ` Put that world's data-material on \`<html>\`${worlds.some((m) => !m.attribute) ? " (Press needs none)" : ""}.` : ""}`;
}

/** Each material is a world: a page in the gallery with one line, an audience and five foundations (look.ts owns the words). */
function worldsDoc(look, pages) {
  const foundations = (f) =>
    bullets([`Color: ${f.color}`, `Type: ${f.type}`, `Light: ${f.light}`, `Shape: ${f.shape}`, `Motion: ${f.motion}`]);
  return [
    "A world is a material and the page you arrive on for it. One component tree answers all three, so a world is a tokens block and a motion language, never a second set of components.",
    ...look.MATERIALS.map((m) =>
      [
        `### ${m.name}`,
        `${m.tagline} ${m.audience}`,
        `${m.attribute ? `\`data-material="${m.attribute}"\` on \`<html>\`.` : "No attribute. It is what tokens.css ships."} Gallery: ${ORIGIN}/${look.publicRoute(m.id)}`,
        `Install: \`npx shadcn@latest add ${ORIGIN}/r/${m.id}/<part>.json\` brings a part with ${m.name}'s body alone, and \`${ORIGIN}/r/${m.id}/matter.json\` ${m.name}'s tokens alone. Index: ${ORIGIN}/r/${m.id}/registry.json.`,
        foundations(m.foundations),
        `Only here:\n\n${bullets([...m.abilities, ...pages.filter((p) => p.meta.worlds?.length === 1 && p.meta.worlds[0] === m.id).map((p) => `[${p.meta.title}](${ORIGIN}/${p.meta.id}): ${p.meta.summary}`)])}`,
      ].join("\n\n"),
    ),
  ].join("\n\n");
}

function depthStudyMarkdown(item, cp) {
  const id = item.name.slice("depth-".length);
  const component = item.meta.component;
  const version = lock.items[item.name]?.version ?? "(not in the registry)";
  const parts = [
    `# ${item.title}`,
    `> ${item.description}`,
    `Part of Matter UI, Nick's design language, as a self-contained Depth interactive study in the shadcn registry. Version: ${item.name} ${version}. Live demo: ${ORIGIN}/depth/study/${id}. Changes: ${ORIGIN}/changelog.md.`,
    "## Install",
    "```bash\n" + `npx shadcn@latest add ${ORIGIN}/r/${item.name}.json` + "\n```",
    `With ${code(cp.REGISTRIES_ENTRY)} in components.json the same install is \`npx shadcn@latest add @matter/${item.name}\`.`,
    `Direct fallback URL: \`npx shadcn@latest add ${ORIGIN}/r/depth/${id}.json\`.`,
    `Installs a self-contained TSX and scoped CSS pair (\`components/matter/${item.name}.tsx\` and \`components/matter/${item.name}.css\`) with local state and no external dependencies beyond React.`,
    "## Usage",
    "```tsx\n" +
      `import { ${component} } from "@/components/matter/${item.name}";\n\n` +
      `export default function Example() {\n  return <${component} />;\n}` +
      "\n```",
    "## Notes",
    bullets([
      `Renders \`<${component} />\` with local React state and scoped CSS under \`.${item.name}\`, so multiple studies coexist without global token or Tailwind setup.`,
      "Follows the page's own theme (`.dark`, `.light` or `data-theme`), else the system's, and respects `prefers-reduced-motion`.",
    ]),
  ];
  return parts.join("\n\n") + "\n";
}

function llmsTxt(pages, studies, cp, look, split, menu) {
  const withDocs = pages.filter((p) => p.docs);
  const patterns = pages.filter((p) => !p.docs && p.meta.group && !p.meta.world);
  const sections = [
    "# Matter UI",
    "> Nick's design language for web and product UI as a shadcn registry: React and Tailwind CSS v4 components on locked tokens. Technical precision, lit from above: an 8px grid, hairlines, Geist at 14px in three weights by role, a mist blue body with white keys, glass only on floating surfaces, and quick motion with one expressive moment per view.",
    `Every page below is Markdown with the install command, a usage example, the props, the keyboard and what it guarantees for accessibility. The gallery itself is ${ORIGIN} (each page at /<page>), the registry index is ${ORIGIN}/r/registry.json, and the changes, release by release with migration steps, are at ${ORIGIN}/changelog.md.`,
    "## Install",
    [
      `Pick one world first: a look for the whole app (Worlds, below). The gallery opens in Matte. In a shadcn project (\`npx shadcn@latest init\`) with Tailwind CSS v4, set Matte up once, put \`data-material="matte"\` on \`<html>\` (app/layout.tsx in Next.js), then add parts from r/matte/. Each brings its dependencies and Matte's tokens, every one prefixed with matter:`,
      `\`\`\`bash\n# once per app\n${cp.setupCommand("matte")}\n# each part, screen or block\n${cp.installCommand("button", "matte")}\n\`\`\``,
      `The setup is one step, and without it a new shadcn app shows its own white page and no font. ${cp.SETUP_WORDS}`,
      cp.oneWorldWords("Matte"),
      bullets([
        `Another world: \`npx shadcn@latest add ${ORIGIN}/r/<world>/button.json\` brings that world's body alone, with its tokens from \`${ORIGIN}/r/<world>/matter.json\` (worlds: ${look.MATERIALS.map((m) => m.id).join(", ")}; each has an index at r/<world>/registry.json).`,
        `Every world: \`${cp.installCommand("button")}\` brings every world's body. Use these items, and only these, in an app that draws more than one world.`,
        'Short names: add `"registries": { "@matter": "https://matterui.dev/r/{name}.json" }` to components.json once, then `npx shadcn@latest add @matter/matte/button` for Matte, or `@matter/button` for every world.',
        "Dark: in Matte, parts and page turn dark together under `.dark` or `data-theme=\"dark\"`, as a shadcn page does. The computer's setting alone changes nothing: add dark mode the way shadcn's guide does (next-themes), or put `data-theme=\"system\"` on `<html>` if your own colors already follow the computer. In the other worlds the computer's setting turns the parts dark.",
        "Outside Matte, optional: `npx shadcn@latest add https://matterui.dev/r/base-styles.json` for Matter UI's fonts, heading weights and focus ring across the whole app.",
        `Every installed file names its release in its first lines (\`// @matter/button ${lock.latest}\`). To update, read the changelog since then and install again with \`--overwrite\`.`,
        "In an AI tool: with the @matter registry in components.json, shadcn's MCP server (`npx shadcn@latest mcp init --client claude`, or cursor, vscode, codex) can search Matter UI, read each item and its `<name>-demo` example (`npx shadcn@latest view @matter/button-demo`), and install it. Setup for each tool: " + `${ORIGIN}/ai.`,
        `For the whole design language (taste, tokens, build and critique workflows), install the Claude Code plugin: \`claude plugin marketplace add litterthanlit/matter-ui\`, then \`claude plugin install matter-ui@matter\`. Source: ${REPO}.`,
      ]),
    ].join("\n\n"),
    "## Looks",
    look.looksDoc(ORIGIN),
    "## Worlds",
    worldsDoc(look, pages),
    "## House rules",
    bullets([
      "Weight by role: text at 400, titles, buttons and tabs at 500 (font-matter-title), 12px labels at 600 (font-matter-label, carried by text-matter-caption). Never font-medium, font-semibold or font-bold. Nothing is set above 18px, but under Depth, whose page title is 34px and whose one figure per object is 48px (text-matter-figure), both at 600.",
      "Tokens only: no hex and no raw colors. Radii are rounded-matter-control (4px), rounded-matter-surface (8px) or rounded-matter-pill (avatars, icon-only buttons, switches).",
      "One accent fill per view, on the primary action. Checkboxes, radios and switches fill with the foreground color.",
      "Glass only on floating surfaces (menus, popovers, dialogs, toasts). Cards in the page flow are raised, with no shadow.",
      "Five data hues carry data (series, categories, heat) and never chrome.",
      "Only transform and opacity animate, through the tier tokens. " + REDUCED_MOTION,
    ]),
  ];
  /* The groups and their order are the menu's (groups.ts), and what the menu keeps under Instruments stays there. */
  const line = (p) => `- [${p.meta.title}](${ORIGIN}/docs/${p.meta.id}.md)${p.study ? " (a study)" : ""}${ownWorld(p.meta, look) ? ` (${ownWorld(p.meta, look).name} only)` : ""}: ${p.meta.summary}`;
  const parted = withDocs.filter((p) => p.meta.group && p.meta.group !== "Worlds" && !p.meta.world);
  const groups = [
    ...menu.COMPONENT_GROUPS.map((g) => [g, parted.filter((p) => menu.isCoreComponent(p.meta) && menu.componentGroup(p.meta) === g)]),
    ["Instruments", parted.filter((p) => !menu.isCoreComponent(p.meta))],
  ];
  for (const [g, list] of groups) if (list.length) sections.push(`## ${g}`, list.map(line).join("\n"));
  if (studies.length) {
    sections.push(
      "## Depth interactive studies",
      "Self-contained interactive Depth studies (`registry:block`), each installing a local-state TSX component and scoped CSS pair into `components/matter/depth-<id>.{tsx,css}` with no external dependencies beyond React.\n\n" +
        studies
          .map((s) => {
            const id = s.name.slice("depth-".length);
            return `- [${s.title}](${ORIGIN}/docs/${s.name}.md) (live: ${ORIGIN}/depth/study/${id}): ${s.description}`;
          })
          .join("\n"),
    );
  }
  const blocks = patterns.filter((p) => p.meta.block);
  const demos = patterns.filter((p) => !p.meta.block);
  if (blocks.length) {
    const install = (p) => `- [${p.meta.title}](${ORIGIN}/${p.meta.id}): ${p.meta.summary} Install: ${code(cp.installCommand(p.meta.block, firstWorld(p.meta)))} (every world: ${code(cp.registryUrl(p.meta.block))})`;
    const kinds = [
      ["## Screens", split.SCREEN_RULE, "Start from a screen when a task asks for a page like one of these.", blocks.filter((p) => split.isScreen(p.meta.id))],
      ["## Blocks", split.BLOCK_RULE, "Reach for a block when a page you already have needs one of these.", blocks.filter((p) => !split.isScreen(p.meta.id))],
    ];
    sections.push(
      "Screens and blocks are each one registry item (`registry:block`) that installs the components it uses into `components/matter/` and itself into `components/matter-blocks/<name>.tsx`. Unlike the components, that file is yours to change: replace the sample data at the top, keep the layout, and never reinstall it over your edits.",
      ...kinds.flatMap(([heading, rule, when, list]) => (list.length ? [heading, `${rule} ${when}\n\n${list.map(install).join("\n")}`] : [])),
    );
  }
  if (demos.length) {
    sections.push(
      "## Patterns",
      "Pages that compose the components into whole screens. They are demos in the gallery, not registry items.\n\n" +
        demos.map((p) => `- [${p.meta.title}](${ORIGIN}/${p.meta.id}): ${p.meta.summary}`).join("\n"),
    );
  }
  sections.push("## Optional", `- [Changelog](${ORIGIN}/changelog.md): every release, with an install line per item and migration steps.\n- [Everything in one file](${ORIGIN}/llms-full.txt)`);
  return sections.join("\n\n") + "\n";
}

/* ------------------------------------------------------------- write them */

async function main() {
  const cp = await loadModule("docs", "copy-prompt.ts");
  const look = await loadModule("look.ts");
  const split = await loadModule("sections.ts");
  const menu = await loadModule("groups.ts");
  const pages = readPages();
  const studies = depthItems();
  const files = new Map();
  const docsPages = pages.filter((p) => p.docs);
  for (const p of docsPages) files.set(`docs/${p.meta.id}.md`, pageMarkdown(p, cp, look));
  for (const s of studies) files.set(`docs/${s.name}.md`, depthStudyMarkdown(s, cp));
  const llms = llmsTxt(pages, studies, cp, look, split, menu);
  files.set("llms.txt", llms);
  files.set(
    "llms-full.txt",
    llms +
      "\n---\n\n" +
      docsPages.map((p) => files.get(`docs/${p.meta.id}.md`)).join("\n---\n\n") +
      "\n---\n\n## Depth interactive studies\n\n" +
      studies.map((s) => files.get(`docs/${s.name}.md`)).join("\n---\n\n"),
  );
  files.set("changelog.md", read(path.join(root, "CHANGELOG.md")));
  const docCount = docsPages.length + studies.length;

  if (check) {
    const stale = [...files].filter(([name, text]) => {
      const f = path.join(publicDir, name);
      return !fs.existsSync(f) || read(f) !== text;
    });
    if (stale.length) fail(`stale or missing in public/: ${stale.map(([n]) => n).join(", ")}. Run npm run gen:llms.`);
    console.log(`✓ public/llms.txt and ${docCount} Markdown pages`);
    return;
  }
  // The docs folder is ours alone: clear it, so a renamed page leaves no stale file behind.
  fs.rmSync(path.join(publicDir, "docs"), { recursive: true, force: true });
  for (const [name, text] of files) {
    const f = path.join(publicDir, name);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text);
  }
  console.log(`gen-llms: llms.txt, llms-full.txt, changelog.md and ${docCount} Markdown pages -> public/`);
}

main().catch((e) => fail(e.message));
