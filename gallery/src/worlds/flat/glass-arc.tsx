/**
 * Depth's one drawing of glass bent round: a stretch of a circle in one colour with a line of light along it. The
 * context ring and the gauge both draw with it, so they are the same glass. In forced colours it is a plain stroke in
 * the text colour, and its groove keeps a thin edge.
 */
type ArcProps = {
  /** The centre, the radius and the thickness, in the units of the SVG it stands in. */
  c: number;
  r: number;
  width: number;
  /** Where it starts and how far it goes, as shares of a full turn, clockwise from 3 o'clock. */
  from?: number;
  length?: number;
};

const circle = ({ c, r, from = 0, length = 1 }: Omit<ArcProps, "width">) => {
  const around = 2 * Math.PI * r;
  return { cx: c, cy: c, r, fill: "none", ...(length < 1 || from > 0 ? { strokeDasharray: `${length * around} ${around}`, strokeDashoffset: -from * around } : {}) };
};

/** The empty groove the glass fills. */
export function GlassGroove({ width, cap, ...at }: ArcProps & { cap?: "round" }) {
  return <circle {...circle(at)} strokeWidth={width} strokeLinecap={cap} className="stroke-(--flat-ring-free) forced-colors:stroke-[CanvasText] forced-colors:[stroke-width:1px]" />;
}

/** A filled stretch. */
export function GlassArc({ width, cap, stroke, ...at }: ArcProps & { cap?: "round"; stroke: string }) {
  return <circle {...circle(at)} strokeWidth={width} strokeLinecap={cap} style={{ stroke }} className="forced-colors:stroke-[CanvasText]!" />;
}

/** The line of light, a quarter of the glass's thickness, a little outside its middle. */
export function GlassShine({ width, cap, r, ...at }: ArcProps & { cap?: "round" }) {
  return <circle {...circle({ ...at, r: r + width / 4 })} strokeWidth={width / 4} strokeLinecap={cap} className="stroke-(--flat-ring-shine) forced-colors:hidden" />;
}
