/** The search shortcut as this visitor's keyboard prints it. Read once, before the first paint, so the hint never changes on screen. */
export const APPLE = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
export const SEARCH_KEYS = APPLE ? "⌘K" : "Ctrl K";
