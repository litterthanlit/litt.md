/**
 * Empty and loading states, Rack's body for the skeleton: a row of grey places where the words will be, and a few bright
 * tiles that run over every block of a Loading group in turn, in hard steps.
 *
 * - The places are still. A narrow window crosses the block a tile at a time and shows the coloured tiles behind it.
 * - Every block starts its pass at the same moment and measures from the group's edge, so one run crosses them all.
 * - Under reduced motion nothing runs: the grey blocks alone say what is coming.
 */
import { useEffect, useRef, type HTMLAttributes } from "react";
import { useMotionDial } from "@/motion";
import { TILE_RUN } from "@/motion/tiles";

/** One tile, and the tiles in the run, in px. */
const TILE = 24;
const RUN = TILE * 4;
/** The time a run stands on each tile, in ms. */
const BEAT = 90;

/** Rack: a grey block with a few bright tiles running through it. `className` sizes it. */
export function SkeletonRackBody({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  const { reduced } = useMotionDial();
  const root = useRef<HTMLDivElement>(null);
  const lit = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current, window = lit.current;
    if (!el || !window || reduced) return;
    const group = el.closest("[data-states-kind=loading]") ?? el;
    let run: Animation | undefined;
    const start = () => {
      run?.cancel();
      const g = group.getBoundingClientRect(), b = el.getBoundingClientRect();
      const steps = Math.ceil((g.width + RUN * 2) / TILE);
      const from = -(b.left - g.left) - RUN;
      /* Each row down is two tiles behind the one over it, so the run leans. */
      const lag = Math.round((b.top - g.top) / TILE) * BEAT;
      const at = (x: number) => `inset(0 ${b.width - x - RUN}px 0 ${x}px)`;
      run = window.animate([{ clipPath: at(from) }, { clipPath: at(from + steps * TILE) }], { duration: steps * BEAT, iterations: Infinity, easing: `steps(${steps})` }); /* matter-allow: a loading signal, as the spinner is */
      run.startTime = lag;
    };
    const watch = new ResizeObserver(start);
    watch.observe(group);
    watch.observe(el);
    return () => {
      watch.disconnect();
      run?.cancel();
    };
  }, [reduced]);

  return (
    <div ref={root} data-body="rack" className={"relative overflow-hidden " + className} {...rest}>
      {!reduced && <span ref={lit} className={"absolute inset-0 [clip-path:inset(0_100%_0_0)] " + TILE_RUN.mix} />}
    </div>
  );
}
