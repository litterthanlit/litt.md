/**
 * The one rule that splits the pages built from the parts: a screen is a whole page you start from, a block is a piece
 * you drop into your own page. This file is the only list of which is which, by category. It imports nothing, so
 * catalog.ts, kit.tsx (a screen's preview is drawn large) and scripts/gen-llms.mjs all read it.
 * Every one of them is a registry block (meta.block) in the "Blocks" page group, whichever side of the rule it is on.
 */
export const SCREEN_RULE = "A screen is a whole page you start from.";
export const BLOCK_RULE = "A block is a piece you drop into your own page.";

export const SCREEN_CATEGORIES: Record<string, string> = {
  agent: "Workspace",
  "agent-workspace": "Workspace",
  dashboard: "Workspace",
  projects: "Workspace",
  team: "Account",
  settings: "Account",
  "sign-in": "Account",
  product: "Public site",
  collection: "Public site",
  "case-study": "Public site",
};

export const BLOCK_CATEGORIES: Record<string, string> = {
  "weight-board": "Work & Money",
  "share-budget": "Work & Money",
  "split-bill": "Work & Money",
  usage: "Status & Activity",
  deployment: "Status & Activity",
  activity: "Status & Activity",
};

export const isScreen = (id: string): boolean => id in SCREEN_CATEGORIES;
