import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";
import { App } from "./gallery/app";
import type { Material } from "./gallery/look";
import { scenesOf } from "./gallery/systems";

/* index.html names the world whose large tile this page opens with (vite.config.ts). Asked for here, its scene is not
   left waiting for the tile to render. */
const lead = document.documentElement.dataset.lead as Material | undefined;
if (lead) void scenesOf(lead);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
