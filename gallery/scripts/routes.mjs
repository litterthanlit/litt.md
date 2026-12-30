/**
 * Every address a page check should visit (plans/019): the gallery's own pages, then each world's player, its About
 * page, its gallery view, its blocks and screens and every component page in it (#device, #device/about, #device/components, #device/button
 * …), read from each page's `export const meta` in src/gallery/pages, as wall.mjs reads it. Each world is closed, so a component's page is
 * checked once per world it belongs to (meta.worlds), in that world's own bodies.
 *
 *   import { routes } from "./routes.mjs";
 *   routes()                    every address
 *   routes({ only: ["button"] })  the addresses of the button page in every world, or exact addresses ("device/button")
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PAGES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "gallery", "pages");
export const WORLD_IDS = ["press", "flat", "device", "plain", "rack", "heat", "matte"];
/** A world's pages of the gallery's own beside about and components (OWN_PAGES in world-site.tsx): Device's voices. */
export const OWN_PAGES = { device: ["sound"] };

/** The gallery's pages every world has its own view of (WORLD_INDEXES in src/gallery/route.ts). */
const WORLD_INDEXES = ["blocks", "screens"];

/** Route metadata in file order, with the source file and documented components for PR checks. */
export function pageMetas() {
  return fs
    .readdirSync(PAGES_DIR)
    .filter((f) => /^\d+-.+\.tsx$/.test(f))
    .sort()
    .flatMap((f) => {
      const source = fs.readFileSync(path.join(PAGES_DIR, f), "utf8");
      const components = /\bcomponents:\s*\[([^\]]*)\]/.exec(source)?.[1] ?? "";
      const meta = /export\s+const\s+meta\b[\s\S]*?\n\};?/.exec(source)?.[0] ?? "";
      const id = /\bid:\s*"([^"]+)"/.exec(meta)?.[1];
      if (!id) return [];
      const group = /\bgroup:\s*"([^"]+)"/.exec(meta)?.[1];
      const world = /\bworld:\s*"([^"]+)"/.exec(meta)?.[1];
      const worlds = /\bworlds:\s*\[([^\]]*)\]/.exec(meta)?.[1];
      return [{
        id, file: f, group, world,
        components: [...components.matchAll(/"([^"]+)"/g)].map((m) => m[1]),
        worlds: worlds ? [...worlds.matchAll(/"([^"]+)"/g)].map((m) => m[1]) : null,
      }];
    });
}

export function routes({ only = [] } = {}) {
  const metas = pageMetas();
  const site = metas.filter((p) => !p.group && !p.world && !WORLD_INDEXES.includes(p.id)).map((p) => p.id);
  const parts = metas.filter((p) => p.group && p.group !== "Worlds" && !p.world);
  const inWorld = WORLD_IDS.flatMap((w) => [w, `${w}/about`, `${w}/components`, ...WORLD_INDEXES.map((p) => `${w}/${p}`), ...(OWN_PAGES[w] ?? []).map((p) => `${w}/${p}`), ...parts.filter((p) => !p.worlds || p.worlds.includes(w)).map((p) => `${w}/${p.id}`)]);
  const all = [...site, ...inWorld];
  if (!only.length) return all;
  return all.filter((r) => only.includes(r) || only.includes(r.split("/").pop()) || only.includes(r.split("/")[0]));
}

/**
 * A component page holds its other stages under Variants. Its first stage holds the knobs, or Try it under that stage
 * opens them (kit.tsx). A
 * check that reads a page's main opens it first, so what it holds is checked as it was when it lay open, and waits for
 * what it loads (the knobs read the docs layer).
 */
export async function openVariants(pg) {
  const button = pg.locator('main button[data-variants][aria-expanded="false"]');
  /* Pressed in the page, as openProps does: a pointer click waits for the button to hold still, and the lazy docs
     sections above and below it are still taking their heights on a slow runner (a 2s timeout on parallel-agents and table). */
  if (await button.count()) {
    await button.first().evaluate((b) => b.click());
    await pg.waitForSelector('main button[data-variants][aria-expanded="true"]', { state: "attached", timeout: 5000 }).catch(() => {});
    await pg.waitForLoadState("networkidle");
    await pg.waitForTimeout(100);
  }
  // The knobs load with the docs layer, and Feel holds the press ones. Include both in the same page audits.
  const tryIt = pg.locator('main button[data-try-toggle][aria-expanded="false"]');
  if (await tryIt.count()) await tryIt.first().evaluate((b) => b.click());
  if (await pg.locator("main [data-knobs], main [data-try-toggle]").count()) {
    await pg.locator("main #try-it").first().waitFor();
    const feel = pg.locator('main button[data-feel][aria-expanded="false"]');
    if (await feel.count()) await feel.first().evaluate((b) => b.click());
  }
  await openProps(pg);
  /* Clicking a below-the-fold Variants, Try it or Feel button scrolls the window down; return to top so page audits read the resting top-of-page layout (matching targets.mjs). */
  /* The page glides there (kit.tsx, useReveal), and on a busy machine the glide can outlast one scrollTo, so this asks
     until the page has stayed at the top for 200ms. */
  await pg.evaluate(async () => {
    const until = performance.now() + 5000;
    for (let still = 0; still < 2 && performance.now() < until; ) {
      window.scrollTo(0, 0);
      await new Promise((done) => setTimeout(done, 100));
      still = scrollY === 0 ? still + 1 : 0;
    }
  });
}

/**
 * Below 640px a part's Props start closed behind a button (docs/sections.tsx, plans/audits/heat-fixes.md, Track C);
 * from 640px up the button is hidden and Props lie open. openVariants calls this, so a check on a phone reads Props.
 */
export async function openProps(pg) {
  const button = pg.locator('main button[data-props][aria-expanded="false"]');
  if (!(await button.count()) || !(await button.first().isVisible())) return;
  /* Pressed in the page, not by a pointer: the button sits under the lazy docs sections, which are still taking their
     heights on a slow runner, and a pointer click waits for it to hold still (a 2s timeout on press/carousel in CI). */
  await button.first().evaluate((b) => b.click());
  await pg.waitForSelector('main button[data-props][aria-expanded="true"]', { state: "attached", timeout: 5000 }).catch(() => {});
  await pg.waitForTimeout(100);
}
