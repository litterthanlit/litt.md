/**
 * Loads a page file's own text, so a Stage can show the demo it runs.
 *
 * The raw text of each page is a chunk of its own (`?raw`), fetched only when a reader
 * opens a Code tab. It is a different query from the registry's `?page-meta`, so the
 * two never meet. Nothing here runs at startup.
 */
import { worldPageOf } from "../look";
import { hostedPictures, installCommand, installedImports } from "./copy-prompt";
import { extractDemo } from "./extract";

const sources = import.meta.glob<string>("../pages/*.tsx", { query: "?raw", import: "default" });
/* The gallery's own modules a demo takes sample data from: a reader has none of them, so the extractor writes it out. */
const own = import.meta.glob<string>("../{shop,plates,fixtures,crew-task,halo-picture,screen-pictures,print-shop}.{ts,tsx}", { query: "?raw", import: "default" });
const blocks = import.meta.glob<string>("../../blocks/*.tsx", { query: "?raw", import: "default" });

/** A file the install writes, shown after the demo that imports it. */
export type InstalledFile = { path: string; code: string };

/**
 * A demo that renders a block is a few lines around it, and the block is the part worth reading. So each block the demo
 * imports is shown after it, whole, as a file of its own: the demo and the block copied as one would not run.
 */
async function blocksIn(code: string): Promise<InstalledFile[]> {
  const names = [...code.matchAll(/from\s+"@\/blocks\/([\w-]+)"/g)].map((m) => m[1]!);
  return Promise.all(
    names.map(async (name) => {
      const load = blocks[`../../blocks/${name}.tsx`];
      if (!load) throw new Error(`The demo imports @/blocks/${name}, and src/blocks/${name}.tsx does not exist.`);
      const path = `components/matter-blocks/${name}.tsx`;
      return { path, code: `// ${path}, which the install writes: ${installCommand(name, worldPageOf(location.pathname, location.hash)?.id)}\n\n${installedImports((await load()).trim())}` };
    }),
  );
}

/** Page files are named <NN>-<meta.id>.tsx (CONTRIBUTING.md), so the id finds the file. */
function fileFor(pageId: string): string | undefined {
  const exact = new RegExp(`/\\d+-${pageId.replace(/[^\w-]/g, "")}\\.tsx$`); // "menu" must not match 05-command-menu.tsx
  return Object.keys(sources).find((key) => exact.test(key));
}

export type DemoSource = { code: string; files: InstalledFile[] } | { error: string };

const cache = new Map<string, Promise<DemoSource>>();

/**
 * The demo's source, ready to show, or a message an author can act on. The promise never
 * rejects and is cached, so React can `use` it. A failure is also logged.
 */
export function demoSource(pageId: string, name: string): Promise<DemoSource> {
  const key = `${pageId}:${name}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = (async (): Promise<DemoSource> => {
      try {
        const file = fileFor(pageId);
        if (!file) {
          throw new Error(`No page file for "${pageId}". Page files are named <NN>-<meta.id>.tsx in src/gallery/pages/.`);
        }
        const local = Object.fromEntries(await Promise.all(Object.entries(own).map(async ([path, load]) => [path.replace(/\.tsx?$/, ""), await load()])));
        const demo = extractDemo(await sources[file]!(), name, `src/gallery/pages/${file.split("/").pop()}`, local);
        return { code: hostedPictures(installedImports(demo)), files: await blocksIn(demo) };
      } catch (e) {
        console.error(`Stage code="${name}" on page "${pageId}":`, e);
        return { error: e instanceof Error ? e.message : String(e) };
      }
    })();
    cache.set(key, hit);
  }
  return hit;
}
