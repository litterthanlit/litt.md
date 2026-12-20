import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

// Load the TSX without listening on a port. Only the motion hooks need browser CSS tokens.
const root = fileURLToPath(new URL("../", import.meta.url));
const vite = await createServer({
  root,
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  resolve: { alias: { "@": root + "src" } },
  plugins: [{
    name: "static-motion",
    load(id) {
      if (id === root + "src/motion/index.tsx") {
        return `export const useMotionDial = () => ({ reduced: true });
                export const useTransition = () => ({}), useExit = () => ({});`;
      }
    },
  }],
});

async function loadComponents() {
  try {
    const { AgentTimeline } = await vite.ssrLoadModule("/src/components/agent-timeline.tsx");
    return { AgentTimeline };
  } finally {
    await vite.close();
  }
}

const { AgentTimeline } = await loadComponents();

function header(component, props) {
  const html = renderToStaticMarkup(createElement(component, { title: "Run", ...props }));
  // Read only the header, so a matching status in an individual row cannot pass the test.
  return html.split("Run</p>")[1].split("</div>")[0].replace(/<[^>]+>/g, "").trim();
}

for (const [statuses, expected] of [
  [[], "No steps"],
  [["pending"], "Pending"],
  [["done", "pending"], "Pending"],
  [["active", "pending"], "Running"],
  [["failed", "pending"], "Stopped"],
  [["done", "done"], "Done"],
]) {
  test(`AgentTimeline: ${statuses.join(", ") || "empty"}`, () => {
    const steps = statuses.map((status, i) => ({ id: String(i), title: "Read", status }));
    assert.equal(header(AgentTimeline, { steps }), expected);
  });
}

test("AgentTimeline preserves custom meta", () => {
  assert.equal(header(AgentTimeline, { steps: [], meta: "Waiting for approval" }), "Waiting for approval");
});
