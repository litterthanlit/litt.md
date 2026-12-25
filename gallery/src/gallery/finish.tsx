/**
 * The finish (Nick, 2026-12-07: "split them in themes"): gallery chrome, a key in each Device page's top row beside
 * the mute. Device wears its Screen finish, the white face, until a viewer picks Silver, the components repo's player
 * body; the pick is remembered under `matter-gallery:finish` and written to <html> as data-finish, which index.html
 * paints before the first frame. tokens.css turns the attribute into the Silver values, and a part that draws another
 * object per finish reads it through useFinish (motion/deal.ts), so a component never knows where the key lives.
 */
import { useCallback, useEffect } from "react";
import { Button } from "@/components/button";
import { useFinish, type Finish } from "@/motion";

const KEY = "matter-gallery:finish";

function paint(finish: Finish) {
  if (finish === "silver") document.documentElement.dataset.finish = "silver";
  else delete document.documentElement.dataset.finish;
}

function write(finish: Finish) {
  paint(finish);
  try {
    localStorage.setItem(KEY, finish);
  } catch {
    /* private mode: the finish holds for this page only */
  }
}

/** Follows a pick made in another tab, which has stored it already: writing it back would bounce between the two. */
export function useFinishSync() {
  useEffect(() => {
    const storage = (e: StorageEvent) => {
      if (e.key === KEY) paint(e.newValue === "silver" ? "silver" : "screen");
    };
    window.addEventListener("storage", storage);
    return () => window.removeEventListener("storage", storage);
  }, []);
}

function PlateIcon({ silver }: { silver: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="3" width="12" height="10" rx="2.5" />
      {silver ? <rect x="4.5" y="5.5" width="7" height="4" rx="1" fill="currentColor" stroke="none" /> : <path d="M4.5 10.5h7" strokeLinecap="round" />}
    </svg>
  );
}

/** The key in a Device page's top row: pressed while the Silver finish is on. */
export function FinishKey() {
  const finish = useFinish();
  const silver = finish === "silver";
  const toggle = useCallback(() => write(silver ? "screen" : "silver"), [silver]);
  return (
    <Button size="sm" variant="ghost" aria-pressed={silver} title="Silver finish" icon={<PlateIcon silver={silver} />} onClick={toggle}>
      Silver
    </Button>
  );
}
