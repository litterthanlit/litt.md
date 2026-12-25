/**
 * The quiet drawing over Matte's empty and error screens, made of the parts' own shapes: blocks that fade out where
 * there is nothing yet, rows that fade where a search found nothing, and one block missing where something broke.
 * Decorative: the words under it say what happened.
 */
const INK = [7, 4.5, 2.5];
const fill = (i: number) => ({ backgroundColor: `color-mix(in oklab, var(--fg) ${INK[i]}%, transparent)` });
const BLOCK = "h-12 rounded-well";

export function StateArt({ kind }: { kind: "new" | "search" | "error" }) {
  return (
    <div aria-hidden="true" data-body="matte" data-state-art={kind} className={"w-full max-w-72 justify-self-start forced-colors:hidden " + (kind === "search" ? "grid gap-2" : "grid grid-cols-3 gap-3")}>
      {INK.map((_, i) =>
        kind === "search" ? (
          <span key={i} className="h-3 rounded-pill" style={{ ...fill(i), width: `${[100, 72, 44][i]}%` }} />
        ) : kind === "error" && i === 1 ? (
          <span key={i} className={BLOCK + " border border-dashed border-[color-mix(in_oklab,var(--fg)_28%,transparent)]"} />
        ) : (
          <span key={i} className={BLOCK} style={fill(kind === "error" ? 0 : i)} />
        ),
      )}
    </div>
  );
}
