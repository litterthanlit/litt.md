import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { __unstable__loadDesignSystem } from "tailwindcss";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

/** Tailwind's design system for the gallery's stylesheet: the one that says what each class compiles to. */
export async function loadTailwind() {
  const entry = path.join(root, "src", "app.css");
  if (!fs.existsSync(path.join(root, "src", "styles", "matter.css"))) throw new Error("src/styles/matter.css is missing. Run npm run sync:tokens --prefix gallery first.");
  const resolve = (id, base) => (id.startsWith(".") ? path.resolve(base, id) : path.join(root, "node_modules", id === "tailwindcss" ? "tailwindcss/index.css" : id));
  return __unstable__loadDesignSystem(fs.readFileSync(entry, "utf8"), {
    base: path.dirname(entry),
    loadStylesheet: async (id, base) => {
      const file = resolve(id, base);
      return { path: file, base: path.dirname(file), content: fs.readFileSync(file, "utf8") };
    },
  });
}
