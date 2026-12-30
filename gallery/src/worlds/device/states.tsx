/**
 * Empty and loading states, Device's body for the skeleton: small dots where the words will be, and one light that
 * passes over every block of a Loading group together, left to right.
 *
 * - The dots are still. The light is a narrow window that travels across, holding a brighter copy of the same dots that
 *   travels the other way by as much, so the dots never seem to move. Only transforms change.
 * - Every block starts its pass at the same moment and measures from the group's edge, so it reads as one light.
 * - Under reduced motion there is no light: the dots alone say what is coming.
 */
import { useEffect, useRef, type HTMLAttributes } from "react";
import { useMotionDial } from "@/motion";

const DOTS =
  "bg-[radial-gradient(circle_at_2.5px_2.5px,var(--fg)_1.4px,transparent_1.9px)] bg-size-[5px_5px] forced-color-adjust-none forced-colors:bg-[radial-gradient(circle_at_2.5px_2.5px,CanvasText_1.4px,transparent_1.9px)]";
/* The light's two windows, a wide faint one and a narrow bright one centred in it, so its edges are soft. In px. */
const BANDS = [
  { width: 160, offset: 0, strength: "opacity-20" },
  { width: 70, offset: 45, strength: "opacity-25" },
];
/** The dots' pitch in px. The light steps by it, so its dots always land on the still ones and never shimmer. */
const PITCH = 5;
/** One pass across the group, in ms. */
const PASS_MS = 1600;

/** Device: a block of dots. `className` sizes and rounds it. */
export function SkeletonDeviceBody({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  const { reduced } = useMotionDial();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    const group = el.closest("[data-states-kind=loading]") ?? el;
    let runs: Animation[] = [];
    const start = () => {
      runs.forEach((a) => a.cancel());
      const g = group.getBoundingClientRect();
      const width = el.offsetWidth;
      const left = el.getBoundingClientRect().left - g.left;
      runs = [...el.querySelectorAll<HTMLElement>("[data-band]")].flatMap((band) => {
        const offset = Number(band.dataset.band);
        const travel = Math.ceil((g.width + BANDS[0]!.width) / PITCH) * PITCH;
        const from = Math.round((-left - BANDS[0]!.width) / PITCH) * PITCH + offset;
        const to = from + travel;
        const move = (node: Element, a: number, b: number) => {
          const run = node.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], { duration: PASS_MS, iterations: Infinity, easing: `steps(${travel / PITCH})` }); /* matter-allow: a loading signal, as the spinner is */
          run.startTime = 0;
          return run;
        };
        (band.firstElementChild as HTMLElement).style.width = `${width}px`;
        return [move(band, from, to), move(band.firstElementChild!, -from, -to)];
      });
    };
    const watch = new ResizeObserver(start);
    watch.observe(group);
    watch.observe(el);
    return () => {
      watch.disconnect();
      runs.forEach((a) => a.cancel());
    };
  }, [reduced]);

  return (
    <div ref={root} data-body="device" className={"relative overflow-hidden " + className} {...rest}>
      <span className={"absolute inset-0 opacity-15 " + DOTS} />
      {!reduced &&
        BANDS.map((b) => (
          <span key={b.width} data-band={b.offset} className="absolute inset-y-0 left-0 block -translate-x-full overflow-hidden" style={{ width: b.width }}>
            {/* As wide as the block, so its dots land on the still ones. */}
            <span className={"absolute inset-y-0 left-0 block " + DOTS + " " + b.strength} />
          </span>
        ))}
    </div>
  );
}
