/**
 * The pages you were on last, for ⌘K's Recent group (search-menu.tsx): part ids, so each opens in the world you are in
 * now. Kept in local storage; where that is blocked there is no group.
 */
const KEY = "matter-gallery:recent";
let here: string | undefined;

const read = (): string[] => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
};

/** Called as a page is shown, with its id in the names list, or nothing for a page that is not in it. */
export function noteVisit(id: string | undefined): void {
  here = id;
  if (!id) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([id, ...read().filter((other) => other !== id)].slice(0, 12)));
  } catch {
    /* Blocked or full: no history, and nothing else changes. */
  }
}

/** The pages before this one, latest first. A caller takes the first four its world has. */
export const recentVisits = (): string[] => read().filter((id) => id !== here);
