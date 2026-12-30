/**
 * The mark beside "Matter UI" in the header: the seven logos taking turns (turns.ts).
 *
 * - The flat mark is there from the first paint, drawn in CSS (app.css, .matter-mark). The logos load a few
 *   seconds later, once the page has settled, and take its place: loaded any sooner they made every page open later.
 * - It stays the flat mark under reduced motion, in forced colors, and where there is no WebGL.
 * - The logos hold still while the pointer or the keyboard is on the link, and while the header is scrolled away.
 * - It is decoration: the link carries the name.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useDark } from "../customize-state";
import type { Turns } from "./turns";

const CALM = "(prefers-reduced-motion: reduce), (forced-colors: active)";
const watchCalm = (change: () => void) => {
  const query = matchMedia(CALM);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};
const isCalm = () => matchMedia(CALM).matches;

/** The page has this long, in ms, to open before the logos load. */
const OPENING = 4000;
/** Runs `then` once the page has had its time to open and is idle, or soon after in a browser that can't tell. */
function whenIdle(then: () => void) {
  let idle = 0;
  const timer = setTimeout(() => {
    if (typeof requestIdleCallback === "function") idle = requestIdleCallback(then, { timeout: 4000 });
    else then();
  }, Math.max(0, OPENING - performance.now()));
  return () => {
    clearTimeout(timer);
    if (idle) cancelIdleCallback(idle);
  };
}

export function TurningMark() {
  const calm = useSyncExternalStore(watchCalm, isCalm);
  const night = useDark();
  const nightNow = useRef(night);
  const turns = useRef<Turns | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    nightNow.current = night;
    turns.current?.night(night);
  }, [night]);

  useEffect(() => {
    const el = canvas.current, link = el?.closest("a");
    if (calm || !el || !link) return;
    let left = false, away = false, reached = false;
    const hold = () => turns.current?.hold(away || reached);
    const reach = (e: Event) => {
      reached = e.type === "focus" ? link.matches(":focus-visible") : e instanceof PointerEvent && e.type === "pointerenter" && e.pointerType === "mouse";
      hold();
    };
    const events = ["pointerenter", "pointerleave", "focus", "blur"];
    for (const name of events) link.addEventListener(name, reach);
    const sight = new IntersectionObserver(([entry]) => { away = !entry?.isIntersecting; hold(); });
    sight.observe(link);
    const cancel = whenIdle(() => {
      /* Without the file the flat mark stays. */
      import("./turns").then(({ playTurns }) => {
        if (left) return;
        turns.current = playTurns(el, { night: nightNow.current, onStart: () => setDrawn(true), onLost: () => setDrawn(false) });
        hold();
      }, () => {});
    });
    return () => {
      left = true;
      cancel();
      sight.disconnect();
      for (const name of events) link.removeEventListener(name, reach);
      turns.current?.stop();
      turns.current = null;
      setDrawn(false);
    };
  }, [calm]);

  return (
    <span aria-hidden="true" className="matter-mark" data-drawn={drawn ? "" : undefined}>
      {!calm && <canvas ref={canvas} />}
    </span>
  );
}
