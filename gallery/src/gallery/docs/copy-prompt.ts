/**
 * The "Copy prompt" text: everything a coding agent needs to add one component to a
 * project, with no other context. Pure functions over plain data, so they run under
 * Node for tests and never touch the DOM or the generated docs file.
 */
import type { PageDocs } from "../kit";
import type { ComponentDoc } from "../docs-data";

export const REPO = "https://github.com/litterthanlit/matter-ui";
const RAW = "https://raw.githubusercontent.com/litterthanlit/matter-ui/main/";
export const rawUrl = (file: string) => RAW + file;
export const sourceUrl = (file: string) => `${REPO}/blob/main/${file}`;

/** Where the gallery is served. */
export const SITE = "https://matterui.dev";
/** A docs page as Markdown (scripts/gen-llms.mjs), for agents: https://matterui.dev/docs/<page>.md */
export const markdownUrl = (pageId: string) => `${SITE}/docs/${pageId}.md`;

/** The shadcn registry the gallery builds (scripts/gen-registry.mjs): https://matterui.dev/r/<item>.json */
export const REGISTRY_URL = "https://matterui.dev/r/{name}.json";
export const registryUrl = (item: string) => REGISTRY_URL.replace("{name}", item);
/** One world's install (gen-registry.mjs): https://matterui.dev/r/<world>/<item>.json, with that world's body alone. */
export const worldRegistryUrl = (world: string, item: string) => `${SITE}/r/${world}/${item}.json`;
/** One component, one command. The stems are the registry's item names; with a world, that world's install. */
export const installCommand = (stem: string, world?: string) => `npx shadcn@latest add ${world ? worldRegistryUrl(world, stem) : registryUrl(stem)}`;
/** What a new app runs once before a world's first part, or null for a world with no setup of its own (gen-registry.mjs, matte-install.mjs). */
export const setupCommand = (world?: string) => (world === "matte" ? installCommand("setup", world) : null);
/** What the setup does, for a page, a prompt and llms.txt alike. */
export const SETUP_WORDS =
  "It gives the page Geist, the pale grey ground and dark mode, in Matte's tokens alone. It reads the white and greys that shadcn init wrote as Matte's, a pure white --background of your own included, and keeps any other color, radius or font you set.";
/** A second world's part over the first replaces the file they share, or is refused and never draws. Neither says so. */
export const oneWorldWords = (world: string) =>
  `An app has one world. The same part from a second world uses the same files: if you overwrite them, ${world} stops drawing that part, and if you keep them, the second world never draws. For more than one world, install every part with the all-worlds command.`;
/** Registry stems imported by a formatted usage snippet (components/matter/* and lib/matter/shopify*, glide). */
export function usageComponentStems(usage: string): string[] {
  const stems: string[] = [];
  for (const m of usage.matchAll(/from\s+["']@\/(?:components\/matter\/|lib\/matter\/(?!motion(?:["'\/])))([a-z0-9-]+)["']/g)) {
    const stem = m[1]!;
    if (!stems.includes(stem)) stems.push(stem);
  }
  return stems;
}

/**
 * The unique registry stems needed to install a page's components and run its Usage snippet,
 * skipping any stem whose file is already bundled as a dependency by another listed component.
 */
export function installStems(
  components: ComponentDoc[],
  docs?: Pick<PageDocs, "usage" | "exports">,
): string[] {
  const base = components
    .filter((c) => !components.some((o) => o !== c && o.files.includes(c.file)))
    .map((c) => c.stem);
  if (!docs) return base;
  const snippet = usageSnippet(docs, components);
  const bundled = new Set(components.flatMap((c) => c.files));
  for (const stem of usageComponentStems(snippet)) {
    if (base.includes(stem)) continue;
    if (bundled.has(`gallery/src/components/${stem}.tsx`)) continue;
    base.push(stem);
  }
  return base;
}

/** One line per component, skipping any that another one already brings in as a dependency (Menu brings its icons). */
export const installCommands = (
  components: ComponentDoc[],
  world?: string,
  docs?: Pick<PageDocs, "usage" | "exports">,
) => installStems(components, docs).map((stem) => installCommand(stem, world)).join("\n");

/** Short-form @matter install command for all stems needed by the page and its usage example. */
export const shortInstallCommand = (
  components: ComponentDoc[],
  docs?: Pick<PageDocs, "usage" | "exports">,
) => `npx shadcn@latest add ${installStems(components, docs).map((s) => `@matter/${s}`).join(" ")}`;

/** The world a page is installed for: its id, its name and the data-material it needs on <html> (none for Press). */
export type InstallWorld = { id: string; name: string; attribute: string | null };
/** What a world's install brings, and what the host does for it, in a sentence. */
export const worldInstallWords = (w: InstallWorld) =>
  `This is ${w.name}'s install: ${w.name}'s body alone, with ${w.name}'s tokens from ${worldRegistryUrl(w.id, "matter")}. ${oneWorldWords(w.name)} ` +
  (w.attribute ? `Put data-material="${w.attribute}" on <html>.` : `${w.name} is the default, so nothing goes on <html>.`) +
  (w.id === "heat" ? " Load Saira with its width axis (wdth 75 to 125) at 400, 500 and 600." : "");
/** The components.json entry that turns the URLs into @matter/<item>. */
export const REGISTRIES_ENTRY = `"registries": { "@matter": "${REGISTRY_URL}" }`;

const FONTS_URL = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&display=swap";

/** The exports a page documents: its `exports` list in order, or every export of its components. */
export function documentedExports(docs: Pick<PageDocs, "exports">, components: ComponentDoc[]) {
  const all = components.flatMap((c) => c.exports.map((e) => ({ stem: c.stem, ...e })));
  if (!docs.exports) return all;
  return docs.exports.map((name) => {
    const hit = all.find((e) => e.name === name);
    if (!hit) throw new Error(`docs.exports names "${name}", but none of ${components.map((c) => c.stem).join(", ")} exports it`);
    return hit;
  });
}

const uses = (code: string, name: string) => new RegExp(`(?<![\\w$])(?:(?<!\\.)|(?<=\\.\\.\\.))${name}(?![\\w$])`).test(code);

/**
 * An install brings no pictures, so a demo's code points at the ones the site serves, and says so on its first line.
 */
export function hostedPictures(code: string): string {
  const shown = code.replaceAll("${import.meta.env.BASE_URL}", "/").replace(/(?<=["'`\s])\/plates\//g, `${SITE}/plates/`);
  return shown === code ? code : `// The sample pictures load from ${new URL(SITE).host}. Put your own in their place.\n\n${shown}`;
}

/**
 * The gallery's own files import each other as "@/components/button" and "@/motion". The shadcn install puts the same
 * files in components/matter and lib/matter (with shopify, shopify-cart and glide under lib/matter), blocks in
 * components/matter-blocks and a world's body at components/matter/bodies/<part>.<world> (gen-registry.mjs, targetOf), so
 * a reader who installs with shadcn imports from there.
 */
export const installedImports = (code: string) =>
  code
    .replace(/(from\s+["'])@\/blocks\//g, "$1@/components/matter-blocks/")
    .replace(/(from\s+["'])@\/worlds\/([\w-]+)\/([\w-]+)(["'])/g, "$1@/components/matter/bodies/$3.$2$4")
    .replace(/(from\s+["'])@\/components\/(shopify(?:-cart)?|glide)(["'])/g, "$1@/lib/matter/$2$3")
    .replace(/(from\s+["'])@\/components\/(?!matter(?:-blocks)?\/)/g, "$1@/components/matter/")
    .replace(/(from\s+["'])@\/motion(["'\/])/g, "$1@/lib/matter/motion$2");

/**
 * The usage snippet as a project that installed with shadcn writes it, with the import line the author left out.
 * Authors who write their own imports keep them, with the install paths.
 */
export function usageSnippet(docs: Pick<PageDocs, "usage" | "exports">, components: ComponentDoc[]): string {
  const usage = docs.usage.trim();
  if (/^import\s/m.test(usage)) return installedImports(usage);
  const imports = components
    .map((c) => ({ stem: c.stem, names: documentedExports(docs, [c]).filter((e) => uses(usage, e.name)).map((e) => e.name) }))
    .filter((c) => c.names.length)
    .map((c) => {
      const base = /^(?:shopify(?:-cart)?|glide)$/.test(c.stem) ? "@/lib/matter" : "@/components/matter";
      return `import { ${c.names.join(", ")} } from "${base}/${c.stem}";`;
    });
  return imports.length ? imports.join("\n") + "\n\n" + usage : usage;
}

/** Repo-relative files to copy, without repeats, in order. */
export const filesToCopy = (components: ComponentDoc[]) => [...new Set(components.flatMap((c) => c.files))];

/** npm packages to install: everything the files import except React itself. */
export const packagesToInstall = (components: ComponentDoc[]) =>
  [...new Set(components.flatMap((c) => c.packages))].filter((p) => p !== "react" && p !== "react-dom").sort();

const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");

export type PromptInput = {
  /** With an id, the prompt points at the page's Markdown docs too. */
  meta: { title: string; summary: string; id?: string };
  docs: PageDocs;
  components: ComponentDoc[];
  sources: ComponentDoc[];
  /** The "Match the look" step's text (look.ts lookStep), for a page shown in a look the registry does not install. */
  lookStep?: string | null;
  /** A page in a world installs that world's own items, so the look needs no step of its own. */
  world?: InstallWorld | null;
};

export function buildPrompt({ meta, docs, components, sources, lookStep, world }: PromptInput): string {
  const files = filesToCopy(sources);
  const packages = packagesToInstall(sources);
  const names = documentedExports(docs, components).map((e) => e.name);

  const shortCmd = shortInstallCommand(components, docs);
  const setup = setupCommand(world?.id);
  const steps = [
    ...(setup ? [`Set the app up, once\nSkip this if the global CSS already has it. Run this in the project root:\n${setup}\n${SETUP_WORDS}`] : []),

    `Install with shadcn\n` +
      `The project needs shadcn set up (a components.json) and Tailwind CSS v4. Run this in the project root:\n` +
      `${installCommands(components, world?.id, docs)}\n` +
      `It adds the files in components/matter and lib/matter, the npm packages they need, and Matter UI's tokens in the global CSS. ` +
      (world ? `${worldInstallWords(world)} ` : "") +
      `Every token is prefixed with matter (--matter-accent, bg-matter-surface-1, rounded-matter-control), so none of it collides with the project's own. ` +
      `Nothing else in the project changes. If a command asks to overwrite a file, say no and tell me.\n` +
      (setup ? "" : `For Matter UI's fonts, heading weights and focus ring across the whole app, also run: npx shadcn@latest add ${registryUrl("base-styles")}\n`) +
      (world
        ? `For every world's body in one install instead: ${installCommands(components, undefined, docs)}.`
        : `With ${REGISTRIES_ENTRY} in components.json, the same install is ${shortCmd}.`),

    ...(lookStep && !world ? [`Match the look\n${lookStep}`] : []),

    `Usage\n\`\`\`tsx\n${usageSnippet(docs, components)}\n\`\`\`\n` +
      `"@/" is the project's own alias. If it has none, import from components/matter with a relative path.`,

    `Fallback: copy the files by hand\n` +
      `Use this only when shadcn is not an option. These are the gallery's own files, so they use the plain token names (bg-surface-1, --accent) and import each other with "@/". ` +
      `In Usage, map "@/components/matter/" to "@/components/", "@/lib/matter/motion" to "@/motion" and the remaining "@/lib/matter/" imports to "@/components/".\n\n` +
      `Tokens. The files read Matter UI's design tokens. If the project does not have them yet, copy these two files into its styles folder, and import tailwind.css from the global CSS. It imports tokens.css and Tailwind itself, so the project needs Tailwind CSS v4.\n` +
      `${rawUrl("skills/matter-ui/assets/tokens.css")}\n${rawUrl("skills/matter-ui/assets/tailwind.css")}\n` +
      `Load Geist at 400, 500 and 600, and Geist Mono at 400: ${FONTS_URL}\n\n` +
      `Packages. ` +
      (packages.length
        ? `The files need React 19 and:\nnpm i ${packages.join(" ")}`
        : `The files need React 19 and nothing else to install.`) +
      `\n\nFiles. ` +
      `Copy each file below into the project and keep its path under src/, so "@/" maps to src/. For example, ${files[0] ?? "gallery/src/components/button.tsx"} becomes ${(files[0] ?? "gallery/src/components/button.tsx").replace(/^gallery\//, "")}. Set the "@/*" alias to "src/*" in tsconfig and the bundler if the project has no such alias.\n` +
      list(files.map(rawUrl)),
  ];
  const sections = [
    `Add the Matter UI ${meta.title} to this project.`,
    `${meta.title}: ${meta.summary}\nExports: ${names.join(", ")}.\n\nRepo: ${REPO} (branch main). Every URL below is on main.` +
      (meta.id ? `\nThe full docs as Markdown (props, keyboard, accessibility): ${markdownUrl(meta.id)}` : ""),
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    `Use it when:\n${list(docs.use)}`,
    `Skip it when:\n${list(docs.skip)}`,
  ];

  if (docs.keyboard?.length) {
    sections.push(`Keyboard:\n${list(docs.keyboard.map(([keys, does]) => `${keys.join(" or ")}: ${does}`))}`);
  }
  sections.push(`Accessibility, keep these:\n${list(docs.a11y)}`);

  sections.push(
    `House rules (the gallery's lint fails the build on these). The names below are the plain ones. A project installed with shadcn writes them with the matter prefix: bg-matter-surface-1, rounded-matter-control, text-matter-small, duration-(--matter-dur-instant) with ease-matter, --matter-accent.\n` +
      list([
        `Weight by role: text at 400, titles, buttons and tabs at 500 (font-title), small words at 13px and 400 (text-caption), figures and typed digits at 600 (font-label). Headings h1 to h4 carry 500 on their own. A caption that is a value (a reading, a count, a key) adds font-normal. Never font-medium, font-semibold or font-bold.`, // matter-allow: names the banned classes in prose
        `Tokens only. No hex, no raw or quoted colors. Colors: canvas, surface-1 to surface-3, fg, fg-muted, fg-subtle, fg-disabled, line, line-strong, line-control, accent, accent-fg, accent-hover, accent-tint, focus, danger, success, warning. Dim text with fg-muted (never opacity below 70% at rest).`,
        `Radii: only rounded-control, rounded-surface or rounded-pill, nothing else (Device adds rounded-plate, -well, -key and -chip).`,
        `Type: text-display, text-h1 to text-h4, text-figure (28px anchor, once per part), text-reading, text-body, text-small, text-caption. Each world sets its own face (--font-sans: Helvetica Neue in Press, Geist in Depth and Device, system sans in Plain, Inter in Rack, Saira with its width axis in Heat) and scale (Depth's display/h1 is 34px); numbers use tabular-nums, and Geist Mono is for code and terminal output only.`,
        `Motion goes through the tier tokens. Pair each duration with its ease: duration-(--dur-instant) with ease-matter, duration-(--dur-responsive) with ease-responsive, duration-(--dur-expressive) with ease-expressive. No transition-all and no literal durations or easings.`, // matter-allow: names the banned class in prose
        `One accent fill per view on the primary action, and at most one tinted answer row (data-answer) per part, never behind an error.`,
      ]),
  );

  return sections.join("\n\n") + "\n";
}
