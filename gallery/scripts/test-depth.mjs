import { strict as assert } from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const galleryDir = path.resolve(here, "..");
const repoDir = path.resolve(galleryDir, "..");

const GLASS_TOKEN_RE = /var\(\s*(--flat-(?:glass[\w-]*|switch-[\w-]+|thumb[\w-]*|float-[\w-]+|tube[\w-]*|bead[\w-]*|sheet-[\w-]+|frost[\w-]*))\b/g;
const FLOAT_PROP_RE = /^(--flat-float-[\w-]+)\s*:/;
const LEGACY_BUTTON_RE = /--flat-button-[\w-]+/g;
const FLAT_BLUE_CSS_FILL_RE = /^background(?:-color|-image)?\s*:[\s\S]*\bvar\(\s*--flat-blue\b/;
const FLAT_BLUE_TSX_FILL_RE = /\bbg-\(--flat-blue\)|\bbg-\[var\(--flat-blue\)\]|\bbg-\(image:--flat-blue\)|background(?:-color|-image)?\s*[:=][^\n;]*--flat-blue\b/g;
const AGENT_TOKEN_CSS_RE = /var\(\s*(--agent-[\w-]+)\b/g;
const AGENT_TOKEN_TSX_RE = /--agent-[\w-]+/g;

function stripCommentsPreserveLines(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
}

function stripTsxCommentsPreserveLines(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:\\])\/\/[^\n]*/g, (m, p) => p + " ".repeat(m.length - p.length));
}

function splitTopLevel(text, sep) {
  const parts = [];
  let depthParen = 0;
  let depthBracket = 0;
  let quote = "";
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\" && i + 1 < text.length) i++;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === "(") {
      depthParen++;
    } else if (ch === ")") {
      depthParen = Math.max(0, depthParen - 1);
    } else if (ch === "[") {
      depthBracket++;
    } else if (ch === "]") {
      depthBracket = Math.max(0, depthBracket - 1);
    } else if (ch === sep && depthParen === 0 && depthBracket === 0) {
      const part = text.slice(start, i).trim();
      if (part) parts.push(part);
      start = i + 1;
    }
  }
  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function combineSelectors(parents, children) {
  if (!parents.length) return children;
  const out = [];
  for (const p of parents) {
    for (const c of children) {
      out.push(c.includes("&") ? c.replaceAll("&", p) : `${p} ${c}`);
    }
  }
  return out;
}

function expandIsSelectors(selector) {
  const m = /:(?:is|where)\(/.exec(selector);
  if (!m) return [selector];
  const open = m.index + m[0].length - 1;
  let depth = 0;
  let quote = "";
  let close = -1;
  for (let i = open; i < selector.length; i++) {
    const ch = selector[i];
    if (quote) {
      if (ch === "\\" && i + 1 < selector.length) i++;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  if (close < 0) return [selector];
  const prefix = selector.slice(0, m.index);
  const inner = selector.slice(open + 1, close);
  const suffix = selector.slice(close + 1);
  const branches = splitTopLevel(inner, ",");
  const out = [];
  for (const branch of branches) {
    out.push(...expandIsSelectors(`${prefix}${branch}${suffix}`));
  }
  return out;
}

function subjectOf(selector) {
  let depthParen = 0;
  let depthBracket = 0;
  let quote = "";
  let lastSplit = 0;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (quote) {
      if (ch === "\\" && i + 1 < selector.length) i++;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depthParen++;
    else if (ch === ")") depthParen = Math.max(0, depthParen - 1);
    else if (ch === "[") depthBracket++;
    else if (ch === "]") depthBracket = Math.max(0, depthBracket - 1);
    else if (depthParen === 0 && depthBracket === 0 && /[\s>+~]/.test(ch)) {
      lastSplit = i + 1;
    }
  }
  return selector.slice(lastSplit).trim();
}

function isAllowedFloatSelector(selector) {
  const s = selector.replace(/\s+/g, " ").trim();
  const subject = subjectOf(s);
  return (
    /\[data-depth-part="(?:menu|popover|tooltip|toast|dialog)"\]/.test(subject) ||
    /\[data-depth-float="(?:select|combobox|command-menu|hover-card|date-picker|color-picker|action-bar|lightbox)"\]/.test(subject) ||
    /\[data-depth-scrim="(?:dialog|command-menu|lightbox)"\]/.test(subject)
  );
}

function isButtonOrStatusSelector(selector) {
  const s = selector.replace(/\s+/g, " ").trim();
  const subject = subjectOf(s);
  return (
    /^button(?=$|[.#:[])/.test(subject) ||
    /\[data-depth-part="(?:button|copy|confirm|tag|toast|callout|parallel-agents)"\]/.test(s) ||
    /\[role="(?:button|status|alert)"\]/.test(s) ||
    /\[data-status(?:=|\])/.test(s) ||
    /\[data-tone(?:=|\])/.test(s)
  );
}

function isControlBodyFillSelector(selector) {
  const s = selector.replace(/\s+/g, " ").trim();
  return (
    /\[data-depth-part="slider"\]|\[role="slider"\]/.test(s) ||
    /\[data-depth-part="switch"\]|\[role="switch"\]/.test(s) ||
    /\[data-depth-part="progress"\]|\[role="progressbar"\]|\[data-progress-fill\]/.test(s) ||
    /\[data-depth-part="checkbox"\]|\[type="(?:checkbox|radio)"\]/.test(s)
  );
}

function isAllowedControlSelector(selector, token) {
  const s = selector.replace(/\s+/g, " ").trim();
  const subject = subjectOf(s);
  const isSwitch = /\[data-depth-part="switch"\]|\[role="switch"\]/.test(s);
  const isSlider = /\[data-depth-part="slider"\]|\[role="slider"\]/.test(s);
  const isCheckbox = /\[data-depth-part="checkbox"\]/.test(subject);
  const isCardToss = /\[data-depth-part="card-toss"\]/.test(s);
  const field = /textarea|\[aria-haspopup="dialog"\]\[aria-labelledby\]|\[data-depth-part="(?:input|select|number-field|token-input|code-input)"\]|\[data-command-search\]|\[data-sidebar-filter\]|\[data-combobox-field\]/.test(s);
  const disabledControl = (field || isCheckbox || subject.includes('[data-depth-part="button"]')) && /:disabled|\[data-disabled\]|\[aria-disabled="true"\]/.test(s);
  if (token.startsWith("--flat-float-")) return isAllowedFloatSelector(selector) || (disabledControl && token === "--flat-float-blur");
  if (token.startsWith("--flat-switch-")) return isSwitch;
  if (token.startsWith("--flat-thumb")) return isSwitch || isSlider;
  if (token.startsWith("--flat-tube")) return isSlider || field;
  if (token.startsWith("--flat-bead")) return isSlider || /\[data-depth-bead\]/.test(subject);
  if (token === "--flat-frost" && disabledControl) return true;
  if (token.startsWith("--flat-sheet-") || token.startsWith("--flat-frost")) return isCardToss;

  // --flat-glass*: allowed only on button, select trigger, button-styled link, checkbox, switch, slider, segmented, or tabs parts.
  const isButtonTarget =
    /^(?:button|select)(?=$|[.#:[])/.test(subject) ||
    /\[data-depth-part="(?:button|select)"\]/.test(subject) ||
    /\[role="(?:button|tab)"\]/.test(subject) ||
    (/^a(?=$|[.#:[])/.test(subject) && !/matter-paper|card/.test(subject));
  const isSegmentedOrTabs =
    /\[data-depth-part="(?:segmented|tabs)"\]/.test(s) ||
    /\[role="tab"\]/.test(s) ||
    /(?:\.flat-filters|\.formats|\.depth-view)::before\b/.test(subject);

  return isButtonTarget || isCheckbox || isSwitch || isSlider || isSegmentedOrTabs;
}

// Depth styles may use shared material surfaces and gallery structure, never
// Tailwind utilities. Check nested rules before expanding their parent lists.
const utilityClass = /^(?:(?:inline-)?(?:flex|grid|block)|relative|absolute|sticky|fixed|hidden|invisible|truncate|tabular-nums|sr-only)$/;
const utilityPrefix = /^(?:matter-lit|rounded|bg|size|[hw]|min-[hw]|max-[hw]|[pm][xysetrbl]?|text|font|shadow|border|ring|outline|opacity|animate|gap|grid|flex|items|justify|overflow|whitespace|leading|tracking|inset|translate|scale|transition|duration|cursor|pointer-events|shrink|grow)(?:-|$)/;

export function checkDepthCss(css, fileLabel, tailwind) {
  const errors = [];
  const clean = stripCommentsPreserveLines(css);

  for (const m of css.matchAll(LEGACY_BUTTON_RE)) {
    const line = css.slice(0, m.index).split("\n").length;
    errors.push(`${fileLabel}:${line}: retired token ${m[0]} is forbidden`);
  }

  const stack = [];
  let bufStart = 0;
  let quote = "";
  let depthParen = 0;

  const activeSelectors = () => {
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i].kind === "rule") return stack[i].selectors;
    }
    return [];
  };

  const inspectDeclaration = (decl, pos) => {
    const trimmed = decl.trim();
    if (!trimmed || !trimmed.includes(":")) return;
    const selectors = activeSelectors();
    if (!selectors.length) return;
    const line = clean.slice(0, pos).split("\n").length;

    if (FLAT_BLUE_CSS_FILL_RE.test(trimmed)) {
      for (const rawSel of selectors) {
        for (const expanded of expandIsSelectors(rawSel)) {
          if (isControlBodyFillSelector(expanded)) {
            errors.push(`${fileLabel}:${line}: Depth control body must use a glass token instead of flat --flat-blue fill (found in "${expanded}")`);
          }
        }
      }
    }

    for (const m of trimmed.matchAll(AGENT_TOKEN_CSS_RE)) {
      const token = m[1];
      for (const rawSel of selectors) {
        for (const expanded of expandIsSelectors(rawSel)) {
          // Beni is the error colour, never an identity. Permit it only on an invalid rim.
          if (token === "--agent-beni" && /^box-shadow:/.test(trimmed) && /\[aria-invalid="true"\]|\[data-invalid\]|\[data-error-cell\]/.test(expanded)) continue;
          if (isButtonOrStatusSelector(expanded)) {
            errors.push(`${fileLabel}:${line}: ${token} must not appear on buttons or status ("an agent's colour only marks that agent", found in "${expanded}")`);
          }
        }
      }
    }

    const tokens = new Set();
    const propMatch = FLOAT_PROP_RE.exec(trimmed);
    if (propMatch) tokens.add(propMatch[1]);
    for (const m of trimmed.matchAll(GLASS_TOKEN_RE)) tokens.add(m[1]);
    if (!tokens.size) return;
    for (const token of tokens) {
      const targetDesc = token.startsWith("--flat-float-")
        ? "floating overlay surfaces (menu/popover/tooltip/toast/dialog or data-depth-float/scrim allowlist)"
        : token.startsWith("--flat-tube") || token.startsWith("--flat-bead")
          ? "slider, field or icon bead parts"
          : token.startsWith("--flat-sheet-") || token.startsWith("--flat-frost")
            ? "card-toss parts"
            : "button/checkbox/switch/slider/segmented/tabs parts";
      for (const rawSel of selectors) {
        for (const expanded of expandIsSelectors(rawSel)) {
          if (!isAllowedControlSelector(expanded, token)) {
            errors.push(`${fileLabel}:${line}: ${token} is only allowed on ${targetDesc} (found in "${expanded}")`);
          }
        }
      }
    }
  };

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quote) {
      if (ch === "\\" && i + 1 < clean.length) i++;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === "(") {
      depthParen++;
      continue;
    }
    if (ch === ")") {
      depthParen = Math.max(0, depthParen - 1);
      continue;
    }
    if (depthParen > 0) continue;

    if (ch === "{") {
      const prelude = clean.slice(bufStart, i).trim();
      if (prelude.startsWith("@")) {
        stack.push({ kind: "at", prelude });
      } else {
        const own = splitTopLevel(prelude, ",");
        const resolved = combineSelectors(activeSelectors(), own);
        if (/(?:^|\/)(?:depth|flat)[^/]*\.css$/.test(fileLabel) ||
            resolved.some(sel => /\[data-(?:material=["']flat["']|depth-)/.test(sel))) {
          const selector = prelude.replace(/\[(?:[^\]"']|"[^"]*"|'[^']*')*\]/g, "");
          for (const [, name] of selector.matchAll(/\.(?:[\w-]+\\:)*-?([a-zA-Z_][\w-]*)/g)) {
            if (!utilityClass.test(name) && !utilityPrefix.test(name) && !tailwind?.candidatesToCss([name])[0]) continue;
            const line = clean.slice(0, i - prelude.length).split("\n").length;
            errors.push(`${fileLabel}:${line}: Depth selector .${name} must use a semantic hook instead of a Tailwind utility`);
          }
        }
        stack.push({ kind: "rule", selectors: resolved });
      }
      bufStart = i + 1;
    } else if (ch === ";") {
      inspectDeclaration(clean.slice(bufStart, i), bufStart);
      bufStart = i + 1;
    } else if (ch === "}") {
      inspectDeclaration(clean.slice(bufStart, i), bufStart);
      stack.pop();
      bufStart = i + 1;
    }
  }

  return errors;
}

export function checkDepthControlTsx(tsx, fileLabel) {
  const errors = [];
  const clean = stripTsxCommentsPreserveLines(tsx);
  for (const m of clean.matchAll(FLAT_BLUE_TSX_FILL_RE)) {
    const line = clean.slice(0, m.index).split("\n").length;
    errors.push(`${fileLabel}:${line}: Depth control body must use a glass token instead of flat --flat-blue fill ("${m[0]}")`);
  }
  return errors;
}

export function checkAgentTokenInTsx(tsx, fileLabel) {
  const errors = [];
  const clean = stripTsxCommentsPreserveLines(tsx);
  for (const m of clean.matchAll(AGENT_TOKEN_TSX_RE)) {
    const line = clean.slice(0, m.index).split("\n").length;
    errors.push(`${fileLabel}:${line}: ${m[0]} must not appear on buttons or status ("an agent's colour only marks that agent")`);
  }
  return errors;
}

export function checkAgentTeam(agents, glyphs, tokensCss = null) {
  const errors = [];
  const seenGlyphs = new Map();
  const seenColours = new Map();
  const seenTokens = new Map();
  for (const a of agents) {
    const token = a.token ?? `--agent-${a.id}`;
    if (!glyphs[a.glyph] || !glyphs[a.glyph].length) {
      errors.push(`agent "${a.id}": missing glyph "${a.glyph}" in GLYPHS`);
    }
    if (seenGlyphs.has(a.glyph)) {
      errors.push(`agent "${a.id}" shares glyph "${a.glyph}" with "${seenGlyphs.get(a.glyph)}"`);
    } else {
      seenGlyphs.set(a.glyph, a.id);
    }
    if (a.colour) {
      if (seenColours.has(a.colour)) {
        errors.push(`agent "${a.id}" shares colour "${a.colour}" with "${seenColours.get(a.colour)}"`);
      } else {
        seenColours.set(a.colour, a.id);
      }
    }
    if (seenTokens.has(token)) {
      errors.push(`agent "${a.id}" shares colour token "${token}" with "${seenTokens.get(token)}"`);
    } else {
      seenTokens.set(token, a.id);
    }
    if (tokensCss && !new RegExp(`${token}\\s*:`).test(tokensCss)) {
      errors.push(`agent "${a.id}": colour token "${token}" is not defined in tokens.css`);
    }
  }
  return errors;
}

async function loadAgentGlyphs() {
  const { default: ts } = await import("typescript");
  const file = path.join(galleryDir, "src/components/agent-glyphs.ts");
  const src = fs.readFileSync(file, "utf8");
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "matter-agent-glyphs-"));
  const tmp = path.join(dir, "agent-glyphs.mjs");
  fs.writeFileSync(tmp, js);
  try {
    return await import(pathToFileURL(tmp).href);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function collectCssFiles(dir, skipDirs = new Set()) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) continue;
      out.push(...collectCssFiles(full, skipDirs));
    } else if (entry.isFile() && entry.name.endsWith(".css")) {
      out.push(full);
    }
  }
  return out;
}

const CONTROL_BODY_TSX = [
  "gallery/src/worlds/flat/slider.tsx",
  "gallery/src/worlds/flat/switch.tsx",
  "gallery/src/worlds/flat/checkbox.tsx",
  "gallery/src/components/progress.tsx",
];

const BUTTON_AND_STATUS_TSX = [
  "gallery/src/components/button.tsx",
  "gallery/src/worlds/flat/button.tsx",
  "gallery/src/components/confirm.tsx",
  "gallery/src/components/tag.tsx",
  "gallery/src/worlds/flat/tag.tsx",
  "gallery/src/components/toast.tsx",
  "gallery/src/components/callout.tsx",
  "gallery/src/components/parallel-agents.tsx",
  "gallery/src/worlds/flat/parallel-agents.tsx",
];

async function runGlassGuard(tailwind) {
  const tokensPath = path.join(repoDir, "skills/matter-ui/assets/tokens.css");
  const tokensCss = fs.readFileSync(tokensPath, "utf8");
  const files = [
    tokensPath,
    ...collectCssFiles(path.join(galleryDir, "src"), new Set(["styles", "generated"])),
  ];
  const failures = [];
  for (const file of files) {
    const rel = path.relative(repoDir, file);
    const content = fs.readFileSync(file, "utf8");
    if (rel === "skills/matter-ui/assets/tokens.css") {
      for (const m of content.matchAll(LEGACY_BUTTON_RE)) {
        const line = content.slice(0, m.index).split("\n").length;
        failures.push(`${rel}:${line}: retired token ${m[0]} is forbidden`);
      }
      continue;
    }
    failures.push(...checkDepthCss(content, rel, tailwind));
  }
  for (const rel of CONTROL_BODY_TSX) {
    const file = path.join(repoDir, rel);
    if (!fs.existsSync(file)) continue;
    failures.push(...checkDepthControlTsx(fs.readFileSync(file, "utf8"), rel));
  }
  for (const rel of BUTTON_AND_STATUS_TSX) {
    const file = path.join(repoDir, rel);
    if (!fs.existsSync(file)) continue;
    failures.push(...checkAgentTokenInTsx(fs.readFileSync(file, "utf8"), rel));
  }
  const { AGENTS, GLYPHS } = await loadAgentGlyphs();
  failures.push(...checkAgentTeam(AGENTS, GLYPHS, tokensCss));
  if (failures.length) {
    throw new Error("Depth glass guard failed:\n" + failures.map((f) => "  - " + f).join("\n"));
  }
  return files.length;
}

async function runSelfTest(tailwind) {
  for (const utility of ["rounded-pill", "bg-block", "size-8", "h-9", "px-4", "matter-lit", "font-title", "isolate"]) {
    const bad = checkDepthCss(`[data-material="flat"] { span.${utility} { color: inherit; } }`, "depth-test.css", tailwind);
    assert(bad.some(message => message.includes("." + utility) && message.includes("Tailwind utility")));
  }
  assert.deepEqual(checkDepthCss('[data-depth-bead] { opacity: .8; } .matter-paper { color: inherit; }', "depth-test.css"), []);
  console.log("Depth selector self-test caught span.rounded-pill and seven other utility selectors.");
  const cardBad = checkDepthCss(
    `[data-material="flat"] [data-depth-part="card"] { background-image: var(--flat-glass); box-shadow: var(--flat-glass-lift); }`,
    "self-test-card.css",
  );
  assert(cardBad.length >= 2, "Expected glass tokens on a card to be caught");
  assert(cardBad.some((e) => e.includes("--flat-glass") && e.includes('[data-depth-part="card"]')), cardBad.join("\n"));

  const paperBad = checkDepthCss(
    `[data-material="flat"] { .matter-paper { box-shadow: var(--flat-glass-lift); } }`,
    "self-test-paper.css",
  );
  assert(paperBad.length === 1, "Expected glass token on .matter-paper to be caught");

  const isMixedBad = checkDepthCss(
    `[data-material="flat"] :is(button, [data-depth-part="card"]) { background-image: var(--flat-glass); }`,
    "self-test-is.css",
  );
  assert(isMixedBad.length === 1 && isMixedBad[0].includes('[data-depth-part="card"]'), "Expected :is() mixing button and card to be caught");

  const thumbOnCardBad = checkDepthCss(
    `[data-material="flat"] [data-depth-part="card"] > span { background: var(--flat-thumb); box-shadow: var(--flat-thumb-lift); }`,
    "self-test-thumb.css",
  );
  assert(thumbOnCardBad.length === 2, "Expected --flat-thumb* on a card child to be caught");

  const switchOnCardBad = checkDepthCss(
    `[data-material="flat"] [data-depth-part="card"] { background: var(--flat-switch-on); }`,
    "self-test-switch.css",
  );
  assert(switchOnCardBad.length === 1, "Expected --flat-switch-* on a card to be caught");

  const tubeAndSheetOnCardBad = checkDepthCss(
    `[data-material="flat"] [data-depth-part="card"] {
      background-image: var(--flat-tube-fill);
      box-shadow: var(--flat-bead-lift);
      background-color: var(--flat-frost);
    }`,
    "self-test-tube-sheet-card.css",
  );
  assert(tubeAndSheetOnCardBad.length === 3, `Expected tube/bead/frost tokens on a card to be caught, got: ${tubeAndSheetOnCardBad.join("\n")}`);

  const legacyBad = checkDepthCss(
    `[data-material="flat"] button { box-shadow: var(--flat-button-lift); }`,
    "self-test-legacy.css",
  );
  assert(legacyBad.length === 1 && legacyBad[0].includes("--flat-button-lift"), "Expected --flat-button-* anywhere to be caught");

  const flatBlueControlsCssBad = checkDepthCss(
    `[data-material="flat"] {
      [data-depth-part="checkbox"]:enabled:checked { background-color: var(--flat-blue); }
      [data-depth-part="switch"] > span:first-child { background: var(--flat-blue); }
      [role="progressbar"] [data-progress-fill] { background-color: var(--flat-blue); }
      [role="slider"] > span { background-color: var(--flat-blue); }
    }`,
    "self-test-flat-blue-controls.css",
  );
  assert(
    flatBlueControlsCssBad.length === 4,
    `Expected flat --flat-blue fill on checkbox/switch/progress/slider in CSS to be caught, got: ${flatBlueControlsCssBad.join("\n")}`,
  );

  const flatBlueSliderTsxBad = checkDepthControlTsx(
    `const fillLook = "bg-(--flat-blue) forced-colors:bg-[Highlight]";`,
    "self-test-slider.tsx",
  );
  assert(
    flatBlueSliderTsxBad.length === 1 && flatBlueSliderTsxBad[0].includes("--flat-blue"),
    `Expected flat --flat-blue fill in a TSX control body to be caught, got: ${flatBlueSliderTsxBad.join("\n")}`,
  );

  const validSliderTsx = checkDepthControlTsx(
    `/* Replaces flat --flat-blue with glass tube fill. */\nconst fillLook = "bg-(image:--flat-tube-fill) shadow-(--flat-tube-fill-lift)";`,
    "self-test-slider-ok.tsx",
  );
  assert.deepEqual(validSliderTsx, [], "Expected glass tube fill in slider TSX body to pass");

  const floatOnCardBad = checkDepthCss(
    `[data-material="flat"] [data-depth-part="card"] {
      --flat-float-tint: var(--flat-float-tint-strong);
      background-color: var(--flat-float-tint);
      backdrop-filter: blur(var(--flat-float-blur));
      box-shadow: var(--flat-float-edge), var(--flat-float-ring), var(--flat-float-cast);
    }`,
    "self-test-float-card.css",
  );
  assert(floatOnCardBad.length >= 5, `Expected --flat-float-* tokens on a card to be caught, got: ${floatOnCardBad.join("\n")}`);
  assert(floatOnCardBad.some((e) => e.includes("--flat-float-tint") && e.includes('[data-depth-part="card"]')), floatOnCardBad.join("\n"));

  const floatOnSelectTriggerBad = checkDepthCss(
    `[data-material="flat"] {
      [data-depth-part="select"]:not([data-depth-list]) { background-color: var(--flat-float-tint); backdrop-filter: blur(var(--flat-float-blur)); }
      [data-depth-part="select"] { box-shadow: var(--flat-float-cast); }
    }`,
    "self-test-float-select-trigger.css",
  );
  assert(floatOnSelectTriggerBad.length === 3, `Expected --flat-float-* on a select trigger to fail, got: ${floatOnSelectTriggerBad.join("\n")}`);

  const floatOnPaperAndNonOverlayBad = checkDepthCss(
    `[data-material="flat"] {
      .matter-paper { background-color: var(--flat-float-tint); }
      [data-depth-part="dialog"] [data-depth-part="card"] { box-shadow: var(--flat-float-cast); }
      [data-depth-part="button"] { background-color: var(--flat-float-tint); }
      [data-lightbox-image] { backdrop-filter: blur(var(--flat-float-blur)); }
    }`,
    "self-test-float-non-overlay.css",
  );
  assert(floatOnPaperAndNonOverlayBad.length === 4, `Expected --flat-float-* on paper/nested card/button/lightbox image to fail, got: ${floatOnPaperAndNonOverlayBad.join("\n")}`);

  /* Agent team uniqueness self-tests: shared glyph and shared colour token must both fail. */
  const { AGENTS, GLYPHS } = await loadAgentGlyphs();
  const dupGlyphBad = checkAgentTeam(
    [
      { id: "vesper", glyph: "vesper", colour: "ruri", token: "--agent-vesper" },
      { id: "oriel", glyph: "vesper", colour: "sumire", token: "--agent-oriel" },
    ],
    GLYPHS,
  );
  assert(
    dupGlyphBad.length === 1 && dupGlyphBad[0].includes('shares glyph "vesper"'),
    `Expected duplicate agent glyph to fail, got: ${dupGlyphBad.join("\n")}`,
  );

  const dupTokenBad = checkAgentTeam(
    [
      { id: "vesper", glyph: "vesper", colour: "ruri", token: "--agent-vesper" },
      { id: "oriel", glyph: "oriel", colour: "sumire", token: "--agent-vesper" },
    ],
    GLYPHS,
  );
  assert(
    dupTokenBad.length === 1 && dupTokenBad[0].includes('shares colour token "--agent-vesper"'),
    `Expected duplicate agent colour token to fail, got: ${dupTokenBad.join("\n")}`,
  );

  const dupColourBad = checkAgentTeam(
    [
      { id: "vesper", glyph: "vesper", colour: "ruri", token: "--agent-vesper" },
      { id: "oriel", glyph: "oriel", colour: "ruri", token: "--agent-oriel" },
    ],
    GLYPHS,
  );
  assert(
    dupColourBad.length === 1 && dupColourBad[0].includes('shares colour "ruri"'),
    `Expected duplicate agent colour name to fail, got: ${dupColourBad.join("\n")}`,
  );

  const realTeamOk = checkAgentTeam(AGENTS, GLYPHS, fs.readFileSync(path.join(repoDir, "skills/matter-ui/assets/tokens.css"), "utf8"));
  assert.deepEqual(realTeamOk, [], `Expected real agent team to pass, got: ${realTeamOk.join("\n")}`);

  /* --agent-* on button or status self-tests (CSS and TSX) must fail; on agent-mark must pass. */
  const agentOnButtonStatusCssBad = checkDepthCss(
    `[data-material="flat"] {
      [data-depth-part="button"] { background-color: var(--agent-vesper); }
      button.primary { color: var(--agent-rill); }
      [role="status"] { color: var(--agent-oriel); }
      [data-depth-part="tag"][data-status="success"] { background-color: var(--agent-moss); }
      [data-depth-part="parallel-agents"] { color: var(--agent-dawn); }
    }`,
    "self-test-agent-button-status.css",
  );
  assert(
    agentOnButtonStatusCssBad.length === 5,
    `Expected --agent-* on buttons and status in CSS to fail, got: ${agentOnButtonStatusCssBad.join("\n")}`,
  );

  const agentOnButtonTsxBad = checkAgentTokenInTsx(
    `const cls = "bg-(--agent-vesper) text-white";`,
    "self-test-button.tsx",
  );
  assert(
    agentOnButtonTsxBad.length === 1 && agentOnButtonTsxBad[0].includes("--agent-vesper"),
    `Expected --agent-* in button/status TSX to fail, got: ${agentOnButtonTsxBad.join("\n")}`,
  );

  const agentOnMarkCssOk = checkDepthCss(
    `[data-material="flat"] [data-depth-part="agent-mark"] { color: var(--agent-vesper); }`,
    "self-test-agent-mark-ok.css",
  );
  assert.deepEqual(agentOnMarkCssOk, [], `Expected --agent-* on agent-mark to pass, got: ${agentOnMarkCssOk.join("\n")}`);

  const validControls = checkDepthCss(
    `[data-material="flat"] {
      [data-depth-part="button"] { background-image: var(--flat-glass); box-shadow: var(--flat-glass-lift); &:active { box-shadow: var(--flat-glass-press); } }
      [data-depth-part="checkbox"]:enabled:checked { background-color: var(--flat-glass-primary-base); background-image: var(--flat-glass-primary); box-shadow: var(--flat-glass-primary-lift); }
      [data-depth-part="switch"] { background: var(--flat-switch-track); > span[data-state] { background: var(--flat-thumb); box-shadow: var(--flat-thumb-lift); } }
      [data-depth-part="knob"] [role="slider"][data-knob-track] > span:last-child > span { background: var(--flat-thumb); box-shadow: var(--flat-thumb-lift); }
      [data-depth-part="card-toss"] {
        [data-slot="card"] { box-shadow: var(--flat-sheet-lift); &::after { background-image: var(--flat-sheet-sheen); box-shadow: var(--flat-sheet-edge); } }
        [data-depth-strip] { background-color: var(--flat-frost); box-shadow: var(--flat-frost-edge); }
        button[data-depth-undo] { background-image: var(--flat-glass); box-shadow: var(--flat-glass-lift); }
        button[data-depth-shuffle] { background-image: var(--flat-glass-primary); box-shadow: var(--flat-glass-primary-lift); }
      }
      [data-depth-part="segmented"] label[data-chosen] > span:first-child { background-image: var(--flat-glass); }
      [data-depth-part="tabs"][data-variant="segmented"] [data-depth-indicator] { background-image: var(--flat-glass); }
      :is([data-depth-part="menu"], [data-depth-part="popover"], [data-depth-part="tooltip"], [data-depth-part="toast"], [data-depth-part="dialog"]).matter-glass::before {
        background-color: var(--flat-float-tint);
        background-image: var(--flat-float-sheen);
        backdrop-filter: blur(var(--flat-float-blur)) saturate(var(--flat-float-saturate));
        box-shadow: var(--flat-float-edge), var(--flat-float-ring), var(--flat-float-cast);
      }
      :is([data-depth-float="select"], [data-depth-float="combobox"], [data-depth-float="command-menu"], [data-depth-float="hover-card"], [data-depth-float="date-picker"], [data-depth-float="color-picker"], [data-depth-float="action-bar"], [data-depth-float="lightbox"]) {
        background-color: var(--flat-float-tint);
        backdrop-filter: blur(var(--flat-float-blur)) saturate(var(--flat-float-saturate));
        box-shadow: var(--flat-float-edge), var(--flat-float-ring), var(--flat-float-cast);
      }
      :is([data-depth-part="dialog"], [data-depth-float="command-menu"]) { --flat-float-tint: var(--flat-float-tint-strong); }
      :is([data-depth-scrim="dialog"], [data-depth-scrim="command-menu"], [data-depth-scrim="lightbox"]) { background: var(--flat-float-scrim); }
    }`,
    "self-test-valid.css",
  );
  assert.deepEqual(validControls, [], "Expected valid interactive controls, glass sheets, and Wave 1/Wave 2 floating overlays to pass");

  console.log("Depth self-test: glass guard catches pressable glass, tube/bead/sheet/frost tokens on cards, flat --flat-blue fills on Depth control bodies, floating glass (--flat-float-*) on non-overlays, shared agent glyphs or colour tokens, and --agent-* colours on buttons or status; passes valid glass controls, sheets, floating overlays, and the eight-agent team.");
}

/** Runs in the page after examples and Try it open. Only a control's own face or
 * its specific editing shell can satisfy the test. A glass ancestor cannot. */
export function inspectDepthControls(id) {
  const selector = 'button,input,textarea,[role="combobox"],[role="spinbutton"],[role="switch"],[role="slider"],[data-depth-part="code-input"] > span';
  const exceptions = [
    ['a[href]:not([role]), summary, [contenteditable="true"]',
      "Text links navigate, summaries expand, and rich text edits the document in place."],
    ['button[data-depth-part="button"]:is([data-variant="ghost"],[data-icon-only]):enabled:not(:hover,:focus-visible,:active)',
      "Quiet buttons are transparent until hover or keyboard focus."],
    ['header button[aria-label*="switch world"], nav button[aria-expanded], button[data-variants], button[data-try-toggle], button[data-props]',
      "Navigation and documentation disclosures are text labels with a chevron."],
    ['button[role="tab"], button[role="radio"], button[data-day], button[data-iso]',
      "Tabs, segmented choices and dates share a moving selection surface. Separate fills obscure the selected item."],
    ['input[type="radio"], input[type="checkbox"]:not([data-depth-part])',
      "Native selection indicators and segmented inputs use the browser or a sibling to draw their state."],
    ['button[data-r][data-c], button[data-segment]',
      "A sequencer step displays data. A button face would hide the value."],
    ['button[class~="group/media"], [data-list-card] > button.absolute',
      "The media or card is the hit area. Painting the overlay would cover the content."],
    ['button[aria-label^="Remove "].size-6, button[aria-label^="Remove "].size-5, button[aria-label^="Remove "].size-4',
      "A chip owns its remove glyph. It has no separate button surface."],
    ['button[aria-expanded][class~="group/trigger"], button[class~="group/row"], button[aria-expanded][class~="group/block"]',
      "Disclosure rows expand in place and use the enclosing list surface."],
  ];
  const byPage = {
    "add-row": ['li[data-add-row] > button, [data-list-rows] li button.text-left', "The add row is drawn like the List's rows above it and shares their selection layer (anatomy: Add row)."],
    "action-bar": ['[data-depth-float="action-bar"] button[data-variant="danger"]', "A destructive action in the bar is red words with no fill; the bar is the one surface (anatomy: Action bar)."],
    "file-drop": ['[role="group"] p > button.underline', "The choose button is an underlined word in the well's sentence (anatomy: File drop)."],
    "bar-list": ['li button.grid-cols-subgrid', "The full row is the bar and its label."],
    "menu": ['button.text-left.rounded-control', "The pointer menu's targets are the document rows and thumbnail cards."],
    "file-changes": ['button[aria-expanded], textarea[data-bare]', "File names expand a diff in place. The page's Composer asks on its own paper (see composer)."],
    "inspector": ['button.w-full.text-left', "Section headings expand the settings below."],
    "tune": ['button.w-full.text-left', "Section headings expand the settings below."],
    "list": ['[data-list-rows] li button.text-left, [data-list-filters] button', "Rows and filter labels share the list selection layer."],
    "run-list": ['button[data-run-row]', "A run row is one grey line. The selected row is lifted and an unselected row only tints on hover."],
    "scroll-area": ['button.text-left', "The contact list scrolls as one surface."],
    "table": ['th button', "Sort and filter labels stay in the table header."],
    "steps": ['nav li > button', "A done step is a grey word in the row that links back. A face would break the row (anatomy: words with a hairline between)."],
    "plan": ['button[aria-expanded][aria-controls].text-small', "The count line is one grey line that opens the steps in place (anatomy: Plan)."],
    "run": ['button[aria-expanded][aria-controls].text-small', "The steps line is one grey line that opens the steps in place (anatomy: Run)."],
    "thinking": ['[data-state] > button.group', "Disclosure text expands the transcript in place."],
    "tooltip": ['p button[data-state]', "The definition trigger is an inline word."],
    "audio-player": ['[role="slider"]', "The card itself is the scrub surface and its fill is playback progress."],
    "range-chart": ['[role="slider"], button.h-full.matter-target', "The transparent hit area must leave the plotted data visible."],
    "time-scrubber": ['[role="slider"]', "The timeline and ticks carry the scrub position."],
    "fling-ruler": ['[role="slider"]', "The ruler needs its tick scale visible."],
    "step-sequencer": ['[role="slider"]', "Tempo is adjusted by dragging the printed number."],
    "composer": ['textarea[data-bare]', "The ask sits on the composer's own paper. A field frame would box what you write (anatomy: no frame inside the composer)."],
    "knob": ['[role="slider"]', "The dial and its pointer convey rotation."],
    "fader": ['[role="slider"]', "The fader draws its rail and handle separately from the drag area."],
    "checkpoints": ['[role="slider"]', "The rewind line and checkpoint handle are separate from the drag target."],
  };
  if (byPage[id]) exceptions.push(byPage[id]);
  const rows = [];
  for (const el of document.querySelectorAll(selector)) {
    const rect = el.getBoundingClientRect();
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
        !rect.width || !rect.height || el.closest(".sr-only") || getComputedStyle(el).clipPath === "inset(50%)") continue;
    /* A field's text and the buttons that sit inside it (a stepper, the list's chevron, the calendar) are judged by the
       field's own surface. The date field's wrapper only positions its parts, so its surface is its input's. */
    const fieldShell = el.matches('input,textarea,[data-depth-part="number-field"] button[aria-controls],button[aria-label="Show options"],[data-date-field] > button[aria-label^="Calendar for "]') &&
      el.closest('[data-depth-part="number-field"],[data-depth-part="token-input"],[data-command-search],[data-combobox-field],[data-date-field],div:has(> input[data-sidebar-filter])');
    const shell = fieldShell?.matches?.("[data-date-field]") ? fieldShell.querySelector(":scope > input") : fieldShell;
    const style = getComputedStyle(shell || el);
    // A disabled Button lies flat: the faint ink tint (none on a quiet one) and no lift. Verify the actual paint,
    // so an arbitrary flat disabled face still fails.
    let reason = exceptions.find(([sel]) => el.matches(sel))?.[1];
    if (el.matches('button[data-depth-part="button"]:disabled')) {
      const probe = document.createElement("span");
      probe.style.backgroundColor = el.matches('[data-icon-only], [data-variant="ghost"]')
        ? "transparent" : "color-mix(in oklab, var(--flat-study-ink) 5%, transparent)";
      el.append(probe);
      const tint = getComputedStyle(probe).backgroundColor;
      probe.remove();
      if (style.backgroundColor === tint && style.boxShadow === "none" && style.backdropFilter === "none") {
        reason = "Disabled buttons lie flat, so they never pass for a key that can be pressed.";
      }
    }
    rows.push({ name: el.getAttribute("aria-label") || el.innerText?.trim().slice(0, 38) || el.outerHTML.slice(0, 90),
      image: style.backgroundImage, backdrop: style.backdropFilter, reason });
  }
  return rows;
}

export function flatControls(rows) {
  return rows.filter(({ image, backdrop, reason }) => !reason && !/gradient\(/.test(image) && (!backdrop || backdrop === "none"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

async function main() {
  // Browser shards import inspectDepthControls without installing Tailwind.
  const { loadTailwind } = await import("./gallery-tailwind.mjs");
  const tailwind = await loadTailwind();
  if (process.argv.includes("--self-test")) {
    await runSelfTest(tailwind);
    const field = { name: "Deliberately flat field", image: "none", backdrop: "none" };
    assert.deepEqual(flatControls([field, { ...field, image: "linear-gradient(white, grey)" },
      { ...field, backdrop: "blur(24px)" }]), [field]);
    console.log("Depth surface self-test caught: " + field.name);
    process.exit(0);
  }

  // Browser shards import the surface guard without installing the TypeScript compiler.
  const { default: ts } = await import("typescript");
  const { depthItems } = await import("./depth-registry.mjs");
  const items = depthItems();
  assert.equal(items.length, 10);
  const files = new Map();
  for (const item of items) {
    assert.match(item.name, /^depth-[a-z0-9-]+$/);
    assert.equal(item.type, "registry:block");
    assert.equal(item.$schema, "https://ui.shadcn.com/schema/registry-item.json");
    assert.match(item.meta?.component ?? "", /^[A-Z][A-Za-z0-9]*$/);
    const [component, style] = item.files;
    for (const file of item.files) {
      assert.equal(file.type, "registry:file");
      assert.equal(file.path, file.target);
      assert(!files.has(file.target));
      files.set(file.target, file.content);
    }
    assert(component.content.includes('import "./' + path.basename(style.target) + '"'));
    assert(style.content.includes("." + item.name + " {"));
    assert.equal(component.content.match(/^export function /gm)?.length, 1);
    assert(component.content.includes("export function " + item.meta.component + "("));
    assert(!component.content.includes("@/"));
    assert(!style.content.includes(".flat-filters"));
    assert(!style.content.includes(".study-panel"));
    assert(!style.content.includes("undefined"));
    if (item.name === "depth-image-export") assert(style.content.includes(".depth-image-export .formats {"));
    const css = style.content;
    for (const [, token] of css.matchAll(/var\((--[\w-]+)/g)) {
      assert(css.includes(token + ":") || component.content.includes('"' + token + '"') || token === "--tick-delay", token);
    }
  }
  // Type-check the files as installed, without the gallery's import aliases.
  const options = { strict: true, noUnusedLocals: true, skipLibCheck: true, noEmit: true, erasableSyntaxOnly: true,
    target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, types: ["react"] };
  const host = ts.createCompilerHost(options);
  const read = host.readFile;
  host.readFile = file => files.get(file) ?? read(file);
  const program = ts.createProgram([...files.keys()].filter(file => file.endsWith(".tsx")), options, host);
  const errors = ts.getPreEmitDiagnostics(program);
  if (errors.length) throw Error(ts.formatDiagnostics(errors, host));

  const scanned = await runGlassGuard(tailwind);
  console.log(`Depth: all ten React examples compile independently with their styles; glass & agent guards passed on ${scanned} CSS files.`);
}
