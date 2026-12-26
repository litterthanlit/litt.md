/** Sample projects shared by the List page and the Playground sampler: Nick's studio, realistic and static. */
import type { Project } from "@/components/list";
import { BLUE_HOUR_PAGE, DUSK_TIDE, GRAPHITE, OPEN_WATER, OPEN_WATER_PAGE, RED_SUN, SILK, SPRIG, type Plate } from "./plates";

const cover = ({ src, srcSet }: Plate) => ({ src, srcSet, alt: "" }); // the name beside it says what it is

/** Eight pieces of studio work, each with a painting. The first six are the Projects block's, with the same facts. */
export const PROJECTS: Project[] = [
  { id: "halo", name: "Halo site", client: "Halo Studio", deploy: "Deployed 2 hours ago", status: "live", updated: "2026-10-20", description: "The studio site, on Framer.", tags: ["Site", "CMS"], image: cover(OPEN_WATER) },
  { id: "atlas", name: "Atlas portfolio", client: "Ines Ortega", deploy: "Preview ready", status: "review", updated: "2026-10-18", description: "A painter's portfolio on a tight grid.", tags: ["Site"], image: cover(SILK) },
  { id: "lumen", name: "Lumen docs", client: "Marlow Labs", deploy: "Preview ready", status: "review", updated: "2026-10-15", description: "Docs with search and versions.", tags: ["Docs"], image: cover(GRAPHITE) },
  { id: "releases", name: "Release pages", client: "Pine Records", deploy: "Deployed 5 days ago", status: "live", updated: "2026-10-09", description: "A page for every record.", tags: ["Site", "Music"], image: cover(OPEN_WATER_PAGE) },
  { id: "template", name: "Case study template", client: "Matter Templates", deploy: "No deploy yet", status: "draft", updated: "2026-10-02", description: "For long case studies.", tags: ["Template"], image: cover(SPRIG) },
  { id: "festival", name: "Festival site", client: "Nadir Films", deploy: "No deploy yet", status: "idea", updated: "2026-09-28", description: "Three nights of film on one page.", tags: ["Site", "Film"], image: cover(BLUE_HOUR_PAGE) },
  { id: "northwind", name: "Northwind rebrand", client: "Northwind", deploy: "Deployed last November", status: "live", updated: "2025-11-04", description: "A new identity and its site.", tags: ["Identity"], image: cover(RED_SUN) },
  { id: "kassa", name: "Kassa pitch deck", client: "Kassa", deploy: "No deploy yet", status: "draft", updated: "2025-09-12", description: "A seed deck and its demo.", tags: ["Deck", "Motion"], image: cover(DUSK_TIDE) },
];
