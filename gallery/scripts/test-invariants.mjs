#!/usr/bin/env node
/**
 * Mechanical repo invariants moved out of prose (.claude/CLAUDE.md, CONTRIBUTING.md, HANDOFF.md, evals/agents/README.md).
 * Runs in <1s with no build or browser, wired into `npm run verify --prefix gallery`.
 *
 *   npm run test:invariants
 *   npm run test:invariants -- --self-test
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const galleryRoot = path.resolve(here, "..");
const repoRoot = path.resolve(galleryRoot, "..");

const FORBIDDEN_ROOT_ENTRIES = [
  "commands",
  "agents",
  "hooks",
  "bin",
  "workflows",
  "monitors",
  "themes",
  "output-styles",
  "settings.json",
  ".mcp.json",
  "CLAUDE.md",
  "package.json",
];

function walkFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === "node_modules" || ent.name === "dist" || ent.name === ".git") continue;
      out.push(...walkFiles(full, exts));
    } else if (!exts || exts.some((e) => ent.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

function readBalancedBraces(src, openBraceIndex) {
  let depth = 0;
  for (let i = openBraceIndex; i < src.length; i++) {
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
    else if (ch === "}" && --depth === 0) return src.slice(openBraceIndex, i + 1);
  }
  return null;
}

export function checkPluginLayout({ rootEntries, hasClaudeMd, hasEvals }) {
  const fails = [];
  const present = new Set(rootEntries);
  for (const bad of FORBIDDEN_ROOT_ENTRIES) {
    if (present.has(bad)) fails.push(`repo root must not contain "${bad}" (auto-loaded by Claude plugin / breaks claude.ai zip)`);
  }
  if (!hasClaudeMd) fails.push(".claude/CLAUDE.md is missing");
  if (!hasEvals) fails.push("evals/ directory is missing from repo root");
  return fails;
}

export function checkVercelParity(rootJson, galleryJson) {
  const fails = [];
  const normRoot = {
    framework: rootJson.framework ?? null,
    installCommand: String(rootJson.installCommand ?? "").replace(/\s*--prefix\s+gallery\b/g, "").trim(),
    buildCommand: String(rootJson.buildCommand ?? "").replace(/\s*--prefix\s+gallery\b/g, "").trim(),
    outputDirectory: String(rootJson.outputDirectory ?? "").replace(/^gallery\//, "").trim(),
    headers: rootJson.headers ?? [],
  };
  const normGallery = {
    framework: galleryJson.framework ?? null,
    installCommand: String(galleryJson.installCommand ?? "").trim(),
    buildCommand: String(galleryJson.buildCommand ?? "").trim(),
    outputDirectory: String(galleryJson.outputDirectory ?? "").trim(),
    headers: galleryJson.headers ?? [],
  };
  for (const k of ["framework", "installCommand", "buildCommand", "outputDirectory", "headers"]) {
    if (JSON.stringify(normRoot[k]) !== JSON.stringify(normGallery[k])) {
      fails.push(`vercel.json and gallery/vercel.json differ on "${k}"`);
    }
  }
  return fails;
}

export function checkRelativeBase(viteConfigSrc, runtimeFiles) {
  const fails = [];
  if (!/\bbase\s*:\s*["']\.\/["']/.test(viteConfigSrc)) {
    fails.push('gallery/vite.config.ts must keep base: "./" for /systems/* relative builds');
  }
  for (const { file, src } of runtimeFiles) {
    const lines = src.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*(?:\*|\/\/)/.test(line)) continue;
      if (/\bfetch\s*\(\s*["'`]\/(?!\/)/.test(line) || /\bsrc\s*=\s*["'`]\/(?!\/)/.test(line)) {
        fails.push(`${file}:${i + 1} uses a root-relative path; use import.meta.env.BASE_URL or routeHref`);
      }
    }
  }
  return fails;
}

export function checkSoundLimitsParity(soundTsSrc, checkMjsSrc) {
  const fails = [];
  const sMatch = /SOUND_LIMITS\s*=\s*\{\s*level:\s*(-?[\d.]+)\s*,\s*length:\s*([\d.]+)\s*\}/.exec(soundTsSrc);
  const cMatch = /SOUND_LEVEL_MAX\s*=\s*(-?[\d.]+)\s*,\s*SOUND_LENGTH_MAX\s*=\s*([\d.]+)/.exec(checkMjsSrc);
  if (!sMatch) return ["gallery/src/motion/sound.ts is missing SOUND_LIMITS"];
  if (!cMatch) return ["skills/litt-md/scripts/check.mjs is missing SOUND_LEVEL_MAX / SOUND_LENGTH_MAX"];
  if (Number(sMatch[1]) !== Number(cMatch[1]) || Number(sMatch[2]) !== Number(cMatch[2])) {
    fails.push(`SOUND_LIMITS (${sMatch[1]}, ${sMatch[2]}) drifted from check.mjs (${cMatch[1]}, ${cMatch[2]})`);
  }
  return fails;
}

export function checkOwnPagesParity(worldSiteSrc, routesMjsSrc) {
  const fails = [];
  const wMatch = /const\s+OWN_PAGES\b[^=]*=\s*(\{[^}]*\})/.exec(worldSiteSrc);
  const rMatch = /export\s+const\s+OWN_PAGES\s*=\s*(\{[^}]*\})/.exec(routesMjsSrc);
  if (!wMatch || !rMatch) return ["OWN_PAGES missing in world-site.tsx or routes.mjs"];
  const parseObj = (lit) => Function(`return (${lit})`)();
  const wObj = parseObj(wMatch[1]);
  const rObj = parseObj(rMatch[1]);
  if (JSON.stringify(wObj) !== JSON.stringify(rObj)) {
    fails.push(`OWN_PAGES differs between world-site.tsx (${JSON.stringify(wObj)}) and routes.mjs (${JSON.stringify(rObj)})`);
  }
  return fails;
}

export function checkPageMetadata(pageFiles, reservedIds, ownPagesObj) {
  const fails = [];
  const seenIds = new Map();
  const reserved = new Set([...reservedIds, ...Object.values(ownPagesObj).flat()]);
  const parsedPages = new Map();

  for (const { filename, src } of pageFiles) {
    const slugMatch = /^\d+-(.+)\.tsx$/.exec(filename);
    if (!slugMatch) {
      fails.push(`page file "${filename}" must follow <NN>-<id>.tsx naming`);
      continue;
    }
    const expectedId = slugMatch[1];
    const metaMatch = /export\s+const\s+meta\b[\s\S]*?\n\};/.exec(src);
    if (!metaMatch) {
      fails.push(`${filename}: export const meta must close at column 0 with "};"`);
      continue;
    }
    const meta = metaMatch[0];
    const id = /\bid:\s*"([^"]+)"/.exec(meta)?.[1];
    if (!id) {
      fails.push(`${filename}: meta.id missing`);
      continue;
    }
    if (id !== expectedId) fails.push(`${filename}: meta.id "${id}" does not match filename slug "${expectedId}"`);
    if (seenIds.has(id)) fails.push(`${filename}: duplicate meta.id "${id}" (already in ${seenIds.get(id)})`);
    seenIds.set(id, filename);
    if (reserved.has(id)) fails.push(`${filename}: meta.id "${id}" collides with reserved route/own-page id`);
    if (/\btune:\s*true\b/.test(meta) && id !== "playground") {
      fails.push(`${filename}: tune: true is allowed only on "playground"`);
    }
    for (const bm of meta.matchAll(/\b(\w*ByWorld)\s*:\s*\{/g)) {
      const body = readBalancedBraces(meta, bm.index + bm[0].length - 1);
      if (!body || body.slice(1, -1).includes("{")) {
        fails.push(`${filename}: meta.${bm[1]} must stay single-level without nested braces`);
      }
    }
    if (/export\s+const\s+study\b/.test(src) && !/\bmechanism\s*:/.test(meta)) {
      fails.push(`${filename}: exports study without meta.mechanism`);
    }

    const group = /\bgroup:\s*"([^"]+)"/.exec(meta)?.[1] ?? null;
    const world = /\bworld:\s*"([^"]+)"/.exec(meta)?.[1] ?? null;
    const worldsMatch = /\bworlds:\s*\[([^\]]*)\]/.exec(meta)?.[1];
    const worlds = worldsMatch !== undefined ? [...worldsMatch.matchAll(/"([^"]+)"/g)].map((m) => m[1]) : null;
    parsedPages.set(id, { id, group, world, worlds });
  }
  return { fails, parsedPages };
}

export function checkSetsIntegrity(takesTsSrc, parsedPages) {
  const fails = [];
  const setBlockMatch = /const\s+SET\b[^=]*=\s*\{([\s\S]*?)\n\};/.exec(takesTsSrc);
  if (!setBlockMatch) return ["takes.ts: missing SET declaration"];
  const sets = [...setBlockMatch[1].matchAll(/^\s+(\w+)\s*:\s*\[([^\]]*)\]/gm)].map((m) => [
    m[1],
    [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]),
  ]);
  if (!sets.length) return ["takes.ts: SET has no world entries"];

  for (const [world, ids] of sets) {
    if (new Set(ids).size !== ids.length) fails.push(`SET.${world}: contains duplicate component ids`);
    for (const id of ids) {
      const p = parsedPages.get(id);
      if (!p) { fails.push(`SET.${world}: unknown page id "${id}"`); continue; }
      if (!p.group || p.group === "Blocks" || p.group === "Worlds" || p.world) {
        fails.push(`SET.${world}: "${id}" is not a component part`);
      }
      if (p.worlds && !p.worlds.includes(world)) {
        fails.push(`SET.${world}: "${id}" restricts worlds to [${p.worlds.join(", ")}]`);
      }
    }
  }
  return fails;
}

export function checkWorldBodiesAndBoundaries({ componentFiles, worldFiles }) {
  const fails = [];
  const compMap = new Map(componentFiles.map((c) => [c.part, c.src]));
  for (const { file, src } of [...componentFiles, ...worldFiles]) {
    if (/\b(?:from|import)\s+["'](?:@\/gallery|\.\.\/gallery|\.\.\/\.\.\/gallery)/.test(src)) {
      fails.push(`${file} imports gallery internals (@/gallery); components and world bodies must stay portable`);
    }
  }
  for (const { world, part, file, src } of worldFiles) {
    const contract = compMap.get(part);
    if (!contract) {
      fails.push(`${file}: missing contract component src/components/${part}.tsx`);
      continue;
    }
    const importRe = new RegExp(`@/worlds/${world}/${part}\\b`);
    if (!importRe.test(contract)) {
      fails.push(`src/components/${part}.tsx does not import @/worlds/${world}/${part}`);
    }
    const ownAttr = new RegExp(`data-body=["'{]${world}["'}]`).test(src);
    const dynamicContractAttr = /data-body=\{/.test(contract);
    if (!ownAttr && !dynamicContractAttr) {
      fails.push(`${file}: root element missing data-body="${world}" (and contract has no dynamic data-body={...})`);
    }
  }
  return fails;
}

export function checkSingleFocusScopeVersion(lockJson) {
  const versions = new Set();
  for (const [pkgPath, meta] of Object.entries(lockJson.packages ?? {})) {
    if (pkgPath.endsWith("/@radix-ui/react-focus-scope") || pkgPath === "node_modules/@radix-ui/react-focus-scope") {
      if (meta?.version) versions.add(meta.version);
    }
  }
  return versions.size > 1
    ? [`gallery/package-lock.json has ${versions.size} @radix-ui/react-focus-scope versions (${[...versions].join(", ")}); must stay single-version`]
    : [];
}

export function checkMotionCycleGuard(motionIndexSrc) {
  const fails = [];
  if (/from\s+["']\.\/drag["']/.test(motionIndexSrc)) fails.push("src/motion/index.tsx must not re-export ./drag (causes Rollup cycle)");
  if (/from\s+["']\.\/hand["']/.test(motionIndexSrc)) fails.push("src/motion/index.tsx must not re-export ./hand (causes Rollup cycle)");
  return fails;
}

export function checkEvalTasks(tasks) {
  const fails = [];
  for (const { file, data } of tasks) {
    if (!data || typeof data !== "object") { fails.push(`${file}: invalid JSON object`); continue; }
    if (typeof data.name !== "string" || !data.name.trim()) fails.push(`${file}: missing non-empty name`);
    if (data.app !== "vite" && data.app !== "next") fails.push(`${file}: app must be "vite" or "next"`);
    if (typeof data.prompt !== "string" || !data.prompt.trim()) fails.push(`${file}: missing non-empty prompt`);
    if (!Array.isArray(data.expect?.items)) fails.push(`${file}: expect.items must be an array`);
    if (!Array.isArray(data.shots) || !data.shots.length) fails.push(`${file}: shots must be a non-empty array`);
    else {
      const seen = new Set();
      for (const s of data.shots) {
        const key = `${s.name ?? ""}@${s.width ?? 1440}`;
        if (seen.has(key)) fails.push(`${file}: duplicate shot key "${key}"`);
        seen.add(key);
        if (Array.isArray(s.frames) && s.frames.length) {
          const maxFrame = Math.max(...s.frames);
          if (typeof s.wait !== "number" || s.wait < maxFrame) {
            fails.push(`${file}: shot "${s.name}" wait (${s.wait}) < max frame (${maxFrame})`);
          }
        }
      }
    }
    if (typeof data.look !== "string" || !data.look.trim()) fails.push(`${file}: missing non-empty look rubric`);
  }
  return fails;
}

function readRealInputs() {
  const read = (p) => fs.readFileSync(p, "utf8");
  const rootEntries = fs.readdirSync(repoRoot);
  const routeSrc = read(path.join(galleryRoot, "src/gallery/route.ts"));
  const resMatch = /export\s+const\s+RESERVED_PAGE_IDS\s*=\s*\[([^\]]*)\]/.exec(routeSrc);
  const reservedIds = resMatch ? [...resMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
  const worldSiteSrc = read(path.join(galleryRoot, "src/gallery/world-site.tsx"));
  const routesMjsSrc = read(path.join(galleryRoot, "scripts/routes.mjs"));
  const ownMatch = /export\s+const\s+OWN_PAGES\s*=\s*(\{[^}]*\})/.exec(routesMjsSrc);
  const ownPagesObj = ownMatch ? Function(`return (${ownMatch[1]})`)() : {};

  const runtimeFiles = [
    ...walkFiles(path.join(galleryRoot, "src/gallery"), [".ts", ".tsx"]).filter((f) => !f.includes(`${path.sep}pages${path.sep}`)),
    ...walkFiles(path.join(galleryRoot, "src/motion"), [".ts", ".tsx"]),
    ...walkFiles(path.join(galleryRoot, "src/components"), [".ts", ".tsx"]),
    ...walkFiles(path.join(galleryRoot, "src/worlds"), [".ts", ".tsx"]),
  ].map((f) => ({ file: path.relative(galleryRoot, f), src: read(f) }));

  const pageFiles = fs.readdirSync(path.join(galleryRoot, "src/gallery/pages"))
    .filter((f) => f.endsWith(".tsx"))
    .sort()
    .map((f) => ({ filename: f, src: read(path.join(galleryRoot, "src/gallery/pages", f)) }));

  const componentFiles = fs.readdirSync(path.join(galleryRoot, "src/components"))
    .filter((f) => f.endsWith(".tsx"))
    .sort()
    .map((f) => ({ part: f.replace(/\.tsx$/, ""), file: `src/components/${f}`, src: read(path.join(galleryRoot, "src/components", f)) }));

  const worldFiles = [];
  const worldsDir = path.join(galleryRoot, "src/worlds");
  for (const w of fs.readdirSync(worldsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    for (const f of fs.readdirSync(path.join(worldsDir, w)).filter((x) => x.endsWith(".tsx")).sort()) {
      worldFiles.push({ world: w, part: f.replace(/\.tsx$/, ""), file: `src/worlds/${w}/${f}`, src: read(path.join(worldsDir, w, f)) });
    }
  }

  const evalTasksDir = path.join(repoRoot, "evals/agents");
  const evalTasks = fs.existsSync(evalTasksDir)
    ? fs.readdirSync(evalTasksDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && fs.existsSync(path.join(evalTasksDir, d.name, "task.json")))
        .map((d) => {
          const p = path.join(evalTasksDir, d.name, "task.json");
          return { file: path.relative(repoRoot, p), data: JSON.parse(read(p)) };
        })
    : [];

  return {
    rootEntries,
    hasClaudeMd: fs.existsSync(path.join(repoRoot, ".claude/CLAUDE.md")),
    hasEvals: fs.existsSync(path.join(repoRoot, "evals")),
    rootVercel: JSON.parse(read(path.join(repoRoot, "vercel.json"))),
    galleryVercel: JSON.parse(read(path.join(galleryRoot, "vercel.json"))),
    viteConfigSrc: read(path.join(galleryRoot, "vite.config.ts")),
    runtimeFiles,
    soundTsSrc: read(path.join(galleryRoot, "src/motion/sound.ts")),
    checkMjsSrc: read(path.join(repoRoot, "skills/litt-md/scripts/check.mjs")),
    worldSiteSrc,
    routesMjsSrc,
    reservedIds,
    ownPagesObj,
    pageFiles,
    takesTsSrc: read(path.join(galleryRoot, "src/gallery/play-object/takes.ts")),
    componentFiles,
    worldFiles,
    lockJson: JSON.parse(read(path.join(galleryRoot, "package-lock.json"))),
    motionIndexSrc: read(path.join(galleryRoot, "src/motion/index.tsx")),
    evalTasks,
  };
}

function runAll() {
  const d = readRealInputs();
  const pageResult = checkPageMetadata(d.pageFiles, d.reservedIds, d.ownPagesObj);
  const checks = [
    ["plugin root layout", checkPluginLayout({ rootEntries: d.rootEntries, hasClaudeMd: d.hasClaudeMd, hasEvals: d.hasEvals })],
    ["vercel config parity", checkVercelParity(d.rootVercel, d.galleryVercel)],
    ["relative base & no root fetches", checkRelativeBase(d.viteConfigSrc, d.runtimeFiles)],
    ["SOUND_LIMITS parity", checkSoundLimitsParity(d.soundTsSrc, d.checkMjsSrc)],
    ["OWN_PAGES parity", checkOwnPagesParity(d.worldSiteSrc, d.routesMjsSrc)],
    ["page metadata & routing contract", pageResult.fails],
    ["SET integrity", checkSetsIntegrity(d.takesTsSrc, pageResult.parsedPages)],
    ["world bodies & boundaries", checkWorldBodiesAndBoundaries({ componentFiles: d.componentFiles, worldFiles: d.worldFiles })],
    ["single react-focus-scope version", checkSingleFocusScopeVersion(d.lockJson)],
    ["motion module cycle guard", checkMotionCycleGuard(d.motionIndexSrc)],
    ["eval task schemas", checkEvalTasks(d.evalTasks)],
  ];
  const failures = [];
  for (const [label, errs] of checks) {
    if (errs.length) {
      for (const e of errs) { console.error(`  ✗ ${label}: ${e}`); failures.push(`${label}: ${e}`); }
    } else {
      console.log(`  ✓ ${label}`);
    }
  }
  return failures;
}

function runSelfTest() {
  const tests = [
    ["forbidden root entry", checkPluginLayout({ rootEntries: ["CLAUDE.md", "bin"], hasClaudeMd: true, hasEvals: true }).length === 2],
    ["vercel header drift", checkVercelParity({ installCommand: "npm ci --prefix gallery", buildCommand: "npm run verify --prefix gallery", outputDirectory: "gallery/dist", headers: [] }, { installCommand: "npm ci", buildCommand: "npm run verify", outputDirectory: "dist", headers: [{ source: "/x" }] }).length === 1],
    ["root-relative fetch/base", checkRelativeBase('base: "/"', [{ file: "src/gallery/foo.ts", src: 'fetch("/r/button.json")' }]).length === 2],
    ["SOUND_LIMITS drift", checkSoundLimitsParity("SOUND_LIMITS = { level: -10, length: 120 }", "SOUND_LEVEL_MAX = -12, SOUND_LENGTH_MAX = 120").length === 1],
    ["OWN_PAGES drift", checkOwnPagesParity('const OWN_PAGES = { device: ["sound"] };', 'export const OWN_PAGES = { device: ["sound", "extra"] };').length === 1],
    ["reserved id & non-playground tune", checkPageMetadata([{ filename: "99-about.tsx", src: 'export const meta = {\n  id: "about",\n  tune: true,\n};\nexport const study = {};' }], ["about"], { device: ["sound"] }).fails.length === 3],
    ["SET invalid part", checkSetsIntegrity('const SET = {\n  device: ["nonexistent"],\n};', new Map()).length === 1],
    ["world body boundary & missing data-body", checkWorldBodiesAndBoundaries({ componentFiles: [{ part: "btn", file: "src/components/btn.tsx", src: 'import "@/gallery/kit";' }], worldFiles: [{ world: "flat", part: "btn", file: "src/worlds/flat/btn.tsx", src: "<button />" }] }).length === 3],
    ["duplicate focus-scope", checkSingleFocusScopeVersion({ packages: { "a/@radix-ui/react-focus-scope": { version: "1.1.0" }, "b/@radix-ui/react-focus-scope": { version: "1.2.0" } } }).length === 1],
    ["motion ./drag re-export", checkMotionCycleGuard('export * from "./drag";').length === 1],
    ["eval task wait < max(frames)", checkEvalTasks([{ file: "bad/task.json", data: { name: "x", app: "vite", prompt: "hi", expect: { items: [] }, shots: [{ name: "a", frames: [100, 200], wait: 150 }], look: "ok" } }]).length === 1],
  ];
  let bad = 0;
  for (const [name, ok] of tests) {
    console.log(`  ${ok ? "✓" : "✗"} self-test: ${name}`);
    if (!ok) bad++;
  }
  return bad;
}

if (process.argv.includes("--self-test")) {
  const bad = runSelfTest();
  if (bad) process.exit(1);
  console.log("invariants self-test: all 11 fault injections caught.");
} else {
  const failures = runAll();
  if (failures.length) {
    console.error(`\ninvariants: ${failures.length} failure(s).`);
    process.exit(1);
  }
  console.log("invariants: all 11 checks passed.");
}
