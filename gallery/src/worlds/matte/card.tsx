/**
 * Card, Matte's body: only CardProgress differs. The card is the bar: a soft tint crosses it from the inline start,
 * behind everything on it.
 *
 * - The tint is the card's own background image (tokens.css, [data-card-fill]), so it takes the card's corners, sits
 *   under its words, pictures and fields, and needs no stacking context: a menu that opens out of the card still lies
 *   over the next one. This body only tells the card how far the front has got.
 * - The front is at the value, or past it by up to 56px above halfway, so that 100 covers the card. Its soft edge grows
 *   with it up to 56px, so a small value already shows and 0 shows nothing.
 * - It clears when the work is done, and is not there while the work waits.
 * - Right-to-left fills from the right. Reduced motion steps from value to value. Forced colors drops the tint and shows
 *   the ordinary bar.
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import { useMotionDial } from "@/motion";
import type { CardProgressBodyProps } from "@/components/card";

/* The fade is a number in a gradient, which only moves if the browser knows it is one. */
try {
  CSS.registerProperty({ name: "--card-fill-alpha", syntax: "<percentage>", inherits: false, initialValue: "0%" });
} catch {
  /* Already registered, or a browser without it: the tint then comes and goes at once. */
}

export function CardProgressMatteBody({ share, running, words, bar }: CardProgressBodyProps) {
  const { reduced } = useMotionDial();
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    card.current = root.current?.closest<HTMLElement>('[data-depth-part="card"]') ?? null;
    return () => {
      const el = card.current;
      if (!el) return;
      delete el.dataset.cardFill;
      el.style.removeProperty("--card-fill-lead");
      el.style.removeProperty("--card-fill-alpha");
    };
  }, []);

  useEffect(() => {
    const el = card.current;
    if (!el) return;
    /* Back at nothing, or under reduced motion, the front is put there at once, so a second run never starts by sliding back. */
    el.dataset.cardFill = reduced ? "still" : share > 0 ? "moving" : "waiting";
    el.style.setProperty("--card-fill-lead", `calc(${share * 100}% + ${Math.max(0, 112 * share - 56)}px)`);
    el.style.setProperty("--card-fill-alpha", running ? "100%" : "0%");
  }, [share, running, reduced]);

  return (
    <div ref={root} data-body="matte" className="contents">
      {words}
      <div className="hidden pt-3 forced-colors:block">{bar}</div>
    </div>
  );
}
