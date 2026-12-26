/** Build installable React examples from the same functions, artwork and styles
 * as the wall. Keep the gallery's router and autoplay out of installed apps. */
import fs from "node:fs";
import ts from "typescript";

const read = file => fs.readFileSync(new URL("../src/" + file, import.meta.url), "utf8");
const study = file => read("gallery/flat/" + file);

// Retain just the declarations reachable from the chosen component. Preserve
// TSX and comments inside the functions so the viewer can show editable source.
function declarations(source, roots) {
  const file = ts.createSourceFile("study.tsx", source, ts.ScriptTarget.Latest, true);
  const names = new Map();
  for (const statement of file.statements) {
    const name = ts.isVariableStatement(statement) ? statement.declarationList.declarations[0].name : statement.name;
    if (name) names.set(name.text, statement);
  }
  const needed = new Set();
  function include(name) {
    const node = names.get(name);
    if (!node || needed.has(node)) return;
    needed.add(node);
    function walk(child) {
      if (ts.isIdentifier(child) && (child.parent.tagName !== child || /[A-Z]/.test(child.text[0]))) include(child.text);
      ts.forEachChild(child, walk);
    }
    walk(node);
  }
  roots.forEach(include);
  return file.statements.filter(s => needed.has(s)).map(s => s.getText(file)).join("\n\n");
}

function source(name, id) {
  const objects = study("objects.tsx");
  // Gallery-only hooks have no provider or second player in an installed example.
  const body = declarations(objects, [name])
    .replace(/  const run = useSelfRun.*\n/, "")
    .replace("<div ref={run.ref}>", "<div>")
    .replace("const [paused, pause] = useState(false)", "const [paused, pause] = useState(true)")
    .replace(/  const viewerOpen = useViewerOpen\(\);[\s\S]*?\[viewerOpen\]\);\n/, "")
    .replace("  const { reduced } = useMotionDial();\n", "")
    .replace("reduced ? 4 : 1", 'window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 4 : 1');
  const icons = [...new Set(body.match(/\b\w+Icon\b/g) ?? [])];
  const drawings = declarations(read("components/icons.tsx"), icons).replace(/^export /gm, "");
  const assets = [];
  if (name === "ImageExport") assets.push("const alpine = " + JSON.stringify(study("alpine.svg")) + ";");
  if (name === "Permission") assets.push('const folder = "data:image/svg+xml,' + encodeURIComponent(study("folder.svg")) + '";');
  const code = [...assets, body, drawings].filter(Boolean).join("\n\n");
  const react = ["useState", "useEffect", "useRef", "useId", "ReactNode", "CSSProperties", "SVGProps"]
    .filter(key => code.includes(key)).map(key => key.startsWith("use") ? key : "type " + key);
  return [
    '"use client";',
    'import { ' + react.join(", ") + ' } from "react";',
    'import "./depth-' + id + '.css";',
    "",
    code.replace("matter-paper study-panel", "depth-" + id).replaceAll("<button ", '<button type="button" '),
    "",
  ].join("\n");
}

// Scope the study and its resets to the component. No global theme switch or
// Tailwind setup is required, and two different installs can coexist.
function styles(id) {
  const tokens = read("styles/tokens.css");
  /* Night's own values, from the dark block. An installed app may set no color-scheme, so they ship as a rule, never as light-dark(). */
  const dark = tokens.split('[data-theme="dark"] {\n  color-scheme: dark;')[1]?.split("\n}")[0];
  if (!dark) throw Error("tokens.css has no dark block for the Depth studies to read");
  const atNight = key => dark.match(new RegExp("  --" + key + ": ([^;]+);"))?.[1];
  const value = key => {
    const values = [...tokens.matchAll(new RegExp("  --" + key + ": ([^;]+);", "g"))].map(m => m[1]);
    if (!values.length) throw Error("Missing depth token " + key);
    if (/^(press-scale|(dur|ease)-(down|back)|focus-(width|gap))$/.test(key)) return tokens.split('[data-material="flat"] {')[1].match(new RegExp("--" + key + ": ([^;]+);"))[1];
    return values[0];
  };
  const panel = ".depth-" + id;
  const css = study("objects.css")
    .replace(".flat-filters, ", "")
    .replaceAll(".study-panel", panel)
    .replaceAll("study-turn", id + "-turn").replaceAll("study-breathe", id + "-breathe");
  const variables = [...new Set(css.match(/--flat-[\w-]+/g))].map(k => k.slice(2));
  variables.push("flat-surface-2", "flat-well-ground", "flat-panel-lift", "flat-study-paper", "flat-study-ink", "flat-study-muted", "flat-study-well",
    "flat-study-progress", "dur-instant", "dur-responsive", "ease-responsive", "ease-out", "dur-down", "ease-down", "dur-back", "ease-back", "press-scale", "focus-width", "focus-gap");
  const own = ["data-blue", "data-amber", "data-violet", "line", "line-control", "danger", "success"];
  const pairs = [...[...new Set(variables)].map(k => [k, k]), ...own.map(k => [k, "flat-" + k])];
  const day = pairs.map(([name, key]) => "--" + name + ": " + value(key) + ";").join("\n  ");
  const night = pairs.filter(([, key]) => key.startsWith("flat-") && ![undefined, value(key)].includes(atNight(key)))
    .map(([name, key]) => "--" + name + ": " + atNight(key) + ";").join("\n  ");
  return `${panel} {
  ${day}
  --ease-matter: ${value("ease-out")};
  --focus: var(--fg);
  --surface-1: var(--flat-study-paper);
  --surface-3: var(--flat-study-well);
  --fg: var(--flat-study-ink);
  --fg-muted: var(--flat-study-muted);
  --study-blue: var(--flat-study-progress);
  box-shadow: var(--flat-panel-lift);
  font-family: Geist, system-ui, sans-serif;
  &, & * { box-sizing: border-box; }
  textarea { border: 0; }
  :where(h3, p, button, select, input, textarea) { margin: 0; padding: 0; font: inherit; color: inherit; background: transparent; }
  svg, img { display: block; }
  img { height: auto; }
  @media (forced-colors: active) { & { border-color: CanvasText; box-shadow: none; } }
  .text-success { color: var(--success); }
  .text-danger { color: var(--danger); }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (prefers-reduced-motion: reduce) { & * { transition: none !important; animation: none !important; } }
}

/* Night, as the other installs read it: a theme set on the page, else the system's. */
:is(.dark, [data-theme="dark"]) ${panel} {
  ${night}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light, [data-theme="light"]) ${panel} {
  ${night}
  }
}

${css}`;
}

export function depthItems() {
  const entries = [];
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "study") {
      if (node.arguments.length !== 4 || !node.arguments.every(ts.isStringLiteral)) throw Error("Use literal study metadata");
      entries.push(node.arguments.map(arg => arg.text));
    }
    ts.forEachChild(node, visit);
  }
  visit(ts.createSourceFile("collection.ts", study("collection.ts"), ts.ScriptTarget.Latest));
  return entries.map(([id, title, description, name]) => ({
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "depth-" + id, type: "registry:block", title, description,
    meta: { component: name },
    docs: `Render <${name} /> from components/matter/depth-${id}.tsx. This interactive example uses local state.`,
    files: [source(name, id), styles(id)].map((content, i) => {
      const target = "components/matter/depth-" + id + (i ? ".css" : ".tsx");
      return { path: target, target, type: "registry:file", content };
    }),
  }));
}

export function depthRegistry() {
  const relPath = item => "r/depth/" + item.name.slice("depth-".length) + ".json";
  return {
    name: "depth-registry",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split("?")[0];
        if (!url?.startsWith("/r/depth/") && !url?.startsWith("/r/depth-")) return next();
        const item = depthItems().find(item => "/" + relPath(item) === url || "/r/" + item.name + ".json" === url);
        if (!item) return next();
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(item));
      });
    },
    generateBundle() {
      for (const item of depthItems()) {
        const fileName = relPath(item);
        if (fs.existsSync(new URL("../public/" + fileName, import.meta.url))) continue;
        this.emitFile({ type: "asset", fileName, source: JSON.stringify(item) });
      }
    },
  };
}
